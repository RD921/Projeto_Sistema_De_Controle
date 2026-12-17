// Cliente dos serviços oficiais do governo (NF-e e CT-e: Distribuição DF-e / SOAP; NFS-e: ADN nacional / REST).
// Todos usam o certificado digital A1 do contribuinte (TLS com certificado de cliente).
// Nenhum site do governo é "raspado": só as APIs oficiais.
const https = require("https");
const tls = require("tls");
const fs = require("fs");
const zlib = require("zlib");
const forge = require("node-forge");
const { SignedXml } = require("xml-crypto");

const TIMEOUT_MS = parseInt(process.env.SEFAZ_TIMEOUT_MS) || 60000;

// URLs oficiais. As variáveis de ambiente existem para testes (servidor simulado) e para o caso do governo mudar o endereço.
function urls(ambiente) {
  const prod = Number(ambiente) !== 2;
  return {
    nfeDist: process.env.SEFAZ_NFE_DIST_URL || (prod ? "https://www1.nfe.fazenda.gov.br/NFeDistribuicaoDFe/NFeDistribuicaoDFe.asmx" : "https://hom1.nfe.fazenda.gov.br/NFeDistribuicaoDFe/NFeDistribuicaoDFe.asmx"),
    nfeEvento: process.env.SEFAZ_NFE_EVENTO_URL || (prod ? "https://www.nfe.fazenda.gov.br/NFeRecepcaoEvento4/NFeRecepcaoEvento4.asmx" : "https://hom1.nfe.fazenda.gov.br/NFeRecepcaoEvento4/NFeRecepcaoEvento4.asmx"),
    cteDist: process.env.SEFAZ_CTE_DIST_URL || (prod ? "https://www1.cte.fazenda.gov.br/CTeDistribuicaoDFe/CTeDistribuicaoDFe.asmx" : "https://hom1.cte.fazenda.gov.br/CTeDistribuicaoDFe/CTeDistribuicaoDFe.asmx"),
    adn: (process.env.ADN_URL || (prod ? "https://adn.nfse.gov.br/contribuintes" : "https://adn.producaorestrita.nfse.gov.br/contribuintes")).replace(/\/$/, ""),
  };
}

// ── Certificado A1 (.pfx) ────────────────────────────────────────────────────
// Lê com node-forge (o OpenSSL 3 do Node recusa .pfx antigos com RC2) e devolve chave/certificado em PEM.
function carregarCertificado(pfxBuffer, senha) {
  const p12 = forge.pkcs12.pkcs12FromAsn1(forge.asn1.fromDer(pfxBuffer.toString("binary")), senha);
  const keyBags = p12.getBags({ bagType: forge.pki.oids.pkcs8ShroudedKeyBag })[forge.pki.oids.pkcs8ShroudedKeyBag]
    || p12.getBags({ bagType: forge.pki.oids.keyBag })[forge.pki.oids.keyBag] || [];
  const certBags = p12.getBags({ bagType: forge.pki.oids.certBag })[forge.pki.oids.certBag] || [];
  if (!keyBags.length || !certBags.length) throw new Error("O arquivo não contém chave privada e certificado.");
  const key = keyBags[0].key;
  // o certificado do titular é o que casa com a chave privada
  const pubN = key.n && key.n.toString(16);
  const cert = (certBags.find(b => b.cert.publicKey.n && b.cert.publicKey.n.toString(16) === pubN) || certBags[0]).cert;
  const cn = cert.subject.getField("CN")?.value || "";
  const cnpj = (cn.match(/(\d{14})\s*$/) || cn.match(/:(\d{14})/) || [])[1] || null;
  return {
    keyPem: forge.pki.privateKeyToPem(key),
    certPem: forge.pki.certificateToPem(cert),
    chainPem: certBags.map(b => forge.pki.certificateToPem(b.cert)).join(""),
    cnpj, titular: cn, validade: cert.validity.notAfter, inicio: cert.validity.notBefore,
  };
}

let caExtra = null;
function cadeiaConfiavel() {
  // Os servidores do governo usam a cadeia ICP-Brasil, que não vem no Node. Aponte SEFAZ_CA_FILE para um .pem com as raízes.
  const f = process.env.SEFAZ_CA_FILE;
  if (!f) return undefined;
  if (!caExtra) caExtra = tls.rootCertificates.concat(fs.readFileSync(f, "utf8"));
  return caExtra;
}

function criarAgent(cert) {
  return new https.Agent({ key: cert.keyPem, cert: cert.certPem, ca: cadeiaConfiavel(), keepAlive: false });
}

function requisicao(url, { method = "POST", headers = {}, body = null, agent }) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const req = https.request({ hostname: u.hostname, port: u.port || 443, path: u.pathname + u.search, method, headers, agent, timeout: TIMEOUT_MS }, (res) => {
      const partes = []; res.on("data", d => partes.push(d));
      res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, corpo: Buffer.concat(partes).toString("utf8") }));
    });
    req.on("timeout", () => req.destroy(new Error("O serviço do governo não respondeu a tempo.")));
    req.on("error", (e) => {
      if (/unable to verify|self.signed|UNABLE_TO_GET_ISSUER|certificate/i.test(e.message || e.code || ""))
        e = new Error("Não consegui confirmar a identidade do servidor do governo (cadeia ICP-Brasil). Defina SEFAZ_CA_FILE no .env com o arquivo .pem das raízes ICP-Brasil. Detalhe: " + e.message);
      reject(e);
    });
    if (body) req.write(body);
    req.end();
  });
}

