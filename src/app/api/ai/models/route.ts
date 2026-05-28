import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function PUT(request: NextRequest) {
  try {
    const { id, action } = await request.json();

    if (!id || !action) {
      return NextResponse.json(
        { error: "缺少参数" },
        { status: 400 }
      );
    }

    switch (action) {
      case "toggle": {
        const model = await db.aiModel.findUnique({ where: { id } });
        if (!model)
          return NextResponse.json({ error: "模型不存在" }, { status: 404 });
        const updated = await db.aiModel.update({
          where: { id },
          data: { enabled: !model.enabled },
        });
        return NextResponse.json(updated);
      }
      case "default": {
        await db.aiModel.updateMany({
          data: { isDefault: false },
        });
        const updated = await db.aiModel.update({
          where: { id },
          data: { isDefault: true, enabled: true },
        });
        return NextResponse.json(updated);
      }
      default:
        return NextResponse.json({ error: "无效操作" }, { status: 400 });
    }
  } catch (error) {
    return NextResponse.json(
      { error: "操作失败" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { providerId, modelId, modelName, vision } = await request.json();

    if (!providerId || !modelId || !modelName) {
      return NextResponse.json(
        { error: "缺少必要字段" },
        { status: 400 }
      );
    }

    const model = await db.aiModel.create({
      data: {
        providerId,
        modelId,
        modelName,
        vision: vision || false,
      },
    });

    return NextResponse.json(model);
  } catch (error) {
    return NextResponse.json(
      { error: "创建模型失败" },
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

    await db.aiModel.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { error: "删除模型失败" },
      { status: 500 }
    );
  }
}
