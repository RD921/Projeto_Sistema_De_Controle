// src/services/fechamentoCaixaService.js
//
// Fechamento de caixa mensal. Junta o checklist que já existia (fechamentoService)
// com um registro definitivo do mês: totais, pendências e quem fechou.
// Depois de fechado, a Aria não inclui nem altera lançamentos financeiros daquele mês
// (ver mesFechado em ai/recursosAria.js).

const pool = require("../config/db");
const { avaliarFechamento } = require("./fechamentoService");

let tabelaPronta = false;
async function garantirTabela() {
  if (tabelaPronta) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS fechamentos_caixa (
      id INT AUTO_INCREMENT PRIMARY KEY,
      tenant_id INT NOT NULL,
      competencia CHAR(7) NOT NULL,
      status ENUM('fechado','reaberto') NOT NULL DEFAULT 'fechado',
      qtd_pedidos INT NOT NULL DEFAULT 0,
      receita_pedidos DECIMAL(14,2) NOT NULL DEFAULT 0,
      receita_manual DECIMAL(14,2) NOT NULL DEFAULT 0,
      despesas_pagas DECIMAL(14,2) NOT NULL DEFAULT 0,
      despesas_abertas DECIMAL(14,2) NOT NULL DEFAULT 0,
      receber_aberto DECIMAL(14,2) NOT NULL DEFAULT 0,
      saldo DECIMAL(14,2) NOT NULL DEFAULT 0,
      total_pendencias INT NOT NULL DEFAULT 0,
      checklist JSON NULL,
      observacao TEXT NULL,
      fechado_por INT NULL,
      fechado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uq_tenant_competencia (tenant_id, competencia),
      INDEX idx_tenant (tenant_id)
    )
  `);
  tabelaPronta = true;
}

function validarCompetencia(competencia) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(String(competencia || ""))) {
    throw Object.assign(new Error("A competência deve estar no formato AAAA-MM (ex: 2026-11)."), { status: 400 });
  }
}

function intervalo(competencia) {
  const [ano, mes] = competencia.split("-").map(Number);
  const inicio = `${competencia}-01`;
  const fim = new Date(Date.UTC(ano, mes, 0)).toISOString().slice(0, 10);
  return { inicio, fim };
}

async function resumoMes(tenantId, competencia) {
  const { inicio, fim } = intervalo(competencia);
  const [[ped]] = await pool.query(
    `SELECT COUNT(*) AS qtd, COALESCE(SUM(total), 0) AS receita
     FROM orders WHERE tenant_id = ? AND status = 'pago' AND DATE(created_at) BETWEEN ? AND ?`,
    [tenantId, inicio, fim]
  );
  const [[fin]] = await pool.query(
    `SELECT
       COALESCE(SUM(CASE WHEN tipo = 'receita' AND status = 'pago' THEN valor ELSE 0 END), 0) AS receita_manual,
       COALESCE(SUM(CASE WHEN tipo = 'despesa' AND status = 'pago' THEN valor ELSE 0 END), 0) AS despesas_pagas,
       COALESCE(SUM(CASE WHEN tipo = 'despesa' AND status != 'pago' THEN valor ELSE 0 END), 0) AS despesas_abertas,
       COALESCE(SUM(CASE WHEN tipo = 'receita' AND status != 'pago' THEN valor ELSE 0 END), 0) AS receber_aberto
     FROM financial_entries WHERE tenant_id = ? AND data_vencimento BETWEEN ? AND ?`,
    [tenantId, inicio, fim]
  );
  const receitaPedidos = Number(ped.receita);
  const receitaManual = Number(fin.receita_manual);
  const despesasPagas = Number(fin.despesas_pagas);
  return {
    competencia, inicio, fim,
    qtd_pedidos: Number(ped.qtd),
    receita_pedidos: receitaPedidos,
    receita_manual: receitaManual,
    receita_total: receitaPedidos + receitaManual,
    despesas_pagas: despesasPagas,
    despesas_abertas: Number(fin.despesas_abertas),
    receber_aberto: Number(fin.receber_aberto),
    saldo: receitaPedidos + receitaManual - despesasPagas,
  };
}

async function situacao(tenantId, competencia) {
  await garantirTabela();
  const [[reg]] = await pool.query("SELECT * FROM fechamentos_caixa WHERE tenant_id = ? AND competencia = ?", [tenantId, competencia]);
  return reg || null;
}

// Monta tudo que o usuário precisa ver ANTES de confirmar (usado na proposta da Aria)
async function prepararFechamento(tenantId, competencia) {
  validarCompetencia(competencia);
  const hoje = new Date().toISOString().slice(0, 10);
  const { fim } = intervalo(competencia);
  const reg = await situacao(tenantId, competencia);
  const resumo = await resumoMes(tenantId, competencia);

  let checklist = null;
  try { checklist = await avaliarFechamento(tenantId, competencia); } catch { /* módulos opcionais ausentes */ }

  const alertas = [];
  let risco = "baixo";
  const bloqueio = reg?.status === "fechado" ? `O caixa de ${competencia} já foi fechado em ${new Date(reg.fechado_em).toLocaleDateString("pt-BR")}.`
    : hoje <= fim ? `O mês ${competencia} ainda não terminou (último dia: ${fim.split("-").reverse().join("/")}). O fechamento só é possível depois dele.` : null;

  if (checklist) {
    const pend = checklist.checklist.filter(c => !c.ok);
    if (pend.length) { risco = "alto"; alertas.push(`${checklist.total_pendencias} pendência(s) no checklist: ${pend.map(p => `${p.item} (${p.detalhe})`).join("; ")}.`); }
  } else {
    risco = "medio"; alertas.push("Não foi possível avaliar o checklist de fechamento.");
  }
  if (resumo.despesas_abertas > 0) { if (risco === "baixo") risco = "medio"; alertas.push(`Há R$ ${resumo.despesas_abertas.toFixed(2)} em despesas do mês ainda não pagas.`); }
  if (resumo.receber_aberto > 0) { if (risco === "baixo") risco = "medio"; alertas.push(`Há R$ ${resumo.receber_aberto.toFixed(2)} a receber do mês ainda em aberto.`); }
  if (resumo.saldo < 0) { risco = "alto"; alertas.push(`O saldo do mês está negativo (R$ ${resumo.saldo.toFixed(2)}).`); }

  return { competencia, resumo, checklist, alertas, risco, bloqueio, ja_fechado: reg?.status === "fechado" };
}

async function fecharCaixa(tenantId, usuarioId, competencia, observacao) {
  const prep = await prepararFechamento(tenantId, competencia);
  if (prep.bloqueio) throw Object.assign(new Error(prep.bloqueio), { status: 409 });
  const r = prep.resumo;
  await pool.query(
    `INSERT INTO fechamentos_caixa
       (tenant_id, competencia, status, qtd_pedidos, receita_pedidos, receita_manual, despesas_pagas, despesas_abertas,
        receber_aberto, saldo, total_pendencias, checklist, observacao, fechado_por)
     VALUES (?, ?, 'fechado', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE status = 'fechado', qtd_pedidos = VALUES(qtd_pedidos), receita_pedidos = VALUES(receita_pedidos),
       receita_manual = VALUES(receita_manual), despesas_pagas = VALUES(despesas_pagas), despesas_abertas = VALUES(despesas_abertas),
       receber_aberto = VALUES(receber_aberto), saldo = VALUES(saldo), total_pendencias = VALUES(total_pendencias),
       checklist = VALUES(checklist), observacao = VALUES(observacao), fechado_por = VALUES(fechado_por), fechado_em = NOW()`,
    [tenantId, competencia, r.qtd_pedidos, r.receita_pedidos, r.receita_manual, r.despesas_pagas, r.despesas_abertas,
      r.receber_aberto, r.saldo, prep.checklist?.total_pendencias ?? 0, JSON.stringify(prep.checklist || null), observacao || null, usuarioId || null]
  );
  return { competencia, saldo: r.saldo, receita_total: r.receita_total, despesas_pagas: r.despesas_pagas, pendencias_registradas: prep.checklist?.total_pendencias ?? 0, alertas: prep.alertas };
}

async function listarFechamentos(tenantId) {
  await garantirTabela();
  const [rows] = await pool.query(
    "SELECT competencia, status, receita_pedidos, receita_manual, despesas_pagas, saldo, total_pendencias, fechado_em FROM fechamentos_caixa WHERE tenant_id = ? ORDER BY competencia DESC LIMIT 24",
    [tenantId]
  );
  return rows;
}

// Reabrir é uma decisão humana (Financeiro), não da Aria.
async function reabrirCaixa(tenantId, competencia) {
  validarCompetencia(competencia);
  await garantirTabela();
  const [r] = await pool.query("UPDATE fechamentos_caixa SET status = 'reaberto' WHERE tenant_id = ? AND competencia = ? AND status = 'fechado'", [tenantId, competencia]);
  return r.affectedRows > 0;
}

module.exports = { garantirTabela, validarCompetencia, resumoMes, prepararFechamento, fecharCaixa, listarFechamentos, reabrirCaixa, situacao, intervalo };
