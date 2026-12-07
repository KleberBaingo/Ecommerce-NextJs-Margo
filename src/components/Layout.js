import { useSession, signIn } from "next-auth/react";
import { useRouter } from "next/router";
import Nav from "./Nav";

export default function Layout({ children }) {
  const { data: session, status } = useSession();
  const { query } = useRouter();

  if (status === "loading") {
    return <div className="admin bg-blue-900 w-screen h-screen" />;
  }

  if (!session) {
    return (
      <div className="admin bg-blue-900 w-screen h-screen flex items-center">
        <div className="text-center w-full">
          {query.error === "AccessDenied" && (
            <p className="text-white mb-4">
              Essa conta não tem acesso ao painel. Entre com um e-mail de administrador.
            </p>
          )}
          <button onClick={() => signIn("google")} className="bg-white p-2 rounded-lg">
            Entrar com Google
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="admin bg-violet-800 min-h-screen flex">
      <Nav />
      <div className="bg-white flex-grow mt-2 mr-2 mb-2 rounded-lg p-4">{children}</div>
    </div>
  );
}
