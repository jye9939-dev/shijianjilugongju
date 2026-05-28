import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import archiver from "archiver";
import path from "path";
import fs from "fs";

export async function POST(request: NextRequest) {
  try {
    const action = new URL(request.url).searchParams.get("action");

    if (action === "export") {
      const providers = await db.aiProvider.findMany({
        include: { models: true },
      });
      const tags = await db.tag.findMany();
      const records = await db.timeRecord.findMany({
        include: { attachments: true },
      });
      const reviews = await db.dailyReview.findMany();
      const memories = await db.memory.findMany();
      const prompts = await db.systemPrompt.findMany();
      const settings = await db.userSetting.findFirst();
      const kbFiles = await db.kbFile.findMany();
      const kbFolders = await db.kbFolder.findMany();

      const exportData = {
        version: "3.0",
        exportDate: new Date().toISOString(),
        providers,
        tags,
        records,
        reviews,
        memories,
        prompts,
        settings,
        kbFiles,
        kbFolders,
      };

      return new NextResponse(JSON.stringify(exportData, null, 2), {
        headers: {
          "Content-Type": "application/json",
          "Content-Disposition":
            'attachment; filename="timevault-export.json"',
        },
      });
    }

    if (action === "import") {
      const formData = await request.formData();
      const file = formData.get("file") as File;

      if (!file) {
        return NextResponse.json(
          { error: "缺少文件" },
          { status: 400 }
        );
      }

      const text = await file.text();
      const data = JSON.parse(text);

      if (data.tags && Array.isArray(data.tags)) {
        for (const tag of data.tags) {
          try {
            await db.tag.upsert({
              where: { name: tag.name },
              update: tag,
              create: tag,
            });
          } catch {}
        }
      }

      if (data.records && Array.isArray(data.records)) {
        for (const record of data.records) {
          try {
            const existing = await db.timeRecord.findFirst({
              where: {
                date: record.date,
                startTime: record.startTime,
                endTime: record.endTime,
                title: record.title,
              },
            });
            if (!existing) {
              const { id, ...rest } = record;
              await db.timeRecord.create({ data: rest });
            }
          } catch {}
        }
      }

      if (data.reviews && Array.isArray(data.reviews)) {
        for (const review of data.reviews) {
          try {
            await db.dailyReview.upsert({
              where: { date: review.date },
              create: review,
              update: review,
            });
          } catch {}
        }
      }

      if (data.memories && Array.isArray(data.memories)) {
        for (const mem of data.memories) {
          try {
            const { id, ...rest } = mem;
            await db.memory.create({ data: rest });
          } catch {}
        }
      }

      if (data.providers && Array.isArray(data.providers)) {
        for (const provider of data.providers) {
          try {
            const existing = await db.aiProvider.findFirst({
              where: { name: provider.name },
            });
            if (!existing) {
              const { id, models, ...pData } = provider;
              const created = await db.aiProvider.create({ data: pData });
              if (models && Array.isArray(models)) {
                for (const model of models) {
                  const { id, providerId, ...mData } = model;
                  await db.aiModel.create({
                    data: { ...mData, providerId: created.id },
                  });
                }
              }
            }
          } catch {}
        }
      }

      return NextResponse.json({ success: true, message: "导入成功" });
    }

    return NextResponse.json({ error: "无效操作" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json(
      { error: `同步操作失败: ${error.message}` },
      { status: 500 }
    );
  }
}
