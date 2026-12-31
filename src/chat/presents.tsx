/*
  A present for her son (Sherry, Dec 31), shown the way Ace shops today (see the
  Dec 31 screenshots): a question card ("Who are you shopping for?", 1 of 2),
  a short list with product cards and "Shop Now", and "Narrow down" follow-ups.
  Ace knows nothing about her children: she tells it. Shop Now opens the product
  in an Amazon tab with Ask Ace beside it; she places the order herself.
*/
import { useState } from 'react';
import { Check, CornerDownRight, ExternalLink } from 'lucide-react';
import { Button } from '../ui/primitives';
import { useSession } from '../state/session';
import { NARROW, PRESENTS, WHO, presentById } from '../data/presents';
import { GiftArt } from '../pages/GiftArt';

const AGES = ['ages 2–4', 'ages 5–7', 'ages 8–12', 'teens'];
const money = (n: number) => `$${n.toFixed(2)}`;

/** Who it's for, in her words: "my son, he's 6" → "your 6-year-old son". */
export function forWhom(who: string | null, age: string | null) {
  const t = (who ?? '').toLowerCase();
  const rel = /\bson\b/.test(t) ? 'son' : /\bdaughter\b/.test(t) ? 'daughter' : null;
  const n = (t.match(/\b(\d{1,2})\b/) ?? [])[1];
  if (rel && n) return `your ${n}-year-old ${rel}`;
  if (rel) return `your ${rel}`;
  if (age) return `kids ${age}`;
  return t.replace(/^for /, '') || 'anyone on your list';
}

export function Presents() {
  const [s, dispatch] = useSession();
  const p = s.present ?? { who: null, age: null, step: 1 as const };
  const set = (x: Partial<typeof p>) => dispatch({ type: 'patch', patch: { present: { ...p, ...x } } });
  const [other, setOther] = useState('');
  const shop = (id: string) => dispatch({ type: 'patch', patch: { tab: 'amazon', askAce: 'amazon', amazon: { pick: id, stage: 'item' } } });
  const az = s.amazon;

  if (p.step === 1 || p.step === 2) {
    const q = p.step === 1;
    const submitOther = () => { const v = other.trim(); if (!v) return; set({ who: v, step: /\d/.test(v) ? 'done' : 2 }); };
    return (
      <div className="msg-ace bonus">
        <div className="question" role="group" aria-labelledby="pq-h">
          <div className="question-head"><h3 id="pq-h">{q ? 'Who are you shopping for?' : 'How old are they?'}</h3><span>{q ? '1' : '2'} of 2</span></div>
          {(q ? WHO : AGES).map((o) => <button key={o} type="button" className="q-opt" onClick={() => (q ? set({ who: o, step: 2 }) : set({ age: o, step: 'done' }))}>{o}</button>)}
          {q && (
            <form className="q-opt is-input" onSubmit={(e) => { e.preventDefault(); submitOther(); }}>
              <input value={other} onChange={(e) => setOther(e.target.value)} placeholder="Other" aria-label="Someone else" />
              {other.trim() && <Button size="sm" type="submit">Next</Button>}
            </form>
          )}
          <div className="row-actions is-end"><button type="button" className="link q-skip" onClick={() => set({ step: q ? 2 : 'done' })}>Skip</button></div>
        </div>
      </div>
    );
  }

  const whom = forWhom(p.who, p.age);
  const chosen = az?.pick ? presentById(az.pick) : null;
  return (
    <div className="msg-ace bonus presents">
      <p>Here are a few popular gift options for {whom}:</p>
      <ul className="present-list">
        {PRESENTS.map((x) => <li key={x.id}><button type="button" className="link" onClick={() => shop(x.id)}>{x.short}</button> ({money(x.price)}{x.was ? `, ${Math.round((1 - x.price / x.was) * 100)}% off` : ''}, rated {x.rating}/5): {x.why}</li>)}
      </ul>
      <div className="present-cards" role="list" aria-label="Gift options">
        {PRESENTS.map((x) => (
          <div key={x.id} role="listitem" className="present-card" data-present={x.id}>
            <span className="present-img">{x.was && <em>-{Math.round((1 - x.price / x.was) * 100)}%</em>}<GiftArt art={x.art} size={104} /></span>
            <span className="present-name">{x.name}</span>
            <small className="present-rate">★ {x.rating} ({x.reviews.toLocaleString()})</small>
            <b>{money(x.price)}{x.was && <s>{money(x.was)}</s>}</b>
            <button type="button" className="present-shop" onClick={() => shop(x.id)}>Shop Now</button>
          </div>
        ))}
      </div>
      <small className="muted present-note">As an Amazon Associate, Ace earns from qualifying purchases.</small>
      {az?.stage === 'placed' && chosen ? (
        <p className="ok"><Check aria-hidden="true" /> You ordered the {chosen.short.toLowerCase()} on Amazon for {money(chosen.price)}. Arriving {chosen.arrives}.</p>
      ) : chosen ? (
        <div className="row-actions"><Button size="sm" icon={<ExternalLink />} onClick={() => shop(chosen.id)}>Back to the {chosen.short.toLowerCase()} on Amazon</Button></div>
      ) : (
        <div className="present-narrow">
          <p>Narrow down by age or interest, or write your own:</p>
          {NARROW.map((n) => <button key={n} type="button" className="q-opt" onClick={() => set({ age: n.replace(/^Gifts for /, ''), who: null })}><CornerDownRight aria-hidden="true" />{n}</button>)}
        </div>
      )}
    </div>
  );
}
