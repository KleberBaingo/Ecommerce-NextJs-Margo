import ProductForm from '@/components/ProductForm'
import Layout from '@/components/Layout'
import { ToastContainer } from 'react-toastify'

export default function NewProduct() {
  return (
    <Layout>
      <ToastContainer />
      <h1>Novo Produto</h1>
      <ProductForm />
    </Layout>
  )
}
