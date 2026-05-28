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
      orderBy: { date: "desc" },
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
      .sort((a, b) => b.minutes - a.minutes);

    const attachmentsSummaryRaw = await getAttachmentsSummaryForDateRange(startDate, endDate);
    const attachmentsSummary = JSON.parse(attachmentsSummaryRaw);

    const attachmentContext = attachmentsSummary && !attachmentsSummary.error
      ? `\n\n## 📎 知识库与附件资料深度分析：

### 资料统计：
- **总文件数**：${attachmentsSummary.totalCount} 个
- **已提取内容**：${attachmentsSummary.withExtractedContent} 个
- **文件类型分布**：${Object.entries(attachmentsSummary.typeDistribution || {})
    .map(([type, count]) => `${type} (${count}个)`)
    .join("、") || "无"}

### 核心资料内容分析：
${(attachmentsSummary.attachments || [])
  .slice(0, 10)
  .map(
    (att: any, idx: number) =>
      `**${idx + 1}. ${att.fileName}**\n   - 类型：${att.fileType} | 大小：${att.fileSize ? (att.fileSize < 1024 ? att.fileSize + 'B' : att.fileSize < 1024*1024 ? (att.fileSize/1024).toFixed(1)+'KB' : (att.fileSize/(1024*1024)).toFixed(1)+'MB') : '未知'}\n   - 关联任务：${att.relatedTask || "独立上传"} (${att.relatedDate})${
        att.contentPreview
          ? `\n   - 📝 内容要点：${att.contentPreview}`
          : "\n   - ⚠️ 内容待提取"
      }`
  )
  .join("\n\n")}${
        attachmentsSummary.attachments && attachmentsSummary.attachments.length > 10
          ? `\n\n... 还有 ${attachmentsSummary.attachments.length - 10} 个附件未详细列出`
          : ""
      }`
      : "";

    const systemPrompt = await buildSystemPrompt();
    const prompt = `${systemPrompt}

请为用户生成 ${startDate} 至 ${endDate} 期间的全面总结与建议报告（约2000字）。

## 数据概览：
- 记录天数：${totalDays} 天
- 总记录数：${records.length} 条
- 总时长：${Math.floor(totalMinutes / 60)} 小时 ${totalMinutes % 60} 分钟

## 时间分布（按标签）：
${tagDistribution.map((t) => `- ${t.name}: ${Math.floor(t.minutes / 60)}h${t.minutes % 60}m`).join("\n") || "无数据"}
${attachmentContext}
## 近期复盘摘要：
${reviews.slice(0, 7).map((r) => `[${r.date}] ${r.defaultReviewType === "ai" ? (r.aiAutoReview?.slice(0, 150) || "") : (r.manualReview?.slice(0, 150) || "")}`).join("\n") || "暂无复盘"}

请严格按照以下三板块格式输出，**必须结合附件内容进行深度分析**：

【📊 全面总结板块】
1. 时间投入总览：各项时间投入比例与趋势变化
2. **知识积累与学习成果**：基于上传的附件资料，分析用户的学习内容、掌握的知识点、阅读的文档等
3. 成长与收获：从记录和文档中发现的进步、习得的知识与技能
4. 习惯与规律：作息规律、专注时段、重复性行为模式

【💡 详细建议板块】
5. 效率提升：时间分配优化建议、专注力提升策略、优先级管理建议
6. 学习与知识管理：基于附件内容的学习建议、知识体系构建建议、笔记整理建议
7. 健康与精力：作息调整建议、休息与运动建议、精力管理策略
8. 生活与成长：日常生活改善建议、人际关系与社交建议、个人发展路径建议

【🎯 下一步行动】
9. 具体可执行的 5-7 个行动项（结合附件中的待办事项或学习计划）`;

    const result = await callAIChat([
      { role: "user", content: prompt },
    ]);

    const content = result?.choices?.[0]?.message?.content || "";

    return NextResponse.json({ content });
  } catch (error: any) {
    return NextResponse.json(
      { error: `生成总结失败: ${error.message}` },
      { status: 500 }
    );
  }
}
