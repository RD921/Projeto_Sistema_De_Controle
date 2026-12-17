const automationRoutes = require("./automation/routes/automationRoutes");
const express = require("express");
const path = require("path");
const fs = require("fs");
const helmet = require("helmet");
const cors = require("cors");
const authRoutes        = require("./routes/authRoutes");
const userRoutes        = require("./routes/userRoutes");
const productRoutes     = require("./routes/productRoutes");
const orderRoutes       = require("./routes/orderRoutes");
const customerRoutes    = require("./routes/customerRoutes");
const integrationRoutes = require("./routes/integrationRoutes");
const webhookRoutes     = require("./routes/webhookRoutes");
const reportRoutes      = require("./routes/reportRoutes");
const tenantRoutes      = require("./routes/tenantRoutes");
const planRoutes        = require("./routes/planRoutes");
const marketingRoutes   = require("./routes/marketingRoutes");
const eventRoutes       = require("./routes/eventRoutes");
const aiRoutes          = require("./routes/aiRoutes");
const onboardingRoutes  = require("./routes/onboardingRoutes");
const moduleRoutes = require("./routes/moduleRoutes");
const integrationCatalogRoutes = require("./routes/integrationCatalogRoutes");
const financeiroRoutes = require("./routes/financeiroRoutes");
const googleRoutes = require("./routes/googleRoutes");
const contabilidadeRoutes = require("./routes/contabilidadeRoutes");
const obrigacoesRoutes = require("./routes/obrigacoesRoutes");
const documentosRoutes = require("./routes/documentosRoutes");
const bancosRoutes = require("./routes/bancosRoutes");
const centrosCustoRoutes = require("./routes/centrosCustoRoutes");
const motorFinanceiroRoutes = require("./routes/motorFinanceiroRoutes");
const rentabilidadeRoutes = require("./routes/rentabilidadeRoutes");
const fluxoPreditivoRoutes = require("./routes/fluxoPreditivoRoutes");
const tesourariaRoutes = require("./routes/tesourariaRoutes");
const orcamentoRoutes = require("./routes/orcamentoRoutes");
const automacaoFinanceiraRoutes = require("./routes/automacaoFinanceiraRoutes");
const alertasRoutes = require("./routes/alertasRoutes");
const fechamentoRoutes = require("./routes/fechamentoRoutes");
const auditoriaRoutes = require("./routes/auditoriaRoutes");
const fiscalProfundoRoutes = require("./routes/fiscalProfundoRoutes");
const contractsRoutes = require("./routes/contractsRoutes");
const cardsRoutes = require("./routes/cardsRoutes");
const scenarioRoutes = require("./routes/scenarioRoutes");

const app = express();

// CSP desligado: o painel React usa imagens e estilos de outros sites
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: "*", methods: ["GET","POST","PUT","DELETE"], allowedHeaders: ["Content-Type","Authorization"] }));
app.use(express.json());

// Saúde do sistema: o painel e você podem consultar para saber se banco e IA estão respondendo
app.get("/api/health", async (req, res) => {
  const r = { ok: true, banco: "ok", ia: "desligada", hora: new Date().toISOString() };
  try { await require("./config/db").query("SELECT 1"); } catch (e) { r.ok = false; r.banco = "falhou: " + e.code; }
  if (String(process.env.LLM_PROVIDER || "").toLowerCase() === "ollama") {
    try {
      const base = (process.env.OLLAMA_URL || process.env.OLLAMA_HOST || "http://127.0.0.1:11434").replace(/\/$/, "");
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 2500);
      const resp = await fetch(base + "/api/tags", { signal: ctl.signal }); clearTimeout(t);
      const j = await resp.json(); r.ia = "ok"; r.modelos = (j.models || []).map(m => m.name);
    } catch { r.ia = "não respondeu (o Ollama está ligado?)"; }
  } else if (process.env.GEMINI_API_KEY) r.ia = "gemini";
  res.status(r.ok ? 200 : 503).json(r);
});

