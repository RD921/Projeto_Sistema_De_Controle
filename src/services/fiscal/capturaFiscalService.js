// Captura automática de notas do governo (NF-e, CT-e, NFS-e) com o certificado A1 já cadastrado.
// - consulta só os serviços oficiais, respeitando os intervalos exigidos (evita bloqueio do CNPJ);
// - NF-e de compra com XML completo vira PROPOSTA da ARIA (entra no estoque só com o PIN);
// - NF-e só com resumo recebe a "Ciência da Operação" (se ligado) e o XML completo vem na consulta seguinte;
// - CT-e e NFS-e são guardados e avisados (não mexem em estoque).
const pool = require("../../config/db");
const { garantirEsquema } = require("../conexoesSchema");
const { descriptografarSenha } = require("../certificadoDigitalService");
const sefaz = require("./sefazClient");
const { tag } = sefaz;

const ESPERA_NFE_MIN = 62;            // regra do governo: 1 h sem documentos novos
const MAX_CONSULTAS_CICLO = 20;       // NF-e / CT-e encadeadas por rodada
const MAX_CONSULTAS_NFSE = 50;
const MAX_PROPOSTAS_CICLO = 20;
const TRABALHANDO = new Set();

const UF_CODIGO = { RO: 11, AC: 12, AM: 13, RR: 14, PA: 15, AP: 16, TO: 17, MA: 21, PI: 22, CE: 23, RN: 24, PB: 25, PE: 26, AL: 27, SE: 28, BA: 29, MG: 31, ES: 32, RJ: 33, SP: 35, PR: 41, SC: 42, RS: 43, MS: 50, MT: 51, GO: 52, DF: 53 };

const maisMinutos = (min, base = new Date()) => new Date(base.getTime() + min * 60000);
const sqlData = (d) => (d ? new Date(d).toISOString().slice(0, 19).replace("T", " ") : null);
const dataOuNull = (s) => { const d = s ? new Date(s) : null; return d && !isNaN(d) ? d : null; };

// ── configuração ─────────────────────────────────────────────────────────────
async function lerConfig(tenantId) {
  await garantirEsquema();
  const [[c]] = await pool.query("SELECT * FROM fiscal_captura WHERE tenant_id = ?", [tenantId]);
  if (c) return c;
  const [[f]] = await pool.query("SELECT cnpj, estado FROM company_fiscal_data WHERE tenant_id = ?", [tenantId]).catch(() => [[null]]);
  const desde = sqlData(maisMinutos(-30 * 24 * 60)).slice(0, 10);
  await pool.query(
    "INSERT INTO fiscal_captura (tenant_id, cnpj, uf_codigo, propostas_desde) VALUES (?,?,?,?)",
    [tenantId, f?.cnpj ? sefaz.soloDigitos(f.cnpj) || null : null, f?.estado ? (UF_CODIGO[String(f.estado).toUpperCase()] || null) : null, desde]);
  const [[novo]] = await pool.query("SELECT * FROM fiscal_captura WHERE tenant_id = ?", [tenantId]);
  return novo;
}

async function salvarConfig(tenantId, dados) {
  await lerConfig(tenantId);
  const campos = []; const vals = [];
  const bool = (v) => (v ? 1 : 0);
  if (dados.ativo !== undefined) { campos.push("ativo = ?"); vals.push(bool(dados.ativo)); }
  if (dados.ambiente !== undefined) { campos.push("ambiente = ?"); vals.push(Number(dados.ambiente) === 2 ? 2 : 1); }
  if (dados.captura_nfe !== undefined) { campos.push("captura_nfe = ?"); vals.push(bool(dados.captura_nfe)); }
  if (dados.captura_cte !== undefined) { campos.push("captura_cte = ?"); vals.push(bool(dados.captura_cte)); }
  if (dados.captura_nfse !== undefined) { campos.push("captura_nfse = ?"); vals.push(bool(dados.captura_nfse)); }
  if (dados.ciencia_auto !== undefined) { campos.push("ciencia_auto = ?"); vals.push(bool(dados.ciencia_auto)); }
  if (dados.uf) {
    const cod = UF_CODIGO[String(dados.uf).toUpperCase()] || (Object.values(UF_CODIGO).includes(Number(dados.uf)) ? Number(dados.uf) : null);
    if (!cod) throw Object.assign(new Error("UF inválida."), { status: 400 });
    campos.push("uf_codigo = ?"); vals.push(cod);
  }
  if (dados.cnpj !== undefined) {
    const c = sefaz.soloDigitos(dados.cnpj);
    if (c && c.length !== 14) throw Object.assign(new Error("CNPJ deve ter 14 dígitos."), { status: 400 });
    campos.push("cnpj = ?"); vals.push(c || null);
  }
  if (dados.propostas_desde !== undefined) {
    if (dados.propostas_desde && !/^\d{4}-\d{2}-\d{2}$/.test(dados.propostas_desde)) throw Object.assign(new Error("Data inválida (use AAAA-MM-DD)."), { status: 400 });
    campos.push("propostas_desde = ?"); vals.push(dados.propostas_desde || null);
  }
  if (campos.length) await pool.query(`UPDATE fiscal_captura SET ${campos.join(", ")} WHERE tenant_id = ?`, [...vals, tenantId]);
  return lerConfig(tenantId);
}

