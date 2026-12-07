import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";

// Lista de e-mails que podem entrar no painel (variável ADMIN_EMAILS, separada por vírgula)
const adminEmails = (process.env.ADMIN_EMAILS || "")
  .split(",")
  .map((email) => email.trim().toLowerCase())
  .filter(Boolean);

export function isAdminEmail(email) {
  return !!email && adminEmails.includes(email.toLowerCase());
}

export const authOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_ID,
      clientSecret: process.env.GOOGLE_SECRET,
    }),
  ],
  pages: {
    // Quem não é admin volta para a tela de login com uma mensagem
    error: "/admin",
  },
  callbacks: {
    // Só deixa entrar quem está na lista de administradores
    async signIn({ user }) {
      return isAdminEmail(user?.email);
    },
    // Se a lista mudar, sessões antigas de quem saiu da lista deixam de valer
    async session({ session }) {
      return isAdminEmail(session?.user?.email) ? session : {};
    },
  },
};

export default NextAuth(authOptions);
