import mermaid from 'mermaid';
import { MCP_DIAGRAM_WORKER_READY } from '../../constants/mcp.constants';
import type { McpDiagramCheckAnswer, McpDiagramCheckRequest } from '../../types/mcp.pages.types';

/** The first lines of Mermaid's error say where and what. */
const describeFault = (error: unknown): string =>
  (error instanceof Error ? error.message : String(error)).split('\n').slice(0, 3).join(' ').trim();

const check = async (request: McpDiagramCheckRequest): Promise<McpDiagramCheckAnswer> => {
  try {
    const parsed = await mermaid.parse(request.source);
    return { diagramType: parsed.diagramType, id: request.id };
  } catch (error) {
    return { fault: describeFault(error), id: request.id };
  }
};

const answer = async (request: McpDiagramCheckRequest): Promise<void> => {
  globalThis.postMessage(await check(request));
};

globalThis.addEventListener('message', (event: MessageEvent<McpDiagramCheckRequest>) => {
  // What the thread that started this one sends carries no origin.
  if (event.origin !== '') return;
  void answer(event.data);
});
globalThis.postMessage(MCP_DIAGRAM_WORKER_READY);