// ── certificado ──────────────────────────────────────────────────────────────
async function obterCertificado(tenantId) {
  const [[d]] = await pool.query(
    "SELECT certificado_arquivo, certificado_senha_criptografada, certificado_status FROM company_fiscal_data WHERE tenant_id = ?", [tenantId]);
  if (!d || !d.certificado_arquivo || !d.certificado_senha_criptografada) throw new Error("Nenhum certificado A1 cadastrado.");
  let cert;
  try { cert = sefaz.carregarCertificado(Buffer.from(d.certificado_arquivo), descriptografarSenha(Buffer.from(d.certificado_senha_criptografada))); }
  catch { throw new Error("Não consegui abrir o certificado (senha mudou ou JWT_SECRET diferente do usado no cadastro). Envie o certificado de novo."); }
  if (cert.validade < new Date()) throw new Error(`Certificado vencido em ${cert.validade.toISOString().slice(0, 10)}. Envie um certificado novo.`);
  return cert;
}

// ── persistência de documentos ───────────────────────────────────────────────
async function gravarDoc(tenantId, d) {
  const [r] = await pool.query(
    `INSERT INTO documentos_recebidos (tenant_id, tipo, chave, nsu, situacao, processamento, emitente, emitente_doc, numero, valor, emissao, xml)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
     ON DUPLICATE KEY UPDATE
       nsu = VALUES(nsu),
       xml = IF(VALUES(situacao) = 'completo', VALUES(xml), xml),
       emitente = COALESCE(VALUES(emitente), emitente), emitente_doc = COALESCE(VALUES(emitente_doc), emitente_doc),
       numero = COALESCE(VALUES(numero), numero), valor = COALESCE(VALUES(valor), valor), emissao = COALESCE(VALUES(emissao), emissao),
       processamento = IF(situacao = 'resumo' AND VALUES(situacao) = 'completo', VALUES(processamento), processamento),
       situacao = IF(VALUES(situacao) = 'completo', 'completo', situacao)`,
    [tenantId, d.tipo, d.chave, d.nsu || null, d.situacao, d.processamento || "novo", (d.emitente || "").slice(0, 200) || null, d.emitente_doc || null,
      d.numero || null, d.valor ?? null, sqlData(d.emissao), d.xml || null]);
  return r.affectedRows === 1; // 1 = inserido; 2 = atualizado
}

function resumoNFe(xml) {
  return {
    chave: tag(xml, "chNFe"), emitente: tag(xml, "xNome"), emitente_doc: tag(xml, "CNPJ") || tag(xml, "CPF"),
    valor: Number(tag(xml, "vNF")) || null, emissao: dataOuNull(tag(xml, "dhEmi")),
  };
}
function dadosProcNFe(xml) {
  const emit = tag(xml, "emit") || "";
  return {
    chave: (xml.match(/<infNFe[^>]*\sId="NFe(\d{44})"/i) || [])[1] || tag(xml, "chNFe"),
    emitente: tag(emit, "xNome"), emitente_doc: tag(emit, "CNPJ") || tag(emit, "CPF"),
    numero: tag(tag(xml, "ide") || "", "nNF"), valor: Number(tag(tag(xml, "ICMSTot") || "", "vNF")) || null,
    emissao: dataOuNull(tag(tag(xml, "ide") || "", "dhEmi")),
  };
}
function dadosCTe(xml) {
  const emit = tag(xml, "emit") || "";
  return {
    chave: (xml.match(/<infCte[^>]*\sId="CTe(\d{44})"/i) || [])[1] || tag(xml, "chCTe"),
    emitente: tag(emit, "xNome"), emitente_doc: tag(emit, "CNPJ"), numero: tag(tag(xml, "ide") || "", "nCT"),
    valor: Number(tag(tag(xml, "vPrest") || "", "vTPrest")) || null, emissao: dataOuNull(tag(tag(xml, "ide") || "", "dhEmi")),
  };
}
function dadosNFSe(xml, chaveApi) {
  const emit = tag(xml, "emit") || tag(xml, "prest") || "";
  const chave = chaveApi || (xml.match(/Id="NFS(\d{40,50})"/i) || [])[1] || tag(xml, "nNFSe");
  return {
    chave, emitente: tag(emit, "xNome"), emitente_doc: tag(emit, "CNPJ") || tag(emit, "CPF"), numero: tag(xml, "nNFSe"),
    valor: Number(tag(tag(xml, "valores") || "", "vLiq")) || Number(tag(xml, "vServ")) || null,
    emissao: dataOuNull(tag(xml, "dhProc") || tag(xml, "dhEmi")),
  };
}

