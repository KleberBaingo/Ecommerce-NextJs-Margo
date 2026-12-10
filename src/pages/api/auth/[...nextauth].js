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
    error: "/admin",
  },
  callbacks: {
    // Qualquer conta Google pode entrar (clientes). O painel continua liberado
    // só para os e-mails de ADMIN_EMAILS: isso é checado em cada página e rota do painel.
    async signIn({ user }) {
      return !!user?.email;
    },
    async session({ session }) {
      if (session?.user) session.user.isAdmin = isAdminEmail(session.user.email);
      return session;
    },
  },
};

export default NextAuth(authOptions);
