import { useEffect, useState } from "react";
import Layout from "@/components/Layout";
import { adminFetch } from "@/lib/adminClient";
import { DIAS, formatarData, proximaEntrega } from "@/lib/entrega";

const TIPOS = [
  ["telefone", "Telefone"],
  ["cpf", "CPF"],
  ["cnpj", "CNPJ"],
  ["email", "E-mail"],
  ["aleatoria", "Chave aleatória"],
];

export default function Settings() {
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState(null);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    adminFetch("/api/admin/configuracoes")
      .then(setForm)
      .catch((e) => setMsg({ erro: true, texto: e.message }));
  }, []);

  if (!form) {
    return (
      <Layout>
        <h1>Configurações</h1>
        {msg ? <p className="text-red-800">{msg.texto}</p> : <p className="text-gray-500">Carregando...</p>}
      </Layout>
    );
  }

  const campo = (k) => ({ value: form[k] ?? "", onChange: (e) => setForm({ ...form, [k]: e.target.value }) });
  const entrega = proximaEntrega({ ...form, dia_entrega: Number(form.dia_entrega), dia_limite: Number(form.dia_limite) });

  async function salvar(e) {
    e.preventDefault();
    setSalvando(true);
    setMsg(null);
    try {
      const salvo = await adminFetch("/api/admin/configuracoes", {
        method: "PUT",
        body: { ...form, dia_entrega: Number(form.dia_entrega), dia_limite: Number(form.dia_limite) },
      });
      setForm(salvo);
      setMsg({ texto: "Configurações salvas. A loja já mostra as mudanças." });
    } catch (err) {
      setMsg({ erro: true, texto: err.message });
    }
    setSalvando(false);
  }

  return (
    <Layout>
      <h1>Configurações</h1>
      <form onSubmit={salvar} className="max-w-xl space-y-6">
        <fieldset>
          <legend className="mb-2 font-semibold text-violet-900">Loja</legend>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.loja_aberta}
              onChange={(e) => setForm({ ...form, loja_aberta: e.target.checked })}
            />
            Loja recebendo pedidos
          </label>
          <label className="mt-3 block">Nome da loja</label>
          <input {...campo("nome_loja")} maxLength={60} />
          <label>Empresa atendida (aparece como “Próxima entrega na …”)</label>
          <input {...campo("empresa")} maxLength={80} placeholder="Opcional" />
          <label>Aviso no topo da loja</label>
          <textarea {...campo("aviso")} maxLength={300} rows={2} placeholder="Ex.: Esta semana tem bolo de pote de Natal!" />
        </fieldset>

        <fieldset>
          <legend className="mb-2 font-semibold text-violet-900">Entrega e prazo</legend>
          <div className="grid gap-x-3 sm:grid-cols-3">
            <div>
              <label>Dia da entrega</label>
              <select {...campo("dia_entrega")}>
                {DIAS.map((d, i) => (
                  <option key={d} value={i}>{d}</option>
                ))}
              </select>
            </div>
            <div>
              <label>Pedidos até</label>
              <select {...campo("dia_limite")}>
                {DIAS.map((d, i) => (
                  <option key={d} value={i}>{d}</option>
                ))}
              </select>
            </div>
            <div>
              <label>Horário limite</label>
              <input type="time" {...campo("hora_limite")} required />
            </div>
          </div>
          <label>Pedidos do que sobrou no estoque até (no dia da entrega)</label>
          <input type="time" {...campo("estoque_ate")} className="sm:max-w-[12rem]" />
          {entrega && (
            <p className="text-sm text-gray-600">Com essas regras, a próxima entrega é {formatarData(entrega.data)}.</p>
          )}
        </fieldset>

        <fieldset>
          <legend className="mb-2 font-semibold text-violet-900">Pagamento e contato</legend>
          <label>WhatsApp que recebe os comprovantes</label>
          <input {...campo("whatsapp")} type="tel" placeholder="(11) 91234-5678" maxLength={30} />
          <div className="grid gap-x-3 sm:grid-cols-3">
            <div>
              <label>Tipo da chave Pix</label>
              <select {...campo("pix_tipo")}>
                {TIPOS.map(([v, r]) => (
                  <option key={v} value={v}>{r}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label>Chave Pix</label>
              <input {...campo("pix_chave")} maxLength={77} />
            </div>
          </div>
          <div className="grid gap-x-3 sm:grid-cols-2">
            <div>
              <label>Nome do recebedor</label>
              <input {...campo("pix_nome")} maxLength={60} placeholder="Como aparece no banco" />
            </div>
            <div>
              <label>Cidade do recebedor</label>
              <input {...campo("pix_cidade")} maxLength={40} placeholder="Ex.: São Paulo" />
            </div>
          </div>
          <p className="text-sm text-gray-600">
            Depois de salvar, faça um pedido de teste e confira se o banco mostra o seu nome ao ler o QR Code.
          </p>
        </fieldset>

        {msg && (
          <p className={`rounded p-2 ${msg.erro ? "bg-red-100 text-red-800" : "bg-green-100 text-green-900"}`}>{msg.texto}</p>
        )}
        <button type="submit" className="btn-primary" disabled={salvando}>
          {salvando ? "Salvando..." : "Salvar configurações"}
        </button>
      </form>
    </Layout>
  );
}
