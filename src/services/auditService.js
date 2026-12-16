const pool = require("../config/db");

// Helper reutilizavel para registrar qualquer acao sensivel no log de auditoria.
// Nao lanca erro se falhar - auditoria nao deve travar a acao principal.
// Cabe nas colunas da tabela: textos longos (ex.: proposta com 100 produtos) são cortados em vez de falhar.
const corta = (v, n) => (v === null || v === undefined ? v : (String(v).length > n ? String(v).slice(0, n - 1) + "…" : String(v)));

async function registrar({ tenantId, usuarioId, usuarioNome, acao, origem, valorAnterior, valorNovo }) {
  usuarioNome = corta(usuarioNome, 150); acao = corta(acao, 255); origem = corta(origem, 100);
  valorAnterior = corta(valorAnterior, 255); valorNovo = corta(valorNovo, 255);
  try {
    await pool.query(
      "INSERT INTO audit_log (tenant_id, usuario_id, usuario_nome, acao, origem, valor_anterior, valor_novo) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [tenantId, usuarioId || null, usuarioNome || null, acao, origem, valorAnterior || null, valorNovo || null]
    );
  } catch (err) {
    console.error("[AUDIT LOG ERROR]", err.message);
  }
}

module.exports = { registrar };