// ── helpers XML ──────────────────────────────────────────────────────────────
const decodeXml = (s) => String(s).replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
function tag(bloco, nome) {
  const m = String(bloco || "").match(new RegExp(`<(?:\\w+:)?${nome}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:\\w+:)?${nome}>`, "i"));
  return m ? decodeXml(m[1].trim()) : null;
}
const soloDigitos = (s) => String(s || "").replace(/\D/g, "");
const nsu15 = (n) => String(n || "0").replace(/\D/g, "").padStart(15, "0").slice(-15);

function descompactar(b64) {
  return zlib.gunzipSync(Buffer.from(String(b64).replace(/\s+/g, ""), "base64")).toString("utf8");
}

function soap12(ns, operacao, elementoDados, conteudo) {
  return `<?xml version="1.0" encoding="utf-8"?><soap12:Envelope xmlns:soap12="http://www.w3.org/2003/05/soap-envelope"><soap12:Body><${operacao} xmlns="${ns}"><${elementoDados}>${conteudo}</${elementoDados}></${operacao}></soap12:Body></soap12:Envelope>`;
}

// ── Distribuição DF-e (NF-e e CT-e) ─────────────────────────────────────────
// Devolve { cStat, xMotivo, ultNSU, maxNSU, docs:[{nsu, schema, xml}] }
async function distribuicao(tipo, { agent, cnpj, ambiente, ufCodigo, ultNSU }) {
  const u = urls(ambiente);
  const nfe = tipo === "nfe";
  const ns = nfe ? "http://www.portalfiscal.inf.br/nfe/wsdl/NFeDistribuicaoDFe" : "http://www.portalfiscal.inf.br/cte/wsdl/CTeDistribuicaoDFe";
  const portal = nfe ? "http://www.portalfiscal.inf.br/nfe" : "http://www.portalfiscal.inf.br/cte";
  const dados = `<distDFeInt xmlns="${portal}" versao="${nfe ? "1.01" : "1.00"}"><tpAmb>${Number(ambiente) === 2 ? 2 : 1}</tpAmb><cUFAutor>${ufCodigo}</cUFAutor><CNPJ>${soloDigitos(cnpj)}</CNPJ><distNSU><ultNSU>${nsu15(ultNSU)}</ultNSU></distNSU></distDFeInt>`;
  const envelope = soap12(ns, nfe ? "nfeDistDFeInteresse" : "cteDistDFeInteresse", nfe ? "nfeDadosMsg" : "cteDadosMsg", dados);
  const r = await requisicao(nfe ? u.nfeDist : u.cteDist, { agent, body: envelope, headers: { "Content-Type": "application/soap+xml; charset=utf-8", "Content-Length": Buffer.byteLength(envelope) } });
  if (r.status >= 500 && !/cStat/.test(r.corpo)) throw new Error(`Serviço indisponível (HTTP ${r.status}).`);
  const ret = tag(r.corpo, "retDistDFeInt");
  if (!ret) {
    const falha = tag(r.corpo, "Text") || tag(r.corpo, "faultstring");
    throw new Error(falha ? `O governo recusou a consulta: ${falha}` : `Resposta inesperada do governo (HTTP ${r.status}).`);
  }
  const docs = [];
  for (const m of ret.matchAll(/<docZip\s([^>]*)>([\s\S]*?)<\/docZip>/gi)) {
    const nsu = (m[1].match(/NSU="(\d+)"/i) || [])[1]; const schema = (m[1].match(/schema="([^"]+)"/i) || [])[1] || "";
    try { docs.push({ nsu, schema, xml: descompactar(m[2]) }); } catch { docs.push({ nsu, schema, xml: null }); }
  }
  return { cStat: Number(tag(ret, "cStat")), xMotivo: tag(ret, "xMotivo"), ultNSU: tag(ret, "ultNSU"), maxNSU: tag(ret, "maxNSU"), docs };
}

// ── Manifestação do destinatário: Ciência da Operação (210210) ──────────────
function montarEventoCiencia({ cnpj, chave, ambiente, agora = new Date() }) {
  const pad = (n) => String(n).padStart(2, "0");
  const br = new Date(agora.getTime() - 3 * 3600 * 1000);
  const dh = `${br.getUTCFullYear()}-${pad(br.getUTCMonth() + 1)}-${pad(br.getUTCDate())}T${pad(br.getUTCHours())}:${pad(br.getUTCMinutes())}:${pad(br.getUTCSeconds())}-03:00`;
  const id = `ID210210${chave}01`;
  return `<evento xmlns="http://www.portalfiscal.inf.br/nfe" versao="1.00"><infEvento Id="${id}"><cOrgao>91</cOrgao><tpAmb>${Number(ambiente) === 2 ? 2 : 1}</tpAmb><CNPJ>${soloDigitos(cnpj)}</CNPJ><chNFe>${chave}</chNFe><dhEvento>${dh}</dhEvento><tpEvento>210210</tpEvento><nSeqEvento>1</nSeqEvento><verEvento>1.00</verEvento><detEvento versao="1.00"><descEvento>Ciencia da Operacao</descEvento></detEvento></infEvento></evento>`;
}

