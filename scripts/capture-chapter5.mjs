import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { chromium } from 'playwright'

const { CREDENTIALS } = createRequire(import.meta.url)('../src/lib/client-storage.ts')
const root = fileURLToPath(new URL('..', import.meta.url))
const output = path.join(root, 'docs', 'chapter5')
const baseURL = process.env.BASE_URL || 'http://127.0.0.1:3105'
const staging = fs.mkdtempSync(path.join(os.tmpdir(), 'cancerprognosis-ch5-'))
const errors = []
let browser
let server

async function startServer() {
  if (process.env.BASE_URL) return
  const standalone = path.join(root, '.next', 'standalone')
  const entry = path.join(standalone, 'server.js')
  assert.ok(fs.existsSync(entry), '请先运行 npm run build 或指定 BASE_URL')
  // Next standalone output does not bundle public/ or the static chunks.
  for (const dir of ['public', '.next/static']) {
    fs.cpSync(path.join(root, dir), path.join(standalone, dir), { recursive: true })
  }
  server = spawn(process.execPath, [entry], {
    cwd: standalone, windowsHide: true, stdio: 'inherit',
    env: { ...process.env, HOSTNAME: '127.0.0.1', PORT: new URL(baseURL).port },
  })
  for (let attempt = 0; attempt < 60 && server.exitCode === null; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, 250))
    const response = await fetch(`${baseURL}/api`).catch(() => null)
    if (response?.ok && (await response.json()).system?.startsWith('CancerPrognosis')) return
  }
  throw new Error('无法启动本地生产服务，请检查端口或指定 BASE_URL')
}

// Use the same 30 sample identifiers in all three matrices. Metadata is separate from features.
function matrix(name, count, prefix, expression = false) {
  const delimiter = name.endsWith('.tsv') ? '\t' : ','
  const genes = ['TP53', 'BRCA1', 'EGFR', 'FGFR3', 'PIK3CA', 'RB1']
  const features = Array.from({ length: count }, (_, index) =>
    (expression && genes[index]) || prefix + String(index + 1).padStart(3, '0'))
  const header = ['sample_id', ...features, ...(expression ? ['survival_time', 'event'] : [])]
  const rows = Array.from({ length: 30 }, (_, row) => {
    const values = features.map((_, col) => {
      const value = ((row + 13) * (col + 7) * 37 % 997) / 997
      if (expression) return (value * 12).toFixed(3)
      return prefix === 'CNV_' ? Math.round(value * 4) - 2 : value.toFixed(4)
    })
    return [`BLCA-${String(row + 1).padStart(3, '0')}`, ...values, ...(expression ? [180 + row * 85, row % 3 ? 1 : 0] : [])]
  })
  const buffer = Buffer.from([header, ...rows].map((row) => row.join(delimiter)).join('\n'))
  return { name, buffer, mimeType: delimiter === ',' ? 'text/csv' : 'text/tab-separated-values' }
}

const inputs = [
  matrix('BLCA_expression.csv', 96, 'GENE_', true),
  matrix('BLCA_methylation.tsv', 128, 'cg00000'),
  matrix('BLCA_CNV.csv', 64, 'CNV_'),
]

async function renderFramework() {
  const page = await browser.newPage({ viewport: { width: 3200, height: 1800 }, deviceScaleFactor: 1 })
  await page.goto(pathToFileURL(path.join(output, 'fig5-2_system_framework.svg')).href)
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: path.join(staging, 'fig5-2_system_framework.png') })
  await page.close()
}

