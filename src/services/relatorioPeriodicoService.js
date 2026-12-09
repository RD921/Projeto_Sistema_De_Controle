// src/services/relatorioPeriodicoService.js
//
// Relatórios quinzenal, mensal e anual com alertas de risco.
// Os NÚMEROS e os ALERTAS vêm sempre do banco, por regras em código (não dependem do modelo
// de IA). A IA, quando disponível, só escreve a análise em texto em cima desses números;
// se ela falhar, o relatório sai igual, com um resumo montado pelo código.

const pool = require("../config/db");

const TIPOS = ["quinzenal", "mensal", "anual"];
const dia = (d) => d.toISOString().slice(0, 10);
const num = (v) => Number(v) || 0;
const pct = (atual, base) => (base > 0 ? ((atual - base) / base) * 100 : null);
const fmt = (v) => "R$ " + num(v).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// ── Períodos ─────────────────────────────────────────────────────────────────
function calcularPeriodo(tipo, ref, quinzena) {
  if (!TIPOS.includes(tipo)) throw Object.assign(new Error(`tipo deve ser: ${TIPOS.join(", ")}`), { status: 400 });
  const hoje = new Date();
  const ultimoDia = (a, m) => new Date(Date.UTC(a, m, 0)).getUTCDate(); // m = 1..12

  if (tipo === "anual") {
    const ano = Number(ref) || hoje.getUTCFullYear();
    if (!Number.isInteger(ano) || ano < 2000 || ano > 2100) throw Object.assign(new Error("ref deve ser um ano (AAAA)."), { status: 400 });
    return { tipo, titulo: `Relatório anual ${ano}`, inicio: `${ano}-01-01`, fim: `${ano}-12-31`,
      anterior: { inicio: `${ano - 1}-01-01`, fim: `${ano - 1}-12-31` } };
  }

  let ano, mes;
  if (ref) {
    const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(String(ref));
    if (!m) throw Object.assign(new Error("ref deve ser AAAA-MM."), { status: 400 });
    ano = Number(m[1]); mes = Number(m[2]);
  } else { ano = hoje.getUTCFullYear(); mes = hoje.getUTCMonth() + 1; }
  const mm = String(mes).padStart(2, "0");
  const ult = ultimoDia(ano, mes);

  if (tipo === "mensal") {
    const pa = mes === 1 ? [ano - 1, 12] : [ano, mes - 1];
    const pm = String(pa[1]).padStart(2, "0");
    return { tipo, titulo: `Relatório mensal ${mm}/${ano}`, inicio: `${ano}-${mm}-01`, fim: `${ano}-${mm}-${ult}`,
      anterior: { inicio: `${pa[0]}-${pm}-01`, fim: `${pa[0]}-${pm}-${ultimoDia(pa[0], pa[1])}` } };
  }

  // quinzenal: 1ª = dias 1–15, 2ª = dia 16 até o fim do mês
  let q = Number(quinzena);
  if (![1, 2].includes(q)) q = hoje.getUTCFullYear() === ano && hoje.getUTCMonth() + 1 === mes && hoje.getUTCDate() <= 15 ? 1 : 2;
  if (q === 1) {
    const pa = mes === 1 ? [ano - 1, 12] : [ano, mes - 1];
    const pm = String(pa[1]).padStart(2, "0");
    return { tipo, quinzena: 1, titulo: `Relatório quinzenal 01–15/${mm}/${ano}`, inicio: `${ano}-${mm}-01`, fim: `${ano}-${mm}-15`,
      anterior: { inicio: `${pa[0]}-${pm}-16`, fim: `${pa[0]}-${pm}-${ultimoDia(pa[0], pa[1])}` } };
  }
  return { tipo, quinzena: 2, titulo: `Relatório quinzenal 16–${ult}/${mm}/${ano}`, inicio: `${ano}-${mm}-16`, fim: `${ano}-${mm}-${ult}`,
    anterior: { inicio: `${ano}-${mm}-01`, fim: `${ano}-${mm}-15` } };
}

