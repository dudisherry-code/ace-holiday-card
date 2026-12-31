/*
  Ace's browser chrome, copied from screenshots 02 and 04: window controls,
  tab strip with Ask Ace, toolbar with the address field, and the sidebar.
  It's Rachel's first time in Ace, so only the Ace tab is open. Other tabs
  open when needed: her Canva card when she opens it, and Gmail or
  WhatsApp Web (a generic simulated stand-in) when Ace prepares messages there.
*/
import { FavGoogle, FavPinterest, FavShop, FavWhatsApp, FavWrenMail } from './Favicons';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ArrowLeftToLine, ChevronDown, ChevronLeft, ChevronRight, CircleUserRound, Clock,
  EllipsisVertical, Info, Presentation, LayoutGrid, Lock, MessageSquare, Plus, RotateCcw, RotateCw, Search, Sparkles, X,
} from 'lucide-react';
import { AceMark, IconButton } from '../ui/primitives';
import { useSession, type TabId } from '../state/session';
import { USER } from '../data/contacts';
import { channelState } from '../flow/messages';
import { AskAcePanel } from './AskAcePanel';
import { presentById } from '../data/presents';
import { storeById } from '../data/gifts';
import { resetFestive } from '../home/festiveState';
import { openDemo } from '../demo/DemoController';
import './shell.css';

const URL: Record<TabId, string> = { ace: '', foldline: 'canva.com/design/my-holiday-card/edit', mail: 'mail.google.com/mail/u/0/#inbox', wa: 'web.whatsapp.com', shop: '', inspo: '', fb: 'facebook.com', amazon: 'amazon.com/dp/magnetic-tiles-road-set' };

