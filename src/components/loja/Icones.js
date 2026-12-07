// Ícones de traço simples usados na loja
const base = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true };

export const IconeSacola = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}>
    <path d="M5 8h14l-1.2 11.2a1.5 1.5 0 0 1-1.5 1.3H7.7a1.5 1.5 0 0 1-1.5-1.3L5 8Z" />
    <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
  </svg>
);
export const IconeCasa = ({ cheio, ...p }) => (
  <svg viewBox="0 0 24 24" {...base} {...p} fill={cheio ? "currentColor" : "none"}>
    <path d="M4 11.5 12 5l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19v-7.5Z" />
  </svg>
);
export const IconePedidos = ({ cheio, ...p }) => (
  <svg viewBox="0 0 24 24" {...base} {...p}>
    <rect x="5" y="3.5" width="14" height="17" rx="3" fill={cheio ? "currentColor" : "none"} />
    <path d="M9 9h6M9 13h6M9 17h3" stroke={cheio ? "#fff" : "currentColor"} />
  </svg>
);
export const IconeConversa = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}>
    <path d="M4.5 19.5 6 15.8A7.5 7.5 0 1 1 9 18.6l-4.5.9Z" />
  </svg>
);
export const IconeLocal = (p) => (
  <svg viewBox="0 0 24 24" {...p} aria-hidden="true">
    <path fill="currentColor" d="M12 2.5a7 7 0 0 0-7 7c0 5 7 12 7 12s7-7 7-12a7 7 0 0 0-7-7Zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5Z" />
  </svg>
);
export const IconeCalendario = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}>
    <rect x="4" y="5.5" width="16" height="15" rx="2.5" />
    <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
  </svg>
);
export const IconeVoltar = (p) => (
  <svg viewBox="0 0 24 24" {...base} strokeWidth={2.2} {...p}>
    <path d="m14.5 5-7 7 7 7" />
  </svg>
);
export const IconeLixeira = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}>
    <path d="M5 7h14M10 7V5h4v2M7 7l.8 12a1.5 1.5 0 0 0 1.5 1.4h5.4a1.5 1.5 0 0 0 1.5-1.4L17 7M10.5 11v5M13.5 11v5" />
  </svg>
);
export const IconeGrade = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}>
    <rect x="4" y="4" width="6.5" height="6.5" rx="2.5" />
    <rect x="13.5" y="4" width="6.5" height="6.5" rx="2.5" />
    <rect x="4" y="13.5" width="6.5" height="6.5" rx="2.5" />
    <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="2.5" />
  </svg>
);
export const IconeMais = ({ cheio, ...p }) => (
  <svg viewBox="0 0 24 24" {...base} {...p}>
    <circle cx="12" cy="8.5" r="3.8" fill={cheio ? "currentColor" : "none"} />
    <path d="M4.5 20c.9-3.6 3.9-5.5 7.5-5.5s6.6 1.9 7.5 5.5" fill={cheio ? "currentColor" : "none"} />
  </svg>
);
export const IconeSeta = (p) => (
  <svg viewBox="0 0 24 24" {...base} strokeWidth={2} {...p}>
    <path d="m9.5 5 7 7-7 7" />
  </svg>
);
