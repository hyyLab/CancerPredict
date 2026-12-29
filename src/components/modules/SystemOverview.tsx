/**
 * @module 癌症预后预测系统 - 系统概述模块
 * @description 展示系统定位、核心算法架构（DTAESurv / SCRSurv）、
 *              技术特性与标准分析流程，帮助用户快速了解系统能力
 * @version 1.0.0
 * @copyright 2025 CancerPrognosis 项目组
 */

'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { 
  Dna, 
  LineChart, 
  Brain, 
  Database,
  Zap,
  Target,
  TrendingUp,
  Layers,
  GitBranch
} from 'lucide-react'

export default function SystemOverview() {
  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-teal-600 via-emerald-600 to-cyan-600 p-8 text-white shadow-xl">
        <div className="absolute right-0 top-0 h-full w-1/2 opacity-20">
          <svg viewBox="0 0 200 200" className="h-full w-full">
            <defs>
              <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="white" strokeWidth="0.5"/>
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </svg>
        </div>
        <div className="relative z-10 max-w-2xl">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            癌症预后预测系统
          </h1>
          <p className="mt-4 text-lg text-teal-100">
            基于深度学习的癌症生存预测平台，整合单组学与多组学数据分析，
            为精准肿瘤学提供智能化辅助诊断决策支持
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Badge className="bg-white/20 text-white hover:bg-white/30 border-0">
              <Zap className="mr-1 h-3 w-3" />
              高精度预测
            </Badge>
            <Badge className="bg-white/20 text-white hover:bg-white/30 border-0">
              <Database className="mr-1 h-3 w-3" />
              多组学整合
            </Badge>
            <Badge className="bg-white/20 text-white hover:bg-white/30 border-0">
              <Brain className="mr-1 h-3 w-3" />
              深度学习驱动
            </Badge>
          </div>
        </div>
      </div>

      {/* System Architecture */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card className="group relative overflow-hidden transition-all hover:shadow-lg">
          <div className="absolute right-2 top-2">
            <Badge variant="secondary" className="bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300">
              单组学
            </Badge>
          </div>
          <CardHeader>
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-md transition-transform group-hover:scale-110">
              <Dna className="h-6 w-6" />
            </div>
            <CardTitle className="mt-4">DTAESurv</CardTitle>
            <CardDescription>
              去噪Transformer自编码器生存预测模型
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              基于不确定性感知噪声建模的单组学癌症生存预测框架，通过分层表示学习捕获基因表达数据中的复杂模式。
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Badge variant="outline" className="text-xs">基因表达</Badge>
              <Badge variant="outline" className="text-xs">Transformer</Badge>
              <Badge variant="outline" className="text-xs">去噪自编码</Badge>
            </div>
          </CardContent>
        </Card>

        <Card className="group relative overflow-hidden transition-all hover:shadow-lg">
          <div className="absolute right-2 top-2">
            <Badge variant="secondary" className="bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300">
              多组学
            </Badge>
          </div>
          <CardHeader>
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br from-purple-500 to-pink-600 text-white shadow-md transition-transform group-hover:scale-110">
              <Database className="h-6 w-6" />
            </div>
            <CardTitle className="mt-4">SCRSurv</CardTitle>
            <CardDescription>
              子空间感知跨视图表示学习生存预测模型
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              整合基因表达、DNA甲基化、拷贝数变异等多组学数据，通过跨视图特征对齐实现更全面的预后预测。
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Badge variant="outline" className="text-xs">多组学融合</Badge>
              <Badge variant="outline" className="text-xs">跨视图对齐</Badge>
              <Badge variant="outline" className="text-xs">子空间学习</Badge>
            </div>
          </CardContent>
        </Card>

        <Card className="group relative overflow-hidden transition-all hover:shadow-lg md:col-span-2 lg:col-span-1">
          <CardHeader>
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md transition-transform group-hover:scale-110">
              <LineChart className="h-6 w-6" />
            </div>
            <CardTitle className="mt-4">可视化分析</CardTitle>
            <CardDescription>
              直观的生存分析与风险分层可视化
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              提供Kaplan-Meier生存曲线、风险评分分布、预后基因热图等多种可视化工具，辅助临床决策。
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Badge variant="outline" className="text-xs">生存曲线</Badge>
              <Badge variant="outline" className="text-xs">风险分层</Badge>
              <Badge variant="outline" className="text-xs">基因热图</Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Features Section */}
      <div className="space-y-4">
        <h2 className="text-2xl font-bold tracking-tight">系统特性</h2>
        <Separator />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Target, title: '精准预测', desc: 'C-index超过0.75的高精度生存预测' },
            { icon: Layers, title: '多层融合', desc: '整合多组学数据进行综合分析' },
            { icon: GitBranch, title: '跨视图学习', desc: '捕获不同组学间的互补信息' },
            { icon: TrendingUp, title: '临床可解释', desc: '提供生物学可解释的预后标志物' },
          ].map((feature, index) => (
            <div key={index} className="flex items-start gap-3 rounded-lg border bg-white p-4 shadow-sm dark:bg-slate-900">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-teal-100 text-teal-600 dark:bg-teal-900 dark:text-teal-300">
                <feature.icon className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold">{feature.title}</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">{feature.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Datasets Section */}
      <div className="space-y-4">
        <h2 className="text-2xl font-bold tracking-tight">支持的数据集</h2>
        <Separator />
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-slate-50 dark:bg-slate-800">
                    <th className="px-4 py-3 text-left font-semibold">TCGA数据集</th>
                    <th className="px-4 py-3 text-left font-semibold">癌症类型</th>
                    <th className="px-4 py-3 text-center font-semibold">样本数</th>
                    <th className="px-4 py-3 text-center font-semibold">特征数</th>
                    <th className="px-4 py-3 text-center font-semibold">事件数</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { code: 'BLCA', name: '膀胱尿路上皮癌', samples: 335, features: 2000, events: 152 },
                    { code: 'CESC', name: '宫颈鳞状细胞癌', samples: 290, features: 2000, events: 68 },
                    { code: 'LIHC', name: '肝细胞癌', samples: 357, features: 2000, events: 124 },
                    { code: 'LUAD', name: '肺腺癌', samples: 441, features: 2000, events: 156 },
                    { code: 'SARC', name: '肉瘤', samples: 250, features: 2000, events: 94 },
                    { code: 'SKCM', name: '皮肤黑色素瘤', samples: 447, features: 2000, events: 213 },
                  ].map((dataset, index) => (
                    <tr key={index} className="border-b last:border-0 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="px-4 py-3">
                        <Badge variant="secondary" className="font-mono">{dataset.code}</Badge>
                      </td>
                      <td className="px-4 py-3">{dataset.name}</td>
                      <td className="px-4 py-3 text-center">{dataset.samples}</td>
                      <td className="px-4 py-3 text-center">{dataset.features}</td>
                      <td className="px-4 py-3 text-center">{dataset.events}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Performance Comparison */}
      <div className="space-y-4">
        <h2 className="text-2xl font-bold tracking-tight">算法性能对比</h2>
        <Separator />
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Dna className="h-5 w-5 text-blue-500" />
                <CardTitle className="text-lg">DTAESurv 性能</CardTitle>
              </div>
              <CardDescription>单组学预测模型在TCGA数据集上的表现</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[
                  { dataset: 'CESC', cindex: '0.7931', auc: '0.8219' },
                  { dataset: 'LIHC', cindex: '0.7612', auc: '0.8400' },
                  { dataset: 'LGG', cindex: '0.8623', auc: '0.8952' },
                  { dataset: 'LUAD', cindex: '0.6968', auc: '0.7195' },
                ].map((item, index) => (
                  <div key={index} className="flex items-center justify-between rounded-lg bg-slate-50 p-3 dark:bg-slate-800">
                    <Badge variant="outline">{item.dataset}</Badge>
                    <div className="flex gap-4 text-sm">
                      <span>C-index: <strong className="text-teal-600">{item.cindex}</strong></span>
                      <span>AUC: <strong className="text-blue-600">{item.auc}</strong></span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Database className="h-5 w-5 text-purple-500" />
                <CardTitle className="text-lg">SCRSurv 性能</CardTitle>
              </div>
              <CardDescription>多组学预测模型在TCGA数据集上的表现</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[
                  { dataset: 'SARC', cindex: '0.748', auc: '0.806' },
                  { dataset: 'CESC', cindex: '0.744', auc: '0.823' },
                  { dataset: 'LIHC', cindex: '0.721', auc: '0.789' },
                  { dataset: 'BLCA', cindex: '0.685', auc: '0.734' },
                ].map((item, index) => (
                  <div key={index} className="flex items-center justify-between rounded-lg bg-slate-50 p-3 dark:bg-slate-800">
                    <Badge variant="outline">{item.dataset}</Badge>
                    <div className="flex gap-4 text-sm">
                      <span>C-index: <strong className="text-teal-600">{item.cindex}</strong></span>
                      <span>AUC: <strong className="text-purple-600">{item.auc}</strong></span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Workflow Section */}
      <div className="space-y-4">
        <h2 className="text-2xl font-bold tracking-tight">使用流程</h2>
        <Separator />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { step: 1, title: '选择模型', desc: '根据数据类型选择DTAESurv或SCRSurv', icon: Brain },
            { step: 2, title: '上传数据', desc: '上传基因表达或多组学数据文件', icon: Database },
            { step: 3, title: '运行预测', desc: '系统自动进行预处理和模型推理', icon: Zap },
            { step: 4, title: '分析结果', desc: '查看生存曲线、风险评分等可视化结果', icon: LineChart },
          ].map((item, index) => (
            <Card key={index} className="relative">
              <div className="absolute -left-3 -top-3 flex h-8 w-8 items-center justify-center rounded-full bg-teal-600 text-sm font-bold text-white shadow-lg">
                {item.step}
              </div>
              <CardContent className="pt-6">
                <div className="flex flex-col items-center text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                    <item.icon className="h-6 w-6 text-teal-600" />
                  </div>
                  <h3 className="mt-3 font-semibold">{item.title}</h3>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{item.desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}
