import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

const CHAVE = "margo-carrinho";
const CHAVE_SACOLA = "margo-sacola";
const CarrinhoContext = createContext(null);

function ler() {
  try {
    const salvo = JSON.parse(window.localStorage.getItem(CHAVE) || "[]");
    return Array.isArray(salvo) ? salvo : [];
  } catch {
    return [];
  }
}

// Identificador desta sacola (deste aparelho), usado nas reservas
function idDaSacola() {
  try {
    let id = window.localStorage.getItem(CHAVE_SACOLA);
    if (!id) {
      id = crypto.randomUUID();
      window.localStorage.setItem(CHAVE_SACOLA, id);
    }
    return id;
  } catch {
    return null;
  }
}

const assinatura = (lista) =>
  lista
    .map((i) => `${i.id}:${i.quantidade}`)
    .sort()
    .join(",");

export function CarrinhoProvider({ children }) {
  const [itens, setItens] = useState([]);
  const [carregado, setCarregado] = useState(false);
  // Reserva no servidor: { aberta, expira_em, disponivel (o máximo de cada bolo para esta sacola) }
  const [reserva, setReserva] = useState(null);
  // Bolos que não couberam (acabou o estoque): [{ nome, queria, ficou }]
  const [ajustes, setAjustes] = useState([]);
  const sacola = useRef(null);
  const enviado = useRef(null);
  const timer = useRef(null);

  useEffect(() => {
    sacola.current = idDaSacola();
    setItens(ler());
    setCarregado(true);
  }, []);

  useEffect(() => {
    if (!carregado) return;
    try {
      window.localStorage.setItem(CHAVE, JSON.stringify(itens));
    } catch {
      // navegação privada ou armazenamento cheio: o carrinho vale só nesta aba
    }
  }, [itens, carregado]);

  // Reserva no servidor o que está na sacola e ajusta ao que realmente tem
  const reservar = useCallback(async (lista) => {
    if (!sacola.current) return;
    try {
      const res = await fetch("/api/reservas", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sacola: sacola.current, itens: lista.map((i) => ({ id: i.id, quantidade: i.quantidade })) }),
      });
      if (!res.ok) return;
      const r = await res.json();
      setReserva(r);
      // Loja fechada: a sacola fica guardada como está, sem reserva
      if (!r.aberta) return;
      const ficou = Object.fromEntries(r.itens.map((i) => [i.id, i.quantidade]));
      const cortes = lista.filter((i) => (ficou[i.id] || 0) < i.quantidade).map((i) => ({ nome: i.nome, queria: i.quantidade, ficou: ficou[i.id] || 0 }));
      if (cortes.length) {
        setAjustes(cortes);
        setItens((atual) =>
          atual
            .map((i) => (ficou[i.id] ? { ...i, quantidade: Math.min(i.quantidade, ficou[i.id]) } : null))
            .filter(Boolean)
        );
      }
      enviado.current = assinatura(r.itens);
    } catch {
      // sem internet: tenta de novo na próxima mudança
    }
  }, []);

  // O estoque mudou (a página se atualizou): traz o máximo de cada bolo, sem mexer no prazo da
  // reserva. Se a loja abriu ou fechou nesse meio tempo, refaz a reserva por inteiro.
  const ultimo = useRef({ itens, reserva });
  ultimo.current = { itens, reserva };
  const atualizarLimites = useCallback(async () => {
    if (!sacola.current || !ultimo.current.reserva) return;
    try {
      const res = await fetch(`/api/reservas?sacola=${sacola.current}`, { cache: "no-store" });
      if (!res.ok) return;
      const r = await res.json();
      if (r.aberta !== ultimo.current.reserva.aberta || r.data !== ultimo.current.reserva.data) {
        return reservar(ultimo.current.itens);
      }
      setReserva((antes) => ({ ...antes, disponivel: r.disponivel }));
    } catch {
      // sem internet: confere na próxima atualização
    }
  }, [reservar]);

  // A cada mudança na sacola, reserva de novo (com uma pequena espera para juntar cliques)
  useEffect(() => {
    if (!carregado) return;
    if (enviado.current === assinatura(itens)) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      enviado.current = assinatura(itens);
      reservar(itens);
    }, 350);
    return () => clearTimeout(timer.current);
  }, [itens, carregado, reservar]);

  const valor = useMemo(() => {
    const quantidade = itens.reduce((s, i) => s + i.quantidade, 0);
    const total = itens.reduce((s, i) => s + i.preco * i.quantidade, 0);
    return {
      itens,
      carregado,
      quantidade,
      total,
      sacola: sacola.current,
      reserva,
      ajustes,
      limparAjustes: () => setAjustes([]),
      // Confere de novo com o servidor (ex.: a reserva venceu)
      reservarDeNovo: () => reservar(itens),
      atualizarLimites,
      // Máximo deste bolo para esta sacola: o que o servidor disse, ou o estoque da página
      maximo(id, estoquePagina) {
        if (reserva?.aberta && reserva.disponivel && id in reserva.disponivel) return reserva.disponivel[id];
        if (estoquePagina && id in estoquePagina) return estoquePagina[id] + (itens.find((i) => i.id === id)?.quantidade || 0);
        return 0;
      },
      adicionar(produto, qtd = 1) {
        setItens((atual) => {
          const existe = atual.find((i) => i.id === produto.id);
          if (existe) {
            return atual.map((i) => (i.id === produto.id ? { ...i, quantidade: Math.min(i.quantidade + qtd, 50) } : i));
          }
          return [
            ...atual,
            {
              id: produto.id,
              nome: produto.name,
              preco: Number(produto.price) || 0,
              imagem: produto.product_images?.[0] || null,
              quantidade: qtd,
            },
          ];
        });
      },
      alterar(id, quantidade) {
        setItens((atual) =>
          quantidade <= 0 ? atual.filter((i) => i.id !== id) : atual.map((i) => (i.id === id ? { ...i, quantidade: Math.min(quantidade, 50) } : i))
        );
      },
      limpar() {
        setItens([]);
      },
      // Atualiza nome, preço e foto pelo cardápio atual (a sacola pode ter ficado dias guardada)
      sincronizar(cardapio) {
        setItens((atual) => {
          let mudou = false;
          const novo = atual.map((i) => {
            const c = cardapio[i.id];
            if (!c) return i;
            const atualizado = { ...i, nome: c.nome, preco: c.preco, imagem: c.imagem };
            if (atualizado.nome !== i.nome || atualizado.preco !== i.preco || atualizado.imagem !== i.imagem) mudou = true;
            return atualizado;
          });
          return mudou ? novo : atual;
        });
      },
    };
  }, [itens, carregado, reserva, ajustes, reservar, atualizarLimites]);

  return <CarrinhoContext.Provider value={valor}>{children}</CarrinhoContext.Provider>;
}

