export interface Mermaid {
  initialize(config: Record<string, unknown>): void
  render(id: string, source: string): Promise<{ svg: string }>
}

export function renderDiagram(
  root: HTMLElement,
  source: string,
  mermaid: Mermaid,
  locale?: 'zh' | 'en'
): Promise<void>
