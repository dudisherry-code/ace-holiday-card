/*
  Ace's Library and Scheduled sections (both exist in Ace's sidebar; their
  contents here are proposed). Library holds what Ace made in this session.
  Scheduled holds the reminder Rachel chose to set, if any.
*/
import { useState } from 'react';
import { CalendarClock, ChevronDown, Download, Film, Pause, Play, Trash2 } from 'lucide-react';
import { Button, IconButton } from '../ui/primitives';
import { CardView } from '../card/CardView';
import { downloadCard } from '../card/exportPng';
import { contactById } from '../data/contacts';
import { useSession, type Task } from '../state/session';
import { useToast } from '../chat/blocks';
import { prettyDate, repeatLabel } from '../chat/discovery';
import './views.css';

export function Library() {
  const [s, dispatch] = useSession();
  const toast = useToast();
  const card = s.approved ?? s.card;
  const versions = Object.entries(s.plan.versions);
  const fileFor = (id: string) => `holiday-card-${contactById(id).first.toLowerCase().replace(/[^a-z]+/g, '-')}.png`;
  return (
    <section className="aview" aria-labelledby="lib-h">
      <h1 id="lib-h">Library</h1>
      {!card ? <p className="aview-empty">Images and files you make with Ace will show up here.</p> : (
        <div className="lib-grid">
          <figure className="lib-item">
            <button type="button" className="lib-open" onClick={() => dispatch({ type: 'openChat' })} aria-label="Open in chat"><CardView card={card} width={260} label="Holiday card" /></button>
            <figcaption><b>holiday-card.png</b><span>{s.approved ? 'Approved card' : 'Draft, not approved yet'}</span></figcaption>
            <IconButton label="Download holiday-card.png" onClick={() => { downloadCard(card); toast('Saved holiday-card.png to Downloads'); }}><Download /></IconButton>
          </figure>
          {s.discovery.animate === 'used' && (
            <figure className="lib-item">
              <div className="lib-video"><CardView card={card} width={260} label="Animated card" /><Film aria-hidden="true" /></div>
              <figcaption><b>holiday-card.mp4</b><span>6-second animation (simulated)</span></figcaption>
            </figure>
          )}
          {s.approved && versions.map(([id, v]) => (
            <figure key={id} className="lib-item">
              <CardView card={s.approved!} version={v} width={260} label={`Personal card for ${contactById(id).first}`} />
              <figcaption><b>{fileFor(id)}</b><span>Personal version for {contactById(id).name}</span></figcaption>
              <IconButton label="Download" onClick={() => { downloadCard(s.approved!, fileFor(id), v); toast('Saved to Downloads'); }}><Download /></IconButton>
            </figure>
          ))}
        </div>
      )}
    </section>
  );
}

export function Scheduled() {
  const [s, dispatch] = useSession();
  const [open, setOpen] = useState<string | null>(null);
  const update = (id: string, p: Partial<Task>) => dispatch({ type: 'patch', patch: { scheduled: s.scheduled.map((t) => (t.id === id ? { ...t, ...p } : t)) } });
  const remove = (id: string) => { dispatch({ type: 'patch', patch: { scheduled: s.scheduled.filter((x) => x.id !== id) } }); setOpen(null); window.dispatchEvent(new CustomEvent('ace-toast', { detail: 'Reminder deleted' })); };
  return (
    <section className="aview" aria-labelledby="sch-h">
      <h1 id="sch-h">Scheduled</h1>
      {!s.scheduled.length ? <p className="aview-empty">Tasks you ask Ace to do later will show up here.</p> : (
        <ul className="sch-list">
          {s.scheduled.map((t) => (
            <li key={t.id} className={`sch-item${t.paused ? ' is-paused' : ''}`}>
              <button type="button" className="sch-row" aria-expanded={open === t.id} onClick={() => setOpen(open === t.id ? null : t.id)}>
                <CalendarClock aria-hidden="true" />
                <div><b>{t.title}</b><span>{t.paused ? 'Paused · ' : ''}{prettyDate(t.date)}, {t.time ?? '9:00 AM'} · {repeatLabel(t)}</span></div>
                <ChevronDown className="sch-caret" aria-hidden="true" />
              </button>
              {open === t.id && (
                <div className="sch-detail">
                  <p>{t.id.startsWith('task-') ? `Ace will run: ${t.note}` : `${t.note}. When it’s time, I’ll open a new chat with them ready.`}</p>
                  <div className="rem-form">
                    <label className="rem-field"><span>Date</span><input type="date" value={t.date} onChange={(e) => e.target.value && update(t.id, { date: e.target.value })} /></label>
                    <label className="rem-field"><span>Repeat</span>
                      <select value={t.repeat} onChange={(e) => update(t.id, { repeat: e.target.value as Task['repeat'] })}><option value="yearly">Every year</option><option value="once">Just once</option><option value="daily">Daily</option><option value="weekdays">Weekdays</option><option value="weekly">Weekly</option><option value="hourly">Hourly</option></select>
                    </label>
                  </div>
                  <div className="row-actions">
                    <Button size="sm" icon={t.paused ? <Play /> : <Pause />} onClick={() => update(t.id, { paused: !t.paused })}>{t.paused ? 'Resume' : 'Pause'}</Button>
                    <Button size="sm" variant="ghost" icon={<Trash2 />} onClick={() => remove(t.id)}>Delete</Button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
