// Pedidos simples de cadastro (cliente, produto, fornecedor) e de movimento de estoque, lidos por regras.
// Motivo: o modelo local às vezes responde "feito" sem chamar a ferramenta. Aqui o resultado é sempre uma PROPOSTA (o PIN confirma).
const pool = require("../../config/db");
const norm = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const VERBO_CAD = /\b(cadastre|cadastrar|cadastra|inclua|incluir|adicione|adicionar|crie|criar|registre|registrar|novo|nova)\b/;
const VERBO_ESTQ = /\b(de entrada|da entrada|dar entrada|entrada de|adicione|adicionar|some|somar|acrescente|acrescentar|aumente|aumentar|baixe|baixar|retire|retirar|tire|diminua|diminuir|subtraia|saida de|de saida)\b/;
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;
const brNum = (s) => { const n = Number(String(s).replace(/\./g, "").replace(",", ".")); return Number.isFinite(n) ? n : null; };

// pega o texto logo depois da palavra-chave até uma vírgula, ponto e vírgula ou marcador de outro campo
function depois(original, palavra) {
  const re = new RegExp(`\\b${palavra}\\b\\s*(?:chamad[oa]|de nome|:)?\\s+(.+?)(?=\\s*(?:,|;|\\n|\\be-?mail\\b|\\bemail\\b|\\btelefone\\b|\\bfone\\b|\\bcelular\\b|\\bwhats\\w*\\b|\\bcnpj\\b|\\bsku\\b|\\bpre[cç]o\\b|\\bvalor\\b|\\bestoque\\b|\\bpor\\s*(?=r\\$|\\d)|\\br\\$|$))`, "i");
  const m = original.match(re);
  return m ? m[1].trim().replace(/[.:]+$/, "") : "";
}
const telefone = (original) => { const m = original.replace(EMAIL, " ").match(/(?:\+?55\s?)?\(?\d{2}\)?\s?9?\d{4}[-\s]?\d{4}\b/); return m ? m[0].trim() : null; };

function interpretarCadastro(original) {
  const t = norm(original);
  if (original.length > 300 || !VERBO_CAD.test(t)) return null;
  if (/\b(despesa|receita|gasto|pedido|campanha|tarefa|ticket|lead|oportunidade)\b/.test(t)) return null;

  if (/\bcliente\b/.test(t)) {
    const nome = depois(original, "cliente"); const email = (original.match(EMAIL) || [])[0] || null; const tel = telefone(original);
    const faltando = []; if (!nome) faltando.push("o nome do cliente"); if (!email) faltando.push("o e-mail do cliente");
    return faltando.length ? { faltando, rotulo: "cliente" } : { recurso: "cliente", dados: { nome, email, ...(tel ? { telefone: tel } : {}) }, rotulo: "cliente" };
  }
  if (/\bfornecedor\b/.test(t)) {
    const nome = depois(original, "fornecedor"); const email = (original.match(EMAIL) || [])[0]; const tel = telefone(original);
    const cnpj = (original.match(/\b\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}\b/) || [])[0];
    if (!nome) return { faltando: ["o nome do fornecedor"], rotulo: "fornecedor" };
    return { recurso: "fornecedor", dados: { nome, ...(email ? { email } : {}), ...(tel ? { telefone: tel } : {}), ...(cnpj ? { cnpj } : {}) }, rotulo: "fornecedor" };
  }
  if (/\bproduto\b/.test(t)) {
    const nome = depois(original, "produto");
    const mp = original.match(/(?:pre[cç]o|valor|por)\s*(?:de|:)?\s*(?:r\$)?\s*([\d.]*\d(?:,\d{1,2})?)/i) || original.match(/r\$\s*([\d.]*\d(?:,\d{1,2})?)/i);
    const preco = mp ? brNum(mp[1]) : null;
    const me = original.match(/estoque\s*(?:inicial)?\s*(?:de|:)?\s*(\d+)/i) || original.match(/(\d+)\s*(?:unidades|un\b|pecas|peças)/i);
    const ms = original.match(/\bsku\s*:?\s*([\w.-]+)/i);
    const faltando = []; if (!nome) faltando.push("o nome do produto"); if (!preco) faltando.push("o preço de venda (ex.: preço 29,90)");
    if (faltando.length) return { faltando, rotulo: "produto" };
    const sku = ms ? ms[1].toUpperCase() : (norm(nome).replace(/[^a-z0-9]+/g, "").toUpperCase().slice(0, 12) || "PROD") + "-" + String(Date.now()).slice(-4);
    return { recurso: "produto", dados: { nome, sku, preco, ...(me ? { estoque: Number(me[1]) } : {}) }, rotulo: "produto", skuAuto: !ms };
  }
  return null;
}

