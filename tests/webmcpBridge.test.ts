import { describe, it, expect } from 'vitest';
import { webmcpBridge } from '../src/core/webmcpBridge';

describe('WebMCP Bridge', () => {
  it('registers and invokes tools via browser-runtime-fallback in Node', async () => {
    expect(webmcpBridge.isNativeWebMCPAvailable()).toBe(false);

    const tools = webmcpBridge.registerTools([
      {
        name: 'ping_hub',
        description: 'Health ping tool',
        inputSchema: { type: 'object', properties: {} },
        execute: async (args) => ({ ok: true, echo: args.msg ?? 'pong' }),
      },
    ]);

    const registered = tools.find((t) => t.name === 'ping_hub');
    expect(registered).toBeDefined();
    expect(registered?.registeredVia).toBe('browser-runtime-fallback');

    const result = await webmcpBridge.invokeTool('ping_hub', { msg: 'civicgrid' });
    expect(result).toEqual({ ok: true, echo: 'civicgrid' });
  });
});
