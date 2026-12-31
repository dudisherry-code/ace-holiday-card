import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/poppins/400.css';
import '@fontsource/poppins/500.css';
import '@fontsource/poppins/600.css';
import '@fontsource/dancing-script/600.css';
import '@fontsource/playfair-display/500.css';
import '@fontsource/playfair-display/500-italic.css';
import '@fontsource/poppins/800.css';
import './styles/base.css';
import { AceProvider } from './flow/ace';
import { SessionProvider } from './state/session';
import App from './App';
import { lazy, Suspense } from 'react';
const FrameGallery = lazy(() => import('./dev/FrameGallery'));

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {import.meta.env.DEV && location.search.includes('frames') ? <Suspense><FrameGallery /></Suspense> : <SessionProvider><AceProvider><App /></AceProvider></SessionProvider>}
  </StrictMode>,
);
