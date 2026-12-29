/**
 * @module 癌症预后预测系统 - 主页面
 * @description 系统主入口，提供顶部导航、三大功能模块切换
 *              （系统概述 / DTAESurv 单组学预测 / SCRSurv 多组学预测）
 *              与页脚信息展示
 * @version 1.0.0
 * @copyright 2025 CancerPrognosis 项目组
 */

'use client'

import { useState } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Activity, Dna, Database, Info } from 'lucide-react'
import DTAESurvModule from '@/components/modules/DTAESurvModule'
import SCRSurvModule from '@/components/modules/SCRSurvModule'
import SystemOverview from '@/components/modules/SystemOverview'

export default function Home() {
  const [activeTab, setActiveTab] = useState('overview')

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-br from-slate-50 via-white to-slate-100 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      {/* 顶部导航 */}
      <header className="sticky top-0 z-50 w-full border-b bg-white/80 backdrop-blur-sm dark:bg-slate-950/80">
        <div className="container flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-teal-500 to-emerald-600 shadow-lg">
              <Activity className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                CancerPrognosis
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                癌症预后预测系统
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge
              variant="outline"
              className="border-teal-200 bg-teal-50 text-teal-700 dark:border-teal-800 dark:bg-teal-950 dark:text-teal-300"
            >
              V1.0.0
            </Badge>
          </div>
        </div>
      </header>

      {/* 主体内容 */}
      <main className="container flex-1 px-4 py-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 lg:w-auto lg:inline-grid">
            <TabsTrigger value="overview" className="flex items-center gap-2">
              <Info className="h-4 w-4" />
              <span className="hidden sm:inline">系统概述</span>
            </TabsTrigger>
            <TabsTrigger value="dtaesurv" className="flex items-center gap-2">
              <Dna className="h-4 w-4" />
              <span className="hidden sm:inline">DTAESurv</span>
            </TabsTrigger>
            <TabsTrigger value="scrsurv" className="flex items-center gap-2">
              <Database className="h-4 w-4" />
              <span className="hidden sm:inline">SCRSurv</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <SystemOverview />
          </TabsContent>

          <TabsContent value="dtaesurv" className="space-y-6">
            <DTAESurvModule />
          </TabsContent>

          <TabsContent value="scrsurv" className="space-y-6">
            <SCRSurvModule />
          </TabsContent>
        </Tabs>
      </main>

      {/* 页脚 */}
      <footer className="mt-auto border-t bg-white/80 backdrop-blur-sm dark:bg-slate-950/80">
        <div className="container flex h-14 items-center justify-center px-4">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            CancerPrognosis - 癌症预后预测系统 V1.0.0 | 基于 DTAESurv &amp; SCRSurv 算法
          </p>
        </div>
      </footer>
    </div>
  )
}
