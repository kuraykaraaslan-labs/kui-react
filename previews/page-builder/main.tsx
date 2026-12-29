import { createRoot } from 'react-dom/client';
import '@/libs/config/fontawesome';
import './preview.css';
import { App } from './App';
import { isLook } from './page';
import { STARTS, W, type Lang, type Start } from './words';

// As the smart home preview: index.html?lang=tr&back=/tr#data, here also start=bakery for another sample page, and the page around the frame sets the theme on this document.
const query = new URLSearchParams(location.search);
const lang: Lang = query.get('lang') === 'tr' ? 'tr' : 'en';
const start = query.get('start') ?? '';
const page = query.get('back') ?? '';
const asked = location.hash.slice(1);
document.documentElement.lang = lang;
document.title = W[lang].title;
if (window.parent === window) document.documentElement.classList.toggle('dark', matchMedia('(prefers-color-scheme: dark)').matches);
createRoot(document.getElementById('root')!).render(<App lang={lang} start={Object.hasOwn(STARTS[lang], start) ? start as Start : undefined} look={isLook(asked) ? asked : undefined} back={/^\/(?!\/)[\w/#-]*$/.test(page) ? page : undefined} />);
