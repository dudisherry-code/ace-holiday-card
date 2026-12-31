/*
  Facebook (Sherry, Dec 31: real name, simplified page, no Facebook logo or
  artwork). She is already signed in, so there's no onboarding. Ace opens the
  post composer with her video attached; she checks the words and the audience,
  then clicks Post herself. A prepared, simulated page: nothing is posted.
*/
import { Globe2, Lock, Play, ThumbsUp, Users, MessageCircle, X } from 'lucide-react';
import { useSession } from '../state/session';
import { USER } from '../data/contacts';
import { photoById } from '../data/photos';
import { allPhotos } from '../chat/create';
import './pages.css';

const AUD = { Friends: Users, Public: Globe2, 'Only me': Lock } as const;

export function VideoStill({ big }: { big?: boolean }) {
  const [s] = useSession();
  const ids = allPhotos(s).slice(0, 4);
  const title = (s.approved ?? s.card)?.greeting ?? 'Our year';
  return (
    <span className={`fb-video${big ? ' is-big' : ''}`}>
      <span className="fb-video-grid">{ids.map((id) => <img key={id} src={photoById(id).src} alt="" />)}</span>
      <b>{title}</b><Play aria-hidden="true" /><small>our-year.webm</small>
    </span>
  );
}

export function Facebook() {
  const [s, dispatch] = useSession();
  const fb = s.fb ?? { text: '', audience: 'Friends' as const, posted: false };
  const set = (x: Partial<typeof fb>) => dispatch({ type: 'patch', patch: { fb: { ...fb, ...x } } });
  const A = AUD[fb.audience];
  const post = () => {
    set({ posted: true });
    dispatch({ type: 'patch', patch: { compose: { ...s.compose, videoSent: `Posted on Facebook for ${fb.audience === 'Friends' ? 'your friends' : fb.audience === 'Public' ? 'everyone' : 'only you'}` } } });
  };
  return (
    <div className="fb">
      <header className="fb-top"><span className="fb-word">Facebook</span><input className="fb-search" placeholder="Search Facebook" aria-label="Search Facebook" readOnly /><span className="fb-avatar" aria-label={USER.full}>{USER.initial}</span></header>
      <main className="fb-feed">
        {!fb.posted && !s.fb && <div className="fb-card fb-start"><span className="fb-avatar">{USER.initial}</span><span>What’s on your mind, {USER.first}?</span></div>}
        {fb.posted && (
          <article className="fb-card fb-post" aria-label="Your post">
            <header><span className="fb-avatar">{USER.initial}</span><span><b>{USER.full}</b><small>Just now · <A aria-label={fb.audience} /></small></span></header>
            {fb.text && <p>{fb.text}</p>}
            <VideoStill big />
            <footer><span><ThumbsUp aria-hidden="true" /> Like</span><span><MessageCircle aria-hidden="true" /> Comment</span></footer>
          </article>
        )}
        <article className="fb-card fb-old"><header><span className="fb-avatar is-b">D</span><span><b>Daniel Adler</b><small>2 days ago</small></span></header><p>First snow of the season ❄️</p></article>
      </main>
      {s.fb && !fb.posted && (
        <div className="fb-modal-back">
          <div className="fb-modal" role="dialog" aria-label="Create post">
            <header><b>Create post</b><button type="button" className="icon-btn" aria-label="Close" onClick={() => dispatch({ type: 'patch', patch: { fb: null } })}><X /></button></header>
            <div className="fb-who"><span className="fb-avatar">{USER.initial}</span><span><b>{USER.full}</b>
              <label className="fb-aud"><A aria-hidden="true" /><select value={fb.audience} aria-label="Who can see this" onChange={(e) => set({ audience: e.target.value as typeof fb.audience })}>{Object.keys(AUD).map((k) => <option key={k}>{k}</option>)}</select></label></span></div>
            <textarea value={fb.text} onChange={(e) => set({ text: e.target.value })} placeholder={`What’s on your mind, ${USER.first}?`} aria-label="Post text" rows={3} />
            <VideoStill />
            <button type="button" className="fb-post-btn" onClick={post}>Post</button>
          </div>
        </div>
      )}
    </div>
  );
}
