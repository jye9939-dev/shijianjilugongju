import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}分钟`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}小时${m}分钟` : `${h}小时`;
}

export function formatTimeRange(startMinutes: number, endMinutes?: number): string {
  const toTime = (mins: number) => {
    const h = Math.floor(mins / 60).toString().padStart(2, "0");
    const m = (mins % 60).toString().padStart(2, "0");
    return `${h}:${m}`;
  };
  if (endMinutes === undefined) return `${toTime(startMinutes)} - 进行中`;
  return `${toTime(startMinutes)} - ${toTime(endMinutes)}`;
}

export function timeToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(":").map(Number);
  return h * 60 + m;
}

export function minutesToTime(minutes: number): string {
  const h = Math.floor(minutes / 60).toString().padStart(2, "0");
  const m = (minutes % 60).toString().padStart(2, "0");
  return `${h}:${m}`;
}

export function getFileType(fileName: string): string {
  const ext = fileName.split(".").pop()?.toLowerCase() || "";
  const imageExts = ["jpg", "jpeg", "png", "gif", "webp", "svg", "bmp"];
  const videoExts = ["mp4", "webm", "mov", "avi", "mkv"];
  const audioExts = ["mp3", "wav", "ogg", "flac", "aac"];
  const docExts = ["pdf", "doc", "docx", "txt", "md", "rtf", "odt"];
  const codeExts = ["js", "ts", "jsx", "tsx", "py", "java", "c", "cpp", "go", "rs", "html", "css", "json", "yaml", "yml", "xml"];
  const archiveExts = ["zip", "rar", "7z", "tar", "gz"];

  if (imageExts.includes(ext)) return "image";
  if (videoExts.includes(ext)) return "video";
  if (audioExts.includes(ext)) return "audio";
  if (docExts.includes(ext)) return "document";
  if (codeExts.includes(ext)) return "code";
  if (archiveExts.includes(ext)) return "archive";
  return "other";
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

const GOLDEN_ANGLE = 137.508;
export function generateTagColor(index: number): { color: string; colorIndex: number } {
  const hue = (index * GOLDEN_ANGLE) % 360;
  return {
    color: `hsl(${hue}, 70%, 50%)`,
    colorIndex: index,
  };
}

export function getSyncStatusInfo(status: string): { label: string; variant: string; icon: string } {
  switch (status) {
    case "synced":
      return { label: "已归档", variant: "success", icon: "CheckCircle" };
    case "failed":
      return { label: "归档失败", variant: "destructive", icon: "AlertCircle" };
    case "extracting":
      return { label: "提取中...", variant: "outline", icon: "Loader2" };
    case "classifying":
      return { label: "分类中...", variant: "outline", icon: "Loader2" };
    default:
      return { label: "等待处理", variant: "outline", icon: "Clock" };
  }
}
