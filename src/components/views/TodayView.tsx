"use client";

import React, { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { format, parseISO } from "date-fns";
import { zhCN } from "date-fns/locale";
import {
  Timer as TimerIcon,
  Play,
  Pause,
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Sparkles,
  FileText,
  Loader2,
  X,
  Save,
  Clock,
  Paperclip,
  FolderOpen,
  Eye,
  Download,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { cn, formatDuration, timeToMinutes, minutesToTime } from "@/lib/utils";

function ClockRing({ records, tags }: { records: any[]; tags: any[] }) {
  const size = 240;
  const center = size / 2;
  const radius = size / 2 - 18;
  const innerRadius = radius * 0.52;

  if (records.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center" style={{ width: size, height: size }}>
        <Clock size={36} className="text-muted-foreground/30 mb-2" />
        <span className="text-xs text-muted-foreground">暂无时间记录</span>
      </div>
    );
  }

  const tagColorMap = new Map(tags.map((t) => [t.id, t.color]));
  const defaultColors = ["#f59e0b", "#10b981", "#8b5cf6", "#ef4444", "#06b6d4", "#ec4899", "#f97316", "#14b8a6"];

  function polarToCartesian(angleDeg: number, r: number) {
    const angleRad = ((angleDeg - 90) * Math.PI) / 180;
    return {
      x: center + r * Math.cos(angleRad),
      y: center + r * Math.sin(angleRad),
    };
  }

  function describeArc(startAngle: number, endAngle: number, r: number) {
    const start = polarToCartesian(startAngle, r);
    const end = polarToCartesian(endAngle, r);
    const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";
    return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArcFlag} 1 ${end.x} ${end.y}`;
  }

  function timeToAngle(startMin: number, endMin: number): { start: number; end: number } {
    return {
      start: (startMin / (24 * 60)) * 360,
      end: (endMin / (24 * 60)) * 360,
    };
  }

  const segments: { start: number; end: number; color: string; title: string }[] = [];

  for (const record of records) {
    const startM = typeof record.startMinutes === 'number' ? record.startMinutes : Number(record.startMinutes) || 0;
    const endM = record.endMinutes ? (typeof record.endMinutes === 'number' ? record.endMinutes : Number(record.endMinutes)) : null;

    if (!endM || endM <= startM) continue;

    const { start, end } = timeToAngle(startM, endM);
    let color = "#94a3b8";
    const recordTagIds = record.tagIds || [];
    if (recordTagIds.length > 0) {
      color = tagColorMap.get(recordTagIds[0]) || defaultColors[segments.length % defaultColors.length];
    }
    segments.push({ start, end, color, title: record.title });
  }

  segments.sort((a, b) => a.start - b.start);

  const hourMarks = Array.from({ length: 24 }, (_, i) => i);
  const labelRadius = radius + 13;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="overflow-visible">
      <defs>
        {segments.map((seg, idx) => (
          <linearGradient key={idx} id={`grad-${idx}`}>
            <stop offset="0%" stopColor={seg.color} stopOpacity={0.85} />
            <stop offset="100%" stopColor={seg.color} stopOpacity={1} />
          </linearGradient>
        ))}
      </defs>

      {hourMarks.map((h) => {
        const angle = (h / 24) * 360;
        const inner = polarToCartesian(angle, radius - 4);
        const outer = polarToCartesian(angle, radius + 2);
        return (
          <line key={h} x1={inner.x} y1={inner.y} x2={outer.x} y2={outer.y}
            stroke={h % 6 === 0 ? "#94a3b8" : "#cbd5e1"} strokeWidth={h % 6 === 0 ? 1.5 : 0.8}
          />
        );
      })}

      {hourMarks.map((h) => {
        if (h % 3 !== 0) return null;
        const angle = (h / 24) * 360;
        const pos = polarToCartesian(angle, labelRadius + 2);
        return (
          <text key={h} x={pos.x} y={pos.y} textAnchor="middle" dominantBaseline="central"
            fill="#64748b" fontSize={9.5} fontWeight="500">
            {String(h).padStart(2, "0")}
          </text>
        );
      })}

      {segments.map((seg, idx) => (
        <g key={idx}>
          <path d={describeArc(seg.start, seg.end, radius)} fill="none"
            stroke={`url(#grad-${idx})`} strokeWidth={radius - innerRadius}
            strokeLinecap="butt" />
          {seg.end - seg.start > 6 && (() => {
            const midAngle = seg.start + (seg.end - seg.start) / 2;
            const labelPos = polarToCartesian(midAngle, (radius + innerRadius) / 2);
            const titleShort = seg.title.length > 7 ? seg.title.slice(0, 6) + ".." : seg.title;
            return (
              <text x={labelPos.x} y={labelPos.y} textAnchor="middle" dominantBaseline="central"
                fill="#fff" fontSize={7} fontWeight="600" pointerEvents="none"
                style={{ textShadow: "0 1px 3px rgba(0,0,0,0.75)" }}>
                {titleShort}
              </text>
            );
          })()}
        </g>
      ))}

      <circle cx={center} cy={center} r={innerRadius - 2} fill="oklch(0.985 0 0)" stroke="#e2e8f0" strokeWidth={1} />
      <text x={center} y={center - 5} textAnchor="middle" dominantBaseline="central"
        className="fill-muted-foreground" fontSize={11} fontWeight="600">
        今日时间分布
      </text>
      {(() => {
        const totalMins = records.reduce((s, r) => s + ((r.endMinutes ? (typeof r.endMinutes === 'number' ? r.endMinutes : Number(r.endMinutes)) : 0) - (typeof r.startMinutes === 'number' ? r.startMinutes : Number(r.startMinutes))), 0);
        const h = Math.floor(totalMins / 60);
        const m = totalMins % 60;
        return (
          <text x={center} y={center + 12} textAnchor="middle" dominantBaseline="central"
            fill="#64748b" fontSize={13} fontWeight="700">
            {h}h{String(m).padStart(2, "0")}m
          </text>
        );
      })()}
    </svg>
  );
}

