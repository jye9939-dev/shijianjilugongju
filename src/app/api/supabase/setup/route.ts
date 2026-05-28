import { NextRequest, NextResponse } from "next/server";
import { Pool } from "pg";
import fs from "fs";
import path from "path";

const SUPABASE_HOST = "db.vretmxsaagcnpycdshwi.supabase.co";
const SUPABASE_PORT = 5432;
const SUPABASE_DB = "postgres";
const SUPABASE_USER = "postgres";

function getSqlPath() {
  return path.join(process.cwd(), "src", "lib", "supabase-schema.sql");
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get("action");

    if (action === "sql") {
      const sqlPath = getSqlPath();
      const sqlContent = fs.readFileSync(sqlPath, "utf-8");
      return new NextResponse(sqlContent, {
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    }

    return NextResponse.json({ error: "未知的 action" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { dbPassword } = await request.json();

    if (!dbPassword || dbPassword.length < 8) {
      return NextResponse.json(
        { error: "请输入有效的数据库密码" },
        { status: 400 }
      );
    }

    // 读取 SQL 文件
    const sqlPath = getSqlPath();
    const sqlContent = fs.readFileSync(sqlPath, "utf-8");

    // 连接到 Supabase PostgreSQL
    const pool = new Pool({
      host: SUPABASE_HOST,
      port: SUPABASE_PORT,
      database: SUPABASE_DB,
      user: SUPABASE_USER,
      password: dbPassword,
      ssl: { rejectUnauthorized: false },
      connectionTimeoutMillis: 10000,
    });

    // 尝试连接
    const client = await pool.connect();

    try {
      // 拆分 SQL 语句（按分号拆分，忽略注释行）
      const executableSql = sqlContent
        .split(/\r?\n/)
        .filter((line) => !line.trim().startsWith("--"))
        .join("\n");

      const statements = executableSql
        .split(";")
        .map((s) => s.trim())
        .filter((s) => s.length > 5);

      let successCount = 0;
      let errorCount = 0;
      const errors: { index: number; sql: string; message: string }[] = [];

      for (let i = 0; i < statements.length; i++) {
        const stmt = statements[i];
        try {
          await client.query(stmt);
          successCount++;
        } catch (err: any) {
          // 忽略 "已存在" 的错误（CREATE IF NOT EXISTS 的设置）
          if (
            err.message?.includes("already exists") ||
            err.message?.includes("duplicate")
          ) {
            successCount++;
          } else {
            errorCount++;
            errors.push({
              index: i,
              sql: stmt.substring(0, 80) + "...",
              message: err.message,
            });
          }
        }
      }

      // 验证表是否创建成功
      const tableCheck = await client.query(`
        SELECT table_name FROM information_schema.tables 
        WHERE table_schema = 'public' 
        ORDER BY table_name
      `);
      const createdTables = tableCheck.rows.map((r: any) => r.table_name);

      return NextResponse.json({
        success: errorCount === 0,
        message: `执行完成：${successCount} 条成功，${errorCount} 条失败`,
        tables: createdTables,
        tablesCount: createdTables.length,
        errors: errors.slice(0, 5), // 只返回前5个错误
      });
    } finally {
      client.release();
      await pool.end();
    }
  } catch (error: any) {
    const message = error.message || String(error);

    if (message.includes("connect") || message.includes("timeout") || message.includes("ECONNREFUSED")) {
      return NextResponse.json({
        success: false,
        message: "无法连接到 Supabase 数据库，请检查密码是否正确",
        error: "连接失败",
      });
    }

    if (message.includes("password") || message.includes("auth")) {
      return NextResponse.json({
        success: false,
        message: "数据库密码错误，请重新输入",
        error: "密码验证失败",
      });
    }

    return NextResponse.json({
      success: false,
      message: "执行失败: " + message,
      error: message,
    });
  }
}
