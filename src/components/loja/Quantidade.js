export default function Quantidade({ valor, onChange, min = 0 }) {
  const estilo = { background: "#fff", border: "1.5px solid var(--glace)" };
  return (
    <div className="inline-flex items-center rounded-full" style={estilo}>
      <button
        type="button"
        className="grid h-11 w-11 place-items-center text-xl"
        onClick={() => onChange(Math.max(min, valor - 1))}
        aria-label="Diminuir quantidade"
      >
        −
      </button>
      <span className="w-6 text-center font-semibold" aria-live="polite">
        {valor}
      </span>
      <button
        type="button"
        className="grid h-11 w-11 place-items-center text-xl"
        onClick={() => onChange(Math.min(50, valor + 1))}
        aria-label="Aumentar quantidade"
      >
        +
      </button>
    </div>
  );
}
