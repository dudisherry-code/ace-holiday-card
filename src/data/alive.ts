/*
  "Bring it to life" (proposed). An image-to-video model animates the people in her photo, and the clip
  plays inside the card's photo frame; the frame, greeting and signature never change.
  Clips: src/assets/alive/<key>.(mp4|webm), where <key> is the photo id (e.g. 45) or the effect image's key
  (e.g. 45-illustration-1). Without a clip, the photo drifts gently inside its frame (no face is altered).
*/
import type { Card } from '../state/session';

const files = import.meta.glob('../assets/alive/*.{mp4,webm}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const CLIPS: Record<string, string> = Object.fromEntries(Object.entries(files).map(([p, u]) => [p.split('/').pop()!.replace(/\.\w+$/, ''), u]));

export function clipFor(card: Card): string | undefined {
  const id = card.photos[0];
  if (id == null) return undefined;
  const fx = card.effects?.[id];
  return (fx && CLIPS[fx]) || CLIPS[String(id)];
}
