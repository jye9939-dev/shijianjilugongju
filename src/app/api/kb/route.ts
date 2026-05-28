import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search");
    const folderId = searchParams.get("folderId");

    let whereClause: any = {};
    if (folderId) whereClause.folderId = folderId;
    if (search) {
      whereClause.OR = [
        { title: { contains: search } },
        { fileName: { contains: search } },
      ];
    }

    const files = await db.kbFile.findMany({
      where: whereClause,
      orderBy: { createdAt: "desc" },
      include: { folder: true },
    });

    return NextResponse.json(files);
  } catch (error) {
    return NextResponse.json({ error: "获取知识库失败" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "缺少 ID" }, { status: 400 });
    }

    const file = await db.kbFile.findUnique({ where: { id } });
    if (file?.filePath) {
      try {
        const fs = await import("fs");
        if (fs.existsSync(file.filePath)) fs.unlinkSync(file.filePath);
      } catch {}
    }

    await db.kbFile.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: "删除失败" }, { status: 500 });
  }
}
