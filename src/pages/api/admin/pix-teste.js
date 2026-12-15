import QRCode from "qrcode";
import { adminRoute } from "@/lib/adminApi";
import { chaveValida, gerarPix } from "@/lib/pix";

// Gera um Pix de R$ 1,00 com os dados digitados (ainda não salvos),
// para conferir no app do banco se o nome do recebedor aparece certo.
export default adminRoute({
  async POST(req, res) {
    const { pix_tipo, pix_chave, pix_nome, pix_cidade } = req.body || {};
    if (!pix_chave || !pix_nome || !pix_cidade) {
      return res.status(400).json({ error: "Preencha a chave, o nome e a cidade do recebedor." });
    }
    if (!chaveValida(pix_chave, pix_tipo)) {
      return res.status(400).json({ error: "A chave Pix não confere com o tipo escolhido." });
    }
    const codigo = gerarPix({ chave: pix_chave, tipo: pix_tipo, nome: pix_nome, cidade: pix_cidade, valor: 1, txid: "TESTE" });
    if (!codigo) return res.status(400).json({ error: "Não foi possível montar o Pix com esses dados." });
    const qr = await QRCode.toDataURL(codigo, { margin: 1, width: 400, color: { dark: "#4a2a1f", light: "#ffffff" } });
    return res.status(200).json({ codigo, qr });
  },
});
