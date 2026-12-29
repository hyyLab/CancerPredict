/**
 * @module 癌症预后预测系统 - 可视化详情弹窗
 * @description 以对话框形式集中展示单次预测的完整分析报告：
 *              性能指标卡片、组学贡献度、生存曲线、风险分布与基因分析
 * @version 1.0.0
 * @copyright 2025 CancerPrognosis 项目组
 */

'use client'

import * as React from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Maximize2, Dna, Database } from 'lucide-react'
import SurvivalChart from '@/components/charts/SurvivalChart'
import RiskDistributionChart from '@/components/charts/RiskDistributionChart'
import GeneHeatmap from '@/components/charts/GeneHeatmap'

interface PredictionResult {
  cindex: number
  auc: number
  riskScores: number[]
  survivalTimes: number[]
  events: number[]
  highRiskSurvival: { time: number; survival: number }[]
  lowRiskSurvival: { time: number; survival: number }[]
  topGenes: { gene: string; importance: number }[]
}

interface VisualizationDetailProps {
  result: PredictionResult
  datasetName: string
  modelType: 'DTAESurv' | 'SCRSurv'
  omicsContribution?: { name: string; value: number; color: string }[]
}

export default function VisualizationDetail({
  result,
  datasetName,
  modelType,
  omicsContribution,
}: VisualizationDetailProps) {
  const highRisk = result.riskScores.filter((r) => r > 0).length
  const lowRisk = result.riskScores.filter((r) => r <= 0).length

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Maximize2 className="h-4 w-4 mr-2" />
          查看详细分析
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {modelType === 'DTAESurv' ? (
              <Dna className="h-5 w-5 text-blue-500" />
            ) : (
              <Database className="h-5 w-5 text-purple-500" />
            )}
            {modelType} 分析报告
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            数据集: {datasetName} | 样本: {result.riskScores.length} | C-index: {result.cindex.toFixed(4)}
          </DialogDescription>
        </DialogHeader>

        {/* 指标卡片 */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-4">
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-xs text-muted-foreground mb-1">C-index</p>
              <p className="text-xl font-bold text-teal-600">{result.cindex.toFixed(3)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-xs text-muted-foreground mb-1">AUC</p>
              <p className="text-xl font-bold text-blue-600">{result.auc.toFixed(3)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-xs text-muted-foreground mb-1">高风险</p>
              <p className="text-xl font-bold text-red-600">{highRisk}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-xs text-muted-foreground mb-1">低风险</p>
              <p className="text-xl font-bold text-green-600">{lowRisk}</p>
            </CardContent>
          </Card>
        </div>

        {/* 组学贡献度 */}
        {modelType === 'SCRSurv' && omicsContribution && (
          <Card className="mb-4">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">组学贡献度</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="space-y-2">
                {omicsContribution.map((item, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <span className="w-20 text-sm">{item.name}</span>
                    <div className="flex-1 h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${item.value}%`, backgroundColor: item.color }}
                      />
                    </div>
                    <span className="w-12 text-sm text-muted-foreground text-right">{item.value}%</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Tabs */}
        <Tabs defaultValue="overview" className="mt-4">
          <TabsList>
            <TabsTrigger value="overview">概览</TabsTrigger>
            <TabsTrigger value="survival">生存曲线</TabsTrigger>
            <TabsTrigger value="risk">风险分布</TabsTrigger>
            <TabsTrigger value="genes">基因分析</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="mt-4">
            <div className="grid md:grid-cols-2 gap-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">生存曲线</CardTitle>
                </CardHeader>
                <CardContent>
                  <SurvivalChart 
                    highRisk={result.highRiskSurvival} 
                    lowRisk={result.lowRiskSurvival}
                    compact 
                  />
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">风险分布</CardTitle>
                </CardHeader>
                <CardContent>
                  <RiskDistributionChart 
                    riskScores={result.riskScores}
                    compact 
                  />
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="survival" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle>Kaplan-Meier 生存曲线</CardTitle>
              </CardHeader>
              <CardContent>
                <SurvivalChart 
                  highRisk={result.highRiskSurvival} 
                  lowRisk={result.lowRiskSurvival}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="risk" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle>风险评分分布</CardTitle>
              </CardHeader>
              <CardContent>
                <RiskDistributionChart riskScores={result.riskScores} />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="genes" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle>Top 10 预后相关基因</CardTitle>
              </CardHeader>
              <CardContent>
                <GeneHeatmap genes={result.topGenes} />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <DialogFooter className="mt-6 pt-4 border-t sm:justify-end">
          <DialogClose asChild>
            <Button>关闭</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
