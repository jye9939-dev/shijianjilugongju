import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { buildSystemPrompt, callAIChat } from "@/lib/ai/helper";
import { getAttachmentsSummaryForDateRange } from "@/lib/ai/rag-helper";

export async function POST(request: NextRequest) {
  try {
    const { startDate, endDate } = await request.json();

    if (!startDate || !endDate) {
      return NextResponse.json({ error: "缺少日期范围" }, { status: 400 });
    }

    const records = await db.timeRecord.findMany({
      where: { date: { gte: startDate, lte: endDate } },
      orderBy: [{ date: "asc" }, { startMinutes: "asc" }],
    });

    const reviews = await db.dailyReview.findMany({
      where: { date: { gte: startDate, lte: endDate } },
    });

    const totalDays = new Set(records.map((r) => r.date)).size;
    let totalMinutes = 0;
    const tagMinutes: Record<string, number> = {};

    const allTagIds = new Set<string>();
    for (const r of records) {
      const duration = r.endMinutes ? r.endMinutes - r.startMinutes : 0;
      totalMinutes += duration;
      try {
        JSON.parse(r.tagIds || "[]").forEach((id: string) => {
          allTagIds.add(id);
          tagMinutes[id] = (tagMinutes[id] || 0) + duration;
        });
      } catch {}
    }

    const tags =
      allTagIds.size > 0
        ? await db.tag.findMany({ where: { id: { in: Array.from(allTagIds) } } })
        : [];

    const tagDistribution = Object.entries(tagMinutes)
      .map(([id, mins]) => ({
        name: tags.find((t) => t.id === id)?.name || id,
        minutes: mins,
      }))
      .sort((a, b) => b.minutes - a.minutes)
      .slice(0, 10);

    const attachmentsSummaryRaw = await getAttachmentsSummaryForDateRange(startDate, endDate);
    const attachmentsSummary = JSON.parse(attachmentsSummaryRaw);

    const attachmentContext = attachmentsSummary && !attachmentsSummary.error
      ? `\n\n## 期间附件资料分析：
- 总计上传 **${attachmentsSummary.totalCount}** 个文件
- 已成功提取文本：**${attachmentsSummary.withExtractedContent}** 个
- 文件类型分布：${Object.entries(attachmentsSummary.typeDistribution || {})
    .map(([type, count]) => `${type} (${count}个)`)
    .join("、")}

### 重要资料摘要：
${(attachmentsSummary.attachments || [])
  .slice(0, 8)
  .map(
    (att: any, idx: number) =>
      `${idx + 1}. **${att.fileName}** (关联任务：${att.relatedTask || "未知"}, ${att.relatedDate})${
        att.contentPreview ? `\n   📄 内容要点：${att.contentPreview}` : ""
      }`
  )
  .join("\n")}${
        attachmentsSummary.attachments && attachmentsSummary.attachments.length > 8
          ? `\n... 还有 ${attachmentsSummary.attachments.length - 8} 个附件`
          : ""
      }`
      : "";

    const systemPrompt = await buildSystemPrompt();
    const prompt = `${systemPrompt}

请为用户生成 ${startDate} 至 ${endDate} 期间的成长报告。

## 数据概览：
- 记录天数：${totalDays} 天
- 总记录数：${records.length} 条
- 总时长：${Math.floor(totalMinutes / 60)} 小时 ${totalMinutes % 60} 分钟

## 时间分布（按标签）：
${tagDistribution.map((t) => `- ${t.name}: ${Math.floor(t.minutes / 60)}h${t.minutes % 60}m`).join("\n")}
${attachmentContext}
## 近期复盘摘要：
${reviews.map((r) => `[${r.date}] ${r.defaultReviewType === "ai" ? r.aiAutoReview?.slice(0, 100) : r.manualReview?.slice(0, 100)}`).join("\n") || "暂无复盘"}

请生成约1000字的成长报告，结合附件内容进行分析，包含：
1. 时间投入总览与趋势分析
2. 知识积累与学习成果（基于附件内容，如学习笔记、文档等）
3. 成长与收获总结
4. 效率提升建议
5. 下一步行动建议`;

    const result = await callAIChat([
      { role: "user", content: prompt },
    ]);

    const content = result?.choices?.[0]?.message?.content || "";

    return NextResponse.json({ content });
  } catch (error: any) {
    return NextResponse.json(
      { error: `生成报告失败: ${error.message}` },
      { status: 500 }
    );
  }
}