// ── NF-e e CT-e (Distribuição DF-e) ──────────────────────────────────────────
async function consultarDistribuicao(tipo, tenantId, cfg, cert, agent, cnpj, resultado) {
  const col = tipo === "nfe" ? "nfe" : "cte";
  let ult = cfg[`nsu_${col}`] || "0";
  for (let i = 0; i < MAX_CONSULTAS_CICLO; i++) {
    const r = await sefaz.distribuicao(tipo, { agent, cnpj, ambiente: cfg.ambiente, ufCodigo: cfg.uf_codigo, ultNSU: ult });
    if (r.ultNSU && Number(r.ultNSU) > Number(ult)) ult = r.ultNSU.replace(/^0+(?=\d)/, "");
    const define = async (min, status, extra = "") => {
      await pool.query(`UPDATE fiscal_captura SET prox_${col} = ?, status_${col} = ?, nsu_${col} = ?${extra} WHERE tenant_id = ?`, [sqlData(maisMinutos(min)), String(status).slice(0, 250), ult, tenantId]);
    };
    if (r.cStat === 656) { await define(ESPERA_NFE_MIN, "Consulta bloqueada pelo governo por excesso de consultas (cStat 656). Nova tentativa em 1 hora."); return; }
    if (r.cStat === 108) { await define(5, "Serviço do governo paralisado. Nova tentativa em 5 min."); return; }
    if (r.cStat === 109) { await define(20, "Serviço do governo fora do ar. Nova tentativa em 20 min."); return; }
    if (r.cStat === 137) { await define(ESPERA_NFE_MIN, "Em dia. Nenhum documento novo."); return; }
    if (r.cStat !== 138) { await define(60, `Governo respondeu ${r.cStat}: ${r.xMotivo || ""}`); return; }
    for (const doc of r.docs) {
      if (!doc.xml) continue;
      await tratarDocDist(tipo, tenantId, doc, resultado);
    }
    // o cursor só avança depois de gravar o lote
    if (Number(r.ultNSU) >= Number(r.maxNSU)) { await define(ESPERA_NFE_MIN, `Em dia (NSU ${ult}).`); return; }
    await pool.query(`UPDATE fiscal_captura SET nsu_${col} = ? WHERE tenant_id = ?`, [ult, tenantId]);
  }
  await pool.query(`UPDATE fiscal_captura SET prox_${col} = ?, status_${col} = ? WHERE tenant_id = ?`, [sqlData(maisMinutos(1)), "Baixando em partes…", tenantId]);
}

async function tratarDocDist(tipo, tenantId, doc, resultado) {
  const schema = doc.schema || "";
  if (tipo === "nfe") {
    if (/^resNFe/i.test(schema)) {
      const d = resumoNFe(doc.xml); if (!d.chave) return;
      const novo = await gravarDoc(tenantId, { tipo: "nfe", nsu: doc.nsu, situacao: "resumo", processamento: "novo", ...d, xml: null });
      if (novo) resultado.resumos++;
    } else if (/^procNFe/i.test(schema)) {
      const d = dadosProcNFe(doc.xml); if (!d.chave) return;
      await gravarDoc(tenantId, { tipo: "nfe", nsu: doc.nsu, situacao: "completo", processamento: "novo", ...d, xml: doc.xml });
      resultado.completas++;
    }
  } else if (/^procCTe/i.test(schema)) {
    const d = dadosCTe(doc.xml); if (!d.chave) return;
    const novo = await gravarDoc(tenantId, { tipo: "cte", nsu: doc.nsu, situacao: "completo", processamento: "informativo", ...d, xml: doc.xml });
    if (novo) resultado.cte.push(d);
  }
}

