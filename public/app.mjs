import { projects, posts } from './content.mjs'
import { sculpture, cover } from './art.mjs'
import { sources } from './agents.mjs'
import { relay } from './relay.mjs'
import { extras } from './interactive.mjs'
import { decode, classify, scene, detect } from './vision.mjs'
const $ = (s) => document.querySelector(s),
  dialog = $('dialog'),
  hub = 'https://github.com/DogDogHome',
  repo = hub + '/fieldnotes-ai'
let en = Number(localStorage.lang === 'en'),
  filter = 0
const t = (a, b) => (en ? b : a),
  link = (href, title) => '<a href="' + href + '" target="_blank" rel="noopener">' + title + ' ↗</a>'
const title = (n, a, b) => '<h2>' + t(a, b) + '<small>/ 0' + n + '</small></h2>'
function render() {
  document.documentElement.lang = t('zh-CN', 'en')
  document.title = 'DogDogHome — ' + t('Agent 工程与计算机视觉', 'Agent Engineering & Computer Vision')
  $('#root').innerHTML = `
 <header id="top"><a class="brand" href="#top"><img src="dog.svg" alt="">DogDogHome</a>
 <nav><a href="#work">${t('项目', 'Projects')}</a><a href="#notes">${t('博客', 'Writing')}</a><a href="#about">${t('关于我', 'About')}</a></nav>
 <div class="utils"><button id="lang">${t('EN', '中文')}</button>${link(hub, 'GitHub')}</div></header>
 <main><div class="hero"><div>
 <div class="status"><i></i>${t('正在寻找 Agent 工程师机会', 'Open to agent engineering roles')}</div>
 <h1><span>${t('你好，我是', 'Hello, I’m')}</span>DogDogHome<em>.</em></h1>
 <p class="intro">${t('我构建能联网调研、核对证据的 AI 助手，也做计算机视觉实验。在这里可以试用工具、检查错例，复现每一次评测。', 'I build AI agents and computer vision experiments. Try the tools, inspect mistakes and read the engineering decisions behind them.')}</p>
 <div class="actions"><a class="primary" href="./scout/">${t('体验 Scout 调研', 'Try Scout')} <b>↗</b></a><a class="textlink" href="#work">${t('全部项目', 'All projects')} ↓</a></div></div>
 <figure class="figure"><canvas width="540" height="404" aria-label="Interactive 3D trefoil"></canvas><figcaption class="caption"><span><b>FIG. 01</b> / TREFOIL</span><span>↔ ${t('拖动旋转', 'DRAG TO ROTATE')}</span></figcaption></figure></div>
 <section id="work"><div class="section">${title(4, '精选项目', 'Selected work')}<div class="filters"></div></div><div class="grid"></div></section>
 <section id="notes"><div class="section">${title(posts.length, '工程笔记', 'Engineering notes')}${link(repo, 'Source')}</div>
 ${posts
   .map(
     (a, i) =>
       `<a href="#post-${i}" class="row"><small>2026.12.18</small><span>${a[en]}</span><b class="meta">${a[2]}</b>↗</a>`,
   )
   .reverse()
   .join('')}</section>
 <section id="about" class="about"><h2>${t('关于我', 'About me')}</h2><div><p>${t('我在寻找 Agent 工程师岗位，关注工具调用、检索评估和人机协作。这个站点是我的公开实验记录。每个项目都有可运行的代码、测试样例和适用范围说明。欢迎在 GitHub 上讨论项目或联系我。', 'I’m looking for an agent engineering role, with a focus on tool use, retrieval evaluation and human review. This is my public lab notebook. Each project includes runnable code, examples and limitations. Find me on GitHub to discuss the work.')}</p>${link(hub, 'GitHub @DogDogHome')} &nbsp; · &nbsp; ${link(repo + '/issues', t('项目讨论', 'Discussions'))}</div></section></main>
 <footer><span>© 2026 DogDogHome</span><a href="#top">${t('回到顶部', 'Back to top')} ↑</a></footer>`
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
  $('.grid').innerHTML = projects
    .map((p, i) =>
      filter && filter !== 1 + Number(i > 1)
        ? ''
        : `<a class="card" href="${i === 1 ? './scout/' : '#project-' + i}"><div class="cover v${i}"><span class="num">0${[2, 1, 3, 4][i]} / ${i < 2 ? 'AGENT' : 'CV'}</span>${cover(i)}</div><div class="info"><div class="title"><span class="arrow">↗</span>${p[en]}</div><p>${p[2 + en]}</p>${p[4]
            .split('|')
            .map((k) => '<span class="tag">' + k + '</span>')
            .join('')}</div></a>`,
    )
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
  const m = location.hash.match(/^#(project|post)-(\d)$/)
  if (!m) {
    dialog.close()
    return
  }
  const i = +m[2],
    post = m[1] === 'post',
    p = (post ? posts : projects)[i]
  if (!p) return
  if (!post && i === 1) {
    location.replace('./scout/')
    return
  }
  $('#detail').innerHTML =
    '<small>' +
    (post ? p[2] + ' · 2026.12.18' : 'PROJECT / 0' + [2, 1, 3, 4][i]) +
    '</small><h2>' +
    p[en] +
    '</h2>'
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
  if (post) {
    $('#detail').innerHTML +=
      p[3].map(([a, b], j) => (j % 2 ? '<h3>' + t(a, b) + '</h3>' : '<p>' + t(a, b) + '</p>')).join('') +
      '<a href="#project-' +
      [0, 1, 3, 1][i] +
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
