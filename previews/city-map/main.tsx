import { createRoot } from 'react-dom/client';
import '@/libs/config/fontawesome';
import './preview.css';
import { App, isLook } from './App';
import { W, type Lang } from './words';

// As the other previews: index.html?lang=tr&back=/tr#scenario, and the page around the frame sets the theme on this document.
const query = new URLSearchParams(location.search);
const lang: Lang = query.get('lang') === 'tr' ? 'tr' : 'en';
const page = query.get('back') ?? '';
const asked = location.hash.slice(1);
const engine = () => import('./map');
document.documentElement.lang = lang;
document.title = W[lang].title;
if (window.parent === window) document.documentElement.classList.toggle('dark', matchMedia('(prefers-color-scheme: dark)').matches);
createRoot(document.getElementById('root')!).render(<App lang={lang} look={isLook(asked) ? asked : undefined} back={/^\/(?!\/)[\w/#-]*$/.test(page) ? page : undefined} engine={engine} />);
