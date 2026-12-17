require("dotenv").config();
const app = require("./src/app");
const scheduler = require("./src/automation/engine/Scheduler");
const financialEventsCron = require("./src/automation/engine/FinancialEventsCron");
const waitResumer = require("./src/automation/engine/WaitResumer");
const segmentRecalcCron = require("./src/automation/engine/SegmentRecalcCron");
const crmTasksCron = require("./src/automation/engine/CrmTasksCron");
const sacSlaCron = require("./src/automation/engine/SacSlaCron");
const marketingCentralCron = require("./src/automation/engine/MarketingCentralCron");
// Redundância: um erro numa rotina de fundo (cron, integração) não pode derrubar o servidor inteiro.
process.on("unhandledRejection", (motivo) => console.error("[ERRO NÃO TRATADO]", motivo && motivo.stack ? motivo.stack : motivo));
process.on("uncaughtException", (err) => console.error("[EXCEÇÃO NÃO TRATADA]", err && err.stack ? err.stack : err));

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
  scheduler.init();
  financialEventsCron.init();
  waitResumer.init();
  segmentRecalcCron.init();
  crmTasksCron.init();
  sacSlaCron.init();
  marketingCentralCron.init();
  require("./src/services/fiscal/capturaFiscalService").iniciar();
  require("./src/services/geminiService").aquecerOllama();
});