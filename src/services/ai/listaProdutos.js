// src/services/ai/listaProdutos.js
//
// Lê, POR CÓDIGO (sem depender do modelo), uma lista de produtos colada no chat:
//   1. Shampoo Hidratante - R$ 49,90
//   Perfume Floral 50ml ........ 199,00
// Cada produto fica ligado ao valor que está NA MESMA LINHA. Linha sem valor, valor inválido
// ou produto repetido NÃO entra: vira um erro explicado, e o resto segue normalmente.
// A lista vira UMA proposta que só é gravada depois do PIN.

const pool = require("../../config/db");

const LIMITE_ITENS = 200;
const PRECO_MAXIMO = 1000000;

function normalizar(t) {
  return String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
}

// "R$ 1.234,56" | "49,90" | "49.90" | "1234" -> número, ou null se não for um valor válido
function lerValor(txt) {
  let s = String(txt).replace(/R\$\s*/gi, "").trim();
  if (!/^\d[\d.,]*$/.test(s)) return null;
  if (s.includes(",") && s.includes(".")) s = s.replace(/\./g, "").replace(",", ".");   // 1.234,56
  else if (s.includes(",")) s = s.replace(",", ".");                                    // 49,90
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");                      // 1.234
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

const NUMERACAO = /^\s*(?:\d{1,3}\s*[.)\-–—:]\s*|[-•*·]\s+)/;
// valor no fim da linha: "... R$ 49,90" / "... - 49,90" / "... : 49.90" / "... 49,90"
const VALOR_NO_FIM = /(?:^|[\s:=\-–—|.…]+)((?:R\$\s*)?\d[\d.,]*)\s*(?:reais)?\s*$/i;

function interpretarLinha(bruta, numeroLinha) {
  const original = bruta.trim();
  if (!original) return null;
  const temNumeracao = NUMERACAO.test(original);
  let corpo = original.replace(NUMERACAO, "").trim();
  if (!corpo) return null;

  // estoque opcional: "(10 un)" ou "x10"
  let estoque;
  const mEst = corpo.match(/\(?\b(\d{1,5})\s*(?:un|unid|unidades?)\b\)?/i);
  if (mEst) { estoque = parseInt(mEst[1], 10); corpo = corpo.replace(mEst[0], " ").trim(); }

  const m = corpo.match(VALOR_NO_FIM);
  const eCandidata = temNumeracao || !!m;
  if (!eCandidata) return null; // título, frase solta etc.

  if (!m) {
    const rs = corpo.match(/R\$\s*(\S+)\s*$/i);
    if (rs) return { linha: numeroLinha, texto: original, erro: `valor "${rs[1]}" não é um número válido` };
    return { linha: numeroLinha, texto: original, erro: "sem valor na frente do produto" };
  }
  let nome = corpo.slice(0, m.index).replace(/[\s:=\-–—|.…]+$/g, "").replace(/\bR\$\s*$/i, "").trim();
  const valor = lerValor(m[1]);
  if (!nome) return { linha: numeroLinha, texto: original, erro: "sem nome de produto" };
  if (/^\d[\d.,]*$/.test(nome)) return { linha: numeroLinha, texto: original, erro: "sem nome de produto" };
  if (valor === null) return { linha: numeroLinha, texto: original, erro: `valor "${m[1]}" não é um número válido` };
  if (valor <= 0) return { linha: numeroLinha, texto: original, erro: "o valor precisa ser maior que zero" };
  if (valor > PRECO_MAXIMO) return { linha: numeroLinha, texto: original, erro: "valor acima de R$ 1.000.000,00, confira se não há erro de digitação" };
  return { linha: numeroLinha, texto: original, nome: nome.slice(0, 200), preco: Math.round(valor * 100) / 100, estoque };
}

// A mensagem parece uma lista de produtos para cadastrar?
function pareceLista(texto) {
  const t = normalizar(texto);
  if (!/(produto|cadastr|inclu|adicion|registr|lista|estoque)/.test(t)) return false;
  const linhas = String(texto).split(/\r?\n/);
  let candidatas = 0;
  for (const l of linhas) if (l.trim() && interpretarLinha(l, 0)) candidatas++;
  return candidatas >= 3;
}

