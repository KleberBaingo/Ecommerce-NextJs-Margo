import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { ReactSortable } from 'react-sortablejs'
import { toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import { ArrowLeft, ImagePlus, Trash2, X } from 'lucide-react'
import { supabase, supabaseUrl } from '@/lib/supabase'
import Spinner from '@/components/Spinner'
import { adminFetch } from '@/lib/adminClient'
import { calcularMargem, faixaMargem, formatarPercentual } from '@/lib/margem'
import { formatarPreco } from '@/lib/entrega'

const CDNURL = `${supabaseUrl}/storage/v1/object/public/imagens/`

export default function ProductForm({
  id: existingId,
  name: existingName,
  description: existingDescription,
  price: existingPrice,
  custo: existingCusto,
  product_images: existingProductImages,
  category: assignedCategory,
  productProperties: assignedProperties,
}) {
  // Produto novo ganha o id já na abertura do formulário, assim as fotos
  // podem ser enviadas para a pasta certa antes de o produto ser salvo.
  const [id] = useState(() => existingId || crypto.randomUUID())
  const isNewProduct = !existingId

  const [name, setName] = useState(existingName || '')
  const [description, setDescription] = useState(existingDescription || '')
  const [category, setCategory] = useState(assignedCategory || '')
  const [productProperties, setProductProperties] = useState(assignedProperties || {})
  const [price, setPrice] = useState(existingPrice ?? '')
  const [custo, setCusto] = useState(existingCusto ?? '')
  const [images, setImages] = useState([])
  const [isUploading, setIsUploading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [arrastando, setArrastando] = useState(false)
  const [categories, setCategories] = useState([])
  const { push } = useRouter()

  useEffect(() => {
    getCategories()
    if (!isNewProduct) getImages()
  }, [])

  function imageUrl(image) {
    return CDNURL + id + '/' + image.name
  }

  async function saveProduct(ev) {
    ev.preventDefault()
    if (!name.trim()) {
      toast.error('Dê um nome ao produto.')
      return
    }
    setIsSaving(true)

    // A ordem das fotos é a ordem em que estão na tela (arrastáveis).
    const product_images = images.map(imageUrl)
    const fields = { name: name.trim(), description, price, custo, product_images, category, productProperties }

    try {
      await adminFetch('/api/admin/products', {
        method: isNewProduct ? 'POST' : 'PUT',
        body: { id, ...fields },
      })
    } catch (error) {
      console.error('Erro ao salvar produto:', error)
      toast.error('Não foi possível salvar o produto: ' + error.message)
      setIsSaving(false)
      return
    }

    toast.success(isNewProduct ? 'Produto criado.' : 'Produto salvo.', { autoClose: 1500, hideProgressBar: true })
    setTimeout(() => push('/admin/products'), 1500)
  }

  async function enviarArquivos(lista) {
    const files = Array.from(lista || []).filter((f) => f.type.startsWith('image/'))
    if (!files.length) return

    setIsUploading(true)
    for (const file of files) {
      try {
        // O servidor gera um link de envio de uso único para esta foto
        const { path, token } = await adminFetch('/api/admin/images', {
          method: 'POST',
          body: { productId: id, fileName: file.name },
        })
        const { error } = await supabase.storage
          .from('imagens')
          .uploadToSignedUrl(path, token, file, { contentType: file.type })
        if (error) throw error
      } catch (error) {
        console.error(error)
        toast.error(`Erro ao enviar ${file.name}: ${error.message}`)
      }
    }
    await getImages()
    setIsUploading(false)
  }

  function uploadImages(ev) {
    const files = ev.target?.files
    enviarArquivos(files)
    ev.target.value = ''
  }

  async function removeImage(image) {
    if (!confirm('Remover esta foto?')) return
    try {
      await adminFetch(`/api/admin/images?productId=${id}&name=${encodeURIComponent(image.name)}`, { method: 'DELETE' })
      setImages((current) => current.filter((i) => i.name !== image.name))
    } catch (error) {
      toast.error('Erro ao remover a foto: ' + error.message)
    }
  }

  async function getCategories() {
    const { data, error } = await supabase.from('categorias').select('*')
    if (data != null) setCategories(data.sort((a, b) => a.name.localeCompare(b.name)))
    else toast.error('Erro ao carregar categorias: ' + error.message)
  }

  async function getImages() {
    let files
    try {
      files = await adminFetch(`/api/admin/images?productId=${id}`)
    } catch (error) {
      console.error(error)
      toast.error('Erro ao carregar as fotos: ' + error.message)
      return
    }

    // Mantém a ordem salva no produto; fotos novas vão para o final.
    setImages((current) => {
      const order = current.length ? current.map(imageUrl) : existingProductImages || []
      const position = (f) => {
        const i = order.indexOf(imageUrl(f))
        return i === -1 ? Infinity : i
      }
      return [...files].sort((a, b) => position(a) - position(b))
    })
  }

  function setProductProp(propName, value) {
    setProductProperties((prev) => ({ ...prev, [propName]: value }))
  }

  // Junta as propriedades da categoria escolhida e das categorias-pai
  const propertiesToFill = useMemo(() => {
    const lista = []
    let catInfo = category ? categories.find((c) => c.id === category) : null
    while (catInfo) {
      lista.push(...(catInfo.properties || []))
      catInfo = catInfo.parentCategory ? categories.find((c) => c.id === catInfo.parentCategory) : null
    }
    return lista
  }, [category, categories])

  const nomeCategoria = categories.find((c) => c.id === category)?.name
  const fotoPrincipal = images[0] ? imageUrl(images[0]) : null

  return (
    <form onSubmit={saveProduct} className="pb-4">
      <Link href="/admin/products" className="mb-3 inline-flex min-h-[2.75rem] items-center gap-2 text-[#85695e]">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Produtos
      </Link>
      <h1 className="!mb-6">{isNewProduct ? 'Novo produto' : name || 'Editar produto'}</h1>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <div className="space-y-5">
          {/* Fotos */}
          <Bloco titulo="Fotos" ajuda="A primeira foto é a que aparece no cardápio. Arraste para mudar a ordem.">
            <div
              onDragOver={(e) => {
                if (e.dataTransfer?.types?.includes('Files')) {
                  e.preventDefault()
                  setArrastando(true)
                }
              }}
              onDragLeave={() => setArrastando(false)}
              onDrop={(e) => {
                if (!e.dataTransfer?.files?.length) return
                e.preventDefault()
                setArrastando(false)
                enviarArquivos(e.dataTransfer.files)
              }}
              className={`rounded-2xl transition-colors ${arrastando ? 'bg-[#f9e3e6] ring-2 ring-[#b4234f]' : ''}`}
            >
              <ReactSortable list={images} setList={setImages} className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {images.map((image, i) => (
                  <div
                    key={image.name}
                    className={`group relative cursor-grab overflow-hidden rounded-2xl bg-[#f6efee] ${i === 0 ? 'col-span-2 row-span-2' : ''}`}
                  >
                    <img src={imageUrl(image)} alt="" className="aspect-square h-full w-full object-cover" />
                    {i === 0 && (
                      <span className="absolute bottom-2 left-2 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-[#4a2a1f] shadow">
                        Foto principal
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => removeImage(image)}
                      aria-label="Remover foto"
                      className="absolute right-1.5 top-1.5 grid h-9 w-9 place-items-center rounded-full bg-white/95 text-[#9b1c1c] shadow"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </ReactSortable>

              <label
                className={`mt-2 flex min-h-[7rem] cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-[#e2cfcc] p-4 text-center text-[#85695e] hover:border-[#b4234f] hover:text-[#b4234f] ${
                  images.length ? '' : 'min-h-[12rem]'
                }`}
              >
                {isUploading ? (
                  <>
                    <Spinner />
                    <span>Enviando...</span>
                  </>
                ) : (
                  <>
                    <ImagePlus className="h-7 w-7" aria-hidden="true" />
                    <span className="font-semibold">{images.length ? 'Adicionar mais fotos' : 'Adicionar fotos'}</span>
                    <span className="text-sm">Toque para escolher ou arraste aqui. JPG, PNG ou WebP, até 5 MB.</span>
                  </>
                )}
                <input type="file" accept="image/*" multiple onChange={uploadImages} className="sr-only" disabled={isUploading} />
              </label>
            </div>
          </Bloco>

          {/* Nome e descrição */}
          <Bloco titulo="Informações">
            <label htmlFor="nome">Nome</label>
            <input id="nome" type="text" placeholder="Ex.: Bolo de pote de Ninho" value={name} onChange={(ev) => setName(ev.target.value)} required />
            <label htmlFor="descricao">Descrição</label>
            <textarea
              id="descricao"
              rows={3}
              placeholder="O que vai no bolo: massa, recheio, cobertura..."
              value={description || ''}
              onChange={(ev) => setDescription(ev.target.value)}
              className="!mb-1"
            />
            <p className="text-sm text-[#85695e]">Aparece quando o cliente abre o bolo no cardápio.</p>
          </Bloco>

          {/* Preço e custo */}
          <Bloco titulo="Preço e custo">
            <div className="grid gap-x-3 sm:grid-cols-2">
              <CampoDinheiro id="preco" rotulo="Preço de venda" valor={price} onChange={setPrice} />
              <CampoDinheiro
                id="custo"
                rotulo="Custo por unidade"
                ajuda="Ingredientes, embalagem e o que mais entrar em cada unidade."
                valor={custo}
                onChange={setCusto}
              />
            </div>
            <ResumoMargem preco={price} custo={custo} />
          </Bloco>
        </div>

        <div className="space-y-5 lg:sticky lg:top-4">
          {/* Categoria */}
          <Bloco titulo="Categoria">
            <label htmlFor="categoria" className="sr-only">Categoria</label>
            <select id="categoria" value={category} onChange={(ev) => setCategory(ev.target.value)} className="!mb-1">
              <option value="">Sem categoria</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <p className="text-sm text-[#85695e]">Define em que seção do cardápio o bolo aparece.</p>
            {propertiesToFill.map((p) => (
              <div key={p.name} className="mt-3">
                <label htmlFor={`prop-${p.name}`}>{p.name[0].toUpperCase() + p.name.substring(1)}</label>
                <select id={`prop-${p.name}`} value={productProperties[p.name] || ''} onChange={(ev) => setProductProp(p.name, ev.target.value)}>
                  <option value="">Não informar</option>
                  {p.values.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </Bloco>

          {/* Como fica na loja */}
          <Bloco titulo="Como aparece na loja">
            <div className="loja mx-auto max-w-[15rem]">
              <article className="cartao overflow-hidden">
                {fotoPrincipal ? (
                  <img src={fotoPrincipal} alt="" className="aspect-square w-full object-cover" />
                ) : (
                  <div className="fonte-marca grid aspect-square w-full place-items-center text-6xl" style={{ background: 'var(--rosa)', color: 'var(--morango)' }}>
                    {(name.trim()[0] || 'M').toUpperCase()}
                  </div>
                )}
                <div className="p-4">
                  {nomeCategoria && <p className="text-xs text-[#85695e]">{nomeCategoria}</p>}
                  <p className="line-clamp-2 text-[1.1rem] leading-snug">{name || 'Nome do bolo'}</p>
                  <p className="mt-1" style={{ color: 'var(--morango)' }}>
                    {price !== '' && price != null ? formatarPreco(price) : 'Sem preço'}
                  </p>
                  <div className="botao-rosa mt-3 w-full !py-2 !text-base">Adicionar</div>
                </div>
              </article>
            </div>
            {(price === '' || price == null) && (
              <p className="mt-3 rounded-xl bg-[#fff8ea] p-2 text-sm text-[#7a4b00]">Sem preço, o bolo não aparece na loja.</p>
            )}
          </Bloco>

          {!isNewProduct && (
            <Link
              href={'/admin/products/delete/' + id}
              className="flex min-h-[2.75rem] items-center justify-center gap-2 rounded-2xl border border-[#f1cfcf] text-[#9b1c1c] hover:bg-[#fff5f5]"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" /> Excluir produto
            </Link>
          )}
        </div>
      </div>

      {/* Barra de salvar, sempre à mão */}
      <div className="sticky bottom-24 z-10 mt-6 md:bottom-4">
        <div className="flex items-center justify-end gap-2 rounded-2xl bg-[#4a2a1f] p-3 shadow-[0_10px_30px_-10px_rgba(74,42,31,.45)]">
          <Link href="/admin/products" className="mr-auto min-h-[2.75rem] px-3 py-3 text-sm text-[#f1d5d4] underline">
            Cancelar
          </Link>
          <button
            type="submit"
            className="min-h-[2.75rem] rounded-xl bg-white px-6 font-semibold text-[#4a2a1f] disabled:opacity-50"
            disabled={isSaving || isUploading}
          >
            {isSaving ? 'Salvando...' : isNewProduct ? 'Criar produto' : 'Salvar produto'}
          </button>
        </div>
      </div>
    </form>
  )
}

function Bloco({ titulo, ajuda, children }) {
  return (
    <section className="rounded-3xl border border-[#efe6e6] bg-white p-4 md:p-5">
      <h2 className="text-lg font-semibold text-[#4a2a1f]">{titulo}</h2>
      {ajuda && <p className="mb-3 text-sm text-[#85695e]">{ajuda}</p>}
      <div className={ajuda ? '' : 'mt-3'}>{children}</div>
    </section>
  )
}

function CampoDinheiro({ id, rotulo, ajuda, valor, onChange }) {
  return (
    <div>
      <label htmlFor={id}>{rotulo}</label>
      <div className="relative">
        <span className="pointer-events-none absolute left-3 top-[1.4rem] -translate-y-1/2 text-[#85695e]">R$</span>
        <input
          id={id}
          type="number"
          step="0.01"
          min="0"
          inputMode="decimal"
          placeholder="0,00"
          value={valor ?? ''}
          onChange={(ev) => onChange(ev.target.value)}
          className="!pl-10 tabular-nums"
        />
      </div>
      {ajuda && <p className="-mt-2 mb-3 text-sm text-[#85695e]">{ajuda}</p>}
    </div>
  )
}

function ResumoMargem({ preco, custo }) {
  const r = calcularMargem(preco, custo)
  if (!r) {
    return (
      <p className="rounded-2xl bg-[#f6efee] px-4 py-3 text-sm text-[#6e5146]">
        Preencha o preço e o custo para ver o lucro de cada unidade.
      </p>
    )
  }
  const faixa = faixaMargem(r.margem)
  const largura = Math.max(0, Math.min(100, r.margem * 100))
  return (
    <div className={`rounded-2xl px-4 py-3 ${r.lucro < 0 ? 'bg-red-50 text-red-900' : 'bg-[#eef7f0] text-[#1f4d2c]'}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p>
          Lucro de <strong className="text-lg">{formatarPreco(r.lucro)}</strong> por unidade
        </p>
        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${faixa.cor}`}>
          Margem {formatarPercentual(r.margem)}, {faixa.rotulo.toLowerCase()}
        </span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-white" aria-hidden="true">
        <div className={`h-full rounded-full ${r.lucro < 0 ? 'bg-red-400' : r.margem < 0.3 ? 'bg-amber-400' : 'bg-[#2f8a4a]'}`} style={{ width: `${largura}%` }} />
      </div>
    </div>
  )
}
