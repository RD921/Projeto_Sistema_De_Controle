/**
 * Importa docs/banco-completo.sql no MySQL do .env (cria o banco DB_NAME, roda tudo de cima a baixo)
 * e, se quiser, já cria o administrador.
 *
 *   node scripts/importar-sql.js            -> só importa
 *   node scripts/importar-sql.js --admin    -> importa e pergunta e-mail/senha do administrador
 *
 * Se o banco DB_NAME já tiver tabelas, para sem mexer (use outro DB_NAME no .env).
 */
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");
const mysql = require("mysql2/promise");

const BANCO = process.env.DB_NAME || "ecomflow_novo";
const ARQ = path.join(__dirname, "..", "docs", "banco-completo.sql");

function dividir(texto) {
  const cmds = []; let delim = ";"; let buf = ""; let q = null;
  const linhas = texto.split(/\r?\n/);
  for (const linha of linhas) {
    if (!q) {
      const m = linha.match(/^\s*DELIMITER\s+(\S+)\s*$/i);
      if (m) { delim = m[1]; continue; }
      if (!buf.trim() && (/^\s*--/.test(linha) || !linha.trim())) continue;
    }
    buf += linha + "\n";
    for (let i = 0; i < linha.length; i++) {
      const c = linha[i];
      if (q) { if (c === "\\" && q !== "`") i++; else if (c === q) q = null; continue; }
      if (c === "'" || c === '"' || c === "`") { q = c; continue; }
      if (c === "-" && linha[i + 1] === "-" && /\s/.test(linha[i + 2] || " ")) break;
    }
    if (!q && buf.trimEnd().endsWith(delim)) {
      const c = buf.trimEnd().slice(0, -delim.length).trim();
      if (c) cmds.push(c);
      buf = "";
    }
  }
  if (buf.trim()) cmds.push(buf.trim());
  return cmds;
}

(async () => {
  const conf = { host: process.env.DB_HOST || "localhost", user: process.env.DB_USER || "root", password: process.env.DB_PASS || "",
    port: parseInt(process.env.DB_PORT, 10) || 3306, charset: "utf8mb4",
    ssl: String(process.env.DB_SSL || "").toLowerCase() === "true" ? { rejectUnauthorized: false } : undefined };
  const conn = await mysql.createConnection(conf);
  const [t] = await conn.query("SELECT COUNT(*) n FROM information_schema.tables WHERE table_schema = ?", [BANCO]);
  if (t[0].n > 0) { console.error(`O banco "${BANCO}" já tem ${t[0].n} tabelas. Mude DB_NAME no .env para um nome novo e rode de novo.`); process.exit(1); }
  await conn.query(`CREATE DATABASE IF NOT EXISTS \`${BANCO}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await conn.query(`USE \`${BANCO}\``);
  await conn.query("SET NAMES utf8mb4");
  const cmds = dividir(fs.readFileSync(ARQ, "utf8")).filter(c => !/^(CREATE DATABASE|USE|SET NAMES)\b/i.test(c));
  let n = 0;
  for (const c of cmds) {
    try { await conn.query(c); n++; }
    catch (e) { console.error(`Erro no comando ${n + 1}: ${e.message}\n${c.slice(0, 200)}`); process.exit(1); }
  }
  const [r] = await conn.query("SELECT COUNT(*) n FROM information_schema.tables WHERE table_schema = ?", [BANCO]);
  console.log(`Pronto: ${n} comandos executados, ${r[0].n} tabelas em "${BANCO}".`);
  await conn.end();
  if (process.argv.includes("--admin")) {
    const x = spawnSync(process.execPath, [path.join(__dirname, "criar-banco.js"), "--admin"], { stdio: "inherit" });
    process.exit(x.status || 0);
  }
})().catch(e => { console.error("Erro:", e.message); process.exit(1); });