// ── NFS-e nacional (ADN) ─────────────────────────────────────────────────────
async function consultarNFSe(tenantId, cfg, agent, resultado) {
  let ult = Number(cfg.nsu_nfse) || 0;
  for (let i = 0; i < MAX_CONSULTAS_NFSE; i++) {
    const r = await sefaz.adnConsultar({ agent, ambiente: cfg.ambiente, nsu: ult + 1 });
    const define = (min, status) => pool.query("UPDATE fiscal_captura SET prox_nfse = ?, status_nfse = ?, nsu_nfse = ? WHERE tenant_id = ?", [sqlData(maisMinutos(min)), String(status).slice(0, 250), String(ult), tenantId]);
    if (r.status === "limite") return define(Math.ceil((r.espera || 3600) / 60), "Limite de consultas do ADN. Aguardando liberar.");
    if (r.status === "erro") return define(10, `ADN: ${r.mensagem || "erro"}`);
    if (r.status === "vazio") return define(60, "Em dia. Nenhuma NFS-e nova.");
    for (const doc of r.docs) {
      if (!doc.xml || /EVENTO/i.test(doc.tipo || "")) continue;
      const d = dadosNFSe(doc.xml, doc.chave); if (!d.chave) continue;
      const novo = await gravarDoc(tenantId, { tipo: "nfse", nsu: doc.nsu, situacao: "completo", processamento: "informativo", ...d, xml: doc.xml });
      if (novo) resultado.nfse.push(d);
    }
    if (!r.docs.length || Number(r.ultNSU) <= ult) return define(60, "Em dia.");
    ult = Number(r.ultNSU);
    await pool.query("UPDATE fiscal_captura SET nsu_nfse = ? WHERE tenant_id = ?", [String(ult), tenantId]);
  }
  await pool.query("UPDATE fiscal_captura SET prox_nfse = ?, status_nfse = ? WHERE tenant_id = ?", [sqlData(maisMinutos(1)), "Baixando em partes…", tenantId]);
}

// ── Ciência da Operação ──────────────────────────────────────────────────────
async function enviarCiencias(tenantId, cfg, cert, agent, cnpj, resultado) {
  if (!cfg.ciencia_auto) return;
  const desde = cfg.propostas_desde ? new Date(cfg.propostas_desde) : new Date(0);
  const [pend] = await pool.query(
    `SELECT id, chave FROM documentos_recebidos WHERE tenant_id = ? AND tipo = 'nfe' AND situacao = 'resumo' AND ciencia_em IS NULL
       AND (emissao IS NULL OR emissao >= ?) ORDER BY id LIMIT 50`, [tenantId, sqlData(desde)]);
  for (const p of pend) {
    try {
      const r = await sefaz.enviarCiencia({ agent, cert, cnpj, chave: p.chave, ambiente: cfg.ambiente });
      if (r.ok) { await pool.query("UPDATE documentos_recebidos SET ciencia_em = NOW() WHERE id = ?", [p.id]); resultado.ciencias++; }
      else resultado.avisos.push(`Ciência da nota ${p.chave.slice(-9)} recusada: ${r.cStat} ${r.xMotivo || ""}`);
    } catch (e) { resultado.avisos.push(`Ciência: ${e.message}`); break; }
  }
}

// ── Propostas da ARIA ────────────────────────────────────────────────────────
async function adminDaEmpresa(tenantId) {
  const [[u]] = await pool.query("SELECT id FROM users WHERE tenant_id = ? AND role = 'admin' ORDER BY id LIMIT 1", [tenantId]);
  return u?.id || null;
}

async function gerarPropostas(tenantId, limite = MAX_PROPOSTAS_CICLO) {
  const cfg = await lerConfig(tenantId);
  const cnpjProprio = sefaz.soloDigitos(cfg.cnpj);
  const desde = cfg.propostas_desde ? new Date(cfg.propostas_desde) : new Date(0);
  const [docs] = await pool.query(
    "SELECT * FROM documentos_recebidos WHERE tenant_id = ? AND tipo = 'nfe' AND situacao = 'completo' AND processamento = 'novo' ORDER BY emissao, id", [tenantId]);
  const notas = require("../ai/notaFiscalService");
  const { criarProposta } = require("../ai/businessTools");
  const hist = require("../ai/ariaHistorico");
  const adminId = await adminDaEmpresa(tenantId);
  let feitas = 0;
  for (const d of docs) {
    if (cnpjProprio && sefaz.soloDigitos(d.emitente_doc) === cnpjProprio) { await pool.query("UPDATE documentos_recebidos SET processamento = 'informativo' WHERE id = ?", [d.id]); continue; }
    if (d.emissao && new Date(d.emissao) < desde) { await pool.query("UPDATE documentos_recebidos SET processamento = 'arquivado' WHERE id = ?", [d.id]); continue; }
    if (!adminId || feitas >= limite) continue;
    const r = await proporDoc(tenantId, adminId, d, notas, criarProposta, hist);
    if (r) feitas++;
  }
  return feitas;
}

