import { readFileSync, writeFileSync } from 'node:fs'
import { classify, decode, scene, detect, iou } from '../public/vision.mjs'
const { train, test } = JSON.parse(readFileSync('public/digits.json'))
let correct = 0,
  errors = [],
  tp = 0,
  fp = 0,
  fn = 0
for (const [i, s] of test.entries()) {
  if (classify(decode(s), train).label === +s[0]) correct++
  else errors.push(i)
}
for (let seed = 0; seed < 150; seed++) {
  const { pixels, truth } = scene(test, seed)
  for (const b of detect(pixels, train).boxes) {
    const idx = truth.findIndex((t) => b.label === t.label && iou(b, t) >= 0.5)
    if (idx < 0) fp++
    else {
      tp++
      truth.splice(idx, 1)
    }
  }
  fn += truth.length
}
const report = { correct, errors, tp, fp, fn, precision: tp / (tp + fp), recall: tp / (tp + fn) }
console.log(report)
writeFileSync('public/report.json', JSON.stringify(report))
