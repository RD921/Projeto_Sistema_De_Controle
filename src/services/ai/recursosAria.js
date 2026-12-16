// src/services/ai/recursosAria.js
//
// Registro dos "recursos" do sistema que a ARIA pode INCLUIR e ALTERAR.
// Em vez de uma ferramenta por tabela, a ARIA usa duas ferramentas genéricas
// (propor_incluir_registro / propor_alterar_registro) e este arquivo diz, para cada
// recurso, quais campos existem, quais são obrigatórios e como gravar.
//
// Regras de segurança (valem para todos os recursos):
//  - A ARIA só PROPÕE. A gravação acontece em ariaAcoesController depois do PIN.
//  - Só colunas listadas aqui podem ser gravadas (nada de tenant_id, id, senha etc.).
//  - Toda consulta/gravação é filtrada pelo tenant.
//  - Não existe exclusão: só inclusão e alteração.
//  - Lançamentos financeiros de um mês já fechado não podem ser incluídos nem alterados.

const pool = require("../../config/db");

// ── Tipos de campo ───────────────────────────────────────────────────────────
// texto | numero | positivo | inteiro | data | bool | id:<recurso_ou_tabela> | enum:a,b,c
const HOJE = () => new Date().toISOString().slice(0, 10);
// O mysql2 devolve DATE como Date à meia-noite LOCAL; lê com getters locais para não "voltar um dia".
function dataTexto(v) {
  if (!(v instanceof Date)) return v;
  return `${v.getFullYear()}-${String(v.getMonth() + 1).padStart(2, "0")}-${String(v.getDate()).padStart(2, "0")}`;
}

function converter(tipo, valor, nome) {
  if (valor === null || valor === undefined || valor === "") return { vazio: true };
  const erro = (msg) => ({ erro: `${nome}: ${msg}` });
  if (tipo === "texto") {
    const t = String(valor).trim();
    return t ? { valor: t.slice(0, 500) } : { vazio: true };
  }
  if (tipo === "numero" || tipo === "positivo") {
    const n = Number(String(valor).replace(",", "."));
    if (!Number.isFinite(n)) return erro("precisa ser um número");
    if (tipo === "positivo" && n <= 0) return erro("precisa ser maior que zero");
    return { valor: Math.round(n * 100) / 100 };
  }
  if (tipo === "inteiro") {
    const n = Number(valor);
    if (!Number.isInteger(n) || n < 0) return erro("precisa ser um número inteiro (zero ou mais)");
    return { valor: n };
  }
  if (tipo === "data") {
    const t = String(valor).trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(t) || Number.isNaN(new Date(t).getTime())) return erro("use a data no formato AAAA-MM-DD");
    return { valor: t };
  }
  if (tipo === "bool") {
    if (typeof valor === "boolean") return { valor };
    const t = String(valor).toLowerCase();
    if (["true", "1", "sim", "ativo"].includes(t)) return { valor: true };
    if (["false", "0", "nao", "não", "inativo"].includes(t)) return { valor: false };
    return erro("use sim ou não");
  }
  if (tipo.startsWith("enum:")) {
    const opcoes = tipo.slice(5).split(",");
    const t = String(valor).trim().toLowerCase();
    return opcoes.includes(t) ? { valor: t } : erro(`valores aceitos: ${opcoes.join(", ")}`);
  }
  if (tipo.startsWith("id:")) {
    const n = Number(valor);
    return Number.isInteger(n) && n > 0 ? { valor: n } : erro("precisa ser o número (id) do registro");
  }
  return erro("tipo de campo desconhecido");
}

// ── Catálogo ─────────────────────────────────────────────────────────────────
// incluir: { obrigatorios, campos }   alterar: { campos }
// tabela/nome: usados no resumo e na busca. refs: campos id:<tabela> verificados no tenant.
const STATUS_PEDIDO = "pendente,pago,cancelado,enviado,finalizado";
const STATUS_ENVIO = "aguardando_separacao,em_separacao,conferencia,em_embalagem,pronto_expedicao,despachado,em_transito,saiu_entrega,entregue,cancelado,devolvido,extraviado,endereco_invalido,aguardando_informacao,tentativa_entrega,entrega_recusada,problema_transporte";
const STATUS_TICKET = "novo,em_atendimento,aguardando_cliente,aguardando_empresa,resolvido,encerrado,reaberto";
const STATUS_LEAD = "novo,contactado,engajado,qualificado,oportunidade,cliente,perdido,inativo";

