# Margo Bolos

Site de encomenda de bolos da Margo para os funcionários de uma empresa: cardápio no celular, pagamento com Pix e entrega semanal. Tem um painel para a Margo cuidar de pedidos, estoque, entregas, cardápio e financeiro.

- Loja: https://margo-bolos.vercel.app
- Painel: https://margo-bolos.vercel.app/admin

## Documentação

Tudo sobre o site está em [`docs/`](docs/README.md):

- [Loja (cliente)](docs/loja.md)
- [Painel (administração)](docs/painel.md)
- [Regras de funcionamento](docs/regras.md)
- [Parte técnica](docs/tecnico.md)
- [Registro de mudanças](docs/mudancas.md)

## Tecnologias

Next.js 15, React 18, Tailwind CSS, Supabase (banco e fotos), NextAuth com login Google e Vercel.

## Rodar localmente

1. `npm install`
2. Copie `.env.example` para `.env.local` e preencha (veja [variáveis de ambiente](docs/tecnico.md#variáveis-de-ambiente)). Nunca envie o `.env.local` para o GitHub.
3. `npm run dev` e abra http://localhost:3000.

## Contribuir

Cada PR que mexe numa funcionalidade atualiza a documentação em `docs/` no mesmo PR e ganha uma linha em [docs/mudancas.md](docs/mudancas.md). Veja [`CLAUDE.md`](CLAUDE.md).
