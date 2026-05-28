import fs from "fs";
import path from "path";
import { v4 as uuidv4 } from "uuid";
import crypto from "crypto";
import { db } from "./db";
import { extractTextFromFile, classifyParaPath, ensureDirectoryExists } from "./file-utils";
import { updateFtsIndex } from "./ai/rag-helper";
import {
  removeFromSupabaseStorage,
  uploadBufferToSupabaseStorage,
} from "./supabase-storage";

type SyncStatus = "pending" | "extracting" | "classifying" | "synced" | "failed";

const VAULT_ROOT = path.join(process.cwd(), "vault");

export async function processAttachmentSync(attachmentId: string): Promise<void> {
  const att = await db.recordAttachment.findUnique({
    where: { id: attachmentId },
  });
  if (!att) return;

  try {
    await db.recordAttachment.update({
      where: { id: att.id },
      data: { syncStatus: "extracting", syncError: null },
    });

    const text = await extractTextFromFile(att.filePath, att.fileType);
    await db.recordAttachment.update({
      where: { id: att.id },
      data: { extractedText: text || null },
    });

    await db.recordAttachment.update({
      where: { id: att.id },
      data: { syncStatus: "classifying" },
    });

    const now = new Date();
    const monthFolder = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const targetPath = `Inbox/未分类/${monthFolder}`;

    const destDir = path.join(VAULT_ROOT, "kb", targetPath);
    ensureDirectoryExists(destDir);

    const destPath = path.join(destDir, att.storedName);
    if (fs.existsSync(att.filePath) && !fs.existsSync(destPath)) {
      fs.copyFileSync(att.filePath, destPath);
    }

    let contentHash: string | null = null;
    if (fs.existsSync(destPath)) {
      const fileBuffer = fs.readFileSync(destPath);
      contentHash = crypto.createHash("sha256").update(fileBuffer).digest("hex");
      await uploadBufferToSupabaseStorage(`kb/${att.storedName}`, fileBuffer);
    }

    const existingByHash = contentHash
      ? await db.kbFile.findFirst({ where: { contentHash } })
      : null;

    let kbFile;
    if (existingByHash) {
      kbFile = existingByHash;
      await db.kbFile.update({
        where: { id: kbFile.id },
        data: { version: { increment: 1 } },
      });

      const currentLinks = (() => {
        try {
          return JSON.parse(kbFile.linkedRecordIds || "[]") as string[];
        } catch {
          return [];
        }
      })();

      if (!currentLinks.includes(att.recordId)) {
        currentLinks.push(att.recordId);
        await db.kbFile.update({
          where: { id: kbFile.id },
          data: { linkedRecordIds: JSON.stringify(currentLinks) },
        });
      }
    } else {
      kbFile = await db.kbFile.create({
        data: {
          title: att.fileName.replace(/\.[^/.]+$/, ""),
          fileName: att.fileName,
          fileType: att.fileType,
          fileSize: att.fileSize,
          filePath: destPath,
          extractedText: text || null,
          folderName: targetPath,
          contentHash,
          linkedRecordIds: JSON.stringify([att.recordId]),
          tags: JSON.stringify([]),
        },
      });

      if (text && text.length > 0) {
        const record = await db.timeRecord.findUnique({
          where: { id: att.recordId },
        });
        const ftsOk = await updateFtsIndex(
          kbFile.id,
          kbFile.title || kbFile.fileName,
          text,
          kbFile.fileName,
          record?.tagIds || "[]",
          "kb_doc",
          kbFile.id,
          record?.date
        );
        if (!ftsOk) {
          console.warn(`FTS 索引创建失败（非致命）: ${att.fileName}，知识库文件已正常创建`);
        }
      }

      const folderParts = targetPath.split("/");
      let parentId: string | null = null;

      for (let i = 0; i < folderParts.length; i++) {
        const folderName = folderParts[i];
        let paraCategory: string | null = null;
        if (i === 0) {
          if (folderName === "Inbox") {
            paraCategory = "inbox";
          } else if (folderName.endsWith("s")) {
            paraCategory = folderName.slice(0, -1).toLowerCase();
          }
        }

        const existingFolder: { id: string; paraCategory: string | null } | null = await db.kbFolder.findFirst({
          where: {
            name: folderName,
            parentId: parentId,
          },
        });

        if (existingFolder) {
          if (paraCategory && !existingFolder.paraCategory) {
            await db.kbFolder.update({
              where: { id: existingFolder.id },
              data: { paraCategory: paraCategory as any },
            });
          }
          parentId = existingFolder.id;
        } else {
          const createData: any = {
            name: folderName,
            parentId,
          };
          if (paraCategory) {
            createData.paraCategory = paraCategory;
          }
          const newFolder: { id: string } = await db.kbFolder.create({
            data: createData,
          });
          parentId = newFolder.id;
        }
      }

      if (parentId) {
        await db.kbFile.update({
          where: { id: kbFile.id },
          data: { folderId: parentId },
        });
      }
    }

    await db.recordAttachment.update({
      where: { id: att.id },
      data: {
        syncStatus: "synced",
        kbFileId: kbFile.id,
        folderName: targetPath,
        syncError: null,
        syncedAt: new Date(),
      },
    });
  } catch (error: any) {
    const errMsg = error.message || String(error);
    console.error("附件同步失败:", errMsg);
    await db.recordAttachment.update({
      where: { id: att.id },
      data: {
        syncStatus: "failed",
        syncError: errMsg.slice(0, 500),
      },
    });
  }
}

export async function retryFailedAttachment(attachmentId: string): Promise<boolean> {
  const att = await db.recordAttachment.findUnique({ where: { id: attachmentId } });
  if (!att || att.syncStatus !== "failed") return false;

  try {
    await processAttachmentSync(attachmentId);
    return true;
  } catch {
    return false;
  }
}

export async function cleanupDeletedAttachment(attachmentId: string): Promise<void> {
  try {
    const att = await db.recordAttachment.findUnique({
      where: { id: attachmentId },
    });
    if (!att) return;

    if (att.filePath && fs.existsSync(att.filePath)) {
      fs.unlinkSync(att.filePath);
    }

    await removeFromSupabaseStorage([
      `attachments/${att.storedName}`,
      `kb/${att.storedName}`,
    ]);

    if (att.kbFileId) {
      const kbFile = await db.kbFile.findUnique({
        where: { id: att.kbFileId },
      });

      if (kbFile) {
        if (kbFile.filePath && fs.existsSync(kbFile.filePath)) {
          fs.unlinkSync(kbFile.filePath);
        }

        try {
          await db.$executeRaw`DELETE FROM kb_fts_index WHERE source_id = ${kbFile.id}`;
        } catch {}

        await db.kbFile.delete({ where: { id: kbFile.id } });
      }
    }

    await db.recordAttachment.delete({
      where: { id: attachmentId },
    });
  } catch (error) {
    console.error("清理附件失败:", error);
  }
}
