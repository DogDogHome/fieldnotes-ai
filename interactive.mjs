import { classify, iou } from './vision.mjs'
const el = (tag, text = '') => {
  const n = document.createElement(tag)
  n.textContent = text
  return n
}
export function extras(lab, i, t, { train, metrics }) {
  if (i === 3) {
    const base = el('input'),
      truth = el('input'),
      label = el('label'),
      gt = el('label'),
      result = el('div')
    base.type = truth.type = 'checkbox'
    base.id = 'baseline'
    label.append(base, t(' 原始方案（关闭边缘过滤）', ' Baseline (no edge filter)'))
    gt.append(truth, t(' 显示标注框', ' Show ground truth'))
    result.className = 'results'
    lab.append(
      label,
      el('br'),
      gt,
      result,
      el(
        'small',
        t(
          '绿色为预测，橙色为真实标注。改变阈值可检查这一帧的误报和漏检。',
          'Green = prediction, orange = target. Inspect errors as the threshold changes.',
        ),
      ),
    )
    const draw = () => lab.dispatchEvent(new Event('redraw'))
    base.onchange = truth.onchange = draw
    lab.addEventListener('results', ({ detail: { sample, r } }) => {
      const ctx = lab.querySelector('canvas').getContext('2d')
      if (truth.checked) {
        ctx.save()
        ctx.setLineDash([8, 5])
        ctx.strokeStyle = '#ff9e61'
        ctx.lineWidth = 4
        sample.truth.forEach((b) => ctx.strokeRect(b.x * 16, b.y * 16, b.w * 16, b.h * 16))
        ctx.restore()
      }
      const left = [...sample.truth]
      let tp = 0
      for (const b of r.boxes) {
        const k = left.findIndex((a) => a.label === b.label && iou(a, b) >= 0.5)
        if (k >= 0) {
          tp++
          left.splice(k, 1)
        }
      }
      result.textContent =
        t('正确 ', 'TP ') +
        tp +
        t('　误报 ', ' · FP ') +
        (r.boxes.length - tp) +
        t('　漏检 ', ' · FN ') +
        left.length
    })
    draw()
    return
  }
  const board = el('canvas'),
    clear = el('button', t('清空', 'Clear')),
    result = el('div')
  board.className = 'pad'
  board.width = board.height = 224
  board.setAttribute('aria-label', t('手写数字画布', 'Draw a digit'))
  lab.append(
    el('h3', t('自己写一个数字', 'Draw a digit')),
    el(
      'p',
      t(
        '在方格内写 0–9，松手后在浏览器中预测。笔迹不会上传。',
        'Draw 0–9. Prediction runs locally when you lift the pen.',
      ),
    ),
    board,
    clear,
    result,
  )
  const ctx = board.getContext('2d', { willReadFrequently: true })
  ctx.strokeStyle = 'white'
  ctx.lineWidth = 22
  ctx.lineJoin = ctx.lineCap = 'round'
  const xy = (e) => {
    const r = board.getBoundingClientRect()
    return [((e.clientX - r.x) * 224) / r.width, ((e.clientY - r.y) * 224) / r.height]
  }
  board.onpointerdown = (e) => {
    board.setPointerCapture(e.pointerId)
    ctx.beginPath()
    ctx.moveTo(...xy(e))
  }
  board.onpointermove = (e) => {
    if (board.hasPointerCapture(e.pointerId)) {
      ctx.lineTo(...xy(e))
      ctx.stroke()
    }
  }
  clear.onclick = () => {
    ctx.clearRect(0, 0, 224, 224)
    result.replaceChildren()
  }
  board.onlostpointercapture = () => {
    const a = ctx.getImageData(0, 0, 224, 224).data
    let x0 = 224,
      y0 = 224,
      x1 = 0,
      y1 = 0
    for (let j = 0; j < 224 * 224; j++)
      if (a[j * 4 + 3] > 50) {
        const x = j % 224,
          y = Math.floor(j / 224)
        x0 = Math.min(x0, x)
        x1 = Math.max(x1, x)
        y0 = Math.min(y0, y)
        y1 = Math.max(y1, y)
      }
    if (x1 < x0) return
    const scaled = el('canvas')
    scaled.width = scaled.height = 64
    const w = Math.min(53, Math.max(17, (62 * (x1 - x0 + 1)) / (y1 - y0 + 1)))
    const sc = scaled.getContext('2d')
    sc.drawImage(board, x0, y0, x1 - x0 + 1, y1 - y0 + 1, (64 - w) / 2, 1, w, 62)
    const values = Array(64).fill(0),
      bitmap = sc.getImageData(0, 0, 64, 64).data
    for (let j = 0; j < 4096; j++)
      values[Math.floor(j / 512) * 8 + Math.floor((j % 64) / 8)] += bitmap[j * 4 + 3] / 1020
    const r = classify(values, train)
    const summary = el(
      'div',
      t('预测 ', 'Prediction ') +
        r.label +
        t(' · 近邻票 ', ' · Votes ') +
        r.near.map((n) => n.label).join(' / '),
    )
    summary.className = 'results'
    result.replaceChildren(
      summary,
      el(
        'small',
        t(
          '手写板和评测集的笔迹分布不同，可能识别错误。',
          'Handwriting here may differ from the evaluation distribution.',
        ),
      ),
    )
  }
  const table = el('details')
  table.append(el('summary', t('查看留出集错例分布', 'Inspect held-out errors')))
  metrics.matrix.forEach((row, i) =>
    row.forEach((n, j) => {
      if (n && i !== j) table.append(el('div', i + ' → ' + j + '  × ' + n))
    }),
  )
  lab.append(table)
}
