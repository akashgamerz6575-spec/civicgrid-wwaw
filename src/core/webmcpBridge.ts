import { WebMCPToolRegistration } from './types';

export interface WebMCPToolHandler {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  execute: (args: Record<string, unknown>) => Promise<Record<string, unknown>>;
}

interface NavigatorWithModelContext extends Navigator {
  modelContext?: {
    registerTool: (tool: {
      name: string;
      description: string;
      inputSchema: Record<string, unknown>;
      execute: (args: Record<string, unknown>) => Promise<unknown>;
    }) => void;
  };
}

class WebMCPBridge {
  private registry = new Map<string, WebMCPToolRegistration & { execute: WebMCPToolHandler['execute'] }>();

  public isNativeWebMCPAvailable(): boolean {
    if (typeof navigator === 'undefined') return false;
    const nav = navigator as NavigatorWithModelContext;
    return Boolean(nav.modelContext && typeof nav.modelContext.registerTool === 'function');
  }

  public registerTools(tools: WebMCPToolHandler[]): WebMCPToolRegistration[] {
    const nativeAvailable = this.isNativeWebMCPAvailable();
    const nav = (typeof navigator !== 'undefined' ? navigator : undefined) as
      | NavigatorWithModelContext
      | undefined;

    for (const tool of tools) {
      let registeredVia: WebMCPToolRegistration['registeredVia'] = 'browser-runtime-fallback';

      if (nativeAvailable && nav?.modelContext) {
        try {
          nav.modelContext.registerTool({
            name: tool.name,
            description: tool.description,
            inputSchema: tool.inputSchema,
            execute: tool.execute,
          });
          registeredVia = 'navigator.modelContext';
        } catch {
          registeredVia = 'browser-runtime-fallback';
        }
      }

      this.registry.set(tool.name, {
        name: tool.name,
        description: tool.description,
        inputSchema: tool.inputSchema,
        registeredVia,
        execute: tool.execute,
      });
    }

    return this.listTools();
  }

  public listTools(): WebMCPToolRegistration[] {
    return Array.from(this.registry.values()).map(({ execute: _exec, ...meta }) => meta);
  }

  public async invokeTool(
    name: string,
    args: Record<string, unknown>
  ): Promise<Record<string, unknown>> {
    const entry = this.registry.get(name);
    if (!entry) {
      throw new Error(`WebMCP tool "${name}" is not registered.`);
    }
    entry.lastInvokedAt = new Date().toISOString();
    return entry.execute(args);
  }
}

export const webmcpBridge = new WebMCPBridge();
