"use client";

import React, { useRef, useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { X, Send, Loader2, Search, Database, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function AiChatPanel({ onClose }: { onClose: () => void }) {
  const { aiMessages, addAiMessage, clearAiMessages } = useStore();
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [toolInfo, setToolInfo] = useState<{
    name: string;
    args: any;
    result: string;
  } | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [aiMessages]);

  async function handleSend() {
    const message = inputValue.trim();
    if (!message || isLoading) return;

    setInputValue("");
    setIsLoading(true);
    setToolInfo(null);

    addAiMessage({ role: "user", content: message });

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...aiMessages, { role: "user", content: message }],
        }),
      });

      if (res.ok) {
        const data = await res.json();
        addAiMessage({ role: "assistant", content: data.content });

        if (data.toolCall) {
          setToolInfo(data.toolCall);
          setTimeout(() => setToolInfo(null), 5000);
        }
      } else {
        const errData = await res.json();
        addAiMessage({ role: "assistant", content: errData.error || "请求失败" });
      }
    } catch (e) {
      addAiMessage({ role: "assistant", content: "网络错误，请重试" });
    }

    setIsLoading(false);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  async function handleClear() {
    await fetch("/api/ai/chat", { method: "DELETE" });
    clearAiMessages();
  }

  return (
    <div className="fixed right-0 top-0 h-full w-[400px] max-w-[90vw] bg-background border-l shadow-2xl z-50 flex flex-col">
      <div className="flex items-center justify-between p-4 border-b shrink-0">
        <h2 className="font-semibold flex items-center gap-2">
          <Search size={18} className="text-violet-500" />
          AI 智能助手
        </h2>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleClear} title="清空对话">
            <Trash2 size={14} />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onClose}>
            <X size={18} />
          </Button>
        </div>
      </div>

      <div
        ref={containerRef}
        className="chat-scroll flex-1 min-h-0 overflow-y-auto px-4 py-3 space-y-4"
      >
        {aiMessages.length === 0 ? (
          <div className="text-center text-muted-foreground mt-20 space-y-3">
            <Database size={40} className="mx-auto opacity-30" />
            <p className="text-sm">我是你的 AI 成长助手</p>
            <p className="text-xs opacity-70">可以问我关于时间记录、知识库内容、成长建议等任何问题</p>
          </div>
        ) : (
          aiMessages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] rounded-xl px-4 py-2.5 text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted"
                }`}
              >
                {msg.content.split("\n").map((line, i) => (
                  <React.Fragment key={i}>
                    {line}
                    {i < msg.content.split("\n").length - 1 && <br />}
                  </React.Fragment>
                ))}
              </div>
            </div>
          ))
        )}

        {isLoading && !aiMessages[aiMessages.length - 1]?.content?.includes("网络") && (
          <div className="flex justify-start">
            <div className="bg-muted rounded-xl px-4 py-2.5">
              <Loader2 size={16} className="animate-spin text-muted-foreground" />
            </div>
          </div>
        )}

        {toolInfo && (
          <div className="flex justify-start">
            <div className="bg-violet-500/10 border border-violet-200 dark:border-violet-800 rounded-lg px-3 py-2 text-xs max-w-[85%]">
              <div className="flex items-center gap-1.5 text-violet-600 dark:text-violet-400 font-medium mb-1">
                <Search size={12} />
                正在检索知识库...
              </div>
              <div className="text-muted-foreground">
                调用: {toolInfo.name}({JSON.stringify(toolInfo.args)})
              </div>
            </div>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      <div className="p-4 border-t shrink-0">
        <div className="flex gap-2">
          <Input
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="输入消息... (Enter 发送)"
            disabled={isLoading}
            className="flex-1"
          />
          <Button onClick={handleSend} disabled={isLoading || !inputValue.trim()}>
            {isLoading ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
          </Button>
        </div>
      </div>
    </div>
  );
}
