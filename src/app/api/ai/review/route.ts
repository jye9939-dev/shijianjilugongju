import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { buildSystemPrompt, callAIChat } from "@/lib/ai/helper";
import { getRecordsForDate, browseAttachments } from "@/lib/ai/rag-helper";

export async function POST(request: NextRequest) {
  try {
    const { date } = await request.json();

    if (!date) {
      return NextResponse.json({ error: "缺少日期" }, { status: 400 });
    }

    const records = await db.timeRecord.findMany({
      where: { date },
      orderBy: { startMinutes: "asc" },
    });

    if (records.length === 0) {
      return NextResponse.json({ error: "该日无记录" }, { status: 400 });
    }

    const tagIds = new Set<string>();
    for (const r of records) {
      try {
        JSON.parse(r.tagIds || "[]").forEach((id: string) => tagIds.add(id));
      } catch {}
    }

    const tags =
      tagIds.size > 0
        ? await db.tag.findMany({ where: { id: { in: Array.from(tagIds) } } })
        : [];
    const tagMap = new Map(tags.map((t) => [t.id, t.name]));

    let totalMinutes = 0;
    const recordSummary = records.map((r) => {
      const duration = r.endMinutes ? r.endMinutes - r.startMinutes : 0;
      totalMinutes += duration;
      const rTags = (() => {
        try {
          return (JSON.parse(r.tagIds || "[]") as string[])
            .map((id) => tagMap.get(id))
            .filter(Boolean);
        } catch {
          return [];
        }
      })();
      return `${r.startTime}${r.endTime ? "-" + r.endTime : ""} ${r.title}${
        rTags.length > 0 ? ` [${rTags.join(", ")}]` : ""
      }${r.note ? ` (${r.note})` : ""}`;
    });

    const attachmentsData = await browseAttachments({ date, limit: 20 });
    const attachments = JSON.parse(attachmentsData);
    const attachmentSummary = Array.isArray(attachments) && attachments.length > 0
      ? `\n\n## 今日上传的附件资料（${attachments.length}个文件）：\n${attachments
          .slice(0, 10)
          .map(
            (att: any, idx: number) =>
              `${idx + 1}. **${att.fileName}** (${att.fileType}, ${formatFileSize(att.fileSize)})${
                att.hasExtractedText && att.textPreview
                  ? `\n   内容摘要：${att.textPreview}`
                  : "\n   ⚠️ 内容尚未提取完成"
              }`
          )
          .join("\n")}${
          attachments.length > 10
            ? `\n... 还有 ${attachments.length - 10} 个附件未显示`
            : ""
        }`
      : "";

    const systemPrompt = await buildSystemPrompt();
    const prompt = `${systemPrompt}

请为用户生成今日（${date}）的 AI 自动回顾。

## 今日时间记录：
${recordSummary.join("\n")}

## 统计信息：
- 总记录数：${records.length}
- 总时长：${Math.floor(totalMinutes / 60)}小时${totalMinutes % 60}分钟
${attachmentSummary}
请用温暖鼓励的语气，400字左右，包含：
1. 今日时间使用概况
2. 值得肯定的地方（结合附件内容如有学习资料、笔记等提及具体学到了什么）
3. 轻微的改进建议（如发现附件中有关键信息可提醒用户回顾）`;

    const result = await callAIChat([
      { role: "user", content: prompt },
    ]);

    const content = result?.choices?.[0]?.message?.content || "";

    await db.dailyReview.upsert({
      where: { date },
      update: { aiAutoReview: content, isGenerated: true },
      create: {
        date,
        aiAutoReview: content,
        isGenerated: true,
        defaultReviewType: "ai",
      },
    });

    return NextResponse.json({ content });
  } catch (error: any) {
    return NextResponse.json(
      { error: `AI 回顾失败: ${error.message}` },
      { status: 500 }
    );
  }
}

function formatFileSize(bytes?: number): string {
  if (!bytes) return "未知大小";
  if (bytes < 1024) return bytes + "B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + "KB";
  return (bytes / (1024 * 1024)).toFixed(1) + "MB";
}
