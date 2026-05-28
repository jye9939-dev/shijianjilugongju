import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const parentId = searchParams.get("parentId") || null;

    const folders = await db.kbFolder.findMany({
      where: { parentId: parentId || null },
      orderBy: { sortOrder: "asc" },
    });

    return NextResponse.json(folders);
  } catch (error) {
    return NextResponse.json(
      { error: "获取文件夹失败" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { name, parentId, paraCategory, description, icon } =
      await request.json();

    if (!name) {
      return NextResponse.json(
        { error: "缺少文件夹名" },
        { status: 400 }
      );
    }

    const count = await db.kbFolder.count({
      where: { parentId: parentId || null },
    });

    const folder = await db.kbFolder.create({
      data: {
        name,
        parentId: parentId || null,
        paraCategory: paraCategory || null,
        description: description || null,
        icon: icon || null,
        sortOrder: count,
      },
    });

    return NextResponse.json(folder);
  } catch (error) {
    return NextResponse.json(
      { error: "创建文件夹失败" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "缺少 ID" }, { status: 400 });
    }

    await db.kbFile.updateMany({
      where: { folderId: id },
      data: { folderId: null },
    });

    await db.kbFolder.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { error: "删除文件夹失败" },
      { status: 500 }
    );
  }
}
