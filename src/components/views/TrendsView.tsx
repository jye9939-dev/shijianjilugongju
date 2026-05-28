"use client";

import React, { useState, useEffect, useRef } from "react";
import { useStore } from "@/lib/store";
import { format, subDays, parseISO } from "date-fns";
import { zhCN } from "date-fns/locale";
import ReactEChartsCore from "echarts-for-react/lib/core";
import * as echarts from "echarts/core";
import { LineChart, PieChart } from "echarts/charts";
import {
  GridComponent,
  TooltipComponent,
  LegendComponent,
  TitleComponent,
} from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Loader2, TrendingUp, Sparkles, BarChart3 } from "lucide-react";

echarts.use([
  LineChart,
  PieChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  TitleComponent,
  CanvasRenderer,
]);

const CHART_COLORS = ["#f59e0b", "#10b981", "#8b5cf6", "#ef4444", "#06b6d4", "#ec4899"];

type RangeType = "7" | "30" | "90" | "365";

export function TrendsView() {
  const { tags, selectedDate } = useStore();
  const [range, setRange] = useState<RangeType>("7");
  const [records, setRecords] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [reportLoading, setReportLoading] = useState(false);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [growthReport, setGrowthReport] = useState("");
  const [periodSummary, setPeriodSummary] = useState("");
  const [reportError, setReportError] = useState("");
  const [summaryError, setSummaryError] = useState("");

  const chartRef = useRef<any>(null);

  useEffect(() => {
    loadData();
  }, [range]);

  async function loadData() {
    setLoading(true);
    try {
      const days = parseInt(range);
      const start = format(subDays(new Date(), days - 1), "yyyy-MM-dd");
      const end = format(new Date(), "yyyy-MM-dd");

      const [recordsRes, reviewsRes] = await Promise.all([
        fetch(`/api/records?startDate=${start}&endDate=${end}`),
        fetch(`/api/reviews?start=${start}&end=${end}`),
      ]);

      if (recordsRes.ok) setRecords(await recordsRes.json());
      if (reviewsRes.ok) setReviews(await reviewsRes.json());
    } catch {}
    setLoading(false);
  }

  function calculateStats() {
    const dateSet = new Set(records.map((r) => r.date));
    let totalMinutes = 0;
    const tagMinutes: Record<string, number> = {};
    const dailyData: Record<string, number> = {};

    for (const r of records) {
      if (r.endMinutes) {
        totalMinutes += r.endMinutes - r.startMinutes;
      }
      try {
        JSON.parse(r.tagIds || "[]").forEach((id: string) => {
          tagMinutes[id] = (tagMinutes[id] || 0) + ((r.endMinutes || 0) - r.startMinutes);
        });
      } catch {}
      dailyData[r.date] = (dailyData[r.date] || 0) + ((r.endMinutes || 0) - r.startMinutes);
    }

    let streak = 0;
    let checkDate = format(new Date(), "yyyy-MM-dd");
    const sortedDates = Array.from(dateSet).sort().reverse();

    for (const d of sortedDates) {
      if (d === checkDate) {
        streak++;
        checkDate = format(subDays(parseISO(checkDate), 1), "yyyy-MM-dd");
      } else break;
    }

    return {
      totalHours: Math.floor(totalMinutes / 60),
      recordCount: records.length,
      recordDays: dateSet.size,
      streak,
      tagMinutes,
      dailyData,
    };
  }

  function getChartOption() {
    const stats = calculateStats();
    const days = parseInt(range);
    const dates: string[] = [];
    for (let i = days - 1; i >= 0; i--) {
      dates.push(format(subDays(new Date(), i), "MM/dd"));
    }

    const series: any[] = [];
    const topTags = Object.entries(stats.tagMinutes)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);

    for (let i = 0; i < topTags.length; i++) {
      const [tagId] = topTags[i];
      const tag = tags.find((t) => t.id === tagId);
      const data: number[] = [];

      for (let j = days - 1; j >= 0; j--) {
        const d = format(subDays(new Date(), j), "yyyy-MM-dd");
        let mins = 0;
        for (const r of records) {
          if (r.date === d && r.endMinutes) {
            try {
              if (JSON.parse(r.tagIds || "[]").includes(tagId)) {
                mins += r.endMinutes - r.startMinutes;
              }
            } catch {}
          }
        }
        data.push(Math.round(mins / 60 * 10) / 10);
      }

      series.push({
        name: tag?.name || `标签${i + 1}`,
        type: "line",
        smooth: true,
        data,
        areaStyle: { opacity: 0.15 },
        itemStyle: { color: CHART_COLORS[i % CHART_COLORS.length] },
      });
    }

    return {
      tooltip: { trigger: "axis" },
      legend: { bottom: 0 },
      grid: { left: "3%", right: "4%", bottom: "12%", containLabel: true },
      xAxis: { type: "category", data: dates, boundaryGap: false },
      yAxis: { type: "value", name: "小时", minInterval: 0.5 },
      series,
    };
  }

  const stats = calculateStats();
  const sortedTagMins = Object.entries(stats.tagMinutes)
    .map(([id, mins]) => ({
      name: tags.find((t) => t.id === id)?.name || id,
      minutes: mins,
      color: tags.find((t) => t.id === id)?.color || "#888",
    }))
    .sort((a, b) => b.minutes - a.minutes)
    .slice(0, 8);

  const maxTagMins = Math.max(...sortedTagMins.map((t) => t.minutes), 1);

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <TrendingUp size={24} />
          趋势与洞察
        </h1>
        <div className="flex rounded-lg border overflow-hidden">
          {(["7", "30", "90", "365"] as RangeType[]).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-3 py-1.5 text-sm font-medium transition-colors ${
                range === r
                  ? "bg-primary text-primary-foreground"
                  : "bg-background hover:bg-accent"
              }`}
            >
              {r === "365" ? "1年" : `${r}天`}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <Card><CardContent className="pt-5 pb-4 text-center"><div className="text-2xl font-bold">{stats.totalHours}</div><div className="text-xs text-muted-foreground mt-0.5">总时长</div></CardContent></Card>
        <Card><CardContent className="pt-5 pb-4 text-center"><div className="text-2xl font-bold">{stats.recordCount}</div><div className="text-xs text-muted-foreground mt-0.5">记录数</div></CardContent></Card>
        <Card><CardContent className="pt-5 pb-4 text-center"><div className="text-2xl font-bold">{stats.recordDays}</div><div className="text-xs text-muted-foreground mt-0.5">记录天数</div></CardContent></Card>
        <Card><CardContent className="pt-5 pb-4 text-center"><div className="text-2xl font-bold text-emerald-600">{stats.streak}</div><div className="text-xs text-muted-foreground mt-0.5">连续天数</div></CardContent></Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2"><BarChart3 size={18} /> 时间趋势</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="h-[300px] flex items-center justify-center"><Loader2 className="animate-spin text-muted-foreground" /></div>
          ) : (
            <ReactEChartsCore
              echarts={echarts}
              option={getChartOption()}
              style={{ height: 350 }}
              notMerge={true}
              ref={chartRef}
            />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">标签统计</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {sortedTagMins.map((tag) => (
            <div key={tag.name} className="flex items-center gap-3">
              <span className="w-16 text-sm truncate">{tag.name}</span>
              <div className="flex-1 h-6 bg-muted rounded-full overflow-hidden relative">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${(tag.minutes / maxTagMins) * 100}%`,
                    backgroundColor: tag.color,
                  }}
                />
                <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs font-medium">
                  {Math.round(tag.minutes / 60)}h{tag.minutes % 60}m
                </span>
              </div>
            </div>
          ))}
          {sortedTagMins.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">暂无数据</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">每日回顾摘要</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 max-h-[300px] overflow-y-auto custom-scroll">
          {reviews.length > 0 ? (
            [...reviews].reverse().map((r) => (
              <div key={r.date} className="border-l-2 border-muted pl-3 py-1">
                <div className="text-sm font-medium">{r.date}</div>
                <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                  {r.defaultReviewType === "ai" ? r.aiAutoReview : r.manualReview}
                </p>
              </div>
            ))
          ) : (
            <p className="text-sm text-muted-foreground text-center py-4">暂无回顾记录</p>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><Sparkles size={18} /> AI 成长报告</CardTitle>
          </CardHeader>
          <CardContent>
            {!growthReport && (
              <Button onClick={async () => {
                setReportLoading(true);
                setReportError("");
                const days = parseInt(range);
                const start = format(subDays(new Date(), days - 1), "yyyy-MM-dd");
                const end = format(new Date(), "yyyy-MM-dd");
                try {
                  const res = await fetch("/api/ai/growth-report", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ startDate: start, endDate: end }),
                  });
                  if (res.ok) {
                    const data = await res.json();
                    setGrowthReport(data.content);
                  } else {
                    const err = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
                    setReportError(err.error || `请求失败 (${res.status})`);
                  }
                } catch (e: any) {
                  setReportError(e.message || "网络错误，请重试");
                }
                setReportLoading(false);
              }} disabled={reportLoading}>
                {reportLoading ? <Loader2 size={14} className="animate-spin mr-1" /> : <Sparkles size={14} className="mr-1" />}
                生成报告
              </Button>
            )}
            {reportError && (
              <div className="mt-2 p-3 rounded-lg bg-destructive/5 border border-destructive/20 text-sm text-destructive leading-relaxed">
                ⚠ {reportError}
              </div>
            )}
            {growthReport && (
              <div className="text-sm leading-relaxed whitespace-pre-wrap max-h-[300px] overflow-y-auto custom-scroll">
                {growthReport}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><TrendingUp size={18} /> AI 全面总结</CardTitle>
          </CardHeader>
          <CardContent>
            {!periodSummary && (
              <Button onClick={async () => {
                setSummaryLoading(true);
                setSummaryError("");
                const days = parseInt(range);
                const start = format(subDays(new Date(), days - 1), "yyyy-MM-dd");
                const end = format(new Date(), "yyyy-MM-dd");
                try {
                  const res = await fetch("/api/ai/period-summary", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ startDate: start, endDate: end }),
                  });
                  if (res.ok) {
                    const data = await res.json();
                    setPeriodSummary(data.content);
                  } else {
                    const err = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
                    setSummaryError(err.error || `请求失败 (${res.status})`);
                  }
                } catch (e: any) {
                  setSummaryError(e.message || "网络错误，请重试");
                }
                setSummaryLoading(false);
              }} disabled={summaryLoading}>
                {summaryLoading ? <Loader2 size={14} className="animate-spin mr-1" /> : <BarChart3 size={14} className="mr-1" />}
                生成总结
              </Button>
            )}
            {summaryError && (
              <div className="mt-2 p-3 rounded-lg bg-destructive/5 border border-destructive/20 text-sm text-destructive leading-relaxed">
                ⚠ {summaryError}
              </div>
            )}
            {periodSummary && (
              <div className="text-sm leading-relaxed whitespace-pre-wrap max-h-[400px] overflow-y-auto custom-scroll">
                {periodSummary}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
