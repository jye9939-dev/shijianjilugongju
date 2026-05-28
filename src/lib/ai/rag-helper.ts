import { db } from "../db";

let ftsInitialized = false;

async function ensureFtsTable() {
  if (ftsInitialized) return;
  try {
    await db.$executeRawUnsafe(`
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
      )
    `);
    ftsInitialized = true;
  } catch (e) {
    console.error("FTS 表创建失败（可能已存在）:", e);
    ftsInitialized = true;
  }
}

function splitTextToChunks(text: string, chunkSize = 500, overlap = 50): string[] {
  if (!text || text.length === 0) return [];
  const chunks: string[] = [];
  for (let i = 0; i < text.length; i += chunkSize - overlap) {
    chunks.push(text.slice(i, i + chunkSize));
  }
  return chunks;
}

export async function updateFtsIndex(
  kbFileId: string,
  title: string,
  text: string,
  fileName: string,
  tags: string,
  sourceType: string,
  sourceId: string,
  date?: string
): Promise<boolean> {
  try {
    await ensureFtsTable();
    const chunks = splitTextToChunks(text);
    for (const chunk of chunks) {
      await db.$executeRaw`
        INSERT INTO kb_fts_index (title, extracted_text, file_name, tags, source_type, source_id, date)
        VALUES (${title}, ${chunk}, ${fileName}, ${tags}, ${sourceType}, ${sourceId}, ${date || ""})
      `;
    }
    return true;
  } catch (e) {
    console.error("FTS 索引更新失败:", e);
    return false;
  }
}

export async function searchKnowledgeBase(
  query: string,
  dateFilter?: string
): Promise<string> {
  try {
    await ensureFtsTable();

    const safeQuery = query.replace(/["']/g, "");
    let sql = `
      SELECT extracted_text, file_name, source_id, source_type, date
      FROM kb_fts_index
      WHERE kb_fts_index MATCH '${safeQuery}'
    `;
    if (dateFilter) {
      sql += ` AND date = '${dateFilter}'`;
    }
    sql += ` ORDER BY rank LIMIT 5`;

    const results = await db.$queryRawUnsafe(sql);
    return JSON.stringify(results);
  } catch (e) {
    console.error("FTS 搜索失败:", e);
    return "[]";
  }
}

export async function getRecordsForDate(date: string): Promise<string> {
  try {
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
            extractedText: true,
          },
        },
      },
    });

    const tagMap = new Map<string, string>();
    const allTagIds = new Set<string>();
    for (const r of records) {
      try {
        const ids = JSON.parse(r.tagIds || "[]") as string[];
        ids.forEach((id) => allTagIds.add(id));
      } catch {}
    }

    if (allTagIds.size > 0) {
      const tags = await db.tag.findMany({
        where: { id: { in: Array.from(allTagIds) } },
      });
      tags.forEach((t) => tagMap.set(t.id, t.name));
    }

    return JSON.stringify(
      records.map((r) => ({
        id: r.id,
        title: r.title,
        timeRange: `${r.startTime}${r.endTime ? " - " + r.endTime : ""}`,
        note: r.note,
        tags: (() => {
          try {
            return (JSON.parse(r.tagIds || "[]") as string[])
              .map((id) => tagMap.get(id))
              .filter(Boolean);
          } catch {
            return [];
          }
        })(),
        attachments: r.attachments.map((att) => ({
          fileName: att.fileName,
          fileType: att.fileType,
          fileSize: att.fileSize,
          hasContent: !!att.extractedText && att.extractedText.length > 0,
          contentPreview: att.extractedText
            ? att.extractedText.slice(0, 200) + (att.extractedText.length > 200 ? "..." : "")
            : null,
        })),
        isSupplement: r.isSupplement,
      }))
    );
  } catch (e) {
    console.error("获取记录失败:", e);
    return "[]";
  }
}

export async function browseAttachments(options?: {
  date?: string;
  fileType?: string;
  limit?: number;
}): Promise<string> {
  try {
    const { date, fileType, limit = 20 } = options || {};

    const whereClause: any = {};

    if (date) {
      whereClause.record = { date };
    }

    if (fileType) {
      whereClause.fileType = { contains: fileType };
    }

    const attachments = await db.recordAttachment.findMany({
      where: whereClause,
      orderBy: { createdAt: "desc" },
      take: limit,
      include: {
        record: {
          select: {
            date: true,
            title: true,
          },
        },
      },
    });

    return JSON.stringify(
      attachments.map((att) => ({
        id: att.id,
        fileName: att.fileName,
        fileType: att.fileType,
        fileSize: att.fileSize,
        date: att.record?.date,
        relatedTask: att.record?.title,
        syncStatus: att.syncStatus,
        hasExtractedText: !!att.extractedText && att.extractedText.length > 0,
        textPreview: att.extractedText
          ? att.extractedText.slice(0, 300) + (att.extractedText.length > 300 ? "..." : "")
          : null,
        createdAt: att.createdAt,
      }))
    );
  } catch (e) {
    console.error("浏览附件失败:", e);
    return "[]";
  }
}

export async function getAttachmentContent(attachmentId: string): Promise<string> {
  try {
    const attachment = await db.recordAttachment.findUnique({
      where: { id: attachmentId },
    });

    if (!attachment) {
      return JSON.stringify({ error: "附件不存在" });
    }

    if (!attachment.extractedText || attachment.extractedText.length === 0) {
      return JSON.stringify({
        error: "附件文本尚未提取",
        fileName: attachment.fileName,
        fileType: attachment.fileType,
        syncStatus: attachment.syncStatus,
      });
    }

    return JSON.stringify({
      id: attachment.id,
      fileName: attachment.fileName,
      fileType: attachment.fileType,
      fileSize: attachment.fileSize,
      extractedAt: attachment.syncedAt,
      contentLength: attachment.extractedText.length,
      content: attachment.extractedText,
    });
  } catch (e) {
    console.error("获取附件内容失败:", e);
    return JSON.stringify({ error: "获取失败" });
  }
}

export async function getAttachmentsSummaryForDateRange(
  startDate: string,
  endDate: string
): Promise<string> {
  try {
    const attachments = await db.recordAttachment.findMany({
      where: {
        record: {
          date: { gte: startDate, lte: endDate },
        },
        syncStatus: "synced",
      },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        fileName: true,
        fileType: true,
        fileSize: true,
        extractedText: true,
        createdAt: true,
        record: {
          select: {
            date: true,
            title: true,
          },
        },
      },
    });

    const summary = attachments.map((att) => ({
      id: att.id,
      fileName: att.fileName,
      fileType: att.fileType,
      fileSize: att.fileSize,
      relatedDate: att.record?.date,
      relatedTask: att.record?.title,
      uploadedAt: att.createdAt,
      hasContent: !!att.extractedText && att.extractedText.length > 0,
      contentPreview: att.extractedText
        ? att.extractedText.slice(0, 150) + (att.extractedText.length > 150 ? "..." : "")
        : null,
    }));

    const totalAttachments = attachments.length;
    const withContent = summary.filter((s) => s.hasContent).length;
    const typeDistribution: Record<string, number> = {};
    summary.forEach((s) => {
      typeDistribution[s.fileType] = (typeDistribution[s.fileType] || 0) + 1;
    });

    return JSON.stringify({
      totalCount: totalAttachments,
      withExtractedContent: withContent,
      typeDistribution,
      attachments: summary,
    });
  } catch (e) {
    console.error("获取附件摘要失败:", e);
    return JSON.stringify({ error: "获取失败" });
  }
}
