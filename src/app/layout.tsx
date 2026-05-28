import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TimeVault - 个人时间管理与智能成长系统",
  description: "记录时间 → 沉淀知识 → AI 洞察 → 持续成长",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body className="antialiased">{children}</body>
    </html>
  );
}