// Roda uma seção; se uma tabela não existir naquele sistema, só essa seção fica indisponível.
async function secao(nome, fn, indisponiveis) {
  try { return await fn(); } catch (e) { indisponiveis.push(`${nome}: ${e.code === "ER_NO_SUCH_TABLE" ? "módulo não instalado" : e.message}`); return null; }
}

// ── Coleta ───────────────────────────────────────────────────────────────────
async function vendasPeriodo(t, ini, fim) {
  const [[r]] = await pool.query(
    `SELECT COUNT(*) AS pedidos, COALESCE(SUM(CASE WHEN status != 'cancelado' THEN total ELSE 0 END), 0) AS receita_bruta,
            COALESCE(SUM(CASE WHEN status = 'pago' THEN total ELSE 0 END), 0) AS receita_paga,
            SUM(CASE WHEN status = 'cancelado' THEN 1 ELSE 0 END) AS cancelados,
            SUM(CASE WHEN status = 'pendente' THEN 1 ELSE 0 END) AS pendentes
     FROM orders WHERE tenant_id = ? AND DATE(created_at) BETWEEN ? AND ?`, [t, ini, fim]);
  const validos = num(r.pedidos) - num(r.cancelados);
  return { pedidos: num(r.pedidos), cancelados: num(r.cancelados), pendentes: num(r.pendentes), receita_bruta: num(r.receita_bruta),
    receita_paga: num(r.receita_paga), ticket_medio: validos > 0 ? num(r.receita_bruta) / validos : 0 };
}

async function financeiroPeriodo(t, ini, fim) {
  const [[r]] = await pool.query(
    `SELECT
       COALESCE(SUM(CASE WHEN tipo='receita' AND status='pago' THEN valor ELSE 0 END),0) AS receita_manual,
       COALESCE(SUM(CASE WHEN tipo='despesa' AND status='pago' THEN valor ELSE 0 END),0) AS despesas_pagas,
       COALESCE(SUM(CASE WHEN tipo='despesa' AND status!='pago' THEN valor ELSE 0 END),0) AS despesas_abertas,
       COALESCE(SUM(CASE WHEN tipo='receita' AND status!='pago' THEN valor ELSE 0 END),0) AS receber_aberto,
       COALESCE(SUM(CASE WHEN tipo='despesa' AND status!='pago' AND data_vencimento < CURDATE() THEN valor ELSE 0 END),0) AS pagar_vencido,
       COALESCE(SUM(CASE WHEN tipo='receita' AND status!='pago' AND data_vencimento < CURDATE() THEN valor ELSE 0 END),0) AS receber_vencido
     FROM financial_entries WHERE tenant_id = ? AND data_vencimento BETWEEN ? AND ?`, [t, ini, fim]);
  const [[p]] = await pool.query(
    `SELECT COALESCE(SUM(total),0) AS v FROM orders WHERE tenant_id = ? AND status='pago' AND DATE(created_at) BETWEEN ? AND ?`, [t, ini, fim]);
  const receitaPedidos = num(p.v);
  const receitaTotal = receitaPedidos + num(r.receita_manual);
  return { receita_pedidos: receitaPedidos, receita_manual: num(r.receita_manual), receita_total: receitaTotal,
    despesas_pagas: num(r.despesas_pagas), despesas_abertas: num(r.despesas_abertas), receber_aberto: num(r.receber_aberto),
    pagar_vencido: num(r.pagar_vencido), receber_vencido: num(r.receber_vencido), saldo: receitaTotal - num(r.despesas_pagas) };
}

async function despesasPorCategoria(t, ini, fim) {
  const [rows] = await pool.query(
    `SELECT COALESCE(categoria,'outros') AS categoria, SUM(valor) AS total FROM financial_entries
     WHERE tenant_id = ? AND tipo='despesa' AND data_vencimento BETWEEN ? AND ? GROUP BY categoria ORDER BY total DESC LIMIT 8`, [t, ini, fim]);
  return rows.map(r => ({ categoria: r.categoria, total: num(r.total) }));
}

