const $ = (s) => document.querySelector(s)
const hub = 'https://github.com/MrYakBuilds/'
const repo = hub + 'fieldnotes-ai/blob/main/'
const old = hub + 'Quantum-Ecosystem-for-Efficient-Medical-Imaging'
const ids = ['catalog', 'text', 'cnn', 'mri', 'attention', 'pair', 'chain', 'listing', 'graph', 'rsi']
let en = localStorage.lang === 'en'
const t = (a, b) => (en ? b : a)
const link = (url, label) => '<a href="' + url + '">' + label + '</a>'
const number = (i) => String(i + 1).padStart(2, '0')
let model, runs, scores, studies, listings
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
    [
      '2022–24',
      link('#catalog', t('硕士阶段 · 数据采集与清洗', 'Graduate work · data collection')),
      t(
        '我在 Kaggle 学习和找数据，主要用天池的中医药数据集。从采集、整理和清洗开始，用 scikit-learn 做分类。',
        'I used Kaggle for study and dataset discovery. I worked mainly with traditional Chinese medicine datasets from Tianchi, collecting and cleaning records before training scikit-learn classifiers.',
      ),
    ],
    [
      t('硕士阶段', 'Graduate work'),
      link('#pair', t('中药材识别与 MRI 分类', 'Herb recognition and MRI classification')),
      t(
        '我用视觉模型识别和解析天池的中药材图片，也做过 MRI 图像分类。从 CNN 学到 Transformer 后，我开始尝试让大模型生成的文字与图像标注逐条对应。',
        'I explored visual recognition of medicinal materials using Tianchi images and studied MRI classification separately. I moved from CNNs to Transformers and experimented with aligning LLM text with image annotations.',
      ),
    ],
    [
      '2025',
      link('#chain', t('电商经历与 LangChain', 'E-commerce and LangChain')),
      t(
        '硕士阶段之后我做了电商。2025 年开始研究大模型和 LangChain。回看电商场景，我最想验证的是，模型引用的商品规格是否适用于当前款式和市场。',
        'After graduate study I worked in e-commerce. In 2025 I began exploring LLMs and LangChain. One problem I now use to test a chain is whether a cited specification applies to the right variant and market.',
      ),
    ],
    [
      '2026.05',
      link(
        hub + 'awesome-generative-engine-optimization',
        t('生成式搜索 · 学习用 Fork', 'Generative search · study fork'),
      ),
      t(
        '从商品信息延伸到生成式搜索，关注答案如何选取来源。',
        'From product data to how generative search selects sources.',
      ),
    ],
    [
      '2026.11',
      link(
        hub + 'Awesome-Autonomous-Research-Agent',
        t('研究型 Agent · 学习用 Fork', 'Research agents · study fork'),
      ),
      t(
        '整理自主调研相关资料，关注检索和证据核查。',
        'Exploring retrieval and evidence checks in autonomous research.',
      ),
    ],
    [
      '2026.12',
      link('../rsi/', t('公开实验与复现', 'Published experiments')),
      t(
        '用 Scout 回放检索过程，用 LangGraph 演示人工复核，再用 Prompt Lab 比较五轮提示词修改和随机顺序。',
        'Replay retrieval in Scout, trace handoffs in LangGraph and compare five prompt edits with a shuffled control in Prompt Lab.',
      ),
    ],
    ['2026.12',link('../returns/#ledger',t('电商对账','Returns ledger')),t('一张订单有多笔申请。先从 CSV 导入实付和历史退款，合并同订单的申请，计算还有多少钱可以预留。','Import paid amounts and prior credits, group claims by order and measure the remaining balance.')],
    ['2026.12',link('../returns/#policy',t('LangChain 条款检索','LangChain policy search')),t('把商品核验时用过的市场和日期约束迁移到退货条款。即使关键词匹配，也要保留同时生效且相互冲突的要求。','Carry market and date constraints from listings into return policies. Even a strong keyword match cannot hide a contradictory rule.')],
    ['2026.12',link('../returns/#desk',t('LangGraph 多角色复核','LangGraph review desk')),t('由财务、条款和凭证三个角色分别核对。主控汇总后交人工审批。我用两笔并发请求测试，确保预留总额不超过订单余额。公开版回放模拟数据。','Balance, terms and evidence reviewers report to a supervisor before human approval. A concurrency test checks competing reservations. The public replay uses fictional data.')],
    ['2026.12',link('../returns/team.html',t('真实模型协作与复盘','Model collaboration and repair')),t('用 Qwen3-4B 给九张模拟售后工单做复核。第一次提示词修改没有通过选版。我加入只读工具和错题示例，再用新工单检验改动。','I ran Qwen3-4B on nine fictional cases. Prompt edits failed the first gate. I added read-only tools and examples and checked the changes on fresh tickets.')],
    ['2026.12',link('../returns/lead.html',t('主控分单与自我修订','Coordinator routing and revision')),t('我固定三个角色的投票，用 4B 和 14B 主控各做三轮修订。两张投票完全相同的工单，一张需要补凭证，另一张藏着条款冲突。只看三票，主控能知道区别吗？','I froze three specialist votes and ran three rounds of edits with each model. Two cases share identical votes. One needs evidence, the other hides a policy conflict. Can the coordinator tell them apart?')],
    ['2026.12',link('../returns/inquiry.html',t('主控查证与策略学习','Learning when to check evidence')),t('我把条款期限放进只读工具，主控先决定要不要查。用 40 张模拟工单比较查证前后的得失，再用 24 张选版，最后在 48 张保留工单上统计纠错与误拦。自改建议在新题上失效后，我又用 96 张工单比较模型复核与程序核算。','I put return limits behind a read-only tool. I compared the value of checking on 40 synthetic cases, selected a policy on 24 and measured fixes and harms on 48 held-out cases. After the edit failed, I compared a model and a calculator on 96 new tickets.')],
    ['2026.12',link('../returns/memory.html',t('规则漂移与长期记忆','Drift and long-term memory')),t('纽约市调整出租车收费后，直接覆盖模型会怎样？我用六个月的 TLC 公开记录，比较冻结、覆盖、混合回放和按日期取版。试试把更新推迟 30 天，观察旧策略还会用多久。','I replayed six months of NYC TLC records and compared freezing, overwriting, pooling old and new data, and dated versions. Try delaying updates by 30 days.')],
    ['2026.12',link('../returns/conflict.html',t('选择性遗忘与规则冲突','Selective forgetting and conflicting versions')),t('我对照 10 个 IANA 版本，发现同一地区的旧版和新版可能一致，中间一版却相差一小时。试着只保留两份常用日历，再切断档案查询，看主控何时必须暂停回答。','I compared ten IANA releases. Earlier and later releases can agree while a short-lived change differs by an hour. Try limiting the cache to two calendars and taking the archive offline.')],
    ['2026.12',link('../returns/meta.html',t('元认知与求助决策','Metacognition and deferral')),t('在商品搜索里，初判错了，读更多详情就能改对吗？把一次误判的代价从 2 调到 4，观察主控改变了哪些决定。再看同样的查证次数，如果随机分给不同商品，预期会错多少单。','Does reading a longer listing fix a bad match? Raise the price of one mistake from 2 to 4. Compare the router with random assignment at the same number of checks.')],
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
        '复盘 2025 年学习链式调用的思路。用现在的 LangChain Core 重写，第一步按字段匹配检查规则，第二步为每条规则附上编号。试着把前面几课的报告送入同一条链。',
        'Revisiting my 2025 study of chains with a fresh LangChain Core implementation. First match fields to a small rulebook, then attach a source ID to each rule. Try three reports from earlier lessons.',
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
  lessons.unshift([
    t('中药材数据', 'Herb data'),
    t('一份目录里有多少条独立记录？', 'How many unique records are there?'),
    t(
      '读研时，我先学习如何采集和清洗中医药数据，再用 scikit-learn 做分类。这次用 42 行自拟目录重建清洗流程，按资料类型区分目录、照片和文献。切换步骤，检查哪些数据被保留。',
      'I began with data cleaning before training classifiers. This reconstruction uses 42 fictional metadata rows for catalog entries, photos and references. Follow each step to see what survives.',
    ),
    t(
      '统一全角字符和空格后，Ｍ００-０ 和 M00-0 指向同一条陈皮目录。相同编号下的矛盾标签要单独核对，不能直接保留最后一行。',
      'After normalizing width and spaces, Ｍ００-０ and M00-0 identify the same record. Conflicting labels under one ID need review. Keeping the last row hides the conflict.',
    ),
    t(
      '保留三种未参与训练的药材，观察字符 TF-IDF 与逻辑回归的结果。标题包含明显的类型提示，九条测试记录只能检验数据流程。这里没有使用原始天池数据。',
      'Hold out three materials and inspect character TF-IDF with logistic regression. Obvious title cues and only nine test records make this a pipeline check. The original Tianchi dataset is not included.',
    ),
  ])
  lessons.splice(5, 0, [
    t('图文对齐', 'Image & text'),
    t('标注错一行，融合还有用吗？', 'What if the notes shift by one row?'),
    t(
      '我在中药材图像分析中接触了识别与标注。这里用公开手写数字做受控实验。图像模型只能看左半边，另一模型读取完整图像的 16 个区域亮度词。两者的类别概率取平均。',
      'My earlier work included medicinal material recognition and annotation. In this controlled digits experiment, one model sees the left half of each image. Another reads 16 brightness tokens from the full image. Average their class probabilities.',
    ),
    t(
      '两种输入来自同一张图。文字里有右半边的信息，所以对齐后有提升。把测试标注循环移一行，两个模型都没变，融合结果却比只看左半边更差。',
      'The tokens contain information from the hidden half. Rotate test annotations by one row and the same two models now do worse together than the partial image alone.',
    ),
    t(
      '导入标注时按样本 ID 关联，检查重复和缺失，再做错位对照。这次用规则生成描述，没有调用 LLM，也没有使用患者或药材原图。',
      'Join annotations by sample ID and check for duplicates and missing pairs. These notes are programmatic. No LLM, patient data or original herb images were used.',
    ),
  ])
  lessons.splice(7, 0, [
    t('商品核验', 'Listing check'),
    t('昨天的包装规格，今天还能用吗？', 'Is yesterday’s pack size still valid?'),
    t(
      '把电商里的规格核验写成一条 LangChain 流程。模拟商品页声称每包 12 件。先匹配款式和市场，再找当日已生效的最新资料。切换日期、款式和市场查看结果。',
      'A LangChain workflow checks fictional listing claims. Match the SKU and market, then retrieve the latest specification effective on the claim date. Try the six cases.',
    ),
    t(
      '小号商品在中国市场从每包 12 件改成 10 件，欧盟资料仍写 12 件。只查关键词会找到看起来正确的旧证据。找不到适用资料时，流程把问题交给人。',
      'The small pack changed from 12 to 10 units in CN. The EU sheet still lists 12. Keyword search can find plausible but stale evidence. Missing evidence triggers human review.',
    ),
    t(
      '给同一天再加一份数量冲突的资料。代码里有这个测试。所有日期、编号和规格均为虚构，流程没有连接真实店铺。',
      'Add a conflicting sheet on the same date and inspect the test in the source. All dates, IDs and quantities are fictional. No store is connected.',
    ),
  ])
  let i = ids.indexOf(location.hash.slice(1))
  if (i < 0) i = 0
  const row = lessons[i]
  const src =
    {
      rsi: 'public/rsi/run.json',
      catalog: 'labs/alignment.py',
      pair: 'labs/alignment.py',
      listing: 'labs/listings.py',
      chain: 'labs/review.py',
      graph: 'labs/review.py',
    }[ids[i]] || 'labs/classify.py'
  $('#main').innerHTML =
    '<div class="intro" id="journey"><small>FIELDNOTES / 01 — 10</small><h1>' +
    title +
    '</h1><p>' +
    t(
      '从硕士期间的中药材识别，到电商和大模型应用，我一直关心模型在什么条件下会出错。下方按学习经历排列，十节实验于 2026 年 12 月重新实现。',
      'From graduate research to e-commerce and AI, I keep asking when predictions fail. The timeline follows my studies. All ten experiments were built or revisited in December 2026.',
    ) +
    '</p></div><div class="history">' +
    history
      .map(
        ([y, l, d], idx) =>
          (idx === 2
            ? '<h3 id="recent">' +
              t('2025 年 6 月至今 · 从电商到 Agent', 'June 2025 to present · From e-commerce to agents') +
              '</h3>'
            : '') +
          '<div><b>' +
          y +
          '</b>' +
          l +
          '<span>' +
          d +
          '</span></div>',
      )
      .join('') +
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
      i === 9 ? '../rsi/' : '#' + ids[i + 1],
      (i === 9 ? 'Prompt Lab' : t('下一课', 'Next') + ' · ' + lessons[i + 1][0]) + ' →',
    ) +
    '</div></article></div>'
  interactive(i)
}
function interactive(i) {
  const d = model.digits,
    r = model.route
  const opts = [
    [t('原始', 'Raw'), t('清洗', 'Clean'), t('分类', 'Classify')],
    ['Oslo → Lima', 'Lima → Oslo'],
    [t('原图', 'Clean'), t('右移 1 px', 'Shift 1 px')],
    [t('按切片', 'Slices'), t('按身份', 'Identities')],
    [t('无位置向量', 'No position'), t('加入位置', 'Position')],
    [t('按 ID 对齐', 'By ID'), t('错开一行', 'Shift notes')],
    [t('切片', 'Slices'), t('身份', 'Groups'), 'CNN', t('空报告', 'Empty')],
    [
      t('变更前', 'Before'),
      t('变更后', 'After'),
      t('错款', 'Variant'),
      t('欧盟', 'EU'),
      t('缺资料', 'Missing'),
      t('未生效', 'Future'),
    ],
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
    const id = ids[i]
    if (id === 'catalog') {
      const c = studies.catalog
      if (k === 0) {
        note = t('原始记录 ', 'Raw rows ') + c.raw
        extra = '<p>Ｍ００-０　陈 皮 目录索引<br>M00-0　陈皮目录索引</p>'
      } else if (k === 1) {
        note = t('保留记录 ', 'Kept ') + c.kept + ' / ' + c.raw
        extra =
          '<p>' +
          t('缺失字段', 'Missing fields') +
          ' ' +
          c.missing +
          ' · ' +
          t('重复', 'Duplicates') +
          ' ' +
          c.duplicates +
          ' · ' +
          t('冲突行', 'Conflicts') +
          ' ' +
          c.conflict_rows +
          '</p>'
      } else {
        note =
          t('按药材分组 · 训练 ', 'Grouped by material · train ') +
          c.train +
          t(' 条，测试 ', ' / test ') +
          c.n
        bars.push(['TF-IDF', c.correct, c.n])
        extra =
          '<p>' +
          c.examples
            .slice(0, 3)
            .map(
              (x) =>
                x.title +
                ' → ' +
                t({ catalog: '目录', photo: '照片', source: '文献' }[x.predicted], x.predicted),
            )
            .join('<br>') +
          '</p>'
      }
    } else if (id === 'pair') {
      const a = studies.paired,
        b = k ? a.offset : a.aligned
      note = t('错位样本 ', 'Mismatched ') + b.mismatched + ' / ' + a.n
      bars.push(
        [t('半幅图像', 'Half image'), a.image, a.n],
        [t('区域描述', 'Notes'), b.text, a.n],
        [t('融合', 'Fusion'), b.fusion, a.n],
      )
    } else if (id === 'listing') {
      const a = listings[k],
        [sku, market, date, count] = a.claim
      note = [sku, market, date].join(' · ')
      extra =
        '<p>' +
        t('商品页数量 ', 'Listing ') +
        count +
        ' / ' +
        t('资料数量 ', 'Source ') +
        (a.pack ?? '—') +
        '</p><div class="trace"><b>' +
        (a.sources.join(', ') || t('无适用来源', 'No source')) +
        '</b> → <b>' +
        t({ match: '一致', conflict: '冲突', review: '人工复核' }[a.status], a.status) +
        '</b></div>'
    } else if (id === 'text') {
      const a = r.examples.find((x) => x.route === (k ? 'lima to oslo' : 'oslo to lima'))
      note = t('真实出发地 ', 'Origin ') + a.gold + ' · ' + t('预测 ', 'Prediction ') + a.bow
      bars.push(['BoW', r.bow, r.n])
    } else if (id === 'cnn') {
      const v = k ? d.shift : d.clean
      bars.push(['3-NN', v.knn, d.n], ['CNN', v.cnn, d.n])
    } else if (id === 'mri') {
      const s = k ? model.split.group : model.split.slice
      note = t('跨集合重复身份数 ', 'Shared subjects ') + s.shared
      bars.push(['1-NN', s.correct, s.n])
    } else if (id === 'attention') {
      bars.push(['BoW', r.bow, r.n], ['Encoder', k ? r.position : r.unordered, r.n])
    } else if (id === 'chain' || id === 'graph') {
      const v =
        runs[
          (id === 'chain'
            ? ['slice', 'group', 'digits', 'missing']
            : ['slice', 'missing', 'boundary', 'control'])[k]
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
      if (id === 'graph')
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
  show(i === 9 ? 1 : 0)
}
try {
  const [m, g, p, a, l] = await Promise.all([
    get('models.json'),
    get('review.json'),
    get('../rsi/run.json'),
    get('alignment.json'),
    get('listings.json'),
  ])
  studies = a
  listings = l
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
    else if (location.hash === '#recent') $('#recent').scrollIntoView()
  }
  window.addEventListener('hashchange', navigate)
  navigate()
} catch (e) {
  $('#main').textContent = t('加载失败，请刷新页面。', 'Could not load the replay. Please refresh.')
  console.error(e)
}
