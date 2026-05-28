import { db } from "../db";
import {
  searchKnowledgeBase,
  getRecordsForDate,
  browseAttachments,
  getAttachmentContent,
} from "./rag-helper";

const BASE_ROLE_PROMPT = `你是 TimeVault 智能成长助手，一个专业的个人时间管理与知识管理 AI 助手。你的职责是帮助用户：
1. 分析时间使用模式，提供效率提升建议
2. 基于用户的记录和文档提供深度洞察
3. 帮助用户进行每日复盘和周期性总结
4. 从知识库中检索相关信息回答用户问题
5. 浏览和分析用户的附件资料（文档、笔记、PDF等），结合附件内容给出更精准的建议

请用中文回复，语气温暖、专业、有洞察力。避免空洞的鼓励，给出具体可执行的建议。`;

export async function buildSystemPrompt(): Promise<string> {
  const parts: string[] = [BASE_ROLE_PROMPT];

  try {
    const prompts = await db.systemPrompt.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    });
    for (const p of prompts) {
      parts.push(`[自定义提示词 - ${p.name}]\n${p.content}`);
    }

    const memories = await db.memory.findMany({
      orderBy: { importance: "desc" },
      take: 30,
    });
    if (memories.length > 0) {
      parts.push(
        "[用户记忆与偏好]\n" +
          memories.map((m) => `- ${m.content}`).join("\n")
      );
    }
  } catch (e) {
    console.error("构建系统提示词出错:", e);
  }

  return parts.join("\n\n");
}

export async function getDefaultModel(): Promise<{
  modelId: string;
  baseUrl: string;
  apiKey?: string;
}> {
  try {
    const defaultModel = await db.aiModel.findFirst({
      where: { isDefault: true, enabled: true },
      include: { provider: true },
    });

    if (defaultModel) {
      return {
        modelId: defaultModel.modelId,
        baseUrl: defaultModel.provider.baseUrl,
        apiKey: defaultModel.provider.apiKey || undefined,
      };
    }

    const anyModel = await db.aiModel.findFirst({
      where: { enabled: true },
      include: { provider: true },
    });

    if (anyModel) {
      return {
        modelId: anyModel.modelId,
        baseUrl: anyModel.provider.baseUrl,
        apiKey: anyModel.provider.apiKey || undefined,
      };
    }

    throw new Error("没有可用的 AI 模型，请在设置中配置");
  } catch (e) {
    throw new Error("获取默认模型失败: " + (e as Error).message);
  }
}

export interface ChatCompletionMessage {
  role: "system" | "user" | "assistant" | "tool";
  content?: string;
  tool_calls?: Array<{
    id: string;
    type: "function";
    function: { name: string; arguments: string };
  }>;
  tool_call_id?: string;
}

export interface ChatCompletionResult {
  choices?: Array<{
    message?: {
      content?: string;
      tool_calls?: Array<{
        id: string;
        type: "function";
        function: { name: string; arguments: string };
      }>;
    };
    finish_reason?: string;
  }>;
}

export async function callAIChat(
  messages: ChatCompletionMessage[],
  tools?: any[],
  modelOverride?: string
): Promise<ChatCompletionResult> {
  let config;
  try {
    config = await getDefaultModel();
  } catch (e: any) {
    throw new Error(`无法获取 AI 模型配置: ${e.message}。请先在「设置」中配置 AI 提供商。`);
  }

  const model = modelOverride || config.modelId;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (config.apiKey) {
    headers["Authorization"] = `Bearer ${config.apiKey}`;
  }

  const body: any = {
    model,
    messages,
  };

  if (tools && tools.length > 0) {
    body.tools = tools;
  }

  const url = `${config.baseUrl.replace(/\/+$/, "")}/chat/completions`;

  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(120000),
    });
  } catch (e: any) {
    if (e.name === 'TimeoutError' || e.code === 'ABORT_ERR') {
      throw new Error(`AI 请求超时 (${url})，请检查网络连接或尝试其他模型`);
    }
    throw new Error(`网络错误: ${e.message || String(e)} (${url})`);
  }

  if (!res.ok) {
    const errorText = await res.text().catch(() => "");
    throw new Error(`AI API 错误 (${res.status}): ${errorText.slice(0, 300)}`);
  }

  let json;
  try {
    json = await res.json();
  } catch (e) {
    const text = await res.text().catch(() => "");
    throw new Error(`AI 返回了无效的 JSON 响应: ${text.slice(0, 200)}`);
  }

  if (!json.choices || !Array.isArray(json.choices)) {
    throw new Error(`AI 返回格式异常: ${JSON.stringify(json).slice(0, 200)}`);
  }

  return json;
}

export const TIME_VAULT_TOOLS = [
  {
    type: "function" as const,
    function: {
      name: "query_knowledge_base",
      description:
        "当用户询问以往的文档内容、学习笔记、附件资料时调用。根据关键词在知识库中检索相关段落。",
      parameters: {
        type: "object" as const,
        properties: {
          query: { type: "string", description: "搜索关键词" },
          date_filter: {
            type: "string",
            description: "可选的日期过滤，格式 YYYY-MM-DD",
          },
        },
        required: ["query"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "get_detailed_records",
      description:
        "当用户想了解某天具体的时间分配和做过的任务时调用。返回该日的详细记录及附件信息。",
      parameters: {
        type: "object" as const,
        properties: {
          date: { type: "string", description: "日期，格式 YYYY-MM-DD" },
        },
        required: ["date"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "browse_attachments",
      description:
        "当用户想查看上传的附件、文件、资料列表时调用。可以按日期或文件类型筛选。返回附件的基本信息和内容预览。",
      parameters: {
        type: "object" as const,
        properties: {
          date: {
            type: "string",
            description: "可选的日期过滤，格式 YYYY-MM-DD，只查看某天的附件",
          },
          file_type: {
            type: "string",
            description: "可选的文件类型过滤，如 'pdf', 'doc', 'txt', 'image' 等",
          },
          limit: {
            type: "number",
            description: "返回数量限制，默认10，最大50",
          },
        },
        required: [],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "get_attachment_content",
      description:
        "当用户想查看某个附件的完整内容时调用。需要提供附件ID，返回附件的完整提取文本。",
      parameters: {
        type: "object" as const,
        properties: {
          attachment_id: {
            type: "string",
            description: "附件ID（从browse_attachments获取）",
          },
        },
        required: ["attachment_id"],
      },
    },
  },
];
