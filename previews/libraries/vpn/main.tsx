import { createRoot } from 'react-dom/client';
import '@/libs/config/fontawesome';
import '../preview.css';
import { asked } from '../Frame';
import { App } from './App';
import { VPN } from './words';

const { lang, back, look } = asked('vpn');
document.documentElement.lang = lang; document.title = VPN[lang].title;
if (window.parent === window) document.documentElement.classList.toggle('dark', matchMedia('(prefers-color-scheme: dark)').matches);
createRoot(document.getElementById('root')!).render(<App lang={lang} back={back} look={look} />);
