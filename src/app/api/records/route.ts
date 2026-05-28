import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date");

    if (date) {
      const records = await db.timeRecord.findMany({
        where: { date },
        orderBy: { startMinutes: "asc" },
        include: {
          attachments: {
            select: {
              id: true,
              fileName: true,
              fileType: true,
              fileSize: true,
              syncStatus: true,
              storedName: true,
            },
          },
        },
      });
      return NextResponse.json(records);
    }

    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    if (startDate && endDate) {
      const records = await db.timeRecord.findMany({
        where: {
          date: { gte: startDate, lte: endDate },
        },
        orderBy: [{ date: "asc" }, { startMinutes: "asc" }],
      });
      return NextResponse.json(records);
    }

    return NextResponse.json({ error: "请提供日期参数" }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { error: "获取记录失败" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { date, startTime, endTime, title, note, tagIds, isSupplement } = body;

    if (!date || !startTime || !title) {
      return NextResponse.json(
        { error: "缺少必要字段" },
        { status: 400 }
      );
    }

    const startMinutes =
      parseInt(startTime.split(":")[0]) * 60 +
      parseInt(startTime.split(":")[1]);
    const endMinutes = endTime
      ? parseInt(endTime.split(":")[0]) * 60 + parseInt(endTime.split(":")[1])
      : null;

    const record = await db.timeRecord.create({
      data: {
        date,
        startTime,
        endTime: endTime || null,
        startMinutes,
        endMinutes,
        title,
        note: note || null,
        tagIds: JSON.stringify(tagIds || []),
        isSupplement: isSupplement || false,
      },
    });

    return NextResponse.json(record);
  } catch (error) {
    return NextResponse.json(
      { error: "创建记录失败" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, ...data } = body;

    if (!id) {
      return NextResponse.json({ error: "缺少 ID" }, { status: 400 });
    }

    if (data.startTime) {
      data.startMinutes =
        parseInt(data.startTime.split(":")[0]) * 60 +
        parseInt(data.startTime.split(":")[1]);
    }
    if (data.endTime) {
      data.endMinutes =
        parseInt(data.endTime.split(":")[0]) * 60 +
        parseInt(data.endTime.split(":")[1]);
    }
    if (data.tagIds && Array.isArray(data.tagIds)) {
      data.tagIds = JSON.stringify(data.tagIds);
    }

    const record = await db.timeRecord.update({
      where: { id },
      data,
    });

    return NextResponse.json(record);
  } catch (error) {
    return NextResponse.json(
      { error: "更新记录失败" },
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

    const record = await db.timeRecord.findUnique({
      where: { id },
      include: { attachments: true },
    });

    if (record?.attachments) {
      for (const att of record.attachments) {
        const fs = await import("fs");
        if (att.filePath && fs.existsSync(att.filePath)) {
          fs.unlinkSync(att.filePath);
        }
      }
    }

    await db.timeRecord.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { error: "删除记录失败" },
      { status: 500 }
    );
  }
}
