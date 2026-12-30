// What the bundler turns into text or a style sheet.
declare module '*.css';
declare module '*?raw' { const text: string; export default text; }
