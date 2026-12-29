'use client'

import { useRef, useState } from 'react'
import { BarChart3, Download, FileDown, FileText, Image as ImageIcon, Layers, TrendingUp } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import SurvivalChart from '@/components/charts/SurvivalChart'
import RiskDistributionChart from '@/components/charts/RiskDistributionChart'
import GeneHeatmap from '@/components/charts/GeneHeatmap'
import MultiOmicsHeatmap from '@/components/charts/MultiOmicsHeatmap'
import type { ModelType, PredictionResult } from '@/lib/types'

interface ResultOverviewProps {
  result: PredictionResult
  modelType: ModelType
  datasetLabel: string
  taskId: string
  parameterSummary: string
  fileName?: string
  onExportCsv: () => void
  onExportPdf: () => void
  exporting?: string | null
}

export default function ResultOverview({ result, modelType, datasetLabel, taskId, parameterSummary, fileName, onExportCsv, onExportPdf, exporting }: ResultOverviewProps) {
  const highRisk = result.riskScores.filter((score, _, all) => score > [...all].sort((a, b) => a - b)[Math.floor(all.length / 2)]).length
  const lowRisk = result.riskScores.length - highRisk
  const eventCount = result.events.filter((event) => event === 1).length
  const noSurvival = result.hasSurvivalInfo === false
  const [reportOpen, setReportOpen] = useState(false)
  return <div className="space-y-5" id={`${modelType}-result-overview`}>
    <Card className="border-teal-200 bg-gradient-to-r from-teal-50 to-white"><CardContent className="flex flex-wrap items-center gap-x-8 gap-y-3 py-4"><div><p className="text-xs uppercase tracking-wider text-slate-500">任务编号</p><p className="font-mono font-semibold text-teal-700">{taskId}</p></div><div><p className="text-xs text-slate-500">模型</p><p className="font-semibold">{modelType}</p></div><div><p className="text-xs text-slate-500">数据集 / 文件</p><p className="font-semibold">{datasetLabel}{fileName ? ` / ${fileName}` : ''}</p></div><div><p className="text-xs text-slate-500">样本数</p><p className="font-semibold">{result.riskScores.length}</p></div><div className="min-w-[220px]"><p className="text-xs text-slate-500">参数摘要</p><p className="text-sm font-medium text-slate-700">{parameterSummary}</p></div></CardContent></Card>
    {noSurvival && <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">未检测到生存时间/状态，当前仅展示风险评分与风险分层。</div>}
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{metricCard('C-index', result.cindex == null ? '—' : result.cindex.toFixed(modelType === 'SCRSurv' ? 3 : 4), TrendingUp, 'teal', noSurvival ? '未计算' : '基准指标')} {metricCard('AUC', result.auc == null ? '—' : result.auc.toFixed(modelType === 'SCRSurv' ? 3 : 4), BarChart3, 'blue', noSurvival ? '未计算' : '时间依赖 AUC')} {metricCard('高风险样本数', String(highRisk), TrendingUp, 'rose', `共 ${result.riskScores.length} 个样本`)} {metricCard('低风险样本数', String(lowRisk), Layers, 'emerald', `事件 ${eventCount} 例`)}</div>
    <div className="grid gap-5 lg:grid-cols-2">
      {!noSurvival && <ChartCard title="Kaplan-Meier 生存曲线" description="高风险组与低风险组生存概率对比"><SurvivalChart highRisk={result.highRiskSurvival} lowRisk={result.lowRiskSurvival} compact /></ChartCard>}
      <ChartCard title="风险评分分布" description="按风险评分中位数划分风险组"><RiskDistributionChart riskScores={result.riskScores} compact /></ChartCard>
      <ChartCard title="Top 10 预后基因" description={modelType === 'SCRSurv' ? '基于梯度幅值的预后基因重要性排序' : '基于 SHAP 值的重要预后基因排序'}><GeneHeatmap genes={result.topGenes} compact /></ChartCard>
      {modelType === 'SCRSurv' && result.modalityContribution ? <ChartCard title="多组学贡献度量化分析" description="三种组学对风险评分的相对贡献"><MultiOmicsHeatmap data={result.modalityContribution} /></ChartCard> : <ChartCard title="风险分层概况" description="基于风险评分中位数的队列分层"><RiskSummary highRisk={highRisk} lowRisk={lowRisk} total={result.riskScores.length} /></ChartCard>}
    </div>
    <Card><CardContent className="flex flex-wrap items-center justify-between gap-3 py-4"><div className="flex items-center gap-2 text-sm text-slate-500"><FileText className="h-4 w-4" />结果明细支持 CSV 导出，报告支持浏览器打印为 A4 PDF。</div><div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={onExportCsv} disabled={exporting != null}>{exporting === 'csv' ? '导出中…' : <><Download className="mr-1 h-4 w-4" />下载 CSV</>}</Button><Button size="sm" variant="outline" onClick={() => setReportOpen(true)}><FileDown className="mr-1 h-4 w-4" />PDF 报告预览</Button><Button size="sm" onClick={onExportPdf} disabled={exporting != null}>{exporting === 'report' ? '生成中…' : '下载 PDF 报告'}</Button></div></CardContent></Card>
    {reportOpen && <ReportPreview result={result} modelType={modelType} datasetLabel={datasetLabel} taskId={taskId} onClose={() => setReportOpen(false)} onPrint={onExportPdf} />}
    <p className="text-center text-xs text-slate-500">本系统预测结果仅用于科研与辅助分析，不作为临床诊断依据。</p>
  </div>
}

function metricCard(label: string, value: string, Icon: typeof TrendingUp, tone: 'teal' | 'blue' | 'rose' | 'emerald', note: string) {
  const colors = { teal: 'text-teal-600 bg-teal-50', blue: 'text-blue-600 bg-blue-50', rose: 'text-rose-600 bg-rose-50', emerald: 'text-emerald-600 bg-emerald-50' }
  return <Card className="overflow-hidden"><CardContent className="flex items-center justify-between py-5"><div><p className="text-sm font-medium text-slate-500">{label}</p><p className={`mt-1 text-3xl font-bold ${colors[tone].split(' ')[0]}`}>{value}</p><p className="mt-1 text-xs text-slate-400">{note}</p></div><div className={`flex h-11 w-11 items-center justify-center rounded-full ${colors[tone].split(' ')[1]}`}><Icon className={`h-5 w-5 ${colors[tone].split(' ')[0]}`} /></div></CardContent></Card>
}

function ChartCard({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const exportPng = async () => {
    const svg = ref.current?.querySelector('svg')
    if (!svg) return
    const clone = svg.cloneNode(true) as SVGElement
    const rect = svg.getBoundingClientRect()
    clone.setAttribute('width', String(Math.max(900, rect.width * 2)))
    clone.setAttribute('height', String(Math.max(500, rect.height * 2)))
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
    const source = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(clone))}`
    const image = new Image()
    image.onload = () => { const canvas = document.createElement('canvas'); canvas.width = Math.max(900, rect.width * 2); canvas.height = Math.max(500, rect.height * 2); const ctx = canvas.getContext('2d'); if (!ctx) return; ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.drawImage(image, 0, 0, canvas.width, canvas.height); const a = document.createElement('a'); a.download = `${title.replace(/[^\u4e00-\u9fa5\w]+/g, '_')}.png`; a.href = canvas.toDataURL('image/png'); a.click() }
    image.src = source
  }
  return <Card ref={ref} className="overflow-hidden"><CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2"><div><CardTitle className="text-base">{title}</CardTitle><CardDescription>{description}</CardDescription></div><Button variant="ghost" size="sm" onClick={exportPng} title="导出 PNG"><ImageIcon className="mr-1 h-4 w-4" />PNG</Button></CardHeader><CardContent>{children}</CardContent></Card>
}

function RiskSummary({ highRisk, lowRisk, total }: { highRisk: number; lowRisk: number; total: number }) { const high = total ? (highRisk / total) * 100 : 0; return <div className="space-y-6 py-8"><div className="h-6 overflow-hidden rounded-full bg-emerald-100"><div className="h-full rounded-full bg-rose-400" style={{ width: `${high}%` }} /></div><div className="grid grid-cols-2 gap-4 text-center"><div><p className="text-2xl font-bold text-rose-500">{highRisk}</p><p className="text-sm text-slate-500">高风险 · {high.toFixed(1)}%</p></div><div><p className="text-2xl font-bold text-emerald-600">{lowRisk}</p><p className="text-sm text-slate-500">低风险 · {(100 - high).toFixed(1)}%</p></div></div></div> }

function ReportPreview({ result, modelType, datasetLabel, taskId, onClose, onPrint }: { result: PredictionResult; modelType: ModelType; datasetLabel: string; taskId: string; onClose: () => void; onPrint: () => void }) { return <div className="fixed inset-0 z-[100] overflow-auto bg-slate-900/50 p-4"><div className="mx-auto max-w-[820px] rounded-lg bg-white p-8 shadow-2xl"><div className="mb-6 flex justify-between"><Badge variant="outline">A4 报告预览</Badge><Button variant="ghost" size="sm" onClick={onClose}>关闭</Button></div><article className="mx-auto min-h-[1050px] max-w-[700px] border border-slate-200 bg-white p-10 text-slate-900"><h1 className="text-center text-2xl font-bold">癌症预后预测系统 · 分析报告</h1><p className="mt-2 text-center text-sm text-slate-500">CancerPrognosis V2 展示版</p><div className="mt-8 grid grid-cols-2 gap-3 text-sm"><p><b>任务编号</b> {taskId}</p><p><b>模型</b> {modelType}</p><p><b>数据集/文件</b> {datasetLabel}</p><p><b>样本数</b> {result.riskScores.length}</p><p><b>C-index</b> {result.cindex ?? '未计算'}</p><p><b>AUC</b> {result.auc ?? '未计算'}</p></div><hr className="my-6" /><h2 className="text-lg font-semibold">结果摘要</h2><p className="mt-2 text-sm leading-6">本报告汇总用户上传组学数据的风险评分与风险分层结果。指标仅在检测到生存时间和状态字段时计算。</p><div className="mt-6 grid grid-cols-3 gap-3"><div className="rounded bg-teal-50 p-3 text-center"><b>{result.cindex ?? '—'}</b><p className="text-xs">C-index</p></div><div className="rounded bg-blue-50 p-3 text-center"><b>{result.auc ?? '—'}</b><p className="text-xs">AUC</p></div><div className="rounded bg-rose-50 p-3 text-center"><b>{result.topGenes.length}</b><p className="text-xs">预后基因</p></div></div><h2 className="mt-8 text-lg font-semibold">Top 预后基因</h2><p className="mt-2 text-sm">{result.topGenes.slice(0, 5).map((gene) => `${gene.gene} (${(gene.importance * 100).toFixed(1)}%)`).join(' · ')}</p><p className="mt-20 border-t pt-4 text-xs text-slate-500">免责声明：本系统预测结果仅用于科研与辅助分析，不作为临床诊断依据。</p></article><div className="mt-4 flex justify-end"><Button onClick={onPrint}><FileDown className="mr-1 h-4 w-4" />打印 / 另存为 PDF</Button></div></div></div> }
