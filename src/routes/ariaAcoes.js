const express = require("express");
const router = express.Router();
const auth = require("../middleware/authMiddleware");
const { confirmarAcao, negarAcao, definirPin } = require("../controllers/ariaAcoesController");
const historico = require("../services/ai/ariaHistorico");

router.post("/acoes/:id/confirmar", auth, confirmarAcao);
router.post("/acoes/:id/negar", auth, negarAcao);
router.put("/pin", auth, definirPin);

// Histórico do chat: salvo no banco; a resposta é gerada em segundo plano.
router.get("/chat", auth, async (req, res) => {
  try { res.json(await historico.listar(req.tenant_id, req.user.id)); }
  catch (err) { console.error("[ARIA HISTORICO]", err.message); res.status(500).json({ error: "Erro ao carregar a conversa" }); }
});
router.post("/chat", auth, async (req, res) => {
  try { await historico.enviar(req.tenant_id, req.user.id, req.body?.texto); res.status(202).json({ ok: true }); }
  catch (err) { res.status(err.status || 500).json({ error: err.status ? err.message : "Erro ao enviar a mensagem" }); }
});
router.post("/chat/lidas", auth, async (req, res) => {
  try { await historico.marcarLidas(req.tenant_id, req.user.id); res.json({ ok: true }); }
  catch (err) { res.status(500).json({ error: "Erro ao marcar como lidas" }); }
});

module.exports = router;