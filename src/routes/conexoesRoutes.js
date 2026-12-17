const express = require("express");
const router = express.Router();
const auth = require("../middleware/authMiddleware");
const role = require("../middleware/roleMiddleware");
const c = require("../controllers/conexoesController");
const cap = require("../controllers/capturaFiscalController");

router.get("/dispositivos", auth, c.listarDispositivos);
router.post("/dispositivos", auth, c.criarDispositivo);
router.put("/dispositivos/:id", auth, c.atualizarDispositivo);
router.delete("/dispositivos/:id", auth, c.removerDispositivo);
router.get("/codigo", auth, c.buscarPorCodigo);
router.get("/produtos", auth, c.listarProdutos);
router.put("/produtos/:id/codigo-barras", auth, c.definirCodigoBarras);
router.get("/pedidos", auth, c.listarPedidosRecentes);
router.get("/pedidos/:id/cupom", auth, c.cupomPedido);
router.get("/notas", auth, c.listarNotas);

router.get("/captura", auth, cap.obter);
router.put("/captura", auth, role("admin"), cap.salvar);
router.post("/captura/executar", auth, role("admin"), cap.executar);
router.get("/captura/documentos", auth, cap.documentos);
router.get("/captura/documentos/:id/xml", auth, cap.xml);
router.post("/captura/documentos/:id/proposta", auth, role("admin"), cap.proporNota);

module.exports = router;
