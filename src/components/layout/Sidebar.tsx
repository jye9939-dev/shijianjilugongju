"use client";

import React from "react";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import {
  Timer,
  CalendarDays,
  TrendingUp,
  BookOpen,
  Tags,
  Settings,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ViewType } from "@/lib/store";

const navItems: { view: ViewType; label: string; icon: React.ComponentType<{ size?: number; className?: string }> }[] = [
  { view: "today", label: "今天", icon: Timer },
  { view: "calendar", label: "日历", icon: CalendarDays },
  { view: "trends", label: "趋势", icon: TrendingUp },
  { view: "knowledge", label: "知识库", icon: BookOpen },
  { view: "tags", label: "标签", icon: Tags },
  { view: "settings", label: "设置", icon: Settings },
];

export function Sidebar() {
  const { currentView, setCurrentView, sidebarOpen, setSidebarOpen, setAiChatOpen } =
    useStore();

  return (
    <aside
      className={cn(
        "flex flex-col border-r bg-sidebar text-sidebar-foreground transition-all duration-300 h-screen sticky top-0 z-40",
        sidebarOpen ? "w-56" : "w-[60px]"
      )}
    >
      <div className="flex items-center justify-between p-4 h-14 border-b">
        {sidebarOpen && (
          <span className="font-bold text-lg bg-gradient-to-r from-violet-600 to-indigo-600 bg-clip-text text-transparent">
            TimeVault
          </span>
        )}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className={cn(!sidebarOpen && "mx-auto")}
        >
          {sidebarOpen ? (
            <ChevronLeft size={18} />
          ) : (
            <ChevronRight size={18} />
          )}
        </Button>
      </div>

      <nav className="flex-1 py-2 space-y-1 px-2 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.view;
          return (
            <button
              key={item.view}
              onClick={() => setCurrentView(item.view)}
              className={cn(
                "flex items-center gap-3 w-full rounded-lg px-3 py-2.5 text-sm font-medium transition-all",
                isActive
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                !sidebarOpen && "justify-center px-2"
              )}
            >
              <Icon size={20} className="shrink-0" />
              {sidebarOpen && <span>{item.label}</span>}
            </button>
          );
        })}
      </nav>

      <div className="p-2 border-t">
        <Button
          variant={sidebarOpen ? "default" : "ghost"}
          size={sidebarOpen ? "default" : "icon"}
          onClick={() => setAiChatOpen(true)}
          className={cn(
            "w-full",
            !sidebarOpen && "mx-auto"
          )}
        >
          <MessageSquare size={18} className={sidebarOpen ? "mr-2" : ""} />
          {sidebarOpen && "AI 助手"}
        </Button>
      </div>

      {sidebarOpen && (
        <div className="p-3 text-xs text-muted-foreground border-t">
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-full bg-emerald-500" />
            Vault 已连接
          </div>
        </div>
      )}
    </aside>
  );
}
