/**
 * Restaura um backup feito por scripts/backup-banco.js.
 *
 *   node scripts/restaurar-backup.js backups/ecomflow_novo-2026-12-12_06-30.sql
 *   node scripts/restaurar-backup.js <arquivo.sql> ecomflow_restaurado     -> restaura em OUTRO banco (mais seguro)
 *
 * Sem o segundo argumento, restaura no banco do .env e SUBSTITUI as tabelas que existirem. Peça confirmação digitando o nome.
 */
require("dotenv").config();
const fs = require("fs");
const readline = require("readline");
const mysql = require("mysql2/promise");

(async () => {
  const arquivo = process.argv[2];
  if (!arquivo || !fs.existsSync(arquivo)) { console.error("Informe o arquivo .sql do backup."); process.exit(1); }
  const destino = process.argv[3] || process.env.DB_NAME || "ecomflow";
  if (!process.argv[3]) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    const r = await new Promise(res => rl.question(`Isto vai SUBSTITUIR as tabelas do banco "${destino}". Digite o nome do banco para continuar: `, x => { rl.close(); res(x.trim()); }));
    if (r !== destino) { console.log("Cancelado."); process.exit(0); }
  }
  const conf = { host: process.env.DB_HOST || "localhost", user: process.env.DB_USER || "root", password: process.env.DB_PASS || "",
    port: parseInt(process.env.DB_PORT, 10) || 3306, ssl: String(process.env.DB_SSL || "").toLowerCase() === "true" ? { rejectUnauthorized: false } : undefined };
  const adm = await mysql.createConnection(conf);
  await adm.query(`CREATE DATABASE IF NOT EXISTS \`${destino}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await adm.end();
  const conn = await mysql.createConnection({ ...conf, database: destino, multipleStatements: true });
  const sql = fs.readFileSync(arquivo, "utf8");
  // O arquivo tem um comando por bloco terminado em ";\n" no fim da linha.
  await conn.query(sql);
  // O backup guarda tabelas e dados; as proteções (gatilhos de isolamento e CHECKs) são recriadas a partir do esquema.
  await require("./endurecer-banco").endurecer(conn, destino, () => {});
  const [[{ n }]] = await conn.query("SELECT COUNT(*) n FROM information_schema.tables WHERE table_schema = ?", [destino]);
  await conn.end();
  console.log(`Restaurado em "${destino}": ${n} tabelas.`);
})().catch(e => { console.error("Erro ao restaurar:", e.message); process.exit(1); });
