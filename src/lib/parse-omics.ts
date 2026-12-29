export interface ParsedOmicsFile {
  fileName: string
  size: number
  rowCount: number
  columnCount: number
  headers: string[]
  sampleCount: number
  featureCount: number
  hasSurvivalInfo: boolean
}

export async function parseOmicsFile(file: File): Promise<ParsedOmicsFile> {
  const extension = file.name.toLowerCase().split('.').pop()
  if (!['csv', 'tsv', 'txt'].includes(extension || '')) {
    throw new Error('格式不支持，请选择 CSV 或 TSV 文件')
  }
  if (file.size === 0) throw new Error('文件为空，请选择包含表头和数据行的文件')
  const text = await file.text()
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
  if (lines.length < 2) throw new Error('文件至少需要包含表头和 1 行样本数据')
  const delimiter = extension === 'tsv' || lines[0].includes('\t') ? '\t' : ','
  const headers = lines[0].split(delimiter)
    .map((header) => header.trim().replace(/^"(.*)"$/, '$1').trim())
    .filter(Boolean)
  if (headers.length < 2) throw new Error('未检测到足够的特征列，请检查 CSV/TSV 表头')
  const sampleCount = lines.length - 1
  const timeFields = ['survival_time', 'survival time', 'time', 'os_time']
  const eventFields = ['event', 'status', 'os_status']
  const metadata = new Set(['id', 'sample_id', 'sample', 'patient_id', ...timeFields, ...eventFields])
  const fields = headers.map((header) => header.toLowerCase())
  const featureCount = fields.filter((field) => !metadata.has(field)).length
  if (!featureCount) throw new Error('文件中未检测到组学特征列')
  const hasSurvivalInfo = fields.some((field) => timeFields.includes(field))
    && fields.some((field) => eventFields.includes(field))
  return {
    fileName: file.name,
    size: file.size,
    rowCount: sampleCount,
    columnCount: headers.length,
    headers: headers.slice(0, 8),
    sampleCount,
    featureCount,
    hasSurvivalInfo,
  }
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