async function topProdutos(t, ini, fim) {
  const [rows] = await pool.query(
    `SELECT p.id, p.nome, p.estoque, SUM(oi.quantidade) AS quantidade, SUM(oi.quantidade * oi.preco_unitario) AS receita
     FROM order_items oi JOIN orders o ON o.id = oi.order_id JOIN products p ON p.id = oi.product_id
     WHERE o.tenant_id = ? AND o.status != 'cancelado' AND DATE(o.created_at) BETWEEN ? AND ?
     GROUP BY p.id, p.nome, p.estoque ORDER BY receita DESC LIMIT 5`, [t, ini, fim]);
  return rows.map(r => ({ id: r.id, nome: r.nome, estoque: num(r.estoque), quantidade: num(r.quantidade), receita: num(r.receita) }));
}

async function estoqueAtual(t) {
  const [[r]] = await pool.query(
    `SELECT SUM(CASE WHEN estoque = 0 THEN 1 ELSE 0 END) AS zerados, SUM(CASE WHEN estoque > 0 AND estoque <= 10 THEN 1 ELSE 0 END) AS baixos,
            COUNT(*) AS total FROM products WHERE tenant_id = ? AND ativo = TRUE`, [t]);
  return { total_produtos: num(r.total), zerados: num(r.zerados), baixos: num(r.baixos) };
}

async function clientesPeriodo(t, ini, fim) {
  const [[r]] = await pool.query("SELECT COUNT(*) AS novos FROM customers WHERE tenant_id = ? AND DATE(created_at) BETWEEN ? AND ?", [t, ini, fim]);
  return { novos: num(r.novos) };
}

async function logisticaPeriodo(t, ini, fim) {
  const [[r]] = await pool.query(
    `SELECT COUNT(*) AS envios, SUM(CASE WHEN status='entregue' THEN 1 ELSE 0 END) AS entregues,
            SUM(CASE WHEN status='extraviado' THEN 1 ELSE 0 END) AS extraviados, SUM(CASE WHEN status='devolvido' THEN 1 ELSE 0 END) AS devolvidos,
            SUM(CASE WHEN data_prevista < CURDATE() AND status NOT IN ('entregue','cancelado','devolvido') THEN 1 ELSE 0 END) AS atrasados,
            COALESCE(SUM(frete_valor),0) AS frete_total
     FROM logistics_shipments WHERE tenant_id = ? AND DATE(created_at) BETWEEN ? AND ?`, [t, ini, fim]);
  return { envios: num(r.envios), entregues: num(r.entregues), extraviados: num(r.extraviados), devolvidos: num(r.devolvidos), atrasados: num(r.atrasados), frete_total: num(r.frete_total) };
}

async function sacPeriodo(t, ini, fim) {
  const [[r]] = await pool.query(
    `SELECT COUNT(*) AS abertos_no_periodo, SUM(CASE WHEN status IN ('resolvido','encerrado') THEN 1 ELSE 0 END) AS resolvidos,
            SUM(CASE WHEN prioridade IN ('alta','urgente') THEN 1 ELSE 0 END) AS prioridade_alta
     FROM sac_tickets WHERE tenant_id = ? AND DATE(created_at) BETWEEN ? AND ?`, [t, ini, fim]);
  const [[a]] = await pool.query(
    "SELECT COUNT(*) AS n FROM sac_tickets WHERE tenant_id = ? AND status NOT IN ('resolvido','encerrado') AND created_at < DATE_SUB(NOW(), INTERVAL 3 DAY)", [t]);
  return { abertos_no_periodo: num(r.abertos_no_periodo), resolvidos: num(r.resolvidos), prioridade_alta: num(r.prioridade_alta), sem_resolver_ha_mais_de_3_dias: num(a.n) };
}

