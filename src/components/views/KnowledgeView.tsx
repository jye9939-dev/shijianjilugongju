"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useStore } from "@/lib/store";
import {
  FolderOpen,
  FileText,
  Plus,
  Trash2,
  Search,
  ChevronRight,
  ChevronDown,
  FolderTree,
  Grid3X3,
  Clock,
  Eye,
  X,
  Tag,
  Calendar,
  ArrowUpDown,
  FolderPlus,
  Briefcase,
  Heart,
  BookOpen,
  Archive,
  Inbox,
  Sparkles,
  Loader2,
  RefreshCw,
  MoveRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { cn, formatFileSize } from "@/lib/utils";

type ViewMode = "list" | "tree" | "timeline";
type ParaCategory = "project" | "area" | "resource" | "archive" | "inbox";
type SortBy = "date" | "name" | "size" | "type";

const PARA_CONFIG: Record<ParaCategory, { label: string; icon: React.ReactNode; color: string; desc: string }> = {
  project: { label: "项目", icon: <Briefcase size={14} />, color: "text-blue-600 bg-blue-500/10 border-blue-200 dark:border-blue-800", desc: "有明确目标和截止日期的短期任务" },
  area: { label: "领域", icon: <Heart size={14} />, color: "text-emerald-600 bg-emerald-500/10 border-emerald-200 dark:border-emerald-800", desc: "需要持续关注的责任领域" },
  resource: { label: "资源", icon: <BookOpen size={14} />, color: "text-violet-600 bg-violet-500/10 border-violet-200 dark:border-violet-800", desc: "未来可能有用的参考材料" },
  archive: { label: "归档", icon: <Archive size={14} />, color: "text-gray-600 bg-gray-500/10 border-gray-200 dark:border-gray-800", desc: "不再活跃但保留备查的内容" },
  inbox: { label: "收件箱", icon: <Inbox size={14} />, color: "text-amber-600 bg-amber-500/10 border-amber-200 dark:border-amber-800", desc: "待分类的新内容" },
};

function getFileIcon(fileType: string): string {
  if (!fileType) return "📎";
  const t = fileType.toLowerCase();
  if (t.includes("pdf")) return "📕";
  if (t.includes("image") || t.includes("png") || t.includes("jpg") || t.includes("jpeg") || t.includes("gif") || t.includes("svg")) return "🖼️";
  if (t.includes("video") || t.includes("mp4") || t.includes("avi")) return "🎬";
  if (t.includes("audio") || t.includes("mp3") || t.includes("wav")) return "🎵";
  if (t.includes("sheet") || t.includes("excel") || t.includes("csv") || t.includes("xls")) return "📊";
  if (t.includes("presentation") || t.includes("ppt")) return "📽️";
  if (t.includes("code") || t.includes("javascript") || t.includes("python") || t.includes("html") || t.includes("css") || t.includes("ts") || t.includes("json")) return "💻";
  if (t.includes("text") || t.includes("md") || t.includes("markdown") || t.includes("txt")) return "📝";
  if (t.includes("document") || t.includes("word") || t.includes("doc")) return "📄";
  return "📎";
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("zh-CN", { month: "short", day: "numeric" });
}

function flattenFolders(folders: any[], depth = 0): { id: string; name: string; paraCategory: string; depth: number }[] {
  const result: { id: string; name: string; paraCategory: string; depth: number }[] = [];
  for (const f of folders) {
    result.push({ id: f.id, name: f.name, paraCategory: f.paraCategory, depth });
    if (f.children && f.children.length > 0) {
      result.push(...flattenFolders(f.children, depth + 1));
    }
  }
  return result;
}

export function KnowledgeView() {
  const [viewMode, setViewMode] = useState<ViewMode>("tree");
  const [folders, setFolders] = useState<any[]>([]);
  const [files, setFiles] = useState<any[]>([]);
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [selectedParaCategory, setSelectedParaCategory] = useState<ParaCategory | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showNewFolder, setShowNewFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [newFolderPara, setNewFolderPara] = useState<ParaCategory>("inbox");
  const [sortBy, setSortBy] = useState<SortBy>("date");
  const [previewFile, setPreviewFile] = useState<any | null>(null);
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());
  const [aiAnalysisLoading, setAiAnalysisLoading] = useState<string | null>(null);
  const [reclassifyLoading, setReclassifyLoading] = useState(false);
  const [moveFileId, setMoveFileId] = useState<string | null>(null);
  const [allFolders, setAllFolders] = useState<any[]>([]);
  const [dragOverFolderId, setDragOverFolderId] = useState<string | null>(null);
  const [draggingFileId, setDraggingFileId] = useState<string | null>(null);

  useEffect(() => { loadTree(); }, []);

  async function loadTree() {
    try {
      const res = await fetch("/api/kb/tree");
      if (res.ok) {
        const data = await res.json();
        setFolders(data.folders || []);
        setFiles(data.orphanFiles || []);
        const allIds = collectFolderIds(data.folders || []);
        setExpandedFolders(new Set(allIds));
      }
    } catch {}
  }

  function collectFolderIds(folders: any[]): string[] {
    const ids: string[] = [];
    for (const f of folders) {
      ids.push(f.id);
      if (f.children) ids.push(...collectFolderIds(f.children));
    }
    return ids;
  }

  async function loadFiles(folderId?: string) {
    try {
      let url = "/api/kb";
      if (folderId) url += `?folderId=${folderId}`;
      if (searchQuery) url += `${folderId ? "&" : "?"}search=${searchQuery}`;
      const res = await fetch(url);
      if (res.ok) setFiles(await res.json());
    } catch {}
  }

  useEffect(() => { loadFiles(selectedFolderId || undefined); }, [selectedFolderId, searchQuery]);

  async function handleCreateFolder() {
    if (!newFolderName.trim()) return;
    try {
      await fetch("/api/kb/folders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: newFolderName, paraCategory: newFolderPara, parentId: selectedFolderId }) });
      setNewFolderName("");
      setShowNewFolder(false);
      loadTree();
    } catch {}
  }

  async function handleDeleteFile(id: string) {
    if (!confirm("确定删除此文件？")) return;
    try { await fetch(`/api/kb?id=${id}`, { method: "DELETE" }); loadFiles(selectedFolderId || undefined); loadTree(); } catch {}
  }

  async function handleDeleteFolder(id: string) {
    if (!confirm("确定删除此文件夹？文件将移至收件箱")) return;
    try { await fetch(`/api/kb/folders?id=${id}`, { method: "DELETE" }); if (selectedFolderId === id) setSelectedFolderId(null); loadTree(); } catch {}
  }

  async function handleAiAnalysis(fileId: string) {
    setAiAnalysisLoading(fileId);
    try { const res = await fetch("/api/kb/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fileId }) }); if (res.ok) loadFiles(selectedFolderId || undefined); } catch {}
    setAiAnalysisLoading(null);
  }

  async function handleReclassify() {
    setReclassifyLoading(true);
    try {
      const res = await fetch("/api/kb/reclassify", { method: "POST" });
      if (res.ok) {
        const result = await res.json();
        alert(`自动分类完成！\n总计：${result.total} 个未分类文件\n已分类：${result.reclassified} 个\n失败：${result.errors} 个`);
        loadTree();
        loadFiles(selectedFolderId || undefined);
      }
    } catch {}
    setReclassifyLoading(false);
  }

  async function loadAllFolders() {
    try { const res = await fetch("/api/kb/folders"); if (res.ok) setAllFolders(await res.json()); } catch {}
  }

  async function handleMoveFile(fileId: string, targetFolderId: string) {
    try {
      const res = await fetch("/api/kb/move", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fileId, targetFolderId }) });
      if (res.ok) { setMoveFileId(null); loadFiles(selectedFolderId || undefined); loadTree(); }
    } catch {}
  }

  function toggleFolderExpand(id: string) {
    setExpandedFolders((prev) => { const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  }

  const allFiles = useMemo(() => {
    let result = [...files];
    if (selectedParaCategory) result = result.filter((f) => f.folder?.paraCategory === selectedParaCategory);
    result.sort((a, b) => {
      switch (sortBy) {
        case "name": return (a.title || a.fileName).localeCompare(b.title || b.fileName);
        case "size": return (b.fileSize || 0) - (a.fileSize || 0);
        case "type": return (a.fileType || "").localeCompare(b.fileType || "");
        case "date": default: return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
    });
    return result;
  }, [files, selectedParaCategory, sortBy]);

  const timelineGrouped = useMemo(() => {
    const map = new Map<string, any[]>();
    for (const file of allFiles) {
      const date = new Date(file.createdAt).toLocaleDateString("zh-CN", { year: "numeric", month: "long", day: "numeric" });
      if (!map.has(date)) map.set(date, []);
      map.get(date)!.push(file);
    }
    return map;
  }, [allFiles]);

  const flatFolderList = useMemo(() => flattenFolders(folders), [folders]);

  const stats = useMemo(() => {
    const paraStats: Record<string, number> = {};
    let totalSize = 0;
    for (const f of files) { const cat = f.folder?.paraCategory || "inbox"; paraStats[cat] = (paraStats[cat] || 0) + 1; totalSize += f.fileSize || 0; }
    return { paraStats, totalSize, total: files.length };
  }, [files]);

  const handleFileDragStart = useCallback((e: React.DragEvent, fileId: string) => {
    e.dataTransfer.setData("fileId", fileId);
    e.dataTransfer.effectAllowed = "move";
    setDraggingFileId(fileId);
  }, []);

  const handleFileDragEnd = useCallback(() => {
    setDraggingFileId(null);
    setDragOverFolderId(null);
  }, []);

  const handleFolderDrop = useCallback(async (e: React.DragEvent, folderId: string) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverFolderId(null);
    const fileId = e.dataTransfer.getData("fileId");
    if (fileId && fileId !== "") {
      try {
        const res = await fetch("/api/kb/move", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fileId, targetFolderId: folderId }),
        });
        if (res.ok) {
          setMoveFileId(null);
          loadTree();
          loadFiles(selectedFolderId || undefined);
        }
      } catch {}
    }
  }, [selectedFolderId]);

  const handleFolderDragOver = useCallback((e: React.DragEvent, folderId: string) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = "move";
    setDragOverFolderId(folderId);
  }, []);

  const handleFolderDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOverFolderId(null);
  }, []);

  function renderFolderItem(folder: any, depth = 0): React.ReactNode {
    const isExpanded = expandedFolders.has(folder.id);
    const paraConfig = folder.paraCategory ? PARA_CONFIG[folder.paraCategory as ParaCategory] : null;
    const fileCount = folder.files?.length || 0;
    const childCount = folder.children?.length || 0;

    return (
      <div key={folder.id}>
        <div
          className={cn(
            "group flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-sm transition-all cursor-pointer",
            selectedFolderId === folder.id && "bg-accent",
            dragOverFolderId === folder.id && "ring-2 ring-primary bg-primary/10 scale-[1.02] shadow-sm"
          )}
          style={{ paddingLeft: `${depth * 16 + 8}px` }}
          onDragOver={(e) => handleFolderDragOver(e, folder.id)}
          onDragLeave={handleFolderDragLeave}
          onDrop={(e) => handleFolderDrop(e, folder.id)}
        >
          <button onClick={() => toggleFolderExpand(folder.id)} className="p-0.5 hover:bg-accent rounded">
            {childCount > 0 ? (isExpanded ? <ChevronDown size={12} className="text-muted-foreground" /> : <ChevronRight size={12} className="text-muted-foreground" />) : <span className="w-3.5 inline-block" />}
          </button>
          <button onClick={() => { setSelectedFolderId(folder.id); setSelectedParaCategory(null); }} className="flex items-center gap-1.5 flex-1 min-w-0 text-left">
            {paraConfig ? <span className={cn("shrink-0", paraConfig.color.split(" ")[0])}>{paraConfig.icon}</span> : <FolderOpen size={14} className="shrink-0 text-muted-foreground" />}
            <span className="truncate flex-1">{folder.name}</span>
            {paraConfig && <Badge variant="outline" className={cn("text-[9px] py-0 px-1 shrink-0", paraConfig.color)}>{paraConfig.label}</Badge>}
            <span className="text-[10px] text-muted-foreground shrink-0">{fileCount}</span>
          </button>
          <button onClick={(e) => { e.stopPropagation(); handleDeleteFolder(folder.id); }} className="p-0.5 rounded opacity-0 group-hover:opacity-100 hover:bg-destructive/10 text-destructive transition-all"><Trash2 size={10} /></button>
        </div>
        {isExpanded && folder.children?.map((child: any) => renderFolderItem(child, depth + 1))}
      </div>
    );
  }

  function renderFileCard(file: any) {
    const paraConfig = file.folder?.paraCategory ? PARA_CONFIG[file.folder.paraCategory as ParaCategory] : null;
    const uploadDate = formatDate(file.createdAt);

    return (
      <div
        key={file.id}
        draggable
        onDragStart={(e) => handleFileDragStart(e, file.id)}
        onDragEnd={handleFileDragEnd}
        className={cn(
          "group flex items-start gap-3 p-3 rounded-lg border hover:bg-accent/50 transition-colors cursor-grab active:cursor-grabbing",
          draggingFileId === file.id && "opacity-40 border-dashed"
        )}
        onClick={() => setPreviewFile(file)}
      >
        <span className="text-xl mt-0.5">{getFileIcon(file.fileType)}</span>
        <div className="flex-1 min-w-0">
          <div className="font-medium text-sm truncate">{file.title || file.fileName}</div>
          <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground flex-wrap">
            <span className="flex items-center gap-0.5"><Calendar size={10} />{uploadDate}</span>
            <span>·</span>
            <span>{formatFileSize(file.fileSize)}</span>
            <span>·</span>
            <span>{file.fileType}</span>
            {file.folder?.name && (<><span>·</span><span className={cn("flex items-center gap-0.5", paraConfig?.color.split(" ")[0])}>{paraConfig?.icon}{file.folder.name}</span></>)}
          </div>
          {file.extractedText && (<p className="mt-1.5 text-xs text-muted-foreground/70 line-clamp-2 leading-relaxed">{file.extractedText.slice(0, 120)}{file.extractedText.length > 120 ? "..." : ""}</p>)}
          {file.aiAnalysis && (<div className="mt-1.5 flex items-center gap-1 text-[10px] text-primary"><Sparkles size={10} /> AI 已分析</div>)}
          <div className="flex items-center gap-1.5 mt-1.5">
            {(() => { try { const tags = JSON.parse(file.tags || "[]"); return tags.slice(0, 3).map((tag: string) => <Badge key={tag} variant="outline" className="text-[9px] py-0">{tag}</Badge>); } catch { return null; } })()}
          </div>
        </div>
        <div className="flex items-center gap-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={(e) => { e.stopPropagation(); setMoveFileId(file.id); loadAllFolders(); }} className="p-1.5 rounded hover:bg-accent text-muted-foreground hover:text-primary transition-colors" title="迁移到文件夹"><MoveRight size={12} /></button>
          <button onClick={(e) => { e.stopPropagation(); handleAiAnalysis(file.id); }} className="p-1.5 rounded hover:bg-accent text-muted-foreground hover:text-primary transition-colors" title="AI 分析">{aiAnalysisLoading === file.id ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}</button>
          <button onClick={(e) => { e.stopPropagation(); handleDeleteFile(file.id); }} className="p-1.5 rounded hover:bg-destructive/10 text-destructive transition-colors" title="删除"><Trash2 size={12} /></button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold flex items-center gap-2"><FolderOpen size={24} /> 知识库</h1>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleReclassify} disabled={reclassifyLoading}>
            {reclassifyLoading ? <Loader2 size={14} className="mr-1 animate-spin" /> : <RefreshCw size={14} className="mr-1" />}
            自动分类
          </Button>
          {(["tree", "list", "timeline"] as ViewMode[]).map((mode) => (
            <Button key={mode} variant={viewMode === mode ? "default" : "ghost"} size="sm" onClick={() => setViewMode(mode)}>
              {mode === "list" && <Grid3X3 size={14} className="mr-1" />}
              {mode === "tree" && <FolderTree size={14} className="mr-1" />}
              {mode === "timeline" && <Clock size={14} className="mr-1" />}
              {mode === "list" ? "列表" : mode === "tree" ? "树形" : "时间线"}
            </Button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-[280px_1fr] gap-4 min-h-[600px]">
        <div className="space-y-3">
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">PARA 分类</CardTitle>
                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setShowNewFolder(!showNewFolder)} title="新建文件夹"><FolderPlus size={13} /></Button>
              </div>
            </CardHeader>
            <CardContent className="pt-0 space-y-0.5">
              {showNewFolder && (
                <div className="space-y-2 mb-2 p-2 rounded-lg bg-muted/30 border">
                  <Input value={newFolderName} onChange={(e) => setNewFolderName(e.target.value)} placeholder="文件夹名称" className="h-7 text-xs" onKeyDown={(e) => e.key === "Enter" && handleCreateFolder()} />
                  <div className="flex gap-1 flex-wrap">
                    {(Object.entries(PARA_CONFIG) as [ParaCategory, (typeof PARA_CONFIG)[ParaCategory]][]).map(([key, config]) => (
                      <button key={key} onClick={() => setNewFolderPara(key)} className={cn("flex items-center gap-1 px-2 py-1 rounded text-[10px] border transition-colors", newFolderPara === key ? config.color : "border-transparent hover:bg-accent")}>{config.icon} {config.label}</button>
                    ))}
                  </div>
                  <Button size="sm" className="h-7 w-full text-xs" onClick={handleCreateFolder}>创建</Button>
                </div>
              )}
              <button onClick={() => { setSelectedFolderId(null); setSelectedParaCategory(null); }} className={cn("w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs transition-colors hover:bg-accent", !selectedFolderId && !selectedParaCategory && "bg-accent")}>
                <FolderOpen size={14} className="text-primary" /><span className="flex-1 text-left font-medium">全部文件</span><Badge variant="outline" className="text-[9px] py-0">{stats.total}</Badge>
              </button>
              <Separator className="my-1.5" />
              {(Object.entries(PARA_CONFIG) as [ParaCategory, (typeof PARA_CONFIG)[ParaCategory]][]).map(([key, config]) => (
                <button key={key} onClick={() => { setSelectedParaCategory(selectedParaCategory === key ? null : key); setSelectedFolderId(null); }} className={cn("w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs transition-colors hover:bg-accent", selectedParaCategory === key && "bg-accent")}>
                  <span className={cn("shrink-0", config.color.split(" ")[0])}>{config.icon}</span><span className="flex-1 text-left">{config.label}</span><span className="text-[10px] text-muted-foreground">{stats.paraStats[key] || 0}</span>
                </button>
              ))}
              <Separator className="my-1.5" />
              <div className="text-[10px] text-muted-foreground px-1 py-0.5 font-medium uppercase tracking-wider">文件夹树</div>
              {folders.map((f) => renderFolderItem(f))}
              {folders.length === 0 && <p className="text-[10px] text-muted-foreground text-center py-3">点击 + 创建文件夹</p>}
            </CardContent>
          </Card>
          <Card>
            <CardContent className="py-3">
              <div className="grid grid-cols-2 gap-2 text-center">
                <div><div className="text-lg font-bold">{stats.total}</div><div className="text-[10px] text-muted-foreground">总文件</div></div>
                <div><div className="text-lg font-bold">{formatFileSize(stats.totalSize)}</div><div className="text-[10px] text-muted-foreground">总大小</div></div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-3">
              <CardTitle className="text-sm flex items-center gap-2">
                {selectedParaCategory ? PARA_CONFIG[selectedParaCategory].icon : null}
                {selectedParaCategory ? PARA_CONFIG[selectedParaCategory].label : selectedFolderId ? folders.find((f) => f.id === selectedFolderId)?.name || "文件夹" : "全部文件"}
                <span className="text-muted-foreground font-normal text-xs">({allFiles.length})</span>
              </CardTitle>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="搜索文件..." className="pl-7 h-7 w-[180px] text-xs" />
                </div>
                <div className="flex items-center gap-1 border rounded-md px-1">
                  {[{ key: "date" as SortBy, icon: <Clock size={12} /> }, { key: "name" as SortBy, icon: <ArrowUpDown size={12} /> }, { key: "size" as SortBy, label: "大小" }, { key: "type" as SortBy, label: "类型" }].map((s) => (
                    <button key={s.key} onClick={() => setSortBy(s.key)} className={cn("flex items-center gap-0.5 px-1.5 py-1 rounded text-[10px] transition-colors", sortBy === s.key ? "bg-accent text-primary font-medium" : "text-muted-foreground hover:text-foreground")}>{s.icon || s.label}</button>
                  ))}
                </div>
              </div>
            </div>
            {selectedParaCategory && <p className="text-[11px] text-muted-foreground mt-1">{PARA_CONFIG[selectedParaCategory].desc}</p>}
          </CardHeader>
          <CardContent>
            {allFiles.length === 0 ? (
              <div className="text-center py-16 text-muted-foreground space-y-3">
                <FileText size={40} className="mx-auto opacity-30" /><p className="text-sm">暂无文件</p><p className="text-xs">上传附件到时间记录后，会自动归档到这里</p>
              </div>
            ) : viewMode === "timeline" ? (
              <div className="space-y-6">
                {Array.from(timelineGrouped.entries()).map(([date, dateFiles]) => (
                  <div key={date}>
                    <div className="flex items-center gap-2 mb-3"><Calendar size={14} className="text-primary" /><h3 className="text-sm font-semibold">{date}</h3><Badge variant="outline" className="text-[10px]">{dateFiles.length} 个文件</Badge></div>
                    <div className="ml-3 border-l-2 border-primary/20 pl-4 space-y-2">{dateFiles.map((file) => renderFileCard(file))}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-1.5">{allFiles.map(renderFileCard)}</div>
            )}
          </CardContent>
        </Card>
      </div>

      {moveFileId && (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setMoveFileId(null)}>
          <div className="bg-background rounded-xl shadow-2xl max-w-md w-full max-h-[70vh] overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between p-4 border-b">
              <h3 className="font-semibold text-sm">迁移到文件夹</h3>
              <button onClick={() => setMoveFileId(null)} className="p-1.5 rounded-lg hover:bg-accent"><X size={16} /></button>
            </div>
            <div className="p-3 overflow-y-auto max-h-[calc(70vh-60px)] space-y-1">
              {flatFolderList.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">暂无文件夹，请先创建</p>
              ) : (
                flatFolderList.map((folder) => {
                  const paraConfig = folder.paraCategory ? PARA_CONFIG[folder.paraCategory as ParaCategory] : null;
                  return (
                    <button key={folder.id} onClick={() => handleMoveFile(moveFileId!, folder.id)} className={cn("w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm transition-colors hover:bg-accent text-left")} style={{ paddingLeft: `${folder.depth * 16 + 12}px` }}>
                      {paraConfig ? <span className={cn("shrink-0", paraConfig.color.split(" ")[0])}>{paraConfig.icon}</span> : <FolderOpen size={14} className="shrink-0 text-muted-foreground" />}
                      <span className="flex-1">{folder.name}</span>
                      {paraConfig && <Badge variant="outline" className={cn("text-[9px] py-0 px-1", paraConfig.color)}>{paraConfig.label}</Badge>}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {previewFile && (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setPreviewFile(null)}>
          <div className="bg-background rounded-xl shadow-2xl max-w-3xl w-full max-h-[85vh] overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between p-4 border-b">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xl">{getFileIcon(previewFile.fileType)}</span>
                <div className="min-w-0">
                  <h3 className="font-semibold text-sm truncate pr-4">{previewFile.title || previewFile.fileName}</h3>
                  <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                    <span className="flex items-center gap-0.5"><Calendar size={10} />{formatDate(previewFile.createdAt)}</span>
                    <span>·</span><span>{formatFileSize(previewFile.fileSize)}</span>
                    <span>·</span><span>{previewFile.fileType}</span>
                    {previewFile.folder?.name && (<><span>·</span><span>{previewFile.folder.name}</span></>)}
                  </div>
                </div>
              </div>
              <button onClick={() => setPreviewFile(null)} className="p-1.5 rounded-lg hover:bg-accent shrink-0"><X size={16} /></button>
            </div>
            <div className="p-4 overflow-y-auto max-h-[calc(85vh-80px)] space-y-4">
              {previewFile.extractedText && (
                <div>
                  <h4 className="text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-1.5"><FileText size={12} /> 文本内容</h4>
                  <pre className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground bg-muted/30 p-4 rounded-lg max-h-[400px] overflow-y-auto">{previewFile.extractedText}</pre>
                </div>
              )}
              {previewFile.aiAnalysis && (
                <div>
                  <h4 className="text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-1.5"><Sparkles size={12} /> AI 分析</h4>
                  <div className="text-sm leading-relaxed bg-primary/5 p-4 rounded-lg border border-primary/10">{previewFile.aiAnalysis}</div>
                </div>
              )}
              {(() => { try { const tags = JSON.parse(previewFile.tags || "[]"); if (tags.length > 0) return <div><h4 className="text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-1.5"><Tag size={12} /> 标签</h4><div className="flex flex-wrap gap-1.5">{tags.map((tag: string) => <Badge key={tag} variant="outline" className="text-xs">{tag}</Badge>)}</div></div>; } catch {} return null; })()}
              {!previewFile.extractedText && !previewFile.aiAnalysis && (
                <div className="text-center py-8 text-muted-foreground">
                  <FileText size={32} className="mx-auto opacity-30 mb-2" /><p className="text-sm">暂无文本内容</p>
                  <Button variant="outline" size="sm" className="mt-3" onClick={() => handleAiAnalysis(previewFile.id)} disabled={aiAnalysisLoading === previewFile.id}>
                    {aiAnalysisLoading === previewFile.id ? <Loader2 size={14} className="animate-spin mr-1" /> : <Sparkles size={14} className="mr-1" />}AI 分析此文件
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
