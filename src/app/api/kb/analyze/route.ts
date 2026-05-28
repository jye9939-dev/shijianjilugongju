import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { buildSystemPrompt, callAIChat } from "@/lib/ai/helper";

export async function POST(request: NextRequest) {
  try {
    const { fileId } = await request.json();

    if (!fileId) {
      return NextResponse.json({ error: "缺少 fileId" }, { status: 400 });
    }

    const file = await db.kbFile.findUnique({
      where: { id: fileId },
      include: { folder: true },
    });

    if (!file) {
      return NextResponse.json({ error: "文件不存在" }, { status: 404 });
    }

    if (!file.extractedText || file.extractedText.length === 0) {
      return NextResponse.json({ error: "文件无文本内容可分析" }, { status: 400 });
    }

    const systemPrompt = await buildSystemPrompt();
    const prompt = `${systemPrompt}

请分析以下知识库文件的内容，给出结构化的分析结果。

## 文件信息
- 文件名：${file.fileName}
- 文件类型：${file.fileType}
- 文件大小：${file.fileSize} bytes
- 所在文件夹：${file.folder?.name || "未分类"}
- PARA分类：${file.folder?.paraCategory || "未分类"}

## 文件内容
${file.extractedText.slice(0, 3000)}

请用以下格式输出分析结果：

1. **核心主题**：一句话概括文件的核心内容
2. **关键要点**：列出3-5个关键信息点
3. **PARA分类建议**：建议归入 Projects/Areas/Resources/Archives 中的哪一类，并说明理由
4. **相关标签**：建议3-5个标签（用逗号分隔）
5. **内容摘要**：100字以内的内容摘要`;

    const result = await callAIChat([
      { role: "user", content: prompt },
    ]);

    const analysis = result?.choices?.[0]?.message?.content || "";

    await db.kbFile.update({
      where: { id: fileId },
      data: { aiAnalysis: analysis },
    });

    return NextResponse.json({ analysis });
  } catch (error: any) {
    return NextResponse.json(
      { error: `AI 分析失败: ${error.message}` },
      { status: 500 }
    );
  }
}
