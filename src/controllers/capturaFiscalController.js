const pool = require("../config/db");
const svc = require("../services/fiscal/capturaFiscalService");
const { registrar } = require("../services/auditoriaService");

const erro = (res, e, msg) => res.status(e.status || 500).json({ error: e.status ? e.message : msg, details: e.status ? undefined : e.message });

exports.obter = async (req, res) => {
  try {
    const cfg = await svc.lerConfig(req.tenant_id);
    let certificado = { configurado: false };
    try {
      const c = await svc.obterCertificado(req.tenant_id);
      certificado = { configurado: true, titular: c.titular, cnpj: c.cnpj, validade: c.validade, dias_para_vencer: Math.floor((c.validade - new Date()) / 86400000) };
    } catch (e) {
      const [[d]] = await pool.query("SELECT certificado_arquivo IS NOT NULL AS tem FROM company_fiscal_data WHERE tenant_id = ?", [req.tenant_id]);
      certificado = { configurado: !!(d && d.tem), problema: e.message };
    }
    const [cont] = await pool.query("SELECT tipo, COUNT(*) AS total FROM documentos_recebidos WHERE tenant_id = ? GROUP BY tipo", [req.tenant_id]);
    res.json({ config: cfg, certificado, totais: Object.fromEntries(cont.map(c => [c.tipo, c.total])) });
  } catch (e) { erro(res, e, "Erro ao carregar a captura automática"); }
};

exports.salvar = async (req, res) => {
  try {
    const cfg = await svc.salvarConfig(req.tenant_id, req.body || {});
    await registrar(req.tenant_id, req.user, "captura_fiscal_config", "fiscal_captura", null, `Captura automática ${cfg.ativo ? "ligada" : "desligada"}`);
    res.json(cfg);
  } catch (e) { erro(res, e, "Erro ao salvar"); }
};

exports.executar = async (req, res) => {
  try {
    const cfg = await svc.lerConfig(req.tenant_id);
    if (!cfg.ativo) return res.status(400).json({ error: "Ligue a captura automática primeiro." });
    setImmediate(() => svc.executarEmpresa(req.tenant_id).catch(e => console.error("[CAPTURA FISCAL]", e.message)));
    res.status(202).json({ message: "Consulta iniciada. As consultas ao governo seguem os intervalos exigidos; o que ainda não pode ser consultado aparece com o horário da próxima." });
  } catch (e) { erro(res, e, "Erro ao iniciar a consulta"); }
};

exports.documentos = async (req, res) => {
  try {
    const tipo = ["nfe", "cte", "nfse"].includes(req.query.tipo) ? req.query.tipo : null;
    const [rows] = await pool.query(
      `SELECT id, tipo, chave, situacao, processamento, emitente, emitente_doc, numero, valor, emissao, proposta_id, ciencia_em, created_at
         FROM documentos_recebidos WHERE tenant_id = ? ${tipo ? "AND tipo = ?" : ""} ORDER BY COALESCE(emissao, created_at) DESC, id DESC LIMIT 200`,
      tipo ? [req.tenant_id, tipo] : [req.tenant_id]);
    res.json(rows);
  } catch (e) { erro(res, e, "Erro ao listar documentos"); }
};

exports.xml = async (req, res) => {
  try {
    const [[d]] = await pool.query("SELECT chave, tipo, xml FROM documentos_recebidos WHERE id = ? AND tenant_id = ?", [req.params.id, req.tenant_id]);
    if (!d || !d.xml) return res.status(404).json({ error: "XML não disponível (só o resumo foi recebido)." });
    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${d.tipo}-${String(d.chave).replace(/\W/g, "")}.xml"`);
    res.send(d.xml);
  } catch (e) { erro(res, e, "Erro ao baixar o XML"); }
};

exports.proporNota = async (req, res) => {
  try { await svc.proporPorId(req.tenant_id, Number(req.params.id)); res.json({ message: "Proposta criada. Veja no chat da Aria e confirme com o PIN." }); }
  catch (e) { erro(res, e, "Erro ao gerar a proposta"); }
};
