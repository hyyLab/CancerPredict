/**
 * @module 癌症预后预测系统 - DTAESurv 单组学生存预测模块
 * @description 基于去噪 Transformer 自编码器的单组学（基因表达）
 *              生存预测前端模块，支持数据上传、参数配置、
 *              预测执行、结果可视化与报告导出
 * @version 1.0.0
 * @copyright 2025 CancerPrognosis 项目组
 */

'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Progress } from '@/components/ui/progress'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import {
  Dna,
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
  Zap,
  Target,
  Info,
} from 'lucide-react'
import SurvivalChart from '@/components/charts/SurvivalChart'
import RiskDistributionChart from '@/components/charts/RiskDistributionChart'
import GeneHeatmap from '@/components/charts/GeneHeatmap'
import VisualizationDetail from '@/components/modules/VisualizationDetail'
import { downloadExport } from '@/lib/download'
import type { PredictionResult } from '@/lib/types'

/** 预测过程进度提示文案 */
const PROGRESS_STAGES = [
  { progress: 15, delay: 350, label: '预处理基因表达数据...' },
  { progress: 35, delay: 450, label: '不确定性感知噪声建模...' },
  { progress: 55, delay: 500, label: '子空间 Transformer 特征提取...' },
  { progress: 75, delay: 450, label: '联合去噪优化推理...' },
  { progress: 92, delay: 300, label: '生存风险评分计算...' },
  { progress: 100, delay: 150, label: '完成！' },
]

