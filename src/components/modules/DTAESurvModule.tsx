'use client'

import { useEffect, useMemo, useState } from 'react'
import { Activity, AlertCircle, CheckCircle2, Dna, Download, FileText, Info, Loader2, Play, Target, Upload, Zap } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import ResultOverview from '@/components/modules/ResultOverview'
import { downloadExport } from '@/lib/download'
import { makeTaskId, saveTask, updateTask, LAST_RESULT_KEY } from '@/lib/client-storage'
import { formatFileSize, parseOmicsFile, type ParsedOmicsFile } from '@/lib/parse-omics'
import type { PredictionResult } from '@/lib/types'

const DATASETS = [['BLCA', '膀胱尿路上皮癌'], ['CESC', '宫颈鳞状细胞癌'], ['LGG', '低级别胶质瘤'], ['LIHC', '肝细胞癌'], ['LUAD', '肺腺癌'], ['LUSC', '肺鳞状细胞癌'], ['SKCM', '皮肤黑色素瘤']]
const PROGRESS_STAGES = [{ progress: 20, label: '① 数据校验与解析' }, { progress: 40, label: '② 缺失值处理与 Z-score 标准化' }, { progress: 60, label: '③ 特征子空间构建' }, { progress: 82, label: '④ 模型推理' }, { progress: 100, label: '⑤ 风险评分与结果生成' }]

