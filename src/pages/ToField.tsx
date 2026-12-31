/*
  A "To" field as mail and Messages have it: type a name, pick a suggestion, it
  becomes a chip. Gmail also suggests her contact groups and its "Holiday
  cards" label. These are the app's own contacts: Ace doesn't choose anyone.
*/
import { useState } from 'react';
import { Play, Users, X } from 'lucide-react';
import { CardView } from '../card/CardView';
import { useSession } from '../state/session';
import { GROUPS, LABEL, contactById, initials, peopleIn, type Channel } from '../data/contacts';

export type Token = string; // a contact id, 'g:<group>' or 'l:<label>'

export const expand = (ch: Channel, tokens: Token[]) => {
  const people = peopleIn(ch);
  const ids = tokens.flatMap((t) => t.startsWith('l:') ? people.map((p) => p.id) : t.startsWith('g:') ? people.filter((p) => p.group === t.slice(2)).map((p) => p.id) : [t]);
  return [...new Set(ids)];
};

export function ToField({ ch, value, onChange, label = 'To' }: { ch: Channel; value: Token[]; onChange: (v: Token[]) => void; label?: string }) {
  const [q, setQ] = useState('');
  const [focus, setFocus] = useState(false);
  const people = peopleIn(ch);
  const query = q.trim().toLowerCase();
  const groups: { t: Token; name: string; n: number }[] = ch === 'email'
    ? [{ t: `l:${LABEL}`, name: LABEL, n: people.length }, ...GROUPS.map((g) => ({ t: `g:${g}`, name: g, n: people.filter((p) => p.group === g).length }))]
    : [];
  const sugg = query ? [
    ...groups.filter((g) => g.name.toLowerCase().includes(query) && !value.includes(g.t)).map((g) => ({ t: g.t, name: g.name, sub: `${g.n} contacts`, group: true })),
    ...people.filter((p) => !value.includes(p.id) && (p.name.toLowerCase().includes(query) || p.emails.some((e) => e.includes(query)))).map((p) => ({ t: p.id, name: p.name, sub: ch === 'email' ? p.emails[0] : p.phone ?? '', group: false })),
  ].slice(0, 6) : [];
  const add = (t: Token) => { onChange([...value, t]); setQ(''); };
  const chip = (t: Token) => t.startsWith('l:') || t.startsWith('g:') ? `${t.slice(2)} · ${groups.find((g) => g.t === t)?.n ?? ''}` : contactById(t).name;
  return (
    <div className="to-field">
      <span className="to-label">{label}</span>
      <div className="to-chips">
        {value.map((t) => (
          <span key={t} className="to-chip">{t.includes(':') ? <Users aria-hidden="true" /> : <span className="to-av" aria-hidden="true">{initials(contactById(t))}</span>}{chip(t)}
            <button type="button" aria-label={`Remove ${chip(t)}`} onClick={() => onChange(value.filter((x) => x !== t))}><X /></button>
          </span>
        ))}
        <input value={q} aria-label={label} aria-autocomplete="list" aria-expanded={focus && sugg.length > 0}
          onChange={(e) => setQ(e.target.value)} onFocus={() => setFocus(true)} onBlur={() => setTimeout(() => setFocus(false), 150)}
          onKeyDown={(e) => { if (e.key === 'Enter' && sugg[0]) { e.preventDefault(); add(sugg[0].t); } if (e.key === 'Backspace' && !q && value.length) onChange(value.slice(0, -1)); }} />
      </div>
      {focus && sugg.length > 0 && (
        <ul className="to-sugg" role="listbox" aria-label="Suggestions">
          {sugg.map((x) => (
            <li key={x.t} role="option" aria-selected="false" onMouseDown={(e) => e.preventDefault()} onClick={() => add(x.t)}>
              <span className="to-av" aria-hidden="true">{x.group ? <Users /> : initials(contactById(x.t))}</span>
              <span><b>{x.name}</b><small>{x.sub}</small></span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** What she is sending, as the app shows an attachment: the card (with her note), or the year-in-review video. */
export function Attached({ width, video }: { width: number; video: boolean }) {
  const [s] = useSession();
  const card = s.approved ?? s.card;
  if (video) return <span className="att-video" style={{ width, height: width * 0.8 }}><Play aria-hidden="true" /></span>;
  // The animated card: the card itself with a play mark, so it reads as the same design, moving.
  if (s.compose.attach === 'animated' && card) return <span className="att-animated"><CardView card={card} width={width} label="Your animated holiday card" /><Play aria-hidden="true" /></span>;
  return card ? <CardView card={card} width={width} label="Your holiday card" /> : null;
}
export const fileName = (video: boolean, animated = false) => (video ? 'our-year.webm' : animated ? 'holiday-card-snowfall.webm' : 'holiday-card.png');
