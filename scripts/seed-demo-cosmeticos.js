/**
 * Dados de TESTE para uma loja de cosméticos: 100 produtos (1 unidade de cada),
 * caixa de R$ 20.000,00 e orçamento de compras de R$ 30.000,00.
 *
 *   node scripts/seed-demo-cosmeticos.js              -> cria (empresa 1)
 *   node scripts/seed-demo-cosmeticos.js --empresa 2  -> cria na empresa 2
 *   node scripts/seed-demo-cosmeticos.js --remover    -> apaga só o que este script criou
 *
 * Tudo que o script cria é marcado (SKU "COS-###" e descrição "[TESTE]"), então dá para remover depois.
 * Rodar de novo não duplica nada.
 */
require("dotenv").config();
const pool = require("../src/config/db");

const arg = (n) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : null; };
const TENANT = parseInt(arg("--empresa"), 10) || 1;
const REMOVER = process.argv.includes("--remover");

const LINHAS = [
  ["Shampoo", ["Hidratação Profunda", "Controle da Oleosidade", "Antiqueda", "Cachos Definidos", "Brilho Intenso", "Reparação Total", "Anticaspa", "Cabelos Loiros", "Nutrição Leve", "Premium Argan"]],
  ["Condicionador", ["Hidratação Profunda", "Controle do Frizz", "Antiqueda", "Cachos Definidos", "Brilho Intenso", "Reparação Total", "Cabelos Loiros", "Nutrição Leve", "Liso Perfeito", "Premium Argan"]],
  ["Perfume", ["Floral 50ml", "Amadeirado 100ml", "Cítrico 50ml", "Oriental 100ml", "Fresh 50ml", "Baunilha 100ml", "Noite 50ml", "Marine 100ml", "Gold Edition 100ml", "Prestige Extrait 50ml"]],
  ["Hidratante", ["Corporal Aveia", "Corporal Karité", "Facial Ácido Hialurônico", "Facial Oil-Free", "Mãos e Unhas", "Pés Macios", "Corporal Cacau", "Facial Noite", "Corporal Firmador", "Facial Antissinais Premium"]],
  ["Maquiagem", ["Base Líquida", "Corretivo", "Pó Compacto", "Batom Matte", "Gloss Labial", "Máscara de Cílios", "Paleta de Sombras", "Blush", "Iluminador", "Kit Pincéis Profissional"]],
  ["Sérum", ["Vitamina C", "Ácido Hialurônico", "Niacinamida", "Retinol", "Antioxidante", "Clareador", "Controle de Poros", "Capilar Pontas", "Olhos", "Reconstrutor Premium"]],
  ["Protetor Solar", ["Facial FPS 30", "Facial FPS 50", "Corporal FPS 30", "Corporal FPS 50", "Toque Seco FPS 60", "Com Cor FPS 50", "Infantil FPS 50", "Spray FPS 30", "Stick FPS 50", "Facial Premium FPS 70"]],
  ["Capilar", ["Máscara de Hidratação", "Leave-in", "Óleo Reparador", "Creme de Pentear", "Ampola de Tratamento", "Tônico Antiqueda", "Spray Térmico", "Finalizador de Cachos", "Mousse Modelador", "Tratamento Intensivo Premium"]],
  ["Corpo e Banho", ["Sabonete Líquido", "Esfoliante Corporal", "Óleo Corporal", "Loção Pós-Banho", "Sais de Banho", "Body Splash", "Creme para Mãos", "Desodorante Roll-on", "Gel de Banho", "Esfoliante Premium"]],
  ["Kit", ["Cuidado Facial", "Cabelos Hidratados", "Presente Perfume", "Maquiagem Iniciante", "Skincare Completo", "Spa em Casa", "Cabelos Cacheados", "Viagem", "Noiva", "Luxo Edição Limitada"]],
];

// Preços de venda determinísticos entre R$ 20,00 e R$ 699,90, somando exatamente R$ 9.001,00 (média R$ 90,01).
function precos() {
  const n = 100, total = 900100; // em centavos
  const base = [];
  for (let i = 0; i < n; i++) {
    const t = i % 10;                   // posição na linha: 0 = básico ... 9 = premium
    base.push(2000 + t * t * 55 + ((i * 37) % 17) * 100);
  }
  // fixa os extremos pedidos
  base[0] = 2000;
  base[99] = 69990;
  let soma = base.reduce((a, b) => a + b, 0);
  let resto = total - soma;
  // distribui a diferença em centavos pelos itens intermediários, respeitando os limites
  const livres = base.map((_, i) => i).filter(i => i !== 0 && i !== 99);
  let k = 0;
  while (resto !== 0 && k < 100000) {
    const i = livres[k % livres.length];
    const passo = resto > 0 ? Math.min(resto, 100) : Math.max(resto, -100);
    const novo = base[i] + passo;
    if (novo >= 2000 && novo <= 69990) { base[i] = novo; resto -= passo; }
    k++;
  }
  return base.map(c => c / 100);
}

