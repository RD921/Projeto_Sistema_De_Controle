const pool = require("../config/db");
const { garantirEsquema } = require("../services/conexoesSchema");
const { registrar } = require("../services/auditoriaService");

const TIPOS = ["leitor_usb", "camera", "impressora_cupom", "impressora_etiqueta", "scanner_documento"];
const CONEXOES = ["sistema", "usb", "serial", "bluetooth", "rede"];

const tratar = (fn) => async (req, res) => {
  try { await garantirEsquema(); await fn(req, res); }
  catch (err) { console.error("[CONEXOES]", err.message); res.status(err.status || 500).json({ error: err.status ? err.message : "Erro no módulo Conexões", details: err.status ? undefined : err.message }); }
};
const erro = (status, msg) => Object.assign(new Error(msg), { status });

// ── Aparelhos ────────────────────────────────────────────────────────────────
exports.listarDispositivos = tratar(async (req, res) => {
  const [rows] = await pool.query("SELECT id, nome, tipo, conexao, config, ativo, ultimo_uso, created_at FROM connection_devices WHERE tenant_id = ? ORDER BY id", [req.tenant_id]);
  res.json(rows.map(r => ({ ...r, config: typeof r.config === "string" ? JSON.parse(r.config) : r.config })));
});

exports.criarDispositivo = tratar(async (req, res) => {
  const { nome, tipo, conexao = "sistema", config } = req.body || {};
  if (!nome || !String(nome).trim()) throw erro(400, "Informe o nome do aparelho.");
  if (!TIPOS.includes(tipo)) throw erro(400, `Tipo inválido. Use: ${TIPOS.join(", ")}.`);
  if (!CONEXOES.includes(conexao)) throw erro(400, `Conexão inválida. Use: ${CONEXOES.join(", ")}.`);
  const [r] = await pool.query("INSERT INTO connection_devices (tenant_id, nome, tipo, conexao, config) VALUES (?,?,?,?,?)",
    [req.tenant_id, String(nome).trim().slice(0, 100), tipo, conexao, config ? JSON.stringify(config) : null]);
  await registrar(req.tenant_id, req.user, "criar_dispositivo", "connection_device", r.insertId, `Cadastrou o aparelho "${nome}" (${tipo})`);
  res.status(201).json({ id: r.insertId });
});

exports.atualizarDispositivo = tratar(async (req, res) => {
  const { nome, conexao, config, ativo } = req.body || {};
  if (conexao !== undefined && !CONEXOES.includes(conexao)) throw erro(400, "Conexão inválida.");
  const [r] = await pool.query(
    "UPDATE connection_devices SET nome = COALESCE(?, nome), conexao = COALESCE(?, conexao), config = COALESCE(?, config), ativo = COALESCE(?, ativo) WHERE id = ? AND tenant_id = ?",
    [nome ? String(nome).trim().slice(0, 100) : null, conexao ?? null, config ? JSON.stringify(config) : null, ativo === undefined ? null : (ativo ? 1 : 0), req.params.id, req.tenant_id]);
  if (!r.affectedRows) throw erro(404, "Aparelho não encontrado.");
  res.json({ ok: true });
});

exports.removerDispositivo = tratar(async (req, res) => {
  const [[d]] = await pool.query("SELECT nome FROM connection_devices WHERE id = ? AND tenant_id = ?", [req.params.id, req.tenant_id]);
  if (!d) throw erro(404, "Aparelho não encontrado.");
  await pool.query("DELETE FROM connection_devices WHERE id = ? AND tenant_id = ?", [req.params.id, req.tenant_id]);
  await registrar(req.tenant_id, req.user, "remover_dispositivo", "connection_device", req.params.id, `Removeu o aparelho "${d.nome}"`);
  res.json({ ok: true });
});

