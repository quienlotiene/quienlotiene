// Ilustraciones simples para el modo demo y la pantalla de entrada (en la app real se usan las fotos del usuario)
const BG = { martillo: "#ffcb2e", tupper: "#ff8a6b", mesa: "#12a77f", llave: "#6c7bff", ensaladera: "#2b44ff", cuchilla: "#ff5a3c" };

const SHAPES = {
  martillo: () => `<g transform="rotate(-35 100 100)"><rect x="91" y="62" width="18" height="112" rx="7" fill="#9a5f2c"/><rect x="54" y="42" width="92" height="34" rx="9" fill="#2f3646"/><rect x="54" y="42" width="34" height="34" rx="9" fill="#58627a"/></g>`,
  tupper: () => `<rect x="42" y="82" width="116" height="70" rx="14" fill="#fff"/><rect x="34" y="64" width="132" height="26" rx="10" fill="#2b44ff"/><rect x="62" y="108" width="76" height="9" rx="4.5" fill="#2b44ff" fill-opacity=".25"/><circle cx="100" cy="77" r="6" fill="#fff"/>`,
  mesa: () => `<rect x="28" y="72" width="144" height="16" rx="7" fill="#fff"/><path d="M54 90l-20 68M146 90l20 68M72 90l56 68M128 90L72 158" stroke="#fff" stroke-width="9" stroke-linecap="round" fill="none"/>`,
  llave: () => `<g transform="rotate(42 100 100)"><rect x="91" y="54" width="18" height="108" rx="9" fill="#eef0ff"/><circle cx="100" cy="54" r="27" fill="#eef0ff"/><rect x="92" y="22" width="16" height="34" fill="${BG.llave}"/></g>`,
  ensaladera: () => `<circle cx="78" cy="86" r="17" fill="#3dd6aa"/><circle cx="106" cy="76" r="20" fill="#19b58a"/><circle cx="134" cy="88" r="15" fill="#ff5a3c"/><path d="M30 94h140a70 64 0 0 1-140 0z" fill="#fff"/>`,
  cuchilla: () => `<g transform="rotate(-38 100 100)"><path d="M91 26h20c10 32 8 76-4 104H91z" fill="#eef0ff"/><rect x="88" y="128" width="24" height="48" rx="9" fill="#2f3646"/></g>`,
};

export const KINDS = Object.keys(SHAPES);

export function art(kind) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" fill="${BG[kind]}"/>${SHAPES[kind]()}</svg>`;
  return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
}