function interpretar(texto) {
  const itens = [], erros = [];
  String(texto).split(/\r?\n/).forEach((l, i) => {
    const r = interpretarLinha(l, i + 1);
    if (!r) return;
    if (r.erro) erros.push({ linha: r.linha, texto: r.texto, motivo: r.erro });
    else itens.push(r);
  });
  return { itens, erros };
}

const brl = (v) => Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

// Valida contra o banco, gera os SKUs e monta a proposta. Retorna { texto, proposta } ou { texto } se nada pôde ser incluído.
async function prepararProposta(texto, tenantId, criarProposta, usuarioId) {
  let { itens, erros } = interpretar(texto);
  if (itens.length + erros.length > LIMITE_ITENS) {
    return { texto: `A lista tem mais de ${LIMITE_ITENS} linhas. Envie em partes menores para eu conferir cada valor com segurança.` };
  }

  // repetidos na própria lista e já cadastrados
  const vistos = new Map();
  const validos = [];
  for (const it of itens) {
    const chave = normalizar(it.nome);
    if (vistos.has(chave)) { erros.push({ linha: it.linha, texto: it.texto, motivo: `repete o produto da linha ${vistos.get(chave)}` }); continue; }
    vistos.set(chave, it.linha);
    validos.push(it);
  }
  if (validos.length) {
    const [existentes] = await pool.query("SELECT nome FROM products WHERE tenant_id = ?", [tenantId]);
    const jaTem = new Set(existentes.map(e => normalizar(e.nome)));
    itens = [];
    for (const it of validos) {
      if (jaTem.has(normalizar(it.nome))) erros.push({ linha: it.linha, texto: it.texto, motivo: "já existe um produto com esse nome" });
      else itens.push(it);
    }
  } else itens = [];
  erros.sort((a, b) => a.linha - b.linha);

  const blocoErros = erros.length
    ? "\n\nNão incluí estas linhas:\n" + erros.map(e => `• linha ${e.linha}: "${e.texto.slice(0, 60)}" — ${e.motivo}`).join("\n")
    : "";

  if (!itens.length) {
    return { texto: `Não consegui montar nenhum produto válido a partir da lista.${blocoErros}\n\nCorrija e envie de novo, com o valor na frente de cada produto (ex.: "Shampoo Hidratante - R$ 49,90").` };
  }

  // SKUs automáticos sequenciais (ARIA-0001...), sem colidir com os existentes
  const [[mx]] = await pool.query("SELECT COALESCE(MAX(CAST(SUBSTRING(sku, 6) AS UNSIGNED)), 0) m FROM products WHERE tenant_id = ? AND sku REGEXP '^ARIA-[0-9]+$'", [tenantId]);
  let seq = Number(mx.m);
  const registros = itens.map(it => ({ nome: it.nome, preco: it.preco, estoque: it.estoque ?? 0, sku: "ARIA-" + String(++seq).padStart(4, "0") }));

  const total = registros.reduce((s, r) => s + r.preco, 0);
  const linhasResumo = registros.slice(0, 40).map((r, i) => `${i + 1}. ${r.nome} — ${brl(r.preco)}${r.estoque ? ` (${r.estoque} un)` : ""}`);
  if (registros.length > 40) linhasResumo.push(`… e mais ${registros.length - 40} produtos`);
  const resumo = `Incluir ${registros.length} produto(s):\n${linhasResumo.join("\n")}`;
  const alertas = [`Soma dos preços de venda: ${brl(total)}.`, "Os SKUs foram gerados automaticamente (ARIA-0001…) e o estoque inicial é 0, salvo quando a linha informa unidades."];
  if (erros.length) alertas.push(`${erros.length} linha(s) ficaram de fora (veja no chat).`);
  const risco = erros.length ? "medio" : "baixo";

  const proposta = await criarProposta(tenantId, usuarioId, "registro_incluir_lote",
    { recurso: "produto", registros }, resumo, "Alertas: " + alertas.join(" "), risco);

  return {
    proposta,
    texto: `Li ${registros.length + erros.length} linha(s) da sua lista: ${registros.length} produto(s) com o valor certo ao lado de cada nome${erros.length ? ` e ${erros.length} com problema` : ""}. Preparei a proposta abaixo; ela ainda precisa da sua confirmação com o PIN.${blocoErros}`,
  };
}

module.exports = { interpretar, interpretarLinha, pareceLista, prepararProposta, lerValor };
