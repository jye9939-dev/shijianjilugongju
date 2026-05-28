import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { buildSystemPrompt, callAIChat } from "@/lib/ai/helper";

export async function POST(request: NextRequest) {
  try {
    const { date, manualReview } = await request.json();

    if (!date || !manualReview) {
      return NextResponse.json(
        { error: "缺少必要参数" },
        { status: 400 }
      );
    }

    const records = await db.timeRecord.findMany({
      where: { date },
      orderBy: { startMinutes: "asc" },
    });

    let recordContext = "";
    if (records.length > 0) {
      recordContext =
        "\n\n## 用户今日的时间记录：\n" +
        records.map((r) => `${r.startTime}-${r.endTime || "进行中"} ${r.title}`).join("\n");
    }

    const systemPrompt = await buildSystemPrompt();
    const prompt = `${systemPrompt}

用户在 ${date} 的手动回顾如下：

"${manualReview}"
${recordContext}

请对用户的回顾给出反馈，200字左右。语气温暖、有洞察力，指出亮点和可能的成长方向。`;

    const result = await callAIChat([
      { role: "user", content: prompt },
    ]);

    const feedback = result?.choices?.[0]?.message?.content || "";

    await db.dailyReview.update({
      where: { date },
      data: {
        manualReview,
        aiFeedback: feedback,
      },
    });

    return NextResponse.json({ feedback });
  } catch (error: any) {
    return NextResponse.json(
      { error: `AI 反馈失败: ${error.message}` },
      { status: 500 }
    );
  }
}