async function main() {
  const [[t]] = await pool.query("SELECT id, nome FROM tenants WHERE id = ?", [TENANT]);
  if (!t) { console.error(`Empresa ${TENANT} não existe.`); process.exit(1); }

  if (REMOVER) {
    const [p] = await pool.query("DELETE FROM products WHERE tenant_id = ? AND sku LIKE 'COS-%' AND descricao LIKE '[TESTE]%'", [TENANT]);
    const [f] = await pool.query("DELETE FROM financial_entries WHERE tenant_id = ? AND descricao LIKE '[TESTE]%'", [TENANT]);
    const [b] = await pool.query("DELETE FROM budgets WHERE tenant_id = ? AND categoria = 'compras_teste'", [TENANT]);
    console.log(`Removido: ${p.affectedRows} produtos, ${f.affectedRows} lançamentos, ${b.affectedRows} orçamento(s) de teste.`);
    return;
  }

  const lista = precos();
  let n = 0, criados = 0;
  for (const [linha, variacoes] of LINHAS) {
    for (const v of variacoes) {
      n++;
      const sku = "COS-" + String(n).padStart(3, "0");
      const [r] = await pool.query(
        "INSERT IGNORE INTO products (tenant_id, nome, descricao, sku, preco, estoque, ativo) VALUES (?, ?, ?, ?, ?, 1, 1)",
        [TENANT, `${linha} ${v}`, `[TESTE] ${linha} ${v}`, sku, lista[n - 1]]);
      criados += r.affectedRows;
    }
  }

  // Financeiro: caixa (receita paga de saldo inicial) e orçamento de compras do mês
  const [[cc]] = await pool.query("SELECT id FROM cost_centers WHERE tenant_id = ? ORDER BY id LIMIT 1", [TENANT]);
  if (!cc) { console.error("A empresa não tem centro de custo; não criei o financeiro."); process.exit(1); }
  const hoje = new Date();
  const dia = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}-${String(hoje.getDate()).padStart(2, "0")}`;
  const comp = dia.slice(0, 7);
  const [[jaCaixa]] = await pool.query("SELECT id FROM financial_entries WHERE tenant_id = ? AND descricao = '[TESTE] Saldo inicial em caixa'", [TENANT]);
  if (!jaCaixa) {
    await pool.query(
      `INSERT INTO financial_entries (tenant_id, tipo, categoria, cost_center_id, descricao, valor, data_vencimento, data_pagamento, status, forma_pagamento)
       VALUES (?, 'receita', 'aporte', ?, '[TESTE] Saldo inicial em caixa', 20000.00, ?, ?, 'pago', 'transferencia')`,
      [TENANT, cc.id, dia, dia]);
  }
  const [[jaOrc]] = await pool.query("SELECT id FROM budgets WHERE tenant_id = ? AND competencia = ? AND categoria = 'compras_teste'", [TENANT, comp]);
  if (!jaOrc) {
    await pool.query("INSERT INTO budgets (tenant_id, competencia, tipo, categoria, cost_center_id, valor_planejado) VALUES (?, ?, 'despesa', 'compras_teste', ?, 30000.00)", [TENANT, comp, cc.id]);
  }

  const [[res]] = await pool.query("SELECT COUNT(*) qtd, SUM(preco * estoque) total, AVG(preco) medio, MIN(preco) minimo, MAX(preco) maximo FROM products WHERE tenant_id = ? AND sku LIKE 'COS-%'", [TENANT]);
  const brl = (v) => Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  console.log(`Empresa ${t.id} (${t.nome})`);
  console.log(`Produtos: ${res.qtd} (${criados} novos) | menor ${brl(res.minimo)} | maior ${brl(res.maximo)} | médio ${brl(res.medio)}`);
  console.log(`Valor do estoque a preço de venda: ${brl(res.total)}`);
  console.log(`Caixa: ${brl(20000)} | Orçamento de compras (${comp}): ${brl(30000)} | Total financeiro: ${brl(50000)}`);
}
main().then(() => pool.end()).catch(e => { console.error("Erro:", e.message); process.exit(1); });
