/*
  Only in the hosted build (vite build --mode hosted). A strip above the
  simulated browser window, because the prototype is public there and shows
  simplified pages under real product names (Sherry, Dec 31).
*/
import { useEffect } from 'react';
import { openDemo } from '../demo/DemoController';

export function HostedNotice() {
  useEffect(() => {
    document.body.classList.add('has-notice');
    return () => document.body.classList.remove('has-notice');
  }, []);
  return (
    <aside className="hosted-notice" aria-label="About this page">
      <span><b>Concept prototype.</b> Canva, Gmail, Facebook, Amazon, Pinterest, Google and WhatsApp pages are simulated and not affiliated with those companies. Nothing is sent, posted or bought.</span>
      <button type="button" onClick={openDemo}>Watch the walkthrough</button>
    </aside>
  );
}
