// Same 8x8 representation for browser inference and the detector.
export const decode = (s) => [...s.slice(1)].map((x) => parseInt(x, 17))
export function classify(pixels, train) {
  const near = train
    .map((row) => {
      let d = 0
      for (let i = 0; i < 64; i++) d += (pixels[i] - parseInt(row[i + 1], 17)) ** 2
      return { label: +row[0], d, row }
    })
    .sort((a, b) => a.d - b.d)
    .slice(0, 5)
  const votes = Array(10).fill(0)
  for (const { label } of near) votes[label]++
  return { label: votes.indexOf(Math.max(...votes)), votes, near }
}
export function iou(a, b) {
  const w = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x))
  const h = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))
  return (w * h) / (a.w * a.h + b.w * b.h - w * h)
}
export function nms(boxes, threshold) {
  const keep = []
  for (const b of [...boxes].sort((a, b) => b.score - a.score))
    if (!keep.some((k) => iou(k, b) > threshold)) keep.push(b)
  return keep
}
export function scene(test, seed) {
  const pixels = Array(48 * 16).fill(0),
    truth = []
  for (let j = 0; j < 3; j++) {
    const s = test[(seed * 3 + j) % test.length],
      x = 3 + 16 * j + ((seed + j) % 3),
      y = 2 + ((seed * 5 + j) % 5)
    decode(s).forEach((p, i) => {
      pixels[x + (i % 8) + 48 * (y + Math.floor(i / 8))] = p
    })
    truth.push({ x, y, w: 8, h: 8, label: +s[0] })
  }
  return { pixels, truth }
}
// Scan without using ground truth. Rank windows by ink captured and edge contrast.
export function detect(pixels, train, threshold = 0.35, checkEdges = true) {
  const candidates = []
  for (let y = 0; y <= 8; y++)
    for (let x = 0; x <= 40; x++) {
      let ink = 0,
        edge = 0
      for (let r = 0; r < 8; r++)
        for (let c = 0; c < 8; c++) {
          const v = pixels[(y + r) * 48 + x + c]
          ink += v
          if (c === 0 || c === 7) edge += v
        }
      // Reject truncated glyphs when an adjacent row or column still contains ink.
      let spill = 0
      for (let k = 0; k < 8; k++) {
        if (y > 0) spill += pixels[(y - 1) * 48 + x + k]
        if (y < 8) spill += pixels[(y + 8) * 48 + x + k]
        if (x > 0) spill += pixels[(y + k) * 48 + x - 1]
        if (x < 40) spill += pixels[(y + k) * 48 + x + 8]
      }
      if (ink > 150 && (!checkEdges || spill < 25))
        candidates.push({ x, y, w: 8, h: 8, score: ink - edge * 1.5 })
    }
  const boxes = nms(candidates, threshold)
    .filter((b) => b.score > 170)
    .map((b) => {
      const patch = Array.from(
        { length: 64 },
        (_, i) => pixels[(b.y + Math.floor(i / 8)) * 48 + b.x + (i % 8)],
      )
      return { ...b, label: classify(patch, train).label }
    })
  return { boxes, count: candidates.length }
}
