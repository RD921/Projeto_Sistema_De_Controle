/**
 * Backup completo do banco do EcomFlow (estrutura + dados) em um único arquivo .sql.
 * Não precisa do mysqldump: usa só o Node e as credenciais do .env.
 *
 *   node scripts/backup-banco.js                 -> backups/<banco>-AAAA-MM-DD_HH-MM.sql
 *   node scripts/backup-banco.js minha-pasta     -> grava em outra pasta
 *   node scripts/backup-banco.js --so-estrutura  -> só a estrutura (tabelas, chaves, índices, gatilhos), sem dados.
 *                                                   Gera um arquivo legível com o desenho completo do banco.
 *
 * Inclui tudo que a ARIA cadastrou, o histórico de propostas (aria_acoes), as configurações
 * da ARIA e os hashes de PIN/senha. Por isso o arquivo é SENSÍVEL: guarde em lugar seguro.
 * Para voltar: node scripts/restaurar-backup.js <arquivo.sql> [nome-do-banco-destino]
 */
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");

const BANCO = process.env.DB_NAME || "ecomflow";
const LOTE = 200;
const SO_ESTRUTURA = process.argv.includes("--so-estrutura");
const ARGS = process.argv.slice(2).filter(a => !a.startsWith("--"));

(async () => {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost", user: process.env.DB_USER || "root", password: process.env.DB_PASS || "",
    port: parseInt(process.env.DB_PORT, 10) || 3306, database: BANCO,
    ssl: String(process.env.DB_SSL || "").toLowerCase() === "true" ? { rejectUnauthorized: false } : undefined,
    dateStrings: true, supportBigNumbers: true, bigNumberStrings: true, multipleStatements: false,
  });
  const dir = path.resolve(ARGS[0] || "backups");
  fs.mkdirSync(dir, { recursive: true });
  const d = new Date(), p2 = (n) => String(n).padStart(2, "0");
  const arquivo = path.join(dir, `${BANCO}${SO_ESTRUTURA ? "-estrutura" : ""}-${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}_${p2(d.getHours())}-${p2(d.getMinutes())}.sql`);
  const out = fs.createWriteStream(arquivo, { encoding: "utf8" });
  const w = (s) => out.write(s + "\n");

  w(`-- Backup EcomFlow | banco: ${BANCO} | ${d.toISOString()}`);
  w("SET NAMES utf8mb4;\nSET FOREIGN_KEY_CHECKS=0;\nSET UNIQUE_CHECKS=0;\nSET SQL_MODE='NO_AUTO_VALUE_ON_ZERO';\n");

  const [tabelas] = await conn.query("SELECT table_name n, table_type t FROM information_schema.tables WHERE table_schema = ? ORDER BY table_type, table_name", [BANCO]);
  let totalLinhas = 0;
  for (const { n, t } of tabelas) {
    if (t === "VIEW") continue;
    const [[cr]] = await conn.query(`SHOW CREATE TABLE \`${n}\``);
    w(`DROP TABLE IF EXISTS \`${n}\`;`);
    w(cr["Create Table"] + ";\n");
    const [linhas] = SO_ESTRUTURA ? [[]] : await conn.query(`SELECT * FROM \`${n}\``);
    totalLinhas += linhas.length;
    for (let i = 0; i < linhas.length; i += LOTE) {
      const grupo = linhas.slice(i, i + LOTE);
      const cols = Object.keys(grupo[0]).map(c => `\`${c}\``).join(", ");
      const vals = grupo.map(l => "(" + Object.values(l).map(v => {
        if (v === null || v === undefined) return "NULL";
        if (Buffer.isBuffer(v)) return "0x" + v.toString("hex");
        if (typeof v === "object") return conn.escape(JSON.stringify(v));
        return conn.escape(v);
      }).join(", ") + ")").join(",\n");
      w(`INSERT INTO \`${n}\` (${cols}) VALUES\n${vals};`);
    }
    w("");
  }
  for (const { n, t } of tabelas) {
    if (t !== "VIEW") continue;
    const [[cr]] = await conn.query(`SHOW CREATE VIEW \`${n}\``);
    w(`DROP VIEW IF EXISTS \`${n}\`;`); w(cr["Create View"].replace(/DEFINER=`[^`]*`@`[^`]*`\s*/i, "") + ";\n");
  }
  if (SO_ESTRUTURA) {
    const [trg] = await conn.query("SELECT trigger_name n FROM information_schema.triggers WHERE trigger_schema = ? ORDER BY trigger_name", [BANCO]);
    if (trg.length) w(`-- ${trg.length} gatilhos de isolamento entre empresas (trg_iso_*) são recriados por: node scripts/endurecer-banco.js\n`);
  }
  w("SET FOREIGN_KEY_CHECKS=1;\nSET UNIQUE_CHECKS=1;");
  await new Promise(r => out.end(r));
  await conn.end();
  const kb = Math.round(fs.statSync(arquivo).size / 1024);
  console.log(`Backup pronto: ${arquivo}`);
  console.log(`${tabelas.filter(x => x.t !== "VIEW").length} tabelas, ${totalLinhas} linhas, ${kb} KB.`);
  console.log("Guarde uma cópia fora deste computador. O arquivo contém dados sensíveis.");
})().catch(e => { console.error("Erro no backup:", e.message); process.exit(1); });