app.use("/api/automations", automationRoutes);
app.use("/api/auth",         authRoutes);
app.use("/api/users",        userRoutes);
app.use("/api/products",     productRoutes);
app.use("/api/conexoes",     require("./routes/conexoesRoutes"));
app.use("/api/orders",       orderRoutes);
app.use("/api/customers",    customerRoutes);
app.use("/api/integrations", integrationRoutes);
app.use("/api/webhooks/automation", require("./automation/routes/automationWebhookRoutes"));
app.use("/api/webhooks",     webhookRoutes);
app.use("/api/reports",      reportRoutes);
app.use("/api/relatorios-periodicos", require("./routes/relatoriosPeriodicosRoutes"));
app.use("/api/tenants",      tenantRoutes);
app.use("/api/plans",        planRoutes);
app.use("/api/marketing",    require("./services/marketingSchema").middleware);
app.use("/api/marketing",    marketingRoutes);
app.use("/api/events",       eventRoutes);
app.use("/api/ai",           aiRoutes);
app.use("/api/onboarding",   onboardingRoutes);
app.use("/api/modules", moduleRoutes);
app.use("/api/integrations-catalog", integrationCatalogRoutes);
app.use("/api/financeiro", financeiroRoutes);
app.use("/api/google", googleRoutes);
app.use("/api/contabilidade", contabilidadeRoutes);
app.use("/api/obrigacoes", obrigacoesRoutes);
app.use("/api/documentos", documentosRoutes);
app.use("/api/bancos", bancosRoutes);
app.use("/api/centros-custo", centrosCustoRoutes);
app.use("/api/motor-financeiro", motorFinanceiroRoutes);
app.use("/api/rentabilidade", rentabilidadeRoutes);
app.use("/api/fluxo-preditivo", fluxoPreditivoRoutes);
app.use("/api/tesouraria", tesourariaRoutes);
app.use("/api/orcamento", orcamentoRoutes);
app.use("/api/automacao-financeira", automacaoFinanceiraRoutes);
app.use("/api/alertas", alertasRoutes);
app.use("/api/fechamento", fechamentoRoutes);
app.use("/api/auditoria", auditoriaRoutes);
app.use("/api/fiscal-profundo", fiscalProfundoRoutes);
app.use("/api/contratos", contractsRoutes);
app.use("/api/cartoes", cardsRoutes);
app.use("/api/cenarios", scenarioRoutes);
app.use("/api/marketing/leads", require("./routes/marketingLeadsRoutes"));
app.use("/api/marketing/segments", require("./routes/marketingSegmentsRoutes"));
app.use("/api/marketing/campaigns", require("./routes/marketingCampaignsRoutes"));
app.use("/api/marketing/scoring", require("./routes/marketingScoringRoutes"));
app.use("/api/marketing/attribution", require("./routes/marketingAttributionRoutes"));
app.use("/api/marketing/journeys", require("./routes/marketingJourneysRoutes"));
app.use("/api/marketing/dashboard", require("./routes/marketingDashboardRoutes"));
app.use("/api/marketing/forms", require("./routes/marketingFormsRoutes"));
app.use("/api/marketing/landing-pages", require("./routes/marketingLandingPagesRoutes"));
app.use("/api/marketing/ab-tests", require("./routes/marketingAbTestsRoutes"));
app.use("/api/marketing", require("./routes/marketingCentralRoutes"));
app.use("/api/stock", require("./routes/stockRoutes"));
app.use("/api/crm", require("./routes/crmRoutes"));
app.use("/api/crm/dashboard", require("./routes/crmDashboardRoutes"));
app.use("/api/bi", require("./routes/biRoutes"));
app.use("/api/fiscal-documents", require("./routes/fiscalDocumentsRoutes"));
app.use("/api/logistica", require("./routes/logisticsRoutes"));
app.use("/api/logistica/devolucoes", require("./routes/logisticsReturnsRoutes"));
app.use("/api/settings", require("./routes/settingsRoutes"));
app.use("/api/sac", require("./routes/sacRoutes"));
app.use("/api/compras", require("./routes/comprasRoutes"));
app.use("/api/certificado-digital", require("./routes/certificadoDigitalRoutes"));
app.use("/assistente", require("./routes/ariaAcoes"));
app.use("/api/assistente", require("./routes/ariaAcoes")); // o painel chama por /api/assistente
app.use("/api/canais-venda", require("./routes/salesChannelsRoutes"));
app.use("/api/lojas", require("./routes/storesRoutes"));

// Rota de API inexistente: resposta em JSON (e não uma página de erro)
app.use("/api", (req, res) => res.status(404).json({ error: "Rota não encontrada" }));

// ---------------------------------------------------------------------------
// PAINEL (React): depois do "npm run build", o servidor entrega o painel
// no mesmo endereço da API. Assim, painel e API ficam num lugar só.
// ---------------------------------------------------------------------------
const PASTA_PAINEL = path.join(__dirname, "..", "frontend", "dist");
if (fs.existsSync(path.join(PASTA_PAINEL, "index.html"))) {
  app.use(express.static(PASTA_PAINEL, { index: false, maxAge: "1h" }));
  app.use((req, res, next) => {
    if (req.method !== "GET" || req.path.startsWith("/api/")) return next();
    if (!req.accepts("html")) return next();
    res.sendFile(path.join(PASTA_PAINEL, "index.html"));
  });
}

// Último recurso: qualquer erro não tratado vira uma resposta clara em JSON, sem derrubar o servidor
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  let status = err.status || err.statusCode || 500;
  let msg = status < 500 ? err.message : "Erro interno. Tente novamente em instantes.";
  if (err.code === "LIMIT_FILE_SIZE") { status = 413; msg = "O arquivo é grande demais."; }
  else if (err.type === "entity.parse.failed") { status = 400; msg = "O corpo da requisição não é um JSON válido."; }
  else if (err.type === "entity.too.large") { status = 413; msg = "Os dados enviados são grandes demais."; }
  if (status >= 500) console.error("[ERRO]", req.method, req.originalUrl, err.stack || err.message);
  res.status(status).json({ error: msg });
});

module.exports = app;