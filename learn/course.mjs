const $ = (s) => document.querySelector(s)
const hub = 'https://github.com/MrYakBuilds/'
const repo = hub + 'fieldnotes-ai/blob/main/'
const old = hub + 'Quantum-Ecosystem-for-Efficient-Medical-Imaging'
const ids = ['text', 'cnn', 'mri', 'attention', 'chain', 'graph', 'rsi']
let en = localStorage.lang === 'en'
const t = (a, b) => (en ? b : a)
const link = (url, label) => '<a href="' + url + '">' + label + '</a>'
const number = (i) => '0' + (i + 1)
let model, runs, scores
const get = async (url) => {
  const res = await fetch(url)
  if (!res.ok) throw Error('Replay missing')
  return res.json()
}
function render() {
  document.documentElement.lang = t('zh-CN', 'en')
  const title = t('从分类到 Agent', 'From classifiers to agents')
  document.title = title + ' · Mr Yak'
  $('#back').textContent = t('全部项目', 'Projects')
  $('#lang').textContent = t('EN', '中文')
  const history = [
    [2018, link(hub + 'coolwether', 'Android · coolwether'), t('早期 Java 仓库', 'Early Java repository')],
    [
      2023,
      link(old, t('影像分类代码', 'Imaging archive')),
      t('仓库建于 2023，含早期代码', 'Repository created with older code'),
    ],
    [
      2024,
      link(hub + 'LumbarSpine_CNN', 'LumbarSpine_CNN'),
      t('学习用 Fork · 腰椎影像', 'Study fork · spine imaging'),
    ],
    [2025, link('#chain', 'LangChain'), t('学习回顾 · 本次重写', 'Personal recollection · rebuilt here')],
    [2026, link('../rsi/', 'Prompt Lab'), t('实测 · 5 轮提示词修改', 'Five prompt edits evaluated')],
  ]
  const lessons = [
    [
      t('文本分类', 'Text'),
      t('词都对了，方向怎么错了？', 'Same words, wrong direction'),
      t(
        '给定两座城市，预测出发地。用八座城市组成 56 条有向路线，24 条训练，32 条留出。CountVectorizer 数词频，再由逻辑回归预测。切换往返方向，观察模型的答案。',
        'Predict the origin of a two-city route. Eight cities give 56 directed pairs. Fit logistic regression on word counts for 24 routes and hold out 32. Reverse the route and watch the prediction.',
      ),
      t(
        '两句话的词袋完全相同。留出集每条路线都有反向样本，同一个预测最多答对一半。',
        'Both sentences have identical counts. Every held-out pair has its reverse, so a shared prediction can get at most one of the two right.',
      ),
      t(
        '把出发地和目的地写成不同字段，再训练。若只需读第一个字段，一条解析规则就够了。',
        'Give the two cities separate fields. If the task only needs the first field, try a parser before fitting a model.',
      ),
    ],
    [
      t('图像与 CNN', 'Images & CNN'),
      t('右移一个像素，哪个模型更稳？', 'Which model survives a one-pixel shift?'),
      t(
        '用 scikit-learn 的 1,797 张 8×8 手写数字图像，分层留出 360 张。比较 3 近邻与两层卷积网络。只移动测试图像，左侧补零，右侧裁去一列。',
        'Stratify 1,797 handwritten 8×8 digits and hold out 360. Compare three nearest neighbours with a two-convolution network. Shift only the test set, padding the left with zeros and cropping the right.',
      ),
      t(
        'CNN 在原图上与近邻只差一题，平移后却少答对 21 题。卷积能复用局部特征，池化、裁切和全连接层仍会影响位置敏感性。',
        'The CNN trails by one on clean digits and 21 after translation. Convolutions share features, but pooling, cropping and a dense head can still make position matter.',
      ),
      t(
        '只给训练集增加随机平移，再用原图和位移图分别评估。这里的单次结果无法给两类模型排通用名次。',
        'Augment only training images with translations. Evaluate clean and shifted inputs separately. One seed cannot rank model families.',
      ),
    ],
    [
      t('MRI 数据划分', 'MRI splits'),
      t('随机标签也能拿到满分？', 'Perfect accuracy on random labels?'),
      t(
        '我学习 MRI 分类时关心一个问题，同一个人的多张切片应该怎么分？这里用 120 个合成身份，每个身份生成五个相似的 64 维向量，随机分配二分类标签。用 1 近邻测试两种划分。',
        'How should multiple slices from one person be split for MRI classification? Simulate 120 identities, five similar 64-dimensional vectors each, with random binary labels per identity. Compare two splits using one nearest neighbour.',
      ),
      t(
        '按切片分时，模型可以认出同一个人的特征。按身份分后，测试集中只剩 24 个独立身份。样本完全合成，不含 MRI 图像，也不能代表临床效果。',
        'With a slice split the model can match a known identity. Grouping leaves only 24 independent test identities. All features are synthetic. There are no MRI scans or clinical results here.',
      ),
      t(
        '训练前先划分身份，再在训练集上拟合预处理。断言两组 ID 交集为空，统计独立身份数。',
        'Assign identity groups before fitting preprocessing. Assert disjoint IDs and count independent test identities.',
      ),
    ],
    [
      'Transformer',
      t('注意力知道谁在前面吗？', 'Can attention tell what came first?'),
      t(
        '回到第一课的路线。这次只输入两个城市 ID，用双头 Transformer 编码、均值池化再分类。保持初始化种子和训练轮数相同，切换可学习的位置向量。',
        'Return to the routes using two city IDs. Run a two-head Transformer encoder with mean pooling and a classifier. Keep the seed and epochs fixed while toggling learned position vectors.',
      ),
      t(
        '没有位置信号时，交换两个输入会交换各自的输出，均值却不变。加上位置后模型可以区分顺序。题目只需要读首位，满分不能证明模型学会了地理推理。',
        'Without positions, swapping inputs swaps outputs but preserves their mean. Positions break this symmetry. A perfect score here only requires reading the first item.',
      ),
      t(
        '把均值池化改为取第一个位置，再关闭位置向量。注意读出方式本身也带来了顺序信息。',
        'Read the first token instead of averaging and remove position vectors. The readout itself now encodes order.',
      ),
    ],
    [
      'LangChain',
      t('把实验报告拆成可核对的证据', 'Find evidence in an experiment report'),
      t(
        '复盘 2024–2025 年学习链式调用的思路。用现在的 LangChain Core 重写，第一步按字段匹配检查规则，第二步为每条规则附上编号。试着把前三课的报告送入同一条链。',
        'Revisiting my 2024–25 study of chains with a fresh LangChain Core implementation. First match fields to a small rulebook, then attach a source ID to each rule. Try three reports from earlier lessons.',
      ),
      t(
        '切片划分同时触发身份重叠和合成数据两条规则。按人重分后只消除第一条。这里用确定性规则，无需在线语言模型。',
        'The slice split triggers overlap and synthetic-data rules. Regrouping clears only the first flag. The chain is deterministic and needs no hosted model.',
      ),
      t(
        '删掉报告字段，观察空引用。没有命中规则也可能意味着缺少信息。下一课处理这种情况。',
        'Remove the fields and inspect the empty citations. Missing evidence can look like a clean report. Handle that in the next lesson.',
      ),
    ],
    [
      'LangGraph',
      t('什么时候必须停下来？', 'When should the workflow stop?'),
      t(
        '在检查链后加一个条件分支。身份重叠优先要求重分。字段缺失、仅有合成数据或准确率下降至少 10 个百分点都交人工复核。其余仅生成草稿。',
        'Add a conditional edge after the chain. Overlap forces a new split. Missing fields, synthetic data or a drop of at least 10 percentage points require review. Otherwise prepare a draft only.',
      ),
      t(
        '比较两个边界样例。10 是演示阈值，实际项目应根据漏检成本与复核预算制定。流程只回传状态，不会发布报告。',
        'Compare the two boundary fixtures. Ten points is a teaching threshold. Set a real threshold from miss costs and review capacity. The graph only returns state.',
      ),
      t(
        '同时输入重叠与合成标记，验证重分优先。再传空报告，确认它无法走到草稿分支。',
        'Send both overlap and synthetic flags to verify precedence. Then check that an empty report cannot yield a draft.',
      ),
    ],
    [
      t('提示词 RSI', 'Prompt RSI'),
      t('让模型自己改，能赢过打乱顺序吗？', 'Can self-editing beat shuffling?'),
      t(
        '同一冻结模型提出修改并判断证据是否支持结论。用开发集选择修改，锁定后才在 24 条手写留出题上比较。切换策略，检查错误肯定的次数。',
        'The same frozen model proposes edits and judges evidence. Select edits on development examples, then compare on 24 authored holdout claims. Switch policies to inspect false approvals.',
      ),
      t(
        '自适应提示比初始提示多答对九题，仍落后于打乱顺序的对照，而且错放两条结论。这个实验只改提示词，模型权重保持不变。',
        'Adaptive editing gained nine over the seed, trailed the shuffle by one and accepted two unsupported claims. Only prompts changed. Model weights stayed fixed.',
      ),
      t(
        '打开 Prompt Lab 检查第二题，再比较五次顺序试验。先写下哪类错误最昂贵，再选指标。',
        'Open case two in Prompt Lab, then inspect the five order trials. Decide which error costs more before picking a metric.',
      ),
    ],
  ]
  let i = ids.indexOf(location.hash.slice(1))
  if (i < 0) i = 0
  const row = lessons[i]
  const src = i === 6 ? 'public/rsi/run.json' : i >= 4 ? 'labs/review.py' : 'labs/classify.py'
  $('#main').innerHTML =
    '<div class="intro"><small>FIELDNOTES / 01 — 07</small><h1>' +
    title +
    '</h1><p>' +
    t(
      '我把过去学习时遇到的问题，重新做成七节可以动手试的实验。下方按公开记录和个人回忆梳理，教程与代码于 2026 年 12 月整理复现。',
      'Seven experiments built around questions from my studies. The timeline combines public records and personal recollections. Tutorials and reproductions published in December 2026.',
    ) +
    '</p></div><div class="history">' +
    history.map(([y, l, d]) => '<div><b>' + y + '</b>' + l + '<span>' + d + '</span></div>').join('') +
    '</div><div class="study"><nav>' +
    lessons
      .map(
        (x, j) =>
          '<a href="#' +
          ids[j] +
          '" ' +
          (j === i ? 'aria-current="step"' : '') +
          '><small>' +
          number(j) +
          '</small>' +
          x[0] +
          '</a>',
      )
      .join('') +
    '</nav><article tabindex="-1"><small>LAB / ' +
    number(i) +
    '</small><h2>' +
    row[1] +
    '</h2><p>' +
    row[2] +
    '</p><div class="lab"><div class="switch"></div><div id="readout" aria-live="polite"></div></div><p>' +
    row[3] +
    '</p><h3>' +
    t('自己试一遍', 'Try it yourself') +
    '</h3><p>' +
    row[4] +
    '</p><div class="end">' +
    link(repo + src, t('查看代码与数据', 'Source & data') + ' ↗') +
    link(
      i === 6 ? '../rsi/' : '#' + ids[i + 1],
      (i === 6 ? 'Prompt Lab' : t('下一课', 'Next') + ' · ' + lessons[i + 1][0]) + ' →',
    ) +
    '</div></article></div>'
  interactive(i)
}
function interactive(i) {
  const d = model.digits,
    r = model.route
  const opts = [
    ['Oslo → Lima', 'Lima → Oslo'],
    [t('原图', 'Clean'), t('右移 1 px', 'Shift 1 px')],
    [t('按切片', 'Slices'), t('按身份', 'Identities')],
    [t('无位置向量', 'No position'), t('加入位置', 'Position')],
    [t('切片', 'Slices'), t('身份', 'Groups'), 'CNN', t('空报告', 'Empty')],
    [t('重叠', 'Overlap'), t('空报告', 'Empty'), '10 pp', '9.9 pp'],
    [t('初始', 'Seed'), t('自适应', 'Adaptive'), t('打乱', 'Shuffled')],
  ][i]
  const buttons = $('.switch')
  buttons.innerHTML = opts.map((o) => '<button>' + o + '</button>').join('')
  function show(k) {
    Array.from(buttons.children).forEach((b, n) => b.setAttribute('aria-pressed', n === k))
    const bars = []
    let note = '',
      extra = ''
    if (i === 0) {
      const a = r.examples.find((x) => x.route === (k ? 'lima to oslo' : 'oslo to lima'))
      note = t('真实出发地 ', 'Origin ') + a.gold + ' · ' + t('预测 ', 'Prediction ') + a.bow
      bars.push(['BoW', r.bow, r.n])
    } else if (i === 1) {
      const v = k ? d.shift : d.clean
      bars.push(['3-NN', v.knn, d.n], ['CNN', v.cnn, d.n])
    } else if (i === 2) {
      const s = k ? model.split.group : model.split.slice
      note = t('跨集合重复身份数 ', 'Shared subjects ') + s.shared
      bars.push(['1-NN', s.correct, s.n])
    } else if (i === 3) {
      bars.push(['BoW', r.bow, r.n], ['Encoder', k ? r.position : r.unordered, r.n])
    } else if (i <= 5) {
      const v =
        runs[
          (i === 4 ? ['slice', 'group', 'digits', 'missing'] : ['slice', 'missing', 'boundary', 'control'])[k]
        ]
      note = JSON.stringify(v.report)
      const zh = {
        split: '评估新受试者前，按身份分组。',
        shift: '检查固定平移下的表现。',
        scope: '合成数据结果只能用于演示。',
        resplit: '重新划分',
        review: '人工复核',
        draft: '生成草稿',
      }
      extra =
        '<ul>' +
        v.citations
          .map((x) => {
            const id = x.slice(1, x.indexOf(']'))
            return '<li>' + t('[' + id + '] ' + zh[id], x) + '</li>'
          })
          .join('') +
        '</ul>'
      if (!v.citations.length) extra = '<p>' + t('无匹配规则', 'No rule matched') + '</p>'
      if (i === 5)
        extra +=
          '<div class="trace"><b>' +
          t('检查', 'Inspect') +
          '</b> → <b>' +
          t(zh[v.decision], v.decision) +
          '</b></div>'
    } else {
      const s = scores[['seed', 'adaptive', 'random'][k]]
      note = t('错误肯定 ', 'False approvals ') + s.false_yes
      bars.push([opts[k], s.correct, s.n])
    }
    $('#readout').innerHTML =
      '<div class="data">' +
      note +
      '</div>' +
      extra +
      (bars.length ? '<small>' + t('答对 / 总数', 'CORRECT / TOTAL') + '</small>' : '') +
      bars
        .map(
          ([label, a, b]) =>
            '<div class="bar"><span>' +
            label +
            '</span><div><i></i></div><strong>' +
            a +
            '/' +
            b +
            '</strong></div>',
        )
        .join('')
    document
      .querySelectorAll('.bar i')
      .forEach((el, n) => (el.style.width = (100 * bars[n][1]) / bars[n][2] + '%'))
  }
  Array.from(buttons.children).forEach((b, n) => (b.onclick = () => show(n)))
  show(i === 6 ? 1 : 0)
}
try {
  const [m, g, p] = await Promise.all([get('models.json'), get('review.json'), get('../rsi/run.json')])
  model = m
  runs = g
  scores = p.final.test
  $('#lang').onclick = () => {
    en = !en
    localStorage.lang = t('zh', 'en')
    render()
  }
  const navigate = () => {
    render()
    if (ids.includes(location.hash.slice(1))) $('article').scrollIntoView()
  }
  window.addEventListener('hashchange', navigate)
  navigate()
} catch (e) {
  $('#main').textContent = t('加载失败，请刷新页面。', 'Could not load the replay. Please refresh.')
  console.error(e)
}