const RECURSOS = {
  produto: {
    setor: "Produtos", rotulo: "produto", tabela: "products", nome: "nome",
    incluir: { obrigatorios: ["nome", "sku", "preco"], campos: { nome: "texto", descricao: "texto", sku: "texto", preco: "positivo", estoque: "inteiro", custo_unitario: "positivo", codigo_barras: "texto" } },
    alterar: { campos: { nome: "texto", descricao: "texto", preco: "positivo", ativo: "bool", custo_unitario: "positivo", codigo_barras: "texto" } },
    dica: "Para mudar a quantidade em estoque use o recurso ajuste_estoque.",
  },
  ajuste_estoque: {
    setor: "Estoque", rotulo: "ajuste de estoque", tabela: "products", nome: "nome", soIncluir: true,
    incluir: { obrigatorios: ["product_id", "tipo", "quantidade"], campos: { product_id: "id:products", tipo: "enum:entrada,saida,ajuste", quantidade: "inteiro", motivo: "texto" } },
    dica: "tipo: entrada soma, saida subtrai, ajuste define a quantidade final.",
  },
  cliente: {
    setor: "Clientes", rotulo: "cliente", tabela: "customers", nome: "nome",
    incluir: { obrigatorios: ["nome", "email"], campos: { nome: "texto", email: "texto", telefone: "texto" } },
    alterar: { campos: { nome: "texto", email: "texto", telefone: "texto", ativo: "bool" } },
  },
  pedido: {
    setor: "Pedidos", rotulo: "pedido", tabela: "orders",
    incluir: { obrigatorios: ["customer_id", "items"], campos: { customer_id: "id:customers", observacao: "texto" }, itens: true },
    alterar: { campos: { status: `enum:${STATUS_PEDIDO}` } },
    dica: "items é uma lista de {product_id, quantidade}. O preço vem do cadastro do produto e o estoque é baixado.",
  },
  lancamento_financeiro: {
    setor: "Financeiro", rotulo: "lançamento financeiro", tabela: "financial_entries", nome: "descricao", soAlterar: true,
    alterar: { campos: { status: "enum:pendente,pago", valor: "positivo", data_vencimento: "data", descricao: "texto", categoria: "texto" } },
    dica: "Para criar um lançamento novo use propor_lancamento_financeiro. Marcar status=pago registra a data de pagamento de hoje.",
  },
  negociacao_crm: {
    setor: "CRM", rotulo: "oportunidade do CRM", tabela: "crm_deals", nome: "titulo",
    incluir: { obrigatorios: ["customer_id", "titulo"], campos: { customer_id: "id:customers", titulo: "texto", valor: "numero" } },
    alterar: { campos: { titulo: "texto", valor: "numero", estagio: "enum:prospeccao,qualificacao,proposta,negociacao,ganho,perdido", motivo_perda: "texto" } },
  },
  tarefa_crm: {
    setor: "CRM", rotulo: "tarefa do CRM", tabela: "crm_tasks", nome: "titulo",
    incluir: { obrigatorios: ["titulo"], campos: { titulo: "texto", prazo: "data", customer_id: "id:customers", deal_id: "id:crm_deals" } },
    alterar: { campos: { titulo: "texto", prazo: "data", concluida: "bool" } },
  },
  lead: {
    setor: "Marketing", rotulo: "lead de marketing", tabela: "marketing_leads", nome: "nome",
    incluir: { obrigatorios: ["nome"], campos: { nome: "texto", email: "texto", telefone: "texto", empresa: "texto", interesse: "texto", valor_estimado: "numero", origem: "texto", canal: "texto" } },
    alterar: { campos: { nome: "texto", email: "texto", telefone: "texto", empresa: "texto", interesse: "texto", proxima_acao: "texto", status: `enum:${STATUS_LEAD}` } },
    dica: "Informe e-mail ou telefone ao incluir.",
  },
  ticket_sac: {
    setor: "SAC", rotulo: "ticket de atendimento", tabela: "sac_tickets", nome: "assunto",
    incluir: { obrigatorios: ["assunto"], campos: { assunto: "texto", descricao: "texto", categoria: "texto", prioridade: "enum:baixa,normal,alta,urgente", canal: "texto", customer_id: "id:customers", order_id: "id:orders" } },
    alterar: { campos: { status: `enum:${STATUS_TICKET}`, prioridade: "enum:baixa,normal,alta,urgente" } },
  },
  fornecedor: {
    setor: "Compras", rotulo: "fornecedor", tabela: "compras_fornecedores", nome: "nome",
    incluir: { obrigatorios: ["nome"], campos: { nome: "texto", cnpj: "texto", contato: "texto", telefone: "texto", email: "texto", prazo_entrega_dias: "inteiro" } },
    alterar: { campos: { nome: "texto", cnpj: "texto", contato: "texto", telefone: "texto", email: "texto", prazo_entrega_dias: "inteiro", ativo: "bool" } },
  },
  envio: {
    setor: "Logística", rotulo: "envio", tabela: "logistics_shipments", nome: "tracking_code",
    incluir: { obrigatorios: ["order_id"], campos: { order_id: "id:orders", carrier_id: "id:logistics_carriers", warehouse_id: "id:logistics_warehouses", prioridade: "texto", peso_kg: "numero", volumes: "inteiro", frete_valor: "numero", data_prevista: "data" } },
    alterar: { campos: { status: `enum:${STATUS_ENVIO}`, tracking_code: "texto", data_prevista: "data" } },
  },
  transportadora: {
    setor: "Logística", rotulo: "transportadora", tabela: "logistics_carriers", nome: "nome", soIncluir: true,
    incluir: { obrigatorios: ["nome"], campos: { nome: "texto", cnpj: "texto", contato: "texto", prazo_medio_dias: "inteiro", custo_medio: "numero" } },
  },
};

