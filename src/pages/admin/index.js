import Layout from "@/components/Layout";
import Link from "next/link";
import { signOut, useSession } from "next-auth/react";

export default function Home() {
  const { data: session } = useSession();
  return (
    <Layout>
      <div className="text-violet-900 flex flex-wrap items-center justify-between gap-2">
        <h2>
          Olá, <b>{session?.user?.name}</b>
        </h2>
        <div className="flex items-center gap-2">
          <div className="flex bg-gray-300 text-black rounded-lg overflow-hidden">
            {session?.user?.image && <img src={session.user.image} alt="" className="w-6 h-6" />}
            <span className="px-2">{session?.user?.email}</span>
          </div>
          <button className="btn-default" onClick={() => signOut({ callbackUrl: "/admin" })}>
            Sair
          </button>
        </div>
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/admin/orders" className="btn-primary">Ver pedidos da próxima entrega</Link>
        <Link href="/" target="_blank" className="btn-default">Abrir a loja</Link>
      </div>
    </Layout>
  );
}
