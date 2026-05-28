import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const { fileId, targetFolderId } = await request.json();

    if (!fileId || !targetFolderId) {
      return NextResponse.json({ error: "缺少 fileId 或 targetFolderId" }, { status: 400 });
    }

    const file = await db.kbFile.findUnique({ where: { id: fileId } });
    if (!file) {
      return NextResponse.json({ error: "文件不存在" }, { status: 404 });
    }

    const folder = await db.kbFolder.findUnique({ where: { id: targetFolderId } });
    if (!folder) {
      return NextResponse.json({ error: "目标文件夹不存在" }, { status: 404 });
    }

    await db.kbFile.update({
      where: { id: fileId },
      data: { folderId: targetFolderId },
    });

    return NextResponse.json({ success: true, fileId, targetFolderId, folderName: folder.name });
  } catch (error: any) {
    return NextResponse.json(
      { error: `迁移失败: ${error.message}` },
      { status: 500 }
    );
  }
}
