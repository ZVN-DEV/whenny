import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

const cli = process.env.WHENNY_TEST_CLI || fileURLToPath(new URL('../dist/index.js', import.meta.url))
const { version } = createRequire(import.meta.url)('../package.json')

function exchange(messages) {
  const input = messages.map(m => typeof m === 'string' ? m : JSON.stringify({ jsonrpc: '2.0', ...m })).join('\n') + '\n'
  const output = execFileSync(process.execPath, [cli, 'mcp'], { input, encoding: 'utf8', timeout: 10000 })
  assert.ok(output.endsWith('\n'), 'stdout must contain newline-delimited JSON')
  return output.trimEnd().split('\n').map(line => JSON.parse(line))
}

test('stdio negotiates a version and serves real Whenny tools without replying to notifications', () => {
  const responses = exchange([
    { id: 0, method: 'initialize', params: {
      protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'test', version: '1' },
    } },
    { method: 'notifications/initialized' },
    { id: 1, method: 'tools/list' },
    { method: 'notifications/cancelled', params: { requestId: 1 } },
    { id: 'duration', method: 'tools/call', params: { name: 'format_duration', arguments: { seconds: 3661, style: 'clock' } } },
    { id: 3, method: 'ping' },
  ])
  assert.deepEqual(responses.map(r => r.id), [0, 1, 'duration', 3])
  for (const response of responses) assert.equal(response.jsonrpc, '2.0')
  const [init, list, call, ping] = responses.map(r => r.result)
  assert.equal(init.protocolVersion, '2025-11-25')
  assert.deepEqual(init.serverInfo, { name: 'whenny', version })
  assert.deepEqual(init.capabilities.tools, {})
  assert.ok(list.tools.some(t => t.name === 'add_business_days'))
  assert.ok(list.tools.every(t => t.inputSchema.type === 'object'))
  assert.deepEqual(call.content, [{ type: 'text', text: '1:01:01' }])
  assert.deepEqual(ping, {})
})

test('stdio separates malformed messages, protocol errors and tool errors', () => {
  const responses = exchange([
    '{',
    { id: 4, method: 'unknown' },
    { id: 5, method: 'tools/call', params: { name: 'unknown' } },
    { id: 6, method: 'tools/call', params: { name: 'format_duration', arguments: {} } },
    { id: 7, method: 'ping' },
  ])
  assert.deepEqual(responses.slice(0, 3).map(r => r.error.code), [-32700, -32601, -32602])
  assert.equal(responses[3].result.isError, true)
  assert.match(responses[3].result.content[0].text, /seconds/)
  assert.deepEqual(responses[4].result, {})
})
