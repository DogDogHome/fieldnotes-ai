// Deterministic core shared by the blog, tests, and optional model adapter.
export const sources = [
  [
    'Anthropic · Building effective agents',
    'https://www.anthropic.com/research/building-effective-agents',
    'agent workflow routing autonomy tool cost 工作流 自主 工具 路由 成本',
    '步骤可预先定义时先用工作流。路径依赖中间结果时，再让模型选择下一步。',
    'Start with a workflow for predictable steps. Let a model choose the next action when observations change the path.',
  ],
  [
    'MCP · Tools',
    'https://modelcontextprotocol.io/specification/2025-06-18/server/tools',
    'tools mcp approval permissions human agent schema 工具 权限 确认 审批 安全',
    '把工具的输入约束写进 schema，让用户能查看并拒绝敏感调用。',
    'Declare input constraints in a tool schema and expose sensitive calls for human review.',
  ],
  [
    'Anthropic · Contextual Retrieval',
    'https://www.anthropic.com/news/contextual-retrieval',
    'rag retrieval bm25 rerank search evidence 召回 检索 引用 重排 证据 上下文',
    '为片段补充文档背景，再组合关键词和向量检索，依需要对候选重排。',
    'Add document context to chunks, combine lexical and embedding search, then rerank candidates as needed.',
  ],
  [
    'Anthropic · Demystifying evals',
    'https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents',
    'agent eval evaluation trace tools retry 评测 评估 轨迹 测试 工具',
    '同时保留执行轨迹和最终环境状态，区分模型声称完成与任务真正完成。',
    'Keep both the trace and resulting state to distinguish a claim of success from a completed task.',
  ],
  [
    'UCI · Optical Recognition',
    'https://archive.ics.uci.edu/dataset/80/optical+recognition+of+handwritten+digits',
    'dataset digits image classification 数据集 图像 数字 分类',
    '每个数字由 64 个块的像素统计描述，适合低成本分类实验。',
    'Each digit is represented by 64 block counts, a compact input for classification.',
  ],
  [
    'COCO · Detection evaluation',
    'https://cocodataset.org/dataset/detection-eval.htm',
    'detection iou map evaluation image metrics 检测 目标 评估 指标 图像',
    'COCO 在多个 IoU 阈值下评估精度，单个阈值的查准率不能代替 mAP。',
    'COCO averages over multiple IoU thresholds. Single-threshold precision is not mAP.',
  ],
]
export function retrieve(query) {
  const q = query.toLowerCase().slice(0, 300)
  const terms = new Set(q.match(/[a-z0-9]+/g) || [])
  const docs = sources.map((s) => s[2].split(' '))
  return docs
    .map((doc, id) => {
      const hits = doc.filter((t) => terms.has(t) || (/[一-龥]/.test(t) && q.includes(t)))
      const score = hits.reduce(
        (s, t) => s + Math.log(1 + docs.length / docs.filter((d) => d.includes(t)).length),
        0,
      )
      return { id, hits, score }
    })
    .filter((d) => d.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
}
export function plan(task) {
  if (typeof task !== 'string' || !task.trim() || task.length > 180) throw Error('Invalid task')
  const send = /发送|发给|邮件|send|email|publish|发布/i.test(task)
  const lookup = /检索|调研|搜索|资料|research|find|search/i.test(task)
  const steps = lookup ? ['search', 'draft'] : ['draft']
  if (send) steps.push('review')
  return {
    task: task.trim(),
    steps,
    status: send ? 'pending' : 'ready',
    evidence: lookup ? retrieve(task).map((d) => d.id) : [],
  }
}
export function decide(p, allow) {
  if (p.status !== 'pending') throw Error('No pending action')
  return { ...p, status: allow ? 'simulated' : 'cancelled' }
}
