// Vite's ?raw import gives a file's text. TypeScript needs this to accept it (component-page design D2).
declare module '*?raw' {
  const text: string;
  export default text;
}
