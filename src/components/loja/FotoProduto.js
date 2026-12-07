// Foto do produto, ou um bloco com a inicial quando ainda não tem foto
export default function FotoProduto({ produto, className = "", tamanho = "text-3xl" }) {
  const url = produto.product_images?.[0] || produto.imagem;
  const nome = produto.name || produto.nome || "";
  if (url) {
    return <img src={url} alt="" className={`object-cover ${className}`} loading="lazy" />;
  }
  return (
    <div
      className={`fonte-marca grid place-items-center ${tamanho} ${className}`}
      style={{ background: "var(--glace)", color: "var(--morango)" }}
      aria-hidden="true"
    >
      {nome.trim()[0] || "M"}
    </div>
  );
}