function FileUploadSection({
  recordId,
  onUploaded,
  existingAttachments,
}: {
  recordId: string;
  onUploaded: () => void;
  existingAttachments?: any[];
}) {
  const [uploading, setUploading] = useState(false);
  const [attachments, setAttachments] = useState<any[]>(existingAttachments || []);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const dirInputRef = React.useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [previewAttachment, setPreviewAttachment] = useState<any | null>(null);

  useEffect(() => {
    setAttachments(existingAttachments || []);
  }, [existingAttachments]);

  async function uploadFiles(fileList: FileList | File[]) {
    if (!recordId || fileList.length === 0) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("recordId", recordId);
      Array.from(fileList).forEach((f) => formData.append("files", f));
      const res = await fetch("/api/records/attachments", { method: "POST", body: formData });
      if (res.ok) {
        const data = await res.json();
        setAttachments((prev) => [...prev, ...data]);
        onUploaded();
        setTimeout(() => refreshAttachmentStatuses(), 3000);
      }
    } catch {}
    setUploading(false);
  }

  async function refreshAttachmentStatuses() {
    try {
      const res = await fetch(`/api/records/attachments?recordId=${recordId}`);
      if (res.ok) {
        const data = await res.json();
        setAttachments(data);
      }
    } catch {}
  }

  async function handleRetry(attId: string) {
    setRetryingId(attId);
    try {
      const res = await fetch("/api/records/attachments/retry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attachmentId: attId }),
      });
      if (res.ok) {
        setTimeout(() => refreshAttachmentStatuses(), 2000);
      }
    } catch {}
    setRetryingId(null);
  }

  async function handleRemove(attId: string) {
    try {
      await fetch(`/api/records/attachments?id=${attId}`, { method: "DELETE" });
      setAttachments((prev) => prev.filter((a) => a.id !== attId));
      onUploaded();
    } catch {}
  }

  async function handlePreview(att: any) {
    if (att.extractedText && att.extractedText.length > 0) {
      setPreviewAttachment(att);
    } else {
      try {
        const res = await fetch(`/api/records/attachments?storedName=${att.storedName}`);
        if (res.ok) {
          window.open(`/api/records/attachments?storedName=${att.storedName}`, '_blank');
        }
      } catch {}
    }
  }

  function getFileIcon(fileType?: string) {
    if (!fileType) return <FileText size={14} />;
    const type = fileType.toLowerCase();
    if (type.includes('pdf')) return <FileText size={14} className="text-red-500" />;
    if (type.includes('image')) return <Eye size={14} className="text-blue-500" />;
    if (type.includes('doc') || type.includes('word')) return <FileText size={14} className="text-blue-600" />;
    if (type.includes('sheet') || type.includes('excel')) return <FileText size={14} className="text-green-600" />;
    if (type.includes('code') || type.includes('txt') || type.includes('md')) return <FileText size={14} className="text-gray-500" />;
    return <FileText size={14} />;
  }

  function formatFileSize(bytes?: number): string {
    if (!bytes) return '';
    if (bytes < 1024) return bytes + 'B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + 'KB';
    return (bytes / (1024 * 1024)).toFixed(1) + 'MB';
  }

  return (
    <div>
      <label className="text-sm font-medium mb-1.5 block flex items-center gap-1.5">
        <Paperclip size={14} /> 附件
        {attachments.length > 0 && (
          <span className="text-xs text-muted-foreground font-normal">({attachments.length} 个文件)</span>
        )}
      </label>

      <div
        className={cn(
          "border-2 border-dashed rounded-lg p-4 text-center transition-colors cursor-pointer",
          dragOver ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-primary/50 hover:bg-accent/30"
        )}
        onClick={() => fileInputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (e.dataTransfer.files.length > 0) uploadFiles(e.dataTransfer.files);
        }}
      >
        <input ref={fileInputRef} type="file" multiple className="hidden" onChange={(e) => e.target.files && uploadFiles(e.target.files)} />
        <FolderOpen size={24} className="mx-auto text-muted-foreground/40 mb-1" />
        <p className="text-xs text-muted-foreground">
          点击或拖拽上传文件 · 支持 PDF / 图片 / 文档 / 代码等
        </p>
        <div className="flex justify-center gap-2 mt-2">
          <Button variant="outline" size="sm" className="h-7 text-[11px]" onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }} disabled={uploading}>
            <Paperclip size={12} className="mr-1" /> 选择文件
          </Button>
        </div>
        {uploading && (
          <div className="mt-2 flex items-center justify-center gap-1.5 text-xs text-primary">
            <Loader2 size={14} className="animate-spin" />
            上传中...
          </div>
        )}
      </div>

      {attachments.length > 0 && (
        <div className="mt-3 space-y-2 max-h-[240px] overflow-y-auto custom-scroll">
          <div className="text-xs text-muted-foreground px-1">已上传的附件：</div>
          {attachments.map((att) => {
            const isFailed = att.syncStatus === "failed";
            const isSynced = att.syncStatus === "synced";
            const hasContent = att.extractedText && att.extractedText.length > 0;

            return (
              <div
                key={att.id}
                className={cn(
                  "rounded-md border group transition-all",
                  isFailed ? "bg-destructive/5 border-destructive/30" : "bg-muted/30 border-transparent hover:bg-muted/50 hover:border-primary/20"
                )}
              >
                <div className="flex items-center gap-2 px-2.5 py-2">
                  {getFileIcon(att.fileType)}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-xs font-medium">{att.fileName}</span>
                      {att.fileSize && (
                        <span className="text-[10px] text-muted-foreground shrink-0">
                          {formatFileSize(att.fileSize)}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <Badge
                        variant={isFailed ? "destructive" : isSynced ? "success" : "outline"}
                        className="text-[9px] py-0 shrink-0"
                      >
                        {att.syncStatus === "synced"
                          ? hasContent ? "✓ 已归档+内容" : "✓ 已归档"
                          : att.syncStatus === "failed"
                            ? "✕ 失败"
                            : att.syncStatus === "extracting"
                              ? "提取中..."
                              : att.syncStatus === "classifying"
                                ? "分类中..."
                                : "等待中"}
                      </Badge>
                      {hasContent && (
                        <span className="text-[9px] text-emerald-600 shrink-0">📄 可分析</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                    {(hasContent || ['image', 'pdf'].some(t => att.fileType?.toLowerCase().includes(t))) && (
                      <button
                        onClick={() => handlePreview(att)}
                        className="p-1 rounded hover:bg-accent text-muted-foreground hover:text-primary transition-colors"
                        title="预览内容"
                      >
                        <Eye size={12} />
                      </button>
                    )}

                    {isFailed && (
                      <button
                        onClick={() => handleRetry(att.id)}
                        disabled={retryingId === att.id}
                        className="p-1 rounded hover:bg-destructive/10 text-destructive transition-colors"
                        title="重试同步"
                      >
                        {retryingId === att.id ? <Loader2 size={12} className="animate-spin" /> : <Download size={12} />}
                      </button>
                    )}

                    <button
                      onClick={() => handleRemove(att.id)}
                      className="p-1 rounded hover:bg-destructive/10 text-destructive transition-colors"
                      title="删除"
                    >
                      <X size={12} />
                    </button>
                  </div>
                </div>

                {isFailed && att.syncError && (
                  <div className="mx-2.5 mb-1.5 px-2 py-1 rounded bg-destructive/5 text-[10px] text-destructive/70 leading-relaxed truncate" title={att.syncError}>
                    ⚠ {att.syncError}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {previewAttachment && (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setPreviewAttachment(null)}>
          <div className="bg-background rounded-xl shadow-2xl max-w-2xl w-full max-h-[80vh] overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between p-4 border-b">
              <h3 className="font-semibold text-sm truncate pr-4">{previewAttachment.fileName}</h3>
              <button onClick={() => setPreviewAttachment(null)} className="p-1.5 rounded-lg hover:bg-accent">
                <X size={16} />
              </button>
            </div>
            <div className="p-4 overflow-y-auto max-h-[calc(80vh-60px)]">
              {previewAttachment.extractedText ? (
                <pre className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground bg-muted/30 p-4 rounded-lg">
                  {previewAttachment.extractedText}
                </pre>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  暂无文本内容可预览
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function EditRecordDialog({
  record,
  tags,
  onClose,
  onSave,
}: {
  record: any;
  tags: any[];
  onClose: () => void;
  onSave: (data: any) => void;
}) {
  const [title, setTitle] = useState(record.title || "");
  const [startTime, setStartTime] = useState(record.startTime || "");
  const [endTime, setEndTime] = useState(record.endTime || "");
  const [note, setNote] = useState(record.note || "");
  const [selectedTags, setSelectedTags] = useState<string[]>(record.tagIds || []);
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    setSaving(true);
    try {
      await onSave({
        id: record.id,
        title,
        startTime,
        endTime: endTime || null,
        note: note || null,
        tagIds: selectedTags,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  }

  function toggleTag(tagId: string) {
    setSelectedTags((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <Card className="w-full max-w-lg mx-4 shadow-2xl max-h-[90vh] overflow-y-auto custom-scroll">
        <CardHeader className="flex flex-row items-center justify-between pb-3 sticky top-0 bg-card z-10">
          <CardTitle className="text-base">编辑记录</CardTitle>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onClose}>
            <X size={18} />
          </Button>
        </CardHeader>
        <CardContent className="space-y-4 pb-6">
          <div>
            <label className="text-sm font-medium mb-1 block">标题</label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="任务名称" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium mb-1 block">开始时间</label>
              <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">结束时间</label>
              <Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="text-sm font-medium mb-1 block">备注</label>
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="可选备注..." rows={2} />
          </div>
          <div>
            <label className="text-sm font-medium mb-1.5 block">标签</label>
            <div className="flex flex-wrap gap-1.5">
              {tags.map((tag) => (
                <button
                  key={tag.id}
                  onClick={() => toggleTag(tag.id)}
                  className={cn(
                    "px-2.5 py-1 rounded-full text-xs font-medium transition-all border",
                    selectedTags.includes(tag.id)
                      ? "border-current shadow-sm"
                      : "border-transparent bg-muted hover:bg-muted/80"
                  )}
                  style={
                    selectedTags.includes(tag.id)
                      ? { color: tag.color, backgroundColor: `${tag.color}15` }
                      : {}
                  }
                >
                  {tag.name}
                </button>
              ))}
            </div>
          </div>

          <FileUploadSection
            recordId={record.id}
            onUploaded={() => {}}
            existingAttachments={record.attachments}
          />

          <div className="flex gap-2 pt-2">
            <Button onClick={handleSave} disabled={saving || !title.trim()} className="flex-1">
              {saving ? <Loader2 size={16} className="animate-spin mr-1" /> : <Save size={16} className="mr-1" />}
              保存修改
            </Button>
            <Button variant="outline" onClick={onClose}>取消</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function AddRecordDialog({
  selectedDate,
  tags,
  onClose,
  onSaved,
}: {
  selectedDate: string;
  tags: any[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [note, setNote] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [createdRecordId, setCreatedRecordId] = useState<string | null>(null);
  const [attachments, setAttachments] = useState<any[]>([]);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  async function handleSave() {
    if (createdRecordId) { onClose(); return; }
    setSaving(true);
    try {
      const res = await fetch("/api/records", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: selectedDate,
          startTime: startTime || "00:00",
          endTime: endTime || null,
          title: title || "未命名任务",
          note: note || null,
          tagIds: selectedTags,
          isSupplement: true,
        }),
      });
      if (res.ok) {
        const newRecord = await res.json();
        setCreatedRecordId(newRecord.id);
        onSaved();
      }
    } finally {
      setSaving(false);
    }
  }

  async function uploadFiles(fileList: FileList | File[]) {
    if (!createdRecordId || fileList.length === 0) return;
    setUploadingFiles(true);
    try {
      const formData = new FormData();
      formData.append("recordId", createdRecordId);
      Array.from(fileList).forEach((f) => formData.append("files", f));
      const res = await fetch("/api/records/attachments", { method: "POST", body: formData });
      if (res.ok) {
        const data = await res.json();
        setAttachments((prev) => [...prev, ...data]);
        onSaved();
      }
    } catch {}
    setUploadingFiles(false);
  }

  async function handleRemove(attId: string) {
    try {
      await fetch(`/api/records/attachments?id=${attId}`, { method: "DELETE" });
      setAttachments((prev) => prev.filter((a) => a.id !== attId));
    } catch {}
  }

  function toggleTag(tagId: string) {
    setSelectedTags((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <Card className="w-full max-w-lg mx-4 shadow-2xl max-h-[90vh] overflow-y-auto custom-scroll">
        <CardHeader className="flex flex-row items-center justify-between pb-3 sticky top-0 bg-card z-10">
          <CardTitle className="text-base">补充记录</CardTitle>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onClose}>
            <X size={18} />
          </Button>
        </CardHeader>
        <CardContent className="space-y-4 pb-6">
          <div>
            <label className="text-sm font-medium mb-1 block">标题</label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="做了什么？" disabled={!!createdRecordId} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium mb-1 block">开始时间</label>
              <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} disabled={!!createdRecordId} />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">结束时间</label>
              <Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} disabled={!!createdRecordId} />
            </div>
          </div>
          <div>
            <label className="text-sm font-medium mb-1 block">备注</label>
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="可选备注..." rows={2} disabled={!!createdRecordId} />
          </div>
          <div>
            <label className="text-sm font-medium mb-1.5 block">标签</label>
            <div className="flex flex-wrap gap-1.5">
              {tags.map((tag) => (
                <button
                  key={tag.id}
                  onClick={() => !createdRecordId && toggleTag(tag.id)}
                  className={cn(
                    "px-2.5 py-1 rounded-full text-xs font-medium transition-all border",
                    selectedTags.includes(tag.id)
                      ? "border-current shadow-sm"
                      : "border-transparent bg-muted hover:bg-muted/80"
                  )}
                  style={
                    selectedTags.includes(tag.id)
                      ? { color: tag.color, backgroundColor: `${tag.color}15` }
                      : {}
                  }
                >
                  {tag.name}
                </button>
              ))}
            </div>
          </div>

          {!createdRecordId ? (
            <Button
              onClick={handleSave}
              disabled={saving || !title.trim()}
              className="w-full"
            >
              {saving ? <Loader2 size={16} className="animate-spin mr-1" /> : <Save size={16} className="mr-1" />}
              先保存记录，再上传附件
            </Button>
          ) : (
            <>
              <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 size={14} /> 记录已保存！现在可以上传附件到知识库了
              </div>

              <FileUploadSection
                recordId={createdRecordId}
                onUploaded={() => {}}
                existingAttachments={[]}
              />

              <Button variant="outline" onClick={onClose} className="w-full">
                完成
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export function TodayView() {
  const {
    selectedDate,
    records,
    tags,
    timerActive,
    timerSeconds,
    timerTagIds,
    timerTitle,
    setTimerActive,
    setTimerSeconds,
    setTimerTagIds,
    setTimerTitle,
    setRecords,
    setTags,
    editPanelOpen,
    setEditPanelOpen,
    editingRecord,
    setEditingRecord,
  } = useStore();

  const timerRef = useRef({
    running: false,
    startTime: null as number | null,
    intervalId: null as ReturnType<typeof setInterval> | null,
  });

  const [reviewData, setReviewData] = useState<{
    aiAutoReview?: string;
    manualReview?: string;
    aiFeedback?: string;
    defaultReviewType: string;
    isGenerated: boolean;
  } | null>(null);

  const [aiReviewLoading, setAiReviewLoading] = useState(false);
  const [manualReviewText, setManualReviewText] = useState("");
  const [aiFeedbackLoading, setAiFeedbackLoading] = useState(false);
  const [showManualReview, setShowManualReview] = useState(false);
  const [showAiReview, setShowAiReview] = useState(true);
  const [lastTimerRecordId, setLastTimerRecordId] = useState<string | null>(null);

  useEffect(() => {
    fetchTags();
    fetchRecords();
    fetchReview();
  }, [selectedDate]);

  useEffect(() => {
    if (timerRef.current.running) {
      const id = setInterval(() => {
        if (timerRef.current.startTime) {
          setTimerSeconds(Math.floor((Date.now() - timerRef.current.startTime) / 1000));
        }
      }, 1000);
      timerRef.current.intervalId = id;
      return () => clearInterval(id);
    }
  }, [timerActive, setTimerSeconds]);

  async function fetchTags() {
    try {
      const res = await fetch("/api/tags");
      if (res.ok) {
        const data = await res.json();
        setTags(data);
      }
    } catch (e) {
      console.error("获取标签失败:", e);
    }
  }

  async function fetchRecords() {
    try {
      const res = await fetch(`/api/records?date=${selectedDate}`);
      if (res.ok) {
        const data = await res.json();
        setRecords(
          data.map((r: any) => ({
            ...r,
            tagIds: JSON.parse(r.tagIds || "[]"),
            attachments: r.attachments || [],
          }))
        );
      }
    } catch (e) {
      console.error("获取记录失败:", e);
    }
  }

  async function fetchReview() {
    try {
      const res = await fetch(`/api/reviews?date=${selectedDate}`);
      if (res.ok) {
        const data = await res.json();
        if (data) {
          setReviewData(data);
          setManualReviewText(data.manualReview || "");
        }
      }
    } catch {}
  }

  function doStartTimer() {
    timerRef.current = { running: true, startTime: Date.now(), intervalId: null };
    setTimerActive(true);
    setTimerSeconds(0);
  }

  async function doStopTimer() {
    if (!timerRef.current.startTime) return;
    const startTimeStr = format(new Date(timerRef.current.startTime), "HH:mm");
    const endTimeStr = format(new Date(), "HH:mm");

    try {
      const res = await fetch("/api/records", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: selectedDate,
          startTime: startTimeStr,
          endTime: endTimeStr,
          title: timerTitle || "未命名任务",
          tagIds: timerTagIds,
        }),
      });
      if (res.ok) {
        const newRecord = await res.json();
        setLastTimerRecordId(newRecord.id);
      }
      fetchRecords();
    } catch (e) {
      console.error("保存记录失败:", e);
    }

    timerRef.current = { running: false, startTime: null, intervalId: null };
    setTimerActive(false);
    setTimerSeconds(0);
  }

  async function handleDeleteRecord(id: string) {
    if (!confirm("确定删除这条记录？")) return;
    try {
      await fetch(`/api/records?id=${id}`, { method: "DELETE" });
      fetchRecords();
    } catch {}
  }

  async function handleUpdateRecord(data: any) {
    try {
      await fetch("/api/records", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      fetchRecords();
    } catch (e) {
      console.error("更新记录失败:", e);
    }
  }

  async function handleGenerateAiReview() {
    setAiReviewLoading(true);
    try {
      const res = await fetch("/api/ai/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: selectedDate }),
      });
      if (res.ok) {
        const data = await res.json();
        setReviewData((prev) => (prev ? { ...prev, aiAutoReview: data.content, isGenerated: true } : prev));
        setShowAiReview(true);
      }
    } catch {}
    setAiReviewLoading(false);
  }

  async function handleSaveManualReview() {
    try {
      await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: selectedDate, manualReview: manualReviewText }),
      });
      fetchReview();
    } catch {}
  }

  async function handleAiFeedback() {
    setAiFeedbackLoading(true);
    try {
      const res = await fetch("/api/ai/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: selectedDate, manualReview: manualReviewText }),
      });
      if (res.ok) {
        const data = await res.json();
        setReviewData((prev) => (prev ? { ...prev, aiFeedback: data.feedback } : prev));
      }
    } catch {}
    setAiFeedbackLoading(false);
  }

  async function setDefaultReview(type: string) {
    try {
      await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: selectedDate, defaultReviewType: type }),
      });
      fetchReview();
    } catch {}
  }

  const totalMinutes = records.reduce((sum, r) => sum + ((r.endMinutes || 0) - r.startMinutes), 0);
  const totalHours = Math.floor(totalMinutes / 60);

  return (
    <>
      <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">今天</h1>
        <span className="text-muted-foreground text-sm">
          {format(parseISO(selectedDate), "yyyy年M月d日 EEEE", { locale: zhCN })}
        </span>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <TimerIcon size={18} /> 计时器
          </CardTitle>
        </CardHeader>
            <CardContent>
              <div className="flex flex-col sm:flex-row gap-4 items-start">
                <div className="text-center min-w-[160px]">
                  <div className="text-4xl font-mono font-bold tabular-nums tracking-wider">
                    {String(Math.floor(timerSeconds / 3600)).padStart(2, "0")}:
                    {String(Math.floor((timerSeconds % 3600) / 60)).padStart(2, "0")}:
                    {String(timerSeconds % 60).padStart(2, "0")}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {formatDuration(Math.floor(timerSeconds / 60))}
                  </div>
                </div>

                <div className="flex-1 space-y-3 w-full">
                  <Input
                    placeholder="正在做什么..."
                    value={timerTitle}
                    onChange={(e) => setTimerTitle(e.target.value)}
                    disabled={timerActive}
                  />
                  <div className="flex gap-2">
                    {!timerActive ? (
                      <Button onClick={doStartTimer}>
                        <Play size={16} className="mr-1" /> 开始计时
                      </Button>
                    ) : (
                      <Button variant="destructive" onClick={doStopTimer}>
                        <Pause size={16} className="mr-1" /> 停止并保存
                      </Button>
                    )}
                    <Button variant="outline" onClick={() => setEditPanelOpen(true)}>
                      <Plus size={16} className="mr-1" /> 补充记录
                    </Button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {tags.map((tag) => (
                      <button
                        key={tag.id}
                        onClick={() => {
                          if (timerTagIds.includes(tag.id)) {
                            setTimerTagIds(timerTagIds.filter((id) => id !== tag.id));
                          } else {
                            setTimerTagIds([...timerTagIds, tag.id]);
                          }
                        }}
                        className={cn(
                          "px-2.5 py-1 rounded-full text-xs font-medium transition-all border",
                          timerTagIds.includes(tag.id)
                            ? "border-current shadow-sm"
                            : "border-transparent bg-muted hover:bg-muted/80"
                        )}
                        style={
                          timerTagIds.includes(tag.id)
                            ? { color: tag.color, backgroundColor: `${tag.color}15` }
                            : {}
                        }
                      >
                        {tag.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {lastTimerRecordId && (
            <Card className="border-primary/30 bg-primary/[0.02]">
              <CardContent className="py-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-medium flex items-center gap-1.5 text-primary">
                    <Sparkles size={14} />
                    刚刚记录了「{records.find((r) => r.id === lastTimerRecordId)?.title || "任务"}」
                  </span>
                  <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setLastTimerRecordId(null)}>
                    收起
                  </Button>
                </div>
                <FileUploadSection
                  recordId={lastTimerRecordId}
                  onUploaded={() => fetchRecords()}
                  existingAttachments={[]}
                />
              </CardContent>
            </Card>
          )}

          <div className="grid grid-cols-3 gap-4">
            <Card><CardContent className="pt-5 pb-4 text-center"><div className="text-2xl font-bold">{totalHours}</div><div className="text-xs text-muted-foreground mt-0.5">总小时</div></CardContent></Card>
            <Card><CardContent className="pt-5 pb-4 text-center"><div className="text-2xl font-bold">{records.length}</div><div className="text-xs text-muted-foreground mt-0.5">记录数</div></CardContent></Card>
            <Card><CardContent className="pt-5 pb-4 text-center"><div className="text-2xl font-bold">{new Set(records.flatMap((r) => r.tagIds)).size}</div><div className="text-xs text-muted-foreground mt-0.5">涉及标签</div></CardContent></Card>
          </div>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">时间记录列表</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {records.length === 0 ? (
                <div className="text-center py-10 text-muted-foreground">
                  今天还没有记录，开始计时或补充记录吧
                </div>
              ) : (
                records.map((record) => {
                  const duration = record.endMinutes ? record.endMinutes - record.startMinutes : Date.now() / 60000 - record.startMinutes;
                  const recordTags = record.tagIds.map((id: string) => tags.find((t) => t.id === id)).filter(Boolean);

                  return (
                    <div
                      key={record.id}
                      className="group flex items-center gap-3 p-3 rounded-lg border hover:bg-accent/50 transition-colors"
                    >
                      <div className="w-1 h-12 rounded-full bg-primary/30 shrink-0" />

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium truncate">{record.title}</span>
                          {record.isSupplement && <Badge variant="outline" className="text-xs">补录</Badge>}
                        </div>
                        <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                          <span>{record.startTime}</span>
                          {record.endTime && (<><span>-</span><span>{record.endTime}</span></>)}
                          <span>·</span>
                          <span>{formatDuration(Math.round(duration))}</span>
                          {recordTags.length > 0 && (
                            <>
                              <span>·</span>
                              <span className="flex gap-1">
                                {recordTags.map((t) => (
                                  <span key={t!.id} className="px-1.5 py-0 rounded text-xs" style={{ color: t!.color }}>{t!.name}</span>
                                ))}
                              </span>
                            </>
                          )}
                          {(record.attachments?.length ?? 0) > 0 && (
                            <span className="flex items-center gap-0.5 ml-auto opacity-60"><FileText size={12} />{record.attachments?.length}</span>
                          )}
                        </div>
                        {record.note && <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{record.note}</p>}
                      </div>

                      <div className="opacity-0 group-hover:opacity-100 flex gap-1 shrink-0 transition-opacity">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setEditingRecord(record); setEditPanelOpen(true); }}>
                          <Pencil size={14} />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => record.id && handleDeleteRecord(record.id)}>
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Clock size={18} /> 时间分布
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex justify-center">
                <ClockRing records={records} tags={tags} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center justify-between">
                <span className="flex items-center gap-2"><Sparkles size={18} /> 每日回顾</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className={cn("border-l-4 rounded-r-lg p-4 transition-colors cursor-pointer", reviewData?.defaultReviewType === "ai" ? "border-amber-500 bg-amber-500/5" : "border-transparent hover:bg-muted/50")} onClick={() => setShowAiReview(!showAiReview)}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    {showAiReview ? <ChevronDown size={16} className="text-muted-foreground" /> : <ChevronRight size={16} className="text-muted-foreground" />}
                    <span className="font-medium text-sm flex items-center gap-1.5">
                      AI 自动回顾
                      {reviewData?.defaultReviewType === "ai" && <Badge variant="outline" className="text-xs text-amber-600 border-amber-300">默认</Badge>}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); setDefaultReview("ai"); }} title="设为默认">
                      <CheckCircle2 size={14} className={reviewData?.defaultReviewType === "ai" ? "text-amber-500" : "text-muted-foreground"} />
                    </Button>
                    <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); handleGenerateAiReview(); }} disabled={aiReviewLoading}>
                      {aiReviewLoading ? <Loader2 size={14} className="animate-spin mr-1" /> : <Sparkles size={14} className="mr-1" />} 生成
                    </Button>
                  </div>
                </div>
                {showAiReview && reviewData?.aiAutoReview && <p className="text-sm leading-relaxed whitespace-pre-wrap">{reviewData.aiAutoReview}</p>}
                {showAiReview && !reviewData?.aiAutoReview && <p className="text-sm text-muted-foreground italic">点击「生成」按钮让 AI 为你生成今日回顾</p>}
              </div>

              <Separator />

              <div className={cn("border-l-4 rounded-r-lg p-4 transition-colors cursor-pointer", reviewData?.defaultReviewType === "manual" ? "border-amber-500 bg-amber-500/5" : "border-transparent hover:bg-muted/50")} onClick={() => setShowManualReview(!showManualReview)}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    {showManualReview ? <ChevronDown size={16} className="text-muted-foreground" /> : <ChevronRight size={16} className="text-muted-foreground" />}
                    <span className="font-medium text-sm flex items-center gap-1.5">
                      手动回顾
                      {reviewData?.defaultReviewType === "manual" && <Badge variant="outline" className="text-xs text-amber-600 border-amber-300">默认</Badge>}
                    </span>
                  </div>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); setDefaultReview("manual"); }}>
                    <CheckCircle2 size={14} className={reviewData?.defaultReviewType === "manual" ? "text-amber-500" : "text-muted-foreground"} />
                  </Button>
                </div>
                {showManualReview && (
                  <div className="space-y-2" onClick={(e) => e.stopPropagation()}>
                    <Textarea placeholder="写下今天的感受、收获和反思..." value={manualReviewText} onChange={(e) => setManualReviewText(e.target.value)} onClick={(e) => e.stopPropagation()} rows={4} className="text-sm" />
                    <div className="flex gap-2">
                      <Button size="sm" onClick={(e) => { e.stopPropagation(); handleSaveManualReview(); }}>保存</Button>
                      <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); handleAiFeedback(); }} disabled={aiFeedbackLoading || !manualReviewText.trim()}>
                        {aiFeedbackLoading ? <Loader2 size={14} className="animate-spin mr-1" /> : <Sparkles size={14} className="mr-1" />} AI 反馈
                      </Button>
                    </div>
                    {reviewData?.aiFeedback && <div className="mt-3 p-3 rounded-lg bg-muted/50 text-sm leading-relaxed">{reviewData.aiFeedback}</div>}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
      </div>

      {editPanelOpen && !editingRecord && (
        <AddRecordDialog
          selectedDate={selectedDate}
          tags={tags}
          onClose={() => setEditPanelOpen(false)}
          onSaved={fetchRecords}
        />
      )}

      {editPanelOpen && editingRecord && (
        <EditRecordDialog
          record={editingRecord}
          tags={tags}
          onClose={() => { setEditPanelOpen(false); setEditingRecord(null); }}
          onSave={handleUpdateRecord}
        />
      )}
    </>
  );
}
