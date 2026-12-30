import { createRoot } from 'react-dom/client';
import '@/libs/config/fontawesome';
import '../preview.css';
import { asked, ownColours } from '../Frame';
import { App } from './App';
import { D } from './words';

const { lang, back, look } = asked('deployer');
document.documentElement.lang = lang; ownColours(); document.title = D[lang].title;
if (window.parent === window) document.documentElement.classList.toggle('dark', matchMedia('(prefers-color-scheme: dark)').matches);
createRoot(document.getElementById('root')!).render(<App lang={lang} back={back} look={look} />);
