import fs from "fs";
import path from "path";
import pdfParse from "pdf-parse";
import mammoth from "mammoth";
import { db } from "./db";

const MAX_TEXT_LENGTH = 50000;

export async function extractTextFromFile(
  filePath: string,
  fileType: string
): Promise<string> {
  if (!fs.existsSync(filePath)) return "";

  switch (fileType) {
    case "document": {
      const ext = path.extname(filePath).toLowerCase();
      if (ext === ".pdf") {
        try {
          const buffer = fs.readFileSync(filePath);
          const data = await pdfParse(buffer);
          return data.text.slice(0, MAX_TEXT_LENGTH);
        } catch (e) {
          return `[PDF 解析失败] ${(e as Error).message}`;
        }
      }
      if (ext === ".docx") {
        try {
          const result = await mammoth.extractRawText({ path: filePath });
          return result.value.slice(0, MAX_TEXT_LENGTH);
        } catch (e) {
          return `[DOCX 解析失败] ${(e as Error).message}`;
        }
      }
      if ([".txt", ".md"].includes(ext)) {
        return fs.readFileSync(filePath, "utf-8").slice(0, MAX_TEXT_LENGTH);
      }
      return "";
    }
    case "code":
      return fs.readFileSync(filePath, "utf-8").slice(0, MAX_TEXT_LENGTH);
    case "image":
    case "video":
    case "audio":
      return "";
    default:
      try {
        const content = fs.readFileSync(filePath, "utf-8");
        if (/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(content)) return "";
        return content.slice(0, MAX_TEXT_LENGTH);
      } catch {
        return "";
      }
  }
}

interface ParaMapping {
  tagKeyword: string;
  paraCategory: "project" | "area" | "resource";
  targetFolder: string;
}

const DEFAULT_PARA_MAPPINGS: ParaMapping[] = [
  { tagKeyword: "学习", paraCategory: "area", targetFolder: "学习" },
  { tagKeyword: "工作", paraCategory: "area", targetFolder: "工作" },
  { tagKeyword: "健康", paraCategory: "area", targetFolder: "健康" },
  { tagKeyword: "运动", paraCategory: "area", targetFolder: "健康" },
  { tagKeyword: "生活", paraCategory: "area", targetFolder: "生活" },
  { tagKeyword: "财务", paraCategory: "area", targetFolder: "财务" },
  { tagKeyword: "阅读", paraCategory: "resource", targetFolder: "阅读笔记" },
  { tagKeyword: "研究", paraCategory: "resource", targetFolder: "研究资料" },
  { tagKeyword: "编程", paraCategory: "resource", targetFolder: "编程" },
  { tagKeyword: "开发", paraCategory: "resource", targetFolder: "编程" },
  { tagKeyword: "设计", paraCategory: "resource", targetFolder: "设计" },
  { tagKeyword: "写作", paraCategory: "resource", targetFolder: "写作" },
  { tagKeyword: "项目", paraCategory: "project", targetFolder: "当前项目" },
  { tagKeyword: "计划", paraCategory: "project", targetFolder: "当前项目" },
  { tagKeyword: "任务", paraCategory: "project", targetFolder: "当前项目" },
];

const CONTENT_KEYWORD_MAPPINGS: { keywords: string[]; paraCategory: "project" | "area" | "resource"; targetFolder: string }[] = [
  { keywords: ["计划", "目标", "OKR", "里程碑", "截止日期", "sprint", "deadline", "roadmap"], paraCategory: "project", targetFolder: "当前项目" },
  { keywords: ["会议纪要", "需求", "排期", "进度", "复盘"], paraCategory: "project", targetFolder: "当前项目" },
  { keywords: ["学习", "课程", "教程", "笔记", "练习", "作业", "考试"], paraCategory: "area", targetFolder: "学习" },
  { keywords: ["健康", "运动", "锻炼", "饮食", "睡眠", "体检"], paraCategory: "area", targetFolder: "健康" },
  { keywords: ["理财", "投资", "预算", "收入", "支出", "记账"], paraCategory: "area", targetFolder: "财务" },
  { keywords: ["教程", "指南", "手册", "API", "文档", "参考", "how-to", "guide", "reference"], paraCategory: "resource", targetFolder: "参考资料" },
  { keywords: ["代码", "函数", "类", "接口", "算法", "编程", "开发", "框架", "库"], paraCategory: "resource", targetFolder: "编程" },
  { keywords: ["设计", "UI", "UX", "配色", "排版", "字体", "布局"], paraCategory: "resource", targetFolder: "设计" },
  { keywords: ["论文", "研究", "实验", "数据", "分析", "报告"], paraCategory: "resource", targetFolder: "研究资料" },
  { keywords: ["读书", "书评", "摘要", "读后感", "章节"], paraCategory: "resource", targetFolder: "阅读笔记" },
  { keywords: ["模板", "清单", "checklist", "template"], paraCategory: "resource", targetFolder: "模板" },
  { keywords: ["灵感", "想法", "创意", "点子", "brainstorm"], paraCategory: "resource", targetFolder: "灵感收集" },
];