export default function DTAESurvModule() {
  const [file, setFile] = useState<File | null>(null)
  const [parsed, setParsed] = useState<ParsedOmicsFile | null>(null)
  const [dataset, setDataset] = useState('BLCA')
  const [referenceDataset, setReferenceDataset] = useState('BLCA')
  const [encoderLayers, setEncoderLayers] = useState('3')
  const [numSubspaces, setNumSubspaces] = useState('8')
  const [dropout, setDropout] = useState('0.1')
  const [noiseProb, setNoiseProb] = useState('0.9')
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [progressLabel, setProgressLabel] = useState('')
  const [result, setResult] = useState<PredictionResult | null>(null)
  const [taskId, setTaskId] = useState('DTAE-待生成')
  const [error, setError] = useState<string | null>(null)
  const [exporting, setExporting] = useState<string | null>(null)

  useEffect(() => {
    try { const saved = JSON.parse(localStorage.getItem(LAST_RESULT_KEY) || 'null'); if (saved?.modelType === 'DTAESurv' && saved.result) { setResult(saved.result); setTaskId(saved.taskId); setDataset(saved.dataset || 'BLCA'); setReferenceDataset(saved.dataset || 'BLCA') } } catch { /* ignore malformed local state */ }
  }, [])
  const parameterSummary = useMemo(() => `编码器 ${encoderLayers} 层 · 子空间 ${numSubspaces} · Dropout ${dropout} · 噪声 ${noiseProb}`, [encoderLayers, numSubspaces, dropout, noiseProb])
  const activeDataset = file ? referenceDataset : dataset

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0]
    if (!selected) return
    setError(null); setDataset(''); setFile(selected); setParsed(null); setResult(null)
    try { setParsed(await parseOmicsFile(selected)) } catch (err) { setFile(null); setError(err instanceof Error ? err.message : '文件解析失败') }
  }
  const handleDatasetChange = (value: string) => { setResult(null); setDataset(value); setReferenceDataset(value); setFile(null); setParsed(null); setError(null) }

  const handlePredict = async () => {
    if (!file && !dataset) return setError('请选择内置数据集，或上传文件并选择参考癌种模型/队列')
    if (file && !parsed) return setError('请先完成文件解析')
    if (file && !referenceDataset) return setError('上传自定义文件时必须选择参考癌种模型/队列')
    setLoading(true); setError(null); setResult(null); setProgress(0); setProgressLabel('正在准备数据')
    const runningId = makeTaskId('DTAESurv'); setTaskId(runningId); saveTask({ id: runningId, createdAt: new Date().toISOString(), model: 'DTAESurv', dataset: activeDataset, fileName: file?.name, sampleCount: parsed?.sampleCount ?? 0, parameterSummary, status: '运行中', cindex: null, auc: null })
    const timer = (async () => { for (const stage of PROGRESS_STAGES) { await new Promise((resolve) => setTimeout(resolve, 230)); setProgress(stage.progress); setProgressLabel(stage.label) } })()
    try {
      const response = await fetch('/api/predict/dtaesurv', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ dataset: activeDataset, fileName: file?.name, sampleCount: parsed?.sampleCount, featureCount: parsed?.featureCount, hasSurvivalInfo: parsed?.hasSurvivalInfo, encoderLayers: Number(encoderLayers), numSubspaces: Number(numSubspaces), dropout: Number(dropout), noiseProb: Number(noiseProb) }) })
      const payload = await response.json(); if (!response.ok || !payload.success) throw new Error(payload.message || '预测请求失败')
      await timer; const next = payload.data as PredictionResult; setResult(next); updateTask(runningId, { sampleCount: next.riskScores.length, status: '已完成', cindex: next.cindex, auc: next.auc, result: next }); localStorage.setItem(LAST_RESULT_KEY, JSON.stringify({ modelType: 'DTAESurv', result: next, taskId: runningId, dataset: activeDataset, fileName: file?.name }))
    } catch (err) { updateTask(runningId, { status: '失败' }); setError(err instanceof Error ? err.message : '预测失败，请稍后重试') } finally { setLoading(false) }
  }
  const handleExport = async (format: 'csv' | 'report') => { if (!result) return; setExporting(format); try { await downloadExport({ format, datasetCode: activeDataset, modelType: 'DTAESurv', result }) } catch (err) { setError(err instanceof Error ? err.message : '导出失败') } finally { setExporting(null) } }

  return <div className="w-full min-w-0 space-y-5">
    <Card className="gap-4 border-l-4 py-5 border-l-blue-500"><CardHeader><div className="flex items-center gap-3"><div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-md"><Dna className="h-6 w-6" /></div><div><CardTitle className="mb-1.5 text-xl">DTAESurv · 单组学预后预测</CardTitle><CardDescription>解析基因表达矩阵，按参考队列进行风险评分与分层</CardDescription></div></div></CardHeader><CardContent><div className="grid gap-4 md:grid-cols-3">{([{ title: '不确定性感知噪声建模', desc: '显式建模特征级别统计不稳定性', Icon: Zap }, { title: '子空间 Transformer 编码器', desc: '分层表示学习与模块化特征提取', Icon: Target }, { title: '联合去噪学习目标', desc: '重建、掩码预测与生存监督联合优化', Icon: Activity }]).map(({ title, desc, Icon }) => <div key={title} className="flex items-start gap-2"><Icon className="mt-0.5 h-4 w-4 text-teal-600" /><div><p className="text-sm font-medium">{title}</p><p className="text-xs text-slate-500">{desc}</p></div></div>)}</div></CardContent></Card>
    <div className="grid gap-5 lg:grid-cols-2"><Card className="min-w-0 gap-4 py-5"><CardHeader><CardTitle className="flex items-center gap-2 text-lg"><Upload className="h-5 w-5" />数据上传</CardTitle><CardDescription>支持 CSV / TSV，行为样本、列为基因或特征</CardDescription></CardHeader><CardContent className="space-y-4"><p className="text-sm font-medium">基因表达数据文件</p><Label htmlFor="dtae-file" className="flex min-h-10 cursor-pointer gap-3 rounded-md border px-3 py-2 text-sm focus-within:ring-2 focus-within:ring-teal-600"><input id="dtae-file" type="file" accept=".csv,.tsv,.txt" onChange={handleFileChange} className="sr-only" /><Upload className="h-4 w-4 shrink-0 text-teal-600" /><span className="break-all">{file?.name || "选择基因表达文件"}</span></Label>{file && parsed && <div className="rounded-lg border border-teal-200 bg-teal-50 p-3 text-sm text-teal-800"><div className="flex items-center gap-2 font-medium"><CheckCircle2 className="h-4 w-4" />解析成功：{parsed.sampleCount} 个样本 / {parsed.featureCount} 个特征</div><p className="mt-1 break-all text-xs">{formatFileSize(parsed.size)} · 表头：{parsed.headers.slice(0, 4).join('、')}</p></div>}<Separator /><div className="space-y-2"><Label>或选择内置数据集</Label><Select value={dataset} onValueChange={handleDatasetChange}><SelectTrigger className="w-full"><SelectValue placeholder="选择 TCGA 数据集" /></SelectTrigger><SelectContent>{DATASETS.map(([code, name]) => <SelectItem key={code} value={code}>{code} · {name}</SelectItem>)}</SelectContent></Select></div>{file && <div className="space-y-2"><Label>参考癌种模型 / 队列 <span className="text-rose-500">*</span></Label><Select value={referenceDataset} onValueChange={setReferenceDataset}><SelectTrigger className="w-full"><SelectValue placeholder="选择参考队列" /></SelectTrigger><SelectContent>{DATASETS.map(([code, name]) => <SelectItem key={code} value={code}>{code} · {name}</SelectItem>)}</SelectContent></Select><p className="text-xs text-slate-500">参考队列决定基准指标，上传文件的样本标识和生存信息列不计入特征数。</p></div>}</CardContent></Card>
      <Card className="min-w-0 gap-4 py-5"><CardHeader><CardTitle className="flex items-center gap-2 text-lg"><Play className="h-5 w-5" />预测配置</CardTitle><CardDescription>参考队列决定模型基准指标，参数用于本次推理记录</CardDescription></CardHeader><CardContent className="space-y-4"><div className="grid grid-cols-2 gap-4">{[['编码器层数', encoderLayers, setEncoderLayers, ['2', '3', '4']], ['子空间数量', numSubspaces, setNumSubspaces, ['4', '8', '16']], ['Dropout', dropout, setDropout, ['0.1', '0.3', '0.5']], ['噪声概率', noiseProb, setNoiseProb, ['0.5', '0.7', '0.9']]].map(([label, value, setter, options]) => <div key={label as string} className="space-y-2"><Label>{label as string}</Label><Select value={value as string} onValueChange={setter as (value: string) => void}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent>{(options as string[]).map((option) => <SelectItem key={option} value={option}>{option}{label === '编码器层数' ? ' 层' : ''}</SelectItem>)}</SelectContent></Select></div>)}</div>{error && <Alert variant="destructive"><AlertCircle className="h-4 w-4" /><AlertTitle>需要检查</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>}<Button className="w-full" onClick={handlePredict} disabled={loading}>{loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />预测进行中…</> : <><Play className="mr-2 h-4 w-4" />开始预测</>}</Button>{loading && <div role="status" className="space-y-3 rounded-lg border border-teal-200 bg-teal-50 p-4 text-teal-900"><div className="flex items-center justify-between gap-2 text-sm font-medium"><span>{progressLabel}</span><span>{progress}%</span></div><Progress value={progress} className="bg-teal-100 [&>div]:bg-teal-600" /></div>}<div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600"><p className="font-medium">当前输入</p><p className="mt-1 break-all">{file ? `${file.name} · ${parsed?.sampleCount ?? 0} 个样本` : `内置数据集 · ${dataset || '未选择'}`}</p></div></CardContent></Card></div>
    {result && <ResultOverview result={result} modelType="DTAESurv" datasetLabel={activeDataset} taskId={taskId} parameterSummary={parameterSummary} fileName={file?.name} onExportCsv={() => handleExport('csv')} exporting={exporting} />}
    {!result && !loading && <p className="flex items-center justify-center gap-2 text-sm text-slate-500"><Info className="h-4 w-4" />{parsed || dataset ? '请核对输入与参数，确认后开始预测' : '选择内置数据集或上传文件后开始分析'}</p>}
  </div>
}
