const express = require("express");
const router = express.Router();
const auth = require("../middleware/authMiddleware");
const permission = require("../middleware/permissionMiddleware");
const svc = require("../services/relatorioPeriodicoService");
const fechamento = require("../services/fechamentoCaixaService");

// Fechamentos de caixa já feitos
router.get("/fechamentos", auth, permission("financeiro.ver"), async (req, res) => {
  try { res.json(await fechamento.listarFechamentos(req.tenant_id)); }
  catch (err) { res.status(500).json({ error: "Erro ao listar fechamentos", details: err.message }); }
});

// Relatório quinzenal / mensal / anual com alertas de risco
// GET /api/relatorios-periodicos/:tipo?ref=AAAA-MM|AAAA&quinzena=1|2&analise=1
router.get("/:tipo", auth, permission("relatorios.ver"), async (req, res) => {
  if (!svc.TIPOS.includes(req.params.tipo)) return res.status(404).json({ error: "Tipo de relatório inexistente. Use quinzenal, mensal ou anual." });
  try {
    const dados = await svc.gerar(req.tenant_id, {
      tipo: req.params.tipo, ref: req.query.ref, quinzena: req.query.quinzena, comAnalise: req.query.analise === "1",
    });
    res.json(dados);
  } catch (err) {
    res.status(err.status || 500).json({ error: err.status ? err.message : "Erro ao gerar relatório", details: err.status ? undefined : err.message });
  }
});

module.exports = router;