// ── Código lido (leitor USB, câmera ou digitado) ─────────────────────────────
exports.buscarPorCodigo = tratar(async (req, res) => {
  const codigo = String(req.query.codigo || "").trim();
  if (!codigo) throw erro(400, "Informe o código lido.");
  const cols = "id, nome, sku, codigo_barras, preco, estoque, custo_unitario, ativo";
  let [rows] = await pool.query(`SELECT ${cols} FROM products WHERE tenant_id = ? AND (codigo_barras = ? OR sku = ?) LIMIT 5`, [req.tenant_id, codigo, codigo]);
  let por = rows.length ? "codigo" : null;
  if (!rows.length && codigo.length >= 3) {
    const like = `%${codigo.replace(/[%_\\]/g, "\\$&")}%`;
    [rows] = await pool.query(`SELECT ${cols} FROM products WHERE tenant_id = ? AND nome LIKE ? LIMIT 10`, [req.tenant_id, like]);
    if (rows.length) por = "nome";
  }
  // QR de nota fiscal (chave de acesso de 44 dígitos): avisa que dá para importar a nota
  const ehChaveNota = /^\d{44}$/.test(codigo) || /[?&]p=\d{44}/.test(codigo);
  res.json({ codigo, encontrado: rows.length > 0, por, produtos: rows, chave_nota: ehChaveNota ? (codigo.match(/\d{44}/) || [])[0] : null });
});

exports.definirCodigoBarras = tratar(async (req, res) => {
  const codigo = String(req.body?.codigo_barras ?? "").trim();
  if (codigo && !/^[A-Za-z0-9\-._]{3,64}$/.test(codigo)) throw erro(400, "Código inválido (use letras, números, hífen, ponto ou sublinhado; 3 a 64 caracteres).");
  const [[p]] = await pool.query("SELECT nome FROM products WHERE id = ? AND tenant_id = ?", [req.params.id, req.tenant_id]);
  if (!p) throw erro(404, "Produto não encontrado.");
  if (codigo) {
    const [[outro]] = await pool.query("SELECT nome FROM products WHERE tenant_id = ? AND codigo_barras = ? AND id <> ?", [req.tenant_id, codigo, req.params.id]);
    if (outro) throw erro(409, `Esse código já pertence ao produto "${outro.nome}".`);
  }
  await pool.query("UPDATE products SET codigo_barras = ? WHERE id = ? AND tenant_id = ?", [codigo || null, req.params.id, req.tenant_id]);
  await registrar(req.tenant_id, req.user, "editar_produto", "product", req.params.id, `Definiu o código de barras do produto "${p.nome}"`);
  res.json({ ok: true, codigo_barras: codigo || null });
});

exports.listarProdutos = tratar(async (req, res) => {
  const [rows] = await pool.query("SELECT id, nome, sku, codigo_barras, preco, estoque FROM products WHERE tenant_id = ? AND ativo = 1 ORDER BY nome LIMIT 1000", [req.tenant_id]);
  res.json(rows);
});

// ── Cupom do pedido (para imprimir) ──────────────────────────────────────────
exports.cupomPedido = tratar(async (req, res) => {
  const [[pedido]] = await pool.query(
    `SELECT o.id, o.total, o.status, o.created_at, c.nome AS cliente FROM orders o LEFT JOIN customers c ON c.id = o.customer_id WHERE o.id = ? AND o.tenant_id = ?`, [req.params.id, req.tenant_id]);
  if (!pedido) throw erro(404, "Pedido não encontrado.");
  const [itens] = await pool.query(
    `SELECT p.nome, p.sku, oi.quantidade, oi.preco_unitario FROM order_items oi JOIN products p ON p.id = oi.product_id WHERE oi.order_id = ?`, [req.params.id]);
  const [[t]] = await pool.query("SELECT nome FROM tenants WHERE id = ?", [req.tenant_id]);
  res.json({ empresa: t?.nome || "", pedido, itens });
});

exports.listarPedidosRecentes = tratar(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT o.id, o.total, o.status, o.created_at, c.nome AS cliente FROM orders o LEFT JOIN customers c ON c.id = o.customer_id WHERE o.tenant_id = ? ORDER BY o.id DESC LIMIT 30`, [req.tenant_id]);
  res.json(rows);
});

// ── Notas lidas ──────────────────────────────────────────────────────────────
exports.listarNotas = tratar(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT n.id, n.origem, n.arquivo_nome, n.numero, n.fornecedor, n.total, n.proposta_id, n.created_at, a.status AS status_proposta
     FROM nota_importacoes n LEFT JOIN aria_acoes a ON a.id = n.proposta_id WHERE n.tenant_id = ? ORDER BY n.id DESC LIMIT 50`, [req.tenant_id]);
  res.json(rows);
});
