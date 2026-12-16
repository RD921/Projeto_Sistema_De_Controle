const express = require("express");
const router = express.Router();
const auth = require("../middleware/authMiddleware");
const c = require("../controllers/conexoesController");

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

module.exports = router;
