import { createRoot } from 'react-dom/client';
import '@/libs/config/fontawesome';
import './preview.css';
import { App } from './App';
import type { Lang } from './data';
import { isLook, W } from './words';

// As the smart home preview: index.html?lang=tr&back=/tr#door, and the page around the frame sets the theme on this document.
const query = new URLSearchParams(location.search);
const lang: Lang = query.get('lang') === 'tr' ? 'tr' : 'en';
const page = query.get('back') ?? '';
const asked = location.hash.slice(1);
document.documentElement.lang = lang;
document.title = W[lang].title;
// The platform keeps its own colours: the page around it lends only light or dark and the font.
document.documentElement.dataset.own = '';
if (window.parent === window) document.documentElement.classList.toggle('dark', matchMedia('(prefers-color-scheme: dark)').matches);
createRoot(document.getElementById('root')!).render(<App lang={lang} look={isLook(asked) ? asked : undefined} back={/^\/(?!\/)[\w/#-]*$/.test(page) ? page : undefined} />);
