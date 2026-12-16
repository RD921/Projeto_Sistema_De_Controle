// src/services/geminiService.js
//
// Camada única de IA do sistema. O resto do código continua chamando as mesmas
// funções (chamarGemini, chamarGeminiComFerramentas, chamarGeminiJSON ...), e
// aqui se escolhe quem responde, pelo .env:
//
//   LLM_PROVIDER=ollama   -> IA local e gratuita (Ollama)
//   LLM_PROVIDER=gemini   -> Google Gemini (padrão, comportamento antigo)
//
// Variáveis do Ollama (todas opcionais, os padrões já funcionam):
//   OLLAMA_URL         http://localhost:11434
//   OLLAMA_MODEL       qwen3:8b
//   OLLAMA_NUM_CTX     16384   (memória de contexto; as ferramentas da ARIA são grandes)
//   OLLAMA_TIMEOUT_MS  0       (0 = sem limite de tempo; ou um valor em milissegundos)
//   OLLAMA_KEEP_ALIVE  30m     (mantém o modelo carregado entre as perguntas)
//   OLLAMA_THINK       true|false (modo "raciocínio" do Qwen3; desligado por padrão, fica bem mais rápido)

const axios = require("axios");
const { selecionarFerramentas } = require("./ai/selecionarFerramentas");

const PROVEDOR = String(process.env.LLM_PROVIDER || "gemini").toLowerCase();
const usaOllama = () => String(process.env.LLM_PROVIDER || "gemini").toLowerCase() === "ollama";

// ---------------------------------------------------------------------------
// Utilidades comuns
// ---------------------------------------------------------------------------
function limparJSON(texto) {
  return JSON.parse(String(texto || "").replace(/```json|```/g, "").trim());
}

function tirarRaciocinio(texto) {
  // Alguns modelos (Qwen3, DeepSeek-R1) escrevem o raciocínio entre <think>...</think>.
  return String(texto || "").replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
}

function iaDisponivel() {
  if (usaOllama()) return true; // se o Ollama estiver desligado, a chamada falha e o sistema cai nas regras
  return !!process.env.GEMINI_API_KEY;
}

function provedorAtual() {
  return usaOllama() ? `ollama (${process.env.OLLAMA_MODEL || "qwen3:8b"})` : "gemini";
}

// ---------------------------------------------------------------------------
// OLLAMA
// ---------------------------------------------------------------------------
function configOllama() {
  const modelo = process.env.OLLAMA_MODEL || "qwen3:8b";
  return {
    url: (process.env.OLLAMA_URL || "http://localhost:11434").replace(/\/+$/, ""),
    modelo,
    numCtx: parseInt(process.env.OLLAMA_NUM_CTX, 10) || 16384,
    // Sem limite de tempo por padrão (0): a resposta pode demorar o quanto precisar.
    // Para impor um limite, ponha OLLAMA_TIMEOUT_MS=600000 (10 min) no .env.
    timeout: parseInt(process.env.OLLAMA_TIMEOUT_MS, 10) || 0,
    keepAlive: process.env.OLLAMA_KEEP_ALIVE || "30m",
    // Qwen3 pensa por padrão (lento). Desligamos, a menos que o .env peça o contrário.
    think: process.env.OLLAMA_THINK
      ? String(process.env.OLLAMA_THINK).toLowerCase() === "true"
      : (/qwen3/i.test(modelo) ? false : undefined),
  };
}

// O Gemini usa tipos em maiúsculas (OBJECT, STRING...). O Ollama espera JSON Schema normal.
function converterSchema(s) {
  if (Array.isArray(s)) return s.map(converterSchema);
  if (!s || typeof s !== "object") return s;
  const novo = {};
  for (const [k, v] of Object.entries(s)) {
    if (k === "type" && typeof v === "string") novo.type = v.toLowerCase();
    else if (k === "properties" && v && typeof v === "object") {
      novo.properties = Object.fromEntries(Object.entries(v).map(([n, p]) => [n, converterSchema(p)]));
    } else if (k === "items") novo.items = converterSchema(v);
    else novo[k] = v;
  }
  return novo;
}

function ferramentasParaOllama(declaracoes = []) {
  return declaracoes.map(d => ({
    type: "function",
    function: { name: d.name, description: d.description, parameters: converterSchema(d.parameters) },
  }));
}

