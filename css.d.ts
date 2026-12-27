// Lets TypeScript accept `import './x.css'` on a fresh checkout. Next declares the
// same thing through next-env.d.ts, but that file is generated and not committed,
// and `npm ci` builds the library before it exists.
declare module '*.css' {}
