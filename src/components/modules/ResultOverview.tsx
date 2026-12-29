'use client'

import { useRef, useState } from 'react'
import { BarChart3, Download, FileDown, FileText, Image as ImageIcon, Layers, TrendingUp } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { riskMedian } from '@/lib/survival-analysis'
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
  exporting?: string | null
}

type SummaryProps = Pick<ResultOverviewProps, 'result' | 'modelType' | 'datasetLabel' | 'taskId' | 'parameterSummary' | 'fileName'>

const researchNote = '本系统预测结果仅用于科研与辅助分析，不作为临床诊断依据。'

export default function ResultOverview({ onExportCsv, exporting, ...summary }: ResultOverviewProps) {
  const [reportOpen, setReportOpen] = useState(false)
  return (
    <div className="min-w-0 space-y-4" id={`${summary.modelType}-result-overview`}>
      <section aria-label={`${summary.modelType} 结果总览`} className="space-y-4">
        <ResultContent {...summary} />
      </section>
      <Card className="py-0">
        <CardContent className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <FileText className="h-4 w-4" />导出风险评分与分层结果
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={onExportCsv} disabled={exporting != null}>
              {exporting === 'csv' ? '导出中…' : <><Download className="mr-1 h-4 w-4" />下载 CSV</>}
            </Button>
            <Button size="sm" onClick={() => setReportOpen(true)}>
              <FileDown className="mr-1 h-4 w-4" />PDF 报告预览
            </Button>
          </div>
        </CardContent>
      </Card>
      {reportOpen && <ReportPreview {...summary} onClose={() => setReportOpen(false)} />}
      <p className="text-center text-xs text-slate-500">{researchNote}</p>
    </div>
  )
}

function ReportPreview({ onClose, ...summary }: SummaryProps & { onClose: () => void }) {
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent id="report-preview" showCloseButton={false}
        className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto p-0 sm:max-w-[190mm]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-slate-50 px-5 py-2 print:hidden">
          <DialogTitle className="text-base">PDF 报告预览</DialogTitle>
          <DialogDescription className="sr-only">A4 纵向报告，含任务摘要、指标与分析图表。</DialogDescription>
          <div className="flex gap-2">
            <DialogClose asChild><Button size="sm" variant="outline">关闭</Button></DialogClose>
            <Button size="sm" onClick={() => window.print()}><FileDown className="h-4 w-4" />打印 / 保存 PDF</Button>
          </div>
        </div>
        <article className="min-w-0 space-y-2 bg-white px-4 py-3 text-slate-900 print:space-y-4 print:py-6">
          <div className="flex items-baseline justify-between gap-2 border-b-2 border-teal-600 pb-1">
            <h2 className="text-xl font-bold">癌症预后分析报告</h2>
            <span className="text-sm font-semibold text-teal-700">CancerPrognosis</span>
          </div>
          <ResultContent {...summary} report />
          <p className="text-center text-xs text-slate-500">{researchNote}</p>
        </article>
      </DialogContent>
    </Dialog>
  )
}

