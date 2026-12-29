import { createRoot } from 'react-dom/client';
import '@/libs/config/fontawesome';
import './preview.css';
import { App, isLook } from './App';
import { W, type Lang } from './words';

// The page around the frame says the language and where to go from here: index.html?lang=tr&model=/tr/demo-ev&back=/tr#energy
// It also sets the theme (the `dark` class and the colours) on this document; on its own the preview follows the system.
const query = new URLSearchParams(location.search);
const lang: Lang = query.get('lang') === 'tr' ? 'tr' : 'en';
/** A path on this site, nothing else. */
const path = (name: string) => { const p = query.get(name) ?? ''; return /^\/(?!\/)[\w/#-]*$/.test(p) ? p : undefined; };
const asked = location.hash.slice(1);
const root = document.documentElement;
root.lang = lang;
document.title = W[lang].title;
if (window.parent === window) root.classList.toggle('dark', matchMedia('(prefers-color-scheme: dark)').matches);

// The kit's Turkish is only fetched for Turkish pages.
void (lang === 'tr' ? import('./kit-tr').then((m) => m.KIT_TR) : Promise.resolve(undefined)).then((texts) => {
  createRoot(document.getElementById('root')!).render(<App lang={lang} look={isLook(asked) ? asked : undefined} texts={texts} model={path('model')} back={path('back')} />);
});
