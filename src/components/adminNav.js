import { Boxes, CakeSlice, ChartColumn, ClipboardList, House, PackageCheck, Printer, Settings, Tags } from "lucide-react";

// Itens do menu do painel. "celular: true" aparece também na barra de baixo no celular.
export const ITENS_ADMIN = [
  { href: "/admin", rotulo: "Início", Icone: House, celular: true },
  { href: "/admin/orders", rotulo: "Pedidos", Icone: ClipboardList, celular: true },
  { href: "/admin/entregas", rotulo: "Entregas", Icone: PackageCheck, celular: true },
  { href: "/admin/estoque", rotulo: "Estoque", Icone: Boxes },
  { href: "/admin/etiquetas", rotulo: "Etiquetas", Icone: Printer },
  { href: "/admin/products", rotulo: "Produtos", Icone: CakeSlice, celular: true },
  { href: "/admin/financeiro", rotulo: "Financeiro", Icone: ChartColumn, celular: true },
  { href: "/admin/categories", rotulo: "Categorias", Icone: Tags },
  { href: "/admin/settings", rotulo: "Configurações", Icone: Settings },
];

export function ativo(pathname, href) {
  return href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
}
