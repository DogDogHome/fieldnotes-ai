const $ = (s) => document.querySelector(s)
const en = localStorage.lang === 'en'
const t = (zh, english) => (en ? english : zh)
const language = t('zh', 'en')
document.documentElement.lang = t('zh-CN', 'en')
const input = $('textarea'),
  submit = $('.action')
const el = (tag, text, cls) => {
  const n = document.createElement(tag)
  if (text !== undefined) n.textContent = text
  if (cls) n.className = cls
  return n
}
let report,
  question,
  active = false,
  history = [],
  sample = false
const stages = {
  plan: t('界定问题', 'Frame the question'),
  search: t('第一次联网检索', 'First search'),
  reflect: t('查找证据缺口', 'Identify the gap'),
  rank: t('二次检索与排序', 'Search again and rank'),
  draft: t('校验引用编号', 'Validate references'),
  done: t('模型复核', 'Review support'),
}
const tabs = {
  sources: t('证据', 'Evidence'),
  trace: t('执行轨迹', 'Trace'),
  eval: t('检索评测', 'Benchmark'),
}
const suggestions = [
  [
    t('混合检索', 'Hybrid retrieval'),
    t('混合检索在什么情况下会输给纯向量检索？', 'When does hybrid retrieval underperform dense retrieval?'),
  ],
  [
    t('Agent 评测', 'Agent evaluation'),
    t('如何衡量多步 Agent 完成任务的可靠性？', 'How can we evaluate the reliability of multi-step agents?'),
  ],
  [
    t('端侧模型', 'On-device AI'),
    t(
      '量化对端侧小语言模型的质量和延迟有什么影响？',
      'How does quantization affect on-device language models?',
    ),
  ],
]
function tab(key) {
  for (const [name, label] of Object.entries(tabs)) {
    const b = $('[data-tab="' + name + '"]')
    b.textContent =
      label + (name === 'sources' && report?.sources?.length ? ' ' + report.sources.length : '')
    b.classList.toggle('active', name === key)
    b.setAttribute('aria-pressed', String(name === key))
    b.onclick = () => tab(name)
    $('#' + name).hidden = key !== name
  }
}
function showSource(id) {
  tab('sources')
  document.querySelectorAll('.source').forEach((e, i) => e.classList.toggle('active', i === id - 1))
  const row = $('.source.active')
  if (row) row.scrollIntoView({ block: 'nearest' })
}
function inspectTab(name) {
  tab(name)
  $('aside').scrollIntoView({ block: 'start' })
}
function sources(docs) {
  const pane = $('#sources')
  pane.replaceChildren()
  docs.forEach((d, i) => {
    const source = el('div', undefined, 'source')
    const url = new URL(d.url)
    if (!['http:', 'https:'].includes(url.protocol)) return
    const a = el('a', d.title + ' ↗')
    a.href = url.href
    a.target = '_blank'
    a.rel = 'noreferrer'
    source.append(
      el('small', '[' + (i + 1) + '] ' + url.hostname),
      a,
      el('p', d.text),
      el(
        'div',
        d.provider + '   ·   E5 #' + (d.dense || '–') + '   /   BM25 #' + (d.lexical || '–'),
        'rank',
      ),
    )
    pane.append(source)
  })
  if (!docs.length) pane.append(el('p', t('等待检索证据…', 'Waiting for evidence…'), 'metric'))
}
function trace(e) {
  const n = el('div', undefined, 'step')
  n.append(el('b', '0' + (history.length + 1) + '   ' + stages[e.stage]))
  if (e.focus || e.gap) n.append(el('p', e.focus || e.gap))
  if (e.reused)
    n.append(
      el(
        'p',
        t('从上轮向量库重新召回 ', 'Retrieved from prior index: ') + e.reused + t(' 个片段', ' passages'),
      ),
    )
  if (e.query) n.append(el('code', e.query))
  if (e.academic && e.academic !== e.query) n.append(el('code', 'OpenAlex · ' + e.academic))
  if (e.providers) {
    n.append(
      el(
        'p',
        Object.entries(e.providers)
          .map(([key, v]) => key + ' · ' + (v ?? t('不可用', 'offline')))
          .join('   /   '),
      ),
    )
    n.append(el('small', e.count + t(' 个累计片段', ' indexed chunks')))
  }
  if (e.stage === 'rank') n.append(el('p', 'Multilingual E5 + BM25 → RRF → ' + t('域名去重', 'domain cap')))
  if (e.stage === 'draft')
    n.append(el('p', e.accepted + ' / ' + e.proposed + t(' 条引用格式有效', ' well-formed claims')))
  if (e.stage === 'done')
    n.append(
      el(
        'p',
        e.retained +
          ' / ' +
          e.proposed +
          t(' 条结论保留 · 同模型独立调用', ' findings kept · separate call, same model'),
      ),
    )
  $('#trace').append(n)
  history.push(e)
  if (active) $('#trace').scrollTop = $('#trace').scrollHeight
}
function finish(r, cached = false) {
  report = r
  $('#stamp').textContent = sample
    ? t('示例回放 · 真实运行', 'REPLAY · REAL RUN')
    : cached
      ? t('本次缓存 · 6 小时', 'CACHED · 6H')
      : t('在线调研 · 已完成', 'LIVE · FINISHED')
  $('#question').textContent = question
  $('#report').replaceChildren()
  const shortcuts = el('div', undefined, 'shortcuts')
  for (const name of ['trace', 'eval']) {
    const jump = el('button', tabs[name] + ' ↗')
    jump.onclick = () => inspectTab(name)
    shortcuts.append(jump)
  }
  $('#report').append(shortcuts)
  if (r.handle) {
    const ask = el('button', t('↳ 基于这份证据继续追问', '↳ Follow up on this evidence'), 'follow')
    ask.onclick = () => {
      parentRun = r.handle
      clearParent.hidden = false
      input.value = ''
      input.oninput()
      input.placeholder = t(
        '输入追问，系统会从上次索引召回资料并再次搜索…',
        'Ask a follow-up using the previous index plus new searches…',
      )
      input.focus()
      $('form').scrollIntoView({ block: 'center' })
    }
    $('#report').append(ask)
  }
  sources(r.sources)
  if (cached && r.events) r.events.forEach(trace)
  trace({ stage: 'done', ...r.metrics })
  tab('sources')
  for (const [i, c] of r.claims.entries()) {
    const block = el('div', undefined, 'finding'),
      p = el('p', c.text + ' ')
    for (const n of c.refs) {
      const b = el('button', '[' + n + ']', 'cite')
      b.onclick = () => showSource(n)
      p.append(b)
    }
    block.append(el('span', '0' + (i + 1), 'index'), p)
    $('#report').append(block)
  }
  if (!r.claims.length)
    $('#report').append(
      el(
        'p',
        t(
          '证据未通过复核，暂不下结论。试试限定时间或研究对象。',
          'Not enough supported evidence. Try narrowing the scope or time range.',
        ),
        'limits',
      ),
    )
  const limits = el('div', undefined, 'limits')
  limits.append(
    el('b', t('证据边界', 'Limits')),
    el('p', r.limits || t('仅依据检索到的摘录。', 'Based only on retrieved excerpts.')),
  )
  $('#report').append(
    limits,
    el(
      'small',
      t(
        '引用链接可回查。模型复核可能出错，重要结论请核对原文。',
        'Automated review is fallible. Check the linked evidence before relying on it.',
      ),
    ),
  )
  if (r.claims.length) {
    const pass = el('button', t('交给 Relay 拆解行动清单 →', 'Make an action plan in Relay →'))
    pass.id = 'relay'
    pass.onclick = () => {
      sessionStorage.scoutHandoff = (question + '\n' + r.claims.map((c) => c.text).join('\n')).slice(0, 980)
      location.href = '../#project-0'
    }
    $('#report').append(pass)
  }
  const m = r.metrics
  $('#stats').replaceChildren()
  for (const [val, name] of [
    [m.chunks, t('索引片段', 'Chunks')],
    [m.domains, t('来源域名', 'Domains')],
    [m.tokens, 'LLM tokens'],
    [m.elapsed + 's', t('运行耗时', 'Elapsed')],
  ]) {
    const box = el('div')
    box.append(el('b', String(val)), el('small', name))
    $('#stats').append(box)
  }
  $('#download').hidden = false
  $('#message').textContent = ''
}
function reset() {
  $('#report').replaceChildren()
  $('#stats').replaceChildren()
  $('#trace').replaceChildren()
  $('#download').hidden = true
  history = []
  report = null
  sources([])
  tab('trace')
  $('#question').textContent = question
}
function markdown() {
  const md = [
    '# ' + question,
    '',
    ...report.claims.map((c) => '- ' + c.text + ' ' + c.refs.map((n) => '[' + n + ']').join(' ')),
    '',
    report.limits,
    '',
    '## ' + tabs.sources,
    ...report.sources.map((s, i) => '[' + (i + 1) + '] ' + s.title + ' — ' + s.url),
    '',
    '## ' + tabs.trace,
    ...history.map((e) => '- ' + stages[e.stage] + ' ' + (e.query || e.gap || '')),
    '',
    'Scout · ' + report.metrics.model + ' · ' + report.metrics.tokens + ' tokens',
  ]
  return md.join('\n').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('](', '] (')
}
$('#download').onclick = () => {
  const a = el('a')
  a.href = URL.createObjectURL(new Blob([markdown()], { type: 'text/markdown' }))
  a.download = 'scout-report.md'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
let parentRun = null
const clearParent = el('button', t('↳ 追问模式 · 退出 ×', '↳ Follow-up · cancel ×'), 'follow')
clearParent.type = 'button'
clearParent.hidden = true
clearParent.onclick = () => {
  parentRun = null
  clearParent.hidden = true
  input.placeholder = t('想研究什么？', 'What would you like to research?')
}
$('form').prepend(clearParent)
if (!sessionStorage.scoutSession)
  sessionStorage.scoutSession = Array.from(crypto.getRandomValues(new Uint8Array(16)), (v) =>
    v.toString(16).padStart(2, '0'),
  ).join('')
async function replay() {
  const data = await fetch('scout-replay/sample-' + language + '.json').then((r) => r.json())
  if (active) return
  clearParent.onclick()
  sample = true
  question = data.question
  reset()
  data.events.forEach(trace)
  finish(data.report)
}
const progress = {
  start: t('正在拆解问题…', 'Planning…'),
  plan: t('正在查找网页和论文…', 'Searching the web and papers…'),
  search: t('正在分析首轮证据…', 'Reviewing initial sources…'),
  reflect: t('正在补充检索并生成向量…', 'Searching again and embedding…'),
  rank: t('正在从证据中提炼结论…', 'Synthesizing evidence…'),
  draft: t('正在逐条复核引用…', 'Reviewing individual claims…'),
}
$('form').onsubmit = async (e) => {
  e.preventDefault()
  if (active) return
  if (input.value.trim().length < 5) {
    $('#message').textContent = t('请至少输入 5 个字符。', 'Please enter at least 5 characters.')
    return
  }
  active = true
  sample = false
  question = input.value.trim()
  const parent = parentRun
  clearParent.onclick()
  reset()
  $('#stamp').textContent = 'SCOUT  /  LIVE'
  $('#message').textContent = progress.start
  submit.disabled = true
  input.disabled = true
  $('#lang').disabled = true
  $('#suggestions')
    .querySelectorAll('button')
    .forEach((b) => (b.disabled = true))
  try {
    const res = await fetch('/api/research', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Scout': '1',
        'X-Scout-Session': sessionStorage.scoutSession,
      },
      body: JSON.stringify({ question: question.replace(/\s+/g, ' '), language, parent }),
      signal: AbortSignal.timeout(125000),
    })
    if (!res.ok) throw Error(String(res.status))
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
    let buf = ''
    for (;;) {
      const part = await reader.read()
      if (part.done) break
      buf += part.value
      const lines = buf.split('\n')
      buf = lines.pop()
      for (const line of lines.filter(Boolean)) {
        const ev = JSON.parse(line)
        if (ev.stage === 'error') throw Error('provider')
        if (ev.stage === 'done') {
          finish(ev.report, ev.cached)
          continue
        }
        if (ev.stage === 'heartbeat') continue
        if (ev.stage !== 'start') trace(ev)
        if (ev.sources) sources(ev.sources)
        $('#message').textContent = progress[ev.stage] || ''
      }
    }
    if (!report) throw Error('incomplete')
  } catch (err) {
    $('#stamp').textContent = 'SCOUT  /  PAUSED'
    $('#message').textContent = ['410', '404'].includes(err.message)
      ? t('之前的调研已过期，请作为新问题提交。', 'The earlier run has expired. Submit as a new question.')
      : err.message === '429'
        ? t(
            '已达到体验额度。可查看示例或稍后再试。',
            'Demo limit reached. Try the replay or come back later.',
          )
        : err.message === '503'
          ? t('正在处理其他调研，请稍后重试。', 'All workers are busy. Please retry shortly.')
          : t('调研中断，未生成报告。可重试或打开示例回放。', 'Run interrupted. Retry or open a replay.')
    $('#report').append(el('p', $('#message').textContent))
  } finally {
    active = false
    submit.disabled = false
    input.disabled = false
    $('#lang').disabled = false
    $('#suggestions')
      .querySelectorAll('button')
      .forEach((b) => (b.disabled = false))
  }
}
async function benchmark() {
  const d = await fetch('scout-replay/benchmark.json').then((r) => r.json()),
    pane = $('#eval')
  pane.append(
    el(
      'div',
      t(
        '16 份自编英文技术短文，32 道中英文问题，每题一个目标。这里只测检索排序，不测报告正确率。',
        '16 hand-written English passages, 32 bilingual queries, one relevant item each. Measures retrieval, not answer accuracy.',
      ),
      'metric',
    ),
  )
  const switches = el('div', undefined, 'switches')
  const scores = el('div')
  const detail = el('details', undefined, 'metric')
  pane.append(switches, scores)
  function compare(lang) {
    const subset = d.rows.filter((r) => !lang || r.lang === lang)
    scores.replaceChildren()
    for (const btn of switches.children) btn.setAttribute('aria-pressed', String(lang === btn.value))
    for (const k of Object.keys(d.summary)) {
      const ranks = subset.map((r) => r[k] ?? Infinity)
      const v = {
        hit1: ranks.filter((n) => n === 1).length / ranks.length,
        hit3: ranks.filter((n) => n <= 3).length / ranks.length,
        mrr: ranks.reduce((acc, n) => acc + 1 / n, 0) / ranks.length,
      }
      const m = el('div', undefined, 'metric'),
        bar = el('meter')
      bar.min = 0
      bar.max = 1
      bar.value = v.hit1
      m.append(
        el('strong', (v.hit1 * 100).toFixed(1) + '%'),
        el('b', { lexical: 'BM25', dense: 'E5', hybrid: 'E5 + BM25 / RRF' }[k] + ' · Hit@1'),
        bar,
        el('small', 'Hit@3 ' + (v.hit3 * 100).toFixed(1) + '%  /  MRR ' + v.mrr.toFixed(3)),
      )
      scores.append(m)
    }
    detail.replaceChildren(el('summary', t('查看逐题排名', 'Inspect rankings') + ' · ' + subset.length))
    for (const r of subset)
      detail.append(
        el('p', r.query),
        el('small', r.target + ' · BM25 ' + (r.lexical || '–') + ' / E5 ' + r.dense + ' / RRF ' + r.hybrid),
      )
  }
  for (const [key, label] of [
    ['', t('全部', 'All')],
    ['zh', t('中文提问', 'Chinese')],
    ['en', t('英文提问', 'English')],
  ]) {
    const b = el('button', label)
    b.value = key
    b.onclick = () => compare(key)
    switches.append(b)
  }
  compare('')
  const lost = d.rows.find((row) => row.dense === 1 && row.hybrid > 1)
  if (lost) {
    const miss = el('div', undefined, 'metric regression')
    miss.append(
      el('b', t('错例 · 第一名掉到了第三名', 'One miss · from first to third')),
      el('p', lost.query),
      el('small', lost.target + '   /   BM25 —   ·   E5 #' + lost.dense + '   ·   RRF #' + lost.hybrid),
      el(
        'p',
        t(
          'BM25 没有命中目标文档。两路都入榜的候选在融合后超越了向量第一名。',
          'BM25 did not retrieve the target. Candidates present on both lists overtook the top dense match after fusion.',
        ),
      ),
    )
    pane.append(miss)
  }
  pane.append(detail)
  const live = await fetch('scout-replay/live-eval.json').then((r) => r.json())
  const rows = live.cases,
    ok = rows.filter((r) => r.status === 'complete')
  const panel = el('div', undefined, 'metric')
  const seconds = ok.map((r) => r.elapsed).sort((a, b) => a - b)
  const mid = (seconds[Math.floor((seconds.length - 1) / 2)] + seconds[Math.floor(seconds.length / 2)]) / 2
  panel.append(
    el('b', t('完整流程实测', 'Live pipeline test') + ' · ' + live.date),
    el(
      'p',
      ok.length +
        ' / ' +
        rows.length +
        t(' 次生成有引用的报告。耗时中位数 ', ' runs produced cited reports. Median time ') +
        mid.toFixed(1) +
        's.',
    ),
    el(
      'small',
      t('这是固定问题的运行检查，不代表事实准确率。', 'Fixed-question smoke test, not factual accuracy.'),
    ),
  )
  const cases = el('details')
  cases.append(el('summary', t('展开六次运行数据', 'Inspect all six runs')))
  for (const r of rows)
    cases.append(
      el('p', r.query),
      el(
        'small',
        r.status +
          (r.elapsed
            ? ' · ' +
              r.elapsed +
              's · ' +
              r.tokens +
              ' tokens · ' +
              r.retained +
              '/' +
              r.proposed +
              t(' 条保留', ' kept')
            : ''),
      ),
    )
  panel.append(cases)
  pane.prepend(panel)
}
$('#heading').textContent = t('调研工作台', 'Research desk')
$('#intro').textContent = t(
  '给出一个问题。Scout 会搜索网页和论文，追问证据缺口，再逐条核对结论。',
  'Search the web and scholarly work, investigate gaps, and review each finding against its evidence.',
)
$('#mode').textContent = t('两轮检索 · 逐条复核', '2 rounds · claim review')
$('#back').textContent = t('← 返回作品集', '← All projects')
$('#privacy').textContent = t(
  '每天每个 IP 最多 4 次，全站 30 次。问题会发送至 DeepSeek，搜索词会提交给 OpenAlex。缓存约 6 小时，请勿输入隐私或密钥。',
  '4 runs per IP, 30 total daily. Questions go to DeepSeek and search terms to OpenAlex. Cached for ~6 hours. No secrets or personal data.',
)
input.placeholder = t('想研究什么？例如，如何评测多轮 Agent 的可靠性？', 'What would you like to research?')
input.oninput = () => ($('#counter').textContent = input.value.length + ' / 240')
submit.textContent = t('开始调研 ↗', 'Research ↗')
$('#lang').textContent = t('EN', '中文')
$('#lang').onclick = () => {
  localStorage.lang = t('en', 'zh')
  location.reload()
}
for (const [title, q] of suggestions) {
  const btn = el('button', title + ' ↗')
  btn.onclick = () => {
    clearParent.onclick()
    input.value = q
    input.oninput()
    input.focus()
  }
  $('#suggestions').append(btn)
}
const again = el('button', t('↻ 示例回放', '↻ Replay'))
again.onclick = replay
$('#suggestions').append(again)
if (location.hostname.endsWith('.github.io')) {
  const live = el('a', t('到原站开始实时调研 ↗', 'Start live research on Scout ↗'), 'action')
  live.href = 'https://23.95.192.150/scout/'
  $('form').hidden = true
  $('form').style.display = 'none'
  $('#suggestions').replaceChildren(live, again)
  $('#privacy').textContent = t(
    '当前只展示已保存的回放和评测。',
    'This page displays recorded runs and evaluations only.',
  )
} else if (location.hostname === '23.95.192.150') {
  submit.disabled = true
  fetch('/api/health', { cache: 'no-store', signal: AbortSignal.timeout(5000) })
    .then((response) => {
      if (!response.ok) throw new Error('Offline')
      submit.disabled = false
    })
    .catch(() => {
      $('form').style.display = 'none'
      $('#suggestions').replaceChildren(again)
      $('#privacy').textContent = t(
        '实时调研已暂停。你仍可查看以下调研回放、来源、执行轨迹和检索评测。',
        'Live research is paused. The replay, sources, trace and benchmarks remain available.',
      )
    })
}
for (let i = 0; i < 26; i++) {
  const n = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse')
  for (const [k, v] of Object.entries({
    cx: 0,
    cy: 0,
    rx: 91,
    ry: 38,
    fill: 'none',
    stroke: i === 9 ? '#ff531a' : 'currentColor',
    'stroke-width': i === 9 ? 2.5 : 1.1,
    transform: 'rotate(' + (i * 5 - 62) + ')',
  }))
    n.setAttribute(k, v)
  $('#orb').append(n)
}
tab('sources')
benchmark().catch(() => ($('#eval').textContent = 'Offline'))
replay().catch(
  () =>
    ($('#message').textContent = t(
      '示例暂不可用，可直接发起调研。',
      'Replay unavailable. Start a new run.',
    )),
)
