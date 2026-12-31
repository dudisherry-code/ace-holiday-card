/*
  Inspiration from the web, in the conversation:
  - WhereToLook: Google Images or Pinterest, asked only when she didn't say.
  - RefsMessage: the references she picked, brought back with her words.
    Kept small and labeled with their source, so they never look like her card.
*/
import { Globe } from 'lucide-react';
import { useSession } from '../state/session';
import { useAce } from '../flow/ace';
import { PLATFORM_NAME, refById, type Platform } from '../data/inspiration';
import { RefArt } from '../pages/Inspo';
import { Recap } from './blocks';

export function WhereToLook({ mid, query, stale }: { mid: string; query: string; stale: boolean }) {
  const [s, dispatch] = useSession();
  const ace = useAce();
  const q = 'Where should I look?';
  if (s.built[mid]) return <Recap rows={[[q, s.built[mid]]]} />;
  if (stale) return null;
  const go = (p: Platform) => { dispatch({ type: 'patch', patch: { built: { ...s.built, [mid]: PLATFORM_NAME[p] } } }); ace.findInspiration('', p, query); };
  return (
    <div className="msg-ace">
      <p>I can search the web for “{query}” and open the results in a tab next to our conversation.</p>
      <div className="question" role="group" aria-labelledby={`q-look-${mid}`}>
        <div className="question-head"><h3 id={`q-look-${mid}`}>{q}</h3></div>
        <div className="q-opts">
          {(['google', 'pinterest'] as const).map((p) => <button key={p} type="button" className="q-opt" onClick={() => go(p)}>{PLATFORM_NAME[p]}</button>)}
        </div>
      </div>
    </div>
  );
}

export function RefsMessage({ ids, platform, text }: { ids: string[]; platform: Platform; text: string }) {
  return (
    <div className="msg-user">
      <div className="refs-att" aria-label={`${ids.length} inspiration ${ids.length === 1 ? 'image' : 'images'} from ${PLATFORM_NAME[platform]}`}>
        <span className="refs-label"><Globe aria-hidden="true" /> Inspiration · {PLATFORM_NAME[platform]}</span>
        <div className="refs-row">{ids.map((id, i) => { const r = refById(id); return <figure key={id} title={`${r.title} (${r.site})`}><span className="refs-img"><RefArt r={r} /></span>{ids.length > 1 && <b>{i + 1}</b>}</figure>; })}</div>
      </div>
      {text && <p className="bubble">{text}</p>}
    </div>
  );
}
