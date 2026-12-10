import { useEffect, useState } from 'react'
import { supabase, supabaseUrl } from '@/lib/supabase'
import { useRouter } from 'next/router'
import Spinner from '@/components/Spinner'
import { ReactSortable } from 'react-sortablejs'
import { toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import { adminFetch } from '@/lib/adminClient'
import { calcularMargem, formatarPercentual } from '@/lib/margem'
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
  const [price, setPrice] = useState(existingPrice || '')
  const [custo, setCusto] = useState(existingCusto ?? '')
  const [images, setImages] = useState([])
  const [isUploading, setIsUploading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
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
    setIsSaving(true)

    // A ordem das fotos é a ordem em que estão na tela (arrastáveis).
    const product_images = images.map(imageUrl)
    const fields = { name, description, price, custo, product_images, category, productProperties }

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

    toast.success(isNewProduct ? 'Produto criado com sucesso!' : 'Produto atualizado com sucesso!', {
      autoClose: 1500,
      hideProgressBar: true,
    })
    setTimeout(() => push('/admin/products'), 1500)
  }

  async function uploadImages(ev) {
    const files = Array.from(ev.target?.files || [])
    ev.target.value = ''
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

  async function removeImage(image) {
    if (!confirm('Remover esta foto?')) return
    try {
      await adminFetch(
        `/api/admin/images?productId=${id}&name=${encodeURIComponent(image.name)}`,
        { method: 'DELETE' }
      )
      setImages((current) => current.filter((i) => i.name !== image.name))
    } catch (error) {
      toast.error('Erro ao remover a foto: ' + error.message)
    }
  }

  async function getCategories() {
    const { data, error } = await supabase.from('categorias').select('*')

    if (data != null) {
      setCategories(data.sort((a, b) => a.id.localeCompare(b.id)))
    } else {
      toast.error('Erro ao carregar categorias: ' + error.message)
    }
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
    setProductProperties((prev) => {
      const newProductProps = { ...prev }
      newProductProps[propName] = value
      return newProductProps
    })
  }

  const propertiesToFill = []

  // Junta as propriedades da categoria escolhida e das categorias-pai
  let catInfo = category ? categories.find(({ id }) => id === category) : null
  while (catInfo) {
    propertiesToFill.push(...(catInfo.properties || []))
    catInfo = catInfo.parentCategory
      ? categories.find(({ id }) => id === catInfo.parentCategory)
      : null
  }

  return (
    <form onSubmit={saveProduct}>
      <label>Nome do Produto</label>
      <input
        type="text"
        placeholder="nome do produto"
        value={name}
        onChange={(ev) => setName(ev.target.value)}
      />
      <label>Categoria</label>
      <select value={category} onChange={(ev) => setCategory(ev.target.value)}>
        <option value="">Sem categoria</option>
        {categories.length > 0 &&
          categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
      </select>
      {propertiesToFill.length > 0 &&
        propertiesToFill.map((p) => (
          <div key={p.name} className="flex gap-1">
            <label>{p.name[0].toUpperCase() + p.name.substring(1)}</label>
            <div>
              <select
                value={productProperties[p.name]}
                onChange={(ev) => setProductProp(p.name, ev.target.value)}
              >
                {p.values.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          </div>
        ))}

      <div>
          <label>Fotos</label>
          <div className="mb-2 flex flex-wrap gap-2">
            <ReactSortable
              list={images}
              className="flex flex-wrap gap-1"
              setList={setImages}
            >
              {images.map((image) => (
                <div key={image.name} className="relative inline-block h-24 pr-2">
                  <img src={imageUrl(image)} alt="" className="h-24 rounded-lg" />
                  <button
                    type="button"
                    onClick={() => removeImage(image)}
                    title="Remover foto"
                    className="absolute top-1 right-3 bg-white/90 text-red-600 rounded-full w-6 h-6 text-sm leading-6"
                  >
                    ×
                  </button>
                </div>
              ))}
            </ReactSortable>
            {isUploading && (
              <div className="h-24 p-1 bg-gray-200 flex items-center">
                <Spinner />
              </div>
            )}

            <label className="w-24 h-24 cursor-pointer text-center flex flex-col items-center justify-center text-sm gap-1 text-gray-500 rounded-md bg-gray-300">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="w-6 h-6"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"
                />
              </svg>
              <div>Upload</div>
              <input type="file" accept="image/*" multiple onChange={uploadImages} className="hidden" />
            </label>
            {!images?.length && !isUploading && <div>Sem fotos nesse produto</div>}
          </div>
        </div>

      <label>Descrição</label>
      <textarea
        placeholder="descrição"
        value={description}
        onChange={(ev) => setDescription(ev.target.value)}
      />
      <div className="grid gap-x-3 sm:grid-cols-2">
        <div>
          <label>Preço de venda (R$)</label>
          <input type="number" step="0.01" min="0" placeholder="0,00" value={price} onChange={(ev) => setPrice(ev.target.value)} />
        </div>
        <div>
          <label>Custo por unidade (R$)</label>
          <input type="number" step="0.01" min="0" placeholder="0,00" value={custo} onChange={(ev) => setCusto(ev.target.value)} />
        </div>
      </div>
      <ResumoMargem preco={price} custo={custo} />
      <button type="submit" className="btn-primary" disabled={isSaving || isUploading}>
        {isSaving ? 'Salvando...' : 'Salvar'}
      </button>
    </form>
  )
}

function ResumoMargem({ preco, custo }) {
  const r = calcularMargem(preco, custo)
  if (!r) {
    return (
      <p className="mb-3 rounded-lg bg-[#fbf5f4] px-3 py-2 text-sm text-[#6e5146]">
        Preencha o custo (ingredientes, embalagem e o que mais entrar em cada unidade) para ver o lucro.
      </p>
    )
  }
  return (
    <p className={`mb-3 rounded-lg px-3 py-2 ${r.lucro < 0 ? 'bg-red-50 text-red-800' : 'bg-green-50 text-green-900'}`}>
      Lucro de <strong>{formatarPreco(r.lucro)}</strong> por unidade, margem de <strong>{formatarPercentual(r.margem)}</strong>.
    </p>
  )
}
