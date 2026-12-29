// What Vite resolves: the address of MapLibre's worker, and stylesheets.
declare module '*?worker&url' {
  const url: string;
  export default url;
}
declare module '*.css';
