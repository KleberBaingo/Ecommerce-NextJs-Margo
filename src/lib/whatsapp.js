// Monta o link do WhatsApp com mensagem pronta
export function linkWhatsapp(numero, mensagem) {
  let digitos = String(numero || "").replace(/\D/g, "");
  if (!digitos) return null;
  if (digitos.length <= 11) digitos = "55" + digitos; // sem código do país: assume Brasil
  return `https://wa.me/${digitos}?text=${encodeURIComponent(mensagem)}`;
}
