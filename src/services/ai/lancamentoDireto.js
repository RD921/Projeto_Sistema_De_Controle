// Pedido claro de lançamento financeiro ("lance uma despesa de luz, R$ 350, vencimento 20/12/2026") é lido por regras,
// sem depender do modelo local, que às vezes responde "feito" sem chamar a ferramenta. Continua sendo só PROPOSTA (PIN confirma).
const norm = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const VERBO = /\b(lance|lancar|lanca|lancamento|registre|registrar|cadastre|cadastrar|inclua|incluir|adicione|adicionar|crie|criar|anote|anotar)\b/;
const DESPESA = /\b(despesa|gasto|conta a pagar|pagamento)\b/;
const RECEITA = /\b(receita|conta a receber|recebimento)\b/;
const OUTRO_ASSUNTO = /\b(estoque|produto|pedido|cliente|campanha|ticket|tarefa|fornecedor|envio)\b/;

const dois = (n) => String(n).padStart(2, "0");
const iso = (d) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;

function lerValor(t) {
  const m = t.match(/r\$\s*([\d.]*\d(?:,\d{1,2})?)/) || t.match(/([\d.]*\d,\d{2})\b/) || t.match(/(\d+(?:[.,]\d+)?)\s*reais/);
  if (!m) return null;
  const n = Number(m[1].replace(/\./g, "").replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : null;
}

function lerData(t, hoje) {
  let m = t.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/);
  if (m) {
    const ano = m[3] ? (m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3])) : hoje.getFullYear();
    const d = new Date(ano, Number(m[2]) - 1, Number(m[1]));
    return d.getMonth() === Number(m[2]) - 1 && d.getDate() === Number(m[1]) ? iso(d) : null;
  }
  if (/\bhoje\b/.test(t)) return iso(hoje);
  if (/\bamanha\b/.test(t)) return iso(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + 1));
  m = t.match(/\bdia (\d{1,2})\b/);
  if (m) {
    let d = new Date(hoje.getFullYear(), hoje.getMonth(), Number(m[1]));
    if (d < new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate())) d = new Date(hoje.getFullYear(), hoje.getMonth() + 1, Number(m[1]));
    return d.getDate() === Number(m[1]) ? iso(d) : null;
  }
  return null;
}

// Devolve null (não é um pedido de lançamento) ou { args } / { faltando:[...] }
function interpretar(texto, hoje = new Date()) {
  const original = String(texto || "");
  const t = norm(original);
  if (t.length > 400 || OUTRO_ASSUNTO.test(t) || !VERBO.test(t)) return null;
  const despesa = DESPESA.test(t), receita = RECEITA.test(t);
  if (despesa === receita) return null; // nenhum ou ambos: deixa para o modelo
  const tipo = despesa ? "despesa" : "receita";
  const d = original.match(/(?:despesa|gasto|conta a pagar|pagamento|receita|conta a receber|recebimento)\s*(?:de|do|da|com|referente a|:)?\s+([^,;\n]+?)(?=\s*(?:,|;|r\$|\d|valor|vencimento|venc\.?|categoria|$))/i);
  const descricao = d ? d[1].trim().replace(/^(de|do|da)\s+/i, "") : "";
  const c = original.match(/categoria\s*:?\s*([^,;\n.]+)/i);
  const args = { tipo, descricao: descricao || null, valor: lerValor(t), data_vencimento: lerData(t, hoje), categoria: c ? c[1].trim() : undefined };
  const faltando = [];
  if (!args.descricao) faltando.push("a descrição (ex.: conta de luz)");
  if (!args.valor) faltando.push("o valor (ex.: R$ 350,00)");
  if (!args.data_vencimento) faltando.push("a data de vencimento (ex.: 20/12/2026)");
  return faltando.length ? { faltando, tipo } : { args };
}

async function tentar(texto, tenantId, usuarioId, executarFerramenta) {
  const r = interpretar(texto);
  if (!r) return null;
  if (r.faltando) return { texto: `Para preparar esse lançamento de ${r.tipo} ainda preciso d${r.faltando.length > 1 ? "e" : "e"}: ${r.faltando.join("; ")}.`, acaoProposta: null };
  const res = await executarFerramenta("propor_lancamento_financeiro", r.args, tenantId, usuarioId);
  if (!res || !res.proposta_criada) return { texto: `Não consegui preparar o lançamento: ${res?.erro || "erro desconhecido"}.`, acaoProposta: null };
  return {
    texto: `Preparei a proposta de ${r.args.tipo}: ${r.args.descricao}, R$ ${r.args.valor.toFixed(2).replace(".", ",")}, vencimento ${r.args.data_vencimento.split("-").reverse().join("/")}${r.args.categoria ? `, categoria ${r.args.categoria}` : ""}.\n\nNada foi gravado ainda. Confira o cartão abaixo e confirme com o seu PIN.`,
    acaoProposta: { proposta_id: res.proposta_id, tipo: res.tipo, resumo: res.resumo, analise_impacto: res.analise_impacto, nivel_risco: res.nivel_risco },
  };
}

module.exports = { interpretar, tentar };
