import Layout from '@/components/Layout'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter, useParams } from 'next/router'

import { ToastContainer, toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import { adminFetch } from '@/lib/adminClient'

export default function deleteProduct() {
  const { push } = useRouter()
  const [product, setProduct] = useState([])
  const router = useRouter()
  const { id } = router.query
  const [name, setname] = useState('')
  const [description, setDescription] = useState('')
  const [price, setPrice] = useState('')

  function goBack() {
    router.push('/admin/products')
  }

  useEffect(() => {
    getProduct()
  }, [])

  async function getProduct() {
    try {
      const { data, error } = await supabase.from('produtos').select('*').eq('id', id)

      if (error) throw error
      if (data != null) {
        setProduct(data[0])
        setname(data[0].name)
        setPrice(data[0].price)
        setDescription(data[0].description)
      }
    } catch (error) {
      console.log('o erro é ', { error })
    }
  }
  async function deleteProduct(ev) {
    try {
      await adminFetch(`/api/admin/products?id=${id}`, { method: 'DELETE' })
      toast.success('Produto deletado com sucesso!', { autoClose: 1500, hideProgressBar: true })
      setTimeout(() => push('/admin/products'), 1500)
    } catch (error) {
      console.error('Erro ao deletar produto:', error)
      toast.error('Não foi possível deletar: ' + error.message)
    }
  }

  return (
    <Layout>
      <h1>Tem certeza que quer deletar : {product.name} ?</h1>
      <table className="mt-3 basic">
        <thead>
          <tr className="text-center">
            <td className="w-1/4">Produto</td>
            <td>{product.name}</td>
          </tr>
        </thead>
        <tbody>
        <tr className="text-center">
          <td>Descrição</td>
          <td> {product.description}</td>
        </tr>
        <tr className="text-center">
          <td>Preço</td>
          <td>{product.price}</td>
        </tr>
        </tbody>
      </table>

      <div className="p-2 flex justify-center gap-5">
        <button
          onClick={deleteProduct}
          type="button"
          className="btn-red"
        >
          Confirmar e deletar
        </button>
        <button onClick={goBack} type="button" className="btn-default">
          Recusar e voltar
        </button>
        <ToastContainer />
      </div>
    </Layout>
  )
}