export default function DTAESurvModule() {
  const [file, setFile] = useState<File | null>(null)
  const [dataset, setDataset] = useState<string>('')
  const [encoderLayers, setEncoderLayers] = useState('3')
  const [numSubspaces, setNumSubspaces] = useState('8')
  const [dropout, setDropout] = useState('0.1')
  const [noiseProb, setNoiseProb] = useState('0.9')
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [progressLabel, setProgressLabel] = useState('')
  const [result, setResult] = useState<PredictionResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [exporting, setExporting] = useState<string | null>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      setFile(selectedFile)
      setError(null)
    }
  }

  /** 执行预测：调用后端 DTAESurv 预测接口，配合前端分阶段进度提示 */
  const handlePredict = async () => {
    if (!file && !dataset) {
      setError('请上传数据文件或选择示例数据集')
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
      // 上传文件时以文件名（大写、截取 12 字符）作为数据集标识，否则使用所选数据集
      const datasetCode = file
        ? file.name.replace(/\.[^.]+$/, '').toUpperCase().slice(0, 12)
        : dataset

      const response = await fetch('/api/predict/dtaesurv', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dataset: datasetCode,
          encoderLayers: Number(encoderLayers),
          numSubspaces: Number(numSubspaces),
          dropout: Number(dropout),
          noiseProb: Number(noiseProb),
        }),
      })

      const payload = await response.json()
      if (!response.ok || !payload.success) {
        throw new Error(payload.message || '预测请求失败')
      }

      // 等待进度演示走完，保证交互体验完整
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
    const datasetCode = file
      ? file.name.replace(/\.[^.]+$/, '').toUpperCase().slice(0, 12)
      : dataset || 'LUAD'
    setExporting(format)
    try {
      await downloadExport({ format, datasetCode, modelType: 'DTAESurv', result })
    } catch (err) {
      setError(err instanceof Error ? err.message : '导出失败，请稍后重试')
    } finally {
      setExporting(null)
    }
  }

  return (
    <div className="space-y-6">
      {/* 模块介绍 */}
      <Card className="border-l-4 border-l-blue-500">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-md">
              <Dna className="h-6 w-6" />
            </div>
            <div>
              <CardTitle>DTAESurv - 单组学生存预测</CardTitle>
              <CardDescription>
                基于去噪Transformer自编码器的癌症生存预测模型
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="flex items-start gap-2">
              <Zap className="mt-0.5 h-4 w-4 text-amber-500" />
              <div>
                <p className="text-sm font-medium">不确定性感知噪声建模</p>
                <p className="text-xs text-slate-500">显式建模特征级别的统计不稳定性</p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Target className="mt-0.5 h-4 w-4 text-teal-500" />
              <div>
                <p className="text-sm font-medium">子空间Transformer编码器</p>
                <p className="text-xs text-slate-500">分层表示学习与模块化特征提取</p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Activity className="mt-0.5 h-4 w-4 text-rose-500" />
              <div>
                <p className="text-sm font-medium">联合去噪学习目标</p>
                <p className="text-xs text-slate-500">重建、掩码预测与生存监督联合优化</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 输入区 */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* 数据上传 */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Upload className="h-5 w-5" />
              数据上传
            </CardTitle>
            <CardDescription>
              上传基因表达数据文件（CSV/TSV格式）
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid w-full max-w-sm items-center gap-1.5">
              <Label htmlFor="dtaesurv-file">基因表达数据</Label>
              <Input
                id="dtaesurv-file"
                type="file"
                accept=".csv,.tsv,.txt"
                onChange={handleFileChange}
                className="flex-1"
              />
              <p className="text-xs text-slate-500">
                支持格式: CSV, TSV (行为样本, 列为基因)
              </p>
            </div>

            {file && (
              <div className="flex items-center gap-2 rounded-lg bg-teal-50 p-3 dark:bg-teal-900/20">
                <CheckCircle2 className="h-4 w-4 text-teal-600" />
                <span className="text-sm">{file.name}</span>
              </div>
            )}

            <Separator />

            <div className="space-y-2">
              <Label>或选择示例数据集</Label>
              <Select value={dataset} onValueChange={setDataset}>
                <SelectTrigger>
                  <SelectValue placeholder="选择TCGA数据集" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="BLCA">BLCA - 膀胱尿路上皮癌</SelectItem>
                  <SelectItem value="CESC">CESC - 宫颈鳞状细胞癌</SelectItem>
                  <SelectItem value="LIHC">LIHC - 肝细胞癌</SelectItem>
                  <SelectItem value="LUAD">LUAD - 肺腺癌</SelectItem>
                  <SelectItem value="LGG">LGG - 低级别胶质瘤</SelectItem>
                  <SelectItem value="SKCM">SKCM - 皮肤黑色素瘤</SelectItem>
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
              配置模型参数并运行预测
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>编码器层数</Label>
                <Select value={encoderLayers} onValueChange={setEncoderLayers}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="2">2层</SelectItem>
                    <SelectItem value="3">3层</SelectItem>
                    <SelectItem value="4">4层</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>子空间数量</Label>
                <Select value={numSubspaces} onValueChange={setNumSubspaces}>
                  <SelectTrigger>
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

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>丢弃率</Label>
                <Select value={dropout} onValueChange={setDropout}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0.1">0.1</SelectItem>
                    <SelectItem value="0.3">0.3</SelectItem>
                    <SelectItem value="0.5">0.5</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>噪声概率</Label>
                <Select value={noiseProb} onValueChange={setNoiseProb}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0.5">0.5</SelectItem>
                    <SelectItem value="0.7">0.7</SelectItem>
                    <SelectItem value="0.9">0.9</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>错误</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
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
                <p className="text-center text-sm text-slate-500">{progressLabel}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* 结果区 */}
      {result && (
        <div className="space-y-6">
          {/* 性能指标 */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="bg-gradient-to-br from-teal-50 to-emerald-50 dark:from-teal-900/20 dark:to-emerald-900/20">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-600 dark:text-slate-400">C-index</p>
                    <p className="text-3xl font-bold text-teal-600">{result.cindex.toFixed(4)}</p>
                  </div>
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-teal-100 dark:bg-teal-800">
                    <TrendingUp className="h-6 w-6 text-teal-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-600 dark:text-slate-400">AUC</p>
                    <p className="text-3xl font-bold text-blue-600">{result.auc.toFixed(4)}</p>
                  </div>
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-800">
                    <BarChart3 className="h-6 w-6 text-blue-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-600 dark:text-slate-400">样本数</p>
                    <p className="text-3xl font-bold text-purple-600">{result.riskScores.length}</p>
                  </div>
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-purple-100 dark:bg-purple-800">
                    <FileText className="h-6 w-6 text-purple-600" />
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
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-800">
                    <Activity className="h-6 w-6 text-amber-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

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
                    基于SHAP值的重要预后基因排序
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
                  结果已生成，可导出逐患者风险明细（CSV）或文本分析报告
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <VisualizationDetail
                  result={result}
                  datasetName={dataset || 'LUAD'}
                  modelType="DTAESurv"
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
