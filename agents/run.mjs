import { plan, retrieve, sources } from '../public/agents.mjs'
import { pathToFileURL } from 'node:url'

export async function run(mode, question, chat) {
  const research = mode === 'research'
  if (!['assistant', 'research'].includes(mode) || !question?.trim())
    throw Error('Use assistant|research "question"')
  const name = research ? 'search_notes' : 'plan_task'
  const messages = [
    {
      role: 'system',
      content: research
        ? 'Search notes before answering. Use only returned evidence. Return one line per claim ending in a reference like [1]. Do not invent citations.'
        : 'Call plan_task with the original request before drafting. Never claim delivery. Only draft, the operator must review.',
    },
    { role: 'user', content: question },
  ]
  const tools = [
    {
      type: 'function',
      function: {
        name,
        description: research
          ? 'Search curated research notes by keyword'
          : 'Plan a task without executing external actions',
        parameters: {
          type: 'object',
          properties: { query: { type: 'string' } },
          required: ['query'],
          additionalProperties: false,
        },
      },
    },
  ]
  const seen = new Set(),
    trace = []
  let state
  for (let i = 0; i < 5; i++) {
    const msg = await chat({ messages, tools })
    messages.push(msg)
    if (!msg.tool_calls?.length) {
      if (!trace.length || !msg.content?.trim()) throw Error('Missing tool evidence or output')
      if (research) {
        if (!seen.size) return { trace, answer: null, references: [] }
        for (const line of msg.content.split('\n').filter((l) => l.trim())) {
          const refs = [...line.matchAll(/\[(\d+)\]/g)]
          if (!refs.length || refs.some((r) => !seen.has(+r[1]))) throw Error('Unverified citation ID')
        }
      }
      return {
        trace,
        state,
        answer: msg.content,
        references: [...seen].map((n) => [n, sources[n - 1][1]]),
      }
    }
    for (const call of msg.tool_calls) {
      const f = call.function,
        q = f.arguments?.query
      if (f.name !== name || typeof q !== 'string' || !q.trim() || q.length > 180 || trace.length >= 6)
        throw Error('Rejected tool call')
      // Preserve intent: the model cannot rewrite away a request for external action.
      const result = research
        ? retrieve(q).map(({ id }) => {
            seen.add(id + 1)
            return { id: id + 1, note: sources[id][4] }
          })
        : (state = plan(question))
      trace.push({ name, round: i + 1, results: research ? result.length : result.status })
      messages.push({ role: 'tool', tool_name: name, content: JSON.stringify(result) })
    }
  }
  throw Error('Step budget exhausted')
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , mode, ...words] = process.argv,
    q = words.join(' ')
  if (!process.env.OLLAMA_MODEL)
    console.log(mode === 'research' ? retrieve(q).map((x) => sources[x.id]) : plan(q))
  else
    console.log(
      JSON.stringify(
        await run(mode, q, async (body) => {
          const res = await fetch('http://127.0.0.1:11434/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...body, model: process.env.OLLAMA_MODEL, stream: false }),
            signal: AbortSignal.timeout(90000),
          })
          if (!res.ok) throw Error('Ollama HTTP ' + res.status)
          return (await res.json()).message
        }),
        null,
        2,
      ),
    )
}
