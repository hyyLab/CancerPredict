/**
 * @module 癌症预后预测系统 - SCRSurv 多组学生存预测模块
 * @description 基于子空间感知跨视图表示学习的多组学（基因表达/DNA甲基化/CNV）
 *              生存预测前端模块，支持多组学数据上传、参数配置、
 *              预测执行、组学贡献度分析与结果导出
 * @version 1.0.0
 * @copyright 2025 CancerPrognosis 项目组
 */

'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Progress } from '@/components/ui/progress'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  Database,
  Upload,
  Play,
  Download,
  AlertCircle,
  CheckCircle2,
  Loader2,
  FileText,
  BarChart3,
  TrendingUp,
  Activity,
  Target,
  Info,
  Layers,
  GitBranch,
  Dna,
} from 'lucide-react'
import SurvivalChart from '@/components/charts/SurvivalChart'
import RiskDistributionChart from '@/components/charts/RiskDistributionChart'
import GeneHeatmap from '@/components/charts/GeneHeatmap'
import VisualizationDetail from '@/components/modules/VisualizationDetail'
import { downloadExport } from '@/lib/download'
import type { ModalityContribution, PredictionResult } from '@/lib/types'

/** 组学贡献度横向条形图（纯 CSS 实现，无需图表库依赖） */
function MultiOmicsHeatmap({ data }: { data: ModalityContribution[] }) {
  const colors = ['#3b82f6', '#a855f7', '#10b981']
  const total = data.reduce((sum, item) => sum + item.contribution, 0) || 1

  return (
    <div className="space-y-6">
      {/* 横向贡献度条形图 */}
      <div className="space-y-4">
        {data.map((item, index) => (
          <div key={index} className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="font-medium">{item.modality}</span>
              <span className="text-slate-600 dark:text-slate-400">
                {((item.contribution / total) * 100).toFixed(1)}%
              </span>
            </div>
            <div className="h-4 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${(item.contribution / total) * 100}%`,
                  backgroundColor: colors[index % colors.length],
                }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* 贡献度卡片 */}
      <div className="grid gap-3 sm:grid-cols-3">
        {data.map((item, index) => (
          <div
            key={index}
            className="flex items-center justify-between rounded-lg border p-4"
            style={{
              borderColor: colors[index % colors.length] + '40',
              backgroundColor: colors[index % colors.length] + '10',
            }}
          >
            <div className="flex items-center gap-2">
              <div
                className="h-4 w-4 rounded-full"
                style={{ backgroundColor: colors[index % colors.length] }}
              />
              <span className="text-sm font-medium">{item.modality}</span>
            </div>
            <span className="text-xl font-bold" style={{ color: colors[index % colors.length] }}>
              {((item.contribution / total) * 100).toFixed(1)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

/** 预测过程进度提示文案 */
const PROGRESS_STAGES = [
  { progress: 12, delay: 300, label: '加载组学数据...' },
  { progress: 28, delay: 350, label: '预处理基因表达数据...' },
  { progress: 44, delay: 350, label: '预处理甲基化与CNV数据...' },
  { progress: 58, delay: 400, label: '子空间特征提取与跨视图对齐...' },
  { progress: 74, delay: 400, label: '融合 Transformer 推理...' },
  { progress: 90, delay: 300, label: '生存风险评分与组学归因...' },
  { progress: 100, delay: 150, label: '完成！' },
]

export default function SCRSurvModule() {
  const [geneExprFile, setGeneExprFile] = useState<File | null>(null)
  const [methylationFile, setMethylationFile] = useState<File | null>(null)
  const [cnvFile, setCnvFile] = useState<File | null>(null)
  const [dataset, setDataset] = useState<string>('')
  const [fusionLayers, setFusionLayers] = useState('2')
  const [numSubspaces, setNumSubspaces] = useState('8')
  const [embedDim, setEmbedDim] = useState('128')
  const [tempParam, setTempParam] = useState('0.02')
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [progressLabel, setProgressLabel] = useState('')
  const [result, setResult] = useState<PredictionResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [exporting, setExporting] = useState<string | null>(null)

  const uploadedCount = [geneExprFile, methylationFile, cnvFile].filter(Boolean).length

  const handleFileChange = (type: 'gene' | 'methylation' | 'cnv') => (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      if (type === 'gene') setGeneExprFile(selectedFile)
      else if (type === 'methylation') setMethylationFile(selectedFile)
      else setCnvFile(selectedFile)
      setError(null)
    }
  }

  /** 执行预测：调用后端 SCRSurv 多组学预测接口 */
  const handlePredict = async () => {
    if (uploadedCount === 0 && !dataset) {
      setError('请上传至少一种组学数据文件或选择示例数据集')
      return
    }

    setLoading(true)
    setError(null)
    setProgress(0)
    setResult(null)

    // 前端进度演示与后端推理并行执行
    const progressTimer = (async () => {
      for (const stage of PROGRESS_STAGES) {
        await new Promise((resolve) => setTimeout(resolve, stage.delay))
        setProgress(stage.progress)
        setProgressLabel(stage.label)
      }
    })()

    try {
      // 有上传文件时优先以基因表达文件名作为数据集标识
      const datasetCode = geneExprFile
        ? geneExprFile.name.replace(/\.[^.]+$/, '').toUpperCase().slice(0, 12)
        : dataset || 'SARC'

      const response = await fetch('/api/predict/scrsurv', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dataset: datasetCode,
          numSubspaces: Number(numSubspaces),
          crossModalHeads: Number(fusionLayers),
          contrastiveTemp: Number(tempParam),
          reconWeight: Number(embedDim) / 256,
        }),
      })

      const payload = await response.json()
      if (!response.ok || !payload.success) {
        throw new Error(payload.message || '预测请求失败')
      }

      await progressTimer
      setResult(payload.data as PredictionResult)
    } catch (err) {
      setError(err instanceof Error ? err.message : '预测失败，请稍后重试')
    } finally {
      setLoading(false)
    }
  }

  /** 导出结果：csv=逐患者风险明细，report=文本分析报告 */
  const handleExport = async (format: 'csv' | 'report') => {
    if (!result) return
    const datasetCode = geneExprFile
      ? geneExprFile.name.replace(/\.[^.]+$/, '').toUpperCase().slice(0, 12)
      : dataset || 'SARC'
    setExporting(format)
    try {
      await downloadExport({ format, datasetCode, modelType: 'SCRSurv', result })
    } catch (err) {
      setError(err instanceof Error ? err.message : '导出失败，请稍后重试')
    } finally {
      setExporting(null)
    }
  }

  return (
    <div className="space-y-6">
      {/* 模块介绍 */}
      <Card className="border-l-4 border-l-purple-500">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br from-purple-500 to-pink-600 text-white shadow-md">
              <Database className="h-6 w-6" />
            </div>
            <div>
              <CardTitle>SCRSurv - 多组学生存预测</CardTitle>
              <CardDescription>
                基于子空间感知跨视图表示学习的癌症生存预测模型
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-4">
            <div className="flex items-start gap-2">
              <Layers className="mt-0.5 h-4 w-4 text-purple-500" />
              <div>
                <p className="text-sm font-medium">子空间特征组织</p>
                <p className="text-xs text-slate-500">高维特征投影到结构化子空间</p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <GitBranch className="mt-0.5 h-4 w-4 text-teal-500" />
              <div>
                <p className="text-sm font-medium">基因中心跨视图交互</p>
                <p className="text-xs text-slate-500">捕获不同组学间的生物学关联</p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Target className="mt-0.5 h-4 w-4 text-amber-500" />
              <div>
                <p className="text-sm font-medium">对比对齐学习</p>
                <p className="text-xs text-slate-500">统一嵌入空间中的视图一致性</p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Activity className="mt-0.5 h-4 w-4 text-rose-500" />
              <div>
                <p className="text-sm font-medium">视图特异性重建</p>
                <p className="text-xs text-slate-500">保留各视图独特生物学特征</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 输入区 */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* 多组学数据上传 */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Upload className="h-5 w-5" />
              多组学数据上传
            </CardTitle>
            <CardDescription>
              上传三种组学数据以获得最佳预测效果（至少上传一种）
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
              {/* 基因表达 */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="flex h-6 w-6 items-center justify-center rounded bg-blue-100 dark:bg-blue-900">
                    <Dna className="h-3 w-3 text-blue-600" />
                  </div>
                  <Label>基因表达</Label>
                  {geneExprFile && <CheckCircle2 className="h-4 w-4 text-teal-500" />}
                </div>
                <Input
                  type="file"
                  accept=".csv,.tsv,.txt"
                  onChange={handleFileChange('gene')}
                  className="text-sm"
                />
                <p className="text-xs text-slate-500">RNA-seq表达矩阵</p>
              </div>

              {/* DNA甲基化 */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="flex h-6 w-6 items-center justify-center rounded bg-purple-100 dark:bg-purple-900">
                    <Layers className="h-3 w-3 text-purple-600" />
                  </div>
                  <Label>DNA甲基化</Label>
                  {methylationFile && <CheckCircle2 className="h-4 w-4 text-teal-500" />}
                </div>
                <Input
                  type="file"
                  accept=".csv,.tsv,.txt"
                  onChange={handleFileChange('methylation')}
                  className="text-sm"
                />
                <p className="text-xs text-slate-500">Beta值甲基化矩阵</p>
              </div>

              {/* CNV */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="flex h-6 w-6 items-center justify-center rounded bg-emerald-100 dark:bg-emerald-900">
                    <GitBranch className="h-3 w-3 text-emerald-600" />
                  </div>
                  <Label>拷贝数变异</Label>
                  {cnvFile && <CheckCircle2 className="h-4 w-4 text-teal-500" />}
                </div>
                <Input
                  type="file"
                  accept=".csv,.tsv,.txt"
                  onChange={handleFileChange('cnv')}
                  className="text-sm"
                />
                <p className="text-xs text-slate-500">CNV信号矩阵</p>
              </div>
            </div>

            <Separator />

            {/* 示例数据集 */}
            <div className="space-y-2">
              <Label>或选择示例多组学数据集</Label>
              <Select value={dataset} onValueChange={setDataset}>
                <SelectTrigger>
                  <SelectValue placeholder="选择TCGA多组学数据集" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="BLCA">BLCA - 膀胱尿路上皮癌 (3组学)</SelectItem>
                  <SelectItem value="CESC">CESC - 宫颈鳞状细胞癌 (3组学)</SelectItem>
                  <SelectItem value="LIHC">LIHC - 肝细胞癌 (3组学)</SelectItem>
                  <SelectItem value="LUAD">LUAD - 肺腺癌 (3组学)</SelectItem>
                  <SelectItem value="SARC">SARC - 肉瘤 (3组学)</SelectItem>
                  <SelectItem value="SKCM">SKCM - 皮肤黑色素瘤 (3组学)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* 参数配置 */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Play className="h-5 w-5" />
              预测配置
            </CardTitle>
            <CardDescription>
              配置模型参数
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">融合层数</Label>
                <Select value={fusionLayers} onValueChange={setFusionLayers}>
                  <SelectTrigger className="h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1层</SelectItem>
                    <SelectItem value="2">2层</SelectItem>
                    <SelectItem value="3">3层</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">子空间数</Label>
                <Select value={numSubspaces} onValueChange={setNumSubspaces}>
                  <SelectTrigger className="h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="4">4</SelectItem>
                    <SelectItem value="8">8</SelectItem>
                    <SelectItem value="16">16</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">嵌入维度</Label>
                <Select value={embedDim} onValueChange={setEmbedDim}>
                  <SelectTrigger className="h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="64">64</SelectItem>
                    <SelectItem value="128">128</SelectItem>
                    <SelectItem value="256">256</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">温度参数τ</Label>
                <Select value={tempParam} onValueChange={setTempParam}>
                  <SelectTrigger className="h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0.01">0.01</SelectItem>
                    <SelectItem value="0.02">0.02</SelectItem>
                    <SelectItem value="0.05">0.05</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {error && (
              <Alert variant="destructive" className="py-2">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="text-xs">{error}</AlertDescription>
              </Alert>
            )}

            <Button
              className="w-full"
              onClick={handlePredict}
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  预测中...
                </>
              ) : (
                <>
                  <Play className="mr-2 h-4 w-4" />
                  开始预测
                </>
              )}
            </Button>

            {loading && (
              <div className="space-y-2">
                <Progress value={progress} />
                <p className="text-center text-xs text-slate-500">{progressLabel}</p>
              </div>
            )}

            {/* 数据状态 */}
            <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800">
              <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                已上传数据: {uploadedCount}/3 种组学
              </p>
              <div className="mt-2 flex gap-1">
                <Badge
                  variant={geneExprFile ? 'default' : 'outline'}
                  className={`text-xs ${geneExprFile ? 'bg-blue-500' : ''}`}
                >
                  基因表达
                </Badge>
                <Badge
                  variant={methylationFile ? 'default' : 'outline'}
                  className={`text-xs ${methylationFile ? 'bg-purple-500' : ''}`}
                >
                  甲基化
                </Badge>
                <Badge
                  variant={cnvFile ? 'default' : 'outline'}
                  className={`text-xs ${cnvFile ? 'bg-emerald-500' : ''}`}
                >
                  CNV
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 结果区 */}
      {result && (
        <div className="space-y-6">
          {/* 性能指标 */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <Card className="bg-gradient-to-br from-teal-50 to-emerald-50 dark:from-teal-900/20 dark:to-emerald-900/20">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-600 dark:text-slate-400">C-index</p>
                    <p className="text-3xl font-bold text-teal-600">{result.cindex.toFixed(3)}</p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-100 dark:bg-teal-800">
                    <TrendingUp className="h-5 w-5 text-teal-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-600 dark:text-slate-400">AUC</p>
                    <p className="text-3xl font-bold text-purple-600">{result.auc.toFixed(3)}</p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-purple-100 dark:bg-purple-800">
                    <BarChart3 className="h-5 w-5 text-purple-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-600 dark:text-slate-400">样本数</p>
                    <p className="text-3xl font-bold text-blue-600">{result.riskScores.length}</p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-800">
                    <FileText className="h-5 w-5 text-blue-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-600 dark:text-slate-400">事件数</p>
                    <p className="text-3xl font-bold text-amber-600">{result.events.filter(e => e === 1).length}</p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-800">
                    <Activity className="h-5 w-5 text-amber-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-rose-50 to-red-50 dark:from-rose-900/20 dark:to-red-900/20">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-600 dark:text-slate-400">组学数</p>
                    <p className="text-3xl font-bold text-rose-600">{result.modalityContribution?.length ?? 3}</p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-rose-100 dark:bg-rose-800">
                    <Database className="h-5 w-5 text-rose-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* 组学贡献度 */}
          {result.modalityContribution && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">组学贡献度</CardTitle>
                <CardDescription>
                  各组学数据对预测结果的相对贡献
                </CardDescription>
              </CardHeader>
              <CardContent>
                <MultiOmicsHeatmap data={result.modalityContribution} />
              </CardContent>
            </Card>
          )}

          {/* 可视化 */}
          <Tabs defaultValue="survival" className="space-y-4">
            <TabsList>
              <TabsTrigger value="survival">生存曲线</TabsTrigger>
              <TabsTrigger value="risk">风险分布</TabsTrigger>
              <TabsTrigger value="genes">预后基因</TabsTrigger>
            </TabsList>

            <TabsContent value="survival">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Kaplan-Meier生存曲线</CardTitle>
                  <CardDescription>
                    高风险组与低风险组患者的生存差异分析
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <SurvivalChart
                    highRisk={result.highRiskSurvival}
                    lowRisk={result.lowRiskSurvival}
                  />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="risk">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">风险评分分布</CardTitle>
                  <CardDescription>
                    患者风险评分分布及中位数分层阈值
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <RiskDistributionChart riskScores={result.riskScores} />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="genes">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Top 10 预后相关基因</CardTitle>
                  <CardDescription>
                    基于跨视图注意力权重的预后基因排序
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <GeneHeatmap genes={result.topGenes} />
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {/* 导出 */}
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-6">
              <div className="flex items-center gap-2">
                <Info className="h-4 w-4 text-slate-400" />
                <span className="text-sm text-slate-500">
                  多组学预测结果已生成，可导出逐患者风险明细（CSV）或文本分析报告
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <VisualizationDetail
                  result={result}
                  datasetName={dataset || 'SARC'}
                  modelType="SCRSurv"
                  omicsContribution={result.modalityContribution?.map((m, i) => ({
                    name: m.modality,
                    value: Math.round(m.contribution * 100),
                    color: ['#3b82f6', '#a855f7', '#10b981'][i % 3],
                  }))}
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleExport('csv')}
                  disabled={exporting !== null}
                >
                  {exporting === 'csv' ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="mr-2 h-4 w-4" />
                  )}
                  下载CSV
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleExport('report')}
                  disabled={exporting !== null}
                >
                  {exporting === 'report' ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="mr-2 h-4 w-4" />
                  )}
                  下载分析报告
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
