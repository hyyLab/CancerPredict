import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/**
 * 系统全局元数据：标题、描述与关键字
 * 用于浏览器标签页显示与搜索引擎收录
 */
export const metadata: Metadata = {
  title: "CancerPrognosis - 癌症预后预测系统 V1.0.0",
  description:
    "基于深度学习的癌症预后预测系统，整合 DTAESurv 单组学与 SCRSurv 多组学生存预测模型，提供 Kaplan-Meier 生存分析、风险评分分层与预后基因识别能力，为精准肿瘤学提供辅助决策支持。",
  keywords: [
    "癌症预后预测",
    "生存分析",
    "Kaplan-Meier",
    "多组学",
    "深度学习",
    "Transformer",
    "精准肿瘤学",
  ],
  authors: [{ name: "CancerPrognosis 项目组" }],
  icons: {
    icon: "/logo.svg",
  },
};

/** 视口配置：保证移动端自适应显示 */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