// Mesma chave que as rotas do painel exigem (admin sempre passa). Recurso sem chave = qualquer usuário logado,
// como já acontece hoje em Clientes e Pedidos.
const PERMISSOES = {
  lancamento_financeiro: "financeiro.editar",
  negociacao_crm: "crm.editar", tarefa_crm: "crm.editar", lead: "marketing.editar", ticket_sac: "sac.editar",
  fornecedor: "logistica.editar", envio: "logistica.editar", transportadora: "logistica.editar",
};
const permissaoDe = (recurso) => PERMISSOES[recurso] || null;

function listarRecursos(operacao) {
  return Object.entries(RECURSOS).filter(([, r]) => r[operacao]).map(([k]) => k);
}

// Texto para a descrição das ferramentas (o modelo precisa saber os campos de cada recurso)
function descreverRecursos(operacao) {
  return Object.entries(RECURSOS).filter(([, r]) => r[operacao]).map(([k, r]) => {
    const def = r[operacao];
    const campos = Object.entries(def.campos).map(([c, t]) => {
      const t2 = t.startsWith("id:") ? "id" : t.startsWith("enum:") ? t.slice(5).split(",").slice(0, 6).join("|") + (t.split(",").length > 6 ? "|..." : "") : t;
      return `${c}${def.obrigatorios?.includes(c) ? "*" : ""} (${t2})`;
    });
    if (def.itens) campos.push("items* (lista de {product_id, quantidade})");
    return `- ${k} [${r.setor}]: ${campos.join(", ")}${r.dica ? `. ${r.dica}` : ""}`;
  }).join("\n");
}

