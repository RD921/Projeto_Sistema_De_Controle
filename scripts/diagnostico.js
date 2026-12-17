/**
 * Diagnóstico do EcomFlow: confere ambiente, banco, IA e o caminho "ARIA propõe → PIN confirma → grava".
 * Só LÊ (não altera nada, não mostra senhas nem chaves).
 *   node scripts/diagnostico.js
 */
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const OK = "  ✅", AVISO = "  ⚠️ ", ERRO = "  ❌";
let problemas = 0;
const ok = (m) => console.log(`${OK} ${m}`);
const aviso = (m) => console.log(`${AVISO}${m}`);
const erro = (m) => { problemas++; console.log(`${ERRO} ${m}`); };
const secao = (t) => console.log(`\n── ${t} ──`);

(async () => {
  secao("Arquivos do sistema");
  const raiz = path.join(__dirname, "..");
  for (const f of ["src/services/ai/lancamentoDireto.js", "src/services/ai/cadastroDireto.js", "src/services/ai/AriaChatService.js", "src/services/fiscal/capturaFiscalService.js", "src/services/ai/notaFiscalService.js"]) {
    fs.existsSync(path.join(raiz, f)) ? ok(f) : erro(`${f} NÃO existe (a correção não foi aplicada nesta pasta)`);
  }
  const chat = fs.readFileSync(path.join(raiz, "src/services/ai/AriaChatService.js"), "utf8");
  /lancamentoDireto/.test(chat) ? ok("AriaChatService usa a leitura por regras") : erro("AriaChatService é a versão ANTIGA (sem leitura por regras). Aplique o correcao-aria.zip.");

  secao("Configuração (.env) — valores não são exibidos");
  for (const v of ["DB_HOST", "DB_PORT", "DB_USER", "DB_NAME", "JWT_SECRET"]) process.env[v] ? ok(`${v} definido`) : erro(`${v} não definido`);
  process.env.DB_PASS === undefined ? aviso("DB_PASS não definido (ok só se o MySQL não tem senha)") : ok("DB_PASS definido");
  const prov = String(process.env.LLM_PROVIDER || "gemini").toLowerCase();
  ok(`IA: ${prov}${prov === "ollama" ? ` (modelo ${process.env.OLLAMA_MODEL || "qwen3:8b"})` : ""}`);
  if (process.env.OLLAMA_TIMEOUT_MS && process.env.OLLAMA_TIMEOUT_MS !== "0") aviso(`OLLAMA_TIMEOUT_MS=${process.env.OLLAMA_TIMEOUT_MS} limita o tempo de resposta; apague essa linha do .env`);
  if (process.env.GEMINI_API_KEY) aviso("GEMINI_API_KEY ainda está no .env (apague se for usar só a IA local)");
  if (String(process.env.DB_SSL || "").toLowerCase() === "true") aviso("DB_SSL=true no .env (era do banco da nuvem; apague para o banco local)");

  secao("Banco de dados");
  process.env.DB_NAO_ENCERRAR = "1";
  const pool = require("../src/config/db");
  let versao;
  try {
    const [[v]] = await pool.query("SELECT VERSION() AS v, DATABASE() AS d, @@sql_mode AS m");
    versao = v; ok(`Conectado: MySQL ${v.v}, banco "${v.d}"`);
  } catch (e) { erro(`Não conectei ao banco: ${e.message}`); console.log("\nCorrija a conexão e rode de novo."); process.exit(1); }
  const [tabs] = await pool.query("SELECT table_name AS t FROM information_schema.tables WHERE table_schema = DATABASE()");
  const nomes = new Set(tabs.map(t => t.t || t.T || t.TABLE_NAME));
  nomes.size >= 120 ? ok(`${nomes.size} tabelas`) : erro(`só ${nomes.size} tabelas (esperado 122). Rode: node scripts/criar-banco.js`);
  for (const t of ["aria_acoes", "aria_mensagens", "financial_entries", "customers", "products", "stock_movements", "fiscal_captura", "documentos_recebidos", "nota_importacoes", "connection_devices", "compras_fornecedores"])
    nomes.has(t) ? null : erro(`tabela ausente: ${t}. Rode: node scripts/criar-banco.js`);

  secao("Empresas, usuários e PIN da ARIA");
  const [[emp]] = await pool.query("SELECT COUNT(*) n FROM tenants");
  const [adm] = await pool.query("SELECT id, tenant_id, (aria_pin_hash IS NOT NULL) AS pin FROM users WHERE role = 'admin'");
  ok(`${emp.n} empresa(s), ${adm.length} administrador(es)`);
  const semPin = adm.filter(a => !a.pin);
  semPin.length ? erro(`${semPin.length} administrador(es) SEM PIN da ARIA (empresa(s) ${[...new Set(semPin.map(a => a.tenant_id))].join(", ")}). Sem PIN a confirmação falha. Defina em Configurações > IA.`) : ok("todos os administradores têm PIN");

  secao("Últimas propostas da ARIA (o que realmente aconteceu)");
  const [acoes] = await pool.query("SELECT id, tenant_id, tipo, status, nivel_risco, LEFT(resumo, 70) AS resumo, created_at, confirmed_at, resultado FROM aria_acoes ORDER BY id DESC LIMIT 12");
  if (!acoes.length) aviso("Nenhuma proposta registrada ainda. Se a ARIA 'disse' que incluiu algo, ela NÃO gerou proposta (nada foi gravado).");
  for (const a of acoes) {
    let r = a.resultado; if (typeof r === "string") { try { r = JSON.parse(r); } catch {} }
    const det = a.status === "erro" ? ` | erro: ${String(r?.erro || r?.mensagem || JSON.stringify(r)).slice(0, 160)}` : "";
    console.log(`  #${a.id} [${a.status}] ${a.tipo} — ${a.resumo}${det}`);
  }
  const [[cont]] = await pool.query("SELECT SUM(status='pendente') pend, SUM(status='erro') erros, SUM(status='confirmada') conf FROM aria_acoes");
  if (Number(cont.erros) > 0) erro(`${cont.erros} proposta(s) deram ERRO ao confirmar (veja o motivo acima).`);
  if (Number(cont.pend) > 0) aviso(`${cont.pend} proposta(s) ainda PENDENTE(S): aparecem como cartão no chat e só gravam depois do PIN.`);

  secao("Leitura por regras (não depende do modelo)");
  const L = require("../src/services/ai/lancamentoDireto"), C = require("../src/services/ai/cadastroDireto");
  const testes = [
    ["Lance uma despesa de conta de luz, R$ 350,00, vencimento 20/12/2026", () => L.interpretar("Lance uma despesa de conta de luz, R$ 350,00, vencimento 20/12/2026")?.args],
    ["Cadastre o cliente Maria Silva, e-mail maria@x.com", () => C.interpretarCadastro("Cadastre o cliente Maria Silva, e-mail maria@x.com")?.recurso],
    ["Cadastre o produto Shampoo, preço 29,90, estoque 10", () => C.interpretarCadastro("Cadastre o produto Shampoo, preço 29,90, estoque 10")?.recurso],
  ];
  for (const [t, f] of testes) f() ? ok(`entendeu: "${t}"`) : erro(`NÃO entendeu: "${t}"`);

  if (prov === "ollama") {
    secao("IA local (Ollama)");
    const base = (process.env.OLLAMA_URL || "http://localhost:11434").replace(/\/+$/, "");
    const modelo = process.env.OLLAMA_MODEL || "qwen3:8b";
    try {
      const j = await (await fetch(base + "/api/tags")).json();
      const lista = (j.models || []).map(m => m.name);
      ok(`Ollama respondeu. Modelos: ${lista.join(", ") || "(nenhum)"}`);
      lista.includes(modelo) ? ok(`modelo ${modelo} instalado`) : erro(`modelo ${modelo} NÃO está instalado (ollama pull ${modelo})`);
      const t0 = Date.now();
      const r = await fetch(base + "/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        model: modelo, stream: false, think: false, options: { temperature: 0, num_predict: 120 },
        messages: [{ role: "user", content: "Registre uma despesa de 50 reais de luz com vencimento 2026-12-20. Use a ferramenta." }],
        tools: [{ type: "function", function: { name: "propor_lancamento_financeiro", description: "Cria uma proposta de lançamento financeiro", parameters: { type: "object", properties: { tipo: { type: "string" }, descricao: { type: "string" }, valor: { type: "number" }, data_vencimento: { type: "string" } }, required: ["tipo", "descricao", "valor", "data_vencimento"] } } }],
      }) });
      const m = (await r.json()).message || {};
      const seg = ((Date.now() - t0) / 1000).toFixed(1);
      (m.tool_calls || []).length ? ok(`o modelo SABE chamar ferramentas (${seg}s)`) : aviso(`o modelo respondeu SEM chamar a ferramenta (${seg}s): "${String(m.content || "").slice(0, 80)}". É por isso que ele "diz que fez" e não gera proposta. Use qwen3:8b ou maior, e confie na leitura por regras.`);
    } catch (e) { erro(`Ollama não respondeu em ${base}: ${e.message}`); }
  }

  console.log(problemas ? `\n${problemas} problema(s) encontrado(s). Copie esta saída inteira e me envie.` : "\nTudo certo nas verificações automáticas.");
  await pool.end(); process.exit(problemas ? 1 : 0);
})().catch(e => { console.error("Falha no diagnóstico:", e); process.exit(2); });
