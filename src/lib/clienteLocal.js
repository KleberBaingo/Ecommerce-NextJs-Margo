// Dados guardados no celular do cliente (sem login)
const CLIENTE = "margo-cliente";
const PEDIDOS = "margo-pedidos";

function ler(chave, padrao) {
  try {
    const v = JSON.parse(window.localStorage.getItem(chave));
    return v ?? padrao;
  } catch {
    return padrao;
  }
}
function gravar(chave, valor) {
  try {
    window.localStorage.setItem(chave, JSON.stringify(valor));
  } catch {}
}

export const lerCliente = () => ler(CLIENTE, {});
export const salvarCliente = ({ nome, telefone, setor }) => gravar(CLIENTE, { nome, telefone, setor });

export const lerPedidos = () => {
  const lista = ler(PEDIDOS, []);
  return Array.isArray(lista) ? lista : [];
};
export const salvarPedido = (id) => gravar(PEDIDOS, [id, ...lerPedidos().filter((x) => x !== id)].slice(0, 30));

// "Sair" no celular do cliente: apaga dados, histórico e sacola guardados aqui
export function apagarDadosLocais() {
  try {
    [CLIENTE, PEDIDOS, "margo-carrinho"].forEach((k) => window.localStorage.removeItem(k));
  } catch {}
}
