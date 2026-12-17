// Histórico do chat da Aria: salva as mensagens no banco e processa a resposta em segundo plano,
// para que ela continue (e fique guardada) mesmo com o balão fechado ou a página recarregada.
const pool = require("../../config/db");
const ariaChat = require("./AriaChatService");

const DDL = `CREATE TABLE IF NOT EXISTS aria_mensagens (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  usuario_id INT NOT NULL,
  role ENUM('user','assistant') NOT NULL,
  texto MEDIUMTEXT NOT NULL,
  acao JSON NULL,
  lida TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_aria_msg_usuario (tenant_id, usuario_id, id),
  INDEX idx_aria_msg_nao_lidas (tenant_id, usuario_id, role, lida),
  CONSTRAINT fk_aria_msg_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
)`;

let pronta = false;
async function garantirTabela() {
  if (pronta) return;
  await pool.query(DDL);
  pronta = true;
}

const LIMITE_TEXTO = 8000;
const CONTEXTO = 20;          // quantas mensagens recentes vão para a IA
const TRAVA_MS = 6 * 60 * 60 * 1000; // sem prazo para a resposta; só destrava sozinho após 6 h (ex.: API reiniciada no meio)
const emProcesso = new Map();    // "tenant:usuario" -> momento em que começou

const chave = (t, u) => `${t}:${u}`;
const processando = (t, u) => {
  const ini = emProcesso.get(chave(t, u));
  if (!ini) return false;
  if (Date.now() - ini > TRAVA_MS) { emProcesso.delete(chave(t, u)); return false; }
  return true;
};

async function listar(tenantId, usuarioId, limite = 100) {
  await garantirTabela();
  const [rows] = await pool.query(
    "SELECT id, role, texto, acao, lida, created_at FROM aria_mensagens WHERE tenant_id = ? AND usuario_id = ? ORDER BY id DESC LIMIT ?",
    [tenantId, usuarioId, limite]);
  rows.reverse();

  // O estado real da proposta (pendente/confirmada/negada...) vem da tabela de ações.
  const ids = rows.map(r => (typeof r.acao === "string" ? JSON.parse(r.acao) : r.acao)?.proposta_id).filter(Boolean);
  let estados = {};
  if (ids.length) {
    const [acoes] = await pool.query(
      "SELECT id, status, resultado FROM aria_acoes WHERE tenant_id = ? AND id IN (?)", [tenantId, ids]);
    estados = Object.fromEntries(acoes.map(a => [a.id, a]));
  }
  const mensagens = rows.map(r => {
    let acao = typeof r.acao === "string" ? JSON.parse(r.acao) : r.acao;
    if (acao?.proposta_id) {
      const e = estados[acao.proposta_id];
      const resultado = e && (typeof e.resultado === "string" ? JSON.parse(e.resultado) : e.resultado);
      acao = { ...acao, status: e ? e.status : "pendente", resultado: resultado || undefined };
    }
    return { id: r.id, role: r.role, text: r.texto, acao: acao || null, lida: !!r.lida, criada_em: r.created_at };
  });
  const [[c]] = await pool.query(
    "SELECT COUNT(*) AS n FROM aria_mensagens WHERE tenant_id = ? AND usuario_id = ? AND role = 'assistant' AND lida = 0", [tenantId, usuarioId]);
  return { mensagens, processando: processando(tenantId, usuarioId), nao_lidas: c.n };
}

async function marcarLidas(tenantId, usuarioId) {
  await garantirTabela();
  await pool.query("UPDATE aria_mensagens SET lida = 1 WHERE tenant_id = ? AND usuario_id = ? AND role = 'assistant' AND lida = 0", [tenantId, usuarioId]);
}

async function salvar(tenantId, usuarioId, role, texto, acao, lida) {
  await pool.query(
    "INSERT INTO aria_mensagens (tenant_id, usuario_id, role, texto, acao, lida) VALUES (?,?,?,?,?,?)",
    [tenantId, usuarioId, role, String(texto).slice(0, 60000), acao ? JSON.stringify(acao) : null, lida ? 1 : 0]);
}