async function crmPeriodo(t, ini, fim) {
  const [[r]] = await pool.query(
    `SELECT SUM(CASE WHEN estagio='ganho' AND DATE(closed_at) BETWEEN ? AND ? THEN 1 ELSE 0 END) AS ganhos,
            COALESCE(SUM(CASE WHEN estagio='ganho' AND DATE(closed_at) BETWEEN ? AND ? THEN valor ELSE 0 END),0) AS valor_ganho,
            SUM(CASE WHEN estagio='perdido' AND DATE(closed_at) BETWEEN ? AND ? THEN 1 ELSE 0 END) AS perdidos,
            COALESCE(SUM(CASE WHEN estagio NOT IN ('ganho','perdido') THEN valor ELSE 0 END),0) AS pipeline_aberto
     FROM crm_deals WHERE tenant_id = ?`, [ini, fim, ini, fim, ini, fim, t]);
  const [[v]] = await pool.query("SELECT COUNT(*) AS n FROM crm_tasks WHERE tenant_id = ? AND concluida = FALSE AND prazo < CURDATE()", [t]);
  return { ganhos: num(r.ganhos), valor_ganho: num(r.valor_ganho), perdidos: num(r.perdidos), pipeline_aberto: num(r.pipeline_aberto), tarefas_vencidas: num(v.n) };
}

async function serieMensal(t, ano) {
  const [rows] = await pool.query(
    `SELECT MONTH(created_at) AS mes, COUNT(*) AS pedidos, COALESCE(SUM(total),0) AS receita
     FROM orders WHERE tenant_id = ? AND status != 'cancelado' AND YEAR(created_at) = ? GROUP BY MONTH(created_at) ORDER BY mes`, [t, ano]);
  const [desp] = await pool.query(
    `SELECT MONTH(data_vencimento) AS mes, COALESCE(SUM(valor),0) AS despesas FROM financial_entries
     WHERE tenant_id = ? AND tipo='despesa' AND status='pago' AND YEAR(data_vencimento) = ? GROUP BY MONTH(data_vencimento)`, [t, ano]);
  const dm = Object.fromEntries(desp.map(d => [d.mes, num(d.despesas)]));
  return Array.from({ length: 12 }, (_, i) => {
    const r = rows.find(x => x.mes === i + 1);
    return { mes: i + 1, pedidos: num(r?.pedidos), receita: num(r?.receita), despesas: dm[i + 1] || 0 };
  });
}

async function mesesSemFechamento(t, periodo) {
  const { garantirTabela } = require("./fechamentoCaixaService");
  await garantirTabela();
  const [rows] = await pool.query("SELECT competencia FROM fechamentos_caixa WHERE tenant_id = ? AND status = 'fechado'", [t]);
  const fechados = new Set(rows.map(r => r.competencia));
  const hoje = dia(new Date());
  const lista = [];
  let [a, m] = periodo.inicio.slice(0, 7).split("-").map(Number);
  const [fa, fm] = periodo.fim.slice(0, 7).split("-").map(Number);
  while (a < fa || (a === fa && m <= fm)) {
    const comp = `${a}-${String(m).padStart(2, "0")}`;
    const ultimo = dia(new Date(Date.UTC(a, m, 0)));
    if (ultimo < hoje && !fechados.has(comp)) lista.push(comp);
    m++; if (m > 12) { m = 1; a++; }
  }
  return { fechados: [...fechados].filter(c => c >= periodo.inicio.slice(0, 7) && c <= periodo.fim.slice(0, 7)), sem_fechamento: lista };
}

