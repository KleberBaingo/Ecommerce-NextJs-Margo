import { createContext, useContext, useEffect, useMemo, useState } from "react";

const CHAVE = "margo-carrinho";
const CarrinhoContext = createContext(null);

function ler() {
  try {
    const salvo = JSON.parse(window.localStorage.getItem(CHAVE) || "[]");
    return Array.isArray(salvo) ? salvo : [];
  } catch {
    return [];
  }
}

export function CarrinhoProvider({ children }) {
  const [itens, setItens] = useState([]);
  const [carregado, setCarregado] = useState(false);

  useEffect(() => {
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

  const valor = useMemo(() => {
    const quantidade = itens.reduce((s, i) => s + i.quantidade, 0);
    const total = itens.reduce((s, i) => s + i.preco * i.quantidade, 0);
    return {
      itens,
      carregado,
      quantidade,
      total,
      adicionar(produto, qtd = 1) {
        setItens((atual) => {
          const existe = atual.find((i) => i.id === produto.id);
          if (existe) {
            return atual.map((i) =>
              i.id === produto.id ? { ...i, quantidade: Math.min(i.quantidade + qtd, 50) } : i
            );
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
          quantidade <= 0
            ? atual.filter((i) => i.id !== id)
            : atual.map((i) => (i.id === id ? { ...i, quantidade: Math.min(quantidade, 50) } : i))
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
  }, [itens, carregado]);

  return <CarrinhoContext.Provider value={valor}>{children}</CarrinhoContext.Provider>;
}

export function useCarrinho() {
  return useContext(CarrinhoContext);
}
