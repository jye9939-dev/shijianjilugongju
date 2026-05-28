import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { generateTagColor } from "@/lib/utils";

export async function GET() {
  try {
    const tags = await db.tag.findMany({
      orderBy: { sortOrder: "asc" },
    });
    return NextResponse.json(tags);
  } catch (error) {
    return NextResponse.json({ error: "获取标签失败" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, paraType } = body;

    if (!name || name.length > 20) {
      return NextResponse.json(
        { error: "标签名无效（1-20字符）" },
        { status: 400 }
      );
    }

    const existing = await db.tag.findUnique({
      where: { name },
    });
    if (existing) {
      return NextResponse.json({ error: "标签已存在" }, { status: 409 });
    }

    const count = await db.tag.count();
    const colorInfo = generateTagColor(count);

    const tag = await db.tag.create({
      data: {
        name,
        color: colorInfo.color,
        colorIndex: colorInfo.colorIndex,
        paraType: paraType || null,
        sortOrder: count,
      },
    });

    return NextResponse.json(tag);
  } catch (error) {
    return NextResponse.json({ error: "创建标签失败" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, name, color, paraType, sortOrder } = body;

    if (!id) {
      return NextResponse.json({ error: "缺少 ID" }, { status: 400 });
    }

    const tag = await db.tag.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(color && { color }),
        ...(paraType !== undefined && { paraType }),
        ...(sortOrder !== undefined && { sortOrder }),
      },
    });

    return NextResponse.json(tag);
  } catch (error) {
    return NextResponse.json({ error: "更新标签失败" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "缺少 ID" }, { status: 400 });
    }

    await db.tag.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: "删除标签失败" }, { status: 500 });
  }
}
