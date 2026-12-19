import { projects, posts } from './content.mjs'
import { sculpture, cover } from './art.mjs'
import { sources } from './agents.mjs'
import { relay } from './relay.mjs'
import { extras } from './interactive.mjs'
import { decode, classify, scene, detect } from './vision.mjs'
const $ = (s) => document.querySelector(s),
  dialog = $('dialog'),
  hub = 'https://github.com/MrYakBuilds',
  repo = hub + '/fieldnotes-ai'
const mirror = location.hostname.endsWith('.github.io')
const scoutURL = mirror ? 'https://23.95.192.150/scout/' : './scout/'
const catalog = [
  {
    id: 'prompt',
    type: 1,
    url: './rsi/',
    details: [
      'Prompt Lab · 提示词自改进',
      'Prompt Lab · Self-improvement',
      '模型用自己的错题调整提示词。跟随五次尝试，检查两次回滚与随机对照。',
      'Inspect five prompt revisions, two rollbacks and a shuffled baseline on the same evidence checks.',
      'Qwen3|Prompt RSI|Holdout',
    ],
  },
  { id: 'scout', type: 1, url: scoutURL, legacy: 1 },
  { id: 'relay', type: 1, legacy: 0 },
  {
    id: 'inspection',
    type: 2,
    url: './inspection/',
    details: [
      '工业视觉 · 复核预算',
      'Industrial vision · Triage',
      '399 张照片中有 52 张可见缺陷。调整复核预算，观察漏检与人工成本的关系。',
      'Vary the review budget across 399 industrial images. See how many of 52 defect views are missed.',
      'KolektorSDD|ExtraTrees|Group CV',
    ],
  },
  { id: 'glyph', type: 2, legacy: 2 },
  { id: 'frame', type: 2, legacy: 3 },
]
const article = [
  { slug: 'approval', date: '2026.12.18', target: 'relay' },
  { slug: 'evidence', date: '2026.12.18', target: 'scout' },
  { slug: 'detection', date: '2026.12.18', target: 'frame' },
  { slug: 'fusion', date: '2026.12.18', target: 'scout' },
  { slug: 'prompt-search', date: '2026.12.19', target: 'prompt' },
]
for (let i = article.length; i < posts.length; i++)
  article.push({ slug: String(i), date: '', target: 'scout' })
const projectURL = (p) => p.url || '#project-' + p.id
const number = (n) => String(n + 1).padStart(2, '0')
const chart = (id) => {
  const scores = id === 'prompt' ? [9, 12, 13, 14, 13, 16] : [36, 43, 45]
  const x = (i) => (id === 'prompt' ? 76 + i * 73 : 120 + i * 140)
  const y = (v) => (id === 'prompt' ? 142 - (v - 9) * 14 : 142 - (v - 36) * 10)
  return (
    '<svg viewBox="0 0 520 192" aria-hidden="true"><path d="M54 152H470" stroke="currentColor" opacity=".4"/>' +
    scores
      .map(
        (v, i) =>
          '<rect x="' +
          (x(i) - 14) +
          '" y="' +
          y(v) +
          '" width="28" height="' +
          (152 - y(v)) +
          '" rx="4" fill="' +
          (id === 'prompt' && [2, 4].includes(i) ? '#ed734a' : 'currentColor') +
          '"/><text x="' +
          x(i) +
          '" y="' +
          (y(v) - 9) +
          '" font-size="12" text-anchor="middle" fill="currentColor">' +
          v +
          '</text>',
      )
      .join('') +
    '</svg>'
  )
}
let en = Number(localStorage.lang === 'en'),
  filter = 0
const t = (a, b) => (en ? b : a),
  link = (href, title) => '<a href="' + href + '" target="_blank" rel="noopener">' + title + ' ↗</a>'
