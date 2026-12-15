import { useEffect, useState } from 'react'
import Swal from 'sweetalert2'
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react'
import Layout from '@/components/Layout'
import { supabase } from '@/lib/supabase'
import { adminFetch } from '@/lib/adminClient'

export default function Categorias() {
  const [categorias, setCategorias] = useState(null)
  const [produtos, setProdutos] = useState([])
  const [nova, setNova] = useState('')
  const [editando, setEditando] = useState(null) // { id, nome }
  const [msg, setMsg] = useState(null)
  const [ocupado, setOcupado] = useState(false)

  async function carregar() {
    const [{ data: cats, error }, { data: prods }] = await Promise.all([
      supabase.from('categorias').select('id, name').order('name'),
      supabase.from('produtos').select('id, name, category, product_images'),
    ])
    if (error) return setMsg({ erro: true, texto: 'Não foi possível carregar as categorias: ' + error.message })
    setCategorias(cats)
    setProdutos(prods || [])
  }
  useEffect(() => {
    carregar()
  }, [])

  async function enviar(acao, corpo, sucesso) {
    setOcupado(true)
    setMsg(null)
    try {
      await adminFetch('/api/admin/categories' + (acao === 'DELETE' ? `?id=${corpo.id}` : ''), {
        method: acao,
        body: acao === 'DELETE' ? undefined : corpo,
      })
      await carregar()
      setMsg({ texto: sucesso })
      return true
    } catch (e) {
      setMsg({ erro: true, texto: e.message })
      return false
    } finally {
      setOcupado(false)
    }
  }

  async function criar(ev) {
    ev.preventDefault()
    if (await enviar('POST', { name: nova }, `Categoria "${nova.trim()}" criada.`)) setNova('')
  }

  async function renomear(ev) {
    ev.preventDefault()
    if (await enviar('PUT', { id: editando.id, name: editando.nome }, 'Nome salvo.')) setEditando(null)
  }

  async function excluir(c) {
    const r = await Swal.fire({
      title: `Excluir a categoria "${c.name}"?`,
      showCancelButton: true,
      cancelButtonText: 'Cancelar',
      confirmButtonText: 'Excluir',
      confirmButtonColor: '#9b1c1c',
      reverseButtons: true,
    })
    if (r.isConfirmed) enviar('DELETE', { id: c.id }, `Categoria "${c.name}" excluída.`)
  }

  const bolosDe = (id) => produtos.filter((p) => p.category === id)

  return (
    <Layout>
      <h1>Categorias</h1>
      <p className="-mt-2 mb-5 max-w-2xl text-[#85695e]">
        Cada categoria vira uma seção do cardápio, em ordem alfabética. Para mudar um bolo de categoria, abra o bolo em Produtos.
      </p>

      <form onSubmit={criar} className="flex max-w-2xl flex-col gap-2 rounded-3xl bg-[#f9e3e6] p-4 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label htmlFor="nova">Nova categoria</label>
          <input id="nova" className="!mb-0" placeholder="Ex.: Tortas" value={nova} onChange={(e) => setNova(e.target.value)} maxLength={60} required />
        </div>
        <button type="submit" className="btn-primary" disabled={ocupado || !nova.trim()}>
          <Plus className="h-4 w-4" aria-hidden="true" /> Criar
        </button>
      </form>

      {msg && (
        <p role="status" className={`mt-4 max-w-2xl rounded-2xl p-3 ${msg.erro ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-900'}`}>
          {msg.texto}
        </p>
      )}

      {!categorias && !msg && <p className="mt-6 text-gray-500">Carregando...</p>}

      <ul className="mt-6 grid max-w-2xl gap-3">
        {categorias?.map((c) => {
          const bolos = bolosDe(c.id)
          const foto = bolos.find((b) => b.product_images?.length)?.product_images[0]
          const emEdicao = editando?.id === c.id
          return (
            <li key={c.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#efe6e6] bg-white p-3">
              {foto ? (
                <img src={foto} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
              ) : (
                <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-[#f8d4d9] text-xl font-bold text-[#b4234f]" aria-hidden="true">
                  {c.name[0]}
                </div>
              )}

              {emEdicao ? (
                <form onSubmit={renomear} className="flex min-w-0 flex-1 items-center gap-2">
                  <label htmlFor={`nome-${c.id}`} className="sr-only">Nome da categoria</label>
                  <input
                    id={`nome-${c.id}`}
                    className="!mb-0 min-w-0 flex-1"
                    value={editando.nome}
                    onChange={(e) => setEditando({ ...editando, nome: e.target.value })}
                    maxLength={60}
                    autoFocus
                    required
                  />
                  <button type="submit" className="btn-primary !px-3" disabled={ocupado} aria-label="Salvar nome">
                    <Check className="h-5 w-5" />
                  </button>
                  <button type="button" className="grid h-11 w-11 place-items-center rounded-xl bg-[#f6efee]" onClick={() => setEditando(null)} aria-label="Cancelar">
                    <X className="h-5 w-5" />
                  </button>
                </form>
              ) : (
                <>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{c.name}</p>
                    <p className="text-sm text-[#85695e]">
                      {bolos.length === 0 ? 'Nenhum bolo' : `${bolos.length} ${bolos.length === 1 ? 'bolo' : 'bolos'}`}
                    </p>
                  </div>
                  <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
                    <button
                      type="button"
                      className="inline-flex min-h-[2.75rem] items-center justify-center gap-1.5 rounded-xl bg-[#f6efee] px-3 text-sm font-semibold"
                      onClick={() => setEditando({ id: c.id, nome: c.name })}
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" /> Renomear
                    </button>
                    <button
                      type="button"
                      className="inline-flex min-h-[2.75rem] items-center justify-center gap-1.5 rounded-xl border border-[#f1cfcf] px-3 text-sm font-semibold text-[#9b1c1c] disabled:cursor-not-allowed disabled:opacity-40"
                      onClick={() => excluir(c)}
                      disabled={bolos.length > 0}
                      title={bolos.length > 0 ? 'Mude os bolos de categoria antes de excluir' : undefined}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" /> Excluir
                    </button>
                  </div>
                </>
              )}
            </li>
          )
        })}
      </ul>
      {categorias?.some((c) => bolosDe(c.id).length) && (
        <p className="mt-3 max-w-2xl text-sm text-[#85695e]">Só dá para excluir uma categoria sem bolos.</p>
      )}
    </Layout>
  )
}
