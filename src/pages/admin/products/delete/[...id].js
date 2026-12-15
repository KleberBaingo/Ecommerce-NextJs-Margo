import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { ArrowLeft, EyeOff, Trash2 } from 'lucide-react'
import Layout from '@/components/Layout'
import { supabase } from '@/lib/supabase'
import { adminFetch } from '@/lib/adminClient'
import { formatarPreco } from '@/lib/entrega'
import { Aviso } from '@/components/admin/ui'

export default function ExcluirProduto() {
  const router = useRouter()
  const id = Array.isArray(router.query.id) ? router.query.id[0] : router.query.id
  const [produto, setProduto] = useState(null)
  const [msg, setMsg] = useState(null)
  const [ocupado, setOcupado] = useState(false)

  useEffect(() => {
    if (!id) return
    supabase
      .from('produtos')
      .select('*')
      .eq('id', id)
      .then(({ data, error }) => (error || !data?.[0] ? setMsg({ tipo: 'erro', texto: 'Produto não encontrado.' }) : setProduto(data[0])))
  }, [id])

  async function excluir() {
    setOcupado(true)
    try {
      await adminFetch(`/api/admin/products?id=${id}`, { method: 'DELETE' })
      router.push('/admin/products')
    } catch (e) {
      setMsg({ tipo: 'erro', texto: 'Não foi possível excluir: ' + e.message })
      setOcupado(false)
    }
  }

  async function tirarDoCardapio() {
    setOcupado(true)
    try {
      await adminFetch('/api/admin/products', { method: 'PATCH', body: { id, ativo: false } })
      router.push('/admin/products')
    } catch (e) {
      setMsg({ tipo: 'erro', texto: 'Não foi possível tirar do cardápio: ' + e.message })
      setOcupado(false)
    }
  }

  const foto = produto?.product_images?.[0]

  return (
    <Layout>
      <Link href={id ? `/admin/products/edit/${id}` : '/admin/products'} className="mb-3 inline-flex min-h-[2.75rem] items-center gap-2 text-[#85695e]">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Voltar
      </Link>
      <h1>Excluir produto</h1>
      {msg && <Aviso tipo={msg.tipo}>{msg.texto}</Aviso>}
      {!produto && !msg && <p className="text-gray-500">Carregando...</p>}

      {produto && (
        <div className="max-w-xl rounded-3xl border border-[#efe6e6] bg-white p-5">
          <div className="flex items-center gap-4">
            {foto ? (
              <img src={foto} alt="" className="h-20 w-20 shrink-0 rounded-2xl object-cover" />
            ) : (
              <div className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl bg-[#f8d4d9] text-3xl font-bold text-[#b4234f]" aria-hidden="true">
                {produto.name[0]}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-xl font-semibold">{produto.name}</p>
              <p className="text-[#85695e]">{produto.price == null ? 'Sem preço' : formatarPreco(produto.price)}</p>
            </div>
          </div>

          <p className="mt-4">
            Excluir apaga o cadastro e as fotos deste bolo. Isso não tem volta. Os pedidos antigos continuam com o nome e o preço da época.
          </p>
          {produto.ativo !== false && (
            <p className="mt-3 rounded-2xl bg-[#f1f7fd] p-3 text-[#124a78]">
              Se for só por um tempo, prefira tirar do cardápio: o bolo some da loja, mas o cadastro e as fotos continuam.
            </p>
          )}

          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            {produto.ativo !== false && (
              <button type="button" className="btn-primary" disabled={ocupado} onClick={tirarDoCardapio}>
                <EyeOff className="h-4 w-4" aria-hidden="true" /> Tirar do cardápio
              </button>
            )}
            <button
              type="button"
              className="inline-flex min-h-[2.75rem] items-center justify-center gap-2 rounded-xl border border-[#f1cfcf] px-4 font-semibold text-[#9b1c1c] hover:bg-[#fff5f5]"
              disabled={ocupado}
              onClick={excluir}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" /> Excluir de vez
            </button>
          </div>
        </div>
      )}
    </Layout>
  )
}
