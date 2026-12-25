import { useEffect, useMemo, useState } from "react";
import { QrCode } from "lucide-react";
import Layout from "@/components/Layout";
import { adminFetch } from "@/lib/adminClient";
import { DIAS, formatarData, formatarHora, proximaEntrega } from "@/lib/entrega";
import { Aviso, Bloco } from "@/components/admin/ui";

const TIPOS = [
  ["telefone", "Telefone"],
  ["cpf", "CPF"],
  ["cnpj", "CNPJ"],
  ["email", "E-mail"],
  ["aleatoria", "Chave aleatória"],
];

const CAMPOS = ["loja_aberta", "nome_loja", "empresa", "aviso", "dia_entrega", "dia_limite", "hora_limite", "fechar_sozinha", "whatsapp", "pix_tipo", "pix_chave", "pix_nome", "pix_cidade"];

// O interruptor mostra como a loja está de verdade (ela pode ter fechado sozinha no prazo)
const comInterruptor = (c) => ({ ...c, loja_aberta: c.estado?.aberta ?? c.loja_aberta });

export default function Configuracoes() {
  const [form, setForm] = useState(null);
  const [salvo, setSalvo] = useState(null);
  const [msg, setMsg] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const [teste, setTeste] = useState(null);

  useEffect(() => {
    adminFetch("/api/admin/configuracoes")
      .then((c) => {
        setForm(comInterruptor(c));
        setSalvo(comInterruptor(c));
      })
      .catch((e) => setMsg({ tipo: "erro", texto: e.message }));
  }, []);

  const alterados = useMemo(
    () => (form && salvo ? CAMPOS.filter((k) => String(form[k] ?? "") !== String(salvo[k] ?? "")).length : 0),
    [form, salvo]
  );

  // Avisa antes de sair com mudanças não salvas
  useEffect(() => {
    if (!alterados) return;
    const aviso = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", aviso);
    return () => window.removeEventListener("beforeunload", aviso);
  }, [alterados]);

  if (!form) {
    return (
      <Layout>
        <h1>Configurações</h1>
        {msg ? <Aviso tipo="erro">{msg.texto}</Aviso> : <p className="text-gray-500">Carregando...</p>}
      </Layout>
    );
  }

  const campo = (k) => ({ id: k, value: form[k] ?? "", onChange: (e) => setForm({ ...form, [k]: e.target.value }) });
  const regras = { ...form, dia_entrega: Number(form.dia_entrega), dia_limite: Number(form.dia_limite) };
  const entrega = proximaEntrega(regras);

  async function salvar(e) {
    e?.preventDefault();
    setSalvando(true);
    setMsg(null);
    try {
      const novo = await adminFetch("/api/admin/configuracoes", {
        method: "PUT",
        body: { ...regras, abrir: form.loja_aberta && !salvo.loja_aberta },
      });
      setForm(comInterruptor(novo));
      setSalvo(comInterruptor(novo));
      setMsg({ tipo: "sucesso", texto: "Configurações salvas. A loja já mostra as mudanças." });
    } catch (err) {
      setMsg({ tipo: "erro", texto: err.message });
    }
    setSalvando(false);
  }

  async function testarPix() {
    setTeste({ carregando: true });
    try {
      setTeste(await adminFetch("/api/admin/pix-teste", { method: "POST", body: form }));
    } catch (e) {
      setTeste({ erro: e.message });
    }
  }

  return (
    <Layout>
      <h1>Configurações</h1>
      {msg && (
        <div className="mb-4">
          <Aviso tipo={msg.tipo}>{msg.texto}</Aviso>
        </div>
      )}

      <form onSubmit={salvar}>
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
          <div className="space-y-5">
            <Bloco titulo="Loja">
              <div className="mb-4 flex items-center gap-3 rounded-2xl bg-[#f6efee] p-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    {form.loja_aberta ? "Recebendo pedidos" : !salvo.loja_aberta && form.estado?.motivo === "prazo" ? "Fechou sozinha no prazo" : "Loja fechada"}
                  </p>
                  <p className="text-sm text-[#85695e]">
                    {form.loja_aberta && !salvo.loja_aberta
                      ? "Salve para abrir a loja para a próxima entrega."
                      : "Também dá para abrir e fechar na tela Início."}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={!!form.loja_aberta}
                  aria-label="Loja recebendo pedidos"
                  onClick={() => setForm({ ...form, loja_aberta: !form.loja_aberta })}
                  className="grid min-h-[2.75rem] place-items-center px-1"
                >
                  <span className={`relative h-7 w-12 rounded-full transition ${form.loja_aberta ? "bg-[#2f8a45]" : "bg-[#d9c9c4]"}`} aria-hidden="true">
                    <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${form.loja_aberta ? "left-6" : "left-1"}`} />
                  </span>
                </button>
              </div>
              <label htmlFor="nome_loja">Nome da loja</label>
              <input {...campo("nome_loja")} maxLength={60} />
              <label htmlFor="empresa">Empresa atendida</label>
              <input {...campo("empresa")} maxLength={80} placeholder="Opcional" />
              <label htmlFor="aviso">Aviso no topo da loja</label>
              <textarea {...campo("aviso")} maxLength={300} rows={2} placeholder="Ex.: Esta semana tem bolo de pote de Natal!" className="!mb-1" />
              <p className="text-sm text-[#85695e]">Deixe vazio para não mostrar aviso.</p>
            </Bloco>

            <Bloco titulo="Entrega e prazo">
              <div className="grid gap-x-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="dia_entrega">Dia da entrega</label>
                  <select {...campo("dia_entrega")}>
                    {DIAS.map((d, i) => (
                      <option key={d} value={i}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="dia_limite">Pedidos até</label>
                  <select {...campo("dia_limite")}>
                    {DIAS.map((d, i) => (
                      <option key={d} value={i}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="hora_limite">Horário limite</label>
                  <input type="time" {...campo("hora_limite")} required />
                </div>
              </div>
              <div className="mb-4 flex items-center gap-3 rounded-2xl bg-[#f6efee] p-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">Fechar a loja sozinha depois do prazo</p>
                  <p className="text-sm text-[#85695e]">
                    {form.fechar_sozinha !== false
                      ? "Quando passa o prazo, a loja fecha sozinha. Na semana seguinte, você abre de novo na tela Início."
                      : "Desligado: a loja não fecha no prazo. Os pedidos passam para a entrega da semana seguinte."}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={form.fechar_sozinha !== false}
                  aria-label="Fechar a loja sozinha depois do prazo"
                  onClick={() => setForm({ ...form, fechar_sozinha: form.fechar_sozinha === false })}
                  className="grid min-h-[2.75rem] place-items-center px-1"
                >
                  <span className={`relative h-7 w-12 rounded-full transition ${form.fechar_sozinha !== false ? "bg-[#2f8a45]" : "bg-[#d9c9c4]"}`} aria-hidden="true">
                    <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${form.fechar_sozinha !== false ? "left-6" : "left-1"}`} />
                  </span>
                </button>
              </div>
              {entrega && (
                <p className="rounded-2xl bg-[#f6efee] px-4 py-3 text-sm">
                  Com essas regras: pedidos até <strong>{DIAS[regras.dia_limite]}, {formatarHora(form.hora_limite)}</strong> para a entrega de{" "}
                  <strong>{formatarData(entrega.data)}</strong>, só do que estiver no estoque.
                  {form.fechar_sozinha !== false ? " Depois disso a loja fecha sozinha." : ""}
                </p>
              )}
            </Bloco>

            <Bloco titulo="Pagamento e contato">
              <label htmlFor="whatsapp">WhatsApp que recebe os comprovantes</label>
              <input {...campo("whatsapp")} type="tel" placeholder="(11) 91234-5678" maxLength={30} />
              <div className="grid gap-x-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="pix_tipo">Tipo da chave Pix</label>
                  <select {...campo("pix_tipo")}>
                    {TIPOS.map(([v, r]) => (
                      <option key={v} value={v}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="pix_chave">Chave Pix</label>
                  <input {...campo("pix_chave")} maxLength={77} />
                </div>
              </div>
              <div className="grid gap-x-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="pix_nome">Nome do recebedor</label>
                  <input {...campo("pix_nome")} maxLength={60} placeholder="Como aparece no banco" />
                </div>
                <div>
                  <label htmlFor="pix_cidade">Cidade do recebedor</label>
                  <input {...campo("pix_cidade")} maxLength={40} placeholder="Ex.: São Paulo" />
                </div>
              </div>
            </Bloco>
          </div>

          <div className="space-y-5 lg:sticky lg:top-4">
            <Bloco titulo="Como a loja mostra">
              <div className="rounded-2xl bg-[#f9e3e6] p-4">
                <p className="font-semibold text-[#b4234f]">{form.nome_loja || "Margo Bolos"}</p>
                <span
                  className={`mt-2 inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-semibold ${
                    form.loja_aberta ? "bg-white text-[#1f6a35]" : "bg-white text-[#9b1c1c]"
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full ${form.loja_aberta ? "bg-[#2f8a45]" : "bg-[#b4234f]"}`} aria-hidden="true" />
                  {form.loja_aberta ? "Aberta para pedidos" : "Fechada esta semana"}
                </span>
                {entrega && form.loja_aberta && (
                  <p className="mt-2 text-sm text-[#6e5146]">
                    Entrega {formatarData(entrega.data)}
                    {form.empresa ? ` na ${form.empresa}` : ""}. Pedidos até {DIAS[regras.dia_limite]}, às {formatarHora(form.hora_limite)}.
                  </p>
                )}
                {form.aviso && <p className="mt-3 rounded-xl bg-white px-3 py-2 text-sm">{form.aviso}</p>}
              </div>
            </Bloco>

            <Bloco titulo="Testar Pix" ajuda="Gera um Pix de R$ 1,00 com os dados digitados. Leia no app do banco, confira o nome do recebedor e cancele sem pagar.">
              <button type="button" className="btn-primary w-full" onClick={testarPix} disabled={teste?.carregando}>
                <QrCode className="h-4 w-4" aria-hidden="true" /> {teste?.carregando ? "Gerando..." : "Gerar Pix de teste"}
              </button>
              {teste?.erro && <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-800">{teste.erro}</p>}
              {teste?.qr && (
                <div className="mt-3 text-center">
                  <img src={teste.qr} alt="QR Code do Pix de teste" className="mx-auto w-48 rounded-xl" />
                  <p className="mt-2 text-sm text-[#85695e]">
                    O banco deve mostrar <strong className="text-[#4a2a1f]">{form.pix_nome}</strong>.
                  </p>
                </div>
              )}
            </Bloco>
          </div>
        </div>

        <div className={`${alterados ? "sticky bottom-24 z-10 md:bottom-4" : ""} mt-6`}>
          <div
            className={`flex items-center justify-between gap-3 rounded-2xl p-3 pl-5 shadow-[0_10px_30px_-10px_rgba(74,42,31,.45)] ${
              alterados ? "bg-[#4a2a1f] text-white" : "bg-[#f6efee] text-[#85695e]"
            }`}
          >
            <p className="text-sm sm:text-base">{alterados ? `${alterados} ${alterados === 1 ? "campo alterado" : "campos alterados"}` : "Tudo salvo"}</p>
            <div className="flex gap-2">
              {alterados > 0 && (
                <button type="button" className="min-h-[2.75rem] rounded-xl px-3 text-sm underline" onClick={() => setForm(salvo)}>
                  Desfazer
                </button>
              )}
              <button type="submit" className="min-h-[2.75rem] rounded-xl bg-white px-5 font-semibold text-[#4a2a1f] disabled:opacity-50" disabled={salvando || !alterados}>
                {salvando ? "Salvando..." : "Salvar"}
              </button>
            </div>
          </div>
        </div>
      </form>
    </Layout>
  );
}
