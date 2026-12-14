/**
 * Thinking off, as the model takes it: Haiku takes {type: 'disabled'}; Sonnet and Opus refuse that (http 400) and take
 * {type: 'between_tools'}, which means no thinking before the answer when there are no tools.
 */
export function thinkingOff(model: string): { type: 'disabled' } | { type: 'between_tools' } {
  return /haiku/i.test(model) ? { type: 'disabled' } : { type: 'between_tools' };
}
