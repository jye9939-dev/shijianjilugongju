"use client";

import React from "react";
import { Sidebar } from "./Sidebar";
import { useStore } from "@/lib/store";
import { AiChatPanel } from "../views/AiChatPanel";

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { aiChatOpen, setAiChatOpen } = useStore();

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      <Sidebar />

      <main className="flex-1 min-w-0 overflow-hidden">
        <div className="h-full overflow-y-auto custom-scroll">
          {children}
        </div>
      </main>

      {aiChatOpen && <AiChatPanel onClose={() => setAiChatOpen(false)} />}
    </div>
  );
}
