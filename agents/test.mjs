import test from 'node:test'
import assert from 'node:assert/strict'
import { run } from './run.mjs'
import { plan, decide, retrieve } from '../public/agents.mjs'
import { iou, nms } from '../public/vision.mjs'
const tool = (name, query) => ({ tool_calls: [{ function: { name, arguments: { query } } }] })
const stub =
  (...a) =>
  async () =>
    a.shift()
test('approval cannot be dropped by model', async () => {
  const out = await run(
    'assistant',
    'send email',
    stub(tool('plan_task', 'write draft'), { content: 'proposal' }),
  )
  assert.equal(out.state.status, 'pending')
  assert.equal(decide(out.state, false).status, 'cancelled')
  assert.throws(() => decide(decide(out.state, true), true))
})
test('unknown tools fail closed', () =>
  assert.rejects(run('assistant', 'hello', stub(tool('shell', 'x'))), /Rejected/))
test('budget stops loops', () =>
  assert.rejects(
    run('research', 'MCP', async () => tool('search_notes', 'MCP')),
    /budget/,
  ))
test('bilingual retrieval', () => {
  for (const q of ['权限', 'MCP']) assert.equal(retrieve(q)[0].id, 1)
})
test('empty results abstain', async () =>
  assert.equal(
    (await run('research', 'snow', stub(tool('search_notes', 'snow'), { content: 'claim' }))).answer,
    null,
  ))
test('unseen citation rejected', () =>
  assert.rejects(
    run('research', 'rag', stub(tool('search_notes', 'rag'), { content: 'claim [1]' })),
    /citation/,
  ))
test('source resolves', async () =>
  assert.equal(
    (await run('research', 'rag', stub(tool('search_notes', 'rag'), { content: 'claim [3]' })))
      .references[0][0],
    3,
  ))
test('duplicate boxes suppressed', () => {
  const a = { x: 0, y: 0, w: 8, h: 8, score: 1 }
  assert.equal(iou(a, a), 1)
  assert.equal(nms([a, a], 0.35).length, 1)
})
test('draft is local', () => assert.equal(plan('write').status, 'ready'))
import { respond } from './mcp.mjs'
const rpc = (method, params) => respond({ id: 1, jsonrpc: '2.0', method, params })
test('MCP discovery', () => assert.equal(rpc('tools/list').result.tools.length, 2))
test('MCP approval', () =>
  assert.equal(
    JSON.parse(
      rpc('tools/call', { name: 'plan_task', arguments: { query: '发送' } }).result.content[0].text,
    ).status,
    'pending',
  ))
test('MCP checks schema', () =>
  assert.equal(
    rpc('tools/call', { name: 'search_notes', arguments: { query: 'MCP', other: 1 } }).error.code,
    -32602,
  ))
