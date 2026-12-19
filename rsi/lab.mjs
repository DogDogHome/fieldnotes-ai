const $ = (s) => document.querySelector(s)
const repo = 'https://github.com/MrYakBuilds/fieldnotes-ai'
const get = async (path) => {
  const response = await fetch(path)
  if (!response.ok) throw Error('Missing replay')
  return response.json()
}
let d, orders
let en = localStorage.lang === 'en',
  mode = 'adaptive',
  index = 1,
  split = 'test',
  selected = 1
const t = (zh, eng) => (en ? eng : zh)
const name = (key) =>
  ({ seed: t('原始', 'Seed'), adaptive: t('自适应', 'Adaptive'), random: t('随机顺序', 'Shuffled') })[key]
const esc = (x) => String(x).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const btn = (action, value, pressed, text, cls = '') =>
  `<button data-action="${action}" data-value="${value}" aria-pressed="${pressed}" class="${cls}">${text}</button>`
const reason = (key) =>
  ({
    accept: t('保留', 'Keep'),
    precision_guard: t('误放增加', 'More false approvals'),
    no_gain: t('无提升', 'No gain'),
  })[key]
const prediction = (v) => (v === 'Y' ? t('支持', 'Yes') : t('不支持', 'No'))
function render() {
  $('#lang').textContent = t('EN', '中文')
  document.documentElement.lang = t('zh-CN', 'en')
  const method = d.methods[mode],
    r = method.rounds[index],
    out = d.final[split],
    rows = d.cases[split],
    row = rows[selected]
  const verdict = r.decision === 'accept'
  const scores = Object.entries(d.final.test)
    .map(
      ([k, v]) =>
        `<div class="score ${k}"><span>${name(k)}</span><div class="track"><i></i></div><b>${v.correct}/${v.n}</b></div>`,
    )
    .join('')
  const lines = [d.seed, ...r.parent.map((k) => d.edits[k])].join('\n')
  const feedback = Object.entries(r.feedback)
    .map(([key, v]) => key + ' × ' + v)
    .join(' · ')
  const traces = method.rounds
    .map((round, i) =>
      btn(
        'step',
        i,
        index === i,
        `<small>${i + 1} · ${round.decision === 'accept' ? '✓' : '×'}</small><b>${round.result.correct}/16</b><small class="why ${round.decision === 'accept' ? 'good' : 'bad'}">${reason(round.decision)}</small>`,
      ),
    )
    .join('')
  const cells = rows
    .map((x, i) => {
      const miss = out.adaptive.predictions[i] !== x.label
      return btn('case', i, selected === i, (miss ? '× ' : '✓ ') + (i + 1), miss ? 'err' : '')
    })
    .join('')
  const orderRows = orders
    .filter((x) => x.method === 'adaptive')
    .map((a) => {
      const b = orders.find((x) => x.method === 'random' && x.order === a.order)
      return `<tr><td>${a.order}</td><td>${a.test.correct} / 24</td><td>${b.test.correct} / 24</td><td>${a.test.false_yes} / ${b.test.false_yes}</td></tr>`
    })
    .join('')
  const wins = orders.filter(
    (a) =>
      a.method === 'adaptive' &&
      a.test.correct > orders.find((b) => b.method === 'random' && a.order === b.order).test.correct,
  ).length
  $('#lab').innerHTML = `<div class="hero"><div>
    <div class="eyebrow">PROMPT LAB　/　${t('离线实验回放', 'OFFLINE REPLAY')}</div>
    <h1>${t('改了五轮提示词，<br>比随机挑选更好吗？', 'Five edits. Can feedback beat random search?')}</h1>
    <p>${t('让同一个小模型核对证据，再根据错题选择一条新指令。主实验中，自适应方法在留出集上比随机对照少答对一题，还误放了两条数字错误。', 'A small model checks claims and edits its own instructions. On the first held-out run, adaptive search trailed shuffled edits by one answer and approved two incorrect numbers.')}</p></div>
    <div class="scores"><small>${t('留出集 · 答对题数', 'HELD OUT · CORRECT CLAIM DECISIONS')}</small>${scores}
    <p class="note">${t('原始提示词对 24 题全部回答“不支持”。同一段证据配一真一假两条主张。', 'The seed said no to every test item. Each passage has one supported and one unsupported claim.')}</p></div></div>
    <section><div class="bar"><h2>01　${t('哪些改动被保留？', 'Which edits survived?')}</h2><div class="tabs">${['adaptive', 'random'].map((k) => btn('mode', k, mode === k, name(k))).join('')}</div></div>
    <p>${t('每轮只增一条指令。验证集起点 9/16。只有正确数增加且误放数不增加，下一轮才继承这次修改。点击轮次查看详情。', 'Start at 9/16 on validation. Inherit one new clause only if correct decisions increase without more false approvals. Select a round to inspect it.')}</p>
    <div class="steps">${traces}</div>
    <div class="detail" aria-live="polite"><div><strong>${t('继承的提示词', 'Inherited prompt')}</strong><pre>${esc(lines)}</pre></div>
    <div><strong>${t('第', 'Round ')}${index + 1}${t(' 轮', '')} · ${verdict ? t('保留', 'Kept') : t('回滚', 'Reverted')} · ${reason(r.decision)}</strong><pre id="edit">+ ${esc(d.edits[r.edit])}</pre>
    <p class="note">${t('误放', 'False approvals')} ${r.result.false_yes} / 8</p>
    <small>${mode === 'adaptive' ? t('训练错题 · 类型与期望标签', 'Fit errors · type and desired label') : t('固定种子打乱规则顺序，无错题反馈', 'Seeded shuffle without feedback')}</small><pre>${esc(feedback)}</pre></div></div></section>
    <section><div class="bar"><h2>02　${t('逐题检查', 'Inspect the predictions')}</h2><div class="tabs">${btn('split', 'test', split === 'test', t('留出集', 'Holdout'))}${btn('split', 'transfer', split === 'transfer', t('Scout 迁移', 'Scout transfer'))}</div></div>
    <p class="note">${t('符号表示自适应最终版的对错。选择题号，对照原文和三种判断。', 'Symbols show final adaptive results. Choose an item to compare predictions.')}　✓ ${out.adaptive.correct}　× ${rows.length - out.adaptive.correct}</p><div class="cases">${cells}</div>
    <div class="panel" aria-live="polite"><small>${t('证据', 'EVIDENCE')} · ${esc(row.family)}</small><blockquote>${esc(row.evidence)}</blockquote><small>${t('待核对的主张', 'CLAIM')}</small><blockquote>${esc(row.claim)}</blockquote>
    <div class="bottom"><b>${t('标注', 'Label')} · ${prediction(row.label)}</b>${Object.entries(out)
      .map(
        ([key, v]) =>
          `<span class="${v.predictions[selected] === row.label ? 'good' : 'bad'}">${name(key)} · ${prediction(v.predictions[selected])}</span>`,
      )
      .join('')}</div></div></section>
    <section><div class="bar"><h2>03　${t('换个顺序呢？', 'What if the order changes?')}</h2><b>${t('自适应胜出', 'Adaptive wins')} ${wins}/5</b></div>
    <p>${t('看到主结果后，额外改变五次规则展示和随机抽取顺序。沿用原有样本和验收标准，只观察波动，不重新选优。', 'After the main run, we varied both menu and shuffle order five times. Same cases and gate. No reselection. These are sensitivity checks, not new independent tests.')}</p>
    <table><thead><tr><th>${t('种子', 'Seed')}</th><th>${name('adaptive')}</th><th>${name('random')}</th><th>${t('误放 · 自适应 / 随机', 'False Y · A / R')}</th></tr></thead><tbody>${orderRows}</tbody></table></section>
    <section><h2>${t('实验边界', 'Scope')}</h2><p>${t('同一冻结模型从十条预写规则中选择修改。标签和评测器固定，未改权重或执行生成代码。两组各测试五个候选，自适应组另有反馈和选择开销。64 条自编判断共享 32 段证据，样本很小。Scout 迁移题改编自公开项目记录。结果不能外推到线上报告，也没有改动 Scout 的在线提示词。', 'The same frozen model chooses among ten fixed clauses. No weight updates, generated code execution or grader edits. Each arm tests five candidates. Feedback adds inference cost. The 64 authored decisions share 32 passages, including Scout project facts. No production prompt changed. This small test cannot establish general performance.')}</p>
    <p class="details mono">${esc(d.model)}　/　${d.calls} calls　/　${d.tokens} tokens　/　${d.seconds}s</p>
    <p><a class="source" href="${repo}/blob/main/docs/research-2026-h2.md">${t('下半年论文与设计取舍', 'Research notes ↗')}</a>　<a class="source" href="${repo}/tree/main/rsi">${t('复现实验', 'Reproduce ↗')}</a></p></section>`
  const results = Object.values(d.final.test)
  document.querySelectorAll('.track i').forEach((bar, i) => {
    bar.style.width = (100 * results[i].correct) / results[i].n + '%'
  })
}
$('#lab').addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (!b) return
  const { action, value } = b.dataset
  if (action === 'step') index = Number(value)
  if (action === 'mode') mode = value
  if (action === 'case') selected = Number(value)
  if (action === 'split') {
    split = value
    selected = d.cases[split].findIndex((row, i) => row.label !== d.final[split].adaptive.predictions[i])
    if (selected < 0) selected = 0
  }
  render()
  document.querySelector(`[data-action="${action}"][data-value="${value}"]`)?.focus({ preventScroll: true })
})
try {
  ;[d, orders] = await Promise.all([get('./run.json'), get('./orders.json')])
  render()
  $('#lang').onclick = () => {
    en = !en
    localStorage.lang = en ? 'en' : 'zh'
    render()
  }
} catch {
  $('#lab').textContent = '无法读取实验记录，请刷新。 / Could not load the experiment. Please reload.'
}
