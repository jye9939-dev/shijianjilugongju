import { NextResponse } from "next/server";
import { db } from "@/lib/db";

const FTS_CREATE_SQL = `
CREATE VIRTUAL TABLE IF NOT EXISTS kb_fts_index USING fts5(
  title,
  extracted_text,
  file_name,
  tags,
  source_type,
  source_id,
  date,
  content=extracted_text,
  tokenize='unicode61'
);
`;

export async function POST() {
  try {
    await db.$executeRawUnsafe(FTS_CREATE_SQL);

    const tables = await db.$queryRawUnsafe(
      "SELECT name FROM sqlite_master WHERE type='table' AND name='kb_fts_index'"
    );

    return NextResponse.json({
      success: true,
      message: "FTS 索引表初始化成功",
      tables: tables,
    });
  } catch (error: any) {
    return NextResponse.json({
      success: false,
      error: error.message,
    }, { status: 500 });
  }
}

export async function GET() {
  try {
    const tables = await db.$queryRawUnsafe(
      "SELECT name FROM sqlite_master WHERE type='table' AND name='kb_fts_index'"
    );
    return NextResponse.json({ exists: (tables as any[]).length > 0 });
  } catch {
    return NextResponse.json({ exists: false });
  }
}