export function BrowserShell({ children, about }: { children: ReactNode; about: () => void }) {
  const [s, dispatch] = useSession();
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const onAce = s.tab === 'ace';
  const canBack = onAce && s.aceView !== 'home';
  const canForward = onAce && s.aceView === 'home' && s.messages.length > 0;
  // On the inspiration tab, Ask Ace is where her selection lives, so it opens with the page.
  const go = (tab: TabId) => dispatch({ type: 'patch', patch: { tab, askAce: tab === 'inspo' && s.inspo ? 'inspo' : s.askAce === tab ? s.askAce : null } });

  // Keep keyboard focus when the sidebar toggles: the pressed button unmounts.
  const firstSidebar = useRef(true);
  useEffect(() => {
    if (firstSidebar.current) { firstSidebar.current = false; return; }
    if (!document.activeElement || document.activeElement === document.body) {
      document.querySelector<HTMLElement>(s.sidebarOpen ? '.brand-collapse' : '.rail-expand')?.focus();
    }
  }, [s.sidebarOpen]);

  useEffect(() => {
    if (!menu) return;
    const off = (e: MouseEvent) => { if (!menuRef.current?.contains(e.target as Node)) setMenu(false); };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false);
    window.addEventListener('mousedown', off); window.addEventListener('keydown', esc);
    return () => { window.removeEventListener('mousedown', off); window.removeEventListener('keydown', esc); };
  }, [menu]);

  const aceTitle = s.aceView === 'chat' && s.chatTitle ? s.chatTitle : s.aceView === 'library' ? 'Library' : s.aceView === 'scheduled' ? 'Scheduled' : 'Ace';
  const allTabs: { id: TabId; title: string; icon: ReactNode }[] = [
    { id: 'ace', title: aceTitle, icon: <AceMark size={16} /> },
    { id: 'foldline', title: 'Canva · My holiday card', icon: <span className="fav fav-fl" aria-hidden="true" /> },
    { id: 'mail', title: channelState(s, 'email').ready.length ? `Gmail · Drafts (${channelState(s, 'email').ready.length})` : 'Gmail · Inbox', icon: <FavWrenMail /> },
    { id: 'wa', title: channelState(s, 'whatsapp').ready.length ? `WhatsApp · ${channelState(s, 'whatsapp').ready.length} draft${channelState(s, 'whatsapp').ready.length === 1 ? '' : 's'}` : 'WhatsApp', icon: <FavWhatsApp /> },
    { id: 'inspo', title: s.inspo ? `${s.inspo.query} - ${s.inspo.platform === 'google' ? 'Google Search' : 'Pinterest'}` : 'Search', icon: s.inspo?.stage === 'typing' ? <span className="fav fav-spin" aria-hidden="true" /> : s.inspo?.platform === 'pinterest' ? <FavPinterest /> : <FavGoogle /> },
    { id: 'fb', title: s.fb?.posted ? 'Facebook' : 'Create post · Facebook', icon: <span className="fav fav-fb" aria-hidden="true">f</span> },
    { id: 'amazon', title: s.amazon?.stage === 'placed' ? 'Order placed · Amazon' : s.amazon?.stage === 'checkout' ? 'Checkout · Amazon' : `Amazon.com: ${s.amazon ? presentById(s.amazon.pick).short : 'Shopping'}`, icon: <span className="fav fav-az" aria-hidden="true">a</span> },
    { id: 'shop', title: s.shop ? `${storeById(s.shop.store).name}${s.shop.cart ? ' · Cart (1)' : ''}` : 'Shop', icon: s.shop?.visiting ? <span className="fav fav-spin" aria-hidden="true" /> : <FavShop color={s.shop ? storeById(s.shop.store).color : undefined} /> },
  ];
  const tabs = allTabs.filter((t) => s.openTabs.includes(t.id));
  const askOpen = !!s.askAce && s.askAce === s.tab && !onAce;

  return (
    <div className={`browser${s.sidebarOpen ? '' : ' sidebar-closed'}${onAce ? '' : ' is-web'}`}>
      <header className="tabstrip">
        <div className="traffic" aria-hidden="true"><i /><i /><i /></div>
        <IconButton label="Tab list" className="tab-list"><ChevronDown /></IconButton>
        <div className="tabs" role="tablist" aria-label="Tabs">
          {tabs.map((t) => (
            <div key={t.id} className={`tab${s.tab === t.id ? ' is-active' : ''}`} role="tab" aria-selected={s.tab === t.id} tabIndex={0}
              onClick={() => go(t.id)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), go(t.id))}>
              {t.icon}
              <span className="tab-title" title={t.title}>{t.title}</span>
              <IconButton label="Close tab" className="tab-close" onClick={(e) => e.stopPropagation()}><X /></IconButton>
            </div>
          ))}
        </div>
        <IconButton label="New tab" className="tab-new"><Plus /></IconButton>
        <button type="button" className={`ask-ace${askOpen ? ' is-on' : ''}`} aria-pressed={askOpen} disabled={onAce}
          title={onAce ? 'Ask Ace works on web pages. You’re already in Ace.' : 'Ask Ace about this page'}
          onClick={() => dispatch({ type: 'patch', patch: { askAce: askOpen ? null : s.tab } })}>
          <AceMark size={14} /> Ask Ace
        </button>
      </header>

      <nav className="toolbar" aria-label="Browser toolbar">
        <IconButton label="Back" disabled={!canBack} onClick={() => dispatch({ type: 'goHome' })}><ChevronLeft /></IconButton>
        <IconButton label="Forward" disabled={!canForward} onClick={() => dispatch({ type: 'openChat' })}><ChevronRight /></IconButton>
        <IconButton label="Reload"><RotateCw /></IconButton>
        <label className="address">
          {onAce ? <Search aria-hidden="true" /> : <Lock aria-hidden="true" />}
          <input aria-label="Search Bing or type a URL" placeholder="Search Bing or type a URL" value={s.tab === 'mail' ? `mail.google.com/mail/u/0/#${s.mail.folder}` : s.tab === 'shop' && s.shop ? `${storeById(s.shop.store).domain}/gifts/${s.shop.product}` : s.tab === 'inspo' && s.inspo ? (s.inspo.platform === 'google' ? `google.com/search?q=${encodeURIComponent(s.inspo.query).replace(/%20/g, '+')}&udm=2` : `pinterest.com/search/pins/?q=${encodeURIComponent(s.inspo.query)}`) : URL[s.tab]} readOnly />
        </label>
        <IconButton label="Profile" title={USER.full}><CircleUserRound /></IconButton>
        <div className="menu-wrap" ref={menuRef}>
          <IconButton label="Menu" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(!menu)}><EllipsisVertical /></IconButton>
          {menu && (
            <div className="menu shell-menu" role="menu" aria-label="Prototype">
              <p className="menu-label">Prototype</p>
              <button role="menuitem" type="button" autoFocus onClick={() => { setMenu(false); window.dispatchEvent(new Event('ace-reset')); }}><RotateCcw /> Restart prototype</button>
              <button role="menuitem" type="button" onClick={() => { setMenu(false); resetFestive(); dispatch({ type: 'goHome' }); window.dispatchEvent(new Event('ace-replay')); }}><Sparkles /> Replay background</button>
              <button role="menuitem" type="button" onClick={() => { setMenu(false); openDemo(); }}><Presentation /> Watch the walkthrough</button>
              <button role="menuitem" type="button" onClick={() => { setMenu(false); about(); }}><Info /> About this prototype</button>
            </div>
          )}
        </div>
      </nav>

      <div className="workspace">
        {onAce && (
          <aside className={`sidebar${s.sidebarOpen ? '' : ' is-rail'}`} aria-label="Ace">
            <div className="brand">
              <button type="button" className="brand-home" aria-label="Ace home" title="Ace home" onClick={() => dispatch({ type: 'goHome' })}>
                <AceMark size={22} /><span className="nav-label">Ace</span>
              </button>
              {s.sidebarOpen
                ? <IconButton label="Collapse sidebar" className="brand-collapse" onClick={() => dispatch({ type: 'patch', patch: { sidebarOpen: false } })}><ArrowLeftToLine /></IconButton>
                : <IconButton label="Expand sidebar" className="rail-expand" onClick={() => dispatch({ type: 'patch', patch: { sidebarOpen: true } })}><ArrowLeftToLine style={{ transform: 'scaleX(-1)' }} /></IconButton>}
            </div>
            <button type="button" className="nav-item" title={s.sidebarOpen ? undefined : 'New'} aria-label="New" onClick={() => dispatch({ type: 'goHome', fresh: true })}><Plus aria-hidden="true" /><span className="nav-label">New</span></button>
            <button type="button" className={`nav-item${s.aceView === 'scheduled' ? ' is-selected' : ''}`} title={s.sidebarOpen ? undefined : 'Scheduled'} aria-label={s.scheduled.length ? `Scheduled, ${s.scheduled.length}` : 'Scheduled'} onClick={() => dispatch({ type: 'patch', patch: { aceView: 'scheduled', canvasOpen: false } })}>
              <Clock aria-hidden="true" /><span className="nav-label">Scheduled</span> {s.scheduled.length > 0 && <span className="nav-count" aria-hidden="true">{s.scheduled.length}</span>}
            </button>
            <button type="button" className={`nav-item${s.aceView === 'library' ? ' is-selected' : ''}`} title={s.sidebarOpen ? undefined : 'Library'} aria-label="Library" onClick={() => dispatch({ type: 'patch', patch: { aceView: 'library', canvasOpen: false } })}><LayoutGrid aria-hidden="true" /><span className="nav-label">Library</span></button>
            {s.sidebarOpen ? (
              <>
                <hr />
                <div className="recent-head"><span>Recent</span><Search aria-hidden="true" /></div>
                {s.messages.length > 0 && (
                  <button type="button" className={`recent-item${s.aceView === 'chat' ? ' is-selected' : ''}`} onClick={() => dispatch({ type: 'openChat' })}>
                    {s.chatTitle}
                  </button>
                )}
              </>
            ) : s.messages.length > 0 && (
              <button type="button" className={`nav-item${s.aceView === 'chat' ? ' is-selected' : ''}`} title={s.chatTitle ?? 'Recent chat'} aria-label={`Recent: ${s.chatTitle ?? 'chat'}`} onClick={() => dispatch({ type: 'openChat' })}><MessageSquare aria-hidden="true" /></button>
            )}
            <div className="account">
              <span className="avatar" aria-hidden="true" title={USER.full}>{USER.initial}</span>
              <span className="account-name nav-label" title={USER.email}>{USER.full}</span>
              {s.sidebarOpen && <button type="button" className="upgrade">Upgrade</button>}
            </div>
          </aside>
        )}
        <main className={`canvas${askOpen ? ' has-askace' : ''}`}>
          <div className="canvas-page">{children}</div>
          {askOpen && <AskAcePanel />}
        </main>
      </div>
    </div>
  );
}