// ── Alertas de risco ─────────────────────────────────────────────────────────
function gerarAlertas(d) {
  const a = [];
  const add = (severidade, area, titulo, detalhe, acao) => a.push({ severidade, area, titulo, detalhe, acao_sugerida: acao });
  const f = d.financeiro, fa = d.financeiro_anterior, v = d.vendas, va = d.vendas_anterior;

  if (f) {
    if (f.saldo < 0) add("critico", "Financeiro", "Saldo do período negativo", `Receitas ${fmt(f.receita_total)} contra despesas pagas ${fmt(f.despesas_pagas)}: saldo ${fmt(f.saldo)}.`, "Revisar despesas do período e renegociar prazos ou cortar custos.");
    else if (f.receita_total > 0 && f.saldo / f.receita_total < 0.1) add("atencao", "Financeiro", "Margem de caixa apertada", `O saldo representa só ${((f.saldo / f.receita_total) * 100).toFixed(1)}% da receita.`, "Acompanhar despesas fixas e precificação.");
    if (f.pagar_vencido > 0) add("critico", "Financeiro", "Contas a pagar vencidas", `${fmt(f.pagar_vencido)} em despesas deste período já venceram e não foram pagas (risco de multa e juros).`, "Pagar ou renegociar as contas vencidas.");
    if (f.receber_vencido > 0) add(f.receita_total > 0 && f.receber_vencido / f.receita_total > 0.15 ? "critico" : "importante", "Financeiro", "Recebíveis em atraso", `${fmt(f.receber_vencido)} a receber estão vencidos.`, "Cobrar os clientes em atraso.");
    if (f.despesas_abertas > f.receber_aberto + f.saldo && f.despesas_abertas > 0) add("importante", "Caixa", "Despesas abertas maiores que o caixa previsto", `Há ${fmt(f.despesas_abertas)} a pagar contra ${fmt(f.receber_aberto)} a receber e saldo de ${fmt(f.saldo)}.`, "Planejar o fluxo de caixa antes dos vencimentos.");
    if (fa && fa.despesas_pagas > 0) {
      const g = pct(f.despesas_pagas, fa.despesas_pagas);
      if (g !== null && g > 30) add("importante", "Financeiro", "Despesas cresceram forte", `Despesas pagas subiram ${g.toFixed(0)}% em relação ao período anterior (${fmt(fa.despesas_pagas)} → ${fmt(f.despesas_pagas)}).`, "Identificar as categorias que mais cresceram.");
    }
    const maior = d.despesas_categorias?.[0];
    if (maior && f.despesas_pagas + f.despesas_abertas > 0 && maior.total / (f.despesas_pagas + f.despesas_abertas) > 0.5) add("atencao", "Financeiro", "Despesa concentrada em uma categoria", `"${maior.categoria}" responde por mais da metade das despesas (${fmt(maior.total)}).`, "Avaliar dependência e alternativas.");
  }
  if (v) {
    if (va && va.receita_bruta > 0) {
      const g = pct(v.receita_bruta, va.receita_bruta);
      if (g !== null && g <= -20) add(g <= -40 ? "critico" : "importante", "Vendas", "Queda de vendas", `A receita caiu ${Math.abs(g).toFixed(0)}% frente ao período anterior (${fmt(va.receita_bruta)} → ${fmt(v.receita_bruta)}).`, "Investigar canais, estoque e campanhas do período.");
    }
    if (v.pedidos > 0 && v.cancelados / v.pedidos > 0.1) add("importante", "Vendas", "Cancelamentos acima de 10%", `${v.cancelados} de ${v.pedidos} pedidos foram cancelados (${((v.cancelados / v.pedidos) * 100).toFixed(0)}%).`, "Ver os motivos de cancelamento.");
    if (v.pedidos > 0 && v.pendentes / v.pedidos > 0.3) add("atencao", "Vendas", "Muitos pedidos pendentes de pagamento", `${v.pendentes} pedidos ainda estão pendentes.`, "Acompanhar cobranças e prazos de pagamento.");
    if (v.pedidos === 0) add("atencao", "Vendas", "Nenhum pedido no período", "Não há pedidos registrados nessas datas.", "Confirmar se as vendas estão sendo lançadas no sistema.");
  }
  const topo = d.top_produtos?.[0];
  if (topo && v?.receita_bruta > 0 && topo.receita / v.receita_bruta > 0.5) add("atencao", "Vendas", "Dependência de um único produto", `"${topo.nome}" gerou ${((topo.receita / v.receita_bruta) * 100).toFixed(0)}% da receita.`, "Diversificar o mix de produtos.");
  (d.top_produtos || []).filter(p => p.estoque <= 10).forEach(p =>
    add(p.estoque === 0 ? "critico" : "importante", "Estoque", p.estoque === 0 ? `Produto campeão sem estoque: ${p.nome}` : `Produto campeão com estoque baixo: ${p.nome}`, `Está entre os mais vendidos e restam ${p.estoque} unidade(s).`, "Repor com urgência para não perder vendas."));
  if (d.estoque?.zerados > 0) add("importante", "Estoque", "Produtos ativos zerados", `${d.estoque.zerados} produto(s) ativo(s) estão com estoque zero.`, "Repor ou desativar os itens.");
  if (d.estoque?.baixos > 0) add("atencao", "Estoque", "Produtos com estoque baixo", `${d.estoque.baixos} produto(s) com 10 unidades ou menos.`, "Programar compras.");
  const l = d.logistica;
  if (l) {
    if (l.extraviados > 0) add("critico", "Logística", "Envios extraviados", `${l.extraviados} envio(s) extraviado(s) no período.`, "Abrir reclamação com a transportadora e reenviar.");
    if (l.atrasados > 0) add("importante", "Logística", "Envios atrasados", `${l.atrasados} envio(s) passaram da data prevista.`, "Contatar a transportadora e avisar os clientes.");
    if (l.envios > 0 && l.devolvidos / l.envios > 0.08) add("atencao", "Logística", "Devoluções elevadas", `${l.devolvidos} de ${l.envios} envios foram devolvidos.`, "Revisar endereços e embalagem.");
  }
  const s = d.sac;
  if (s) {
    if (s.sem_resolver_ha_mais_de_3_dias > 0) add(s.sem_resolver_ha_mais_de_3_dias >= 10 ? "critico" : "importante", "SAC", "Tickets parados", `${s.sem_resolver_ha_mais_de_3_dias} ticket(s) abertos há mais de 3 dias.`, "Priorizar a fila de atendimento.");
    if (s.abertos_no_periodo > 0 && s.prioridade_alta / s.abertos_no_periodo > 0.4) add("atencao", "SAC", "Muitos tickets de prioridade alta", `${s.prioridade_alta} de ${s.abertos_no_periodo} tickets são prioridade alta/urgente.`, "Verificar causa raiz dos problemas.");
  }
  const c = d.crm;
  if (c) {
    if (c.tarefas_vencidas > 0) add("atencao", "CRM", "Tarefas de CRM vencidas", `${c.tarefas_vencidas} tarefa(s) passaram do prazo.`, "Atualizar ou concluir as tarefas.");
    if (c.perdidos > c.ganhos && c.perdidos >= 3) add("atencao", "CRM", "Mais oportunidades perdidas que ganhas", `${c.perdidos} perdidas contra ${c.ganhos} ganhas no período.`, "Revisar os motivos de perda.");
  }
  const fc = d.fechamento;
  if (fc?.sem_fechamento?.length) add(d.periodo.tipo === "quinzenal" ? "atencao" : "importante", "Fechamento", "Meses sem fechamento de caixa", `Sem fechamento: ${fc.sem_fechamento.join(", ")}.`, "Pedir à Aria o fechamento do mês (com PIN) após resolver as pendências.");

  const ordem = { critico: 0, importante: 1, atencao: 2 };
  return a.sort((x, y) => ordem[x.severidade] - ordem[y.severidade]);
}

