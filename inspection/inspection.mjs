let en = localStorage.lang === 'en',
  selected = 1
const t = (zh, english) => (en ? english : zh)
const lab = document.getElementById('lab'),
  lang = document.getElementById('lang')
const rows = [
  [38, 16],
  [79, 9],
  [118, 7],
]
function render() {
  lang.textContent = t('EN', '中文')
  document.documentElement.lang = t('zh-CN', 'en')
  lab.innerHTML = `<div class="hero"><div><div class="eyebrow">VISION　/　KOLEKTORSDD</div>
 <h1>${t('多复核 39 张图，<br>能多找到几处缺陷？', 'What do 39 extra reviews catch?')}</h1>
 <p>${t('50 个工件，399 张照片，其中 52 张能看到缺陷。按模型分数从高到低复核，比较不同预算下的漏检情况。', '399 views of 50 parts. Defects are visible in 52 images. Compare the missed views when reviewers take the top scores first.')}</p></div>
 <div class="scores"><small>${t('复核预算 · 缺陷图召回率', 'REVIEW BUDGET · DEFECT RECALL')}</small>
 ${rows.map((r, i) => `<div class="score adaptive"><button data-i="${i}">${(i + 1) * 10}%</button><div class="track"><i></i></div><b>${(((52 - r[1]) / 52) * 100).toFixed(1)}%</b></div>`).join('')}</div></div>
 <section><div class="bar"><h2>${t('52 张缺陷图的去向', 'Which defect views made the queue?')}</h2><div id="total" aria-live="polite"></div></div>
 <div class="cases" id="dots" aria-hidden="true"></div><p id="desc"></p></section>
 <section><h2>${t('为什么不能直接自动放行？', 'Why keep an inspector in the loop?')}</h2>
 <p>${t('从 20% 提到 30%，多复核 39 张，只多找到 2 张缺陷图。剩余 7 张未进入队列，后续大模型也看不到。下一轮应在相同预算下比较纯排序和保留抽检名额的方案。', 'Going from 20% to 30% finds two additional defect images. Seven still never reach downstream review. Compare score-only routing with a reserved random audit sample at the same budget next.')}</p>
 <p class="details">${t('各视图由多尺度局部对比度和极端随机树评分。按工件做官方三折验证，各折独立取整，平均精度 AP 的三折均值为 0.857。样本来自有缺陷的工件，某个视角没有缺陷不代表工件合格。不能用本实验估计良品误拦率。', 'Multi-scale local contrast features and Extra Trees. Official three folds grouped by part, budgets floored per fold. Mean AP 0.857. All parts are defective. Clean-looking views cannot establish a false rejection rate for good parts.')}</p>
 <p class="details"><a class="source" href="https://github.com/MrYakBuilds/fieldnotes-ai/blob/main/vision/inspection.py">${t('查看基线代码', 'Baseline code')} ↗</a> · Tabernik et al. · ${t('非商业研究，仅展示统计结果', 'Noncommercial study, aggregate results only')}</p></section>`
  lab.querySelectorAll('.track i').forEach((bar, i) => {
    bar.style.width = (100 * (52 - rows[i][1])) / 52 + '%'
  })
  update()
}
function update() {
  const [n, miss] = rows[selected]
  for (const b of lab.querySelectorAll('button'))
    b.setAttribute('aria-pressed', Number(b.dataset.i) === selected)
  document.getElementById('total').textContent = t(
    '复核 ' + n + ' 张，漏掉 ' + miss + ' 张缺陷图',
    n + ' reviewed · ' + miss + ' defects missed',
  )
  document.getElementById('dots').innerHTML = Array.from(
    { length: 52 },
    (_, i) => `<span class="${i < 52 - miss ? 'seen' : 'missed'}"></span>`,
  ).join('')
  document.getElementById('desc').textContent = t(
    '绿色为入选的 ' + (52 - miss) + ' 张缺陷图，橙色为漏检。',
    'Green marks ' + (52 - miss) + ' selected defect views. Orange marks misses.',
  )
}
lab.onclick = (e) => {
  if (e.target.dataset.i !== undefined) {
    selected = Number(e.target.dataset.i)
    update()
  }
}
lang.onclick = () => {
  en = !en
  localStorage.lang = en ? 'en' : 'zh'
  render()
}
render()