async function interpretarEstoque(original, tenantId) {
  const t = norm(original);
  if (original.length > 250 || !/\bestoque\b|\bunidades?\b|\bproduto\b/.test(t) || !VERBO_ESTQ.test(t)) return null;
  if (/\b(despesa|receita|pedido|cliente|campanha|relatorio)\b/.test(t)) return null;
  const saida = /\b(baixe|baixar|retire|retirar|tire|diminua|diminuir|subtraia|saida)\b/.test(t);
  const qm = t.match(/\b(\d+)\s*(?:unidades?|un\b|pecas?)?\b/); const quantidade = qm ? Number(qm[1]) : null;
  const nm = original.match(/(?:estoque|produto)\s+(?:d[oa]s?|de)?\s*(.+?)\s*$/i) || original.match(/\b(?:unidades?|un)\s+(?:d[oa]s?|de)\s+(.+?)\s*$/i);
  let nome = nm ? nm[1].replace(/[.!?]+$/, "").replace(/^(produto|item)\s+/i, "").trim() : "";
  const faltando = []; if (!quantidade) faltando.push("a quantidade"); if (!nome) faltando.push("o nome do produto");
  if (faltando.length) return { faltando, rotulo: "movimento de estoque" };
  const [rows] = await pool.query("SELECT id, nome, estoque FROM products WHERE tenant_id = ? AND (nome LIKE ? OR sku = ?) ORDER BY (nome = ?) DESC, nome LIMIT 6", [tenantId, `%${nome}%`, nome, nome]);
  if (!rows.length) return { texto: `Não achei nenhum produto com o nome "${nome}". Confira o nome (ou cadastre o produto antes).` };
  if (rows.length > 1 && !rows.some(r => norm(r.nome) === norm(nome))) return { texto: `Achei mais de um produto parecido com "${nome}":\n${rows.map(r => `• ${r.nome} (id ${r.id}, estoque ${r.estoque})`).join("\n")}\n\nDiga o nome completo do que você quer.` };
  const p = rows.find(r => norm(r.nome) === norm(nome)) || rows[0];
  return { recurso: "ajuste_estoque", dados: { product_id: p.id, tipo: saida ? "saida" : "entrada", quantidade, motivo: "Pedido pelo chat da Aria" }, rotulo: "movimento de estoque", produto: p };
}

async function tentar(texto, tenantId, usuarioId, executarFerramenta) {
  let r = interpretarCadastro(String(texto || ""));
  if (!r) r = await interpretarEstoque(String(texto || ""), tenantId);
  if (!r) return null;
  if (r.texto) return { texto: r.texto, acaoProposta: null };
  if (r.faltando) return { texto: `Para preparar esse ${r.rotulo} ainda preciso d${r.faltando.length > 1 ? "e" : "e"}: ${r.faltando.join("; ")}.`, acaoProposta: null };
  const res = await executarFerramenta("propor_incluir_registro", { recurso: r.recurso, dados_json: JSON.stringify(r.dados) }, tenantId, usuarioId);
  if (!res || !res.proposta_criada) return { texto: `Não consegui preparar o ${r.rotulo}: ${res?.erro || "erro desconhecido"}.`, acaoProposta: null };
  return {
    texto: `Preparei a proposta de ${r.rotulo}. ${res.resumo}${r.skuAuto ? `\n\nComo você não informou o SKU, gerei ${r.dados.sku}; você pode ajustar depois.` : ""}\n\nNada foi gravado ainda. Confira o cartão abaixo e confirme com o seu PIN.`,
    acaoProposta: { proposta_id: res.proposta_id, tipo: res.tipo, resumo: res.resumo, analise_impacto: res.analise_impacto, nivel_risco: res.nivel_risco },
  };
}

module.exports = { interpretarCadastro, interpretarEstoque, tentar };
