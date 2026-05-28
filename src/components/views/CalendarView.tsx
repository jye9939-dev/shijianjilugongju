"use client";

import React, { useState, useEffect } from "react";
import { useStore } from "@/lib/store";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, isToday, parseISO, getDay } from "date-fns";
import { zhCN } from "date-fns/locale";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function CalendarView() {
  const { selectedDate, setSelectedDate } = useStore();
  const [currentMonth, setCurrentMonth] = useState(() => parseISO(selectedDate));
  const [recordDates, setRecordDates] = useState<Set<string>>(new Set());
  const [dateMinutes, setDateMinutes] = useState<Record<string, number>>({});

  useEffect(() => {
    loadCalendarData();
  }, [currentMonth]);

  async function loadCalendarData() {
    try {
      const start = format(startOfMonth(currentMonth), "yyyy-MM-dd");
      const end = format(endOfMonth(currentMonth), "yyyy-MM-dd");
      const res = await fetch(`/api/records?startDate=${start}&endDate=${end}`);
      if (res.ok) {
        const records = await res.json();
        const dates = new Set<string>();
        const minutes: Record<string, number> = {};
        for (const r of records) {
          dates.add(r.date);
          if (r.endMinutes) {
            minutes[r.date] = (minutes[r.date] || 0) + (r.endMinutes - r.startMinutes);
          }
        }
        setRecordDates(dates);
        setDateMinutes(minutes);
      }
    } catch {}
  }

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const startPadding = getDay(monthStart);

  function getIntensity(minutes?: number): number {
    if (!minutes) return 0;
    if (minutes < 60) return 1;
    if (minutes < 180) return 2;
    if (minutes < 360) return 3;
    return 4;
  }

  const intensityColors = [
    "",
    "bg-blue-100 dark:bg-blue-900/30",
    "bg-blue-200 dark:bg-blue-800/40",
    "bg-blue-300 dark:bg-blue-700/50",
    "bg-blue-500 dark:bg-blue-600",
  ];

  const weekDays = ["日", "一", "二", "三", "四", "五", "六"];

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>日历</CardTitle>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" onClick={() => setCurrentMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1))}>
                <ChevronLeft size={18} />
              </Button>
              <span className="font-medium min-w-[120px] text-center">
                {format(currentMonth, "yyyy年M月", { locale: zhCN })}
              </span>
              <Button variant="ghost" size="icon" onClick={() => setCurrentMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1))}>
                <ChevronRight size={18} />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-1">
            {weekDays.map((day) => (
              <div key={day} className="text-center text-xs font-medium text-muted-foreground py-2">
                {day}
              </div>
            ))}

            {Array.from({ length: startPadding }).map((_, i) => (
              <div key={`empty-${i}`} />
            ))}

            {days.map((day) => {
              const dateStr = format(day, "yyyy-MM-dd");
              const hasRecords = recordDates.has(dateStr);
              const minutes = dateMinutes[dateStr];
              const intensity = getIntensity(minutes);
              const isSelected = selectedDate === dateStr;
              const isTodayDate = isToday(day);

              return (
                <button
                  key={dateStr}
                  onClick={() => {
                    setSelectedDate(dateStr);
                    useStore.getState().setCurrentView("today");
                  }}
                  className={cn(
                    "aspect-square rounded-lg flex items-center justify-center text-sm relative transition-all hover:scale-105",
                    isSelected && "ring-2 ring-primary ring-offset-1",
                    isTodayDate && !isSelected && "font-bold",
                    hasRecords && intensityColors[intensity]
                  )}
                >
                  <span>{format(day, "d")}</span>
                  {hasRecords && (
                    <span className="absolute bottom-0.5 w-1 h-1 rounded-full bg-current opacity-50" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex items-center justify-center gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-blue-100 dark:bg-blue-900/30" /> 少量</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-blue-300 dark:bg-blue-700/50" /> 中等</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-blue-500 dark:bg-blue-600" /> 充实</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
