/*
  Canva (Sherry, Dec 31: real name, simplified page, no Canva logo or artwork),
  open in a tab Rachel brought over from her previous browser. Her unfinished
  card is here: one photo, one empty photo space, a greeting, a signature and
  two stickers. A prepared, simulated page: nothing here talks to Canva.
*/
import { Image, Shapes, Snowflake, Type, Upload } from 'lucide-react';
import { CardView } from '../card/CardView';
import { DRAFT_CARD } from '../data/draft';
import { USER } from '../data/contacts';
import './pages.css';

export function Foldline() {
  return (
    <div className="fl">
      <header className="fl-top">
        <span className="fl-logo">Canva</span>
        <span className="fl-doc">My holiday card <em>Saved · Last edited 3 days ago</em></span>
        <span className="fl-right">
          <button type="button" className="fl-btn">Share</button>
          <button type="button" className="fl-btn is-primary">Download</button>
          <span className="fl-avatar" aria-label={USER.full}>{USER.initial}</span>
        </span>
      </header>
      <div className="fl-body">
        <nav className="fl-rail" aria-label="Canva tools">
          {[[Shapes, 'Templates'], [Image, 'Photos'], [Type, 'Text'], [Snowflake, 'Stickers'], [Upload, 'Uploads']].map(([Icon, label]) => {
            const I = Icon as typeof Image;
            return <button key={label as string} type="button"><I aria-hidden="true" /><span>{label as string}</span></button>;
          })}
        </nav>
        <main className="fl-canvas">
          <div className="fl-card">
            <CardView card={DRAFT_CARD} width={620} label="Unfinished holiday card in Canva" />
            <Snowflake className="fl-sticker s1" aria-hidden="true" />
            <Snowflake className="fl-sticker s2" aria-hidden="true" />
          </div>
          <p className="fl-foot">Page 1 of 1 · 7 × 5 in</p>
        </main>
        <aside className="fl-panel" aria-label="Properties">
          <p className="fl-h">Text</p>
          <div className="fl-field"><span>Font</span><b>Poppins</b></div>
          <div className="fl-field"><span>Color</span><i style={{ background: '#b3262d' }} /></div>
          <p className="fl-h">Layout</p>
          <div className="fl-field"><span>Photos</span><b>2 spaces · 1 empty</b></div>
        </aside>
      </div>
    </div>
  );
}