export function useCarrinho() {
  return useContext(CarrinhoContext);
}

// Mantém o máximo de cada bolo igual ao estoque que a página acabou de receber
export function useLimitesEmDia(estoque) {
  const { atualizarLimites } = useCarrinho();
  const chave = JSON.stringify(estoque || null);
  useEffect(() => {
    atualizarLimites();
  }, [chave, atualizarLimites]);
}

// Aviso quando a sacola foi ajustada porque o estoque acabou
export function AvisoAjustes({ className = "" }) {
  const carrinho = useCarrinho();
  if (!carrinho?.ajustes.length) return null;
  return (
    <div className={`rounded-xl px-4 py-3 ${className}`} style={{ background: "#fdecc8", color: "#7a4b00" }} role="status">
      <p className="font-semibold">Acabou o estoque de alguns bolos e sua sacola foi ajustada:</p>
      <ul className="mt-1 text-sm">
        {carrinho.ajustes.map((a) => (
          <li key={a.nome}>
            {a.nome}: {a.ficou ? `ficaram ${a.ficou} de ${a.queria}` : "acabou e saiu da sacola"}
          </li>
        ))}
      </ul>
      <button type="button" className="mt-1 min-h-[2.75rem] text-sm underline" onClick={carrinho.limparAjustes}>
        Entendi
      </button>
    </div>
  );
}
