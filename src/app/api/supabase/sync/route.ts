import { NextRequest, NextResponse } from "next/server";
import {
  syncLocalToSupabase,
  pullSupabaseToLocal,
  checkSupabaseStatus,
} from "@/lib/supabase-db";

export async function POST(request: NextRequest) {
  try {
    const { action } = await request.json();

    if (action === "push") {
      const result = await syncLocalToSupabase();
      return NextResponse.json(result);
    }

    if (action === "pull") {
      const result = await pullSupabaseToLocal();
      return NextResponse.json(result);
    }

    return NextResponse.json({ error: "未知操作，请使用 push 或 pull" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function GET() {
  try {
    const status = await checkSupabaseStatus();
    return NextResponse.json(status);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}