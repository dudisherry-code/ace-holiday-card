/*
  Contextual prompt completions for the chat composer. They help Rachel put a
  creative preference into words; nothing is sent until she presses Enter.
  Every phrase here is understood by flow/commands.ts.
*/
import type { Session } from '../state/session';

const CREATE = [
  'Make it look like a vintage holiday postcard',
  'Keep our photo but add a hand-painted ribbon frame',
  'Turn us into a watercolor portrait',
  'Turn us into a storybook illustration',
  'Put us in a cozy cabin by the fire',
  'Put us in a snowy winter wonderland',
  'Make it a snow globe',
  'Make it a year in review',
  'Create a more sophisticated version',
  'Combine the ribbon frame with the watercolor portrait',
  'Use this image as inspiration',
  'Find inspiration online for a snow globe card',
  'Show me variations',
  'Show me other styles',
  'Say “Warmest wishes”',
  'Share it with everyone',
  'Share it on WhatsApp with a personal message for each person',
];
export const PART: Record<string, string[]> = {
  greeting: ['Say “Peace and joy”', 'Say “Warmest wishes”', 'Make it bigger', 'Make it smaller', 'Use a script font'],
  signature: ['Sign it “With love, Rachel and family”', 'Remove the signature'],
  photo: ['Use the beach photo', 'Reimagine it in a festive setting', 'Make it black and white', 'Add falling snow'],
  frame: ['Make it look like a vintage holiday postcard', 'Make it a snow globe', 'Keep our photo but add a hand-painted ribbon frame', 'Create a more sophisticated version'],
};
const START = ['Find the best photos for a holiday card', 'Create a collage from this year’s memories', 'Reimagine a family photo in a festive setting'];
// While the three directions are open: ways to say her own idea, each understood by flow/commands.ts.
const IDEAS = ['Us by the fire on a snowy night', 'Turn us into a watercolor portrait', 'Turn us into a storybook illustration', 'Make it look like a vintage holiday postcard', 'Put us in a snowy winter wonderland', 'Keep our photo but add a hand-painted ribbon frame', 'Make it a year in review', 'Make it a snow globe', 'Make it minimal and elegant'];

export function completionFor(s: Session, text: string): string {
  const t = text.toLowerCase();
  if (t.trim().length < 2) return '';
  const picksOpen = s.messages.at(-1)?.kind === 'picks' && !s.pick.done;
  const list = s.selected ? [...PART[s.selected], ...CREATE] : picksOpen ? IDEAS : s.card ? CREATE : [...START, ...IDEAS];
  const hit = list.find((c) => c.toLowerCase().startsWith(t) && c.length > text.length);
  return hit ? hit.slice(text.length) : '';
}