async function processar(tenantId, usuarioId) {
  try {
    const [recentes] = await pool.query(
      "SELECT role, texto FROM aria_mensagens WHERE tenant_id = ? AND usuario_id = ? ORDER BY id DESC LIMIT ?",
      [tenantId, usuarioId, CONTEXTO]);
    const mensagens = recentes.reverse().map(r => ({ role: r.role, text: r.texto }));
    let { texto, acaoProposta } = await ariaChat.chat(tenantId, mensagens, usuarioId);
    if (acaoProposta) {
      // Sem PIN a confirmação falha: avisa já, na própria resposta
      try {
        const [[u]] = await pool.query("SELECT aria_pin_hash FROM users WHERE id = ? AND tenant_id = ?", [usuarioId, tenantId]);
        if (u && !u.aria_pin_hash) texto += "\n\n⚠️ Você ainda não definiu o seu PIN de autorização, então não vai conseguir confirmar. Defina em Configurações > IA e depois confirme aqui.";
      } catch {}
    }
    await salvar(tenantId, usuarioId, "assistant", texto, acaoProposta ? { ...acaoProposta } : null, false);
  } catch (err) {
    console.error("[ARIA CHAT ERROR]", err.message);
    const motivo = /ECONNREFUSED|fetch failed|socket hang up|ENOTFOUND|ECONNRESET/i.test(err.message + (err.code || ""))
      ? "Não consegui falar com a IA (o Ollama está ligado? Rode `ollama list` para conferir)."
      : `Erro ao processar: ${String(err.message).slice(0, 160)}.`;
    try { await salvar(tenantId, usuarioId, "assistant", `${motivo} Tente novamente.`, null, false); } catch {}
  } finally {
    emProcesso.delete(chave(tenantId, usuarioId));
  }
}

// Grava a mensagem do usuário e devolve na hora; a resposta é gerada em segundo plano.
async function enviar(tenantId, usuarioId, texto) {
  await garantirTabela();
  const t = String(texto || "").trim();
  if (!t) { const e = new Error("Mensagem vazia"); e.status = 400; throw e; }
  if (t.length > LIMITE_TEXTO) { const e = new Error(`Mensagem muito longa (máximo ${LIMITE_TEXTO} caracteres)`); e.status = 400; throw e; }
  if (processando(tenantId, usuarioId)) { const e = new Error("A Aria ainda está respondendo a mensagem anterior."); e.status = 409; throw e; }
  emProcesso.set(chave(tenantId, usuarioId), Date.now());
  try {
    await salvar(tenantId, usuarioId, "user", t, null, true);
  } catch (err) { emProcesso.delete(chave(tenantId, usuarioId)); throw err; }
  setImmediate(() => { processar(tenantId, usuarioId); });
}

// ── Anexo (foto/XML/PDF de nota fiscal) ──────────────────────────────────────
const LIMITE_ANEXO = 15 * 1024 * 1024;

async function processarAnexo(tenantId, usuarioId, arquivo) {
  try {
    const notas = require("./notaFiscalService");
    const { criarProposta } = require("./businessTools");
    const nota = await notas.lerArquivo(arquivo);
    const r = await notas.montarProposta(tenantId, usuarioId, nota, criarProposta, { nome: arquivo.nome });
    await salvar(tenantId, usuarioId, "assistant", r.texto, r.proposta ? { proposta_id: r.proposta.proposta_id, tipo: r.proposta.tipo, resumo: r.proposta.resumo, analise_impacto: r.proposta.analise_impacto, nivel_risco: r.proposta.nivel_risco } : null, false);
  } catch (err) {
    console.error("[ARIA ANEXO ERROR]", err.message);
    try { await salvar(tenantId, usuarioId, "assistant", `Não consegui ler o arquivo: ${err.message}`, null, false); } catch {}
  } finally {
    emProcesso.delete(chave(tenantId, usuarioId));
  }
}

// Grava "📎 arquivo" na conversa e lê a nota em segundo plano (OCR pode levar de segundos a minutos).
async function enviarAnexo(tenantId, usuarioId, arquivo) {
  await garantirTabela();
  if (!arquivo || !arquivo.buffer || !arquivo.buffer.length) { const e = new Error("Arquivo vazio"); e.status = 400; throw e; }
  if (arquivo.buffer.length > LIMITE_ANEXO) { const e = new Error("O arquivo pode ter no máximo 15 MB."); e.status = 400; throw e; }
  if (processando(tenantId, usuarioId)) { const e = new Error("A Aria ainda está respondendo a mensagem anterior."); e.status = 409; throw e; }
  emProcesso.set(chave(tenantId, usuarioId), Date.now());
  try {
    await salvar(tenantId, usuarioId, "user", `📎 ${String(arquivo.nome || "arquivo").slice(0, 200)}`, null, true);
  } catch (err) { emProcesso.delete(chave(tenantId, usuarioId)); throw err; }
  setImmediate(() => { processarAnexo(tenantId, usuarioId, arquivo); });
}

// Mensagem da ARIA gerada por rotina automática (ex.: nota recebida do governo). Aparece com a bolinha vermelha.
async function notificar(tenantId, usuarioId, texto, acao) {
  await garantirTabela();
  await salvar(tenantId, usuarioId, "assistant", texto, acao || null, false);
}

module.exports = { listar, enviar, enviarAnexo, marcarLidas, garantirTabela, notificar };