function nivelGeral(alertas) {
  if (alertas.some(x => x.severidade === "critico")) return "alto";
  if (alertas.some(x => x.severidade === "importante")) return "medio";
  return "baixo";
}

function resumoEmTexto(d) {
  const p = [];
  if (d.vendas) p.push(`No período foram ${d.vendas.pedidos} pedido(s), com receita de ${fmt(d.vendas.receita_bruta)} e ticket médio de ${fmt(d.vendas.ticket_medio)}${d.comparativo?.receita_pct != null ? ` (${d.comparativo.receita_pct >= 0 ? "+" : ""}${d.comparativo.receita_pct.toFixed(1)}% frente ao período anterior)` : ""}.`);
  if (d.financeiro) p.push(`No financeiro, receitas de ${fmt(d.financeiro.receita_total)} contra despesas pagas de ${fmt(d.financeiro.despesas_pagas)}, saldo de ${fmt(d.financeiro.saldo)}.`);
  const crit = d.alertas.filter(x => x.severidade === "critico").length;
  p.push(d.alertas.length ? `Foram identificados ${d.alertas.length} alerta(s), sendo ${crit} crítico(s). Nível de risco geral: ${d.nivel_risco}.` : "Nenhum alerta de risco foi identificado com base nos dados disponíveis.");
  return p.join(" ");
}

