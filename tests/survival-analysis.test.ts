import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { alignSurvivalCurves } from '../src/components/charts/SurvivalChart'
import { computeKaplanMeier, generatePrediction, riskMedian, toPatientCsv } from '../src/lib/survival-analysis'

test('同日事件与删失共用事件前风险集，末次删失仅延长随访', () => {
  const curve = computeKaplanMeier([5, 2, 2, 2, 7], [1, 0, 1, 1, 0])
  assert.deepEqual(curve, [
    { time: 0, survival: 1 },
    { time: 2, survival: 0.6 },
    { time: 5, survival: 0.3 },
    { time: 7, survival: 0.3 },
  ])
})

test('全组删失时保留从起点到最后随访日的水平线', () => {
  const curve = computeKaplanMeier([8, 2, 8], [0, 0, 0])
  assert.deepEqual(curve, [
    { time: 0, survival: 1 },
    { time: 8, survival: 1 },
  ])
})

test('按随访时间阶梯插值，空组和超出随访期的值留空', () => {
  const high = computeKaplanMeier([2, 6], [1, 1])
  const low = computeKaplanMeier([4, 6, 8, 8], [1, 1, 0, 0])
  assert.deepEqual(alignSurvivalCurves(high, low), [
    { time: 0, highRisk: 1, lowRisk: 1 },
    { time: 2, highRisk: 0.5, lowRisk: 1 },
    { time: 4, highRisk: 0.5, lowRisk: 0.75 },
    { time: 6, highRisk: 0, lowRisk: 0.5 },
    { time: 8, highRisk: null, lowRisk: 0.5 },
  ])
  assert.ok(alignSurvivalCurves([], low).every((p) => p.highRisk === null))
})

for (const [model, cindex, auc, threeYearSurvival] of [
  ['DTAESurv', 0.6748, 0.7358, [0.3333, 0.8571]],
  ['SCRSurv', 0.685, 0.734, [0.3657, 0.9286]],
] as const) {
  test(`${model} 的 BLCA 合成队列可复现，按风险分层且保留基准指标`, () => {
    const result = generatePrediction('BLCA', model, 30)
    assert.deepEqual(result, generatePrediction('BLCA', model, 30))
    assert.deepEqual([result.cindex, result.auc], [cindex, auc])

    const median = riskMedian(result.riskScores)
    assert.equal(result.riskScores.filter((r) => r > median).length, 15)
    assert.equal(toPatientCsv(result).match(/高风险/g)?.length, 15)
    const { highRiskSurvival: high, lowRiskSurvival: low } = result
    const highMedian = high.find((p) => p.survival <= 0.5)
    const lowMedian = low.find((p) => p.survival <= 0.5)
    assert.ok(highMedian && lowMedian && highMedian.time < lowMedian.time)

    // 校验图表共用时间轴上的三年生存率，避免按点序号合并导致两组错位。
    const atThreeYears = alignSurvivalCurves(high, low).findLast((p) => p.time <= 3 * 365)
    assert.deepEqual([atThreeYears?.highRisk, atThreeYears?.lowRisk], threeYearSurvival)
  })
}

test('未提供生存信息时不展示基准指标或 KM 曲线', () => {
  const result = generatePrediction('BLCA', 'SCRSurv', 30, { hasSurvivalInfo: false })
  assert.deepEqual([result.cindex, result.auc], [null, null])
  assert.deepEqual([result.highRiskSurvival, result.lowRiskSurvival], [[], []])
})
