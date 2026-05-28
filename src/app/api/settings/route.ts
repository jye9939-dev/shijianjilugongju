import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    let setting = await db.userSetting.findFirst();
    if (!setting) {
      setting = await db.userSetting.create({
        data: {},
      });
    }
    return NextResponse.json(setting);
  } catch (error) {
    return NextResponse.json(
      { error: "获取设置失败" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const data = await request.json();

    let setting = await db.userSetting.findFirst();
    if (!setting) {
      setting = await db.userSetting.create({ data });
    } else {
      setting = await db.userSetting.update({
        where: { id: setting.id },
        data,
      });
    }

    return NextResponse.json(setting);
  } catch (error) {
    return NextResponse.json(
      { error: "更新设置失败" },
      { status: 500 }
    );
  }
}