function assinarEvento(eventoXml, cert) {
  const sig = new SignedXml({
    privateKey: cert.keyPem, publicCert: cert.certPem,
    canonicalizationAlgorithm: "http://www.w3.org/TR/2001/REC-xml-c14n-20010315",
    signatureAlgorithm: "http://www.w3.org/2000/09/xmldsig#rsa-sha1",
  });
  sig.addReference({
    xpath: "//*[local-name(.)='infEvento']",
    transforms: ["http://www.w3.org/2000/09/xmldsig#enveloped-signature", "http://www.w3.org/TR/2001/REC-xml-c14n-20010315"],
    digestAlgorithm: "http://www.w3.org/2000/09/xmldsig#sha1",
  });
  sig.computeSignature(eventoXml, { location: { reference: "//*[local-name(.)='evento']", action: "append" } });
  return sig.getSignedXml();
}

async function enviarCiencia({ agent, cert, cnpj, chave, ambiente }) {
  const u = urls(ambiente);
  const evento = assinarEvento(montarEventoCiencia({ cnpj, chave, ambiente }), cert);
  const env = `<envEvento xmlns="http://www.portalfiscal.inf.br/nfe" versao="1.00"><idLote>1</idLote>${evento}</envEvento>`;
  const envelope = `<?xml version="1.0" encoding="utf-8"?><soap12:Envelope xmlns:soap12="http://www.w3.org/2003/05/soap-envelope"><soap12:Body><nfeDadosMsg xmlns="http://www.portalfiscal.inf.br/nfe/wsdl/NFeRecepcaoEvento4">${env}</nfeDadosMsg></soap12:Body></soap12:Envelope>`;
  const r = await requisicao(u.nfeEvento, { agent, body: envelope, headers: { "Content-Type": "application/soap+xml; charset=utf-8", "Content-Length": Buffer.byteLength(envelope) } });
  const inf = tag(r.corpo, "infEvento") || tag(r.corpo, "retEnvEvento");
  const cStat = Number(tag(inf || "", "cStat"));
  // 135/136 = registrado; 573 = já existia (duplicidade), também vale
  return { ok: [135, 136, 573].includes(cStat), cStat, xMotivo: tag(inf || "", "xMotivo") };
}

// ── NFS-e nacional (ADN) ────────────────────────────────────────────────────
// Devolve { status: 'ok'|'vazio'|'limite'|'erro', docs:[{nsu, chave, xml, tipo}], ultNSU, espera?:segundos, mensagem }
async function adnConsultar({ agent, ambiente, nsu }) {
  const u = urls(ambiente);
  const r = await requisicao(`${u.adn}/DFe/${Number(nsu) || 0}?lote=true`, { method: "GET", agent, headers: { Accept: "application/json" } });
  let j = null; try { j = JSON.parse(r.corpo); } catch {}
  const erros = (j && (j.Erros || j.erros)) || [];
  const codigos = erros.map(e => e.Codigo || e.codigo);
  if (r.status === 429) return { status: "limite", espera: parseInt(r.headers["retry-after"]) || 3600, mensagem: "Limite de consultas do ADN" };
  if (r.status === 404 && (codigos.includes("E2220") || codigos.includes("E2230") || /NENHUM_DOCUMENTO/i.test(r.corpo))) return { status: "vazio", docs: [], ultNSU: nsu };
  if (j && /NENHUM_DOCUMENTO/i.test(j.StatusProcessamento || "")) return { status: "vazio", docs: [], ultNSU: nsu };
  if (r.status >= 400 || !j) return { status: "erro", mensagem: erros.map(e => `${e.Codigo || e.codigo}: ${e.Descricao || e.descricao}`).join("; ") || `HTTP ${r.status}` };
  const lote = j.LoteDFe || j.loteDFe || [];
  const docs = []; let ult = Number(nsu) || 0;
  for (const d of lote) {
    const n = Number(d.NSU ?? d.nsu); if (n > ult) ult = n;
    const b64 = d.ArquivoXml || d.arquivoXml; let xml = null;
    try { xml = b64 ? descompactar(b64) : null; } catch { try { xml = Buffer.from(b64, "base64").toString("utf8"); } catch {} }
    docs.push({ nsu: String(n), chave: d.ChaveAcesso || d.chaveAcesso || null, tipo: d.TipoDocumento || d.tipoDocumento || null, xml });
  }
  return { status: "ok", docs, ultNSU: String(ult) };
}

module.exports = { urls, carregarCertificado, criarAgent, distribuicao, enviarCiencia, montarEventoCiencia, assinarEvento, adnConsultar, descompactar, tag, nsu15, soloDigitos };