// ── Principal ────────────────────────────────────────────────────────────────
async function gerar(tenantId, { tipo, ref, quinzena, comAnalise = false } = {}) {
  const periodo = calcularPeriodo(tipo, ref, quinzena);
  const ind = [];
  const t = tenantId, { inicio, fim } = periodo, ant = periodo.anterior;

  const [vendas, vendas_anterior, financeiro, financeiro_anterior, despesas_categorias, top_produtos, estoque, clientes, logistica, sac, crm, fechamento, serie] =
    await Promise.all([
      secao("Vendas", () => vendasPeriodo(t, inicio, fim), ind),
      secao("Vendas anterior", () => vendasPeriodo(t, ant.inicio, ant.fim), ind),
      secao("Financeiro", () => financeiroPeriodo(t, inicio, fim), ind),
      secao("Financeiro anterior", () => financeiroPeriodo(t, ant.inicio, ant.fim), ind),
      secao("Despesas por categoria", () => despesasPorCategoria(t, inicio, fim), ind),
      secao("Produtos", () => topProdutos(t, inicio, fim), ind),
      secao("Estoque", () => estoqueAtual(t), ind),
      secao("Clientes", () => clientesPeriodo(t, inicio, fim), ind),
      secao("Logística", () => logisticaPeriodo(t, inicio, fim), ind),
      secao("SAC", () => sacPeriodo(t, inicio, fim), ind),
      secao("CRM", () => crmPeriodo(t, inicio, fim), ind),
      secao("Fechamento", () => periodo.tipo === "quinzenal" ? null : mesesSemFechamento(t, periodo), ind),
      secao("Série mensal", () => periodo.tipo === "anual" ? serieMensal(t, Number(inicio.slice(0, 4))) : null, ind),
    ]);

  const dados = { periodo, vendas, vendas_anterior, financeiro, financeiro_anterior, despesas_categorias, top_produtos, estoque, clientes, logistica, sac, crm, fechamento, serie_mensal: serie };
  dados.comparativo = {
    receita_pct: vendas && vendas_anterior ? pct(vendas.receita_bruta, vendas_anterior.receita_bruta) : null,
    pedidos_pct: vendas && vendas_anterior ? pct(vendas.pedidos, vendas_anterior.pedidos) : null,
    despesas_pct: financeiro && financeiro_anterior ? pct(financeiro.despesas_pagas, financeiro_anterior.despesas_pagas) : null,
    saldo_anterior: financeiro_anterior?.saldo ?? null,
  };
  dados.alertas = gerarAlertas(dados);
  dados.nivel_risco = nivelGeral(dados.alertas);
  dados.indisponiveis = ind;
  dados.gerado_em = new Date().toISOString();
  dados.resumo = resumoEmTexto(dados);
  dados.analise = null;

  if (comAnalise) {
    try {
      const gemini = require("./geminiService");
      if (gemini.iaDisponivel()) {
        const base = JSON.stringify({ periodo: periodo.titulo, vendas, financeiro, comparativo: dados.comparativo, top_produtos, estoque, alertas: dados.alertas.map(x => `${x.severidade}: ${x.titulo} — ${x.detalhe}`) });
        dados.analise = await gemini.chamarGemini(
          `Você é a Aria, assistente executiva. Escreva em português, em no máximo 8 linhas, uma análise executiva do relatório abaixo: o que foi bem, o que preocupa e as 3 ações prioritárias. Use SOMENTE os números fornecidos, não invente nada.\n\n${base}`);
      }
    } catch { /* a análise é opcional; o relatório já está completo */ }
  }
  return dados;
}

module.exports = { gerar, calcularPeriodo, gerarAlertas, nivelGeral, TIPOS };