const title = (n, a, b) => '<h2>' + t(a, b) + '<small>/ 0' + n + '</small></h2>'
function render() {
  document.documentElement.lang = t('zh-CN', 'en')
  document.title = 'Mr Yak — ' + t('Agent 工程与计算机视觉', 'Agent Engineering & Computer Vision')
  $('#root').innerHTML = `
 <header id="top"><a class="brand" href="#top"><img src="mr-yak.webp" alt="" width="34" height="34">Mr Yak</a>
 <nav><a href="./learn/">${t('学习路线', 'Learning path')}</a><a href="#work">${t('项目', 'Projects')}</a><a href="#notes">${t('博客', 'Writing')}</a><a href="#about">${t('关于我', 'About')}</a></nav>
 <div class="utils"><button id="lang">${t('EN', '中文')}</button>${link(hub, 'GitHub')}</div></header>
 <main><div class="hero"><div>
 <div class="status"><i></i>${t('正在寻找 Agent 工程师机会', 'Open to agent engineering roles')}</div>
 <h1><span>${t('你好，我是', 'Hello, I’m')}</span>Mr Yak<em>.</em></h1>
 <p class="intro">${t('硕士期间，我做中药材识别和 MRI 图像分类。做过电商后，我常拿一个问题测试模型：引用的规格表没错，但说的是同一款商品吗？现在我做检索、证据核验和 Agent 评估。', 'I studied medicinal material recognition and MRI classification. E-commerce gave me a new question. What if the evidence is accurate but describes a different product? I build and evaluate research agents.')}</p>
 <div class="actions"><a class="primary" href="./returns/meta.html">${t('让 Agent 决定何时求助', 'When should an agent ask for help?')} <b>↗</b></a><a class="textlink" href="./learn/">${t('我的经历与十节实验', 'Timeline and 10 labs')} →</a></div></div>
 <figure class="figure"><canvas width="540" height="404" aria-label="Interactive 3D trefoil"></canvas><figcaption class="caption"><span><b>FIG. 01</b> / TREFOIL</span><span>↔ ${t('拖动旋转', 'DRAG TO ROTATE')}</span></figcaption></figure></div>
 <section id="path"><div class="section"><h2>${t('学习与实践','My path')}</h2><a class="textlink" href="./learn/#recent">${t('近期经历','Recent work')} →</a></div>
 ${[
 ['2022–2024','catalog',t('硕士研究 / 中医药数据清洗、中药材识别与 MRI 分类','Graduate study / Data cleaning, medicinal materials and MRI')],
 ['2025','listing',t('电商经历 / 开始学习大模型与 LangChain','E-commerce / Studying LLMs and LangChain')],
 ['2026','graph',t('Agent 工程 / 检索、证据复核与提示词评估','Agent engineering / Retrieval, review and prompt evaluation')]
 ].map(([date,id,label])=>`<a class="row" href="./learn/#${id}"><small>${date}</small><span>${label}</span><b class="meta">${t('2026 复现','2026 lab')}</b>↗</a>`).join('')}</section>
 <section id="returns"><div class="section"><h2>Return Ops</h2>${link(hub+'/return-ops',t('项目源码','Source'))}</div>
 <p>${t('2026 年 12 月，把电商经历中的问题做成一套可部署到本地的售后工具。两笔退款分别是 76 元和 68 元，订单实付 120 元。如何避免两笔都被批准？','December 2026. Two claims of CNY 76 and 68 on one CNY 120 order. Three local tools explore how to avoid approving both.')}</p>
 ${[
 ['ledger',t('电商对账 / 多笔申请共享订单余额','Order reconciliation / Shared balances'),'SQLite'],
 ['policy',t('条款检索 / 选择有效版本，保留冲突证据','Policy search / Conflicting sources'),'LangChain'],
 ['desk',t('售后复核 / 三个角色协作，人工审批','Case review / Specialists and human approval'),'LangGraph']
 ].map(([id,label,tech],j)=>`<a class="row" href="./returns/#${id}"><small>0${j+1}</small><span>${label}</span><b class="meta">${tech}</b>↗</a>`).join('')}</section>
 <section id="model-run"><div class="section"><h2>${t('多 Agent 复盘','Agent review')}</h2><a class="textlink" href="./returns/team.html">Qwen3 ↗</a></div>
 <p>${t('工单缺一张照片，三个角色却都建议通过。查看真实模型的判断和两次重试，再看它能否把新工单分给正确的人。','A damage photo was missing. All three specialists recommended clearing the claim. Replay two retries and test the team on new cases.')}</p>
 <a class="row" href="./returns/meta.html"><small>2026.12</small><span>${t('Agent 元认知 / 这次匹配，值得再查吗？','Metacognition / Is another check worth it?')}</span><b class="meta">AMAZON ESCI</b>↗</a>
 <a class="row" href="./returns/conflict.html"><small>2026.12</small><span>${t('选择性遗忘 / 两条记忆都说三点，还要查吗？','Selective forgetting / When two cached answers agree')}</span><b class="meta">IANA TZDB</b>↗</a>
 <a class="row" href="./returns/memory.html"><small>2026.12</small><span>${t('持续学习 / 纽约出租车收费规则变了，旧账怎么算？','Continual learning / New fares, old records')}</span><b class="meta">NYC TLC</b>↗</a>
 <a class="row" href="./returns/inquiry.html"><small>2026.12</small><span>${t('两个相同的投票结果，主控该查哪一单？','Same votes. Which return needs a second look?')}</span><b class="meta">Qwen3-14B</b>↗</a>
 <a class="row" href="./returns/lead.html"><small>2026.12</small><span>${t('主控为什么会分错单？看两种模型如何复盘、改写和回滚','Why misroute a return? Compare model edits and rollbacks')}</span><b class="meta">4B / 14B</b>↗</a>
 <a class="row" href="./returns/team.html"><small>2026.12</small><span>${t('工单联调、五次改版与新题检验','Desk integration, five revisions and unseen cases')}</span><b class="meta">Tesla T4</b>↗</a></section>
 <section id="work"><div class="section">${title(catalog.length, '精选项目', 'Selected work')}<div class="filters"></div></div><div class="grid"></div></section>
 <section id="notes"><div class="section">${title(posts.length, '工程笔记', 'Engineering notes')}${link(repo, 'Source')}</div>
 ${posts
   .map(
     (a, i) =>
       `<a href="#post-${article[i].slug}" class="row"><small>${article[i].date}</small><span>${a[en]}</span><b class="meta">${a[2]}</b>↗</a>`,
   )
   .reverse()
   .join('')}</section>
 <section id="about" class="about"><h2><img src="mr-yak.webp" width="84" height="84" alt="Mr Yak">${t('关于我', 'About me')}</h2><div><p>${t('我在寻找 Agent 工程师岗位，关注工具调用、检索评估和人机协作。这个站点是我的公开实验记录。我记录模型如何核对证据、什么时候需要人工复核，以及改动后哪些旧题做错了。欢迎在 GitHub 上讨论项目或联系我。', 'I’m looking for an agent engineering role, with a focus on tool use, retrieval evaluation and human review. This is my public lab notebook. I document evidence checks, handoffs to people and regressions. Find me on GitHub to discuss the work.')}</p>${link(hub, 'GitHub @MrYakBuilds')} &nbsp; · &nbsp; ${link(repo + '/issues', t('项目讨论', 'Discussions'))}</div></section></main>
 <footer><span>© 2026 Mr Yak</span><a href="#top">${t('回到顶部', 'Back to top')} ↑</a></footer>`
  sculpture($('.figure canvas'))
  cards()
  $('#lang').onclick = () => {
    en = 1 - en
    localStorage.lang = t('zh', 'en')
    render()
    route()
  }
}
function cards() {
  $('.filters').innerHTML = [t('全部', 'All'), 'Agent', t('计算机视觉', 'Vision')]
    .map(
      (x, i) =>
        '<button aria-pressed="' +
        (filter === i) +
        '" class="' +
        (filter === i ? 'active' : '') +
        '">' +
        x +
        '</button>',
    )
    .join('')
  document.querySelectorAll('.filters button').forEach(
    (b, i) =>
      (b.onclick = () => {
        filter = i
        cards()
      }),
  )
  $('.grid').innerHTML = catalog
    .map((entry, n) => {
      if (filter && filter !== entry.type) return ''
      const p = entry.details || projects[entry.legacy]
      const artwork = entry.details ? chart(entry.id) : cover(entry.legacy)
      return `<a class="card" href="${projectURL(entry)}"><div class="cover v${entry.legacy ?? entry.id}"><span class="num">${number(n)} / ${entry.type === 1 ? 'AGENT' : 'CV'}</span>${artwork}</div><div class="info"><div class="title"><span class="arrow">↗</span>${p[en]}</div><p>${p[2 + en]}</p>${p[4]
        .split('|')
        .map((k) => '<span class="tag">' + k + '</span>')
        .join('')}</div></a>`
    })
    .join('')
}
const close = () => {
  dialog.close()
  history.replaceState(null, '', location.pathname + location.search)
}
$('#close').onclick = close
dialog.oncancel = (e) => {
  e.preventDefault()
  close()
}
dialog.onclick = (e) => {
  if (e.target === dialog) close()
}
let data
async function route() {
  const m = location.hash.match(/^#(project|post)-([a-z0-9-]+)$/)
  if (!m) {
    dialog.close()
    return
  }
  const post = m[1] === 'post'
  const numeric = /^\d+$/.test(m[2])
  const entry = catalog.find((x) => (numeric ? x.legacy === Number(m[2]) : x.id === m[2]))
  const i = post ? (numeric ? Number(m[2]) : article.findIndex((x) => x.slug === m[2])) : entry?.legacy
  if (!post && entry?.url) {
    location.replace(entry.url)
    return
  }
  const p = (post ? posts : projects)[i]
  if (!p) {
    dialog.close()
    return
  }
  $('#detail').innerHTML =
    '<small>' +
    (post ? p[2] + ' · ' + article[i].date : 'PROJECT / ' + number(catalog.indexOf(entry))) +
    '</small><h2>' +
    p[en] +
    '</h2>'
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
  if (post) {
    $('#detail').innerHTML +=
      p[3].map(([a, b], j) => (j % 2 ? '<h3>' + t(a, b) + '</h3>' : '<p>' + t(a, b) + '</p>')).join('') +
      '<a href="#project-' +
      article[i].target +
      '">' +
      t('打开相关实验', 'Try the experiment') +
      ' →</a>'
    return
  }
  const desc = [
    t(
      '把任务或 Scout 报告交给 DeepSeek，逐条修改行动和检查点。审批通过后可以导出清单，系统不会发送邮件。',
      'Turn a task or Scout brief into an editable plan with acceptance checks. Approve to export locally. No email is sent.',
    ),
    '',
    t(
      'UCI 手写数字经分层随机拆分，训练 1,347 张，留出 450 张。每张 8 × 8 的图像用欧氏距离查找五个近邻，以票数决定类别。',
      'Stratified split of UCI digits into 1,347 training and 450 held-out samples. Five nearest neighbors vote using Euclidean distance on 8 × 8 images.',
    ),
    t(
      '在 150 张合成图上滑窗定位，过滤截断字符，再用 NMS 去重和近邻分类。默认阈值 0.35。评测要求类别相同且 IoU ≥ 0.5，只适用于这个固定尺度开发集。',
      'Sliding windows, perimeter checks, NMS and k-NN on 150 composite images. Default NMS threshold 0.35. Matching requires the correct label and IoU ≥ 0.5. Fixed-scale development set only.',
    ),
  ][i]
  $('#detail').innerHTML +=
    '<p>' +
    desc +
    '</p><div class="lab">…</div><p class="src">' +
    link(repo + '/blob/main/' + p[5], t('查看源码', 'Source code')) +
    ' &nbsp; ' +
    (i < 2
      ? link(repo + '/blob/main/public/relay.mjs', t('审批界面', 'Review UI'))
      : link(sources[4][1], 'UCI · CC BY 4.0')) +
    '</p>'
  const lab = $('.lab')
  if (i === 0) return relay(lab, t)
  try {
    data ??= await Promise.all(['digits', 'report'].map((n) => fetch(n + '.json').then((r) => r.json())))
    vision(lab, i, ...data)
    extras(lab, i, t, ...data)
  } catch {
    lab.textContent = t('加载失败，请刷新。', 'Refresh to reload data.')
  }
}
function vision(lab, i, { train, test, metrics }, report) {
  const digit = i === 2,
    percent = (x) => (x * 100).toFixed(1) + '%'
  lab.innerHTML =
    '<div class="big">' +
    (digit ? percent(metrics.accuracy) : percent(report.precision)) +
    '</div><small>' +
    (digit
      ? t('留出集准确率 · 443 / 450', 'Held-out accuracy · 443 / 450')
      : t('默认查准率 · 召回率 96.2%', 'Default precision · Recall 96.2%')) +
    '</small><canvas></canvas><div class="controls"><button>' +
    t('换一张', 'Next sample') +
    '</button>' +
    (digit
      ? '<button>' + t('查看错例', 'Show a miss') + '</button>'
      : '<label>NMS <input type="range" min="5" max="95" value="35"></label>') +
    '</div><p id="out"></p>'
  const c = lab.querySelector('canvas'),
    ctx = c.getContext('2d'),
    out = lab.querySelector('#out')
  let seed = 0,
    err = 0
  const w = digit ? 8 : 48
  c.width = w * 16
  c.height = (digit ? 8 : 16) * 16
  if (digit) c.className = 'digit'
  function draw() {
    const s = test[seed],
      sample = digit ? { pixels: decode(s) } : scene(test, seed)
    sample.pixels.forEach((v, k) => {
      ctx.fillStyle = 'rgb(' + (20 + 13 * v) + ',' + (26 + 13 * v) + ',' + (50 + 12 * v) + ')'
      ctx.fillRect((k % w) * 16, Math.floor(k / w) * 16, 16, 16)
    })
    if (digit) {
      const r = classify(sample.pixels, train)
      out.textContent =
        '#' +
        seed +
        t('　真值 ', ' · True ') +
        s[0] +
        t('　预测 ', ' · Predicted ') +
        r.label +
        t('　近邻票 ', ' · Votes ') +
        r.near.map((n) => n.label).join(' / ')
    } else {
      const val = lab.querySelector('input').value / 100,
        r = detect(sample.pixels, train, val, !lab.querySelector('#baseline')?.checked)
      lab.dispatchEvent(new CustomEvent('results', { detail: { sample, r } }))
      ctx.lineWidth = 3
      ctx.strokeStyle = ctx.fillStyle = '#75ffba'
      ctx.font = 'bold 24px monospace'
      r.boxes.forEach((b) => {
        ctx.strokeRect(b.x * 16, b.y * 16, 128, 128)
        ctx.fillText(b.label, b.x * 16 + 3, Math.max(22, b.y * 16 - 5))
      })
      out.textContent =
        'NMS ' +
        val.toFixed(2) +
        ' · ' +
        r.count +
        t(' 个候选 → ', ' candidates → ') +
        r.boxes.length +
        t(' 个检测框 · 真值 ', ' boxes · Truth ') +
        sample.truth.map((b) => b.label).join(' / ')
    }
  }
  const buttons = lab.querySelectorAll('button')
  buttons[0].onclick = () => {
    seed = (seed + 1) % (digit ? 450 : 150)
    draw()
  }
  if (digit)
    buttons[1].onclick = () => {
      seed = report.errors[err++ % report.errors.length]
      draw()
    }
  else {
    lab.querySelector('input').oninput = draw
    lab.addEventListener('redraw', draw)
  }
  draw()
}
window.onhashchange = route
render()
route()
