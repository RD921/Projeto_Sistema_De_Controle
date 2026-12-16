// Leitura de nota fiscal (foto, XML ou PDF) para a Aria propor a inclusão dos produtos.
//
//  XML da NF-e  -> leitura exata (código, EAN, nome, quantidade, valores)
//  PDF com texto -> texto extraído e interpretado
//  Foto/imagem   -> OCR local em português (tesseract.js, sem internet depois de instalado)
//                   ou, se OLLAMA_VISION_MODEL estiver no .env, um modelo de visão do Ollama
//
// Toda linha lida passa por uma conta (quantidade x unitário = total). Linha que não fecha a conta
// NÃO entra: vai para a lista de "não consegui ler", porque é sinal de OCR errado.
// Nada é gravado aqui: o resultado vira uma PROPOSTA que só executa com o PIN.
const os = require("os");
const path = require("path");
const axios = require("axios");
const pool = require("../../config/db");

const LIMITE_ITENS = 200;

// ── utilidades ───────────────────────────────────────────────────────────────
const brl = (n) => Number(n).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const semAcento = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "");
const normalizar = (s) => semAcento(s).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const parseBR = (s) => Number(String(s).replace(/\./g, "").replace(",", "."));
const decodeXml = (s) => String(s).replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");

function inteiroOuNulo(q) {
  const n = Number(q);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.abs(n - Math.round(n)) < 0.001 ? Math.round(n) : null;
}

// ── XML da NF-e ──────────────────────────────────────────────────────────────
function tag(bloco, nome) {
  const m = String(bloco).match(new RegExp(`<(?:\\w+:)?${nome}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:\\w+:)?${nome}>`, "i"));
  return m ? decodeXml(m[1].trim()) : null;
}

function lerXML(texto) {
  const chave = (texto.match(/<infNFe[^>]*\sId="NFe(\d{44})"/i) || [])[1] || tag(texto, "chNFe") || null;
  const emit = tag(texto, "emit") || "";
  const ide = tag(texto, "ide") || "";
  const itens = []; const erros = [];
  let n = 0;
  for (const m of texto.matchAll(/<det\s[^>]*>([\s\S]*?)<\/det>/gi)) {
    n++;
    const prod = tag(m[1], "prod") || "";
    const nome = tag(prod, "xProd");
    const q = tag(prod, "qCom");
    const vun = Number(tag(prod, "vUnCom"));
    const vtot = Number(tag(prod, "vProd"));
    const qtd = inteiroOuNulo(q);
    if (!nome) { erros.push({ linha: n, texto: "(sem descrição)", motivo: "item sem descrição no XML" }); continue; }
    if (qtd === null) { erros.push({ linha: n, texto: nome, motivo: `quantidade "${q}" não é um número inteiro (o estoque trabalha com unidades inteiras)` }); continue; }
    const ean = tag(prod, "cEAN");
    itens.push({
      linha: n, codigo: tag(prod, "cProd"), ean: ean && /^\d{8,14}$/.test(ean) ? ean : null,
      nome: nome.slice(0, 200), unidade: tag(prod, "uCom"), quantidade: qtd,
      valor_unitario: Number.isFinite(vun) ? vun : null, valor_total: Number.isFinite(vtot) ? vtot : null,
    });
  }
  return {
    origem: "xml", chave_acesso: chave, numero: tag(ide, "nNF"), fornecedor: tag(emit, "xNome"), documento: tag(emit, "CNPJ"),
    total: Number(tag(tag(texto, "ICMSTot") || "", "vNF")) || null, itens, erros,
  };
}

