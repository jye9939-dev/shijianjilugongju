import { NextResponse } from "next/server";
import { browseAttachments, getAttachmentContent } from "@/lib/ai/rag-helper";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const date = url.searchParams.get("date");
    const attachmentId = url.searchParams.get("attachmentId");

    if (attachmentId) {
      const content = await getAttachmentContent(attachmentId);
      return NextResponse.json({
        type: "attachment_content",
        data: JSON.parse(content),
      });
    }

    const attachments = await browseAttachments({ 
      date: date || undefined,
      limit: 20
    });

    return NextResponse.json({
      type: "attachments_list",
      count: JSON.parse(attachments).length,
      data: JSON.parse(attachments),
      queryDate: date || "all",
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message, stack: error.stack },
      { status: 500 }
    );
  }
}
