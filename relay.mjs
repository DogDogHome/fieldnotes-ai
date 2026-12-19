// Editable draft → human decision → local export. No email, calendar or external write credentials.
export function relay(lab, t) {
  lab.replaceChildren()
  const make = (tag, text) => {
    const n = document.createElement(tag)
    n.textContent = text || ''
    return n
  }
  const prompt = make('textarea')
  prompt.maxLength = 1000
  prompt.rows = 5
  prompt.setAttribute('aria-label', 'Task')
  const imported = sessionStorage.scoutHandoff
  prompt.value =
    imported ||
    t(
      '把调研 Agent 的检索实验整理成一份可复现的面试演示，发给面试官前先让我检查。',
      'Prepare a reproducible research agent demo for my interview. Let me review it before sharing.',
    )
  sessionStorage.removeItem('scoutHandoff')
  const run = make('button', t('生成行动清单 ↗', 'Generate action plan ↗'))
  run.className = 'primary'
  const out = make('div')
  out.id = 'out'
  out.setAttribute('aria-live', 'polite')
  lab.append(
    make(
      'small',
      imported ? t('已导入 Scout 结论 · 可编辑', 'EDITABLE HANDOFF FROM SCOUT') : 'RELAY / DEEPSEEK FLASH',
    ),
    prompt,
    make(
      'p',
      t(
        '提交后由 DeepSeek 生成。与 Scout 共用体验额度，请勿输入隐私。',
        'Uses DeepSeek and the shared Scout quota. No private data.',
      ),
    ),
    run,
    out,
  )
  const preview = make('button', t('试用本地审批', 'Preview review flow'))
  lab.insertBefore(preview, out)
  if (location.hostname.endsWith('.github.io')) {
    run.remove()
    lab.querySelector('p').textContent = t(
      '这里可以离线体验人工审批。实时生成请使用原站。',
      'Review a local example here. Live generation runs on the original site.',
    )
    const live = make('a', t('打开实时版 ↗', 'Open live version ↗'))
    live.href = 'https://23.95.192.150/#project-0'
    lab.insertBefore(live, out)
  } else if (location.hostname === '23.95.192.150') {
    const note = lab.querySelector('p')
    run.disabled = true
    fetch('/api/health', { cache: 'no-store', signal: AbortSignal.timeout(5000) })
      .then((response) => {
        if (!response.ok) throw new Error('Offline')
        run.disabled = false
      })
      .catch(() => {
        run.remove()
        prompt.readOnly = true
        note.textContent = t(
          '实时生成已暂停。点击下方按钮，用固定示例体验本地审批。',
          'Live generation is paused. Use the sample below to try the local review flow.',
        )
      })
  }
  function show(data) {
    out.replaceChildren()
    out.append(
      make(
        'small',
        data.tokens
          ? 'DeepSeek · ' + data.tokens + ' tokens'
          : t('本地示例 · 未调用模型', 'Example · offline'),
      ),
      make('h3', data.goal),
    )
    const inputs = data.steps.map(({ action, check }, i) => {
      const field = make('input')
      field.type = 'text'
      field.maxLength = 220
      field.value = action
      field.setAttribute('aria-label', 'Action ' + (i + 1))
      out.append(make('b', t('步骤 ', 'Step ') + (i + 1)), field, make('p', t('验收：', 'Check: ') + check))
      return field
    })
    const risk = make('p', data.risk)
    risk.className = 'results'
    const accept = make('button', t('批准此版本', 'Approve version')),
      reject = make('button', t('拒绝', 'Reject'))
    const controls = make('div')
    controls.append(accept, reject)
    out.append(risk, controls)
    reject.onclick = () => {
      out.replaceChildren(make('p', t('已拒绝，没有发送任何内容。', 'Cancelled. Nothing sent.')))
    }
    accept.onclick = () => {
      if (inputs.some((n) => !n.value.trim())) return
      inputs.forEach((n) => (n.disabled = true))
      const text = [
        data.goal,
        ...inputs.map((n, i) => i + 1 + '. ' + n.value + '\n   ' + data.steps[i].check),
        data.risk,
      ].join('\n\n')
      const download = make('button', t('下载清单 ↓', 'Download ↓'))
      download.onclick = () => {
        const a = make('a')
        a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
        a.download = 'relay-plan.txt'
        a.click()
        setTimeout(() => URL.revokeObjectURL(a.href), 5000)
      }
      controls.replaceChildren(
        make('small', t('已批准 · 仅本地导出', 'Approved · local export only')),
        download,
      )
    }
  }
  prompt.oninput = () => out.replaceChildren()
  preview.onclick = () =>
    show({
      goal: t('面试演示', 'Interview walkthrough'),
      steps: [
        {
          action: t('运行检索基准测试', 'Run retrieval benchmark'),
          check: t('保存逐题排名。', 'Save per-query ranks.'),
        },
        {
          action: t('比较两种检索策略', 'Compare retrieval policies'),
          check: t('解释一个退步的案例。', 'Explain one regression.'),
        },
      ],
      risk: t('不要把测试集结果外推到线上。', 'Do not generalize from fixtures to production.'),
    })
  run.onclick = async () => {
    if (prompt.value.trim().length < 3) {
      out.textContent = t('请补充任务内容。', 'Add a task.')
      return
    }
    run.disabled = preview.disabled = prompt.disabled = true
    out.textContent = t('正在拆解任务…', 'Planning…')
    try {
      const r = await fetch('/api/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Scout': '1' },
        body: JSON.stringify({ task: prompt.value.trim(), language: t('zh', 'en') }),
        signal: AbortSignal.timeout(35000),
      })
      if (!r.ok) throw Error(String(r.status))
      show(await r.json())
    } catch (e) {
      out.textContent =
        e.message === '429'
          ? t('额度已用完，可试用本地审批。', 'Quota reached. Use offline preview.')
          : t('请求未完成，可使用本地示例。', 'Unavailable. Try the local preview.')
    } finally {
      run.disabled = preview.disabled = prompt.disabled = false
    }
  }
}