async function proporDoc(tenantId, adminId, d, notas, criarProposta, hist) {
  const nota = notas.lerXML(d.xml);
  nota.origem = "xml";
  const r = await notas.montarProposta(tenantId, adminId, nota, criarProposta, { nome: `NF-e ${d.numero || ""} (captura automática)`.trim() });
  if (r.proposta) {
    await pool.query("UPDATE documentos_recebidos SET processamento = 'proposta', proposta_id = ? WHERE id = ?", [r.proposta.proposta_id, d.id]);
    await hist.notificar(tenantId, adminId, `📥 Nota de compra recebida automaticamente do governo (${d.emitente || "fornecedor"}, nº ${d.numero || "—"}).\n\n${r.texto}`,
      { proposta_id: r.proposta.proposta_id, tipo: r.proposta.tipo, resumo: r.proposta.resumo, analise_impacto: r.proposta.analise_impacto, nivel_risco: r.proposta.nivel_risco });
    return true;
  }
  await pool.query("UPDATE documentos_recebidos SET processamento = ? WHERE id = ?", [nota.itens.length ? "arquivado" : "sem_itens", d.id]);
  return false;
}

// Proposta manual de uma nota que ficou arquivada (anterior à data de corte) ou sem itens.
async function proporPorId(tenantId, docId) {
  const [[d]] = await pool.query("SELECT * FROM documentos_recebidos WHERE id = ? AND tenant_id = ?", [docId, tenantId]);
  if (!d) throw Object.assign(new Error("Documento não encontrado."), { status: 404 });
  if (d.tipo !== "nfe" || d.situacao !== "completo" || !d.xml) throw Object.assign(new Error("Só dá para gerar proposta de NF-e com XML completo."), { status: 400 });
  if (d.processamento === "proposta") throw Object.assign(new Error("Esta nota já tem proposta."), { status: 409 });
  const adminId = await adminDaEmpresa(tenantId);
  if (!adminId) throw Object.assign(new Error("A empresa não tem administrador para receber a proposta."), { status: 400 });
  const ok = await proporDoc(tenantId, adminId, d, require("../ai/notaFiscalService"), require("../ai/businessTools").criarProposta, require("../ai/ariaHistorico"));
  if (!ok) throw Object.assign(new Error("Não saiu proposta: a nota não tem produtos legíveis ou já foi lançada."), { status: 422 });
  return true;
}