function ResultContent({ result, modelType, datasetLabel, taskId, parameterSummary, fileName, report = false }: SummaryProps & { report?: boolean }) {
  const median = riskMedian(result.riskScores)
  const highRisk = result.riskScores.filter((score) => score > median).length
  const lowRisk = result.riskScores.length - highRisk
  const noSurvival = result.hasSurvivalInfo === false
  const digits = modelType === 'SCRSurv' ? 3 : 4
  const benchmark = noSurvival ? '未计算' : '参考队列基准'
  const metrics = [
    { label: 'C-index', value: result.cindex?.toFixed(digits) ?? '—', Icon: TrendingUp, tone: 'text-teal-600', bg: 'bg-teal-50', note: benchmark },
    { label: 'AUC', value: result.auc?.toFixed(digits) ?? '—', Icon: BarChart3, tone: 'text-blue-600', bg: 'bg-blue-50', note: benchmark },
    { label: '高风险样本数', value: highRisk, Icon: TrendingUp, tone: 'text-rose-600', bg: 'bg-rose-50', note: '高于风险评分中位数' },
    { label: '低风险样本数', value: lowRisk, Icon: Layers, tone: 'text-emerald-600', bg: 'bg-emerald-50', note: '不高于风险评分中位数' },
  ]
  return (
    <>
      {report ? (
        <div className="space-y-1 break-words text-xs text-slate-600">
          <div className="flex flex-wrap justify-between gap-1 text-sm font-semibold text-slate-800">
            <span>{modelType} · {datasetLabel} · {result.riskScores.length} 个样本</span>
            <span className="font-mono text-teal-700">{taskId}</span>
          </div>
          {fileName && <p className="break-all">{fileName}</p>}
          <p>{parameterSummary}</p>
        </div>
      ) : (
        <Card className="border-teal-200 bg-gradient-to-r from-teal-50 to-white py-0">
          <CardContent className="grid grid-cols-2 items-center gap-x-6 gap-y-3 py-4 text-slate-800 lg:grid-cols-[auto_auto_minmax(0,1fr)_auto_minmax(0,1fr)] [&>div]:min-w-0 [&>div]:break-words">
            <div><p className="text-sm text-slate-500">任务编号</p><p className="font-mono font-semibold text-teal-700">{taskId}</p></div>
            <div><p className="text-sm text-slate-500">模型</p><p className="font-semibold">{modelType}</p></div>
            <div><p className="text-sm text-slate-500">数据集 / 文件</p><p className="text-sm font-semibold">{datasetLabel}{fileName ? ` / ${fileName}` : ''}</p></div>
            <div><p className="text-sm text-slate-500">样本数</p><p className="font-semibold">{result.riskScores.length}</p></div>
            <div className="col-span-2 lg:col-span-1"><p className="text-sm text-slate-500">参数摘要</p><p className="text-sm font-medium text-slate-700">{parameterSummary}</p></div>
          </CardContent>
        </Card>
      )}
      {noSurvival && <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">未检测到生存时间/状态，当前仅展示风险评分与风险分层。</div>}
      <div data-metrics className={report ? 'grid grid-cols-2 gap-2 sm:grid-cols-4 print:grid-cols-4' : 'grid gap-4 sm:grid-cols-2 lg:grid-cols-4'}>
        {metrics.map(({ label, value, Icon, tone, bg, note }) => (
          <Card key={label} className="min-w-0 py-0">
            <CardContent className={report ? 'px-3 py-1.5 print:py-3' : 'flex items-center justify-between py-3'}>
              <div>
                <p className="text-sm font-medium text-slate-500">{label}</p>
                <p className={`font-bold tabular-nums ${tone} ${report ? 'text-2xl' : 'my-1 text-3xl'}`}>{value}</p>
                <p className="text-xs text-slate-500">{note}</p>
              </div>
              {!report && <div className={`flex h-11 w-11 items-center justify-center rounded-full ${bg}`}><Icon className={`h-5 w-5 ${tone}`} /></div>}
            </CardContent>
          </Card>
        ))}
      </div>
      <div className={report ? 'grid gap-2 sm:grid-cols-2 print:grid-cols-2' : 'grid gap-4 lg:grid-cols-2'}>
        {!noSurvival && (
          <ChartCard report={report} title="Kaplan-Meier 生存曲线" description="按风险评分中位数分组">
            <SurvivalChart highRisk={result.highRiskSurvival} lowRisk={result.lowRiskSurvival} compact />
          </ChartCard>
        )}
        <ChartCard report={report} title="风险评分分布" description="虚线标注中位数所在区间">
          <RiskDistributionChart riskScores={result.riskScores} compact />
        </ChartCard>
        <ChartCard report={report} title="Top 10 预后基因" description="按归一化重要性评分降序排列">
          <GeneHeatmap genes={result.topGenes} compact />
        </ChartCard>
        {modelType === 'SCRSurv' && result.modalityContribution ? (
          <ChartCard report={report} title="多组学贡献度量化分析" description="三种组学对风险评分的相对贡献">
            <MultiOmicsHeatmap data={result.modalityContribution} compact />
          </ChartCard>
        ) : (
          <ChartCard report={report} title="风险分层概况" description="基于风险评分中位数的队列分层">
            <RiskSummary highRisk={highRisk} lowRisk={lowRisk} total={result.riskScores.length} />
          </ChartCard>
        )}
      </div>
    </>
  )
}

function ChartCard({ title, description, report, children }: { title: string; description: string; report: boolean; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const exportPng = async () => {
    const svg = ref.current?.querySelector('svg.recharts-surface, svg[data-summary]')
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
  if (report) {
    return (
      <section className="min-w-0 break-inside-avoid rounded-lg border px-2 py-1.5 print:py-3">
        <h3 className="mb-1 px-1 text-sm font-semibold">{title}</h3>
        {children}
      </section>
    )
  }
  return (
    <Card ref={ref} className="min-w-0 gap-2 py-4">
      <CardHeader className="flex flex-row items-start justify-between space-y-0">
        <div><CardTitle className="mb-1 text-lg">{title}</CardTitle><CardDescription>{description}</CardDescription></div>
        <Button variant="ghost" className="text-slate-500" size="sm" onClick={exportPng} title="导出 PNG">
          <ImageIcon className="mr-1 h-4 w-4" />PNG
        </Button>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}

function RiskSummary({ highRisk, lowRisk, total }: { highRisk: number; lowRisk: number; total: number }) {
  const high = total ? (highRisk / total) * 100 : 0
  const groups = [
    { label: '高风险组', count: highRisk, percent: high, color: '#dc2626' },
    { label: '低风险组', count: lowRisk, percent: 100 - high, color: '#059669' },
  ]
  return (
    <svg data-summary role="img" aria-label={`高风险组 ${highRisk} 例，低风险组 ${lowRisk} 例`}
      className="h-[246px] w-full" viewBox="0 0 540 246">
      <g fill="none" strokeWidth={27} transform="translate(140 123) rotate(-90)">
        <circle r={84} stroke={groups[1].color} />
        <circle r={84} stroke={groups[0].color} pathLength={100} strokeDasharray={`${high} ${100 - high}`} />
      </g>
      <text x={140} y={123} textAnchor="middle" fill="#0f172a" fontSize={29} fontWeight={600}>{total}</text>
      <text x={140} y={148} textAnchor="middle" fontSize={14} fill="#475569">样本总数</text>
      {groups.map(({ label, color, count, percent }, i) => (
        <g key={label} transform={`translate(286 ${i * 72 + 95})`}>
          <circle cx={6} cy={-5} r={6} fill={color} />
          <text x={24} fill="#334155">{label}</text>
          <text x={106} fill="#334155">{count} 例</text>
          <text x={184} fill={color} fontWeight={600}>{percent.toFixed(1)}%</text>
        </g>
      ))}
    </svg>
  )
}
