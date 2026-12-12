/**
 * Cria o banco do EcomFlow do ZERO, do jeito que o código espera.
 *
 *   node scripts/criar-banco.js                 -> cria o banco indicado em DB_NAME (.env) e todas as tabelas
 *   node scripts/criar-banco.js --admin         -> também pergunta e-mail/senha e cria o administrador
 *
 * Seguro para rodar de novo: o que já existe é ignorado e nada é apagado.
 */
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const readline = require("readline");
const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");

const BANCO = process.env.DB_NAME || "ecomflow";
// 1050 tabela existe, 1060 coluna existe, 1061 índice existe, 1062 linha duplicada,
// 1091 não existe para apagar, 1068 chave primária duplicada, 1826/1022 chave estrangeira duplicada
const JA_EXISTE = new Set([1050, 1060, 1061, 1062, 1091, 1068, 1826, 1022]);

function comandosDe(arquivo) {
  const sql = fs.readFileSync(arquivo, "utf8")
    .replace(/^﻿/, "")
    .split("\n").filter(l => !l.trim().startsWith("--") && !/^\s*use\s+\w+\s*;\s*$/i.test(l)).join("\n");
  return sql.split(";").map(c => c.trim()).filter(Boolean);
}

let _rl, _linhas;
async function perguntar(texto, oculto) {
  if (!_rl) {
    _rl = readline.createInterface({ input: process.stdin, terminal: false });
    _linhas = _rl[Symbol.asyncIterator]();
  }
  process.stdout.write(texto);
  const { value } = await _linhas.next();
  return String(value || "").trim();
}

async function main() {
  const conf = {
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASS || "",
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    ssl: String(process.env.DB_SSL || "").toLowerCase() === "true" ? { rejectUnauthorized: false } : undefined,
  };
  const admin = await mysql.createConnection(conf);
  await admin.query(`CREATE DATABASE IF NOT EXISTS \`${BANCO}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await admin.query(`ALTER DATABASE \`${BANCO}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await admin.end();
  const conn = await mysql.createConnection({ ...conf, database: BANCO });
  console.log(`Banco: ${BANCO} em ${conf.host}:${conf.port}`);

  const dirMig = path.join(__dirname, "..", "src", "config", "migrations");
  const todas = fs.readdirSync(dirMig).filter(f => f.endsWith(".sql")).sort();
  const finais = todas.filter(f => f.startsWith("zz_")).map(f => path.join(dirMig, f));
  const principais = [path.join(__dirname, "sql", "00_base.sql"), ...todas.filter(f => !f.startsWith("zz_")).map(f => path.join(dirMig, f))];

  // Vários arquivos dependem de tabelas de outros; repete até não haver mais progresso.
  async function executar(arquivos) {
    let pendentes = [];
    for (const a of arquivos) for (const c of comandosDe(a)) pendentes.push({ a: path.basename(a), c });
    for (let rodada = 1; rodada <= 12 && pendentes.length; rodada++) {
      const falhas = [];
      let feitos = 0;
      for (const p of pendentes) {
        try { await conn.query(p.c); feitos++; }
        catch (e) {
          if (JA_EXISTE.has(e.errno) || (e.errno === 1005 && /errno: 121/.test(e.message))) feitos++;
          else falhas.push({ ...p, erro: e.message });
        }
      }
      console.log(`Rodada ${rodada}: ${feitos} comandos ok, ${falhas.length} aguardando dependência`);
      if (falhas.length === pendentes.length) { pendentes = falhas; break; }
      pendentes = falhas;
    }
    if (pendentes.length) {
      console.error("\nNão consegui executar:");
      pendentes.slice(0, 10).forEach(p => console.error(` - ${p.a}: ${p.erro}`));
      await conn.end();
      process.exit(1);
    }
  }
  await executar(principais);
  // Estruturas que o próprio sistema cria ao rodar (marketing, caixa, automação, ARIA)
  const pool = require("../src/config/db");
  const m = require("../src/services/marketingSchema");
  await m.garantirEsquema();
  await require("../src/services/fechamentoCaixaService").garantirTabela();
  await require("../src/services/automationSchema").garantir().catch(() => {});
  require("child_process").execFileSync(process.execPath, [path.join(__dirname, "migrate-aria.js")], { stdio: "ignore" });
  // Permissões que as rotas do SAC exigem mas nenhuma migração cadastra
  await pool.query(`INSERT IGNORE INTO permissions (chave, label, modulo, descricao) VALUES
    ('sac.ver', 'Ver SAC', 'sac', 'Visualizar tickets e métricas do SAC'),
    ('sac.editar', 'Editar SAC', 'sac', 'Criar e atualizar tickets do SAC')`).catch(() => {});
  await executar(finais);   // endurecimento: roda depois que todas as tabelas existem
  await require("./endurecer-banco").endurecer(conn, BANCO);   // gatilhos de isolamento entre empresas + CHECKs
  await conn.end();
  const [[{ n }]] = await pool.query("SELECT COUNT(*) n FROM information_schema.tables WHERE table_schema = ?", [BANCO]);
  console.log(`Pronto: ${n} tabelas em ${BANCO}.`);

  if (process.argv.includes("--admin")) {
    const nome = (await perguntar("Nome do administrador: ")) || "Administrador";
    const email = await perguntar("E-mail de login: ");
    const senha = await perguntar("Senha (ela aparece na tela; é só local): ", true);
    if (!email || senha.length < 6) { console.error("E-mail e senha (mín. 6 caracteres) são obrigatórios."); process.exit(1); }
    const [ja] = await pool.query("SELECT id FROM users WHERE email = ?", [email]);
    if (ja.length) { console.log("Esse e-mail já existe; nada foi alterado."); }
    else {
      const hash = await bcrypt.hash(senha, 10);
      const [r] = await pool.query("INSERT INTO users (nome, email, senha, role, tenant_id) VALUES (?, ?, ?, 'admin', 1)", [nome, email, hash]);
      await pool.query("INSERT IGNORE INTO user_tenants (user_id, tenant_id, role, is_default) VALUES (?, 1, 'admin', 1)", [r.insertId]);
      console.log(`Administrador criado (${email}).`);
    }
  }
  if (_rl) _rl.close();
  await pool.end();
}
main().catch(e => { console.error("Erro:", e.message); process.exit(1); });
