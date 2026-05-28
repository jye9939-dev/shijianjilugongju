import fs from "fs";
import path from "path";
import { db } from "./db";
import { getSupabase } from "./supabase";
import { uploadBufferToSupabaseStorage } from "./supabase-storage";

type TableConfig = {
  localTable: string;
  supabaseTable: string;
  orderField?: string;
};

const TABLES: TableConfig[] = [
  { localTable: "tag", supabaseTable: "Tag", orderField: "sortOrder" },
  { localTable: "timeRecord", supabaseTable: "TimeRecord", orderField: "createdAt" },
  { localTable: "recordAttachment", supabaseTable: "RecordAttachment", orderField: "createdAt" },
  { localTable: "dailyReview", supabaseTable: "DailyReview", orderField: "date" },
  { localTable: "userSetting", supabaseTable: "UserSetting" },
  { localTable: "kbFolder", supabaseTable: "KbFolder", orderField: "sortOrder" },
  { localTable: "kbFile", supabaseTable: "KbFile", orderField: "createdAt" },
  { localTable: "aiProvider", supabaseTable: "AiProvider", orderField: "createdAt" },
  { localTable: "aiModel", supabaseTable: "AiModel" },
  { localTable: "aiConversation", supabaseTable: "AiConversation", orderField: "createdAt" },
  { localTable: "memory", supabaseTable: "Memory", orderField: "createdAt" },
  { localTable: "systemPrompt", supabaseTable: "SystemPrompt", orderField: "sortOrder" },
];

function getPrismaModel(tableName: string): any {
  return (db as any)[tableName] || null;
}

function cleanRecordForSupabase(localTable: string, record: any) {
  const recordData = { ...record };

  if (localTable === "timeRecord") delete recordData.tag;
  if (localTable === "recordAttachment") delete recordData.record;
  if (localTable === "kbFolder") {
    delete recordData.parent;
    delete recordData.children;
    delete recordData.files;
  }
  if (localTable === "kbFile") delete recordData.folder;
  if (localTable === "aiModel") delete recordData.provider;

  for (const key of Object.keys(recordData)) {
    if (recordData[key] instanceof Date) {
      recordData[key] = recordData[key].toISOString();
    }
  }

  return recordData;
}

async function syncLocalFilesToSupabase() {
  let uploaded = 0;
  let errors = 0;

  const attachments = await db.recordAttachment.findMany({
    select: { storedName: true, filePath: true },
  });

  for (const file of attachments) {
    try {
      if (!file.filePath || !fs.existsSync(file.filePath)) continue;
      const buffer = fs.readFileSync(file.filePath);
      const result = await uploadBufferToSupabaseStorage(`attachments/${file.storedName}`, buffer);
      result.ok ? uploaded++ : errors++;
    } catch {
      errors++;
    }
  }

  const kbFiles = await db.kbFile.findMany({
    select: { filePath: true },
  });

  for (const file of kbFiles) {
    try {
      if (!file.filePath || !fs.existsSync(file.filePath)) continue;
      const buffer = fs.readFileSync(file.filePath);
      const storedName = path.basename(file.filePath);
      const result = await uploadBufferToSupabaseStorage(`kb/${storedName}`, buffer);
      result.ok ? uploaded++ : errors++;
    } catch {
      errors++;
    }
  }

  return { uploaded, errors };
}

