import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { processAttachmentSync } from "@/lib/kb-sync-engine";

export async function POST(request: NextRequest) {
  try {
    const { attachmentId } = await request.json();

    if (!attachmentId) {
      return NextResponse.json({ error: "缺少 attachmentId" }, { status: 400 });
    }

    const att = await db.recordAttachment.findUnique({
      where: { id: attachmentId },
    });

    if (!att) {
      return NextResponse.json({ error: "附件不存在" }, { status: 404 });
    }

    if (att.syncStatus !== "failed") {
      return NextResponse.json({ error: "只能重试失败的附件" }, { status: 400 });
    }

    processAttachmentSync(attachmentId);

    return NextResponse.json({ success: true, message: "已触发重试" });
  } catch (error) {
    return NextResponse.json({ error: "重试失败" }, { status: 500 });
  }
}
