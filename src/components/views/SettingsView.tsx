"use client";

import React, { useState, useEffect } from "react";
import { useStore } from "@/lib/store";
import {
  Settings as SettingsIcon,
  Plus,
  Trash2,
  Edit,
  Power,
  Star,
  Download,
  Upload,
  Server,
  Key,
  Globe,
  Save,
  Loader2,
  CheckCircle,
  Database,
  RefreshCw,
  ExternalLink,
  Zap,
  DollarSign,
  Crown,
  Sparkles,
  Copy,
  Terminal,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const ZHIPU_PRESETS = [
  {
    id: "free",
    label: "免费模型",
    description: "GLM-4-Flash，完全免费，日常使用足够",
    icon: Zap,
    color: "text-emerald-500",
    bgClass: "bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/30",
    models: [{ modelId: "glm-4-flash", modelName: "GLM-4-Flash", vision: true }],
  },
  {
    id: "value",
    label: "性价比之选",
    description: "GLM-4-Plus，均衡性能与成本",
    icon: DollarSign,
    color: "text-blue-500",
    bgClass: "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900/30",
    models: [{ modelId: "glm-4-plus", modelName: "GLM-4-Plus", vision: true }],
  },
  {
    id: "powerful",
    label: "最强模型",
    description: "GLM-5 / GLM-4X，顶级推理能力",
    icon: Crown,
    color: "text-violet-500",
    bgClass: "bg-violet-50 dark:bg-violet-900/20 border-violet-200 dark:border-violet-800 hover:bg-violet-100 dark:hover:bg-violet-900/30",
    models: [
      { modelId: "glm-5", modelName: "GLM-5", vision: true },
      { modelId: "glm-4x", modelName: "GLM-4X", vision: true },
    ],
  },
];

const ZHIPU_BASE_URL = "https://open.bigmodel.cn/api/paas/v4";
const DEFAULT_ZHIPU_KEY = "3b1e917cdac54d01ae7a27bd4e966282.tHwcmgM63Yd2lc4s";

export function SettingsView() {
  const { theme, setTheme } = useStore();
  const [providers, setProviders] = useState<any[]>([]);
  const [showAddProvider, setShowAddProvider] = useState(false);
  const [newProvider, setNewProvider] = useState({ name: "", baseUrl: "", apiKey: "" });
  const [adding, setAdding] = useState(false);
  const [settings, setSettings] = useState<any>(null);
  const [syncCode, setSyncCode] = useState("");
  const [importing, setImporting] = useState(false);
  const [zhipuLoading, setZhipuLoading] = useState<string | null>(null);
  const [supabaseConnected, setSupabaseConnected] = useState(false);
  const [supabaseSyncing, setSupabaseSyncing] = useState(false);
  const [supabaseMessage, setSupabaseMessage] = useState("");
  const [supabaseDbPassword, setSupabaseDbPassword] = useState("");
  const [supabaseTables, setSupabaseTables] = useState<string[]>([]);
  const [supabaseSqlContent, setSupabaseSqlContent] = useState("");
  const [sqlCopied, setSqlCopied] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/supabase/setup?action=sql")
      .then((r) => r.text())
      .then((sql) => setSupabaseSqlContent(sql))
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchProviders();
    fetchSettings();
    checkSupabaseStatus();
  }, []);

  async function fetchProviders() {
    try {
      const res = await fetch("/api/ai/providers");
      if (res.ok) setProviders(await res.json());
    } catch {}
  }

  async function fetchSettings() {
    try {
      const res = await fetch("/api/settings");
      if (res.ok) {
        const data = await res.json();
        setSettings(data);
        if (data.theme) setTheme(data.theme);
        if (data.syncCode) setSyncCode(data.syncCode);
      }
    } catch {}
  }

  async function checkSupabaseStatus() {
    try {
      const res = await fetch("/api/supabase/sync");
      if (!res.ok) return;
      const data = await res.json();
      setSupabaseConnected(!!data.connected);
      setSupabaseTables(
        data.tablesCount
          ? Array.from({ length: data.tablesCount }, (_, index) => `表 ${index + 1}`)
          : []
      );
      if (data.connected) {
        setSupabaseMessage(data.message || "Supabase 已连接");
      }
    } catch {}
  }

  async function handleAddProvider() {
    if (!newProvider.name || !newProvider.baseUrl) return;
    setAdding(true);
    try {
      const res = await fetch("/api/ai/providers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newProvider),
      });
      if (res.ok) {
        setNewProvider({ name: "", baseUrl: "", apiKey: "" });
        setShowAddProvider(false);
        fetchProviders();
      }
    } catch {}
    setAdding(false);
  }

  async function handleDeleteProvider(id: string) {
    if (!confirm("确定删除此提供商？")) return;
    try {
      await fetch(`/api/ai/providers?id=${id}`, { method: "DELETE" });
      fetchProviders();
    } catch {}
  }

  async function handleToggleProvider(id: string, enabled: boolean) {
    try {
      await fetch("/api/ai/providers", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, enabled }),
      });
      fetchProviders();
    } catch {}
  }

  async function handleModelAction(modelId: string, action: string) {
    try {
      await fetch("/api/ai/models", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: modelId, action }),
      });
      fetchProviders();
    } catch {}
  }

  async function handleZhipuPreset(preset: typeof ZHIPU_PRESETS[0]) {
    setZhipuLoading(preset.id);

    try {
      const existingZhipu = providers.find(
        (p) => p.name === "智谱AI" || p.baseUrl.includes("bigmodel.cn")
      );

      let providerId: string;

      if (existingZhipu) {
        providerId = existingZhipu.id;
        await fetch("/api/ai/providers", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: providerId,
            enabled: true,
            apiKey: DEFAULT_ZHIPU_KEY,
          }),
        });
      } else {
        const res = await fetch("/api/ai/providers", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: "智谱AI",
            baseUrl: ZHIPU_BASE_URL,
            apiKey: DEFAULT_ZHIPU_KEY,
          }),
        });
        const newProvider = await res.json();
        providerId = newProvider.id;
      }

      for (let i = 0; i < preset.models.length; i++) {
        const m = preset.models[i];
        await fetch("/api/ai/models", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            providerId,
            modelId: m.modelId,
            modelName: m.modelName,
            vision: m.vision,
          }),
        });

        if (i === 0) {
          const modelsRes = await fetch("/api/ai/providers");
          if (modelsRes.ok) {
            const allProviders = await modelsRes.json();
            const zhipuProv = allProviders.find((p: any) => p.name === "智谱AI");
            if (zhipuProv?.models?.length > 0) {
              const targetModel = zhipuProv.models.find((model: any) => model.modelId === m.modelId);
              if (targetModel && !targetModel.isDefault) {
                await handleModelAction(targetModel.id, "default");
              }
            }
          }
        }
      }

      fetchProviders();
    } catch (e) {
      console.error("配置智谱AI失败:", e);
      alert("配置失败，请检查网络连接");
    }
    setZhipuLoading(null);
  }

  async function handleExport() {
    try {
      const res = await fetch("/api/sync?action=export");
      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `timevault-backup-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch {}
  }

  async function handleImport(file: File) {
    setImporting(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/sync?action=import", {
        method: "POST",
        body: formData,
      });
      if (res.ok) {
        alert("导入成功！");
      }
    } catch {}
    setImporting(false);
  }

  async function generateSyncCode() {
    const code = Math.random().toString(36).substring(2, 14).toUpperCase();
    setSyncCode(code);
    if (settings?.id) {
      await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ syncCode: code }),
      });
    }
  }

  async function doSupabaseSetup() {
    const pwd = supabaseDbPassword.trim();
    if (!pwd) {
      setSupabaseMessage("请先输入 Supabase 数据库密码");
      return;
    }
    setSupabaseSyncing(true);
    setSupabaseMessage("正在连接 Supabase 数据库并创建表...");
    try {
      const res = await fetch("/api/supabase/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dbPassword: pwd }),
      });
      const data = await res.json();
      if (data.success) {
        setSupabaseMessage(`✅ ${data.message}\n创建了 ${data.tablesCount} 个表`);
        setSupabaseTables(data.tables || []);
        setSupabaseConnected(true);
        checkSupabaseStatus();
      } else {
        setSupabaseMessage(`❌ ${data.message}`);
        if (data.error) {
          setSupabaseMessage(`❌ ${data.message}\n\n错误详情: ${data.error}`);
        }
      }
    } catch (err: any) {
      setSupabaseMessage("❌ 连接失败: " + err.message + "\n\n请检查网络和密码是否正确");
    } finally {
      setSupabaseSyncing(false);
    }
  }

  async function handleSupabaseSync(action: "push" | "pull") {
    setSupabaseSyncing(true);
    setSupabaseMessage(action === "push" ? "正在上传数据到云端..." : "正在从云端拉取数据...");
    try {
      const res = await fetch("/api/supabase/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      setSupabaseMessage(data.message || (data.success ? "✅ 操作成功" : "❌ 操作失败"));
      checkSupabaseStatus();
    } catch (err: any) {
      setSupabaseMessage("❌ 操作失败: " + err.message);
    } finally {
      setSupabaseSyncing(false);
    }
  }

  async function copySqlToClipboard() {
    try {
      await navigator.clipboard.writeText(supabaseSqlContent);
      setSqlCopied(true);
      setSupabaseMessage("✅ 建表SQL已复制到剪贴板！请粘贴到 Supabase SQL Editor 中执行");
      setTimeout(() => setSqlCopied(false), 3000);
    } catch {
      setSupabaseMessage("❌ 复制失败，请手动选中并复制");
    }
  }

  const hasZhipu = providers.some(
    (p) => p.name === "智谱AI" || p.baseUrl.includes("bigmodel.cn")
  );

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold flex items-center gap-2">
        <SettingsIcon size={24} />
        设置
      </h1>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2"><Globe size={18} /> 外观设置</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium text-sm">主题模式</div>
              <div className="text-xs text-muted-foreground">选择你喜欢的界面风格</div>
            </div>
            <div className="flex rounded-lg border overflow-hidden">
              {(["light", "dark", "system"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTheme(t)}
                  className={`px-3 py-1.5 text-sm font-medium transition-colors ${
                    theme === t ? "bg-primary text-primary-foreground" : "hover:bg-accent"
                  }`}
                >
                  {t === "light" ? "浅色" : t === "dark" ? "深色" : "跟随系统"}
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2"><Sparkles size={18} /> 智谱AI 一键配置</CardTitle>
            {hasZhipu && (
              <Badge variant="success" className="text-[10px]">已配置</Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-xs text-muted-foreground">
            点击下方按钮一键配置智谱AI（Zhipu），支持 OpenAI 兼容格式。已预填 API Key。
          </p>

          <div className="grid grid-cols-3 gap-3">
            {ZHIPU_PRESETS.map((preset) => {
              const Icon = preset.icon;
              return (
                <button
                  key={preset.id}
                  onClick={() => handleZhipuPreset(preset)}
                  disabled={zhipuLoading !== null}
                  className={cn(
                    "relative border rounded-xl p-4 text-left transition-all duration-200",
                    zhipuLoading === preset.id ? "opacity-70 ring-2 ring-offset-2 ring-current" : "",
                    hasZhipu && zhipuLoading !== preset.id ? "opacity-60" : "",
                    preset.bgClass
                  )}
                >
                  {zhipuLoading === preset.id && (
                    <div className="absolute inset-0 rounded-xl bg-background/40 flex items-center justify-center">
                      <Loader2 size={24} className={cn("animate-spin", preset.color)} />
                    </div>
                  )}
                  <Icon size={22} className={cn(preset.color, "mb-2")} />
                  <div className="font-semibold text-sm">{preset.label}</div>
                  <div className="text-xs text-muted-foreground mt-1 leading-relaxed">{preset.description}</div>
                  <div className="mt-2 space-y-0.5">
                    {preset.models.map((m) => (
                      <code key={m.modelId} className="block text-[10px] font-mono px-1.5 py-0.5 rounded bg-background/60 inline-block mr-1">
                        {m.modelName}
                      </code>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="p-3 rounded-lg bg-muted/30 border border-dashed">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
              <Key size={12} />
              当前 API Key
            </div>
            <code className="block text-xs font-mono break-all select-all">
              {DEFAULT_ZHIPU_KEY.slice(0, 8)}...{DEFAULT_ZHIPU_KEY.slice(-8)}
            </code>
            <p className="text-[10px] text-muted-foreground mt-1">
              如需更换 Key，请在下方手动添加提供商或编辑已有智谱AI条目
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2"><Server size={18} /> AI 模型市场</CardTitle>
            <Button size="sm" onClick={() => setShowAddProvider(!showAddProvider)}>
              <Plus size={14} className="mr-1" />添加提供商
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {showAddProvider && (
            <div className="p-4 border rounded-lg bg-muted/30 space-y-3">
              <div className="grid grid-cols-3 gap-3">
                <Input placeholder="提供商名称 (如 OpenAI)" value={newProvider.name} onChange={(e) => setNewProvider({ ...newProvider, name: e.target.value })} />
                <Input placeholder="Base URL" value={newProvider.baseUrl} onChange={(e) => setNewProvider({ ...newProvider, baseUrl: e.target.value })} />
                <Input placeholder="API Key (可选)" type="password" value={newProvider.apiKey} onChange={(e) => setNewProvider({ ...newProvider, apiKey: e.target.value })} />
              </div>
              <div className="flex gap-2">
                <Button size="sm" onClick={handleAddProvider} disabled={adding}>
                  {adding ? <Loader2 size={14} className="animate-spin mr-1" /> : <Save size={14} className="mr-1" />}
                  添加
                </Button>
                <Button size="sm" variant="outline" onClick={() => setShowAddProvider(false)}>取消</Button>
              </div>
              <p className="text-xs text-muted-foreground">
                支持任何兼容 OpenAI API 格式的服务。本地模型（如 Ollama）无需 API Key。
              </p>
            </div>
          )}

          {providers.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Server size={40} className="mx-auto opacity-30 mb-2" />
              <p className="text-sm">尚未配置 AI 提供商</p>
              <p className="text-xs">点击上方「智谱AI 一键配置」快速开始，或手动添加其他提供商</p>
            </div>
          ) : (
            providers.map((provider) => (
              <div key={provider.id} className="border rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      "w-9 h-9 rounded-lg flex items-center justify-center font-bold text-sm",
                      provider.name === "智谱AI"
                        ? "bg-gradient-to-br from-blue-500 to-violet-600 text-white"
                        : "bg-primary/10 text-primary"
                    )}>
                      {provider.name.slice(0, 2)}
                    </div>
                    <div>
                      <div className="font-medium flex items-center gap-2">
                        {provider.name}
                        {provider.name === "智谱AI" && (
                          <Badge variant="outline" className="text-[9px] text-blue-600 border-blue-300">官方</Badge>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground truncate max-w-[300px]">{provider.baseUrl}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch checked={provider.enabled} onCheckedChange={(v) => handleToggleProvider(provider.id, v)} />
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDeleteProvider(provider.id)}>
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </div>

                {provider.models && provider.models.length > 0 && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b text-left text-muted-foreground">
                          <th className="py-2 px-2 font-medium">模型 ID</th>
                          <th className="py-2 px-2 font-medium">显示名</th>
                          <th className="py-2 px-2 font-medium">视觉</th>
                          <th className="py-2 px-2 font-medium">启用</th>
                          <th className="py-2 px-2 font-medium">默认</th>
                        </tr>
                      </thead>
                      <tbody>
                        {provider.models.map((model: any) => (
                          <tr key={model.id} className="border-b last:border-0">
                            <td className="py-2 px-2 font-mono text-xs">{model.modelId}</td>
                            <td className="py-2 px-2">{model.modelName}</td>
                            <td className="py-2 px-2">{model.vision ? "✅" : "❌"}</td>
                            <td className="py-2 px-2">
                              <Switch checked={model.enabled} onCheckedChange={() => handleModelAction(model.id, "toggle")} />
                            </td>
                            <td className="py-2 px-2">
                              <button
                                onClick={() => handleModelAction(model.id, "default")}
                                className={cn(
                                  "w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors",
                                  model.isDefault ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/30 hover:border-primary"
                                )}
                              >
                                {model.isDefault && <Star size={12} />}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2"><Download size={18} /> 数据备份与迁移</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-4 rounded-lg bg-muted/30 space-y-3">
            <div className="text-sm font-medium">Vault 数据目录</div>
            <code className="block text-xs bg-background p-2 rounded border select-all">
              {typeof window !== "undefined" ? window.location.pathname + "vault/" : "./vault/"}
            </code>
            <p className="text-xs text-muted-foreground">
              所有数据存储在 vault/ 目录中，包括数据库（custom.db）、附件和知识库文件。
              整个 vault 目录可复制到任意电脑实现无缝迁移。
            </p>
          </div>

          <Separator />

          <div className="flex items-center gap-4">
            <Button variant="outline" onClick={handleExport}>
              <Download size={16} className="mr-2" />
              导出全部数据 (JSON)
            </Button>
            <Button
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              disabled={importing}
            >
              {importing ? <Loader2 size={16} className="animate-spin mr-2" /> : <Upload size={16} className="mr-2" />}
              导入备份数据
            </Button>
            <input ref={fileInputRef} type="file" accept=".json" className="hidden" onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleImport(file);
            }} />
          </div>

          <Separator />

          <div className="flex items-center gap-4">
            <div>
              <div className="text-sm font-medium mb-1">同步码</div>
              <div className="flex items-center gap-2">
                <code className="px-3 py-1.5 bg-muted rounded font-mono text-sm">
                  {syncCode || "未生成"}
                </code>
                <Button size="sm" variant="outline" onClick={generateSyncCode}>
                  生成
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Database size={18} /> Supabase 云端数据库
            <Badge variant={supabaseConnected ? "success" : "outline"} className="ml-2">
              {supabaseConnected ? `${supabaseTables.length} 个表` : "未配置"}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-4 rounded-lg bg-muted/30 space-y-3">
            <div className="text-sm font-medium">方法一：重置/使用数据库密码（推荐）</div>
            <p className="text-xs text-muted-foreground">
              打开 Supabase 控制台，
              <strong> Project Settings → Database → Database password → Reset database password</strong>
              ，重置并记下新密码，然后在下方输入。
            </p>
            <a
              href="https://supabase.com/dashboard/project/vretmxsaagcnpycdshwi/settings/database"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
            >
              <ExternalLink size={12} />
              打开 Supabase 控制台 → 数据库设置
            </a>
          </div>

          <div className="space-y-2">
            <div className="text-sm font-medium">② 输入密码并一键建表</div>
            <div className="flex items-center gap-2">
              <input
                type="password"
                value={supabaseDbPassword}
                onChange={(e) => setSupabaseDbPassword(e.target.value)}
                placeholder="输入你的 Supabase 数据库密码"
                className="flex-1 h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
              />
              <Button
                variant="default"
                size="sm"
                onClick={doSupabaseSetup}
                disabled={supabaseSyncing || !supabaseDbPassword.trim()}
              >
                {supabaseSyncing ? (
                  <Loader2 size={14} className="animate-spin mr-1" />
                ) : (
                  <Database size={14} className="mr-1" />
                )}
                {supabaseSyncing ? "创建中..." : "一键建表"}
              </Button>
            </div>
          </div>

          <Separator />

          <div className="p-4 rounded-lg bg-muted/30 space-y-3">
            <div className="text-sm font-medium">方法二：通过 SQL Editor 手动建表（不需要密码）</div>
            <p className="text-xs text-muted-foreground">
              如果找不到数据库密码，可以打开 Supabase SQL Editor，粘贴下面的 SQL 并执行：
            </p>
            <ol className="text-xs text-muted-foreground list-decimal list-inside space-y-1">
              <li>点击下方按钮复制 SQL</li>
              <li>打开 <strong>Supabase 控制台 → SQL Editor → New Query</strong></li>
              <li>粘贴 SQL 并点击 <strong>Run</strong> 执行</li>
            </ol>
            <a
              href="https://supabase.com/dashboard/project/vretmxsaagcnpycdshwi/sql/new"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
            >
              <Terminal size={12} />
              打开 Supabase SQL Editor
            </a>
            <div className="flex gap-2 pt-1">
              <Button
                variant="outline"
                size="sm"
                onClick={copySqlToClipboard}
                disabled={!supabaseSqlContent}
              >
                <Copy size={14} className="mr-1" />
                {sqlCopied ? "已复制 ✓" : "复制建表 SQL"}
              </Button>
            </div>
          </div>

          <Separator />

          <div className="space-y-2">
            <div className="text-sm font-medium flex items-center gap-2">
              <CheckCircle size={14} className={supabaseConnected ? "text-emerald-500" : "text-muted-foreground"} />
              {supabaseConnected ? `已连接 Supabase（${supabaseTables.length || 12} 个表）` : "③ 数据同步"}
            </div>
            <p className="text-xs text-muted-foreground">
              重复上传会按记录 ID 覆盖更新，不会生成重复记录。
            </p>
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleSupabaseSync("push")}
                disabled={supabaseSyncing}
              >
                {supabaseSyncing ? (
                  <Loader2 size={14} className="animate-spin mr-1" />
                ) : (
                  <Upload size={14} className="mr-1" />
                )}
                上传本地数据到云端
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleSupabaseSync("pull")}
                disabled={supabaseSyncing}
              >
                {supabaseSyncing ? (
                  <Loader2 size={14} className="animate-spin mr-1" />
                ) : (
                  <Download size={14} className="mr-1" />
                )}
                从云端拉取到本地
              </Button>
            </div>
          </div>

          {supabaseMessage && (
            <div className="p-3 rounded-lg bg-muted text-xs whitespace-pre-wrap font-mono leading-relaxed">
              {supabaseMessage}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
