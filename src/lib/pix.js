// Gera o "Pix copia e cola" (BR Code estático com valor) do padrão do Banco Central.

function campo(id, valor) {
  const v = String(valor);
  return id + String(v.length).padStart(2, "0") + v;
}

function semAcento(texto, max) {
  return String(texto || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9 ]/g, "")
    .trim()
    .toUpperCase()
    .slice(0, max);
}

function crc16(payload) {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
      crc &= 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/** Normaliza a chave conforme o tipo cadastrado nas configurações. */
export function normalizarChave(chave, tipo) {
  const c = String(chave || "").trim();
  if (!c) return "";
  const digitos = c.replace(/\D/g, "");
  switch (tipo) {
    case "email":
      return c.toLowerCase();
    case "aleatoria":
      return c.toLowerCase();
    case "cpf":
    case "cnpj":
      return digitos;
    case "telefone":
    default:
      // Telefone sempre no formato +55DDDNÚMERO
      return "+" + (digitos.length <= 11 ? "55" + digitos : digitos);
  }
}

export function chaveValida(chave, tipo) {
  const c = normalizarChave(chave, tipo);
  switch (tipo) {
    case "email":
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c);
    case "aleatoria":
      return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(c);
    case "cpf":
      return c.length === 11;
    case "cnpj":
      return c.length === 14;
    default:
      return /^\+55\d{10,11}$/.test(c);
  }
}

export function gerarPix({ chave, tipo, nome, cidade, valor, txid }) {
  const chaveOk = normalizarChave(chave, tipo);
  if (!chaveOk || !nome || !cidade) return null;
  const conta = campo("00", "br.gov.bcb.pix") + campo("01", chaveOk);
  const id = semAcento(txid, 25).replace(/ /g, "") || "***";
  let payload =
    campo("00", "01") +
    campo("26", conta) +
    campo("52", "0000") +
    campo("53", "986") +
    (valor ? campo("54", Number(valor).toFixed(2)) : "") +
    campo("58", "BR") +
    campo("59", semAcento(nome, 25)) +
    campo("60", semAcento(cidade, 15)) +
    campo("62", campo("05", id)) +
    "6304";
  return payload + crc16(payload);
}