export async function syncLocalToSupabase(): Promise<{
  success: boolean;
  tables: Record<string, { pushed: number; errors: number }>;
  message: string;
}> {
  const supabase = getSupabase();
  if (!supabase) {
    return {
      success: false,
      tables: {},
      message: "Supabase is not configured. Check NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
    };
  }

  const result: Record<string, { pushed: number; errors: number }> = {};

  for (const table of TABLES) {
    const model = getPrismaModel(table.localTable);
    if (!model) continue;

    try {
      const records = await model.findMany({
        orderBy: table.orderField ? { [table.orderField]: "asc" } : undefined,
      });

      let pushed = 0;
      let errors = 0;

      for (const record of records) {
        const { error } = await supabase
          .from(table.supabaseTable)
          .upsert(cleanRecordForSupabase(table.localTable, record), {
            onConflict: "id",
            ignoreDuplicates: false,
          });

        if (error) {
          errors++;
          console.warn(`[Supabase] ${table.supabaseTable} sync failed (${record.id}):`, error.message);
        } else {
          pushed++;
        }
      }

      result[table.supabaseTable] = { pushed, errors };
    } catch (err: any) {
      result[table.supabaseTable] = { pushed: 0, errors: 1 };
      console.warn(`[Supabase] ${table.supabaseTable} local query failed:`, err.message);
    }
  }

  const fileResult = await syncLocalFilesToSupabase();
  const tableErrors = Object.values(result).reduce((sum, r) => sum + r.errors, 0);
  const pushedRows = Object.values(result).reduce((sum, r) => sum + r.pushed, 0);
  const totalErrors = tableErrors + fileResult.errors;

  return {
    success: totalErrors === 0,
    tables: result,
    message:
      totalErrors === 0
        ? `Uploaded to Supabase: ${pushedRows} data rows and ${fileResult.uploaded} files.`
        : `Upload finished with ${totalErrors} errors: ${tableErrors} table errors and ${fileResult.errors} file errors.`,
  };
}

export async function pullSupabaseToLocal(): Promise<{
  success: boolean;
  tables: Record<string, { pulled: number; errors: number }>;
  message: string;
}> {
  const supabase = getSupabase();
  if (!supabase) {
    return { success: false, tables: {}, message: "Supabase is not configured." };
  }

  const result: Record<string, { pulled: number; errors: number }> = {};

  for (const table of TABLES) {
    const model = getPrismaModel(table.localTable);
    if (!model) continue;

    try {
      const { data, error } = await supabase
        .from(table.supabaseTable)
        .select("*")
        .order(table.orderField || "createdAt", { ascending: true });

      if (error) {
        result[table.supabaseTable] = { pulled: 0, errors: 1 };
        continue;
      }

      let pulled = 0;
      let errors = 0;

      const cloudRecords = (data || []) as any[];
      for (const record of cloudRecords) {
        try {
          const exists = await model.findUnique({ where: { id: record.id } });
          if (exists) {
            await model.update({ where: { id: record.id }, data: record });
          } else {
            await model.create({ data: record });
          }
          pulled++;
        } catch {
          errors++;
        }
      }

      result[table.supabaseTable] = { pulled, errors };
    } catch {
      result[table.supabaseTable] = { pulled: 0, errors: 1 };
    }
  }

  const pulledRows = Object.values(result).reduce((sum, r) => sum + r.pulled, 0);
  const errors = Object.values(result).reduce((sum, r) => sum + r.errors, 0);

  return {
    success: errors === 0,
    tables: result,
    message: errors === 0 ? `Pulled ${pulledRows} data rows from Supabase.` : `Pull finished with ${errors} errors.`,
  };
}

export async function checkSupabaseStatus(): Promise<{
  connected: boolean;
  tablesCount: number;
  recordsCount: number;
  message: string;
}> {
  const supabase = getSupabase();
  if (!supabase) {
    return { connected: false, tablesCount: 0, recordsCount: 0, message: "Supabase is not configured." };
  }

  let tablesCount = 0;
  let totalRecords = 0;

  for (const table of TABLES) {
    try {
      const { count, error } = await supabase
        .from(table.supabaseTable)
        .select("*", { count: "exact", head: true });

      if (!error && count !== null) {
        tablesCount++;
        totalRecords += count;
      }
    } catch {}
  }

  return {
    connected: tablesCount > 0,
    tablesCount,
    recordsCount: totalRecords,
    message:
      tablesCount > 0
        ? `Connected: ${tablesCount} tables and ${totalRecords} records.`
        : "Supabase tables are not initialized yet. Run the schema SQL first.",
  };
}
