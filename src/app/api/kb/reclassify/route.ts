import { NextResponse } from "next/server";
import { reclassifyUnclassifiedFiles } from "@/lib/file-utils";

export async function POST() {
  try {
    const result = await reclassifyUnclassifiedFiles();
    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json(
      { error: `重新分类失败: ${error.message}` },
      { status: 500 }
    );
  }
}
