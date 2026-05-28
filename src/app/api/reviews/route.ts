import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date");
    const start = searchParams.get("start");
    const end = searchParams.get("end");

    if (date) {
      const review = await db.dailyReview.findUnique({
        where: { date },
      });
      return NextResponse.json(review || null);
    }

    if (start && end) {
      const reviews = await db.dailyReview.findMany({
        where: { date: { gte: start, lte: end } },
        orderBy: { date: "desc" },
      });
      return NextResponse.json(reviews);
    }

    return NextResponse.json([]);
  } catch (error) {
    return NextResponse.json({ error: "获取复盘失败" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { date, aiAutoReview, manualReview, defaultReviewType } = body;

    if (!date) {
      return NextResponse.json({ error: "缺少日期" }, { status: 400 });
    }

    const review = await db.dailyReview.upsert({
      where: { date },
      update: {
        ...(aiAutoReview !== undefined && { aiAutoReview }),
        ...(manualReview !== undefined && { manualReview }),
        ...(defaultReviewType !== undefined && { defaultReviewType }),
      },
      create: {
        date,
        aiAutoReview: aiAutoReview || null,
        manualReview: manualReview || null,
        defaultReviewType: defaultReviewType || "ai",
      },
    });

    return NextResponse.json(review);
  } catch (error) {
    return NextResponse.json({ error: "保存复盘失败" }, { status: 500 });
  }
}