// Histórico no formato do Gemini ({role, parts}) -> mensagens do Ollama.
function mensagensParaOllama(contents = []) {
  const msgs = [];
  for (const c of contents) {
    const papel = c.role === "model" ? "assistant" : "user";
    const partes = c.parts || [];
    const texto = partes.filter(p => typeof p.text === "string").map(p => p.text).join("\n");
    const chamadas = partes.filter(p => p.functionCall);
    const respostas = partes.filter(p => p.functionResponse);

    if (respostas.length) {
      for (const p of respostas) {
        msgs.push({
          role: "tool",
          tool_name: p.functionResponse.name,
          content: JSON.stringify(p.functionResponse.response ?? {}),
        });
      }
      if (texto) msgs.push({ role: "user", content: texto });
    } else if (chamadas.length) {
      msgs.push({
        role: "assistant",
        content: texto || "",
        tool_calls: chamadas.map(p => ({ function: { name: p.functionCall.name, arguments: p.functionCall.args || {} } })),
      });
    } else {
      msgs.push({ role: papel, content: texto });
    }
  }

  // A ARIA manda as instruções como 1ª mensagem de usuário + um "Entendido." do modelo.
  // Modelos locais obedecem melhor quando isso vira uma mensagem de sistema de verdade.
  if (msgs.length >= 2 && msgs[0].role === "user" && msgs[1].role === "assistant"
      && /^entendido/i.test(msgs[1].content || "") && (msgs[0].content || "").length > 300) {
    msgs[0] = { role: "system", content: msgs[0].content };
    msgs.splice(1, 1);
  }
  return msgs;
}

async function chamarOllama({ mensagens, ferramentas, json, timeout, numPredict }) {
  const cfg = configOllama();
  const corpo = {
    model: cfg.modelo,
    messages: mensagens,
    stream: false,
    keep_alive: cfg.keepAlive,
    options: { num_ctx: cfg.numCtx, temperature: 0.2, num_predict: numPredict || parseInt(process.env.OLLAMA_NUM_PREDICT, 10) || 700 },
  };
  if (ferramentas && ferramentas.length) corpo.tools = ferramentas;
  if (json) corpo.format = "json";
  if (cfg.think !== undefined) corpo.think = cfg.think;

  try {
    const r = await axios.post(`${cfg.url}/api/chat`, corpo, { timeout: timeout || cfg.timeout });
    return r.data?.message || {};
  } catch (err) {
    if (err.code === "ECONNREFUSED" || err.code === "ECONNRESET") {
      throw new Error(`Ollama não está respondendo em ${cfg.url}. Abra o Ollama e confira se o modelo "${cfg.modelo}" foi baixado (ollama pull ${cfg.modelo}).`);
    }
    if (err.response?.status === 404) {
      throw new Error(`O modelo "${cfg.modelo}" não está instalado no Ollama. Rode: ollama pull ${cfg.modelo}`);
    }
    const detalhe = err.response?.data?.error;
    if (detalhe) throw new Error(`Ollama: ${detalhe}`);
    throw err;
  }
}

// Carrega o modelo na memória ao ligar a API, para a 1ª pergunta não pagar o tempo de carga.
async function aquecerOllama() {
  if (!usaOllama()) return false;
  const cfg = configOllama();
  try {
    await axios.post(`${cfg.url}/api/generate`, { model: cfg.modelo, keep_alive: cfg.keepAlive, options: { num_ctx: cfg.numCtx } }, { timeout: cfg.timeout });
    console.log(`[IA] Modelo ${cfg.modelo} carregado e pronto.`);
    return true;
  } catch (err) {
    console.log(`[IA] Não consegui pré-carregar o modelo (${err.message}). Ele carrega na primeira pergunta.`);
    return false;
  }
}
exports.aquecerOllama = aquecerOllama;
exports.usaOllama = usaOllama;

async function textoDoPDF(base64) {
  // Modelo local não lê PDF direto; extraímos o texto. Precisa do pacote opcional: npm install pdf-parse
  let lib;
  try { lib = require("pdf-parse"); } catch { return null; }
  const buffer = Buffer.from(base64, "base64");
  try {
    if (typeof lib === "function") return (await lib(buffer)).text;           // pdf-parse v1
    if (lib.PDFParse) {                                                         // pdf-parse v2
      const parser = new lib.PDFParse({ data: buffer });
      const r = await parser.getText();
      try { await parser.destroy(); } catch { /* ok */ }
      return r.text;
    }
  } catch (err) {
    console.error("[IA] Não consegui ler o PDF:", err.message);
  }
  return null;
}

