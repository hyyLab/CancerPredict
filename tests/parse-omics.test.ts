import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { parseOmicsFile } from '../src/lib/parse-omics'

test('CSV 计数排除 sample_id 和生存信息，表头预览不限制特征数', async () => {
  const genes = Array.from({ length: 96 }, (_, i) => `G${i + 1}`)
  const header = ['sample_id', ...genes, 'survival_time', 'event'].join(',')
  const rows = Array.from({ length: 30 }, (_, i) =>
    [`P${i + 1}`, ...genes.map(() => 0.5), 12 + i, i % 2].join(',')
  )
  const file = new File([[header, ...rows, ''].join('\r\n')], 'expression.csv')
  const parsed = await parseOmicsFile(file)
  assert.equal(parsed.rowCount, 30)
  assert.equal(parsed.sampleCount, 30)
  assert.equal(parsed.columnCount, 99)
  assert.equal(parsed.featureCount, 96)
  assert.equal(parsed.hasSurvivalInfo, true)
})

test('TSV 忽略空白行并排除带引号或大小写不一的标识列', async () => {
  const file = new File(['\uFEFF"Sample_ID"\tTP53\tBRCA1\nP1\t2\t3\n \nP2\t1\t0\n'], 'genes.tsv')
  const parsed = await parseOmicsFile(file)
  assert.equal(parsed.sampleCount, 2)
  assert.equal(parsed.featureCount, 2)
  assert.equal(parsed.hasSurvivalInfo, false)
})

test('只有时间或结局列时不算完整生存信息，也不算特征', async () => {
  for (const field of ['os_time', 'os_status']) {
    const file = new File([`patient_id,TP53,${field}\nP1,0.8,1`], 'genes.csv')
    const parsed = await parseOmicsFile(file)
    assert.equal(parsed.featureCount, 1)
    assert.equal(parsed.hasSurvivalInfo, false)
  }
})

test('拒绝只有标识和生存信息的文件', async () => {
  const file = new File(['sample_id,time,status\nP1,12,1'], 'clinical.csv')
  await assert.rejects(parseOmicsFile(file), /未检测到组学特征列/)
})