async function getRecordTagNames(recordId: string): Promise<string[]> {
  try {
    const record = await db.timeRecord.findUnique({ where: { id: recordId } });
    if (!record) return [];
    const tagIds = JSON.parse(record.tagIds || "[]") as string[];
    if (tagIds.length === 0) return [];
    const tags = await db.tag.findMany({ where: { id: { in: tagIds } } });
    return tags.map((t) => t.name);
  } catch {
    return [];
  }
}

function classifyByTags(tagNames: string[]): { paraCategory: string; targetFolder: string } | null {
  for (const tagName of tagNames) {
    const mapping = DEFAULT_PARA_MAPPINGS.find((m) => tagName.includes(m.tagKeyword));
    if (mapping) {
      return { paraCategory: mapping.paraCategory, targetFolder: mapping.targetFolder };
    }
  }
  return null;
}

function classifyByContent(text: string, fileName: string): { paraCategory: string; targetFolder: string } | null {
  const combined = (text + " " + fileName).toLowerCase();

  for (const mapping of CONTENT_KEYWORD_MAPPINGS) {
    const matchCount = mapping.keywords.filter((kw) => combined.includes(kw.toLowerCase())).length;
    if (matchCount >= 1) {
      return { paraCategory: mapping.paraCategory, targetFolder: mapping.targetFolder };
    }
  }

  return null;
}

function classifyByFileType(fileType: string, fileName: string): { paraCategory: string; targetFolder: string } | null {
  const ext = path.extname(fileName).toLowerCase();
  const name = fileName.toLowerCase();

  if ([".py", ".js", ".ts", ".jsx", ".tsx", ".java", ".go", ".rs", ".cpp", ".c", ".h", ".css", ".html", ".json", ".yaml", ".yml", ".toml", ".sh", ".bat"].includes(ext)) {
    return { paraCategory: "resource", targetFolder: "编程" };
  }
  if (ext === ".pdf" || [".doc", ".docx"].includes(ext)) {
    if (name.includes("合同") || name.includes("协议") || name.includes("报告")) {
      return { paraCategory: "project", targetFolder: "当前项目" };
    }
    return { paraCategory: "resource", targetFolder: "参考资料" };
  }
  if ([".png", ".jpg", ".jpeg", ".gif", ".svg", ".webp", ".psd", ".sketch", ".fig"].includes(ext)) {
    return { paraCategory: "resource", targetFolder: "设计" };
  }
  if ([".xlsx", ".xls", ".csv"].includes(ext)) {
    return { paraCategory: "resource", targetFolder: "数据" };
  }
  if ([".md", ".txt"].includes(ext)) {
    return { paraCategory: "resource", targetFolder: "笔记" };
  }

  return null;
}

export async function classifyParaPath(
  recordId: string,
  recordTitle?: string,
  extractedText?: string,
  fileName?: string,
  fileType?: string
): Promise<string> {
  const tagNames = await getRecordTagNames(recordId);

  const tagResult = classifyByTags(tagNames);
  if (tagResult) {
    const now = new Date();
    const monthFolder = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const categoryFolder = tagResult.paraCategory.charAt(0).toUpperCase() + tagResult.paraCategory.slice(1) + "s";
    return `${categoryFolder}/${tagResult.targetFolder}/${monthFolder}`;
  }

  if (extractedText && extractedText.length > 10) {
    const contentResult = classifyByContent(extractedText, fileName || "");
    if (contentResult) {
      const now = new Date();
      const monthFolder = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
      const categoryFolder = contentResult.paraCategory.charAt(0).toUpperCase() + contentResult.paraCategory.slice(1) + "s";
      return `${categoryFolder}/${contentResult.targetFolder}/${monthFolder}`;
    }
  }

  if (fileName && fileType) {
    const fileResult = classifyByFileType(fileType, fileName);
    if (fileResult) {
      const now = new Date();
      const monthFolder = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
      const categoryFolder = fileResult.paraCategory.charAt(0).toUpperCase() + fileResult.paraCategory.slice(1) + "s";
      return `${categoryFolder}/${fileResult.targetFolder}/${monthFolder}`;
    }
  }

  if (recordTitle && (recordTitle.includes("计划") || recordTitle.includes("项目") || recordTitle.includes("任务"))) {
    return `Projects/当前项目`;
  }

  const now = new Date();
  const monthFolder = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  return `Inbox/未分类/${monthFolder}`;
}

export function ensureDirectoryExists(dirPath: string): void {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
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
