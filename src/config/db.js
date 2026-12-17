require("dotenv").config();
const mysql = require("mysql2/promise");

// Tudo vem do .env (no seu PC) ou da aba Environment (no Render).
// Nenhuma senha fica escrita aqui.
const usarSSL = String(process.env.DB_SSL || "").toLowerCase() === "true";

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASS || "",
  database: process.env.DB_NAME || "ecomflow",
  port: parseInt(process.env.DB_PORT, 10) || 3307,
  ssl: usarSSL ? { rejectUnauthorized: false } : undefined,
  waitForConnections: true,
  connectionLimit: 10,
  enableKeepAlive: true,          // evita que o MySQL derrube conexões paradas
  keepAliveInitialDelay: 10000
});

// Redundância: repete a consulta quando o erro é passageiro (conexão caiu, deadlock...).
// Consultas de leitura repetem em qualquer erro passageiro; gravações só quando a repetição não pode duplicar nada
// (deadlock/espera de trava: o MySQL desfaz o comando; ECONNREFUSED: nem chegou ao servidor).
const dormir = (ms) => new Promise(r => setTimeout(r, ms));
const PASSAGEIROS_LEITURA = new Set(["ECONNRESET", "PROTOCOL_CONNECTION_LOST", "ETIMEDOUT", "EPIPE", "ECONNREFUSED", "ER_LOCK_DEADLOCK", "ER_LOCK_WAIT_TIMEOUT", "ER_CON_COUNT_ERROR"]);
const PASSAGEIROS_ESCRITA = new Set(["ER_LOCK_DEADLOCK", "ER_LOCK_WAIT_TIMEOUT", "ECONNREFUSED"]);
const consultaOriginal = pool.query.bind(pool);
pool.query = async function (...args) {
  const sql = String(typeof args[0] === "string" ? args[0] : args[0]?.sql || "");
  const leitura = /^\s*(select|show|with|describe)\b/i.test(sql);
  const aceitos = leitura ? PASSAGEIROS_LEITURA : PASSAGEIROS_ESCRITA;
  for (let tentativa = 0; ; tentativa++) {
    try { return await consultaOriginal(...args); }
    catch (err) {
      if (tentativa >= 2 || !aceitos.has(err.code)) throw err;
      console.warn(`[DB] ${err.code}; repetindo a consulta (${tentativa + 1}/2)`);
      await dormir(400 * (tentativa + 1));
    }
  }
};

// Ao iniciar, tenta algumas vezes antes de desistir (o MySQL pode ainda estar subindo junto com o computador).
(async () => {
  const TENTATIVAS = parseInt(process.env.DB_TENTATIVAS_INICIAIS, 10) || 15;
  for (let i = 1; i <= TENTATIVAS; i++) {
    try {
      const conn = await pool.getConnection();
      console.log("MySQL conectado com sucesso! (" + (process.env.DB_HOST || "localhost") + ")");
      conn.release();
      return;
    } catch (err) {
      console.error(`Erro ao conectar (${i}/${TENTATIVAS}):`, err.message);
      if (i === TENTATIVAS) {
        console.error("Não consegui falar com o banco de dados. Confira se o MySQL está ligado e os dados do .env (DB_HOST, DB_PORT, DB_USER, DB_PASS, DB_NAME).");
        if (!process.env.DB_NAO_ENCERRAR) process.exit(1);
      } else await dormir(4000);
    }
  }
})();

module.exports = pool;
