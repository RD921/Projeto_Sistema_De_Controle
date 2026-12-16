const express = require("express");
const router = express.Router();
const auth = require("../middleware/authMiddleware");
const { confirmarAcao, negarAcao, definirPin } = require("../controllers/ariaAcoesController");
const historico = require("../services/ai/ariaHistorico");
const multer = require("multer");
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024, files: 1 } });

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
router.post("/chat/anexo", auth, (req, res) => {
  upload.single("arquivo")(req, res, async (e) => {
    if (e) return res.status(400).json({ error: e.code === "LIMIT_FILE_SIZE" ? "O arquivo pode ter no máximo 15 MB." : "Não consegui receber o arquivo." });
    try {
      if (!req.file) return res.status(400).json({ error: "Envie o arquivo no campo 'arquivo'." });
      await historico.enviarAnexo(req.tenant_id, req.user.id, { nome: req.file.originalname, mime: req.file.mimetype, buffer: req.file.buffer });
      res.status(202).json({ ok: true });
    } catch (err) { res.status(err.status || 500).json({ error: err.status ? err.message : "Erro ao enviar o arquivo" }); }
  });
});
router.post("/chat/lidas", auth, async (req, res) => {
  try { await historico.marcarLidas(req.tenant_id, req.user.id); res.json({ ok: true }); }
  catch (err) { res.status(500).json({ error: "Erro ao marcar como lidas" }); }
});

module.exports = router;