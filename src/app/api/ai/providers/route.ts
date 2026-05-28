import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const providers = await db.aiProvider.findMany({
      include: {
        models: {
          orderBy: { modelName: "asc" },
        },
      },
      orderBy: { createdAt: "asc" },
    });
    return NextResponse.json(providers);
  } catch (error) {
    return NextResponse.json(
      { error: "获取提供商失败" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { name, baseUrl, apiKey } = await request.json();

    if (!name || !baseUrl) {
      return NextResponse.json(
        { error: "缺少必要字段" },
        { status: 400 }
      );
    }

    const provider = await db.aiProvider.create({
      data: {
        name,
        baseUrl: baseUrl.replace(/\/+$/, ""),
        apiKey: apiKey || null,
      },
    });

    return NextResponse.json(provider);
  } catch (error) {
    return NextResponse.json(
      { error: "创建提供商失败" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { id, ...data } = await request.json();

    if (!id) {
      return NextResponse.json({ error: "缺少 ID" }, { status: 400 });
    }

    if (data.baseUrl) {
      data.baseUrl = data.baseUrl.replace(/\/+$/, "");
    }

    const provider = await db.aiProvider.update({
      where: { id },
      data,
    });

    return NextResponse.json(provider);
  } catch (error) {
    return NextResponse.json(
      { error: "更新提供商失败" },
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

    await db.aiProvider.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { error: "删除提供商失败" },
      { status: 500 }
    );
  }
}
