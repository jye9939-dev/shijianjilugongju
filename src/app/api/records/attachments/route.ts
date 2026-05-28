import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import path from "path";
import fs from "fs";
import { v4 as uuidv4 } from "uuid";
import { processAttachmentSync } from "@/lib/kb-sync-engine";
import { getFileType } from "@/lib/utils";
import {
  downloadBufferFromSupabaseStorage,
  uploadBufferToSupabaseStorage,
} from "@/lib/supabase-storage";

const VAULT_ROOT = path.join(process.cwd(), "vault");

function getMimeType(fileName: string) {
  const ext = path.extname(fileName).toLowerCase();
  const mimeTypes: Record<string, string> = {
    ".pdf": "application/pdf",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".gif": "image/gif",
    ".webp": "image/webp",
    ".svg": "image/svg+xml",
    ".mp4": "video/mp4",
    ".mp3": "audio/mpeg",
    ".wav": "audio/wav",
    ".txt": "text/plain; charset=utf-8",
    ".md": "text/markdown; charset=utf-8",
    ".json": "application/json",
  };
  return mimeTypes[ext] || "application/octet-stream";
}

function bufferToArrayBuffer(buffer: Buffer) {
  const arrayBuffer = new ArrayBuffer(buffer.byteLength);
  new Uint8Array(arrayBuffer).set(buffer);
  return arrayBuffer;
}

function ensureAttachmentsDir() {
  const dir = path.join(VAULT_ROOT, "attachments");
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const recordId = searchParams.get("recordId");
    const storedName = searchParams.get("storedName");

    if (storedName) {
      const filePath = path.join(VAULT_ROOT, "attachments", storedName);
      let buffer: Buffer | null = null;

      if (fs.existsSync(filePath)) {
        buffer = fs.readFileSync(filePath);
      } else {
        const cloudFile = await downloadBufferFromSupabaseStorage(`attachments/${storedName}`);
        if (cloudFile.ok && cloudFile.buffer) {
          buffer = cloudFile.buffer;
          ensureAttachmentsDir();
          fs.writeFileSync(filePath, buffer);
        }
      }

      if (buffer) {
        return new NextResponse(bufferToArrayBuffer(buffer), {
          headers: {
            "Content-Type": getMimeType(storedName),
            "Content-Disposition": `inline; filename="${storedName}"`,
          },
        });
      }

      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    if (recordId) {
      const attachments = await db.recordAttachment.findMany({
        where: { recordId },
        orderBy: { createdAt: "desc" },
      });
      return NextResponse.json(attachments);
    }

    return NextResponse.json([]);
  } catch (error) {
    console.error("Failed to load attachments:", error);
    return NextResponse.json({ error: "Failed to load attachments" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const files = formData.getAll("files") as File[];
    const recordId = formData.get("recordId") as string;

    if (!recordId) {
      return NextResponse.json({ error: "Missing recordId" }, { status: 400 });
    }

    const results = [];

    for (const f of files) {
      if (!(f instanceof File)) continue;

      const storedName = `${uuidv4()}${path.extname(f.name)}`;
      const fileType = getFileType(f.name);
      const filePath = path.join(VAULT_ROOT, "attachments", storedName);

      ensureAttachmentsDir();

      const bytes = Buffer.from(await f.arrayBuffer());
      fs.writeFileSync(filePath, bytes);

      const cloudUpload = await uploadBufferToSupabaseStorage(
        `attachments/${storedName}`,
        bytes,
        f.type || getMimeType(f.name)
      );

      const attachment = await db.recordAttachment.create({
        data: {
          recordId,
          fileName: f.name,
          storedName,
          filePath,
          fileType,
          fileSize: f.size,
          syncStatus: "pending",
          syncError: cloudUpload.ok ? null : `Supabase Storage upload failed: ${cloudUpload.error}`,
        },
      });

      results.push(attachment);

      processAttachmentSync(attachment.id).catch((err) => {
        console.error("Attachment background sync failed:", err);
      });
    }

    return NextResponse.json(results);
  } catch (error) {
    console.error("Attachment upload failed:", error);
    return NextResponse.json({ error: "Failed to upload attachment" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Missing ID" }, { status: 400 });
    }

    const { cleanupDeletedAttachment } = await import("@/lib/kb-sync-engine");
    await cleanupDeletedAttachment(id);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Attachment delete failed:", error);
    return NextResponse.json({ error: "Failed to delete attachment" }, { status: 500 });
  }
}
