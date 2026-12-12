/**
 * Endurecimento do banco (integridade e isolamento entre empresas), gerado a partir do esquema real.
 *
 *   node scripts/endurecer-banco.js          -> aplica no banco do .env (é chamado também pelo criar-banco.js)
 *
 * 1) ISOLAMENTO: para toda tabela com tenant_id que aponta (FK) para outra tabela com tenant_id, cria gatilhos
 *    (BEFORE INSERT/UPDATE) que RECUSAM gravar um registro apontando para dados de OUTRA empresa.
 *    Também cobre as tabelas filhas sem tenant_id (itens de pedido, mensagens do SAC...) comparando com o "pai".
 *    Como é gerado do esquema, módulos novos ganham a proteção ao rodar de novo.
 * 2) VALORES: CHECKs para preço/total/quantidade negativos nas tabelas centrais.
 * Seguro rodar de novo: recria os gatilhos e só adiciona CHECK que ainda não existe.
 */
require("dotenv").config();
const mysql = require("mysql2/promise");

const CHECKS = [
  // [tabela, nome, condição]
  ["products", "chk_products_preco", "preco >= 0"],
  ["products", "chk_products_estoque", "estoque >= 0"],
  ["orders", "chk_orders_total", "total >= 0"],
  ["order_items", "chk_order_items_qtd", "quantidade > 0"],
  ["order_items", "chk_order_items_preco", "preco_unitario >= 0"],
];

async function colunas(conn, banco, tabela) {
  const [r] = await conn.query("SELECT column_name c FROM information_schema.columns WHERE table_schema = ? AND table_name = ?", [banco, tabela]);
  return new Set(r.map(x => x.c));
}

async function endurecer(conn, banco, log = console.log) {
  const [tabs] = await conn.query("SELECT table_name n FROM information_schema.tables WHERE table_schema = ? AND table_type = 'BASE TABLE'", [banco]);
  const comTenant = new Set();
  for (const { n } of tabs) if ((await colunas(conn, banco, n)).has("tenant_id")) comTenant.add(n);

  const [fks] = await conn.query(
    `SELECT table_name t, column_name c, referenced_table_name p, referenced_column_name pc
       FROM information_schema.key_column_usage
      WHERE table_schema = ? AND referenced_table_name IS NOT NULL
        AND constraint_name IN (SELECT constraint_name FROM information_schema.table_constraints WHERE table_schema = ? AND constraint_type = 'FOREIGN KEY')`, [banco, banco]);
  // FK de coluna única apenas
  const porConstraint = {};
  for (const f of fks) (porConstraint[`${f.t}.${f.c}`] = f);
  const lista = Object.values(porConstraint).filter(f => f.p !== "tenants");

  // tenant do registro novo: coluna própria, ou herdado do "pai" (primeira FK para tabela com tenant_id)
  const verificacoes = {}; // tabela -> [sql de comparação]
  for (const t of tabs.map(x => x.n)) {
    const minhas = lista.filter(f => f.t === t);
    if (!minhas.length) continue;
    let tenantExpr = null;
    if (comTenant.has(t)) tenantExpr = "NEW.tenant_id";
    else {
      const pai = minhas.find(f => comTenant.has(f.p));
      if (pai) tenantExpr = `(SELECT p0.tenant_id FROM \`${pai.p}\` p0 WHERE p0.\`${pai.pc}\` = NEW.\`${pai.c}\`)`;
    }
    if (!tenantExpr) continue;
    for (const f of minhas) {
      if (!comTenant.has(f.p)) continue;
      if (comTenant.has(t) && f.c === "tenant_id") continue;
      (verificacoes[t] = verificacoes[t] || []).push(
        `IF NEW.\`${f.c}\` IS NOT NULL AND ${tenantExpr} IS NOT NULL AND (SELECT x.tenant_id FROM \`${f.p}\` x WHERE x.\`${f.pc}\` = NEW.\`${f.c}\`) <> ${tenantExpr} THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: ${t}.${f.c} aponta para ${f.p} de outra empresa';
END IF;`);
    }
  }

  let gatilhos = 0;
  for (const [t, blocos] of Object.entries(verificacoes)) {
    for (const [sufixo, evento] of [["bi", "INSERT"], ["bu", "UPDATE"]]) {
      const nome = `trg_iso_${t}_${sufixo}`.slice(0, 64);
      await conn.query(`DROP TRIGGER IF EXISTS \`${nome}\``);
      await conn.query(`CREATE TRIGGER \`${nome}\` BEFORE ${evento} ON \`${t}\` FOR EACH ROW BEGIN\n${blocos.join("\n")}\nEND`);
      gatilhos++;
    }
  }
  log(`Isolamento entre empresas: ${Object.keys(verificacoes).length} tabelas protegidas (${gatilhos} gatilhos).`);

  let checks = 0;
  for (const [t, nome, cond] of CHECKS) {
    const [[ja]] = await conn.query("SELECT COUNT(*) n FROM information_schema.table_constraints WHERE table_schema = ? AND table_name = ? AND constraint_name = ?", [banco, t, nome]);
    if (ja.n) continue;
    try { await conn.query(`ALTER TABLE \`${t}\` ADD CONSTRAINT \`${nome}\` CHECK (${cond})`); checks++; }
    catch (e) { log(`  (não apliquei ${nome}: ${e.message.slice(0, 90)})`); }
  }
  log(`Valores: ${checks} regra(s) CHECK nova(s).`);
  return { tabelas: Object.keys(verificacoes).length, gatilhos, checks };
}

module.exports = { endurecer };

if (require.main === module) {
  (async () => {
    const conn = await mysql.createConnection({
      host: process.env.DB_HOST || "localhost", user: process.env.DB_USER || "root", password: process.env.DB_PASS || "",
      port: parseInt(process.env.DB_PORT, 10) || 3306, database: process.env.DB_NAME || "ecomflow",
      ssl: String(process.env.DB_SSL || "").toLowerCase() === "true" ? { rejectUnauthorized: false } : undefined,
    });
    await endurecer(conn, process.env.DB_NAME || "ecomflow");
    await conn.end();
  })().catch(e => { console.error("Erro:", e.message); process.exit(1); });
}
