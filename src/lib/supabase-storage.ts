import { getSupabase } from "./supabase";

export const SUPABASE_STORAGE_BUCKET = "timevault-files";

export type StorageUploadResult = {
  ok: boolean;
  path?: string;
  publicUrl?: string;
  error?: string;
};

function normalizeStoragePath(path: string) {
  return path.replace(/\\/g, "/").replace(/^\/+/, "");
}

export function isSupabaseStorageConfigured() {
  return !!getSupabase();
}

export async function uploadBufferToSupabaseStorage(
  objectPath: string,
  buffer: Buffer,
  contentType = "application/octet-stream"
): Promise<StorageUploadResult> {
  const supabase = getSupabase();
  if (!supabase) {
    return { ok: false, error: "Supabase is not configured" };
  }

  const path = normalizeStoragePath(objectPath);
  const { error } = await supabase.storage
    .from(SUPABASE_STORAGE_BUCKET)
    .upload(path, buffer, {
      contentType,
      upsert: true,
    });

  if (error) {
    return { ok: false, path, error: error.message };
  }

  const { data } = supabase.storage.from(SUPABASE_STORAGE_BUCKET).getPublicUrl(path);
  return { ok: true, path, publicUrl: data.publicUrl };
}

export async function downloadBufferFromSupabaseStorage(
  objectPath: string
): Promise<{ ok: boolean; buffer?: Buffer; error?: string }> {
  const supabase = getSupabase();
  if (!supabase) {
    return { ok: false, error: "Supabase is not configured" };
  }

  const { data, error } = await supabase.storage
    .from(SUPABASE_STORAGE_BUCKET)
    .download(normalizeStoragePath(objectPath));

  if (error || !data) {
    return { ok: false, error: error?.message || "File not found in Supabase Storage" };
  }

  return { ok: true, buffer: Buffer.from(await data.arrayBuffer()) };
}

export async function removeFromSupabaseStorage(objectPaths: string[]) {
  const supabase = getSupabase();
  if (!supabase || objectPaths.length === 0) return;

  const paths = objectPaths.map(normalizeStoragePath);
  await supabase.storage.from(SUPABASE_STORAGE_BUCKET).remove(paths);
}
