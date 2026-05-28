"use client";

import { useEffect } from "react";
import { useStore } from "@/lib/store";
import AppLayout from "@/components/layout/AppLayout";
import { TodayView } from "@/components/views/TodayView";
import { CalendarView } from "@/components/views/CalendarView";
import { TrendsView } from "@/components/views/TrendsView";
import { KnowledgeView } from "@/components/views/KnowledgeView";
import { TagsView } from "@/components/views/TagsView";
import { SettingsView } from "@/components/views/SettingsView";

export default function HomePage() {
  const { currentView, theme } = useStore();

  useEffect(() => {
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else if (theme === "light") {
      document.documentElement.classList.remove("dark");
    } else {
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      document.documentElement.classList.toggle("dark", mq.matches);
      const handler = (e: MediaQueryListEvent) => {
        document.documentElement.classList.toggle("dark", e.matches);
      };
      mq.addEventListener("change", handler);
      return () => mq.removeEventListener("change", handler);
    }
  }, [theme]);

  function renderView() {
    switch (currentView) {
      case "today":
        return <TodayView />;
      case "calendar":
        return <CalendarView />;
      case "trends":
        return <TrendsView />;
      case "knowledge":
        return <KnowledgeView />;
      case "tags":
        return <TagsView />;
      case "settings":
        return <SettingsView />;
      default:
        return <TodayView />;
    }
  }

  return <AppLayout>{renderView()}</AppLayout>;
}
