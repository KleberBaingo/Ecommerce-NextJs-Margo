import Link from "next/link";
import { useRouter } from "next/router";
import { signOut, useSession } from "next-auth/react";
import { LogOut, Store } from "lucide-react";
import { ITENS_ADMIN, ativo } from "./adminNav";

// Menu lateral do painel (computador)
export default function Nav() {
  const { pathname } = useRouter();
  const { data: session } = useSession();

  return (
    <aside className="sticky top-4 hidden h-[calc(100vh-2rem)] w-64 shrink-0 flex-col rounded-3xl bg-white p-4 shadow-[0_6px_18px_-8px_rgba(74,42,31,.22)] md:flex">
      <Link href="/admin" className="mb-6 px-2 pt-2">
        <span className="loja-marca block text-3xl leading-none text-[#b4234f]">Margo</span>
        <span className="mt-1 block text-sm text-[#85695e]">Painel da loja</span>
      </Link>

      <nav className="flex flex-col gap-1">
        {ITENS_ADMIN.map(({ href, rotulo, Icone }) => {
          const atual = ativo(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[1.02rem] transition ${
                atual ? "bg-[#f9e3e6] font-semibold text-[#4a2a1f]" : "text-[#6e5146] hover:bg-[#faf3f3]"
              }`}
            >
              <Icone className="h-5 w-5" strokeWidth={1.8} />
              {rotulo}
            </Link>
          );
        })}
        <Link href="/" className="mt-2 flex items-center gap-3 rounded-xl px-3 py-2.5 text-[1.02rem] text-[#6e5146] hover:bg-[#faf3f3]">
          <Store className="h-5 w-5" strokeWidth={1.8} />
          Ver a loja
        </Link>
      </nav>

      <div className="mt-auto flex items-center gap-3 border-t border-[#efe6e6] px-2 pt-4">
        {session?.user?.image ? (
          <img src={session.user.image} alt="" className="h-9 w-9 rounded-full" referrerPolicy="no-referrer" />
        ) : null}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-[#4a2a1f]">{session?.user?.name}</span>
          <span className="block truncate text-xs text-[#85695e]">{session?.user?.email}</span>
        </span>
        <button
          type="button"
          onClick={() => signOut({ callbackUrl: "/admin" })}
          className="rounded-lg p-2 text-[#6e5146] hover:bg-[#faf3f3]"
          title="Sair"
          aria-label="Sair"
        >
          <LogOut className="h-5 w-5" />
        </button>
      </div>
    </aside>
  );
}

// Barra de baixo do painel (celular)
export function NavCelular() {
  const { pathname } = useRouter();
  const itens = ITENS_ADMIN.filter((i) => i.celular);
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-20 grid border-t border-[#efe6e6] bg-white/95 backdrop-blur md:hidden"
      style={{ gridTemplateColumns: `repeat(${itens.length}, 1fr)`, paddingBottom: "env(safe-area-inset-bottom)" }}
      aria-label="Menu do painel"
    >
      {itens.map(({ href, rotulo, Icone }) => {
        const atual = ativo(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={atual ? "page" : undefined}
            className={`flex flex-col items-center gap-1 py-2.5 text-[0.72rem] ${atual ? "font-semibold text-[#4a2a1f]" : "text-[#85695e]"}`}
          >
            <Icone className="h-6 w-6" strokeWidth={atual ? 2.2 : 1.7} />
            {rotulo === "Configurações" ? "Ajustes" : rotulo}
          </Link>
        );
      })}
    </nav>
  );
}