// ---------------------------------------------------------------------------
// GEMINI (comportamento original)
// ---------------------------------------------------------------------------
const GEMINI_URL = () =>
  `https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_MODEL || "gemini-3.6-flash"}:generateContent`;

function ehErroTemporario(status) {
  return status === 429 || status === 503;
}

const cabecalhosGemini = () => ({ "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY });

async function comTentativas(rotulo, tentativas, fn) {
  for (let i = 0; i < tentativas; i++) {
    try {
      return await fn();
    } catch (err) {
      if (ehErroTemporario(err.response?.status) && i < tentativas - 1) {
        console.log(`[GEMINI] Erro ${err.response?.status} (temporario)${rotulo}, tentativa ${i + 1}/${tentativas}, aguardando ${(i + 1) * 5}s...`);
        await new Promise(r => setTimeout(r, (i + 1) * 5000));
        continue;
      }
      throw err;
    }
  }
}

// ---------------------------------------------------------------------------
// API pública (mesmos nomes de sempre)
// ---------------------------------------------------------------------------
async function chamarGemini(prompt, tentativas = 3) {
  if (usaOllama()) {
    const m = await chamarOllama({ mensagens: [{ role: "user", content: prompt }] });
    return tirarRaciocinio(m.content);
  }
  return comTentativas("", tentativas, async () => {
    const response = await axios.post(GEMINI_URL(), { contents: [{ parts: [{ text: prompt }] }] }, { headers: cabecalhosGemini() });
    return response.data.candidates?.[0]?.content?.parts?.[0]?.text || "";
  });
}

// Recebe o histórico no formato Gemini e devolve { role:"model", parts:[...] }
// (com no máximo UMA chamada de ferramenta por volta, como o AriaChatService espera).
async function chamarGeminiComFerramentas(contents, tools, tentativas = 3) {
  if (usaOllama()) {
    const m = await chamarOllama({
      mensagens: mensagensParaOllama(contents),
      ferramentas: ferramentasParaOllama(selecionarFerramentas(tools, contents)),
    });
    const chamada = (m.tool_calls || [])[0];
    if (chamada?.function?.name) {
      let args = chamada.function.arguments;
      if (typeof args === "string") { try { args = JSON.parse(args); } catch { args = {}; } }
      return { role: "model", parts: [{ functionCall: { name: chamada.function.name, args: args || {} } }] };
    }
    return { role: "model", parts: [{ text: tirarRaciocinio(m.content) }] };
  }
  return comTentativas(" nas ferramentas", tentativas, async () => {
    try {
      const response = await axios.post(GEMINI_URL(), { contents, tools: [{ functionDeclarations: tools }] }, { headers: cabecalhosGemini() });
      return response.data.candidates?.[0]?.content;
    } catch (err) {
      if (!ehErroTemporario(err.response?.status)) console.error("[GEMINI TOOLS ERROR]", JSON.stringify(err.response?.data || err.message, null, 2));
      throw err;
    }
  });
}

// Texto + arquivos (ex: PDF), resposta em JSON.
// partes: [{ text }, { inline_data: { mime_type, data(base64) } }, ...]
// opcoes (só para o Ollama): { timeout: ms, numPredict: tokens, maxPdf: caracteres }
async function chamarGeminiJSON(partes, tentativas = 3, opcoes = {}) {
  if (usaOllama()) {
    let texto = partes.filter(p => typeof p.text === "string").map(p => p.text).join("\n\n");
    for (const p of partes) {
      const d = p.inline_data || p.inlineData;
      if (!d) continue;
      const mime = d.mime_type || d.mimeType;
      if (mime === "application/pdf") {
        const t = await textoDoPDF(d.data);
        if (t) texto += `\n\nCONTEÚDO DO PDF ENVIADO PELO CLIENTE:\n${t.slice(0, opcoes.maxPdf || 12000)}`;
        else console.warn("[IA] PDF ignorado: instale o leitor com 'npm install pdf-parse' para a IA local ler PDFs.");
      }
    }
    const m = await chamarOllama({ mensagens: [{ role: "user", content: texto }], json: true, timeout: opcoes.timeout, numPredict: opcoes.numPredict });
    return limparJSON(tirarRaciocinio(m.content));
  }
  return comTentativas(" no JSON", tentativas, async () => {
    const response = await axios.post(
      GEMINI_URL(),
      { contents: [{ role: "user", parts: partes }], generation_config: { response_mime_type: "application/json" } },
      { headers: cabecalhosGemini(), maxBodyLength: Infinity, maxContentLength: Infinity }
    );
    const texto = response.data.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") || "";
    return limparJSON(texto);
  });
}

// ---------------------------------------------------------------------------
// Funções de marketing (usam chamarGemini, então funcionam com qualquer provedor)
// ---------------------------------------------------------------------------
exports.gerarCopyMarketing = async (produto, publico, canal) => {
  const prompt = `Você é um especialista em marketing digital para o mercado brasileiro.
Crie uma mensagem de marketing persuasiva:
- Produto/Serviço: ${produto}
- Público-alvo: ${publico}
- Canal: ${canal}
Use gatilhos mentais, seja natural em português brasileiro, máximo 3 parágrafos com CTA claro.
Retorne apenas a mensagem.`;
  return await chamarGemini(prompt);
};

exports.preverVenda = async (cliente) => {
  const prompt = `Analise este cliente e preveja probabilidade de compra:
Nome: ${cliente.nome}, Email: ${cliente.email}, Telefone: ${cliente.telefone || "não informado"}
Responda APENAS em JSON válido:
{"probabilidade": 75, "classificacao": "quente", "motivo": "explicação", "acao_recomendada": "ação"}
Classificação: frio, morno ou quente.`;
  const texto = await chamarGemini(prompt);
  try {
    return limparJSON(texto);
  } catch {
    return { probabilidade: 50, classificacao: "morno", motivo: "Análise indisponível", acao_recomendada: "Fazer contato manual" };
  }
};

exports.gerarScriptAbordagem = async (persona, produto) => {
  const prompt = `Crie 3 scripts de abordagem de vendas em português brasileiro:
- Persona: ${persona}
- Produto: ${produto}
Responda APENAS em JSON válido:
[{"canal": "WhatsApp", "script": "mensagem"}, {"canal": "Email", "script": "mensagem"}, {"canal": "Telefone", "script": "mensagem"}]`;
  const texto = await chamarGemini(prompt);
  try {
    return limparJSON(texto);
  } catch {
    return [];
  }
};

exports.analisarLeadScore = async (leads) => {
  const prompt = `Analise estes leads e dê pontuação 0-100:
${JSON.stringify(leads)}
Responda APENAS em JSON válido:
[{"id": 1, "score": 85, "temperatura": "quente", "proxima_acao": "ação"}]
Temperatura: frio, morno ou quente.`;
  const texto = await chamarGemini(prompt);
  try {
    return limparJSON(texto);
  } catch {
    return leads.map(l => ({ id: l.id, score: 50, temperatura: "morno", proxima_acao: "Fazer contato" }));
  }
};

exports.chat = async (mensagens) => {
  const historico = mensagens.map(m => `${m.role === "user" ? "Usuário" : "Aria"}: ${m.text}`).join("\n");
  const prompt = `Você é Aria, assistente virtual do EcomFlow, sistema de gestão de e-commerce brasileiro.
Responda sempre em português brasileiro, de forma natural, amigável e profissional.
Você conhece os módulos: Dashboard, Produtos, Pedidos, Clientes, Marketing com IA e Automações.
Histórico da conversa:
${historico}
Responda a última mensagem do usuário:`;
  return await chamarGemini(prompt);
};

exports.chamarGemini = chamarGemini;
exports.chamarGeminiComFerramentas = chamarGeminiComFerramentas;
exports.chamarGeminiJSON = chamarGeminiJSON;
exports.iaDisponivel = iaDisponivel;
exports.provedorAtual = provedorAtual;
exports.PROVEDOR = PROVEDOR;
// Expostos para teste
exports._interno = { converterSchema, ferramentasParaOllama, mensagensParaOllama, tirarRaciocinio };
