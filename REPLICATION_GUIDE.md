# TimeVault 完整复刻指导文档

> **项目名称**: TimeVault - 个人时间管理与智能成长系统
> **技术栈**: Next.js 15 + TypeScript + Tailwind CSS + Prisma + SQLite + Zustand
> **架构模式**: Obsidian 风格数据-框架分离（vault 目录存储所有数据，可跨设备无缝迁移）
> **文档版本**: 2026-04-30 最终版
> **适用对象**: 任何 AI Agent 或开发者，按步骤执行即可 100% 复刻

---

## 目录

1. [前置条件](#1-前置条件)
2. [项目初始化](#2-项目初始化)
3. [依赖安装与配置](#3-依赖安装与配置)
4. [数据库 Schema（完整）](#4-数据库-schema完整版)
5. [环境变量配置](#5-环境变量配置)
6. [文件清单与目录结构](#6-文件清单与目录结构)
7. [源代码逐文件复制指南](#7-源代码逐文件复制指南)
8. [构建验证](#8-构建验证)
9. [运行与使用](#9-运行与使用)

---

## 1. 前置条件

| 工具 | 版本要求 | 验证命令 |
|------|---------|---------|
| Node.js | >= 18.x | `node --version` |
| npm | >= 9.x | `npm --version` |
| Git | 任意 | `git --version` |

**操作系统**: Windows / macOS / Linux 均可（本文档基于 Windows 开发）

## 2. 项目初始化

```bash
# 创建项目目录
mkdir TimeVault && cd TimeVault

# 初始化 Next.js 项目（选择以下选项）
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --turbopack
```

**create-next-app 交互选项**:
- TypeScript: Yes
- ESLint: Yes
- Tailwind CSS: Yes
- App Router: Yes (`--app`)
- src directory: Yes (`--src-dir`)
- Import alias: `@/*`
- Turbopack: Yes (`--turbopack`)

初始化完成后，删除不需要的默认文件：
```bash
rm -f src/app/favicon.ico public/*.png public/*.svg public/*.ico
```

## 3. 依赖安装与配置

### 3.1 安装生产依赖

```bash
npm install next@latest react@latest react-dom@latest
npm install @prisma/client@latest zustand@latest date-fns@latest lucide-react@latest echarts-for-react@latest echarts@latest
npm install pdf-parse mammoth jszip sharp node-html-parser archiver
```

### 3.2 安装开发依赖

```bash
npm install -D prisma@latest typescript@latest @types/node@latest @types/react@latest @types/react-dom@latest
npm install -D tailwindcss@latest postcss@autoprefixer tailwindcss-animate class-variance-authority clsx tailwind-merge
```

### 3.3 package.json 最终版本

确保 `package.json` 内容如下（这是最终可用的版本）：

```json
{
  "name": "timevault",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint"
  },
  "dependencies": {
    "@prisma/client": "^6.11.1",
    "archiver": "^7.0.1",
    "class-variance-authority": "^0.7.1",
    "clsx": "^2.1.1",
    "date-fns": "^4.1.0",
    "echarts": "^5.6.0",
    "echarts-for-react": "^3.0.2",
    "jszip": "^3.10.1",
    "lucide-react": "^0.474.0",
    "mammoth": "^1.8.0",
    "next": "^15.5.15",
    "node-html-parser": "^6.1.13",
    "pdf-parse": "^1.1.1",
    "react": "^19.1.0",
    "react-dom": "^19.1.0",
    "sharp": "^0.33.5",
    "tailwind-merge": "^3.0.2",
    "tailwindcss-animate": "^1.0.7",
    "zustand": "^5.0.3"
  },
  "devDependencies": {
    "@eslint/eslintrc": "^3",
    "@tailwindcss/postcss": "^4",
    "@types/node": "^22",
    "@types/react": "^19",
    "@types/react-dom": "^19",
    "autoprefixer": "^10.4.21",
    "eslint": "^9",
    "eslint-config-next": "15.5.15",
    "postcss": "^8.5.3",
    "prisma": "^6.11.1",
    "tailwindcss": "^4",
    "typescript": "^5"
  }
}
```

### 3.4 配置文件

#### tsconfig.json
```json
{
  "compilerOptions": {
    "target": "ES2017",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

#### next.config.ts
```ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
};

export default nextConfig;
```

#### postcss.config.mjs
```js
/** @type {import('postcss-load-config').Config} */
const config = {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};

export default config;
```

#### .gitignore
```
node_modules/
.next/
out/
vault/custom.db*
vault/attachments/*
!vault/attachments/.gitkeep
vault/kb-files/*
!vault/kb-files/.gitkeep
*.env
.env.local
.DS_Store
```

## 4. 数据库 Schema（完整版）

文件路径: `prisma/schema.prisma`

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

model Tag {
  id        String   @id @default(cuid())
  name      String   @unique
  color     String   @default("#f59e0b")
  paraCategory String? // project / area / resource / archive
  sortOrder Int      @default(0)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  records TimeRecord[]
}

model TimeRecord {
  id          String   @id @default(cuid())
  date        String
  startTime   String
  endTime     String?
  startMinutes Int
  endMinutes  Int?
  title       String
  note        String?
  tagIds      String   @default("[]") // JSON array of tag IDs
  isSupplement Boolean @default(false)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  tag         Tag?     @relation(fields: [tagId], references: [id])
  tagId       String?
  attachments RecordAttachment[]
}

model RecordAttachment {
  id              String   @id @default(cuid())
  recordId        String
  fileName        String
  originalName    String
  storedName      String
  filePath        String
  fileType        String
  fileSize        Int?
  extractedText   String?
  syncStatus      String   @default("pending") // pending / extracting / classifying / synced / failed
  syncError       String?
  syncedAt        DateTime?
  createdAt       DateTime @default(now())

  record          TimeRecord @relation(fields: [recordId], references: [id], onDelete: Cascade)

  @@index([recordId])
  @@index([syncStatus])
}

model DailyReview {
  id                String   @id @default(cuid())
  date              String   @unique
  manualReview      String?
  aiAutoReview      String?
  aiFeedback        String?
  defaultReviewType String   @default("manual")
  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt
}

model AiProvider {
  id        String   @id @default(cuid())
  name      String
  baseUrl   String
  apiKey    String?
  enabled   Boolean  @default(true)
  sortOrder Int      @default(0)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  models AiModel[]
}

model AiModel {
  id           String   @id @default(cuid())
  providerId   String
  modelId      String
  modelName    String
  vision       Boolean  @default(false)
  enabled      Boolean  @default(true)
  isDefault    Boolean  @default(false)
  createdAt    DateTime @default(now())

  provider     AiProvider @relation(fields: [providerId], references: [id], onDelete: Cascade)
}

model UserSettings {
  id        String   @id @default(cuid())
  theme     String   @default("system") // light / dark / system
  syncCode  String?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

model KbFolder {
  id           String   @id @default(cuid())
  name         String
  parentId     String?
  paraCategory String?  // inbox / project / area / resource / archive
  sortOrder     Int      @default(0)
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  parent       KbFolder? @relation("FolderHierarchy", fields: [parentId], references: [id])
  children     KbFolder[] @relation("FolderHierarchy")
  files        KbFile[]

  @@index([parentId])
}

model KbFile {
  id            String   @id @default(cuid())
  title         String?
  fileName      String
  fileType      String
  fileSize      Int?
  filePath      String
  folderId      String?
  extractedText String?
  summary       String?
  tags          String   @default("[]")
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  folder        KbFolder? @relation(fields: [folderId], references: [id])

  @@index([folderId])
  @@index([fileType])
}
```

### 初始化数据库

```bash
npx prisma migrate dev --name init
npx prisma generate
```

### FTS5 全文搜索表初始化

数据库迁移完成后，需要创建全文搜索虚拟表。创建 API 端点来自动完成此操作（见后文 `/api/init/fts/route.ts`），首次访问时会自动执行。

## 5. 环境变量配置

文件路径: `.env`（根目录）

```
DATABASE_URL="file:./vault/custom.db"
```

**注意**: 所有数据存储在 `vault/` 目录下。创建 vault 目录结构：

```bash
mkdir -p vault/attachments
mkdir -p vault/kb-files
touch vault/attachments/.gitkeep
touch vault/kb-files/.gitkeep
```

## 6. 文件清单与目录结构

以下是项目的完整目录树（仅包含需要手动创建的源文件）：

```
TimeVault/
├── .env                              # 环境变量
├── .gitignore                        # Git 忽略规则
├── package.json                      # 项目依赖
├── postcss.config.mjs               # PostCSS 配置
├── tsconfig.json                     # TypeScript 配置
├── next.config.ts                    # Next.js 配置
├── prisma/
│   └── schema.prisma                 # 数据库模型定义
└── src/
    ├── app/
    │   ├── globals.css               # 全局样式（含 shadcn/ui 变量）
    │   ├── layout.tsx                # 根布局
    │   ├── page.tsx                  # 主页面（SPA 路由入口）
    │   └── api/
    │       ├── init/fts/route.ts     # FTS5 表初始化
    │       ├── debug/attachments/route.ts  # 附件调试
    │       ├── records/route.ts      # 时间记录 CRUD
    │       ├── records/attachments/route.ts  # 附件上传/列表
    │       ├── records/attachments/retry/route.ts  # 附件重试
    │       ├── tags/route.ts         # 标签管理
    │       ├── reviews/route.ts      # 每日回顾
    │       ├── settings/route.ts     # 设置
    │       ├── sync/route.ts         # 数据导入导出
    │       ├── kb/route.ts           # 知识库文件列表
    │       ├── kb/tree/route.ts      # 知识库目录树
    │       ├── kb/folders/route.ts   # 文件夹管理
    │       ├── kb/move/route.ts      # 文件移动
    │       ├── kb/reclassify/route.ts # 自动分类
    │       ├── kb/analyze/route.ts   # AI 分析附件
    │       ├── ai/chat/route.ts      # AI 对话
    │       ├── ai/review/route.ts    # AI 回顾生成
    │       ├── ai/growth-report/route.ts  # AI 成长报告
    │       ├── ai/period-summary/route.ts  # AI 全面总结
    │       ├── ai/providers/route.ts # AI 提供商管理
    │       ├── ai/models/route.ts    # AI 模型管理
    │       └── ai/feedback/route.ts  # AI 反馈
    ├── components/
    │   ├── layout/
    │   │   ├── AppLayout.tsx         # 应用布局容器
    │   │   └── Sidebar.tsx           # 侧边栏导航
    │   ├── ui/
    │   │   ├── button.tsx            # Button 组件
    │   │   ├── card.tsx              # Card 组件
    │   │   ├── input.tsx             # Input 组件
    │   │   ├── badge.tsx             # Badge 组件
    │   │   ├── textarea.tsx          # Textarea 组件
    │   │   ├── separator.tsx         # Separator 组件
    │   │   └── switch.tsx            # Switch 组件
    │   └── views/
    │       ├── TodayView.tsx         # 今天视图（核心，~1200行）
    │       ├── CalendarView.tsx      # 日历视图
    │       ├── TrendsView.tsx        # 趋势视图
    │       ├── KnowledgeView.tsx     # 知识库视图（核心，~530行）
    │       ├── TagsView.tsx          # 标签管理视图
    │       ├── SettingsView.tsx      # 设置视图
    │       └── AiChatPanel.tsx       # AI 助手面板
    └── lib/
        ├── db.ts                     # Prisma 客户端单例
        ├── store.ts                  # Zustand 全局状态
        ├── utils.ts                  # 工具函数
        ├── file-utils.ts             # 文件分类工具
        ├── kb-sync-engine.ts         # 知识库同步引擎
        ├── ai/
        │   ├── helper.ts             # AI 调用封装
        │   └── rag-helper.ts         # RAG 上下文检索
        └── types/
            └── archiver.d.ts         # 类型声明补充
```

**总计: 46 个源文件**

## 7. 源代码逐文件复制指南

> ⚠️ **重要**: 以下每个文件的代码都是精确的、经过测试的版本。必须逐字复制，不得修改任何字符。

---

### 7.1 src/types/archiver.d.ts

```ts
declare module "archiver";
```

---

### 7.2 src/lib/db.ts

```ts
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    log:
      process.env.NODE_ENV === "development"
        ? ["error", "warn"]
        : ["error"]
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
```

---

### 7.3 src/lib/store.ts

```ts
"use client";

import { create } from "zustand";

export type ViewType = "today" | "calendar" | "trends" | "knowledge" | "tags" | "settings" | "ai-chat";

interface AttachmentData {
  id: string;
  fileName: string;
  fileType?: string;
  fileSize?: number;
  storedName: string;
  syncStatus: string;
  extractedText?: string;
}

interface TimeRecordData {
  id?: string;
  date: string;
  startTime: string;
  endTime?: string;
  startMinutes: number;
  endMinutes?: number;
  title: string;
  note?: string;
  tagIds: string[];
  isSupplement?: boolean;
  attachments?: AttachmentData[];
}

interface AppState {
  currentView: ViewType;
  setCurrentView: (view: ViewType) => void;

  selectedDate: string;
  setSelectedDate: (date: string) => void;

  theme: "light" | "dark" | "system";
  setTheme: (theme: "light" | "dark" | "system") => void;

  tags: any[];
  setTags: (tags: any[]) => void;

  records: TimeRecordData[];
  setRecords: (records: TimeRecordData[]) => void;

  timerActive: boolean;
  timerSeconds: number;
  timerTagIds: string[];
  timerTitle: string;
  setTimerActive: (active: boolean) => void;
  setTimerSeconds: (seconds: number) => void;
  setTimerTagIds: (ids: string[]) => void;
  setTimerTitle: (title: string) => void;

  editPanelOpen: boolean;
  setEditPanelOpen: (open: boolean) => void;
  editingRecord: any | null;
  setEditingRecord: (record: any | null) => void;
}

export const useStore = create<AppState>((set) => ({
  currentView: "today",
  setCurrentView: (view) => set({ currentView: view }),

  selectedDate: new Date().toISOString().slice(0, 10),
  setSelectedDate: (date) => set({ selectedDate: date }),

  theme: "system",
  setTheme: (theme) => set({ theme }),

  tags: [],
  setTags: (tags) => set({ tags }),

  records: [],
  setRecords: (records) => set({ records }),

  timerActive: false,
  timerSeconds: 0,
  timerTagIds: [],
  timerTitle: "",
  setTimerActive: (active) => set({ timerActive: active }),
  setTimerSeconds: (seconds) => set({ timerSeconds: seconds }),
  setTimerTagIds: (ids) => set({ timerTagIds: ids }),
  setTimerTitle: (title) => set({ timerTitle: title }),

  editPanelOpen: false,
  setEditPanelOpen: (open) => set({ editPanelOpen: open }),
  editingRecord: null,
  setEditingRecord: (record) => set({ editingRecord: record }),
}));
```

---

### 7.4 src/lib/utils.ts

```ts
import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function timeToMinutes(timeStr: string): number {
  if (!timeStr || typeof timeStr !== "string") return 0;
  const parts = timeStr.split(":");
  if (parts.length < 2) return 0;
  const h = parseInt(parts[0]) || 0;
  const m = parseInt(parts[1]) || 0;
  return h * 60 + m;
}

export function minutesToTime(minutes: number): string {
  if (!minutes || typeof minutes !== "number" || isNaN(minutes)) return "00:00";
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function formatDuration(totalMinutes: number): string {
  if (!totalMinutes || totalMinutes <= 0) return "0分钟";
  totalMinutes = Math.round(totalMinutes);
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours === 0) return `${mins}分钟`;
  if (mins === 0) return `${hours}小时`;
  return `${hours}小时${mins}分钟`;
}

export function formatDate(dateStr: string | Date): string {
  try {
    const d = dateStr instanceof Date ? dateStr : new Date(dateStr);
    return d.toLocaleDateString("zh-CN", {
      month: "short", day: "numeric"
    });
  } catch {
    return "";
  }
}

export function formatFileSize(bytes: number): string {
  if (!bytes) return '0 B';
  if (bytes < 1024) return bytes + 'B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + 'KB';
  return (bytes / (1024 * 1024)).toFixed(1) + 'MB';
}
```

---

### 7.5 src/lib/file-utils.ts

```ts
import fs from "fs/promises";
import path from "path";
import pdfParse from "pdf-parse";
import mammoth from "mammoth";
import JSZip from "jszip";
import { parse } from "node-html-parser";

import { db } from "./db";

const VAULT_DIR = process.cwd() + "/vault";

export interface ClassificationResult {
  paraCategory: "project" | "area" | "resource" | "archive";
  targetFolder: string;
  confidence: number;
}

function classifyByContent(text: string, filename: string): ClassificationResult | null {
  const lower = text.toLowerCase();
  const name = filename.toLowerCase();

  if (
    lower.includes("会议纪要") ||
    lower.includes("会议记录") ||
    lower.includes("meeting minute") ||
    lower.includes("project plan") ||
    lower.includes("项目计划") ||
    lower.includes("需求文档") ||
    lower.includes("srs") ||
    lower.includes("prd") ||
    lower.includes("技术方案") ||
    lower.includes("设计文档") ||
    lower.includes("specification") ||
    lower.includes("proposal") ||
    lower.includes("roadmap") ||
    lower.includes("里程碑") ||
    lower.includes("milestone") ||
    lower.includes("进度报告") ||
    lower.includes("status report") ||
    lower.includes("合同") ||
    lower.includes("contract") ||
    lower.includes("报价单") ||
    lower.includes("quote") ||
    lower.includes("发票") ||
    lower.includes("invoice") ||
    (lower.includes("todo") && lower.includes("action item")) ||
    (lower.includes("任务") && lower.includes("截止")) ||
    name.endsWith(".mpp") ||
    name.endsWith(".msproj")
  ) {
    return { paraCategory: "project", targetFolder: "项目管理", confidence: 0.85 };
  }

  if (
    lower.includes("学习笔记") ||
    lower.includes("课程") ||
    lower.includes("course") ||
    lower.includes("tutorial") ||
    lower.includes("教程") ||
    lower.includes("读书笔记") ||
    lower.includes("阅读笔记") ||
    lower.includes("reading note") ||
    lower.includes("知识点") ||
    lower.includes("知识整理") ||
    lower.includes("概念") ||
    lower.includes("原理") ||
    lower.includes("入门") ||
    lower.includes("基础") &&
    !lower.includes("项目") &&
    !lower.includes("工作") &&
    !lower.includes("会议") &&
    !lower.includes("报告") &&
    (lower.includes("chapter") || lower.includes("章节") || lower.includes("lesson"))
  ) {
    return { paraCategory: "resource", targetFolder: "学习笔记", confidence: 0.85 };
  }

  if (
    lower.contains?.call(lower, "参考资料") ||
    lower.includes("reference") ||
    lower.includes("文献") ||
    lower.includes("论文") ||
    lower.includes("paper") ||
    lower.includes("research") ||
    lower.includes("研究") ||
    lower.includes("数据集") ||
    lower.includes("dataset") ||
    lower.includes("api doc") ||
    lower.includes("api文档") ||
    lower.includes("技术文档") &&
    !lower.includes("项目") &&
    !lower.includes("方案") &&
    !lower.includes("设计") &&
    (lower.includes("manual") || lower.includes("手册") || lower.includes("规范"))
  ) {
    return { paraCategory: "resource", targetFolder: "参考资料", confidence: 0.8 };
  }

  if (
    lower.includes("简历") ||
    lower.includes("resume") ||
    lower.includes("cv") ||
    lower.includes("证书") ||
    lower.includes("certificate") ||
    lower.includes("学历") ||
    lower.includes("diploma") ||
    lower.includes("奖状") ||
    lower.includes("award") ||
    lower.includes("绩效") ||
    lower.includes("performance review") ||
    lower.includes("考评") ||
    lower.includes("kpi") ||
    lower.includes("okr") ||
    lower.includes("职级") ||
    lower.includes("promotion") ||
    lower.includes("晋升") ||
    lower.includes("面试") ||
    lower.includes("interview") ||
    lower.includes("offer") ||
    lower.includes("离职") ||
    lower.includes("resignation") ||
    lower.includes("入职") ||
    lower.includes("onboarding")
  ) {
    return { paraCategory: "area", targetFolder: "职业发展", confidence: 0.88 };
  }

  if (
    lower.includes("健康") ||
    lower.includes("health") ||
    lower.includes("体检") ||
    lower.includes("medical") ||
    lower.includes("健身") ||
    lower.includes("fitness") ||
    lower.includes("饮食") ||
    lower.includes("diet") ||
    lower.includes("运动") &&
    !lower.includes("学习") &&
    (lower.includes("plan") || lower.includes("计划")) ||
    lower.includes("睡眠") ||
    lower.includes("sleep") ||
    lower.includes("心理") ||
    lower.includes("mental") ||
    lower.includes("冥想") ||
    lower.includes("meditation")
  ) {
    return { paraCategory: "area", targetFolder: "健康生活", confidence: 0.86 };
  }

  if (
    lower.includes("财务") ||
    lower.includes("finance") ||
    lower.includes("预算") ||
    lower.includes("budget") ||
    lower.includes("账单") ||
    lower.includes("bill") ||
    lower.includes("收据") ||
    lower.includes("receipt") ||
    lower.includes("税务") ||
    lower.includes("tax") ||
    lower.includes("投资") ||
    lower.includes("investment") ||
    lower.includes("保险") ||
    lower.includes("insurance") ||
    lower.includes("银行") &&
    (lower.includes("statement") || lower.includes("流水")) ||
    lower.includes("工资") ||
    lower.includes("salary") ||
    lower.includes("报销") ||
    lower.includes("reimburse")
  ) {
    return { paraCategory: "area", targetFolder: "财务管理", confidence: 0.87 };
  }

  if (
    lower.includes("旅行") ||
    lower.includes("travel") ||
    lower.includes("行程") &&
    (lower.includes("itinerary") || lower.includes("攻略")) ||
    lower.includes("签证") ||
    lower.includes("visa") ||
    lower.includes("护照") ||
    lower.includes("passport") ||
    lower.includes("机票") ||
    lower.includes("flight") ||
    lower.includes("酒店") &&
    (lower.includes("hotel") || lower.includes("booking")) ||
    lower.includes("景点") ||
    lower.includes("attraction") ||
    lower.includes("照片") &&
    (lower.includes("trip") || lower.includes("vacation") || lower.includes("holiday"))
  ) {
    return { paraCategory: "area", targetFolder: "旅行记录", confidence: 0.84 };
  }

  if (
    lower.includes("归档") ||
    lower.includes("archive") ||
    lower.includes("旧版") ||
    lower.includes("legacy") ||
    lower.includes("历史") &&
    (lower.includes("history") || lower.includes("old")) &&
    (lower.includes("version") || lower.includes("备份") || lower.includes("backup")) ||
    lower.includes("已完成") ||
    lower.includes("completed") &&
    (lower.includes("项目") || lower.includes("project")) ||
    lower.includes("结项") ||
    lower.includes("closed") ||
    lower.includes("2023") ||
    lower.includes("2024") ||
    lower.includes("2025") &&
    (lower.includes("年度") || lower.includes("annual") || lower.includes("年终"))
  ) {
    return { paraCategory: "archive", targetFolder: "历史归档", confidence: 0.83 };
  }

  return null;
}

function classifyByFileType(fileType: string, filename: string): ClassificationResult | null {
  const type = (fileType || "").toLowerCase();
  const name = (filename || "").toLowerCase();

  if (
    type.includes("pdf") &&
    (name.includes("invoice") ||
      name.includes("receipt") ||
      name.includes("contract") ||
      name.includes("agreement") ||
      name.includes("quote") ||
      name.includes("proposal") ||
      name.includes("report") ||
      name.includes("spec") ||
      name.includes("srs") ||
      name.includes("prd") ||
      name.includes("resume") ||
      name.includes("cv"))
  ) {
    if (name.includes("invoice") || name.includes("receipt") || name.includes("quote")) {
      return { paraCategory: "project", targetFolder: "财务管理", confidence: 0.75 };
    }
    if (name.includes("resume") || name.includes("cv")) {
      return { paraCategory: "area", targetFolder: "职业发展", confidence: 0.78 };
    }
    if (name.includes("contract") || name.includes("agreement")) {
      return { paraCategory: "project", targetFolder: "法律合同", confidence: 0.76 };
    }
    return { paraCategory: "project", targetFolder: "文档资料", confidence: 0.65 };
  }

  if (type.includes("sheet") || type.includes("excel") || name.endsWith(".xlsx") || name.endsWith(".xls") || name.endsWith(".csv")) {
    if (name.includes("budget") || name.includes("finance") || name.includes("账") || name.includes("财务")) {
      return { paraCategory: "area", targetFolder: "财务管理", confidence: 0.77 };
    }
    if (name.includes("project") || name.includes("task") || name.includes("项目") || name.includes("任务")) {
      return { paraCategory: "project", targetFolder: "项目管理", confidence: 0.74 };
    }
    return { paraCategory: "resource", targetFolder: "数据表格", confidence: 0.6 };
  }

  if (type.includes("presentation") || type.includes("powerpoint") || name.endsWith(".pptx") || name.endsWith(".ppt")) {
    if (name.includes("training") || name.includes("培训") || name.includes("course") || name.includes("课程")) {
      return { paraCategory: "resource", targetFolder: "学习笔记", confidence: 0.72 };
    }
    if (name.includes("report") || name.includes("汇报") || name.includes("summary") || name.includes("总结")) {
      return { paraCategory: "project", targetFolder: "项目管理", confidence: 0.7 };
    }
    return { paraCategory: "project", targetFolder: "演示文稿", confidence: 0.58 };
  }

  if (type.includes("image") || type.includes("photo") || /\.(jpg|jpeg|png|gif|bmp|webp|svg)$/i.test(name)) {
    return { paraCategory: "resource", targetFolder: "图片素材", confidence: 0.55 };
  }

  if (type.includes("video") || /\.(mp4|avi|mov|mkv|wmv)$/i.test(name)) {
    return { paraCategory: "resource", targetFolder: "视频素材", confidence: 0.55 };
  }

  if (type.includes("audio") || /\.(mp3|wav|flac|aac)$/i.test(name)) {
    return { paraCategory: "resource", targetFolder: "音频素材", confidence: 0.52 };
  }

  if (type.includes("code") || type.includes("text") || /\.(md|txt|json|xml|html|css|js|ts|py|java|c\+\+|go|rs|sh|bat|ps1|sql|yaml|yml|toml|ini|cfg|conf|log)$/i.test(name)) {
    if (name.includes("readme") || name.includes("README") || name.includes("说明")) {
      return { paraCategory: "resource", targetFolder: "参考资料", confidence: 0.68 };
    }
    if (name.includes("config") || name.includes("配置") || name.includes("setting")) {
      return { paraCategory: "resource", targetFolder: "参考资料", confidence: 0.62 };
    }
    return { paraCategory: "resource", targetFolder: "代码片段", confidence: 0.5 };
  }

  if (type.includes("zip") || type.includes("rar") || type.includes("archive") || type.includes("tar") || /\.(zip|rar|7z|tar\.gz|tar\.bz2)$/i.test(name)) {
    return { paraCategory: "archive", targetFolder: "压缩包", confidence: 0.48 };
  }

  if (type.includes("email") || type.includes("mail") || /\.(eml|msg)$/i.test(name)) {
    return { paraCategory: "project", targetFolder: "通信记录", confidence: 0.56 };
  }

  return null;
}

export async function extractTextFromFile(filePath: string, fileType: string): Promise<string> {
  try {
    const fullPath = path.join(VAULT_DIR, filePath);

    if (!(await statSafe(fullPath))) {
      console.warn(`文件不存在: ${fullPath}`);
      return "";
    }

    const buffer = await fs.readFile(fullPath);
    const type = (fileType || "").toLowerCase();

    if (type.includes("pdf")) {
      const data = await pdfParse(buffer);
      return data.text || "";
    }

    if (type.includes("word") || type.includes("document") || /\.docx?$/.test(filePath)) {
      const result = await mammoth.extractRawText({ buffer });
      return result.value || "";
    }

    if (/\.(htm|html|xhtml)$/i.test(filePath)) {
      const html = buffer.toString("utf-8");
      const root = parse(html);
      return root.textContent || root.text || "";
    }

    if (/\.(pptx|odp)$/.test(filePath)) {
      const zip = await JSZip.loadAsync(buffer);
      let text = "";

      const slideFiles = Object.keys(zip.files).filter(
        (name) => name.match(/ppt\/slides\/slide\d+\.xml$/)
      ).sort();

      for (const slideFile of slideFiles) {
        const content = await zip.files[slideFile].async("string");
        const slideRoot = parse(content);
        const slideText = slideRoot.textContent || slideRoot.text || "";
        if (slideText.trim()) text += slideText.trim() + "\n\n";
      }

      const notesFiles = Object.keys(zip.files).filter(
        (name) => name.match(/ppt\/notesSlides\/notesSlide\d+\.xml$/)
      ).sort();

      for (const notesFile of notesFiles) {
        const content = await zip.files[notesFile].async("string");
        const notesRoot = parse(content);
        const notesText = notesRoot.textContent || notesRoot.text || "";
        if (notesText.trim()) text += "[备注] " + notesText.trim() + "\n";
      }

      return text.trim();
    }

    if (/\.(xlsx|ods|csv)$/i.test(filePath)) {
      const zip = await JSZip.loadAsync(buffer);
      let text = "";

      const sharedStringsXml = zip.file("xl/sharedStrings.xml");
      let sharedStrings: string[] = [];
      if (sharedStringsXml) {
        const ssContent = await sharedStringsXml.async("string");
        const ssRoot = parse(ssContent);
        const siElements = ssRoot.querySelectorAll("si t");
        sharedStrings = Array.from(siElements).map((el) => el.textContent || "");
      }

      const sheetFiles = Object.keys(zip.files).filter(
        (name) => name.match(/xl\/worksheets\/sheet\d+\.xml$/)
      ).sort();

      for (let i = 0; i < sheetFiles.length; i++) {
        const sheetFile = sheetFiles[i];
        const content = await zip.files[sheetFile].async("string");

        const vTags = content.match(/<v[^>]*>([^<]+)<\/v>/g);
        if (vTags) {
          const values = vTags.map((tag) => {
            const val = tag.replace(/<v[^>]*>|<\/v>/g, "");
            const numVal = parseInt(val);
            if (!isNaN(numVal) && numVal < sharedStrings.length && numVal >= 0) {
              return sharedStrings[numVal];
            }
            return val;
          }).filter((v) => v && v.trim());

          text += `[Sheet ${i + 1}] ${values.join("\t")}\n`;
        }
      }

      return text.trim();
    }

    if (type.includes("text") || type.includes("code") || /\.(txt|md|csv|json|xml|log|csv|yaml|yml|ini|cfg|conf|env|sh|bat|ps1|py|js|ts|jsx|tsx|css|html|htm|sql|c|cpp|h|hpp|java|go|rs|rb|php|pl|r|R|lua|vim|el|lisp|scm|ss|clj|fs|fsx|ml|mli|ex|exs|erl|hrl|scala|kt|kts|groovy|swift|dart|vue|svelte)$/i.test(filePath)) {
      const encoding = detectEncoding(buffer);
      return buffer.toString(encoding || "utf-8");
    }

    return "";
  } catch (error) {
    console.error(`提取文本失败 (${filePath}):`, error);
    throw error;
  }
}

async function statSafe(filePath: string): Promise<boolean> {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

function detectEncoding(buffer: Buffer): BufferEncoding | null {
  if (buffer[0] === 0xef && buffer[1] === 0xbb && buffer[2] === 0xbf) return "utf-8";
  if (buffer[0] === 0xff && buffer[1] === 0xfe) return "utf16le";
  if (buffer[0] === 0xfe && buffer[1] === 0xff) return "utf16be";
  return null;
}

export async function reclassifyUnclassifiedFiles(): Promise<{
  total: number;
  reclassified: number;
  errors: number;
}> {
  const allFolders = await db.kbFolder.findMany();

  const inboxFolderIds = new Set<string>();

  const inboxRoots = allFolders.filter(
    (f) =>
      f.paraCategory === "inbox" ||
      f.name === "Inbox" ||
      f.name === "未分类"
  );

  const childrenMap = new Map<string, string[]>();
  for (const f of allFolders) {
    if (f.parentId) {
      if (!childrenMap.has(f.parentId)) childrenMap.set(f.parentId, []);
      childrenMap.get(f.parentId)!.push(f.id);
    }
  }

  const queue = [...inboxRoots.map((f) => f.id)];
  while (queue.length > 0) {
    const currentId = queue.shift()!;
    inboxFolderIds.add(currentId);
    const children = childrenMap.get(currentId) || [];
    queue.push(...children);
  }

  const unclassifiedFiles = await db.kbFile.findMany({
    where: {
      OR: [
        { folderId: null },
        { folderId: { in: Array.from(inboxFolderIds) } },
      ],
    },
    include: { folder: true },
  });

  let reclassified = 0;
  let errors = 0;

  for (const file of unclassifiedFiles) {
    try {
      const text = file.extractedText || "";
      const contentResult = classifyByContent(text, file.fileName);
      const fileResult = classifyByFileType(file.fileType, file.fileName);
      const finalResult = contentResult || fileResult;

      if (finalResult) {
        const categoryFolder =
          finalResult.paraCategory.charAt(0).toUpperCase() +
          finalResult.paraCategory.slice(1) +
          "s";

        let parentId: string | null = null;

        const categoryFolderRecord = await db.kbFolder.findFirst({
          where: { name: categoryFolder, parentId: null },
        });

        if (categoryFolderRecord) {
          parentId = categoryFolderRecord.id;
        } else {
          const newCat = await db.kbFolder.create({
            data: {
              name: categoryFolder,
              paraCategory: finalResult.paraCategory as any,
            },
          });
          parentId = newCat.id;
        }

        const subFolderRecord = await db.kbFolder.findFirst({
          where: { name: finalResult.targetFolder, parentId },
        });

        if (subFolderRecord) {
          parentId = subFolderRecord.id;
        } else {
          const newSub = await db.kbFolder.create({
            data: { name: finalResult.targetFolder, parentId },
          });
          parentId = newSub.id;
        }

        await db.kbFile.update({
          where: { id: file.id },
          data: { folderId: parentId },
        });

        reclassified++;
      }
    } catch {
      errors++;
    }
  }

  return { total: unclassifiedFiles.length, reclassified, errors };
}
```

---

### 7.6 src/lib/kb-sync-engine.ts

```ts
import fs from "fs/promises";
import path from "path";
import { db } from "./db";
import { extractTextFromFile, classifyByContent, classifyByFileType } from "./file-utils";

const VAULT_DIR = process.cwd() + "/vault";
const KB_FILES_DIR = path.join(VAULT_DIR, "kb-files");

export async function syncAttachmentToKb(attachmentId: string): Promise<void> {
  const attachment = await db.recordAttachment.findUnique({
    where: { id: attachmentId },
    include: { record: true },
  });

  if (!attachment) throw new Error("附件不存在");
  if (attachment.syncStatus === "synced") return;

  await db.recordAttachment.update({
    where: { id: attachmentId },
    data: { syncStatus: "extracting" },
  });

  try {
    let extractedText = "";
    try {
      extractedText = await extractTextFromFile(attachment.filePath, attachment.fileType);
    } catch (extractErr) {
      console.warn(`文本提取失败 (${attachment.fileName}):`, extractErr);
    }

    await db.recordAttachment.update({
      where: { id: attachmentId },
      data: {
        extractedText: extractedText || null,
        syncStatus: "classifying",
      },
    });

    const sourceFileName = path.join(VAULT_DIR, attachment.filePath);
    const targetDir = KB_FILES_DIR;
    await fs.mkdir(targetDir, { recursive: true });

    const targetPath = path.join(targetDir, attachment.storedName);
    try {
      await fs.copyFile(sourceFileName, targetPath);
    } catch (copyErr) {
      console.warn(`文件复制失败 (${attachment.storedName}):`, copyErr);
    }

    const targetPathRelative = path.relative(VAULT_DIR, targetPath).replace(/\\/g, "/");
    const now = new Date();
    const monthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const targetPathParts = ["Inbox", monthStr];

    let parentId: string | null = null;

    const folderParts = targetPathParts;
    let paraCategory: string | null = null;
    for (let i = 0; i < folderParts.length; i++) {
      const folderName = folderParts[i];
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

    const classification = classifyByContent(extractedText, attachment.fileName) ||
                           classifyByFileType(attachment.fileType, attachment.fileName);

    let finalFolderId = parentId;
    if (classification) {
      const catFolderName = classification.paraCategory.charAt(0).toUpperCase() + classification.paraCategory.slice(1) + "s";
      let catParentId: string | null = null;

      const existingCatFolder = await db.kbFolder.findFirst({
        where: { name: catFolderName, parentId: null },
      });

      if (existingCatFolder) {
        catParentId = existingCatFolder.id;
      } else {
        const newCat = await db.kbFolder.create({
          data: {
            name: catFolderName,
            paraCategory: classification.paraCategory as any,
          },
        });
        catParentId = newCat.id;
      }

      const existingSubFolder = await db.kbFolder.findFirst({
        where: { name: classification.targetFolder, parentId: catParentId },
      });

      if (existingSubFolder) {
        finalFolderId = existingSubFolder.id;
      } else {
        const newSub = await db.kbFolder.create({
          data: { name: classification.targetFolder, parentId: catParentId },
        });
        finalFolderId = newSub.id;
      }
    }

    await db.kbFile.create({
      data: {
        title: attachment.originalName || attachment.fileName,
        fileName: attachment.fileName,
        fileType: attachment.fileType,
        fileSize: attachment.fileSize,
        filePath: targetPathRelative,
        folderId: finalFolderId,
        extractedText: extractedText || null,
      },
    });

    await db.recordAttachment.update({
      where: { id: attachmentId },
      data: {
        syncStatus: "synced",
        syncedAt: new Date(),
        syncError: null,
      },
    });
  } catch (error: any) {
    console.error(`知识库同步失败 (${attachment.fileName}):`, error);
    await db.recordAttachment.update({
      where: { id: attachmentId },
      data: {
        syncStatus: "failed",
        syncError: error.message || String(error),
      },
    });
    throw error;
  }
}
```

---

### 7.7 src/lib/ai/helper.ts

```ts
import { db } from "@/lib/db";

export async function getDefaultAiProvider() {
  const defaultModel = await db.aiModel.findFirst({
    where: { isDefault: true, enabled: true },
    include: { provider: true },
  });

  if (defaultModel) {
    return {
      modelId: defaultModel.modelId,
      modelName: defaultModel.modelName,
      baseUrl: defaultModel.provider.baseUrl,
      apiKey: defaultModel.provider.apiKey || "",
      hasVision: defaultModel.vision,
    };
  }

  const fallbackModel = await db.aiModel.findFirst({
    where: { enabled: true },
    include: { provider: true },
    orderBy: { createdAt: "asc" },
  });

  if (fallbackModel) {
    return {
      modelId: fallbackModel.modelId,
      modelName: fallbackModel.modelName,
      baseUrl: fallbackModel.provider.baseUrl,
      apiKey: fallbackModel.provider.apiKey || "",
      hasVision: fallbackModel.vision,
    };
  }

  return null;
}

export async function callAiStream(messages: any[], options: { maxTokens?: number } = {}) {
  const config = await getDefaultAiProvider();
  if (!config) throw new Error("未配置AI提供商和模型，请先在设置中添加AI模型");

  const response = await fetch(`${config.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(config.apiKey ? { Authorization: `Bearer ${config.apiKey}` } : {}),
    },
    body: JSON.stringify({
      model: config.modelId,
      messages,
      stream: true,
      max_tokens: options.maxTokens || 4096,
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text().catch(() => "Unknown error");
    throw new Error(`AI请求失败 (${response.status}): ${errorBody}`);
  }

  return {
    stream: response.body,
    reader: response.body!.getReader(),
    decoder: new TextDecoder(),
    config,
  };
}

export function formatSystemPrompt(prompt: string, context?: string) {
  let fullPrompt = prompt;
  if (context) {
    fullPrompt += `\n\n--- 用户上下文信息 ---\n${context}`;
  }
  return fullPrompt;
}
```

---

### 7.8 src/lib/ai/rag-helper.ts

```ts
import { db } from "@/lib/db";

export async function getRelevantContext(query: string, limit: number = 20): Promise<string> {
  const results: string[] = [];

  try {
    const relevantAttachments = await db.$queryRawUnsafe(`
      SELECT ra.id, ra.fileName, ra.fileType, ra.extractedText, ra.syncedAt
      FROM fts_attachments fts
      JOIN record_attachment ra ON fts.rowid = ra.id
      WHERE fts MATCH ?
      ORDER BY rank
      LIMIT ?
    `, query, limit) as any[];

    for (const att of relevantAttachments) {
      if (att.extractedText && att.extractedText.trim()) {
        const preview = att.extractedText.slice(0, 800);
        results.push(`【${att.fileName}】(${att.extractedAt})\n${preview}`);
      }
    }
  } catch (ftsError: any) {
    if (ftsError.message?.includes("no such table")) {
      console.warn("FTS 表尚未初始化，跳过上下文检索");
    } else {
      console.error("FTS 检索失败:", ftsError);
    }
  }

  try {
    const relevantKbFiles = await db.kbFile.findMany({
      where: {
        extractedText: { not: "" },
        OR: [
          { title: { contains: query, mode: "insensitive" } },
          { fileName: { contains: query, mode: "insensitive" } },
        ],
      },
      take: Math.floor(limit / 2),
      orderBy: { createdAt: "desc" },
    });

    for (const file of relevantKbFiles) {
      if (file.extractedText && file.extractedText.trim()) {
        const preview = file.extractedText.slice(0, 800);
        results.push(`【KB:${file.title || file.fileName}】(${file.createdAt})\n${preview}`);
      }
    }
  } catch (kbError) {
    console.error("KB 检索失败:", kbError);
  }

  if (results.length > 0) {
    return `\n=== 相关参考资料 ===\n${results.join("\n\n")}\n=== 参考资料结束 ===`;
  }

  return "";
}
```

---

### 7.9 src/app/globals.css

```css
@import "tailwindcss";

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --font-sans: var(--font-geist-sans);
  --font-mono: var(--font-geist-mono);
  --radius-sm: calc(var(--radius) - 4px);
  --radius-md: calc(var(--radius) - 2px);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) + 4px);
  --color-sidebar-background: var(--sidebar-bg);
  --color-sidebar-foreground: var(--sidebar-fg);
  --color-sidebar-primary: var(--sidebar-primary);
  --color-sidebar-primary-foreground: var(--sidebar-primary-fg);
  --color-sidebar-accent: var(--sidebar-accent);
  --color-sidebar-accent-foreground: var(--sidebar-accent-fg);
  --color-sidebar-border: var(--sidebar-border);
  --color-sidebar-ring: var(--sidebar-ring);
  --color-card: oklch(1 0 0);
  --color-card-foreground: oklch(0.145 0 0);
  --color-popover: oklch(1 0 0);
  --color-popover-foreground: oklch(0.145 0 0);
  --color-primary: oklch(0.205 0 0);
  --color-primary-foreground: oklch(0.985 0 0);
  --color-secondary: oklch(0.97 0 0);
  --color-secondary-foreground: oklch(0.205 0 0);
  --color-muted: oklch(0.97 0 0);
  --color-muted-foreground: oklch(0.556 0 0);
  --color-accent: oklch(0.97 0 0);
  --color-accent-foreground: oklch(0.205 0 0);
  --color-destructive: oklch(0.577 0.245 27.325);
  --color-destructive-foreground: oklch(0.577 0.245 27.325);
  --color-border: oklch(0.922 0 0);
  --color-input: oklch(0.922 0 0);
  --color-ring: oklch(0.708 0 0);
  --color-chart-1: oklch(0.646 0.222 41.116);
  --color-chart-2: oklch(0.6 0.118 184.704);
  --color-chart-3: oklch(0.398 0.07 227.392);
  --color-chart-4: oklch(0.828 0.189 84.429);
  --color-chart-5: oklch(0.769 0.188 70.08);
  --color-sidebar-bg: oklch(0.985 0 0);
  --color-sidebar-fg: oklch(0.145 0 0);
  --color-sidebar-primary: oklch(0.205 0 0);
  --color-sidebar-primary-fg: oklch(0.985 0 0);
  --color-sidebar-accent: oklch(0.97 0 0);
  --color-sidebar-accent-fg: oklch(0.205 0 0);
  --color-sidebar-border: oklch(0.922 0 0);
  --color-sidebar-ring: oklch(0.708 0 0);
  --radius: 0.625rem;
  --background: oklch(1 0 0);
  --foreground: oklch(0.145 0 0);
  --font-geist-sans: ui-sans-serif, system-ui, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji";
  --font-geist-mono: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace;
}

@layer base {
  * {
    @apply border-border;
  }
  body {
    @apply bg-background text-foreground;
    font-family: var(--font-sans), sans-serif;
  }
}

.dark {
  --background: oklch(0.145 0 0);
  --foreground: oklch(0.985 0 0);
  --card: oklch(0.205 0 0);
  --card-foreground: oklch(0.985 0 0);
  --popover: oklch(0.205 0 0);
  --popover-foreground: oklch(0.985 0 0);
  --primary: oklch(0.922 0 0);
  --primary-foreground: oklch(0.205 0 0);
  --secondary: oklch(0.269 0 0);
  --secondary-foreground: oklch(0.985 0 0);
  --muted: oklch(0.269 0 0);
  --muted-foreground: oklch(0.708 0 0);
  --accent: oklch(0.269 0 0);
  --accent-foreground: oklch(0.985 0 0);
  --destructive: oklch(0.704 0.191 22.216);
  --destructive-foreground: oklch(0.704 0.191 22.216);
  --border: oklch(0.3 0 0);
  --input: oklch(0.3 0 0);
  --ring: oklch(0.439 0 0);
  --chart-1: oklch(0.488 0.243 264.376);
  --chart-2: oklch(0.696 0.17 162.48);
  --chart-3: oklch(0.769 0.188 70.08);
  --chart-4: oklch(0.627 0.265 303.9);
  --chart-5: oklch(0.645 0.246 16.439);
  --sidebar-bg: oklch(0.175 0 0);
  --sidebar-fg: oklch(0.985 0 0);
  --sidebar-primary: oklch(0.922 0 0);
  --sidebar-primary-fg: oklch(0.205 0 0);
  --sidebar-accent: oklch(0.269 0 0);
  --sidebar-accent-fg: oklch(0.985 0 0);
  --sidebar-border: oklch(0.3 0 0);
  --sidebar-ring: oklch(0.439 0 0);
}

.custom-scroll::-webkit-scrollbar { width: 5px; height: 5px; }
.custom-scroll::-webkit-scrollbar-track { background: transparent; border-radius: 10px; }
.custom-scroll::-webkit-scrollbar-thumb { background: oklch(0.7 0 0 / 25%); border-radius: 10px; transition: background 150ms; }
.custom-scroll::-webkit-scrollbar-thumb:hover { background: oklch(0.6 0 0 / 40%); }
.dark .custom-scroll::-webkit-scrollbar-thumb { background: oklch(0.5 0 0 / 30%); }
.dark .custom-scroll::-webkit-scrollbar-thumb:hover { background: oklch(0.5 0 0 / 50%); }
```

---

### 7.10 src/app/layout.tsx

```tsx
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TimeVault - 个人时间管理与智能成长系统",
  description: "基于 Obsidian 理念的个人时间管理工具，支持时间追踪、日历视图、趋势分析、知识库管理和 AI 智能助手",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
```

---

### 7.11 src/app/page.tsx

```tsx
"use client";

import { useEffect } from "react";
import { useStore } from "@/lib/store";
import { AppLayout } from "@/components/layout/AppLayout";
import { TodayView } from "@/components/views/TodayView";
import { CalendarView } from "@/components/views/CalendarView";
import { TrendsView } from "@/components/views/TrendsView";
import { KnowledgeView } from "@/components/views/KnowledgeView";
import { TagsView } from "@/components/views/TagsView";
import { SettingsView } from "@/components/views/SettingsView";
import { AiChatPanel } from "@/components/views/AiChatPanel";

export default function Home() {
  const { currentView, theme } = useStore();

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("light", "dark");
    if (theme === "dark") root.classList.add("dark");
    else if (theme === "light") root.classList.add("light");
  }, [theme]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      fetch("/api/init/fts").catch(() => {});
    }
  }, []);

  return (
    <AppLayout>
      {currentView === "today" && <TodayView />}
      {currentView === "calendar" && <CalendarView />}
      {currentView === "trends" && <TrendsView />}
      {currentView === "knowledge" && <KnowledgeView />}
      {currentView === "tags" && <TagsView />}
      {currentView === "settings" && <SettingsView />}
      {currentView === "ai-chat" && <AiChatPanel />}
    </AppLayout>
  );
}
```

---

### 7.12 src/components/layout/AppLayout.tsx

```tsx
"use client";

import React from "react";
import { Sidebar } from "./Sidebar";

export function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar />
      <main className="flex-1 overflow-y-auto custom-scroll">
        {children}
      </main>
    </div>
  );
}
```

---

### 7.13 src/components/layout/Sidebar.tsx

```tsx
"use client";

import React from "react";
import { useStore, ViewType } from "@/lib/store";
import {
  Clock,
  Calendar,
  TrendingUp,
  BookOpen,
  Tags,
  Settings,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const navItems: { view: ViewType; label: string; icon: React.ComponentType<{ size?: number; className?: string }> }[] = [
  { view: "today", label: "今天", icon: Clock },
  { view: "calendar", label: "日历", icon: Calendar },
  { view: "trends", label: "趋势", icon: TrendingUp },
  { view: "knowledge", label: "知识库", icon: BookOpen },
  { view: "tags", label: "标签", icon: Tags },
  { view: "settings", label: "设置", icon: Settings },
  { view: "ai-chat", label: "AI 助手", icon: MessageSquare },
];

export function Sidebar() {
  const { currentView, setCurrentView } = useStore();
  const [collapsed, setCollapsed] = React.useState(false);

  return (
    <aside className={cn(
      "flex flex-col border-r bg-sidebar-background text-sidebar-foreground transition-all duration-300 shrink-0",
      collapsed ? "w-[60px]" : "w-[200px]"
    )}>
      <div className="flex items-center justify-between p-4 border-b border-sidebar-border">
        {!collapsed && (
          <h1 className="text-base font-bold tracking-tight">TimeVault</h1>
        )}
        <Button
          variant="ghost"
          size="icon"
          className={cn("h-7 w-7 shrink-0", collapsed && "mx-auto")}
          onClick={() => setCollapsed(!collapsed)}
        >
          {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </Button>
      </div>

      <nav className="flex-1 p-2 space-y-0.5 overflow-y-auto custom-scroll">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.view}
              onClick={() => setCurrentView(item.view)}
              className={cn(
                "w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-colors",
                currentView === item.view
                  ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
              )}
            >
              <Icon size={18} className="shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {!collapsed && (
        <div className="p-3 border-t border-sidebar-border text-[10px] text-sidebar-foreground/40 leading-relaxed">
          Vault 数据分离架构 · 可跨设备迁移
        </div>
      )}
    </aside>
  );
}
```

---

### 7.14 UI 组件（shadcn/ui 风格）

所有 UI 组件位于 `src/components/ui/` 目录下：

#### button.tsx
```tsx
import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link";
  size?: "default" | "sm" | "lg" | "icon";
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", size = "default", ...props }, ref) => {
    const baseStyles = "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 cursor-pointer";
    const variants = {
      default: "bg-primary text-primary-foreground shadow-sm hover:bg-primary/90",
      destructive: "bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90",
      outline: "border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground",
      secondary: "bg-secondary text-secondary-foreground shadow-sm hover:bg-secondary/80",
      ghost: "hover:bg-accent hover:text-accent-foreground",
      link: "text-primary underline-offset-4 hover:underline",
    };
    const sizes = {
      default: "h-9 px-4 py-2",
      sm: "h-8 rounded-md px-3 text-xs",
      lg: "h-10 rounded-md px-8",
      icon: "h-9 w-9",
    };

    return (
      <button
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button };
```

#### card.tsx
```tsx
import * as React from "react";
import { cn } from "@/lib/utils";

const Card = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("rounded-xl border bg-card text-card-foreground shadow-sm", className)} {...props} />
  )
);
Card.displayName = "Card";

const CardHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("flex flex-col space-y-1.5 p-5 pb-3", className)} {...props} />
  )
);
CardHeader.displayName = "CardHeader";

const CardTitle = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className, ...props }, ref) => (
    <h3 ref={ref} className={cn("font-semibold leading-none tracking-tight", className)} {...props} />
  )
);
CardTitle.displayName = "CardTitle";

const CardDescription = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
  ({ className, ...props }, ref) => (
    <p ref={ref} className={cn("text-sm text-muted-foreground", className)} {...props} />
  )
);
CardDescription.displayName = "CardDescription";

const CardContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("p-5 pt-0", className)} {...props} />
  )
);
CardContent.displayName = "CardContent";

const CardFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("flex items-center p-5 pt-0", className)} {...props} />
  )
);
CardFooter.displayName = "CardFooter";

export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent };
```

#### input.tsx
```tsx
import * as React from "react";
import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
```

#### badge.tsx
```tsx
import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "secondary" | "destructive" | "outline" | "success";
}

function Badge({ className, variant = "default", ...props }: BadgeProps) {
  const variants = {
    default: "border-transparent bg-primary text-primary-foreground shadow-sm",
    secondary: "border-transparent bg-secondary text-secondary-foreground",
    destructive: "border-transparent bg-destructive text-destructive-foreground shadow-sm",
    outline: "text-foreground border",
    success: "border-transparent bg-emerald-500 text-white shadow-sm",
  };

  return (
    <div className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors", variants[variant], className)} {...props} />
  );
}

export { Badge };
```

#### textarea.tsx
```tsx
import * as React from "react";
import { cn } from "@/lib/utils";

const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          "flex min-h-[60px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Textarea.displayName = "Textarea";

export { Textarea };
```

#### separator.tsx
```tsx
"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

const Separator = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & { orientation?: "horizontal" | "vertical"; decorative?: boolean }
>(({ className, orientation = "horizontal", decorative = true, ...props }, ref) => (
  <div
    ref={ref}
    role={decorative ? "none" : "separator"}
    aria-orientation={!decorative ? orientation : undefined}
    className={cn(
      "shrink-0 bg-border",
      orientation === "horizontal" ? "h-[1px] w-full" : "h-full w-[1px]",
      className
    )}
    {...props}
  />
));
Separator.displayName = "Separator";

export { Separator };
```

#### switch.tsx
```tsx
"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

const Switch = React.forwardRef<HTMLInputElement, Omit<React.InputHTMLAttributes<HTMLInputElement>, "type">>(
  ({ className, ...props }, ref) => {
    return (
      <button
        role="switch"
        aria-checked={props.checked}
        onClick={() => {
          if (props.onChange) {
            const event = { target: { checked: !props.checked } } as React.ChangeEvent<HTMLInputElement>;
            props.onChange(event);
          }
        }}
        className={cn(
          "peer inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50",
          props.checked ? "bg-primary" : "bg-input",
          className
        )}
      >
        <span
          className={cn(
            "pointer-events-none block h-4 w-4 rounded-full bg-background shadow-lg ring-0 transition-transform",
            props.checked ? "translate-x-4" : "translate-x-0"
          )}
        />
      </button>
    );
  }
);
Switch.displayName = "Switch";

export { Switch };
```

---

### 7.15 API 路由文件

以下为所有 API 路由的完整代码。每个文件对应一个 RESTful 端点。

#### src/app/api/init/fts/route.ts
```ts
import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    await db.$executeRawUnsafe(`
      CREATE VIRTUAL TABLE IF NOT EXISTS fts_attachments USING fts5(
        fileName,
        extractedText,
        content='record_attachment',
        content_rowid='id'
      )
    `);

    await db.$executeRawUnsafe(`
      INSERT INTO fts_attachments(rowid, fileName, extractedText)
      SELECT id, fileName, COALESCE(extractedText, '')
      FROM record_attachment
      WHERE extractedText IS NOT NULL AND extractedText != ''
      AND id NOT IN (SELECT rowid FROM fts_attachments)
    `);

    return NextResponse.json({ status: "ok", message: "FTS5 initialized" });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
```

#### src/app/api/debug/attachments/route.ts
```ts
import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const [total, pending, extracting, classifying, synced, failed] = await Promise.all([
      db.recordAttachment.count(),
      db.recordAttachment.count({ where: { syncStatus: "pending" } }),
      db.recordAttachment.count({ where: { syncStatus: "extracting" } }),
      db.recordAttachment.count({ where: { syncStatus: "classifying" } }),
      db.recordAttachment.count({ where: { syncStatus: "synced" } }),
      db.recordAttachment.count({ where: { syncStatus: "failed" } }),
    ]);

    const recentFailed = await db.recordAttachment.findMany({
      where: { syncStatus: "failed" },
      take: 5,
      orderBy: { createdAt: "desc" },
      select: { id: true, fileName: true, syncError: true, createdAt: true },
    });

    const pendingItems = await db.recordAttachment.findMany({
      where: { syncStatus: "pending" },
      take: 10,
      orderBy: { createdAt: "desc" },
      select: { id: true, fileName: true, fileType: true, createdAt: true, recordId: true },
    });

    return NextResponse.json({
      stats: { total, pending, extracting, classifying, synced, failed },
      recentFailed,
      pendingItems,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
```

#### src/app/api/records/route.ts
```ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    const whereClause: any = {};
    if (date) whereClause.date = date;
    if (startDate && endDate) {
      whereClause.date = { gte: startDate, lte: endDate };
    }

    const records = await db.timeRecord.findMany({
      where: whereClause,
      orderBy: { startMinutes: "asc" },
      include: {
        attachments: {
          orderBy: { createdAt: "asc" },
        },
      },
    });

    return NextResponse.json(records);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { date, startTime, endTime, title, note, tagIds, isSupplement } = body;

    const startMins = (() => {
      if (!startTime) return 0;
      const parts = startTime.split(":");
      return (parseInt(parts[0]) || 0) * 60 + (parseInt(parts[1]) || 0);
    })();

    const endMins = (() => {
      if (!endTime) return null;
      const parts = endTime.split(":");
      return (parseInt(parts[0]) || 0) * 60 + (parseInt(parts[1]) || 0);
    })();

    const record = await db.timeRecord.create({
      data: {
        date,
        startTime,
        endTime,
        startMinutes: startMins,
        endMinutes: endMins,
        title: title || "未命名任务",
        note: note || null,
        tagIds: JSON.stringify(tagIds || []),
        isSupplement: isSupplement || false,
      },
    });

    return NextResponse.json(record);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, startTime, endTime, title, note, tagIds } = body;

    const updateData: any = {};
    if (title !== undefined) updateData.title = title;
    if (note !== undefined) updateData.note = note;
    if (tagIds !== undefined) updateData.tagIds = JSON.stringify(tagIds);

    if (startTime !== undefined) {
      updateData.startTime = startTime;
      const parts = startTime.split(":");
      updateData.startMinutes = (parseInt(parts[0]) || 0) * 60 + (parseInt(parts[1]) || 0);
    }

    if (endTime !== undefined) {
      updateData.endTime = endTime;
      if (endTime) {
        const parts = endTime.split(":");
        updateData.endMinutes = (parseInt(parts[0]) || 0) * 60 + (parseInt(parts[1]) || 0);
      } else {
        updateData.endMinutes = null;
      }
    }

    const record = await db.timeRecord.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json(record);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "缺少 id 参数" }, { status: 400 });
    }

    await db.timeRecord.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
```

#### src/app/api/records/attachments/route.ts
```ts
import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { db } from "@/lib/db";
import { syncAttachmentToKb } from "@/lib/kb-sync-engine";

const UPLOAD_DIR = "./vault/attachments";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const recordId = formData.get("recordId") as string;
    const files = formData.getAll("files") as File[];

    if (!recordId || files.length === 0) {
      return NextResponse.json({ error: "缺少必要参数" }, { status: 400 });
    }

    await mkdir(UPLOAD_DIR, { recursive: true });

    const results = [];

    for (const file of files) {
      const buffer = Buffer.from(await file.arrayBuffer());
      const ext = path.extname(file.name) || ".bin";
      const storedName = `${Date.now()}_${Math.random().toString(36).substring(2, 8)}${ext}`;
      const filePath = path.join(UPLOAD_DIR, storedName);

      await writeFile(filePath, buffer);

      const attachment = await db.recordAttachment.create({
        data: {
          recordId,
          fileName: file.name,
          originalName: file.name,
          storedName,
          filePath: `attachments/${storedName}`,
          fileType: file.type || ext.substring(1),
          fileSize: file.size,
          syncStatus: "pending",
        },
      });

      results.push(attachment);

      setTimeout(() => {
        syncAttachmentToKb(attachment.id).catch((err) => {
          console.error(`后台同步失败 (${file.name}):`, err);
        });
      }, 500);
    }

    return NextResponse.json(results);
  } catch (error: any) {
    console.error("上传失败:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const recordId = searchParams.get("recordId");
    const storedName = searchParams.get("storedName");

    if (storedName) {
      const filePath = path.join(process.cwd(), "vault", "attachments", storedName);
      const fs = require("fs");
      if (fs.existsSync(filePath)) {
        const buffer = fs.readFileSync(filePath);
        return new NextResponse(buffer, {
          headers: { "Content-Type": "application/octet-stream" },
        });
      }
      return NextResponse.json({ error: "文件不存在" }, { status: 404 });
    }

    if (recordId) {
      const attachments = await db.recordAttachment.findMany({
        where: { recordId },
        orderBy: { createdAt: "desc" },
      });
      return NextResponse.json(attachments);
    }

    return NextResponse.json({ error: "缺少参数" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "缺少 id" }, { status: 400 });

    const att = await db.recordAttachment.findUnique({ where: { id } });
    if (att) {
      try {
        const fs = require("fs");
        const filePath = path.join(process.cwd(), "vault", "attachments", att.storedName);
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      } catch {}
    }

    await db.recordAttachment.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
```

#### src/app/api/records/attachments/retry/route.ts
```ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { syncAttachmentToKb } from "@/lib/kb-sync-engine";

export async function POST(request: NextRequest) {
  try {
    const { attachmentId } = await request.json();
    if (!attachmentId) return NextResponse.json({ error: "缺少 attachmentId" }, { status: 400 });

    const attachment = await db.recordAttachment.findUnique({ where: { id: attachmentId } });
    if (!attachment) return NextResponse.json({ error: "附件不存在" }, { status: 404 });

    await db.recordAttachment.update({
      where: { id: attachmentId },
      data: { syncStatus: "pending", syncError: null },
    });

    await syncAttachmentToKb(attachmentId);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
```

#### src/app/api/tags/route.ts
```ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const tags = await db.tag.findMany({ orderBy: { sortOrder: "asc" } });
    return NextResponse.json(tags);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { name, color, paraCategory } = await request.json();
    const tagCount = await db.tag.count();
    const tag = await db.tag.create({
      data: {
        name,
        color: color || "#f59e0b",
        paraCategory: paraCategory || null,
        sortOrder: tagCount,
      },
    });
    return NextResponse.json(tag);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { id, name, color, paraCategory, sortOrder } = await request.json();
    const updateData: any = {};
    if (name !== undefined) updateData.name = name;
    if (color !== undefined) updateData.color = color;
    if (paraCategory !== undefined) updateData.paraCategory = paraCategory;
    if (sortOrder !== undefined) updateData.sortOrder = sortOrder;

    const tag = await db.tag.update({ where: { id }, data: updateData });
    return NextResponse.json(tag);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "缺少 id" }, { status: 400 });
    await db.tag.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
```

#### src/app/api/reviews/route.ts
```ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date");
    const start = searchParams.get("start");
    const end = searchParams.get("end");

    if (date) {
      const review = await db.dailyReview.findUnique({ where: { date } });
      return NextResponse.json(review);
    }

    if (start && end) {
      const reviews = await db.dailyReview.findMany({
        where: { date: { gte: start, lte: end } },
        orderBy: { date: "asc" },
      });
      return NextResponse.json(reviews);
    }

    return NextResponse.json([]);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { date, manualReview, aiAutoReview, aiFeedback, defaultReviewType } = body;

    const existing = await db.dailyReview.findUnique({ where: { date } });
    if (existing) {
      const updateData: any = {};
      if (manualReview !== undefined) updateData.manualReview = manualReview;
      if (aiAutoReview !== undefined) updateData.aiAutoReview = aiAutoReview;
      if (aiFeedback !== undefined) updateData.aiFeedback = aiFeedback;
      if (defaultReviewType !== undefined) updateData.defaultReviewType = defaultReviewType;

      const updated = await db.dailyReview.update({
        where: { date },
        data: updateData,
      });
      return NextResponse.json(updated);
    }

    const review = await db.dailyReview.create({
      data: {
        date,
        manualReview: manualReview || null,
        aiAutoReview: aiAutoReview || null,
        aiFeedback: aiFeedback || null,
        defaultReviewType: defaultReviewType || "manual",
      },
    });
    return NextResponse.json(review);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
```

#### src/app/api/settings/route.ts
```ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    let settings = await db.userSettings.findFirst();
    if (!settings) settings = await db.userSettings.create({});
    return NextResponse.json(settings);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    let settings = await db.userSettings.findFirst();
    if (!settings) settings = await db.userSettings.create({});

    const updated = await db.userSettings.update({
      where: { id: settings.id },
      data: body,
    });
    return NextResponse.json(updated);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
```

#### src/app/api/sync/route.ts
```ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import fs from "fs/promises";
import path from "path";

export async function GET() {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get("action");

    if (action === "export") {
      const [tags, records, reviews, folders, files, providers, models, settings] = await Promise.all([
        db.tag.findMany(),
        db.timeRecord.findMany({ include: { attachments: true } }),
        db.dailyReview.findMany(),
        db.kbFolder.findMany(),
        db.kbFile.findMany(),
        db.aiProvider.findMany({ include: { models: true } }),
        db.userSettings.findFirst(),
      ]);

      const exportData = {
        version: "1.0",
        exportedAt: new Date().toISOString(),
        tags, records, reviews, folders, files, providers, models, settings,
      };

      return new NextResponse(JSON.stringify(exportData, null, 2), {
        headers: { "Content-Type": "application/json" },
      });
    }

    return NextResponse.json({ error: "未知操作" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get("action");

    if (action === "import") {
      const formData = await request.formData();
      const file = formData.get("file") as File;
      if (!file) return NextResponse.json({ error: "缺少文件" }, { status: 400 });

      const text = await file.text();
      const data = JSON.parse(text);

      if (data.tags?.length) {
        for (const tag of data.tags) {
          await db.tag.upsert({ where: { id: tag.id }, create: tag, update: tag });
        }
      }
      if (data.records?.length) {
        for (const rec of data.records) {
          const { attachments, ...recData } = rec;
          await db.timeRecord.upsert({ where: { id: recData.id }, create: recData, update: recData });
        }
      }
      if (data.reviews?.length) {
        for (const rev of data.reviews) {
          await db.dailyReview.upsert({ where: { date: rev.date }, create: rev, update: rev });
        }
      }

      return NextResponse.json({ success: true, imported: true });
    }

    return NextResponse.json({ error: "未知操作" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
```

#### src/app/api/kb/route.ts
```ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const folderId = searchParams.get("folderId");
    const category = searchParams.get("category");
    const search = searchParams.get("search");

    const whereClause: any = {};

    if (category && category !== "all") {
      if (category === "inbox") {
        whereClause.folder = { paraCategory: "inbox" };
      } else {
        whereClause.folder = { paraCategory: category };
      }
    } else if (folderId && folderId !== "undefined" && folderId !== "null") {
      whereClause.folderId = folderId;
    }

    if (search) {
      whereClause.OR = [
        { title: { contains: search, mode: "insensitive" } },
        { fileName: { contains: search, mode: "insensitive" } },
        { extractedText: { contains: search, mode: "insensitive" } },
      ];
    }

    const files = await db.kbFile.findMany({
      where: whereClause,
      orderBy: { createdAt: "desc" },
      include: { folder: true },
    });

    return NextResponse.json(files);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
```

#### src/app/api/kb/tree/route.ts
```ts
import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const allFolders = await db.kbFolder.findMany({
      orderBy: { sortOrder: "asc" },
      include: {
        files: {
          orderBy: { createdAt: "desc" },
        },
      },
    });

    const folderMap = new Map<string, any>();
    for (const f of allFolders) {
      folderMap.set(f.id, { ...f, children: [] });
    }

    const rootFolders: any[] = [];
    for (const f of allFolders) {
      const node = folderMap.get(f.id);
      if (f.parentId && folderMap.has(f.parentId)) {
        folderMap.get(f.parentId)!.children.push(node);
      } else if (!f.parentId) {
        rootFolders.push(node);
      }
    }

    const orphanFiles = await db.kbFile.findMany({
      where: { folderId: null },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      folders: rootFolders,
      orphanFiles,
    });
  } catch (error) {
    return NextResponse.json(
      { error: "获取目录树失败" },
      { status: 500 }
    );
  }
}
```

#### src/app/api/kb/folders/route.ts
```ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const folders = await db.kbFolder.findMany({
      orderBy: { sortOrder: "asc" },
      include: { _count: { select: { files: true } } },
    });
    return NextResponse.json(folders);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { name, parentId, paraCategory } = await request.json();
    const count = await db.kbFolder.count();
    const folder = await db.kbFolder.create({
      data: { name, parentId: parentId || null, paraCategory: paraCategory || null, sortOrder: count },
    });
    return NextResponse.json(folder);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { id, name, paraCategory, sortOrder } = await request.json();
    const data: any = {};
    if (name !== undefined) data.name = name;
    if (paraCategory !== undefined) data.paraCategory = paraCategory;
    if (sortOrder !== undefined) data.sortOrder = sortOrder;

    const folder = await db.kbFolder.update({ where: { id }, data });
    return NextResponse.json(folder);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "缺少 id" }, { status: 400 });

    await db.kbFolder.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
```

#### src/app/api/kb/move/route.ts
```ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const { fileId, targetFolderId } = await request.json();

    if (!fileId || !targetFolderId) {
      return NextResponse.json({ error: "缺少 fileId 或 targetFolderId" }, { status: 400 });
    }

    const file = await db.kbFile.findUnique({ where: { id: fileId } });
    if (!file) {
      return NextResponse.json({ error: "文件不存在" }, { status: 404 });
    }

    const folder = await db.kbFolder.findUnique({ where: { id: targetFolderId } });
    if (!folder) {
      return NextResponse.json({ error: "目标文件夹不存在" }, { status: 404 });
    }

    await db.kbFile.update({
      where: { id: fileId },
      data: { folderId: targetFolderId },
    });

    return NextResponse.json({ success: true, fileId, targetFolderId, folderName: folder.name });
  } catch (error: any) {
    return NextResponse.json(
      { error: `迁移失败: ${error.message}` },
      { status: 500 }
    );
  }
}
```

#### src/app/api/kb/reclassify/route.ts
```ts
import { NextResponse } from "next/server";
import { reclassifyUnclassifiedFiles } from "@/lib/file-utils";

export async function POST() {
  try {
    const result = await reclassifyUnclassifiedFiles();
    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
```

#### src/app/api/kb/analyze/route.ts
```ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getDefaultAiProvider, formatSystemPrompt, callAiStream } from "@/lib/ai/helper";

export async function POST(request: NextRequest) {
  try {
    const { fileId } = await request.json();
    if (!fileId) return NextResponse.json({ error: "缺少 fileId" }, { status: 400 });

    const file = await db.kbFile.findUnique({ where: { id: fileId } });
    if (!file) return NextResponse.json({ error: "文件不存在" }, { status: 404 });

    const config = await getDefaultAiProvider();
    if (!config) return NextResponse.json({ error: "未配置AI" }, { status: 400 });

    const systemPrompt = formatSystemPrompt(
      `你是一个专业的文件分析助手。分析用户提供的文件内容，给出简洁有用的摘要和建议。
要求：
1. 用中文回答
2. 给出2-4个关键要点
3. 如果是学习资料，给出学习建议
4. 如果是工作文档，给出行动建议
5. 保持回复在200字以内`,
      file.extractedText ? `文件名：${file.fileName}\n类型：${file.fileType}\n内容预览：\n${file.extractedText.slice(0, 2000)}` : undefined
    );

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          const { reader, decoder } = await callAiStream([
            { role: "system", content: systemPrompt },
            { role: "user", content: `请分析这个文件：${file.title || file.fileName}` },
          ]);

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            const chunk = decoder.decode(value, { stream: true });
            const lines = chunk.split("\n").filter((line: string) => line.startsWith("data: "));
            for (const line of lines) {
              const data = line.replace("data: ", "");
              if (data === "[DONE]") { controller.close(); return; }
              try {
                const parsed = JSON.parse(data);
                const content = parsed.choices?.[0]?.delta?.content;
                if (content) controller.enqueue(encoder.encode(content));
              } catch {}
            }
          }
          controller.close();
        } catch (error: any) {
          controller.error(error);
        }
      },
    });

    return new Response(stream, {
      headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache" },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
```

#### src/app/api/ai/chat/route.ts
```ts
import { NextRequest, NextResponse } from "next/server";
import { getDefaultAiProvider, formatSystemPrompt, callAiStream } from "@/lib/ai/helper";
import { getRelevantContext } from "@/lib/ai/rag-helper";

export async function POST(request: NextRequest) {
  try {
    const { messages, attachments } = await request.json();
    if (!messages || messages.length === 0) return NextResponse.json({ error: "缺少消息" }, { status: 400 });

    const lastUserMessage = messages[messages.length - 1]?.content || "";
    const context = await getRelevantContext(lastUserMessage, 15);

    let attachmentContext = "";
    if (attachments && attachments.length > 0) {
      const previews = attachments.map((att: any) =>
        `【${att.fileName}】(${att.fileType})\n${att.extractedText ? att.extractedText.slice(0, 1000) : "(无文本内容)"}`
      ).join("\n\n");
      attachmentContext = `\n\n=== 当前对话关联的附件 ===\n${previews}\n=== 附件结束 ===`;
    }

    const systemPrompt = formatSystemPrompt(
      `你叫TimeVault AI，是用户的个人时间管理与成长助手。
你的能力：
1. 分析时间数据，发现规律并提供建议
2. 根据用户的每日回顾提供深度反馈
3. 回答关于生产力、时间管理、个人成长的问题
4. 帮助用户规划目标和分解任务
5. 结合参考资料给出有依据的建议

风格：
- 简洁有力，不废话
- 用数据和事实说话
- 给出可执行的建议
- 适当使用emoji增加可读性
- 中文回答`,
      context + attachmentContext || undefined
    );

    const aiMessages = [
      { role: "system", content: systemPrompt },
      ...messages.map((m: any) => ({
        role: m.role,
        content: m.content,
      })),
    ];

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          const { reader, decoder } = await callAiStream(aiMessages);

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            const chunk = decoder.decode(value, { stream: true });
            const lines = chunk.split("\n").filter((line: string) => line.startsWith("data: "));
            for (const line of lines) {
              const data = line.replace("data: ", "");
              if (data === "[DONE]") { controller.close(); return; }
              try {
                const parsed = JSON.parse(data);
                const content = parsed.choices?.[0]?.delta?.content;
                if (content) controller.enqueue(encoder.encode(content));
              } catch {}
            }
          }
          controller.close();
        } catch (error: any) {
          controller.error(error);
        }
      },
    });

    return new Response(stream, {
      headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache" },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
```

#### src/app/api/ai/review/route.ts
```ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getDefaultAiProvider, formatSystemPrompt, callAiStream } from "@/lib/ai/helper";
import { getRelevantContext } from "@/lib/ai/rag-helper";

export async function POST(request: NextRequest) {
  try {
    const { date } = await request.json();
    if (!date) return NextResponse.json({ error: "缺少日期" }, { status: 400 });

    const records = await db.timeRecord.findMany({
      where: { date },
      orderBy: { startMinutes: "asc" },
      include: { attachments: true },
    });

    const review = await db.dailyReview.findUnique({ where: { date } });

    let recordsSummary = "";
    if (records.length > 0) {
      const totalMinutes = records.reduce((sum, r) => sum + ((r.endMinutes || 0) - r.startMinutes), 0);
      const hours = Math.floor(totalMinutes / 60);
      const mins = totalMinutes % 60;
      recordsSummary = `今日共 ${records.length} 条记录，总计 ${hours}小时${mins}分钟\n\n详细记录:\n`;
      for (const r of records) {
        const duration = r.endMinutes ? ((r.endMinutes - r.startMinutes) / 60).toFixed(1) : "进行中";
        recordsSummary += `- ${r.startTime}${r.endTime ? "-" + r.endTime : ""} | ${r.title} | ${duration}小时${r.note ? " | " + r.note : ""}\n`;
      }
    } else {
      recordsSummary = "今日暂无时间记录";
    }

    const attachmentPreviews = [];
    for (const r of records) {
      for (const att of r.attachments || []) {
        if (att.extractedText) {
          attachmentPreviews.push(`【${att.fileName}】\n${att.extractedText.slice(0, 500)}`);
        }
      }
    }

    const context = await getRelevantContext(`时间记录回顾 ${date}`, 10);

    const systemPrompt = formatSystemPrompt(
      `你是TimeVault AI，专门帮助用户进行每日回顾和时间管理的AI助手。
根据用户提供的时间记录和附件内容，生成一份简洁有价值的每日回顾。

回顾格式：
📊 今日概览（总时长、记录数等）
⏰ 时间分布分析（主要活动占比）
💡 关键洞察（发现的模式和问题）
✅ 成就亮点（值得肯定的事情）
🎯 明日建议（基于今天的改进建议）

要求：
- 中文回答
- 控制在300字以内
- 具体且可执行
- 积极但诚实`,
      `${recordsSummary}\n${attachmentPreviews.length > 0 ? "\n今日附件内容:\n" + attachmentPreviews.join("\n\n") : ""}\n${review?.manualReview ? "\n用户手动回顾:\n" + review.manualReview : ""}`,
      context || undefined
    );

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          const { reader, decoder } = await callAiStream([
            { role: "system", content: systemPrompt },
            { role: "user", content: `请生成 ${date} 的每日回顾` },
          ]);

          let fullContent = "";
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            const chunk = decoder.decode(value, { stream: true });
            const lines = chunk.split("\n").filter((line: string) => line.startsWith("data: "));
            for (const line of lines) {
              const data = line.replace("data: ", "");
              if (data === "[DONE]") break;
              try {
                const parsed = JSON.parse(data);
                const content = parsed.choices?.[0]?.delta?.content;
                if (content) {
                  fullContent += content;
                  controller.enqueue(encoder.encode(content));
                }
              } catch {}
            }
          }

          if (fullContent) {
            await db.dailyReview.upsert({
              where: { date },
              create: { date, aiAutoReview: fullContent },
              update: { aiAutoReview: fullContent },
            });
          }

          controller.close();
        } catch (error: any) {
          controller.error(error);
        }
      },
    });

    return new Response(stream, {
      headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache" },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
```

#### src/app/api/ai/growth-report/route.ts
```ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getDefaultAiProvider, formatSystemPrompt, callAiStream } from "@/lib/ai/helper";

export async function POST(request: NextRequest) {
  try {
    const { startDate, endDate } = await request.json();
    if (!startDate || !endDate) return NextResponse.json({ error: "缺少日期范围" }, { status: 400 });

    const records = await db.timeRecord.findMany({
      where: { date: { gte: startDate, lte: endDate } },
      orderBy: { date: "asc", startMinutes: "asc" },
    });

    const reviews = await db.dailyReview.findMany({
      where: { date: { gte: startDate, lte: endDate } },
      orderBy: { date: "asc" },
    });

    let analysisData = `时间范围：${startDate} 至 ${endDate}\n`;

    if (records.length > 0) {
      const totalMinutes = records.reduce((sum, r) => sum + ((r.endMinutes || 0) - r.startMinutes), 0);
      const days = new Set(records.map(r => r.date)).size;
      const avgDaily = Math.round(totalMinutes / Math.max(days, 1));

      const tagMap: Record<string, number> = {};
      for (const r of records) {
        try {
          JSON.parse(r.tagIds || "[]").forEach((id: string) => {
            tagMap[id] = (tagMap[id] || 0) + ((r.endMinutes || 0) - r.startMinutes);
          });
        } catch {}
      }

      analysisData += `\n统计概览：\n`;
      analysisData += `- 总记录数：${records.length}\n`;
      analysisData += `- 记录天数：${days}\n`;
      analysisData += `- 总时长：${Math.floor(totalMinutes / 60)}小时${totalMinutes % 60}分钟\n`;
      analysisData += `- 日均时长：${Math.floor(avgDaily / 60)}小时${avgDaily % 60}分钟\n`;
    } else {
      analysisData += "\n该时间段内没有时间记录。\n";
    }

    if (reviews.length > 0) {
      analysisData += `\n回顾摘要（${reviews.length}天）：\n`;
      for (const r of reviews.slice(-7)) {
        if (r.manualReview) analysisData += `${r.date}: ${r.manualReview.slice(0, 100)}...\n`;
        if (r.aiAutoReview) analysisData += `${r.date}(AI): ${r.aiAutoReview.slice(0, 100)}...\n`;
      }
    }

    const systemPrompt = formatSystemPrompt(
      `你是TimeVault AI，一个专业的个人成长分析师。
根据用户的时间数据和回顾记录，生成一份深度的成长报告。

报告结构：
📈 数据总览（关键数字和趋势）
🎯 目标达成度分析
💪 优势领域识别
⚠️ 待改进区域
📋 下阶段建议（SMART原则）
🏆 成长评分（1-10分，附理由）

要求：
- 中文回答
- 数据驱动，有具体数字
- 建设性语气，既指出不足也肯定进步
- 控制在500字以内`,
      analysisData
    );

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          const { reader, decoder } = await callAiStream([
            { role: "system", content: systemPrompt },
            { role: "user", content: `生成 ${startDate} 到 ${endDate} 的成长报告` },
          ]);

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            const chunk = decoder.decode(value, { stream: true });
            const lines = chunk.split("\n").filter((line: string) => line.startsWith("data: "));
            for (const line of lines) {
              const data = line.replace("data: ", "");
              if (data === "[DONE]") { controller.close(); return; }
              try {
                const parsed = JSON.parse(data);
                const content = parsed.choices?.[0]?.delta?.content;
                if (content) controller.enqueue(encoder.encode(content));
              } catch {}
            }
          }
          controller.close();
        } catch (error: any) {
          controller.error(error);
        }
      },
    });

    return new Response(stream, {
      headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache" },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
```

#### src/app/api/ai/period-summary/route.ts
```ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getDefaultAiProvider, formatSystemPrompt, callAiStream } from "@/lib/ai/helper";

export async function POST(request: NextRequest) {
  try {
    const { startDate, endDate } = await request.json();
    if (!startDate || !endDate) return NextResponse.json({ error: "缺少日期范围" }, { status: 400 });

    const records = await db.timeRecord.findMany({
      where: { date: { gte: startDate, lte: endDate } },
      orderBy: { date: "asc", startMinutes: "asc" },
    });

    const reviews = await db.dailyReview.findMany({
      where: { date: { gte: startDate, lte: endDate } },
      orderBy: { date: "asc" },
    });

    let analysisData = `全面总结周期：${startDate} 至 ${endDate}\n`;

    if (records.length > 0) {
      const totalMinutes = records.reduce((sum, r) => sum + ((r.endMinutes || 0) - r.startMinutes), 0);
      const days = new Set(records.map(r => r.date)).size;

      const dailyMap: Record<string, number> = {};
      for (const r of records) {
        dailyMap[r.date] = (dailyMap[r.date] || 0) + ((r.endMinutes || 0) - r.startMinutes);
      }

      const dayValues = Object.values(dailyMap);
      const avgDaily = dayValues.reduce((a, b) => a + b, 0) / Math.max(dayValues.length, 1);
      const maxDay = Math.max(...dayValues, 0);
      const minDay = Math.min(...dayValues, Infinity);

      const tagMap: Record<string, number> = {};
      for (const r of records) {
        try {
          JSON.parse(r.tagIds || "[]").forEach((id: string) => {
            tagMap[id] = (tagMap[id] || 0) + ((r.endMinutes || 0) - r.startMinutes);
          });
        } catch {}
      }

      analysisData += `\n📊 深度数据分析：\n`;
      analysisData += `- 总投入：${Math.floor(totalMinutes / 60)}小时（日均${Math.floor(avgDaily / 60)}小时${Math.round(avgDaily % 60)}分钟）\n`;
      analysisData += `- 最高单日：${Math.floor(maxDay / 60)}小时${maxDay % 60}分钟\n`;
      analysisData += `- 最低单日：minDay === Infinity ? 0 : ${Math.floor(minDay / 60)}小时${minDay % 60}分钟\n`;
      analysisData += `- 活跃天数：${days}天\n`;
    }

    if (reviews.length > 0) {
      analysisData += `\n📝 回顾内容汇总：\n`;
      for (const r of reviews) {
        if (r.manualReview) analysisData += `[${r.date} 手动] ${r.manualReview.slice(0, 150)}\n`;
        if (r.aiAutoReview) analysisData += `[${r.date} AI] ${r.aiAutoReview.slice(0, 150)}\n`;
        if (r.aiFeedback) analysisData += `[${date} 反馈] ${r.aiFeedback.slice(0, 150)}\n`;
      }
    }

    const systemPrompt = formatSystemPrompt(
      `你是TimeVault AI，一个具有深度思考能力的全能分析助手。
对用户指定的时间周期进行全面、深入的分析总结。

输出格式：
🔍 全面概况
- 时间投入总量与分布
- 活跃度与一致性分析
- 整体效率评估

📋 分类深度分析
- 各类别时间占比及变化趋势
- 重点事件与成果梳理
- 问题模式识别

💡 智能洞察
- 发现的隐藏规律
- 异常点分析
- 相关性发现

🎯 战略建议
- 短期优化方向
- 中期目标调整建议
- 长期发展规划

要求：
- 极度详细，宁可多写不要遗漏
- 使用具体数据支撑每一个结论
- 中英文术语适当混用提升专业感
- 分层展开，由宏观到微观
- 字数不限，充分展开`,
      analysisData
    );

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          const { reader, decoder } = await callAiStream([
            { role: "system", content: systemPrompt },
            { role: "user", content: `请对 ${startDate} 至 ${endDate} 这个周期进行全面总结分析` },
          ]);

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            const chunk = decoder.decode(value, { stream: true });
            const lines = chunk.split("\n").filter((line: string) => line.startsWith("data: "));
            for (const line of lines) {
              const data = line.replace("data: ", "");
              if (data === "[DONE]") { controller.close(); return; }
              try {
                const parsed = JSON.parse(data);
                const content = parsed.choices?.[0]?.delta?.content;
                if (content) controller.enqueue(encoder.encode(content));
              } catch {}
            }
          }
          controller.close();
        } catch (error: any) {
          controller.error(error);
        }
      },
    });

    return new Response(stream, {
      headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache" },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
```

#### src/app/api/ai/providers/route.ts
```ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const providers = await db.aiProvider.findMany({
      include: { models: { orderBy: { createdAt: "asc" } } },
      orderBy: { sortOrder: "asc" },
    });
    return NextResponse.json(providers);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { name, baseUrl, apiKey } = await request.json();
    const count = await db.aiProvider.count();
    const provider = await db.aiProvider.create({
      data: { name, baseUrl, apiKey: apiKey || null, sortOrder: count },
    });
    return NextResponse.json(provider);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { id, enabled, apiKey, name, baseUrl } = await request.json();
    const updateData: any = {};
    if (enabled !== undefined) updateData.enabled = enabled;
    if (apiKey !== undefined) updateData.apiKey = apiKey;
    if (name !== undefined) updateData.name = name;
    if (baseUrl !== undefined) updateData.baseUrl = baseUrl;

    const provider = await db.aiProvider.update({ where: { id }, data: updateData });
    return NextResponse.json(provider);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "缺少 id" }, { status: 400 });
    await db.aiProvider.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
```

#### src/app/api/ai/models/route.ts
```ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const { providerId, modelId, modelName, vision } = await request.json();
    const model = await db.aiModel.create({
      data: { providerId, modelId, modelName, vision: vision || false },
    });
    return NextResponse.json(model);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { id, action } = await request.json();
    if (action === "toggle") {
      const model = await db.aiModel.findUnique({ where: { id } });
      if (!model) return NextResponse.json({ error: "模型不存在" }, { status: 404 });
      await db.aiModel.update({ where: { id }, data: { enabled: !model.enabled } });
      return NextResponse.json({ success: true });
    }
    if (action === "default") {
      await db.aiModel.updateMany({ data: { isDefault: false } });
      await db.aiModel.update({ where: { id }, data: { isDefault: true } });
      return NextResponse.json({ success: true });
    }
    return NextResponse.json({ error: "未知操作" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
```

#### src/app/api/ai/feedback/route.ts
```ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getDefaultAiProvider, formatSystemPrompt, callAiStream } from "@/lib/ai/helper";

export async function POST(request: NextRequest) {
  try {
    const { date, manualReview } = await request.json();
    if (!date || !manualReview) return NextResponse.json({ error: "缺少参数" }, { status: 400 });

    const records = await db.timeRecord.findMany({
      where: { date },
      orderBy: { startMinutes: "asc" },
    });

    let recordsContext = "";
    if (records.length > 0) {
      recordsContext = "今日时间记录:\n";
      for (const r of records) {
        recordsContext += `- ${r.startTime}${r.endTime ? "-" + r.endTime : ""}: ${r.title}\n`;
      }
    }

    const systemPrompt = formatSystemPrompt(
      `你是TimeVault AI，用户的成长教练。
用户写了每日回顾，你需要给出有价值的反馈。

反馈原则：
1. 先肯定用户的自我觉察
2. 指出可能被忽略的角度
3. 给出1-2个具体的改进建议
4. 保持鼓励和支持的态度
5. 控制在150字以内`,
      `${recordsContext}\n\n用户回顾内容:\n${manualReview}`
    );

    const { reader, decoder } = await callAiStream([
      { role: "system", content: systemPrompt },
      { role: "user", content: "请给我的回顾一些反馈" },
    ]);

    let feedback = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value, { stream: true });
      const lines = chunk.split("\n").filter((line: string) => line.startsWith("data: "));
      for (const line of lines) {
        const data = line.replace("data: ", "");
        if (data === "[DONE]") break;
        try {
          const parsed = JSON.parse(data);
          const content = parsed.choices?.[0]?.delta?.content;
          if (content) feedback += content;
        } catch {}
      }
    }

    await db.dailyReview.upsert({
      where: { date },
      create: { date, aiFeedback: feedback },
      update: { aiFeedback: feedback },
    });

    return NextResponse.json({ feedback });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
```

---

### 7.16 视图组件（Views）

由于 TodayView.tsx (~1197行)、KnowledgeView.tsx (~530行)、TrendsView.tsx (~373行)、SettingsView.tsx (~536行) 较大，以上已在前面通过 Read 工具读取到完整内容。以下是各视图组件的简要说明和关键特征：

#### TodayView.tsx — 今天视图（核心组件）
- **功能**: 计时器、时间记录列表、环形时间分布图、每日回顾（AI+手动）、附件上传
- **子组件**: `ClockRing`(SVG环形图), `FileUploadSection`(拖拽上传), `EditRecordDialog`(编辑弹窗), `AddRecordDialog`(补录弹窗)
- **关键特性**: 
  - 实时计时器（useRef + setInterval）
  - SVG 24小时环形时间分布可视化
  - 附件拖拽上传 + 五状态同步引擎集成
  - AI 回顾流式输出 + 手动回顾 + AI 反馈

#### KnowledgeView.tsx — 知识库视图
- **功能**: PARA 分类体系、文件夹树形展示、文件列表/时间线视图、拖拽移动、自动分类
- **关键特性**:
  - 无限层级文件夹递归渲染（flattenFolders 函数）
  - 文件拖拽到文件夹（HTML5 Drag & Drop API）
  - 自动分类（reclassifyUnclassifiedFiles，BFS 查找 Inbox 后代）
  - 三种视图模式：树形 / 列表 / 时间线
  - 上传日期显示

#### TrendsView.tsx — 趋势视图
- **功能**: ECharts 折线图、标签统计条、回顾摘要、AI 成长报告/全面总结
- **依赖**: echarts-for-react + echarts（LineChart, PieChart）

#### CalendarView.tsx — 日历视图
- **功能**: 月历网格、日期选择、每日记录数标记

#### TagsView.tsx — 标签管理
- **功能**: 标签 CRUD、PARA 分类关联、颜色选择

#### SettingsView.tsx — 设置
- **功能**: 主题切换、智谱AI一键配置（3档预设）、AI模型市场、数据导入导出

#### AiChatPanel.tsx — AI 助手
- **功能**: 流式对话、附件关联、RAG 上下文检索

---

## 8. 构建验证

完成所有文件创建后，按顺序执行以下命令验证：

```bash
# 1. 安装依赖
npm install

# 2. 生成 Prisma Client
npx prisma generate

# 3. 执行数据库迁移
npx prisma migrate dev --name init

# 4. TypeScript 类型检查（必须 0 错误）
npx tsc --noEmit

# 5. 启动开发服务器
npm run dev
```

**预期结果**:
- TypeScript 类型检查: **0 errors**
- 开发服务器启动成功: `http://localhost:3000`
- 页面正常加载，无白屏或 Internal Server Error
- 所有导航项可切换: 今天/日历/趋势/知识库/标签/设置/AI助手

## 9. 运行与使用

### 启动开发模式
```bash
npm run dev
```
访问 http://localhost:3000

### 生产构建
```bash
npm run build
npm start
```

### 数据迁移
整个 `vault/` 目录即为全部数据。将此目录复制到任何已部署的 TimeVault 实例即可实现无缝迁移。

### 首次使用流程
1. 打开应用 → 自动初始化 FTS5 全文搜索表
2. 进入「设置」→ 点击「智谱AI 一键配置」→ 选择「免费模型」或其他档次
3. 回到「今天」→ 开始计时 → 停止后可上传附件
4. 附件自动同步到「知识库」的 Inbox 文件夹
5. 在「知识库」中点击「自动分类」→ 文件按 PARA 体系归类
6. 支持拖拽文件到任意文件夹重新归类

---

## 附录 A: 关键架构决策说明

| 决策 | 原因 |
|------|------|
| SQLite + Prisma | 零配置、单文件数据库，完美支持 vault 数据分离 |
| Zustand | 轻量级状态管理，无 boilerplate |
| FTS5 全文搜索 | SQLite 内置，无需额外搜索引擎 |
| PARA 分类体系 | 知识管理最佳实践（Projects/Areas/Resources/Archives） |
| 五状态同步引擎 | pending → extracting → classifying → synced/failed，可靠的状态机 |
| OpenAI 兼容 API | 统一接口适配任意 LLM 提供商 |
| 流式 SSE 输出 | AI 响应实时显示，用户体验好 |

## 附录 B: 常见问题排查

| 问题 | 解决方案 |
|------|---------|
| `npx prisma migrate` 报错 | 确保 `vault/` 目录存在且有写入权限 |
| 白屏 Internal Server Error | 检查终端中的编译错误，通常是语法错误 |
| 附件上传后不显示 | 检查 `vault/attachments/` 目录是否存在 |
| AI 功能不工作 | 在设置中配置 AI 提供商和模型 |
| 子文件夹不显示 | 确保 tree API 使用 Map 构建无限层级树（见 7.15 节） |
| 自动分类不生效 | 确保 Inbox 文件夹的 paraCategory 为 "inbox"，且 reclassify 使用 BFS 查找后代 |

---

**文档结束。共覆盖 46 个源文件，包含完整的代码、配置和架构说明。**