async function capture(viewport, save) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1, locale: 'zh-CN' })
  const page = await context.newPage()
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()) })
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(`${response.status()} ${new URL(response.url()).pathname}`)
  })
  const tab = (name) => page.getByRole('tab', { name, exact: true })
  const button = (name) => page.getByRole('button', { name, exact: true })

  async function shot(name, { center = 'main', crop, overview = false } = {}) {
    await page.mouse.move(1, 1)
    await page.evaluate(() => { window.scrollTo(0, 0) })
    await page.evaluate(() => document.fonts.ready)
    const layout = await page.evaluate((selector) => {
      const target = document.querySelector(selector)
      const box = target.getBoundingClientRect()
      const dialog = target.matches('[role=dialog]')
      const regions = selector === 'main'
        ? document.querySelectorAll('header > div, main, [role=tabpanel]:not([hidden]), footer > div')
        : [target]
      const offsets = [...regions].map((el) => {
        const rect = el.getBoundingClientRect()
        return Math.abs(rect.left + rect.width / 2 - innerWidth / 2)
      })
      const overflow = [...document.querySelectorAll('html, body, main, [role=tabpanel], [role=dialog], table, .overflow-x-auto')]
        .filter((el) => el.scrollWidth > el.clientWidth + 1)
      return {
        dx: Math.max(...offsets),
        dy: Math.abs(box.top + box.height / 2 - innerHeight / 2),
        clipped: dialog && target.scrollHeight > target.clientHeight + 1,
        overflow: overflow.map((el) => [el.tagName, el.scrollWidth, el.clientWidth]),
        excluded: document.body.innerText.match(/模拟|演示|测试|展示版|示例/)?.[0],
        indicator: !!document.querySelector('nextjs-portal')?.shadowRoot?.querySelector('[data-nextjs-dialog-overlay], [data-nextjs-dev-tools-button]'),
      }
    }, center)
    assert.ok(layout.dx < 1 && (center === 'main' || layout.dy < 1), `${name} 未居中 ${JSON.stringify(layout)}`)
    assert.deepEqual(layout.overflow, [], `${name} 横向溢出`)
    assert.ok(!layout.excluded && !layout.indicator, `${name} 页面含多余文案或开发指示器`)
    assert.ok(!layout.clipped, `${name} 报告未完整显示`)
    if (!save || !name) return
    let clip
    if (crop) {
      const { x, y, width, height } = await crop.boundingBox()
      clip = overview
        ? { x: 0, y: 0, width: viewport.width, height: Math.floor(y - 6) }
        : { x: x - 14, y: y - 14, width: width + 28, height: height + 28 }
    }
    await page.screenshot({ path: path.join(staging, `${name}.png`), animations: 'disabled', fullPage: center !== '#report-preview', clip })
  }

  await page.goto(baseURL)
  await page.locator('#username').waitFor()
  await shot('fig5-9_login', { center: 'main > div' })
  await page.locator('#username').fill('admin')
  await page.locator('#password').fill(CREDENTIALS.admin.password)
  await button('登录系统').click()
  const table = page.locator('#dataset-table')
  await table.waitFor()
  assert.equal(await table.locator('tbody tr').count(), 8)
  await shot('fig5-3_system_overview', { crop: table, overview: true })
  await shot('fig5-4_dataset_table', { crop: table })

  for (const model of ['DTAESurv', 'SCRSurv']) {
    const single = model === 'DTAESurv'
    await tab(`${model} 预测`).click()
    const files = page.locator('input[type=file]')
    const counts = single ? [96] : [96, 128, 64]
    for (const [index, count] of counts.entries()) {
      await files.nth(index).setInputFiles(inputs[index])
      await page.getByText(`解析成功：30 个样本 / ${count} 个特征`, { exact: true }).waitFor()
    }
    if (!single) await page.getByText(/三组学解析完成/).waitFor()
    await shot(single ? 'fig5-5_dtaesurv_main' : 'fig5-7_scrsurv_main')

    // Keep the uploaded files selected. Changing the example dataset would clear them.
    await button('开始预测').click()
    if (single) {
      await page.getByRole('status').filter({ hasText: '特征子空间构建' }).waitFor()
      await shot('fig5-12_progress')
    }
    const result = page.getByRole('region', { name: `${model} 结果总览` })
    await verifyCharts(result, single)
    await shot(single ? 'fig5-6_dtaesurv_results' : 'fig5-8_scrsurv_results', { crop: result })

    await button('PDF 报告预览').click()
    const report = page.getByRole('dialog')
    await verifyCharts(report, single)
    await report.evaluate(async (el) => Promise.all(el.getAnimations().map((animation) => animation.finished)))
    await shot(single ? null : 'fig5-13_pdf_report', { center: '#report-preview' })
    if (save) {
      await page.emulateMedia({ media: 'print' })
      await verifyCharts(report, single)
      assert.equal(await page.locator('main').isVisible(), false)
      assert.equal(await report.getByText('打印 / 保存 PDF').isVisible(), false)
      const paper = await report.locator('article').boundingBox()
      assert.ok(paper.y >= 0 && Math.abs(paper.x + paper.width / 2 - viewport.width / 2) < 1, '打印时报告位置偏移')
      const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true })
      assert.equal(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length, 1, `${model} 报告应为单页 A4`)
      if (process.env.CHAPTER5_PDF_DIR) {
        fs.mkdirSync(process.env.CHAPTER5_PDF_DIR, { recursive: true })
        fs.writeFileSync(path.join(process.env.CHAPTER5_PDF_DIR, `${model}.pdf`), pdf)
      }
      await page.emulateMedia({ media: 'screen' })
    }
    await button('关闭').click()
  }

  await tab('用户管理').click()
  await page.getByRole('table').waitFor()
  await shot('fig5-10_user_management')
  await tab('任务记录').click()
  await page.getByPlaceholder('搜索任务或数据集').waitFor()
  await shot('fig5-11_task_history')
  await context.close()
  console.log(`${viewport.width}×${viewport.height} 布局、上传计数、两组 KM 曲线及指标检查通过`)
}

async function verifyCharts(container, single) {
  await container.locator('path.recharts-line-curve').nth(1).waitFor()
  const metrics = container.locator('[data-metrics] > div')
  assert.equal(await metrics.count(), 4)
  const values = await metrics.locator('p:nth-child(2)').allTextContents()
  assert.deepEqual(values, single ? ['0.6748', '0.7358', '15', '15'] : ['0.685', '0.734', '15', '15'])
  const charts = container.locator('.recharts-wrapper > svg.recharts-surface, svg[data-summary]')
  await charts.nth(3).waitFor()
  assert.equal(await charts.count(), 4)
  const paths = await container.locator('path.recharts-line-curve').evaluateAll((lines) =>
    lines.map((line) => ({ color: line.getAttribute('stroke'), height: line.getBBox().height })))
  assert.deepEqual(paths.map(({ color }) => color), ['#dc2626', '#059669'])
  assert.ok(paths.every(({ height }) => height > 40), 'KM 曲线未完整绘制')
}

try {
  await startServer()
  const executablePath = process.env.CHROMIUM_PATH
  const useEdge = !executablePath && process.platform === 'win32' && !fs.existsSync(chromium.executablePath())
  browser = await chromium.launch({ headless: true, executablePath, channel: useEdge ? 'msedge' : undefined })
  await renderFramework()
  await capture({ width: 1920, height: 1080 }, true)
  await capture({ width: 1440, height: 900 }, false)
  assert.deepEqual(errors, [], '浏览器控制台、运行时或网络错误')
  const figures = fs.readdirSync(staging)
  assert.equal(figures.length, 12)
  for (const file of figures) fs.copyFileSync(path.join(staging, file), path.join(output, file))
  console.log('已更新图 5-2 至图 5-13，共 12 张 PNG。浏览器错误数为 0。')
} finally {
  await browser?.close()
  server?.kill()
  fs.rmSync(staging, { recursive: true, force: true })
}