// ── Texto (PDF ou OCR) ───────────────────────────────────────────────────────
const MONEY = /\d{1,3}(?:\.\d{3})*,\d{2,4}|\d+,\d{2,4}/g;
const UNIDADES = new Set(["UN", "UND", "UNID", "PC", "PCS", "PÇ", "CX", "KG", "PAR", "LT", "L", "M", "X", "*", "R$"]);
const NAO_E_ITEM = /\b(SUBTOTAL|TOTAL|TROCO|DINHEIRO|DESCONTO|ACRESCIMO|ACRÉSCIMO|TRIBUTOS|ICMS|CARTAO|CARTÃO|PAGAMENTO|CREDITO|CRÉDITO|DEBITO|DÉBITO|PIX|FRETE|SEGURO|IPI|PIS|COFINS|BASE DE C)/i;

function interpretarLinhaNota(linha) {
  const raw = String(linha).replace(/\s+/g, " ").trim();
  if (raw.length < 8 || NAO_E_ITEM.test(raw)) return null;
  const din = [...raw.matchAll(MONEY)];
  if (din.length < 2) return null;
  const mtot = din[din.length - 1], mun = din[din.length - 2];
  const total = parseBR(mtot[0]), unit = parseBR(mun[0]);
  const tokens = raw.slice(0, mun.index).trim().split(" ").filter(Boolean);
  // tira "x", "UN" etc. do final e acha a quantidade
  while (tokens.length && UNIDADES.has(tokens[tokens.length - 1].toUpperCase())) tokens.pop();
  let qtdTxt = null;
  if (tokens.length && /^\d+(?:[.,]\d{1,4})?$/.test(tokens[tokens.length - 1])) qtdTxt = tokens.pop();
  while (tokens.length && UNIDADES.has(tokens[tokens.length - 1].toUpperCase())) tokens.pop();
  // número do item no começo (1, 01, 001, "1.", "1)")
  if (tokens.length > 1 && /^\d{1,3}[.)]?$/.test(tokens[0])) tokens.shift();
  let ean = null, codigo = null;
  if (tokens.length > 1 && /^\d{8,14}$/.test(tokens[0])) ean = tokens.shift();
  else if (tokens.length > 2 && /^[A-Za-z0-9][A-Za-z0-9._\-/]{2,19}$/.test(tokens[0]) && /\d/.test(tokens[0]) && /[A-Za-zÀ-ú]{3,}/.test(tokens.slice(1).join(" "))) codigo = tokens.shift();
  const nome = tokens.join(" ").replace(/\s+/g, " ").trim();
  if ((nome.match(/[A-Za-zÀ-ú]/g) || []).length < 3) return { erro: "não achei o nome do produto na linha", texto: raw };
  let qtd = qtdTxt === null ? null : inteiroOuNulo(parseBR(qtdTxt.includes(",") ? qtdTxt : qtdTxt.replace(".", ",")));
  if (qtdTxt === null && Math.abs(unit - total) < 0.011) qtd = 1;
  if (qtd === null) return { erro: qtdTxt === null ? "não achei a quantidade" : `quantidade "${qtdTxt}" não é um número inteiro`, texto: raw };
  const tolerancia = Math.max(0.05, total * 0.01);
  if (Math.abs(qtd * unit - total) > tolerancia) return { erro: `a conta não fecha (${qtd} × ${brl(unit)} = ${brl(qtd * unit)}, mas a linha diz ${brl(total)}) — provável erro de leitura`, texto: raw };
  return { codigo, ean, nome: nome.slice(0, 200), unidade: null, quantidade: qtd, valor_unitario: unit, valor_total: total };
}

