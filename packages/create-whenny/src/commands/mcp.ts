import { createInterface } from 'node:readline'
import { executeMcpTool, getMcpTools } from 'whenny'

declare const __CLI_VERSION__: string

const protocols = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05']
const tools = getMcpTools().map(({ name, description, parameters }) => ({
  name, description, inputSchema: parameters,
}))

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function failure(id: string | number | null, code: number, message: string) {
  return { jsonrpc: '2.0', id, error: { code, message } }
}

function handle(request: unknown) {
  if (!isObject(request) || request.jsonrpc !== '2.0' || typeof request.method !== 'string') {
    return failure(null, -32600, 'Invalid request')
  }
  const { id, method, params } = request
  if (id === undefined) return // Notifications never receive a response.
  if (typeof id !== 'string' && typeof id !== 'number') {
    return failure(null, -32600, 'Invalid request id')
  }
  const reply = (result: unknown) => ({ jsonrpc: '2.0', id, result })
  switch (method) {
    case 'initialize': {
      const version = isObject(params) ? params.protocolVersion : undefined
      return reply({
        protocolVersion: typeof version === 'string' && protocols.includes(version) ? version : protocols[0],
        serverInfo: { name: 'whenny', version: __CLI_VERSION__ },
        capabilities: { tools: {} },
      })
    }
    case 'ping':
      return reply({})
    case 'tools/list':
      return reply({ tools })
    case 'tools/call': {
      if (!isObject(params) || typeof params.name !== 'string' || !tools.some(t => t.name === params.name)) {
        return failure(id, -32602, 'Unknown tool')
      }
      if (params.arguments !== undefined && !isObject(params.arguments)) {
        return failure(id, -32602, 'Expected an arguments object')
      }
      try {
        const result = executeMcpTool(params.name, params.arguments ?? {})
        if (isObject(result) && typeof result.error === 'string') {
          return reply({ isError: true, content: [{ type: 'text', text: result.error }] })
        }
        const text = typeof result === 'string' ? result : JSON.stringify(result ?? null)
        return reply({ content: [{ type: 'text', text }] })
      } catch (error) {
        const text = error instanceof Error ? error.message : 'Tool execution failed'
        return reply({ isError: true, content: [{ type: 'text', text }] })
      }
    }
    default:
      return failure(id, -32601, 'Method not found')
  }
}

export function mcp(): void {
  const lines = createInterface({ input: process.stdin, terminal: false, crlfDelay: Infinity })
  lines.on('line', line => {
    let request: unknown
    try {
      request = JSON.parse(line)
    } catch {
      process.stdout.write(JSON.stringify(failure(null, -32700, 'Parse error')) + '\n')
      return
    }
    const response = handle(request)
    if (response) process.stdout.write(JSON.stringify(response) + '\n')
  })
}