// ── Validação ────────────────────────────────────────────────────────────────
async function validar(recurso, operacao, dados, tenantId) {
  const r = RECURSOS[recurso];
  if (!r) return { erro: `Recurso '${recurso}' não existe. Use um destes: ${listarRecursos(operacao).join(", ")}.` };
  const def = r[operacao];
  if (!def) return { erro: `O recurso '${recurso}' não aceita a operação '${operacao}'.` };
  if (!dados || typeof dados !== "object" || Array.isArray(dados)) return { erro: "Envie os dados como um objeto com os campos do recurso." };

  const limpos = {};
  const erros = [];
  for (const [campo, tipo] of Object.entries(def.campos)) {
    if (!(campo in dados)) continue;
    const c = converter(tipo, dados[campo], campo);
    if (c.erro) erros.push(c.erro);
    else if (!c.vazio) limpos[campo] = c.valor;
    else if (operacao === "alterar") limpos[campo] = null; // alterar para vazio = limpar o campo
  }
  const desconhecidos = Object.keys(dados).filter(k => !(k in def.campos) && !(def.itens && k === "items"));
  if (desconhecidos.length) erros.push(`Campos não permitidos: ${desconhecidos.join(", ")}.`);

  if (operacao === "incluir") {
    for (const o of def.obrigatorios || []) {
      if (o === "items") continue;
      if (limpos[o] === undefined) erros.push(`${o} é obrigatório.`);
    }
  } else {
    if (Object.keys(limpos).length === 0) erros.push("Informe ao menos um campo para alterar.");
    for (const [c, v] of Object.entries(limpos)) {
      if (v === null && ["nome", "titulo", "preco", "valor", "status", "descricao", "assunto"].includes(c) && recurso !== "negociacao_crm") {
        erros.push(`${c} não pode ficar vazio.`);
      }
    }
  }

  let itens = null;
  if (def.itens) {
    if (!Array.isArray(dados.items) || dados.items.length === 0) erros.push("items é obrigatório: lista de {product_id, quantidade}.");
    else {
      itens = [];
      for (const it of dados.items) {
        const pid = Number(it?.product_id), q = Number(it?.quantidade);
        if (!Number.isInteger(pid) || pid <= 0 || !Number.isInteger(q) || q <= 0) { erros.push("Cada item precisa de product_id e quantidade inteira maior que zero."); break; }
        itens.push({ product_id: pid, quantidade: q });
      }
    }
  }
  if (erros.length) return { erro: erros.join(" ") };

  // Referências precisam existir neste tenant
  for (const [campo, tipo] of Object.entries(def.campos)) {
    if (!tipo.startsWith("id:") || limpos[campo] == null) continue;
    const tabela = tipo.slice(3);
    const [[ok]] = await pool.query(`SELECT id FROM ${tabela} WHERE id = ? AND tenant_id = ?`, [limpos[campo], tenantId]);
    if (!ok) return { erro: `${campo} ${limpos[campo]} não existe nesta empresa.` };
  }
  return { dados: limpos, itens };
}

// ── Fechamento: bloqueia mexer em mês já fechado ─────────────────────────────
async function mesFechado(tenantId, data) {
  if (!data) return false;
  try {
    const [[r]] = await pool.query(
      "SELECT id FROM fechamentos_caixa WHERE tenant_id = ? AND competencia = ? AND status = 'fechado'",
      [tenantId, String(dataTexto(data)).slice(0, 7)]
    );
    return !!r;
  } catch { return false; } // tabela ainda não existe = nada foi fechado
}

// ── Prévia (usada na proposta, antes do PIN) ─────────────────────────────────
async function buscarRegistro(recurso, tenantId, id) {
  const r = RECURSOS[recurso];
  const [[linha]] = await pool.query(`SELECT * FROM ${r.tabela} WHERE id = ? AND tenant_id = ?`, [id, tenantId]);
  return linha || null;
}

function nomeDoRegistro(recurso, linha) {
  const r = RECURSOS[recurso];
  return (r.nome && linha?.[r.nome]) || `#${linha?.id}`;
}