function lerTexto(texto, origem) {
  const linhas = String(texto || "").split(/\r?\n/);
  const itens = []; const erros = [];
  linhas.forEach((l, i) => {
    const r = interpretarLinhaNota(l);
    if (!r) return;
    if (r.erro) erros.push({ linha: i + 1, texto: r.texto, motivo: r.erro });
    else itens.push({ linha: i + 1, ...r });
  });
  const plano = String(texto || "");
  const chaveM = plano.match(/(?:\d{4}[\s.]?){10}\d{4}/);
  const chave = chaveM ? chaveM[0].replace(/\D/g, "") : null;
  const numM = plano.match(/(?:NF-?E?|NOTA FISCAL|N[ºO°.])\s*(?:N[ºO°.]?)?\s*:?\s*(\d{1,3}(?:\.\d{3})+|\d{3,9})/i);
  const totM = plano.match(/VALOR\s+TOTAL[^\d\n]{0,40}(\d{1,3}(?:\.\d{3})*,\d{2})/i) || plano.match(/TOTAL\s+(?:DA\s+NOTA|R\$)[^\d\n]{0,20}(\d{1,3}(?:\.\d{3})*,\d{2})/i);
  const cab = linhas.map(l => l.trim()).find(l => (l.match(/[A-Za-zÀ-ú]/g) || []).length >= 5 && !/^(DANFE|DOCUMENTO|NOTA|CUPOM|CNPJ|CPF)/i.test(l));
  return {
    origem, chave_acesso: chave && chave.length === 44 ? chave : null, numero: numM ? numM[1].replace(/\./g, "") : null,
    fornecedor: cab ? cab.slice(0, 200) : null, total: totM ? parseBR(totM[1]) : null, itens, erros,
  };
}

// ── OCR local ────────────────────────────────────────────────────────────────
let _worker = null; let _fila = Promise.resolve();
async function obterWorker() {
  if (_worker) return _worker;
  const { createWorker } = require("tesseract.js");
  let langPath;
  try { langPath = path.join(path.dirname(require.resolve("@tesseract.js-data/por/package.json")), "4.0.0_best_int"); } catch { langPath = undefined; }
  _worker = await createWorker("por", 1, {
    langPath, gzip: !!langPath, cachePath: path.join(os.tmpdir(), "ecomflow-ocr"), logger: () => {},
  });
  return _worker;
}
function ocrImagem(buffer) {
  // uma imagem por vez (o OCR usa bastante processador)
  const tarefa = _fila.then(async () => { const w = await obterWorker(); const { data } = await w.recognize(buffer); return data.text || ""; });
  _fila = tarefa.catch(() => {});
  return tarefa;
}

// ── Modelo de visão (opcional) ───────────────────────────────────────────────
async function lerComVisao(buffer) {
  const url = (process.env.OLLAMA_URL || "http://localhost:11434").replace(/\/+$/, "");
  const prompt = `Esta é a foto de uma nota fiscal ou cupom de compra. Leia os produtos e responda SOMENTE um JSON no formato
{"fornecedor": "...", "numero": "...", "total": 0.00, "itens": [{"codigo": "...", "nome": "...", "quantidade": 0, "valor_unitario": 0.00}]}.
Use ponto como separador decimal. Não invente itens: se não conseguir ler uma linha, deixe-a de fora.`;
  const r = await axios.post(`${url}/api/chat`, {
    model: process.env.OLLAMA_VISION_MODEL, stream: false, format: "json", keep_alive: process.env.OLLAMA_KEEP_ALIVE || "30m",
    options: { temperature: 0.1, num_ctx: parseInt(process.env.OLLAMA_NUM_CTX, 10) || 8192 },
    messages: [{ role: "user", content: prompt, images: [buffer.toString("base64")] }],
  }, { timeout: parseInt(process.env.OLLAMA_TIMEOUT_MS, 10) || 0 });
  const j = JSON.parse(String(r.data?.message?.content || "{}").replace(/<think>[\s\S]*?<\/think>/gi, "").replace(/```json|```/g, "").trim());
  return { json: j };
}