// ── execução por empresa ─────────────────────────────────────────────────────
async function executarEmpresa(tenantId, { forcar = false } = {}) {
  if (TRABALHANDO.has(tenantId)) return { ocupado: true };
  TRABALHANDO.add(tenantId);
  const resultado = { resumos: 0, completas: 0, cte: [], nfse: [], ciencias: 0, propostas: 0, avisos: [] };
  try {
    const cfg = await lerConfig(tenantId);
    if (!cfg.ativo) return { inativo: true };
    let cert;
    try { cert = await obterCertificado(tenantId); }
    catch (e) {
      const msg = e.message.slice(0, 250); const volta = sqlData(maisMinutos(60));
      await pool.query("UPDATE fiscal_captura SET status_nfe = ?, status_cte = ?, status_nfse = ?, prox_nfe = ?, prox_cte = ?, prox_nfse = ?, ultima_execucao = NOW() WHERE tenant_id = ?", [msg, msg, msg, volta, volta, volta, tenantId]);
      return { erro: msg };
    }
    const cnpj = sefaz.soloDigitos(cfg.cnpj) || cert.cnpj;
    if (!cnpj) { const m = "Não achei o CNPJ da empresa (informe-o nas configurações da captura)."; await pool.query("UPDATE fiscal_captura SET status_nfe = ? WHERE tenant_id = ?", [m, tenantId]); return { erro: m }; }
    if (!cfg.uf_codigo) { const m = "Informe a UF da empresa nas configurações da captura."; await pool.query("UPDATE fiscal_captura SET status_nfe = ? WHERE tenant_id = ?", [m, tenantId]); return { erro: m }; }
    const agent = sefaz.criarAgent(cert);
    const agora = new Date();
    const vence = (c) => !cfg[`prox_${c}`] || new Date(cfg[`prox_${c}`]) <= agora;

    const tentar = async (nome, fn) => { try { await fn(); } catch (e) { const m = e.message.slice(0, 250); await pool.query(`UPDATE fiscal_captura SET prox_${nome} = ?, status_${nome} = ? WHERE tenant_id = ?`, [sqlData(maisMinutos(30)), m, tenantId]); resultado.avisos.push(`${nome.toUpperCase()}: ${m}`); } };
    if (cfg.captura_nfe && vence("nfe")) await tentar("nfe", () => consultarDistribuicao("nfe", tenantId, cfg, cert, agent, cnpj, resultado));
    if (cfg.captura_cte && vence("cte")) await tentar("cte", () => consultarDistribuicao("cte", tenantId, cfg, cert, agent, cnpj, resultado));
    if (cfg.captura_nfse && vence("nfse")) await tentar("nfse", () => consultarNFSe(tenantId, cfg, agent, resultado));

    // Ciência vale também para resumos recebidos em rodadas anteriores
    try { await enviarCiencias(tenantId, await lerConfig(tenantId), cert, agent, cnpj, resultado); } catch (e) { resultado.avisos.push(e.message); }
    try { resultado.propostas = await gerarPropostas(tenantId); } catch (e) { resultado.avisos.push(`Propostas: ${e.message}`); }
    await avisarInformativos(tenantId, cfg, resultado);
    await pool.query("UPDATE fiscal_captura SET ultima_execucao = NOW() WHERE tenant_id = ?", [tenantId]);
    return resultado;
  } finally { TRABALHANDO.delete(tenantId); }
}

async function avisarInformativos(tenantId, cfg, r) {
  const desde = cfg.propostas_desde ? new Date(cfg.propostas_desde) : new Date(0);
  const recentes = (l) => l.filter(d => !d.emissao || d.emissao >= desde);
  const cte = recentes(r.cte); const nfse = recentes(r.nfse);
  if (!cte.length && !nfse.length) return;
  const adminId = await adminDaEmpresa(tenantId); if (!adminId) return;
  const brl = (v) => (v == null ? "" : ` · R$ ${Number(v).toFixed(2).replace(".", ",")}`);
  const linhas = [...cte.slice(0, 8).map(d => `• CT-e ${d.numero || ""} — ${d.emitente || "transportadora"}${brl(d.valor)}`), ...nfse.slice(0, 8).map(d => `• NFS-e ${d.numero || ""} — ${d.emitente || "prestador"}${brl(d.valor)}`)];
  const extra = cte.length + nfse.length - linhas.length;
  await require("../ai/ariaHistorico").notificar(tenantId, adminId,
    `📥 Recebi do governo ${cte.length ? `${cte.length} CT-e (frete)` : ""}${cte.length && nfse.length ? " e " : ""}${nfse.length ? `${nfse.length} NFS-e (serviços)` : ""}.\n\n${linhas.join("\n")}${extra > 0 ? `\n…e mais ${extra}.` : ""}\n\nEstão guardadas em Conexões > Notas fiscais. Esses documentos não mexem no estoque.`, null);
}

// ── agendador ────────────────────────────────────────────────────────────────
let timer = null;
function iniciar() {
  const min = Number(process.env.CAPTURA_FISCAL_INTERVALO_MIN);
  if (min === 0 || timer) return;
  const ciclo = async () => {
    try {
      await garantirEsquema();
      const [ts] = await pool.query("SELECT tenant_id FROM fiscal_captura WHERE ativo = 1");
      for (const t of ts) { try { await executarEmpresa(t.tenant_id); } catch (e) { console.error("[CAPTURA FISCAL]", t.tenant_id, e.message); } }
    } catch (e) { console.error("[CAPTURA FISCAL]", e.message); }
  };
  timer = setInterval(ciclo, (min > 0 ? min : 3) * 60000);
  if (timer.unref) timer.unref();
  setTimeout(ciclo, 20000).unref?.();
}

module.exports = { lerConfig, salvarConfig, executarEmpresa, gerarPropostas, proporPorId, obterCertificado, iniciar, UF_CODIGO };
