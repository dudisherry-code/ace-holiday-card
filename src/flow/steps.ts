/*
  Ace's proactive recommendation (refined December 30).
  At most one at a time, and only steps that move the task forward: a holiday
  effect for a photo that doesn't feel festive, a year in review when she
  shared many photos, other directions, a greeting of her own, a signature,
  bringing it to life, and sharing. No brightness, color or minor aesthetic
  nudges. A dismissed step never comes back for this card. Everyday editing
  lives on the canvas, not here.
*/
import { GREETINGS } from '../data/looks';
import { offerFor } from '../data/effects';
import type { Session } from '../state/session';

export type StepId = 'effects' | 'collage' | 'directions' | 'greet' | 'sign' | 'animate' | 'share';
export type Step = { id: StepId; title: string; detail: string; action: string; pill: string };

export function nextStep(s: Session): Step | null {
  const c = s.card;
  if (!c || s.approved || s.thinking) return null;
  // Wait while something else is on screen (directions, generation, animation).
  const last = s.messages[s.messages.length - 1];
  if (last && (last.kind === 'looks' || last.kind === 'generating' || last.kind === 'animating')) return null;
  const seen = (id: StepId) => s.steps.done.includes(id) || s.steps.dismissed.includes(id);
  const layout = c.layout ?? 'framed';
  const first = c.photos.find((p) => p != null) ?? null;
  const steps: Step[] = [];

  const offer = first != null && layout !== 'collage' && !c.effects?.[first] ? offerFor(first) : null;
  if (offer) steps.push({ id: 'effects', pill: 'Reimagine our photo in a festive setting', title: offer, detail: 'A new setting around the same people. Your original photo is always kept.', action: 'Show effects' });
  if (s.photos.length >= 6 && layout !== 'collage') steps.push({ id: 'collage', pill: `Make a year in review from your ${s.photos.length} photos`, title: `You shared ${s.photos.length} photos. Turn this into a year in review?`, detail: 'Six moments from your year, with a title tile. Your words stay.', action: 'Make a year in review' });
  if (!s.messages.some((m) => m.kind === 'looks')) steps.push({ id: 'directions', pill: 'Explore other styles', title: 'See your card in other directions?', detail: 'Each one changes the layout, type and photo treatment. Your photo and words stay.', action: 'Show directions' });
  if (s.source !== 'draft' && GREETINGS.includes(c.greeting)) steps.push({ id: 'greet', pill: 'Add a personal greeting', title: 'Make the greeting yours?', detail: 'It’s a general greeting for now. Choose another, or write your own.', action: 'Write my own' });
  if (!c.signature) steps.push({ id: 'sign', pill: 'Sign it', title: 'Want to sign it?', detail: 'Optional. Only you know how you sign your cards.', action: 'Add a signature' });
  if (!s.discovery.animate) steps.push({ id: 'animate', pill: 'Animate the card', title: 'Bring it to life?', detail: 'Gentle snowfall or twinkling lights. It downloads as a short video.', action: 'Animate it' });
  steps.push({ id: 'share', pill: 'Share it', title: 'Ready to send it?', detail: 'I’ll help you send it by email, WhatsApp or iMessage. You review everything before anything goes out.', action: 'Share card' });

  return steps.find((st) => !seen(st.id)) ?? null;
}
