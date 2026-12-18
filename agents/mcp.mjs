// Small, read-only MCP stdio server. No access to a shell, network or filesystem tools.
import { createInterface } from 'node:readline'
import { pathToFileURL } from 'node:url'
import { plan, retrieve, sources } from '../public/agents.mjs'

const tools = [
  ['plan_task', 'Plan a task and return its approval state. Does not execute actions.'],
  ['search_notes', 'Search a small bilingual AI engineering reference collection.'],
].map(([name, description]) => ({
  name,
  description,
  inputSchema: {
    type: 'object',
    properties: { query: { type: 'string', minLength: 1, maxLength: 180 } },
    required: ['query'],
    additionalProperties: false,
  },
}))

export function respond(request) {
  const { id, method, params } = request ?? {}
  const ok = (result) => ({ jsonrpc: '2.0', id, result })
  const fail = (code, message) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message } })
  if (request?.jsonrpc !== '2.0' || typeof method !== 'string') return fail(-32600, 'Invalid request')
  if (id === undefined) return
  switch (method) {
    case 'initialize':
      return ok({
        protocolVersion: '2025-06-18',
        capabilities: { tools: {} },
        serverInfo: { name: 'fieldnotes', version: '1.0.0' },
      })
    case 'ping':
      return ok({})
    case 'tools/list':
      return ok({ tools })
    case 'tools/call': {
      const name = params?.name,
        args = params?.arguments,
        q = args?.query
      if (
        !tools.some((t) => t.name === name) ||
        typeof q !== 'string' ||
        !q.trim() ||
        q.length > 180 ||
        Object.keys(args).length !== 1
      )
        return fail(-32602, 'Unknown tool or invalid arguments')
      const result =
        name === 'plan_task'
          ? plan(q)
          : retrieve(q).map(({ id, score }) => {
              const [title, url, , zh, en] = sources[id]
              return { id: id + 1, title, url, score, zh, en }
            })
      return ok({ content: [{ type: 'text', text: JSON.stringify(result) }] })
    }
    default:
      return fail(-32601, 'Method not found')
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for await (const line of createInterface({ input: process.stdin })) {
    try {
      const res = respond(JSON.parse(line))
      if (res) console.log(JSON.stringify(res))
    } catch {
      console.log(
        JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }),
      )
    }
  }
}