function doJson(j, origem) {
  const itens = []; const erros = [];
  (Array.isArray(j?.itens) ? j.itens : []).forEach((it, i) => {
    const nome = String(it?.nome || "").trim();
    const qtd = inteiroOuNulo(it?.quantidade);
    const vun = Number(it?.valor_unitario);
    if (!nome) { erros.push({ linha: i + 1, texto: "(sem nome)", motivo: "item sem nome" }); return; }
    if (qtd === null) { erros.push({ linha: i + 1, texto: nome, motivo: `quantidade "${it?.quantidade}" inválida` }); return; }
    itens.push({ linha: i + 1, codigo: it?.codigo ? String(it.codigo).slice(0, 40) : null, ean: null, nome: nome.slice(0, 200), unidade: null, quantidade: qtd, valor_unitario: Number.isFinite(vun) && vun > 0 ? vun : null, valor_total: Number.isFinite(vun) ? Math.round(vun * qtd * 100) / 100 : null });
  });
  return { origem, chave_acesso: null, numero: j?.numero ? String(j.numero).slice(0, 30) : null, fornecedor: j?.fornecedor ? String(j.fornecedor).slice(0, 200) : null, total: Number(j?.total) || null, itens, erros };
}

// Último recurso para texto que as regras não entenderam: pede ao modelo do chat para estruturar.
async function estruturarComModelo(texto, origem) {
  const gemini = require("../geminiService");
  const j = await gemini.chamarGeminiJSON([{ text: `Do texto abaixo (OCR de uma nota fiscal/cupom), extraia os produtos. Responda SOMENTE JSON:
{"fornecedor": "...", "numero": "...", "total": 0.00, "itens": [{"codigo": "...", "nome": "...", "quantidade": 0, "valor_unitario": 0.00}]}
Ponto como separador decimal. Não invente itens nem valores; ignore linhas de totais, impostos e pagamento.

TEXTO:
${String(texto).slice(0, 6000)}` }], 1);
  return doJson(j, origem);
}

// ── Entrada principal ────────────────────────────────────────────────────────
async function lerArquivo({ nome, mime, buffer }) {
  const ext = path.extname(String(nome || "")).toLowerCase();
  const tipo = String(mime || "").toLowerCase();
  if (tipo.includes("xml") || ext === ".xml") return lerXML(buffer.toString("utf8"));
  if (tipo === "application/pdf" || ext === ".pdf") {
    let texto = "";
    try { texto = (await require("pdf-parse")(buffer)).text || ""; } catch { /* PDF ilegível */ }
    if (texto.replace(/\s/g, "").length < 40) throw new Error("Este PDF não tem texto para eu ler (parece um PDF escaneado). Envie uma foto da nota ou o XML.");
    const r = lerTexto(texto, "pdf");
    if (!r.itens.length) { try { const m = await estruturarComModelo(texto, "pdf"); if (m.itens.length) return { ...m, chave_acesso: r.chave_acesso, erros: m.erros.concat(r.erros) }; } catch {} }
    return r;
  }
  if (tipo.startsWith("image/") || [".jpg", ".jpeg", ".png", ".webp", ".bmp", ".tif", ".tiff"].includes(ext)) {
    if (process.env.OLLAMA_VISION_MODEL) {
      try { const v = await lerComVisao(buffer); const r = doJson(v.json, "foto"); if (r.itens.length) return r; } catch (e) { console.warn("[NOTA] modelo de visão falhou, usando OCR:", e.message); }
    }
    let texto;
    try { texto = await ocrImagem(buffer); }
    catch (e) { throw new Error("Não consegui ler a imagem (" + e.message + "). Se o leitor de imagem não estiver instalado, rode: npm install"); }
    const r = lerTexto(texto, "foto");
    r.texto_lido = texto;
    if (!r.itens.length && texto.replace(/\s/g, "").length > 30) {
      try { const m = await estruturarComModelo(texto, "foto"); if (m.itens.length) return { ...m, chave_acesso: r.chave_acesso, texto_lido: texto, erros: m.erros.concat(r.erros) }; } catch {}
    }
    return r;
  }
  throw new Error("Formato não suportado. Envie uma foto (JPG/PNG), o XML da nota ou um PDF com texto.");
}