async function preverInclusao(recurso, tenantId, dados, itens) {
  const r = RECURSOS[recurso];
  const alertas = [];
  let risco = "baixo";

  if (recurso === "produto") {
    const [[dup]] = await pool.query("SELECT id, nome FROM products WHERE tenant_id = ? AND sku = ?", [tenantId, dados.sku]);
    if (dup) return { erro: `Já existe o produto "${dup.nome}" com o SKU ${dados.sku} (id ${dup.id}).` };
  }
  if (recurso === "cliente") {
    const [[dup]] = await pool.query("SELECT id, nome FROM customers WHERE tenant_id = ? AND email = ?", [tenantId, dados.email]);
    if (dup) return { erro: `Já existe o cliente "${dup.nome}" com o e-mail ${dados.email} (id ${dup.id}).` };
  }
  if (recurso === "lead" && !dados.email && !dados.telefone) return { erro: "Informe e-mail ou telefone do lead." };
  if (recurso === "ajuste_estoque") {
    const p = await buscarRegistro("produto", tenantId, dados.product_id);
    const atual = Number(p.estoque);
    const novo = dados.tipo === "entrada" ? atual + dados.quantidade : dados.tipo === "saida" ? atual - dados.quantidade : dados.quantidade;
    if (novo < 0) return { erro: `Estoque insuficiente: "${p.nome}" tem ${atual} e a saída é de ${dados.quantidade}.` };
    if (dados.tipo === "ajuste" && atual > 0 && Math.abs(novo - atual) / atual > 0.5) { risco = "medio"; alertas.push(`O ajuste muda o estoque em mais de 50% (${atual} → ${novo}).`); }
    if (novo <= 10) alertas.push(`Depois do ajuste o estoque fica em ${novo} (nível baixo).`);
    return { risco, alertas, resumo: `Ajuste de estoque (${dados.tipo}) de "${p.nome}": ${atual} → ${novo}${dados.motivo ? ` — ${dados.motivo}` : ""}.` };
  }
  if (recurso === "pedido") {
    let total = 0;
    const linhas = [];
    for (const it of itens) {
      const p = await buscarRegistro("produto", tenantId, it.product_id);
      if (!p || p.ativo === 0) return { erro: `Produto ${it.product_id} não encontrado ou inativo.` };
      if (Number(p.estoque) < it.quantidade) return { erro: `Estoque insuficiente de "${p.nome}": tem ${p.estoque}, o pedido pede ${it.quantidade}.` };
      total += Number(p.preco) * it.quantidade;
      linhas.push(`${it.quantidade}x ${p.nome}`);
      if (Number(p.estoque) - it.quantidade <= 10) alertas.push(`"${p.nome}" ficará com ${Number(p.estoque) - it.quantidade} em estoque.`);
    }
    const cli = await buscarRegistro("cliente", tenantId, dados.customer_id);
    return { risco, alertas, resumo: `Criar pedido para ${cli?.nome || `cliente #${dados.customer_id}`}: ${linhas.join(", ")} — total R$ ${total.toFixed(2)}.`, total };
  }
  if (recurso === "tarefa_crm" || recurso === "negociacao_crm") { /* sem checagem extra */ }

  const descricao = Object.entries(dados).map(([k, v]) => `${k}: ${v}`).join("; ");
  return { risco, alertas, resumo: `Incluir ${r.rotulo} — ${descricao}.` };
}

// O MySQL devolve DECIMAL como texto ("45.00") e BOOLEAN como 0/1; compara pelo valor, não pelo texto.
function iguais(a, b) {
  if (a == null || b == null) return a == null && b == null;
  if (typeof b === "boolean" || typeof a === "boolean") return Number(a) === Number(b);
  if (typeof b === "number") return Number(a) === b;
  return String(a) === String(b);
}

async function preverAlteracao(recurso, tenantId, id, dados) {
  const r = RECURSOS[recurso];
  const atual = await buscarRegistro(recurso, tenantId, id);
  if (!atual) return { erro: `${r.rotulo[0].toUpperCase() + r.rotulo.slice(1)} ${id} não encontrado nesta empresa.` };

  const alertas = [];
  let risco = "baixo";
  const mudancas = [];
  for (const [c, novo] of Object.entries(dados)) {
    const antes = atual[c];
    const antesTxt = dataTexto(antes);
    if (iguais(antesTxt, novo)) continue;
    mudancas.push({ campo: c, de: antesTxt ?? null, para: novo });
  }
  if (!mudancas.length) return { erro: "Os valores informados já são os que estão cadastrados; nada para alterar." };

  const mudou = (c) => mudancas.find(m => m.campo === c);

  if (recurso === "lancamento_financeiro") {
    if (await mesFechado(tenantId, atual.data_vencimento) || (dados.data_vencimento && await mesFechado(tenantId, dados.data_vencimento))) {
      return { erro: "Esse lançamento pertence a um mês com o caixa já fechado, e não pode ser alterado pela Aria." };
    }
    if (mudou("valor")) { risco = "medio"; alertas.push(`O valor muda de R$ ${Number(atual.valor).toFixed(2)} para R$ ${Number(dados.valor).toFixed(2)}.`); }
    if (mudou("status") && dados.status === "pago") alertas.push("Ao marcar como pago, a data de pagamento será hoje.");
  }
  if (recurso === "produto" && mudou("preco") && Number(atual.preco) > 0) {
    const variacao = Math.abs(Number(dados.preco) - Number(atual.preco)) / Number(atual.preco);
    if (variacao > 0.3) { risco = "alto"; alertas.push(`O preço muda ${(variacao * 100).toFixed(0)}% (R$ ${Number(atual.preco).toFixed(2)} → R$ ${Number(dados.preco).toFixed(2)}).`); }
    else if (variacao > 0.1) risco = "medio";
  }
  if (recurso === "produto" && mudou("ativo") && dados.ativo === false) { risco = "medio"; alertas.push("Produto inativo deixa de aparecer para venda."); }
  if (recurso === "pedido" && mudou("status")) {
    if (dados.status === "cancelado") { risco = "alto"; alertas.push("Cancelar o pedido não devolve o estoque automaticamente; ajuste o estoque depois, se for o caso."); }
    if (dados.status === "pago") alertas.push("Marcar como pago dispara as automações de pedido pago.");
  }
  if (recurso === "negociacao_crm" && mudou("estagio") && dados.estagio === "perdido" && !dados.motivo_perda) alertas.push("Sem motivo da perda informado.");
  if (recurso === "envio" && mudou("status") && ["cancelado", "extraviado", "devolvido"].includes(dados.status)) { risco = "medio"; alertas.push(`O envio será marcado como ${dados.status}.`); }

  const nome = nomeDoRegistro(recurso, atual);
  const texto = mudancas.map(m => `${m.campo}: ${m.de ?? "(vazio)"} → ${m.para ?? "(vazio)"}`).join("; ");
  return { risco, alertas, mudancas, resumo: `Alterar ${r.rotulo} "${nome}" (id ${id}): ${texto}.` };
}

// ── Execução (chamada só depois do PIN) ──────────────────────────────────────
async function executarInclusao(recurso, tenantId, usuarioId, dados, itens) {
  if (recurso === "produto") {
    const [r] = await pool.query("INSERT INTO products (nome, descricao, sku, preco, estoque, custo_unitario, codigo_barras, tenant_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      [dados.nome, dados.descricao || null, dados.sku, dados.preco, dados.estoque || 0, dados.custo_unitario || 0, dados.codigo_barras || null, tenantId]);
    return { id: r.insertId, mensagem: `Produto "${dados.nome}" criado.` };
  }
  if (recurso === "ajuste_estoque") {
    const { ajustarEstoque } = require("../estoqueService");
    const res = await ajustarEstoque({ tenantId, userId: usuarioId, productId: dados.product_id, tipo: dados.tipo, quantidade: dados.quantidade, motivo: dados.motivo ? `Aria: ${dados.motivo}` : "Ajuste feito pela Aria" });
    return { ...res, mensagem: `Estoque ajustado (${res.estoque_anterior} → ${res.estoque_novo}).` };
  }
  if (recurso === "cliente") {
    const [r] = await pool.query("INSERT INTO customers (nome, email, telefone, tenant_id) VALUES (?, ?, ?, ?)",
      [dados.nome, dados.email, dados.telefone || null, tenantId]);
    return { id: r.insertId, mensagem: `Cliente "${dados.nome}" cadastrado.` };
  }
  if (recurso === "pedido") return criarPedido(tenantId, dados, itens);
  if (recurso === "negociacao_crm") {
    const [r] = await pool.query("INSERT INTO crm_deals (tenant_id, customer_id, titulo, valor) VALUES (?, ?, ?, ?)",
      [tenantId, dados.customer_id, dados.titulo, dados.valor ?? null]);
    return { id: r.insertId, mensagem: `Oportunidade "${dados.titulo}" criada.` };
  }
  if (recurso === "tarefa_crm") {
    const [r] = await pool.query("INSERT INTO crm_tasks (tenant_id, customer_id, deal_id, titulo, prazo, responsavel_id) VALUES (?, ?, ?, ?, ?, ?)",
      [tenantId, dados.customer_id || null, dados.deal_id || null, dados.titulo, dados.prazo || null, usuarioId || null]);
    return { id: r.insertId, mensagem: `Tarefa "${dados.titulo}" criada.` };
  }
  if (recurso === "lead") {
    const leads = require("../marketing/leadService");
    const r = await leads.criarLead(tenantId, { ...dados, origem: dados.origem || "Aria" }, { userId: usuarioId });
    return { id: r.id, mensagem: r.duplicado ? "Esse contato já existia; os dados foram completados no lead existente." : `Lead "${dados.nome}" criado.` };
  }
  if (recurso === "ticket_sac") {
    const [r] = await pool.query(
      `INSERT INTO sac_tickets (tenant_id, customer_id, order_id, assunto, descricao, categoria, prioridade, canal, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'novo')`,
      [tenantId, dados.customer_id || null, dados.order_id || null, dados.assunto, dados.descricao || null, dados.categoria || "outros", dados.prioridade || "normal", dados.canal || "chat"]);
    try { await pool.query("INSERT INTO sac_ticket_historico (ticket_id, usuario_id, evento, valor_anterior, valor_novo) VALUES (?, ?, 'Ticket criado', NULL, 'novo')", [r.insertId, usuarioId || null]); } catch { /* histórico não trava */ }
    return { id: r.insertId, mensagem: `Ticket "${dados.assunto}" aberto.` };
  }
  if (recurso === "fornecedor") {
    const [r] = await pool.query("INSERT INTO compras_fornecedores (tenant_id, nome, cnpj, contato, telefone, email, prazo_entrega_dias) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [tenantId, dados.nome, dados.cnpj || null, dados.contato || null, dados.telefone || null, dados.email || null, dados.prazo_entrega_dias ?? null]);
    return { id: r.insertId, mensagem: `Fornecedor "${dados.nome}" cadastrado.` };
  }
  if (recurso === "envio") {
    const [r] = await pool.query(
      `INSERT INTO logistics_shipments (tenant_id, order_id, warehouse_id, carrier_id, prioridade, peso_kg, volumes, frete_valor, data_prevista)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [tenantId, dados.order_id, dados.warehouse_id || null, dados.carrier_id || null, dados.prioridade || "normal", dados.peso_kg ?? null, dados.volumes || 1, dados.frete_valor ?? null, dados.data_prevista || null]);
    return { id: r.insertId, mensagem: "Envio criado (aguardando separação)." };
  }
  if (recurso === "transportadora") {
    const [r] = await pool.query("INSERT INTO logistics_carriers (tenant_id, nome, cnpj, contato, prazo_medio_dias, custo_medio) VALUES (?, ?, ?, ?, ?, ?)",
      [tenantId, dados.nome, dados.cnpj || null, dados.contato || null, dados.prazo_medio_dias ?? null, dados.custo_medio ?? null]);
    return { id: r.insertId, mensagem: `Transportadora "${dados.nome}" cadastrada.` };
  }
  throw new Error(`Inclusão de '${recurso}' não implementada.`);
}

async function criarPedido(tenantId, dados, itens) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [o] = await conn.query("INSERT INTO orders (customer_id, total, observacao, tenant_id) VALUES (?, 0, ?, ?)",
      [dados.customer_id, dados.observacao || null, tenantId]);
    let total = 0;
    const baixos = [];
    for (const it of itens) {
      const [[p]] = await conn.query("SELECT id, nome, preco, estoque FROM products WHERE id = ? AND tenant_id = ? AND ativo = TRUE FOR UPDATE", [it.product_id, tenantId]);
      if (!p) throw new Error(`Produto ${it.product_id} não encontrado.`);
      if (p.estoque < it.quantidade) throw new Error(`Estoque insuficiente de "${p.nome}" (tem ${p.estoque}).`);
      total += p.preco * it.quantidade;
      await conn.query("INSERT INTO order_items (order_id, product_id, quantidade, preco_unitario) VALUES (?, ?, ?, ?)", [o.insertId, p.id, it.quantidade, p.preco]);
      await conn.query("UPDATE products SET estoque = estoque - ? WHERE id = ? AND tenant_id = ?", [it.quantidade, p.id, tenantId]);
      if (p.estoque - it.quantidade <= 10) baixos.push({ product_id: p.id, nome: p.nome, estoque: p.estoque - it.quantidade });
    }
    await conn.query("UPDATE orders SET total = ? WHERE id = ?", [total, o.insertId]);
    await conn.commit();
    try {
      const ev = require("../../automation/engine/EventDispatcher");
      ev.dispatch("ORDER_CREATED", tenantId, { orderId: o.insertId, customer_id: dados.customer_id, total, items: itens }).catch(() => {});
      baixos.forEach(b => ev.dispatch("STOCK_LOW", tenantId, b).catch(() => {}));
    } catch { /* automações não travam o pedido */ }
    return { id: o.insertId, total, mensagem: `Pedido #${o.insertId} criado, total R$ ${Number(total).toFixed(2)}.` };
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally { conn.release(); }
}

async function executarAlteracao(recurso, tenantId, usuarioId, id, dados) {
  const r = RECURSOS[recurso];
  const atual = await buscarRegistro(recurso, tenantId, id);
  if (!atual) throw new Error("Registro não encontrado no momento da confirmação.");

  if (recurso === "lead") {
    const leads = require("../marketing/leadService");
    const { status, ...resto } = dados;
    if (Object.keys(resto).length) await leads.editarLead(tenantId, id, resto, usuarioId);
    if (status) await leads.mudarStatus(tenantId, id, status, { userId: usuarioId, motivo: "Alterado pela Aria" });
    return { id, mensagem: "Lead atualizado." };
  }

  const sets = { ...dados };
  const eventos = [];

  if (recurso === "lancamento_financeiro") {
    if (await mesFechado(tenantId, atual.data_vencimento) || (dados.data_vencimento && await mesFechado(tenantId, dados.data_vencimento))) {
      throw new Error("O mês deste lançamento foi fechado depois da proposta; nada foi alterado.");
    }
    if (dados.status === "pago") sets.data_pagamento = HOJE();
    if (dados.status === "pendente") sets.data_pagamento = null;
  }
  if (recurso === "negociacao_crm" && dados.estagio) {
    const fechando = ["ganho", "perdido"].includes(dados.estagio);
    sets.closed_at = fechando ? new Date() : null;
    sets.motivo_perda = dados.estagio === "perdido" ? (dados.motivo_perda || null) : null;
    eventos.push(["deal_stage_changed", { deal_id: id, customer_id: atual.customer_id, novo_estagio: dados.estagio, valor: atual.valor }]);
    if (dados.estagio === "ganho") eventos.push(["deal_won", { deal_id: id, customer_id: atual.customer_id, titulo: atual.titulo, valor: atual.valor }]);
    if (dados.estagio === "perdido") eventos.push(["deal_lost", { deal_id: id, customer_id: atual.customer_id, titulo: atual.titulo, motivo_perda: dados.motivo_perda }]);
  }
  if (recurso === "ticket_sac" && dados.status) {
    if (dados.status === "resolvido") sets.resolvido_em = new Date();
    if (dados.status === "encerrado") sets.encerrado_em = new Date();
    if (dados.status === "reaberto") sets.reaberto_em = new Date();
  }
  if (recurso === "pedido" && dados.status === "pago" && atual.status !== "pago") eventos.push(["ORDER_PAID", { orderId: id }]);

  const colunas = Object.keys(sets);
  await pool.query(`UPDATE ${r.tabela} SET ${colunas.map(c => `${c} = ?`).join(", ")} WHERE id = ? AND tenant_id = ?`,
    [...colunas.map(c => sets[c]), id, tenantId]);

  if (recurso === "ticket_sac" && dados.status && dados.status !== atual.status) {
    try { await pool.query("INSERT INTO sac_ticket_historico (ticket_id, usuario_id, evento, valor_anterior, valor_novo) VALUES (?, ?, 'Status alterado', ?, ?)", [id, usuarioId || null, atual.status, dados.status]); } catch { /* histórico não trava */ }
  }
  if (recurso === "envio" && dados.status && dados.status !== atual.status) {
    try { await pool.query("INSERT INTO logistics_tracking_events (tenant_id, shipment_id, evento, descricao) VALUES (?, ?, ?, 'Alterado pela Aria')", [tenantId, id, dados.status]); } catch { /* rastreio não trava */ }
  }
  if (eventos.length) {
    try {
      const ev = require("../../automation/engine/EventDispatcher");
      for (const [nome, payload] of eventos) ev.dispatch(nome, tenantId, payload).catch(() => {});
    } catch { /* automações não travam a alteração */ }
  }
  return { id, mensagem: `${r.rotulo[0].toUpperCase() + r.rotulo.slice(1)} atualizado.` };
}

module.exports = {
  RECURSOS, listarRecursos, descreverRecursos, validar, preverInclusao, preverAlteracao,
  executarInclusao, executarAlteracao, mesFechado, permissaoDe, _interno: { converter },
};
