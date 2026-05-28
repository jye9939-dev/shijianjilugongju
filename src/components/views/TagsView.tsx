"use client";

import React, { useState, useEffect } from "react";
import { useStore } from "@/lib/store";
import { Plus, Trash2, Pencil, Check, X, Palette } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function TagsView() {
  const { tags, setTags } = useStore();
  const [newTagName, setNewTagName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");

  useEffect(() => {
    fetchTags();
  }, []);

  async function fetchTags() {
    try {
      const res = await fetch("/api/tags");
      if (res.ok) setTags(await res.json());
    } catch {}
  }

  async function handleCreate() {
    const name = newTagName.trim();
    if (!name || name.length > 20) return;
    try {
      const res = await fetch("/api/tags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (res.ok) {
        setNewTagName("");
        fetchTags();
      }
    } catch {}
  }

  async function handleUpdate(id: string, data: any) {
    try {
      await fetch("/api/tags", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...data }),
      });
      fetchTags();
    } catch {}
  }

  async function handleDelete(id: string) {
    if (!confirm("确定删除此标签？")) return;
    try {
      await fetch(`/api/tags?id=${id}`, { method: "DELETE" });
      fetchTags();
    } catch {}
  }

  function startEdit(tag: any) {
    setEditingId(tag.id);
    setEditName(tag.name);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditName("");
  }

  function saveEdit() {
    if (editingId && editName.trim()) {
      handleUpdate(editingId, { name: editName.trim() });
    }
    cancelEdit();
  }

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold flex items-center gap-2">
        <Palette size={24} />
        标签管理
      </h1>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">新建标签</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <Input
              value={newTagName}
              onChange={(e) => setNewTagName(e.target.value)}
              placeholder="输入标签名称（最多20字）"
              maxLength={20}
              onKeyDown={(e) => e.key === "Enter" && handleCreate()}
            />
            <Button onClick={handleCreate} disabled={!newTagName.trim()}>
              <Plus size={16} className="mr-1" />
              添加
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            标签将自动按黄金角度（137.508°）分配颜色，用于 PARA 分类映射
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center justify-between">
            <span>所有标签 ({tags.length})</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {tags.length === 0 ? (
            <p className="text-center py-8 text-muted-foreground text-sm">暂无标签</p>
          ) : (
            <div className="space-y-2">
              {tags.map((tag) => (
                <div
                  key={tag.id}
                  className="group flex items-center gap-3 p-3 rounded-lg border hover:bg-accent/50 transition-colors"
                >
                  <div
                    className="w-5 h-5 rounded-full shrink-0"
                    style={{ backgroundColor: tag.color }}
                  />

                  {editingId === tag.id ? (
                    <div className="flex-1 flex items-center gap-2">
                      <Input
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="h-8"
                        onKeyDown={(e) => e.key === "Enter" && saveEdit()}
                        autoFocus
                      />
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={saveEdit}>
                        <Check size={14} />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={cancelEdit}>
                        <X size={14} />
                      </Button>
                    </div>
                  ) : (
                    <>
                      <span className="font-medium flex-1">{tag.name}</span>
                      {tag.paraType && (
                        <Badge variant="outline" className="text-[10px] capitalize">
                          {tag.paraType}
                        </Badge>
                      )}
                      <div className="opacity-0 group-hover:opacity-100 flex gap-1 transition-opacity">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => startEdit(tag)}
                        >
                          <Pencil size={13} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive"
                          onClick={() => handleDelete(tag.id)}
                        >
                          <Trash2 size={13} />
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">PARA 分类说明</CardTitle>
        </CardHeader>
        <CardContent className="text-sm space-y-2 text-muted-foreground">
          <div className="grid grid-cols-2 gap-4">
            <div><strong className="text-blue-500">Projects</strong> - 有明确目标和截止日期的项目</div>
            <div><strong className="text-emerald-500">Areas</strong> - 持续维护的责任领域</div>
            <div><strong className="text-violet-500">Resources</strong> - 感兴趣的主题和参考资料</div>
            <div><strong className="text-gray-500">Archives</strong> - 已完成或不再活跃的内容</div>
          </div>
          <p className="text-xs mt-2 pt-2 border-t">
            标签名称包含关键词时将自动匹配：学习→Areas/健康→Areas/阅读→Resources 等
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
