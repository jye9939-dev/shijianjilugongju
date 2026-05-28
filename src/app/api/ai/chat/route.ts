import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  buildSystemPrompt,
  callAIChat,
  TIME_VAULT_TOOLS,
} from "@/lib/ai/helper";
import {
  searchKnowledgeBase,
  getRecordsForDate,
  browseAttachments,
  getAttachmentContent,
} from "@/lib/ai/rag-helper";

export async function POST(request: NextRequest) {
  try {
    const { messages } = await request.json();
    const userMessage =
      messages[messages.length - 1]?.content || "";

    const baseContext = await buildSystemPrompt();

    let conversationMessages;
    if (messages.length > 1) {
      conversationMessages = [
        { role: "assistant" as const, content: baseContext },
        ...messages.slice(0, -1).map((m: any) => ({
          role: m.role === "assistant" ? ("assistant" as const) : ("user" as const),
          content: m.content,
        })),
      ];
    } else {
      conversationMessages = [
        { role: "assistant" as const, content: baseContext },
        { role: "user" as const, content: userMessage },
      ];
    }

    const result = await callAIChat(conversationMessages, TIME_VAULT_TOOLS);

    const choice = result?.choices?.[0];

    if (
      choice?.finish_reason === "tool_calls" &&
      choice.message?.tool_calls
    ) {
      const toolCall = choice.message.tool_calls[0];
      let toolResponse = "";

      if (toolCall.function.name === "query_knowledge_base") {
        const args = JSON.parse(toolCall.function.arguments);
        toolResponse = await searchKnowledgeBase(
          args.query,
          args.date_filter
        );
      } else if (toolCall.function.name === "get_detailed_records") {
        const args = JSON.parse(toolCall.function.arguments);
        toolResponse = await getRecordsForDate(args.date);
      } else if (toolCall.function.name === "browse_attachments") {
        const args = JSON.parse(toolCall.function.arguments);
        toolResponse = await browseAttachments({
          date: args.date,
          fileType: args.file_type,
          limit: Math.min(args.limit || 10, 50),
        });
      } else if (toolCall.function.name === "get_attachment_content") {
        const args = JSON.parse(toolCall.function.arguments);
        toolResponse = await getAttachmentContent(args.attachment_id);
      }

      const finalResult = await callAIChat(
        [
          ...conversationMessages,
          choice.message,
          {
            role: "tool",
            tool_call_id: toolCall.id,
            content: toolResponse,
          },
        ]
      );

      const content =
        finalResult?.choices?.[0]?.message?.content || "抱歉，我暂时无法回答。";

      let conv = await db.aiConversation.findFirst({
        orderBy: { updatedAt: "desc" },
      });

      if (!conv) {
        conv = await db.aiConversation.create({
          data: { messages: "[]" },
        });
      }

      const currentMsgs = JSON.parse(conv.messages || "[]");
      currentMsgs.push(
        { role: "user", content: userMessage },
        {
          role: "assistant",
          content,
          toolCalls: [
            {
              name: toolCall.function.name,
              args: toolCall.function.arguments,
            },
          ],
        }
      );

      await db.aiConversation.update({
        where: { id: conv.id },
        data: { messages: JSON.stringify(currentMsgs) },
      });

      return NextResponse.json({
        content,
        toolCall: {
          name: toolCall.function.name,
          args: JSON.parse(toolCall.function.arguments),
          result: toolResponse.slice(0, 200),
        },
      });
    }

    const content =
      choice?.message?.content || "抱歉，我暂时无法回答。";

    let conv = await db.aiConversation.findFirst({
      orderBy: { updatedAt: "desc" },
    });

    if (!conv) {
      conv = await db.aiConversation.create({
        data: { messages: "[]" },
      });
    }

    const currentMsgs = JSON.parse(conv.messages || "[]");
    currentMsgs.push(
      { role: "user", content: userMessage },
      { role: "assistant", content }
    );

    await db.aiConversation.update({
      where: { id: conv.id },
      data: { messages: JSON.stringify(currentMsgs) },
    });

    return NextResponse.json({ content });
  } catch (error: any) {
    console.error("AI 对话错误:", error);
    return NextResponse.json(
      { error: `AI 服务错误: ${error.message}` },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const conv = await db.aiConversation.findFirst({
      orderBy: { updatedAt: "desc" },
    });

    if (!conv) {
      return NextResponse.json([]);
    }

    const messages = JSON.parse(conv.messages || "[]");
    return NextResponse.json(messages);
  } catch (error) {
    return NextResponse.json([], { status: 200 });
  }
}

export async function DELETE() {
  try {
    await db.aiConversation.deleteMany({});
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: "清空对话失败" }, { status: 500 });
  }
}