// ── Proposta de inclusão ─────────────────────────────────────────────────────
async function acharProduto(tenantId, it) {
  const tentativas = [];
  if (it.ean) tentativas.push(["codigo_barras", it.ean], ["sku", it.ean]);
  if (it.codigo) tentativas.push(["sku", it.codigo]);
  for (const [col, val] of tentativas) {
    const [[p]] = await pool.query(`SELECT id, nome, sku, estoque FROM products WHERE tenant_id = ? AND ${col} = ? LIMIT 1`, [tenantId, val]);
    if (p) return p;
  }
  const [todos] = await pool.query("SELECT id, nome, sku, estoque FROM products WHERE tenant_id = ?", [tenantId]);
  const alvo = normalizar(it.nome);
  return todos.find(p => normalizar(p.nome) === alvo) || null;
}

async function montarProposta(tenantId, usuarioId, nota, criarProposta, meta = {}) {
  await require("../conexoesSchema").garantirEsquema();
  let { itens, erros } = nota;
  if (itens.length + erros.length > LIMITE_ITENS) throw new Error(`A nota tem mais de ${LIMITE_ITENS} linhas. Envie o XML ou divida em partes.`);

  // nota repetida
  if (nota.chave_acesso) {
    const [[ja]] = await pool.query(
      `SELECT n.id, n.created_at, n.proposta_id, a.status FROM nota_importacoes n LEFT JOIN aria_acoes a ON a.id = n.proposta_id
       WHERE n.tenant_id = ? AND n.chave_acesso = ?`, [tenantId, nota.chave_acesso]);
    if (ja && ["pendente", "confirmada"].includes(ja.status)) {
      return { texto: ja.status === "confirmada"
        ? `Esta nota (chave ${nota.chave_acesso}) já foi lançada no estoque (proposta #${ja.proposta_id}). Não vou lançar de novo para não duplicar as quantidades.`
        : `Esta nota já tem uma proposta aguardando o PIN (#${ja.proposta_id}). Confirme ou negue aquela antes de enviar de novo.` };
    }
    if (ja) await pool.query("DELETE FROM nota_importacoes WHERE id = ?", [ja.id]); // proposta anterior negada/expirada: pode refazer
  }

  if (!itens.length) {
    const lista = erros.length ? "\n\nO que não consegui ler:\n" + erros.slice(0, 15).map(e => `• "${String(e.texto).slice(0, 60)}" — ${e.motivo}`).join("\n") : "";
    return { texto: `Não consegui identificar produtos nesta nota.${lista}\n\nDica: uma foto reta, bem iluminada e sem sombra ajuda muito. O XML da nota é leitura exata.` };
  }

  // junta linhas repetidas do mesmo produto
  const porChave = new Map();
  for (const it of itens) {
    const k = it.ean || it.codigo || normalizar(it.nome);
    const atual = porChave.get(k);
    if (atual) { atual.quantidade += it.quantidade; atual.valor_total = (atual.valor_total || 0) + (it.valor_total || 0); }
    else porChave.set(k, { ...it });
  }
  itens = [...porChave.values()];

  const [[mx]] = await pool.query("SELECT COALESCE(MAX(CAST(SUBSTRING(sku, 6) AS UNSIGNED)), 0) m FROM products WHERE tenant_id = ? AND sku REGEXP '^ARIA-[0-9]+$'", [tenantId]);
  let seq = Number(mx.m);
  const [skus] = await pool.query("SELECT sku FROM products WHERE tenant_id = ?", [tenantId]);
  const skusUsados = new Set(skus.map(s => s.sku));
  const motivo = `Nota fiscal${nota.numero ? " " + nota.numero : ""}${nota.fornecedor ? " — " + nota.fornecedor : ""}`.slice(0, 180);

  const registros = []; const linhas = []; let novos = 0, entradas = 0, unidades = 0, somaItens = 0;
  for (const it of itens) {
    unidades += it.quantidade;
    somaItens += it.valor_total || (it.valor_unitario ? it.valor_unitario * it.quantidade : 0);
    const existente = await acharProduto(tenantId, it);
    if (existente) {
      entradas++;
      registros.push({ recurso: "ajuste_estoque", dados: { product_id: existente.id, tipo: "entrada", quantidade: it.quantidade, motivo } });
      linhas.push(`• ${existente.nome} — +${it.quantidade} un (já cadastrado; estoque ${existente.estoque} → ${existente.estoque + it.quantidade})`);
    } else {
      novos++;
      let sku = it.codigo || it.ean;
      if (!sku || skusUsados.has(sku)) sku = "ARIA-" + String(++seq).padStart(4, "0");
      skusUsados.add(sku);
      const custo = it.valor_unitario && it.valor_unitario > 0 ? Math.round(it.valor_unitario * 100) / 100 : null;
      const dados = { nome: it.nome, sku, preco: custo || 0.01, estoque: it.quantidade };
      if (custo) dados.custo_unitario = custo;
      if (it.ean) dados.codigo_barras = it.ean;
      registros.push({ recurso: "produto", dados });
      linhas.push(`• ${it.nome} — ${it.quantidade} un (produto NOVO${custo ? `, custo ${brl(custo)}` : ", sem valor lido"}; SKU ${sku})`);
    }
  }

  const cab = [nota.fornecedor, nota.numero ? `nota ${nota.numero}` : null, nota.total ? `total ${brl(nota.total)}` : null].filter(Boolean).join(" · ");
  const resumo = `Lançar a nota${cab ? " (" + cab + ")" : ""}: ${novos} produto(s) novo(s) e ${entradas} entrada(s) em produtos já cadastrados, ${unidades} unidade(s) no total.\n${linhas.slice(0, 40).join("\n")}${linhas.length > 40 ? `\n… e mais ${linhas.length - 40} itens` : ""}`;
  const alertas = [];
  if (novos) alertas.push("Produtos novos entram com o preço de venda IGUAL ao custo da nota (provisório): ajuste o preço de venda depois de incluir.");
  if (nota.total && somaItens && Math.abs(somaItens - nota.total) > Math.max(1, nota.total * 0.02)) alertas.push(`A soma dos itens lidos (${brl(somaItens)}) difere do total da nota (${brl(nota.total)}): pode haver itens não lidos, frete ou desconto.`);
  if (erros.length) alertas.push(`${erros.length} linha(s) não foram lidas e ficaram de fora (veja no chat).`);
  if (nota.origem === "foto") alertas.push("Nota lida por foto (OCR): confira nomes e quantidades antes de confirmar.");
  const risco = erros.length || nota.origem === "foto" ? "medio" : "baixo";

  const proposta = await criarProposta(tenantId, usuarioId, "registro_incluir_lote",
    { mista: true, registros, nota: { numero: nota.numero, fornecedor: nota.fornecedor, chave_acesso: nota.chave_acesso } },
    resumo, "Alertas: " + (alertas.join(" ") || "nenhum."), risco);

  try {
    await pool.query(
      `INSERT INTO nota_importacoes (tenant_id, usuario_id, origem, arquivo_nome, chave_acesso, numero, fornecedor, total, itens, proposta_id)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
      [tenantId, usuarioId, nota.origem, (meta.nome || "").slice(0, 255) || null, nota.chave_acesso || null, nota.numero || null, nota.fornecedor || null,
        nota.total || null, JSON.stringify(itens), proposta.proposta_id]);
  } catch (e) { console.warn("[NOTA] histórico não gravado:", e.message); }

  const blocoErros = erros.length ? "\n\nNão consegui ler estas linhas (ficaram de fora):\n" + erros.slice(0, 15).map(e => `• "${String(e.texto).slice(0, 60)}" — ${e.motivo}`).join("\n") : "";
  return {
    proposta,
    texto: `Li a nota${cab ? " (" + cab + ")" : ""}: ${itens.length} produto(s), ${unidades} unidade(s). Preparei a proposta abaixo; ela só entra no sistema depois da sua confirmação com o PIN.${blocoErros}`,
  };
}

module.exports = { lerArquivo, lerXML, lerTexto, interpretarLinhaNota, montarProposta, ocrImagem };
