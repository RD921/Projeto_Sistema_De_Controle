// Garante as tabelas do módulo Conexões em bancos que já existiam (usa o mesmo arquivo da migration,
// então há uma única fonte da estrutura). Erros de "já existe" são ignorados de propósito.
const fs = require("fs");
const path = require("path");
const pool = require("../config/db");

const BENIGNOS = new Set([1050, 1060, 1061, 1062, 1091, 1068]);
let pronta = null;

function garantirEsquema() {
  if (pronta) return pronta;
  pronta = (async () => {
    const sql = fs.readFileSync(path.join(__dirname, "..", "config", "migrations", "add_modulo_conexoes.sql"), "utf8");
    const comandos = sql.split("\n").filter(l => !/^\s*--/.test(l)).join("\n").split(/;\s*(?:\n|$)/).map(s => s.trim()).filter(Boolean);
    for (const c of comandos) {
      try { await pool.query(c); }
      catch (e) { if (!BENIGNOS.has(e.errno)) { pronta = null; throw e; } }
    }
  })();
  return pronta;
}

module.exports = { garantirEsquema };
