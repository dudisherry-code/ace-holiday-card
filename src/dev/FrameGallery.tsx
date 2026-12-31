/* Dev only (?frames): every frame with real photos and text, to review compositions. Not in the product. */
import { CardView } from '../card/CardView';
import { FRAMES, fits, type FrameId } from '../card/frames';
import { LOOKS, type FontId, type LookId } from '../data/looks';
import { DEFAULT_ADJUST, type Card } from '../state/session';

const LOOK_OF = Object.fromEntries(Object.values(LOOKS).filter((l) => l.frame).map((l) => [l.frame, l.id])) as Record<FrameId, LookId>;
const PHOTOS = [35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47];
const card = (look: LookId, photo: number, font: FontId, greeting = 'Happy Holidays', signature = 'Love, Rachel, Daniel, Maya & Noa'): Card =>
  ({ photos: [photo], adjust: DEFAULT_ADJUST, look, frame: null, greeting, font, size: 'M', ink: null, place: 'below', signature, layout: 'framed' });

export default function FrameGallery() {
  const q = new URLSearchParams(location.search);
  const only = q.get('frames') as FrameId | '';
  const font = (q.get('font') || '') as FontId | '';
  const ids = (only ? [only] : Object.keys(FRAMES)) as FrameId[];
  return (
    <div style={{ padding: 16, display: 'grid', gap: 16, background: '#ddd', minHeight: '100vh' }}>
      {ids.map((f) => {
        const look = LOOK_OF[f];
        const ok = PHOTOS.filter((p) => fits(p, FRAMES[f]));
        const show = q.get('photo') ? [+q.get('photo')!] : (ok.length ? ok : [44]);
        return (
          <section key={f}>
            <h3 style={{ margin: '4px 0' }}>{f} · fits: {ok.join(', ') || 'none'}</h3>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              {show.map((p) => <CardView key={p} card={card(look, p, font || LOOKS[look].font)} width={q.get('w') ? +q.get('w')! : 380} />)}
              <CardView card={card(look, show[0], font || LOOKS[look].font, 'Wishing you peace, joy and a wonderful new year')} width={q.get('w') ? +q.get('w')! : 380} version={{ greeting: 'Wishing you peace, joy and a wonderful new year', photo: null, to: 'Grandma Ruth' }} />
            </div>
          </section>
        );
      })}
    </div>
  );
}
