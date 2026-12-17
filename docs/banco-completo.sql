-- =====================================================================================
-- EcomFlow — banco de dados COMPLETO (estrutura + dados iniciais)
-- Gerado em 2026-12-16T15:42:41.262Z por scripts/gerar-sql-completo.js
--
-- COMO USAR (MySQL Workbench): abra este arquivo, escolha a conexão "Local" e execute tudo
-- (raio ⚡ / Ctrl+Shift+Enter). Cria o banco "ecomcapfinal" do zero; se ele já existir com tabelas,
-- use outro nome (troque nas 2 linhas abaixo) para não misturar.
-- Depois, aponte o .env: DB_NAME=ecomcapfinal  e crie o administrador: node scripts/criar-banco.js --admin
--
-- CONTEÚDO: 122 tabelas, 134 gatilhos de isolamento entre empresas, regras CHECK e dados iniciais
-- (planos, empresa padrão, módulos, permissões). Nenhum usuário é criado aqui.
--
-- ÍNDICE (ordem de execução):
--  01. 00_base  →  plans, tenants, users, products, customers, orders, order_items, integrations, marketplace_orders, webhooks_log
--  02. 2fa
--  03. ai_settings  →  ai_settings
--  04. aria_acoes  →  aria_acoes
--  05. aria_mensagens  →  aria_mensagens
--  06. captura_fiscal  →  fiscal_captura, documentos_recebidos
--  07. configuracoes_v2  →  audit_log
--  08. crm_activities  →  crm_activities
--  09. login_attempts  →  login_attempts
--  10. modulo_conexoes  →  connection_devices, nota_importacoes
--  11. moeda_tenants
--  12. password_reset
--  13. permissions_base  →  permissions, user_permissions
--  14. tenant_id_integrations
--  15. tenant_id_marketplace_orders
--  16. tenant_tipo_juridico
--  17. alertas  →  financial_alerts
--  18. auditoria  →  audit_logs, approval_thresholds
--  19. automation_engine  →  automations, automation_nodes, automation_edges, automation_executions, automation_logs
--  20. automation_events  →  automation_events
--  21. cartoes_corporativos  →  marketing_leads, marketing_segments, marketing_segment_members, marketing_campaigns
--  22. centros_custo  →  cost_centers
--  23. company_onboarding  →  company_onboarding
--  24. compras_cotacoes  →  compras_cotacoes, compras_cotacao_itens
--  25. compras_module  →  compras_fornecedores, compras_pedidos, compras_itens
--  26. contabilidade  →  chart_of_accounts, accounting_entries, accounting_entry_lines
--  27. contratos  →  contracts
--  28. crm  →  crm_deals, crm_interactions, crm_tasks
--  29. documentos  →  financial_documents
--  30. estoque_movimentacoes  →  stock_movements
--  31. event_types  →  event_types
--  32. execution_pause  →  automation_execution_state
--  33. financeiro  →  financial_entries
--  34. fiscal_cadastro  →  company_fiscal_data
--  35. fiscal_calculos  →  fiscal_calculos
--  36. fiscal_documents  →  fiscal_documents
--  37. google_integration  →  google_integrations
--  38. integrations_catalog  →  integrations_catalog, tenant_integrations
--  39. logistics_base  →  logistics_warehouses, logistics_carriers, logistics_shipments, logistics_tracking_events
--  40. logistics_returns  →  logistics_returns
--  41. logistics_transfers  →  logistics_transfers, logistics_stock_by_warehouse
--  42. marketing_ab_tests  →  marketing_ab_tests, marketing_ab_variants, marketing_ab_assignments
--  43. marketing_attribution  →  marketing_conversions
--  44. marketing_forms  →  marketing_forms, marketing_form_submissions
--  45. marketing_fundacao  →  marketing_leads, marketing_segments, marketing_segment_members, marketing_campaigns
--  46. marketing_journeys  →  marketing_journey_enrollments
--  47. marketing_landing_pages  →  marketing_landing_pages
--  48. marketing_scoring  →  marketing_scoring_rules, marketing_lead_score_history
--  49. ml_webhook_log  →  ml_webhook_log
--  50. modules_system  →  modules_catalog, tenant_modules
--  51. motor_automacao_financeira  →  financial_automation_rules, financial_automation_logs
--  52. motor_financeiro  →  financial_settings, order_financial_breakdown
--  53. multiempresa  →  user_tenants
--  54. obrigacoes_fiscais  →  fiscal_obligations
--  55. orcamento  →  budgets
--  56. rentabilidade
--  57. sac_conhecimento  →  sac_kb_articles, sac_quick_replies
--  58. sac_filas_equipes  →  sac_teams, sac_team_members, sac_queues
--  59. sac_module  →  sac_tickets, sac_messages, sac_ticket_historico
--  60. sac_qualidade  →  sac_ratings
--  61. sac_sla  →  sac_sla_rules
--  62. sales_channels  →  sales_channels, stores
--  63. scenarios  →  scenarios
--  64. evolucao_contas_pagar_receber
--  65. fix_modulos_logistica_relatorios_financeiro
--  66. fix_user_tenants_empresa_padrao
--  67. merge_ecommerce_module
--  68. remove_atendimento_modulo_catalogo
--  69. remove_compras_modulo_catalogo
--  70. remove_fiscal_modulo_catalogo
--  71. certificado_digital
--  72. crm_module
--  73. crm_task_notified
--  74. financial_events
--  75. integracao_ativa_flag
--  76. logistics_events
--  77. logistics_operation
--  78. modulo_conexoes
--  79. onboarding_ia
--  80. alter_fiscal_calculos_add_obrigacao
--  81. alter_modules_nativo
--  82. bancos  →  bank_accounts, bank_transactions
--  83. cartoes_corporativos  →  corporate_cards, card_transactions, card_invoices
--  84. centros_custo
--  85. compras_cotacoes  →  compras_cotacao_fornecedores, compras_cotacao_precos
--  86. contratos  →  contract_generated_entries
--  87. crm
--  88. estoque_movimentacoes
--  89. financeiro
--  90. sac_filas_equipes
--  91. tesouraria  →  bank_transfers, investments
--  92. merge_ecommerce_module
--  93. sistema: marketing (criado pelo próprio sistema)  →  marketing_tenant_setup, marketing_funnels, marketing_funnel_stages, marketing_lead_events, marketing_tracking_links, marketing_link_clicks, marketing_spend, marketing_recommendations, marketing_tasks, marketing_recovery_rules, marketing_strategies
--  94. sistema: fechamento de caixa  →  fechamentos_caixa
--  95. sistema: automações
--  96. sistema: permissões do SAC
--  97. zz_endurecimento_multiempresa
--  98. endurecimento: isolamento entre empresas e valores
-- =====================================================================================

CREATE DATABASE IF NOT EXISTS `ecomcapfinal` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `ecomcapfinal`;
SET NAMES utf8mb4;

-- -------------------------------------------------------------------------------------
-- 01. 00_base.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS plans (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(100) NOT NULL,
  descricao TEXT NULL,
  preco_mensal DECIMAL(10,2) NOT NULL DEFAULT 0,
  limite_produtos INT NOT NULL DEFAULT 100,
  limite_pedidos_mes INT NOT NULL DEFAULT 500,
  limite_usuarios INT NOT NULL DEFAULT 5,
  marketplaces_permitidos JSON NULL,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS tenants (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(150) NOT NULL,
  email VARCHAR(150) NULL,
  plan_id INT NOT NULL DEFAULT 1,
  trial_ends_at DATETIME NULL,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_tenants_plan FOREIGN KEY (plan_id) REFERENCES plans(id)
);
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NULL,
  nome VARCHAR(150) NOT NULL,
  email VARCHAR(150) NOT NULL,
  senha VARCHAR(255) NOT NULL,
  role ENUM('admin','user') NOT NULL DEFAULT 'user',
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_users_email (email),
  INDEX idx_users_tenant (tenant_id),
  CONSTRAINT fk_users_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  nome VARCHAR(200) NOT NULL,
  descricao TEXT NULL,
  sku VARCHAR(80) NOT NULL,
  preco DECIMAL(10,2) NOT NULL DEFAULT 0,
  estoque INT NOT NULL DEFAULT 0,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  ml_item_id VARCHAR(60) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_products_tenant_sku (tenant_id, sku),
  CONSTRAINT fk_products_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS customers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  nome VARCHAR(200) NOT NULL,
  email VARCHAR(200) NOT NULL,
  telefone VARCHAR(40) NULL,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_customers_tenant_email (tenant_id, email),
  CONSTRAINT fk_customers_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  customer_id INT NOT NULL,
  total DECIMAL(12,2) NOT NULL DEFAULT 0,
  status VARCHAR(20) NOT NULL DEFAULT 'pendente',
  observacao TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_orders_tenant_status (tenant_id, status),
  INDEX idx_orders_tenant_data (tenant_id, created_at),
  CONSTRAINT fk_orders_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  CONSTRAINT fk_orders_customer FOREIGN KEY (customer_id) REFERENCES customers(id)
);
CREATE TABLE IF NOT EXISTS order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  product_id INT NOT NULL,
  quantidade INT NOT NULL,
  preco_unitario DECIMAL(10,2) NOT NULL,
  CONSTRAINT fk_oi_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_oi_product FOREIGN KEY (product_id) REFERENCES products(id)
);
CREATE TABLE IF NOT EXISTS integrations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  marketplace VARCHAR(50) NOT NULL,
  app_id VARCHAR(120) NULL,
  client_secret VARCHAR(255) NULL,
  access_token TEXT NULL,
  refresh_token TEXT NULL,
  expires_at DATETIME NULL,
  seller_id VARCHAR(60) NULL,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS marketplace_orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  marketplace VARCHAR(50) NOT NULL,
  marketplace_order_id VARCHAR(80) NOT NULL,
  status VARCHAR(50) NULL,
  total DECIMAL(12,2) NULL,
  buyer_name VARCHAR(200) NULL,
  buyer_email VARCHAR(200) NULL,
  raw_data JSON NULL,
  synced_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_mo_lookup (marketplace, marketplace_order_id)
);
CREATE TABLE IF NOT EXISTS webhooks_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  marketplace VARCHAR(50) NOT NULL,
  topic VARCHAR(100) NULL,
  resource VARCHAR(255) NULL,
  payload JSON NULL,
  processado BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO plans (id, nome, descricao, preco_mensal, limite_produtos, limite_pedidos_mes, limite_usuarios, marketplaces_permitidos) VALUES
 (1, 'Básico', 'Para começar', 0, 100, 500, 5, JSON_ARRAY('mercadolivre')),
 (2, 'Profissional', 'Para crescer', 99.90, 1000, 5000, 15, JSON_ARRAY('mercadolivre','shopee','amazon')),
 (3, 'Empresarial', 'Sem limites práticos', 299.90, 100000, 100000, 100, JSON_ARRAY('mercadolivre','shopee','amazon','magalu'));
INSERT INTO tenants (id, nome, email, plan_id) VALUES (1, 'Minha Empresa', NULL, 3);

-- -------------------------------------------------------------------------------------
-- 02. add_2fa.sql
-- -------------------------------------------------------------------------------------
ALTER TABLE users ADD COLUMN totp_secret VARCHAR(255) NULL;
ALTER TABLE users ADD COLUMN totp_enabled BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE users ADD COLUMN totp_backup_codes TEXT NULL;

-- -------------------------------------------------------------------------------------
-- 03. add_ai_settings.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE ai_settings (
  tenant_id INT PRIMARY KEY,
  nivel_detalhamento ENUM('objetivo','equilibrado','detalhado','executivo') NOT NULL DEFAULT 'equilibrado',
  forma_comunicacao ENUM('direta','executiva','tecnica','explicativa') NOT NULL DEFAULT 'direta',
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);

-- -------------------------------------------------------------------------------------
-- 04. add_aria_acoes.sql
-- -------------------------------------------------------------------------------------
ALTER TABLE users ADD COLUMN aria_pin_hash VARCHAR(255) NULL;
CREATE TABLE IF NOT EXISTS aria_acoes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  usuario_id INT NOT NULL,
  tipo VARCHAR(50) NOT NULL,
  parametros JSON NOT NULL,
  resumo TEXT NOT NULL,
  analise_impacto TEXT NOT NULL,
  nivel_risco ENUM('baixo','medio','alto') NOT NULL DEFAULT 'medio',
  status ENUM('pendente','confirmada','negada','expirada','erro') NOT NULL DEFAULT 'pendente',
  resultado JSON NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  confirmed_at TIMESTAMP NULL,
  INDEX idx_tenant_status (tenant_id, status)
);

-- -------------------------------------------------------------------------------------
-- 05. add_aria_mensagens.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS aria_mensagens (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  usuario_id INT NOT NULL,
  role ENUM('user','assistant') NOT NULL,
  texto MEDIUMTEXT NOT NULL,
  acao JSON NULL,
  lida TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_aria_msg_usuario (tenant_id, usuario_id, id),
  INDEX idx_aria_msg_nao_lidas (tenant_id, usuario_id, role, lida),
  CONSTRAINT fk_aria_msg_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);

-- -------------------------------------------------------------------------------------
-- 06. add_captura_fiscal.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS fiscal_captura (
  tenant_id INT PRIMARY KEY,
  ativo TINYINT(1) NOT NULL DEFAULT 0,
  ambiente TINYINT NOT NULL DEFAULT 1,
  cnpj VARCHAR(14) NULL,
  uf_codigo TINYINT NULL,
  captura_nfe TINYINT(1) NOT NULL DEFAULT 1,
  captura_cte TINYINT(1) NOT NULL DEFAULT 1,
  captura_nfse TINYINT(1) NOT NULL DEFAULT 1,
  ciencia_auto TINYINT(1) NOT NULL DEFAULT 1,
  propostas_desde DATE NULL,
  nsu_nfe VARCHAR(20) NOT NULL DEFAULT '0',
  nsu_cte VARCHAR(20) NOT NULL DEFAULT '0',
  nsu_nfse VARCHAR(20) NOT NULL DEFAULT '0',
  prox_nfe DATETIME NULL,
  prox_cte DATETIME NULL,
  prox_nfse DATETIME NULL,
  status_nfe VARCHAR(255) NULL,
  status_cte VARCHAR(255) NULL,
  status_nfse VARCHAR(255) NULL,
  ultima_execucao DATETIME NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS documentos_recebidos (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  tipo ENUM('nfe','cte','nfse') NOT NULL,
  chave VARCHAR(60) NOT NULL,
  nsu VARCHAR(20) NULL,
  situacao ENUM('resumo','completo') NOT NULL DEFAULT 'completo',
  processamento ENUM('novo','proposta','arquivado','informativo','sem_itens') NOT NULL DEFAULT 'novo',
  emitente VARCHAR(200) NULL,
  emitente_doc VARCHAR(20) NULL,
  numero VARCHAR(30) NULL,
  valor DECIMAL(14,2) NULL,
  emissao DATETIME NULL,
  xml MEDIUMTEXT NULL,
  proposta_id INT NULL,
  ciencia_em DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_doc_recebido (tenant_id, tipo, chave),
  INDEX idx_doc_rec_tenant (tenant_id, tipo, created_at),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);

-- -------------------------------------------------------------------------------------
-- 07. add_configuracoes_v2.sql
-- -------------------------------------------------------------------------------------
ALTER TABLE tenants ADD COLUMN pais VARCHAR(50) NOT NULL DEFAULT 'Brasil';
CREATE TABLE audit_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  usuario_id INT NULL,
  usuario_nome VARCHAR(150) NULL,
  acao VARCHAR(255) NOT NULL,
  origem VARCHAR(100) NOT NULL,
  valor_anterior VARCHAR(255) NULL,
  valor_novo VARCHAR(255) NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);

-- -------------------------------------------------------------------------------------
-- 08. add_crm_activities.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS crm_activities (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  customer_id INT NOT NULL,
  tipo VARCHAR(50) NOT NULL,
  descricao TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_crm_activities_customer (tenant_id, customer_id)
);

-- -------------------------------------------------------------------------------------
-- 09. add_login_attempts.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE login_attempts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(150) NOT NULL,
  user_id INT NULL,
  tenant_id INT NULL,
  sucesso BOOLEAN NOT NULL,
  motivo_falha VARCHAR(100) NULL,
  ip VARCHAR(45) NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_email (email),
  INDEX idx_tenant (tenant_id)
);

-- -------------------------------------------------------------------------------------
-- 10. add_modulo_conexoes.sql
-- -------------------------------------------------------------------------------------
ALTER TABLE products ADD COLUMN codigo_barras VARCHAR(64) NULL;
CREATE INDEX idx_products_barras ON products (tenant_id, codigo_barras);
CREATE TABLE IF NOT EXISTS connection_devices (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  nome VARCHAR(100) NOT NULL,
  tipo ENUM('leitor_usb','camera','impressora_cupom','impressora_etiqueta','scanner_documento') NOT NULL,
  conexao ENUM('sistema','usb','serial','bluetooth','rede') NOT NULL DEFAULT 'sistema',
  config JSON NULL,
  ativo TINYINT(1) NOT NULL DEFAULT 1,
  ultimo_uso TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_conn_dev_tenant (tenant_id, tipo),
  CONSTRAINT fk_conn_dev_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS nota_importacoes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  usuario_id INT NULL,
  origem ENUM('foto','xml','pdf','texto') NOT NULL,
  arquivo_nome VARCHAR(255) NULL,
  chave_acesso VARCHAR(44) NULL,
  numero VARCHAR(30) NULL,
  fornecedor VARCHAR(200) NULL,
  total DECIMAL(12,2) NULL,
  itens JSON NULL,
  proposta_id INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_nota_chave (tenant_id, chave_acesso),
  INDEX idx_nota_tenant (tenant_id, created_at),
  CONSTRAINT fk_nota_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);

-- -------------------------------------------------------------------------------------
-- 11. add_moeda_tenants.sql
-- -------------------------------------------------------------------------------------
ALTER TABLE tenants
  ADD COLUMN moeda VARCHAR(3) NOT NULL DEFAULT 'BRL' AFTER trial_ends_at;

-- -------------------------------------------------------------------------------------
-- 12. add_password_reset.sql
-- -------------------------------------------------------------------------------------
ALTER TABLE users
  ADD COLUMN reset_token VARCHAR(64) NULL,
  ADD COLUMN reset_token_expires DATETIME NULL;

-- -------------------------------------------------------------------------------------
-- 13. add_permissions_base.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE permissions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  chave VARCHAR(100) NOT NULL UNIQUE,
  label VARCHAR(150) NOT NULL,
  modulo VARCHAR(50) NOT NULL,
  descricao VARCHAR(255) NULL
);
CREATE TABLE user_permissions (
  user_id INT NOT NULL,
  permission_id INT NOT NULL,
  concedido_por INT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, permission_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE CASCADE,
  FOREIGN KEY (concedido_por) REFERENCES users(id) ON DELETE SET NULL
);
INSERT INTO permissions (chave, label, modulo, descricao) VALUES
  ('financeiro.ver', 'Ver Financeiro', 'financeiro', 'Visualizar dados do modulo Financeiro'),
  ('financeiro.editar', 'Editar Financeiro', 'financeiro', 'Criar/editar lancamentos financeiros'),
  ('crm.ver', 'Ver CRM', 'crm', 'Visualizar pipeline e clientes do CRM'),
  ('crm.editar', 'Editar CRM', 'crm', 'Criar/editar oportunidades e tarefas'),
  ('logistica.ver', 'Ver Logistica', 'logistica', 'Visualizar envios e indicadores logisticos'),
  ('logistica.editar', 'Editar Logistica', 'logistica', 'Criar/editar envios, depositos e transportadoras'),
  ('marketing.ver', 'Ver Marketing', 'marketing', 'Visualizar leads e campanhas'),
  ('marketing.editar', 'Editar Marketing', 'marketing', 'Criar/editar campanhas e leads'),
  ('usuarios.gerenciar', 'Gerenciar Usuários', 'sistema', 'Criar usuarios, mudar papel, ativar/desativar'),
  ('relatorios.ver', 'Ver Relatórios', 'relatorios', 'Visualizar relatorios e dashboard executivo');

-- -------------------------------------------------------------------------------------
-- 14. add_tenant_id_integrations.sql
-- -------------------------------------------------------------------------------------
ALTER TABLE integrations ADD COLUMN tenant_id INT NULL AFTER id;
ALTER TABLE integrations ADD FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE;
ALTER TABLE integrations ADD UNIQUE KEY uk_tenant_marketplace (tenant_id, marketplace);

-- -------------------------------------------------------------------------------------
-- 15. add_tenant_id_marketplace_orders.sql
-- -------------------------------------------------------------------------------------
ALTER TABLE marketplace_orders ADD COLUMN tenant_id INT NULL AFTER id;
ALTER TABLE marketplace_orders ADD FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE;

-- -------------------------------------------------------------------------------------
-- 16. add_tenant_tipo_juridico.sql
-- -------------------------------------------------------------------------------------
ALTER TABLE tenants
  ADD COLUMN tipo_juridico ENUM('mei','me','epp','ltda','outros','nao_definido') NOT NULL DEFAULT 'nao_definido';

-- -------------------------------------------------------------------------------------
-- 17. create_alertas.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS financial_alerts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  tipo VARCHAR(50) NOT NULL COMMENT 'risco_caixa, obrigacao_proxima, despesa_acima_orcamento, margem_baixa, inadimplencia',
  severidade ENUM('normal','atencao','importante','critico') NOT NULL DEFAULT 'atencao',
  titulo VARCHAR(255) NOT NULL,
  descricao TEXT,
  referencia_tipo VARCHAR(50) NULL COMMENT 'ex: fiscal_obligation, financial_entry, cost_center',
  referencia_id INT NULL,
  lido BOOLEAN DEFAULT FALSE,
  resolvido BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);

-- -------------------------------------------------------------------------------------
-- 18. create_auditoria.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS audit_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  user_id INT NULL,
  user_email VARCHAR(150) NULL,
  acao VARCHAR(100) NOT NULL,
  entidade_tipo VARCHAR(50) NOT NULL,
  entidade_id INT NULL,
  detalhes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);
CREATE TABLE IF NOT EXISTS approval_thresholds (
  tenant_id INT PRIMARY KEY,
  valor_minimo DECIMAL(12,2) NOT NULL DEFAULT 5000.00 COMMENT 'valor a partir do qual só admin pode aprovar',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);
INSERT INTO approval_thresholds (tenant_id)
SELECT id FROM tenants t
WHERE NOT EXISTS (SELECT 1 FROM approval_thresholds at WHERE at.tenant_id = t.id);

-- -------------------------------------------------------------------------------------
-- 19. create_automation_engine.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS automations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  status ENUM('draft','active','paused','error','archived') DEFAULT 'draft',
  version INT DEFAULT 1,
  created_by INT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_tenant (tenant_id)
);
CREATE TABLE IF NOT EXISTS automation_nodes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  automation_id INT NOT NULL,
  node_id VARCHAR(64) NOT NULL,
  type VARCHAR(50) NOT NULL,
  label VARCHAR(255),
  config JSON,
  position_x INT DEFAULT 0,
  position_y INT DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (automation_id) REFERENCES automations(id) ON DELETE CASCADE,
  INDEX idx_automation (automation_id)
);
CREATE TABLE IF NOT EXISTS automation_edges (
  id INT AUTO_INCREMENT PRIMARY KEY,
  automation_id INT NOT NULL,
  source_node_id VARCHAR(64) NOT NULL,
  target_node_id VARCHAR(64) NOT NULL,
  source_handle VARCHAR(50) DEFAULT 'default',
  target_handle VARCHAR(50) DEFAULT 'default',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (automation_id) REFERENCES automations(id) ON DELETE CASCADE,
  INDEX idx_automation (automation_id)
);
CREATE TABLE IF NOT EXISTS automation_executions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  automation_id INT NOT NULL,
  tenant_id INT NOT NULL,
  status ENUM('queued','running','success','failed','cancelled') DEFAULT 'queued',
  trigger_type VARCHAR(50) DEFAULT 'manual',
  trigger_data JSON,
  started_at DATETIME,
  finished_at DATETIME,
  duration_ms INT,
  error_message TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (automation_id) REFERENCES automations(id) ON DELETE CASCADE,
  INDEX idx_automation (automation_id),
  INDEX idx_tenant (tenant_id)
);
CREATE TABLE IF NOT EXISTS automation_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  execution_id INT NOT NULL,
  node_id VARCHAR(64),
  level ENUM('info','warning','error') DEFAULT 'info',
  message TEXT,
  input_data JSON,
  output_data JSON,
  duration_ms INT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (execution_id) REFERENCES automation_executions(id) ON DELETE CASCADE,
  INDEX idx_execution (execution_id)
);

-- -------------------------------------------------------------------------------------
-- 20. create_automation_events.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS automation_events (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  event_type VARCHAR(150) NOT NULL,
  payload JSON,
  automations_disparadas INT NOT NULL DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_tenant (tenant_id),
  INDEX idx_event_type (event_type)
);

-- -------------------------------------------------------------------------------------
-- 21. create_cartoes_corporativos.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS marketing_leads (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  nome VARCHAR(255) NOT NULL,
  email VARCHAR(255),
  telefone VARCHAR(50),
  empresa VARCHAR(255),
  origem VARCHAR(100),
  canal VARCHAR(100),
  status ENUM('novo','contactado','engajado','qualificado','oportunidade','cliente','perdido','inativo') NOT NULL DEFAULT 'novo',
  score INT NOT NULL DEFAULT 0,
  temperatura ENUM('frio','morno','quente') NOT NULL DEFAULT 'morno',
  customer_id INT NULL,
  responsavel_id INT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  INDEX idx_tenant (tenant_id),
  INDEX idx_status (status)
);
CREATE TABLE IF NOT EXISTS marketing_segments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  nome VARCHAR(255) NOT NULL,
  descricao TEXT,
  tipo ENUM('estatico','dinamico') NOT NULL DEFAULT 'estatico',
  criterios JSON NULL,
  created_by INT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  INDEX idx_tenant (tenant_id)
);
CREATE TABLE IF NOT EXISTS marketing_segment_members (
  id INT AUTO_INCREMENT PRIMARY KEY,
  segment_id INT NOT NULL,
  lead_id INT NULL,
  customer_id INT NULL,
  added_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (segment_id) REFERENCES marketing_segments(id) ON DELETE CASCADE,
  INDEX idx_segment (segment_id)
);
CREATE TABLE IF NOT EXISTS marketing_campaigns (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  nome VARCHAR(255) NOT NULL,
  objetivo VARCHAR(255),
  tipo ENUM('email','sms','whatsapp','push','ads','social','outro') NOT NULL DEFAULT 'outro',
  segment_id INT NULL,
  automation_id INT NULL,
  status ENUM('rascunho','agendada','ativa','pausada','finalizada','cancelada') NOT NULL DEFAULT 'rascunho',
  orcamento DECIMAL(10,2) NULL,
  data_inicio DATE NULL,
  data_fim DATE NULL,
  created_by INT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (segment_id) REFERENCES marketing_segments(id) ON DELETE SET NULL,
  FOREIGN KEY (automation_id) REFERENCES automations(id) ON DELETE SET NULL,
  INDEX idx_tenant (tenant_id),
  INDEX idx_status (status)
);

-- -------------------------------------------------------------------------------------
-- 22. create_centros_custo.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cost_centers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  codigo VARCHAR(20) NOT NULL,
  nome VARCHAR(100) NOT NULL,
  descricao VARCHAR(255),
  ativo BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  UNIQUE KEY uniq_codigo_tenant (tenant_id, codigo)
);
INSERT INTO cost_centers (tenant_id, codigo, nome, descricao)
SELECT t.id, 'GERAL', 'Geral', 'Centro de custo padrão para lançamentos não classificados'
FROM tenants t
WHERE NOT EXISTS (SELECT 1 FROM cost_centers c WHERE c.tenant_id = t.id AND c.codigo = 'GERAL');

-- -------------------------------------------------------------------------------------
-- 23. create_company_onboarding.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS company_onboarding (
  tenant_id INT PRIMARY KEY,
  segmento VARCHAR(50),
  canais JSON,
  sistema_gestao VARCHAR(50),
  areas_automatizar JSON,
  tamanho_operacao VARCHAR(20),
  objetivo VARCHAR(50),
  modulos_selecionados JSON,
  completed_at DATETIME NULL,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- -------------------------------------------------------------------------------------
-- 24. create_compras_cotacoes.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE compras_cotacoes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  titulo VARCHAR(255) NOT NULL,
  status ENUM('aberta','fechada','convertida') NOT NULL DEFAULT 'aberta',
  data_limite DATE NULL,
  observacoes TEXT NULL,
  created_by INT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);
CREATE TABLE compras_cotacao_itens (
  id INT AUTO_INCREMENT PRIMARY KEY,
  cotacao_id INT NOT NULL,
  product_id INT NOT NULL,
  quantidade INT NOT NULL,
  FOREIGN KEY (cotacao_id) REFERENCES compras_cotacoes(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT
);

-- -------------------------------------------------------------------------------------
-- 25. create_compras_module.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE compras_fornecedores (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  nome VARCHAR(200) NOT NULL,
  cnpj VARCHAR(20) NULL,
  contato VARCHAR(150) NULL,
  telefone VARCHAR(30) NULL,
  email VARCHAR(150) NULL,
  prazo_entrega_dias INT NULL,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);
CREATE TABLE compras_pedidos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  fornecedor_id INT NOT NULL,
  status ENUM('rascunho','enviado','confirmado','parcialmente_recebido','recebido','cancelado') NOT NULL DEFAULT 'rascunho',
  data_prevista DATE NULL,
  observacoes TEXT NULL,
  valor_total DECIMAL(12,2) NOT NULL DEFAULT 0,
  created_by INT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (fornecedor_id) REFERENCES compras_fornecedores(id) ON DELETE RESTRICT,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);
CREATE TABLE compras_itens (
  id INT AUTO_INCREMENT PRIMARY KEY,
  pedido_id INT NOT NULL,
  product_id INT NOT NULL,
  quantidade INT NOT NULL,
  quantidade_recebida INT NOT NULL DEFAULT 0,
  preco_unitario DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (pedido_id) REFERENCES compras_pedidos(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT
);

-- -------------------------------------------------------------------------------------
-- 26. create_contabilidade.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS chart_of_accounts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  codigo VARCHAR(20) NOT NULL,
  nome VARCHAR(150) NOT NULL,
  tipo ENUM('ativo','passivo','patrimonio_liquido','receita','despesa') NOT NULL,
  natureza ENUM('devedora','credora') NOT NULL,
  conta_pai_id INT NULL,
  nivel ENUM('sintetica','analitica') NOT NULL DEFAULT 'analitica',
  ativo BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (conta_pai_id) REFERENCES chart_of_accounts(id) ON DELETE SET NULL,
  UNIQUE KEY uniq_codigo_tenant (tenant_id, codigo)
);
CREATE TABLE IF NOT EXISTS accounting_entries (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  data DATE NOT NULL,
  historico VARCHAR(255) NOT NULL,
  documento VARCHAR(100),
  origem VARCHAR(50) DEFAULT 'manual',
  usuario_id INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (usuario_id) REFERENCES users(id) ON DELETE SET NULL
);
CREATE TABLE IF NOT EXISTS accounting_entry_lines (
  id INT AUTO_INCREMENT PRIMARY KEY,
  entry_id INT NOT NULL,
  conta_id INT NOT NULL,
  tipo ENUM('debito','credito') NOT NULL,
  valor DECIMAL(12,2) NOT NULL,

  FOREIGN KEY (entry_id) REFERENCES accounting_entries(id) ON DELETE CASCADE,
  FOREIGN KEY (conta_id) REFERENCES chart_of_accounts(id)
);
INSERT INTO chart_of_accounts (tenant_id, codigo, nome, tipo, natureza, conta_pai_id, nivel)
SELECT t.id, '1', 'ATIVO', 'ativo', 'devedora', NULL, 'sintetica' FROM tenants t
WHERE NOT EXISTS (SELECT 1 FROM chart_of_accounts c WHERE c.tenant_id = t.id AND c.codigo = '1');
INSERT INTO chart_of_accounts (tenant_id, codigo, nome, tipo, natureza, conta_pai_id, nivel)
SELECT t.id, '1.1', 'Ativo Circulante', 'ativo', 'devedora',
  (SELECT id FROM chart_of_accounts WHERE tenant_id = t.id AND codigo = '1'), 'sintetica'
FROM tenants t
WHERE NOT EXISTS (SELECT 1 FROM chart_of_accounts c WHERE c.tenant_id = t.id AND c.codigo = '1.1');
INSERT INTO chart_of_accounts (tenant_id, codigo, nome, tipo, natureza, conta_pai_id, nivel)
SELECT t.id, '1.1.01', 'Caixa', 'ativo', 'devedora',
  (SELECT id FROM chart_of_accounts WHERE tenant_id = t.id AND codigo = '1.1'), 'analitica'
FROM tenants t
WHERE NOT EXISTS (SELECT 1 FROM chart_of_accounts c WHERE c.tenant_id = t.id AND c.codigo = '1.1.01');
INSERT INTO chart_of_accounts (tenant_id, codigo, nome, tipo, natureza, conta_pai_id, nivel)
SELECT t.id, '1.1.02', 'Bancos', 'ativo', 'devedora',
  (SELECT id FROM chart_of_accounts WHERE tenant_id = t.id AND codigo = '1.1'), 'analitica'
FROM tenants t
WHERE NOT EXISTS (SELECT 1 FROM chart_of_accounts c WHERE c.tenant_id = t.id AND c.codigo = '1.1.02');
INSERT INTO chart_of_accounts (tenant_id, codigo, nome, tipo, natureza, conta_pai_id, nivel)
SELECT t.id, '1.1.03', 'Contas a Receber', 'ativo', 'devedora',
  (SELECT id FROM chart_of_accounts WHERE tenant_id = t.id AND codigo = '1.1'), 'analitica'
FROM tenants t
WHERE NOT EXISTS (SELECT 1 FROM chart_of_accounts c WHERE c.tenant_id = t.id AND c.codigo = '1.1.03');
INSERT INTO chart_of_accounts (tenant_id, codigo, nome, tipo, natureza, conta_pai_id, nivel)
SELECT t.id, '2', 'PASSIVO', 'passivo', 'credora', NULL, 'sintetica' FROM tenants t
WHERE NOT EXISTS (SELECT 1 FROM chart_of_accounts c WHERE c.tenant_id = t.id AND c.codigo = '2');
INSERT INTO chart_of_accounts (tenant_id, codigo, nome, tipo, natureza, conta_pai_id, nivel)
SELECT t.id, '2.1', 'Passivo Circulante', 'passivo', 'credora',
  (SELECT id FROM chart_of_accounts WHERE tenant_id = t.id AND codigo = '2'), 'sintetica'
FROM tenants t
WHERE NOT EXISTS (SELECT 1 FROM chart_of_accounts c WHERE c.tenant_id = t.id AND c.codigo = '2.1');
INSERT INTO chart_of_accounts (tenant_id, codigo, nome, tipo, natureza, conta_pai_id, nivel)
SELECT t.id, '2.1.01', 'Fornecedores', 'passivo', 'credora',
  (SELECT id FROM chart_of_accounts WHERE tenant_id = t.id AND codigo = '2.1'), 'analitica'
FROM tenants t
WHERE NOT EXISTS (SELECT 1 FROM chart_of_accounts c WHERE c.tenant_id = t.id AND c.codigo = '2.1.01');
INSERT INTO chart_of_accounts (tenant_id, codigo, nome, tipo, natureza, conta_pai_id, nivel)
SELECT t.id, '3', 'RECEITAS', 'receita', 'credora', NULL, 'sintetica' FROM tenants t
WHERE NOT EXISTS (SELECT 1 FROM chart_of_accounts c WHERE c.tenant_id = t.id AND c.codigo = '3');
INSERT INTO chart_of_accounts (tenant_id, codigo, nome, tipo, natureza, conta_pai_id, nivel)
SELECT t.id, '3.1.01', 'Receita de Vendas', 'receita', 'credora',
  (SELECT id FROM chart_of_accounts WHERE tenant_id = t.id AND codigo = '3'), 'analitica'
FROM tenants t
WHERE NOT EXISTS (SELECT 1 FROM chart_of_accounts c WHERE c.tenant_id = t.id AND c.codigo = '3.1.01');
INSERT INTO chart_of_accounts (tenant_id, codigo, nome, tipo, natureza, conta_pai_id, nivel)
SELECT t.id, '4', 'DESPESAS', 'despesa', 'devedora', NULL, 'sintetica' FROM tenants t
WHERE NOT EXISTS (SELECT 1 FROM chart_of_accounts c WHERE c.tenant_id = t.id AND c.codigo = '4');
INSERT INTO chart_of_accounts (tenant_id, codigo, nome, tipo, natureza, conta_pai_id, nivel)
SELECT t.id, '4.1.01', 'Despesas Administrativas', 'despesa', 'devedora',
  (SELECT id FROM chart_of_accounts WHERE tenant_id = t.id AND codigo = '4'), 'analitica'
FROM tenants t
WHERE NOT EXISTS (SELECT 1 FROM chart_of_accounts c WHERE c.tenant_id = t.id AND c.codigo = '4.1.01');

-- -------------------------------------------------------------------------------------
-- 27. create_contratos.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS contracts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  tipo ENUM('fornecedor', 'cliente') NOT NULL,
  nome_contraparte VARCHAR(255) NOT NULL,
  documento VARCHAR(20) NULL,
  descricao VARCHAR(255) NOT NULL,
  categoria VARCHAR(50) NOT NULL DEFAULT 'outros',
  cost_center_id INT NOT NULL,
  valor DECIMAL(12,2) NOT NULL,
  tipo_recorrencia ENUM('unico', 'mensal', 'trimestral', 'semestral', 'anual') NOT NULL DEFAULT 'mensal',
  dia_vencimento TINYINT NOT NULL DEFAULT 10,
  data_inicio DATE NOT NULL,
  data_fim DATE NULL,
  renovacao_automatica TINYINT(1) NOT NULL DEFAULT 1,
  alerta_dias_antes INT NOT NULL DEFAULT 30,
  status ENUM('ativo', 'suspenso', 'encerrado') NOT NULL DEFAULT 'ativo',
  observacoes TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_contracts_cost_center FOREIGN KEY (cost_center_id) REFERENCES cost_centers(id)
);
CREATE INDEX idx_contracts_tenant ON contracts(tenant_id);
CREATE INDEX idx_contracts_status ON contracts(tenant_id, status);

-- -------------------------------------------------------------------------------------
-- 28. create_crm.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS crm_deals (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  customer_id INT NOT NULL,
  titulo VARCHAR(255) NOT NULL,
  valor DECIMAL(10,2),
  estagio ENUM('prospeccao','qualificacao','proposta','negociacao','ganho','perdido') NOT NULL DEFAULT 'prospeccao',
  responsavel_id INT NULL,
  motivo_perda VARCHAR(255) NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  closed_at DATETIME NULL,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
  INDEX idx_tenant (tenant_id),
  INDEX idx_estagio (estagio)
);
CREATE TABLE IF NOT EXISTS crm_interactions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  customer_id INT NOT NULL,
  deal_id INT NULL,
  tipo ENUM('ligacao','reuniao','email','nota','whatsapp') NOT NULL,
  descricao TEXT NOT NULL,
  user_id INT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
  FOREIGN KEY (deal_id) REFERENCES crm_deals(id) ON DELETE SET NULL,
  INDEX idx_customer (customer_id)
);
CREATE TABLE IF NOT EXISTS crm_tasks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  customer_id INT NULL,
  deal_id INT NULL,
  titulo VARCHAR(255) NOT NULL,
  prazo DATETIME NULL,
  concluida BOOLEAN NOT NULL DEFAULT FALSE,
  responsavel_id INT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
  FOREIGN KEY (deal_id) REFERENCES crm_deals(id) ON DELETE CASCADE,
  INDEX idx_tenant (tenant_id)
);

-- -------------------------------------------------------------------------------------
-- 29. create_documentos.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS financial_documents (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  nome_original VARCHAR(255) NOT NULL,
  nome_arquivo VARCHAR(255) NOT NULL COMMENT 'nome salvo em disco, unico',
  tipo_documento ENUM('nfe','nfce','nfse','cte','mdfe','contrato','boleto','recibo','comprovante','outro') NOT NULL DEFAULT 'outro',
  mimetype VARCHAR(100),
  tamanho_bytes INT,
  entidade_tipo ENUM('lancamento_financeiro','lancamento_contabil','obrigacao','fornecedor','nenhuma') DEFAULT 'nenhuma',
  entidade_id INT NULL,
  descricao VARCHAR(255),
  uploaded_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE SET NULL
);

-- -------------------------------------------------------------------------------------
-- 30. create_estoque_movimentacoes.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS stock_movements (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  product_id INT NOT NULL,
  tipo ENUM('entrada','saida','ajuste') NOT NULL,
  quantidade INT NOT NULL,
  estoque_anterior INT NOT NULL,
  estoque_novo INT NOT NULL,
  motivo VARCHAR(255),
  user_id INT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  INDEX idx_product (product_id)
);

-- -------------------------------------------------------------------------------------
-- 31. create_event_types.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS event_types (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(100) NOT NULL UNIQUE,
  label VARCHAR(255) NOT NULL,
  category VARCHAR(50) NOT NULL DEFAULT 'geral',
  description TEXT,
  module VARCHAR(50) NOT NULL DEFAULT 'core',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_category (category),
  INDEX idx_module (module)
);
INSERT IGNORE INTO event_types (code, label, category, description, module) VALUES
  ('ORDER_CREATED', 'Pedido criado', 'vendas', 'Disparado quando um novo pedido é registrado no sistema', 'ecommerce'),
  ('ORDER_PAID',    'Pedido pago',   'vendas', 'Disparado quando um pedido é marcado como pago', 'ecommerce'),
  ('STOCK_LOW',     'Estoque baixo', 'estoque', 'Disparado quando o estoque de um produto atinge o nível mínimo (≤10)', 'ecommerce');

-- -------------------------------------------------------------------------------------
-- 32. create_execution_pause.sql
-- -------------------------------------------------------------------------------------
ALTER TABLE automation_executions
  MODIFY status ENUM('queued','running','waiting','success','failed','cancelled') DEFAULT 'queued';
CREATE TABLE IF NOT EXISTS automation_execution_state (
  execution_id INT NOT NULL PRIMARY KEY,
  node_id VARCHAR(64) NOT NULL,
  wait_reason ENUM('delay','approval') NOT NULL,
  resume_at DATETIME NULL,
  branch VARCHAR(50) NULL,
  context_snapshot JSON NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (execution_id) REFERENCES automation_executions(id) ON DELETE CASCADE,
  INDEX idx_resume (resume_at)
);

-- -------------------------------------------------------------------------------------
-- 33. create_financeiro.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS financial_entries (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  tipo ENUM('receita','despesa') NOT NULL,
  categoria VARCHAR(50) NOT NULL DEFAULT 'outros',
  descricao VARCHAR(255) NOT NULL,
  valor DECIMAL(10,2) NOT NULL,
  data_vencimento DATE NOT NULL,
  data_pagamento DATE NULL,
  status ENUM('pendente','pago','atrasado') NOT NULL DEFAULT 'pendente',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);

-- -------------------------------------------------------------------------------------
-- 34. create_fiscal_cadastro.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS company_fiscal_data (
  tenant_id INT PRIMARY KEY,
  cnpj VARCHAR(18),
  razao_social VARCHAR(200),
  nome_fantasia VARCHAR(200),
  inscricao_estadual VARCHAR(30),
  inscricao_municipal VARCHAR(30),
  regime_tributario ENUM('simples_nacional','lucro_presumido','lucro_real','mei','isento') DEFAULT 'simples_nacional',
  natureza_juridica VARCHAR(100),
  cnaes VARCHAR(255),
  cep VARCHAR(10),
  endereco VARCHAR(200),
  numero VARCHAR(20),
  complemento VARCHAR(100),
  bairro VARCHAR(100),
  cidade VARCHAR(100),
  estado VARCHAR(2),
  pais VARCHAR(50) DEFAULT 'Brasil',
  contador_nome VARCHAR(150),
  contador_email VARCHAR(150),
  contador_telefone VARCHAR(20),
  contador_crc VARCHAR(30),
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);

-- -------------------------------------------------------------------------------------
-- 35. create_fiscal_calculos.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS fiscal_calculos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  competencia VARCHAR(7) NOT NULL,
  regime_tributario VARCHAR(30) NOT NULL,
  receita_bruta DECIMAL(14,2) NOT NULL DEFAULT 0,
  lucro_contabil DECIMAL(14,2) DEFAULT NULL,
  base_calculo DECIMAL(14,2) NOT NULL DEFAULT 0,
  detalhes JSON NOT NULL,
  total_impostos DECIMAL(14,2) NOT NULL DEFAULT 0,
  financial_entry_id INT DEFAULT NULL,
  status ENUM('calculado','guia_gerada') NOT NULL DEFAULT 'calculado',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_tenant_competencia (tenant_id, competencia),
  FOREIGN KEY (financial_entry_id) REFERENCES financial_entries(id) ON DELETE SET NULL
);

-- -------------------------------------------------------------------------------------
-- 36. create_fiscal_documents.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE fiscal_documents (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  tipo ENUM('nfe','nfce','nfse') NOT NULL,
  status ENUM('rascunho','aguardando_certificado','emitida','cancelada','erro') NOT NULL DEFAULT 'rascunho',
  customer_id INT NULL,
  municipio_codigo_ibge VARCHAR(10) NULL,
  numero INT NULL,
  serie INT NULL DEFAULT 1,
  natureza_operacao VARCHAR(255) NOT NULL DEFAULT 'Venda de mercadoria',
  itens JSON NOT NULL,
  valor_total DECIMAL(10,2) NOT NULL,
  chave_acesso VARCHAR(44) NULL,
  xml_rascunho TEXT NULL,
  motivo_cancelamento VARCHAR(255) NULL,
  observacoes TEXT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL
);

-- -------------------------------------------------------------------------------------
-- 37. create_google_integration.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS google_integrations (
  tenant_id INT PRIMARY KEY,
  access_token TEXT,
  refresh_token TEXT,
  expires_at DATETIME,
  connected_at DATETIME,
  ativo BOOLEAN DEFAULT TRUE,

  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);

-- -------------------------------------------------------------------------------------
-- 38. create_integrations_catalog.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS integrations_catalog (
  id VARCHAR(50) PRIMARY KEY,
  label VARCHAR(100) NOT NULL,
  categoria VARCHAR(50) NOT NULL,
  icon VARCHAR(10),
  descricao VARCHAR(255),
  campos_credencial JSON,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
INSERT IGNORE INTO integrations_catalog (id, label, categoria, icon, descricao, campos_credencial) VALUES
  ('nuvemshop', 'Nuvemshop', 'canais_venda', '🛍️', 'Loja virtual', JSON_ARRAY('access_token', 'store_id')),
  ('shopify', 'Shopify', 'canais_venda', '🛒', 'Loja virtual', JSON_ARRAY('api_key', 'api_secret', 'shop_url')),
  ('woocommerce', 'WooCommerce', 'canais_venda', '🧩', 'Loja virtual (WordPress)', JSON_ARRAY('consumer_key', 'consumer_secret', 'site_url')),
  ('mercadolivre', 'Mercado Livre', 'canais_venda', '🟡', 'Marketplace', JSON_ARRAY('client_id', 'client_secret')),
  ('shopee', 'Shopee', 'canais_venda', '🟠', 'Marketplace', JSON_ARRAY('partner_id', 'partner_key')),
  ('amazon', 'Amazon', 'canais_venda', '📦', 'Marketplace', JSON_ARRAY('seller_id', 'auth_token')),
  ('melhorenvio', 'Melhor Envio', 'logistica', '🚚', 'Cotação e etiquetas de frete', JSON_ARRAY('access_token')),
  ('frenet', 'Frenet', 'logistica', '📮', 'Cotação de frete', JSON_ARRAY('token')),
  ('correios', 'Correios', 'logistica', '📬', 'Rastreio e frete', JSON_ARRAY('usuario', 'senha')),
  ('nfe', 'Emissão de NF-e', 'fiscal', '🧾', 'Nota fiscal eletrônica', JSON_ARRAY('certificado_a1', 'senha_certificado')),
  ('bling', 'Bling', 'fiscal', '🔵', 'ERP e emissão de NF-e', JSON_ARRAY('client_id', 'client_secret')),
  ('mercadopago', 'Mercado Pago', 'pagamentos', '💳', 'Gateway de pagamento', JSON_ARRAY('access_token', 'public_key')),
  ('pagseguro', 'PagSeguro', 'pagamentos', '💰', 'Gateway de pagamento', JSON_ARRAY('token', 'email')),
  ('asaas', 'Asaas', 'pagamentos', '🏦', 'Gateway de pagamento', JSON_ARRAY('api_key'));
CREATE TABLE IF NOT EXISTS tenant_integrations (
  tenant_id INT NOT NULL,
  integration_id VARCHAR(50) NOT NULL,
  status ENUM('connected','disconnected') NOT NULL DEFAULT 'disconnected',
  credenciais JSON,
  connected_at DATETIME NULL,
  PRIMARY KEY (tenant_id, integration_id),
  FOREIGN KEY (integration_id) REFERENCES integrations_catalog(id)
);

-- -------------------------------------------------------------------------------------
-- 39. create_logistics_base.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE logistics_warehouses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  nome VARCHAR(255) NOT NULL,
  endereco VARCHAR(255) NULL,
  cidade VARCHAR(100) NULL,
  estado VARCHAR(2) NULL,
  cep VARCHAR(10) NULL,
  capacidade INT NULL,
  responsavel VARCHAR(255) NULL,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);
CREATE TABLE logistics_carriers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  nome VARCHAR(255) NOT NULL,
  cnpj VARCHAR(20) NULL,
  contato VARCHAR(255) NULL,
  modalidades VARCHAR(255) NULL,
  prazo_medio_dias DECIMAL(5,1) NULL,
  custo_medio DECIMAL(10,2) NULL,
  score DECIMAL(5,1) NULL,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);
CREATE TABLE logistics_shipments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  order_id INT NOT NULL,
  warehouse_id INT NULL,
  carrier_id INT NULL,
  status ENUM(
    'aguardando_separacao','em_separacao','conferencia','em_embalagem','pronto_expedicao',
    'despachado','em_transito','saiu_entrega','entregue',
    'cancelado','devolvido','extraviado','endereco_invalido','aguardando_informacao',
    'tentativa_entrega','entrega_recusada','problema_transporte'
  ) NOT NULL DEFAULT 'aguardando_separacao',
  prioridade ENUM('baixa','normal','alta') NOT NULL DEFAULT 'normal',
  tracking_code VARCHAR(100) NULL,
  peso_kg DECIMAL(8,3) NULL,
  volumes INT NULL DEFAULT 1,
  frete_valor DECIMAL(10,2) NULL,
  data_prevista DATE NULL,
  data_despacho DATETIME NULL,
  data_entrega DATETIME NULL,
  observacoes TEXT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (warehouse_id) REFERENCES logistics_warehouses(id) ON DELETE SET NULL,
  FOREIGN KEY (carrier_id) REFERENCES logistics_carriers(id) ON DELETE SET NULL
);
CREATE TABLE logistics_tracking_events (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  shipment_id INT NOT NULL,
  evento VARCHAR(100) NOT NULL,
  descricao VARCHAR(255) NULL,
  localizacao VARCHAR(255) NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (shipment_id) REFERENCES logistics_shipments(id) ON DELETE CASCADE
);

-- -------------------------------------------------------------------------------------
-- 40. create_logistics_returns.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE logistics_returns (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  shipment_id INT NOT NULL,
  motivo ENUM('defeito','arrependimento','produto_incorreto','avaria','problema_transporte','descricao_incorreta','outros') NOT NULL,
  descricao TEXT NULL,
  status ENUM('solicitada','em_analise','aprovada','rejeitada','etiqueta_gerada','em_transporte','recebida','conferida','concluida') NOT NULL DEFAULT 'solicitada',
  destino_produto ENUM('estoque','descarte','assistencia','nao_definido') NOT NULL DEFAULT 'nao_definido',
  reembolso_valor DECIMAL(10,2) NULL,
  reembolso_status ENUM('nao_aplicavel','pendente','processado') NOT NULL DEFAULT 'nao_aplicavel',
  custo_logistica_reversa DECIMAL(10,2) NULL,
  responsavel_id INT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (shipment_id) REFERENCES logistics_shipments(id) ON DELETE CASCADE,
  FOREIGN KEY (responsavel_id) REFERENCES users(id) ON DELETE SET NULL
);

-- -------------------------------------------------------------------------------------
-- 41. create_logistics_transfers.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE logistics_transfers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  product_id INT NOT NULL,
  warehouse_origem_id INT NOT NULL,
  warehouse_destino_id INT NOT NULL,
  quantidade INT NOT NULL,
  status ENUM('pendente','em_transito','concluida','cancelada') NOT NULL DEFAULT 'pendente',
  responsavel_id INT NULL,
  data_prevista DATE NULL,
  data_conclusao DATETIME NULL,
  observacoes VARCHAR(255) NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (warehouse_origem_id) REFERENCES logistics_warehouses(id) ON DELETE CASCADE,
  FOREIGN KEY (warehouse_destino_id) REFERENCES logistics_warehouses(id) ON DELETE CASCADE,
  FOREIGN KEY (responsavel_id) REFERENCES users(id) ON DELETE SET NULL
);
CREATE TABLE logistics_stock_by_warehouse (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  product_id INT NOT NULL,
  warehouse_id INT NOT NULL,
  quantidade INT NOT NULL DEFAULT 0,
  UNIQUE KEY uniq_produto_deposito (product_id, warehouse_id),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (warehouse_id) REFERENCES logistics_warehouses(id) ON DELETE CASCADE
);

-- -------------------------------------------------------------------------------------
-- 42. create_marketing_ab_tests.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS marketing_ab_tests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  nome VARCHAR(255) NOT NULL,
  segment_id INT NULL,
  status ENUM('rascunho','rodando','finalizado') NOT NULL DEFAULT 'rascunho',
  vencedor_variant_id INT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  finished_at DATETIME NULL,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (segment_id) REFERENCES marketing_segments(id) ON DELETE SET NULL
);
CREATE TABLE IF NOT EXISTS marketing_ab_variants (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ab_test_id INT NOT NULL,
  nome VARCHAR(100) NOT NULL,
  automation_id INT NOT NULL,
  peso INT NOT NULL DEFAULT 50,
  FOREIGN KEY (ab_test_id) REFERENCES marketing_ab_tests(id) ON DELETE CASCADE,
  FOREIGN KEY (automation_id) REFERENCES automations(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS marketing_ab_assignments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ab_test_id INT NOT NULL,
  variant_id INT NOT NULL,
  lead_id INT NOT NULL,
  execution_id INT NULL,
  assigned_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (ab_test_id) REFERENCES marketing_ab_tests(id) ON DELETE CASCADE,
  FOREIGN KEY (variant_id) REFERENCES marketing_ab_variants(id) ON DELETE CASCADE,
  UNIQUE KEY uq_test_lead (ab_test_id, lead_id)
);

-- -------------------------------------------------------------------------------------
-- 43. create_marketing_attribution.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS marketing_conversions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  campaign_id INT NOT NULL,
  lead_id INT NULL,
  customer_id INT NOT NULL,
  order_id INT NOT NULL,
  valor DECIMAL(10,2) NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (campaign_id) REFERENCES marketing_campaigns(id) ON DELETE CASCADE,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  UNIQUE KEY uq_campaign_order (campaign_id, order_id),
  INDEX idx_tenant (tenant_id),
  INDEX idx_campaign (campaign_id)
);
INSERT IGNORE INTO event_types (code, label, category, description, module) VALUES
  ('campaign_conversion', 'Conversao de campanha', 'marketing', 'Disparado quando um pedido e atribuido a uma campanha de marketing', 'marketing');

-- -------------------------------------------------------------------------------------
-- 44. create_marketing_forms.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS marketing_forms (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  nome VARCHAR(255) NOT NULL,
  token VARCHAR(64) NOT NULL UNIQUE,
  campos JSON NOT NULL,
  origem_padrao VARCHAR(100),
  canal_padrao VARCHAR(100),
  campaign_id INT NULL,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (campaign_id) REFERENCES marketing_campaigns(id) ON DELETE SET NULL,
  INDEX idx_token (token)
);
CREATE TABLE IF NOT EXISTS marketing_form_submissions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  form_id INT NOT NULL,
  tenant_id INT NOT NULL,
  lead_id INT NULL,
  dados JSON NOT NULL,
  ip_origem VARCHAR(45),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (form_id) REFERENCES marketing_forms(id) ON DELETE CASCADE,
  INDEX idx_form (form_id)
);

-- -------------------------------------------------------------------------------------
-- 45. create_marketing_fundacao.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS marketing_leads (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  nome VARCHAR(255) NOT NULL,
  email VARCHAR(255),
  telefone VARCHAR(50),
  empresa VARCHAR(255),
  origem VARCHAR(100),
  canal VARCHAR(100),
  status ENUM('novo','contactado','engajado','qualificado','oportunidade','cliente','perdido','inativo') NOT NULL DEFAULT 'novo',
  score INT NOT NULL DEFAULT 0,
  temperatura ENUM('frio','morno','quente') NOT NULL DEFAULT 'morno',
  customer_id INT NULL,
  responsavel_id INT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  INDEX idx_tenant (tenant_id),
  INDEX idx_status (status)
);
CREATE TABLE IF NOT EXISTS marketing_segments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  nome VARCHAR(255) NOT NULL,
  descricao TEXT,
  tipo ENUM('estatico','dinamico') NOT NULL DEFAULT 'estatico',
  criterios JSON NULL,
  created_by INT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  INDEX idx_tenant (tenant_id)
);
CREATE TABLE IF NOT EXISTS marketing_segment_members (
  id INT AUTO_INCREMENT PRIMARY KEY,
  segment_id INT NOT NULL,
  lead_id INT NULL,
  customer_id INT NULL,
  added_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (segment_id) REFERENCES marketing_segments(id) ON DELETE CASCADE,
  INDEX idx_segment (segment_id)
);
CREATE TABLE IF NOT EXISTS marketing_campaigns (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  nome VARCHAR(255) NOT NULL,
  objetivo VARCHAR(255),
  tipo ENUM('email','sms','whatsapp','push','ads','social','outro') NOT NULL DEFAULT 'outro',
  segment_id INT NULL,
  automation_id INT NULL,
  status ENUM('rascunho','agendada','ativa','pausada','finalizada','cancelada') NOT NULL DEFAULT 'rascunho',
  orcamento DECIMAL(10,2) NULL,
  data_inicio DATE NULL,
  data_fim DATE NULL,
  created_by INT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (segment_id) REFERENCES marketing_segments(id) ON DELETE SET NULL,
  FOREIGN KEY (automation_id) REFERENCES automations(id) ON DELETE SET NULL,
  INDEX idx_tenant (tenant_id),
  INDEX idx_status (status)
);
INSERT IGNORE INTO event_types (code, label, category, description, module) VALUES
  ('lead_created', 'Lead criado', 'marketing', 'Disparado quando um novo lead e cadastrado no sistema', 'marketing'),
  ('lead_status_changed', 'Status do lead alterado', 'marketing', 'Disparado quando o status de um lead muda (ex: qualificado, perdido)', 'marketing'),
  ('campaign_started', 'Campanha iniciada', 'marketing', 'Disparado quando uma campanha de marketing e ativada', 'marketing');

-- -------------------------------------------------------------------------------------
-- 46. create_marketing_journeys.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS marketing_journey_enrollments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  campaign_id INT NOT NULL,
  lead_id INT NULL,
  execution_id INT NOT NULL,
  enrolled_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (campaign_id) REFERENCES marketing_campaigns(id) ON DELETE CASCADE,
  FOREIGN KEY (execution_id) REFERENCES automation_executions(id) ON DELETE CASCADE,
  INDEX idx_campaign (campaign_id)
);

-- -------------------------------------------------------------------------------------
-- 47. create_marketing_landing_pages.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS marketing_landing_pages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  nome VARCHAR(255) NOT NULL,
  slug VARCHAR(150) NOT NULL,
  blocos JSON NOT NULL,
  form_id INT NULL,
  campaign_id INT NULL,
  status ENUM('rascunho','publicada','arquivada') NOT NULL DEFAULT 'rascunho',
  total_visualizacoes INT NOT NULL DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (form_id) REFERENCES marketing_forms(id) ON DELETE SET NULL,
  FOREIGN KEY (campaign_id) REFERENCES marketing_campaigns(id) ON DELETE SET NULL,
  UNIQUE KEY uq_tenant_slug (tenant_id, slug),
  INDEX idx_status (status)
);

-- -------------------------------------------------------------------------------------
-- 48. create_marketing_scoring.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS marketing_scoring_rules (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  event_type VARCHAR(150) NOT NULL,
  pontos INT NOT NULL,
  descricao VARCHAR(255),
  ativa BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  INDEX idx_tenant_event (tenant_id, event_type)
);
CREATE TABLE IF NOT EXISTS marketing_lead_score_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  lead_id INT NOT NULL,
  tenant_id INT NOT NULL,
  rule_id INT NULL,
  pontos_aplicados INT NOT NULL,
  score_resultante INT NOT NULL,
  motivo VARCHAR(255),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (lead_id) REFERENCES marketing_leads(id) ON DELETE CASCADE,
  FOREIGN KEY (rule_id) REFERENCES marketing_scoring_rules(id) ON DELETE SET NULL,
  INDEX idx_lead (lead_id)
);
INSERT INTO marketing_scoring_rules (tenant_id, event_type, pontos, descricao) VALUES
  (1, 'lead_created', 10, 'Lead entrou no sistema'),
  (1, 'lead_qualificado', 30, 'Lead marcado como qualificado'),
  (1, 'lead_perdido', -40, 'Lead marcado como perdido'),
  (1, 'lead_inativo', -20, 'Lead marcado como inativo');

-- -------------------------------------------------------------------------------------
-- 49. create_ml_webhook_log.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE ml_webhook_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  topico VARCHAR(50) NULL,
  recurso VARCHAR(255) NULL,
  payload_bruto TEXT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- -------------------------------------------------------------------------------------
-- 50. create_modules_system.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS modules_catalog (
  id VARCHAR(50) PRIMARY KEY,
  label VARCHAR(100) NOT NULL,
  descricao VARCHAR(255),
  icon VARCHAR(10),
  rota VARCHAR(100),
  disponivel TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
INSERT IGNORE INTO modules_catalog (id, label, descricao, icon, rota, disponivel) VALUES
  ('pedidos', 'Pedidos', 'Processamento e controle de pedidos', '📦', '/orders', 1),
  ('produtos', 'Produtos & Estoque', 'Catálogo de produtos e controle de estoque', '🛒', '/products', 1),
  ('clientes', 'Clientes', 'Cadastro e relacionamento com clientes', '👥', '/customers', 1),
  ('marketing', 'Marketing', 'Campanhas, copy com IA e lead scoring', '📣', '/marketing', 1),
  ('automacoes', 'Automações', 'Motor de automação visual', '⚡', '/automacoes', 1),
  ('integracoes', 'Integrações', 'Bling, Mercado Livre e outras plataformas', '🔗', '/integracoes', 1),
  ('financeiro', 'Financeiro', 'Contas a pagar/receber e fluxo de caixa', '💰', NULL, 0),
  ('atendimento', 'Atendimento', 'Suporte e relacionamento com clientes', '🎧', NULL, 0),
  ('relatorios', 'Relatórios e BI', 'Dashboards e análises inteligentes', '📈', NULL, 0),
  ('logistica', 'Logística', 'Envios e rastreamento de entregas', '🚛', NULL, 0),
  ('fiscal', 'Fiscal e Contábil', 'Notas fiscais e obrigações fiscais', '🧾', NULL, 0),
  ('compras', 'Compras', 'Gestão de fornecedores e compras', '🛍️', NULL, 0);
CREATE TABLE IF NOT EXISTS tenant_modules (
  tenant_id INT NOT NULL,
  module_id VARCHAR(50) NOT NULL,
  status ENUM('active','inactive') NOT NULL DEFAULT 'active',
  installed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (tenant_id, module_id),
  FOREIGN KEY (module_id) REFERENCES modules_catalog(id)
);

-- -------------------------------------------------------------------------------------
-- 51. create_motor_automacao_financeira.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS financial_automation_rules (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  nome VARCHAR(150) NOT NULL,
  ativo BOOLEAN DEFAULT TRUE,
  ordem INT NOT NULL DEFAULT 0 COMMENT 'ordem de avaliação, menor = avaliado primeiro',

  condicao_tipo ENUM('receita','despesa') NULL,
  condicao_categoria VARCHAR(50) NULL,
  condicao_cost_center_id INT NULL,
  condicao_valor_operador ENUM('maior_que','menor_que','igual','entre') NULL,
  condicao_valor_min DECIMAL(12,2) NULL,
  condicao_valor_max DECIMAL(12,2) NULL,

  acao ENUM('aprovar_automatico','exigir_aprovacao','marcar_pago_automatico','rejeitar') NOT NULL,

  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (condicao_cost_center_id) REFERENCES cost_centers(id)
);
CREATE TABLE IF NOT EXISTS financial_automation_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  rule_id INT NULL,
  financial_entry_id INT NOT NULL,
  acao_executada VARCHAR(50) NOT NULL,
  detalhes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (rule_id) REFERENCES financial_automation_rules(id) ON DELETE SET NULL,
  FOREIGN KEY (financial_entry_id) REFERENCES financial_entries(id) ON DELETE CASCADE
);

-- -------------------------------------------------------------------------------------
-- 52. create_motor_financeiro.sql
-- -------------------------------------------------------------------------------------
ALTER TABLE products ADD COLUMN custo_unitario DECIMAL(10,2) NOT NULL DEFAULT 0;
CREATE TABLE IF NOT EXISTS financial_settings (
  tenant_id INT PRIMARY KEY,
  imposto_padrao_pct DECIMAL(5,2) NOT NULL DEFAULT 11.50,
  comissao_marketplace_pct DECIMAL(5,2) NOT NULL DEFAULT 15.00,
  taxa_gateway_pct DECIMAL(5,2) NOT NULL DEFAULT 3.50,
  frete_medio_pct DECIMAL(5,2) NOT NULL DEFAULT 8.00,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);
INSERT INTO financial_settings (tenant_id)
SELECT id FROM tenants t
WHERE NOT EXISTS (SELECT 1 FROM financial_settings fs WHERE fs.tenant_id = t.id);
CREATE TABLE IF NOT EXISTS order_financial_breakdown (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  order_id INT NOT NULL,
  receita_bruta DECIMAL(12,2) NOT NULL,
  custo_produtos DECIMAL(12,2) NOT NULL DEFAULT 0,
  comissao_marketplace DECIMAL(12,2) NOT NULL DEFAULT 0,
  taxa_gateway DECIMAL(12,2) NOT NULL DEFAULT 0,
  frete DECIMAL(12,2) NOT NULL DEFAULT 0,
  impostos DECIMAL(12,2) NOT NULL DEFAULT 0,
  lucro_liquido DECIMAL(12,2) NOT NULL DEFAULT 0,
  margem_percentual DECIMAL(5,2) NOT NULL DEFAULT 0,
  processado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  UNIQUE KEY uniq_order (tenant_id, order_id),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

-- -------------------------------------------------------------------------------------
-- 53. create_multiempresa.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_tenants (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  tenant_id INT NOT NULL,
  role ENUM('admin', 'user') NOT NULL DEFAULT 'user',
  is_default TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_ut_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_ut_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  UNIQUE KEY uq_user_tenant (user_id, tenant_id)
);
INSERT INTO user_tenants (user_id, tenant_id, role, is_default)
SELECT id, tenant_id, role, 1
FROM users
WHERE tenant_id IS NOT NULL
ON DUPLICATE KEY UPDATE is_default = 1;
CREATE INDEX idx_user_tenants_user ON user_tenants(user_id);

-- -------------------------------------------------------------------------------------
-- 54. create_obrigacoes_fiscais.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS fiscal_obligations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  nome VARCHAR(150) NOT NULL,
  tipo VARCHAR(50) NOT NULL DEFAULT 'outra',
  competencia VARCHAR(7) NOT NULL COMMENT 'formato AAAA-MM',
  prazo DATE NOT NULL,
  responsavel VARCHAR(150),
  status ENUM('nao_iniciado','em_preparacao','aguardando_revisao','com_erro','pronto','transmitido','recebido','rejeitado','retificado')
    NOT NULL DEFAULT 'nao_iniciado',
  protocolo VARCHAR(100),
  data_transmissao DATETIME,
  observacoes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);

-- -------------------------------------------------------------------------------------
-- 55. create_orcamento.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS budgets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  competencia VARCHAR(7) NOT NULL COMMENT 'formato AAAA-MM',
  tipo ENUM('receita','despesa') NOT NULL,
  categoria VARCHAR(50) NOT NULL,
  cost_center_id INT NOT NULL,
  valor_planejado DECIMAL(12,2) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  UNIQUE KEY uniq_orcamento (tenant_id, competencia, tipo, categoria, cost_center_id),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (cost_center_id) REFERENCES cost_centers(id)
);

-- -------------------------------------------------------------------------------------
-- 56. create_rentabilidade.sql
-- -------------------------------------------------------------------------------------
ALTER TABLE orders ADD COLUMN canal VARCHAR(50) NOT NULL DEFAULT 'loja_propria';

-- -------------------------------------------------------------------------------------
-- 57. create_sac_conhecimento.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE sac_kb_articles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  titulo VARCHAR(255) NOT NULL,
  categoria VARCHAR(50) NOT NULL DEFAULT 'outros',
  conteudo TEXT NOT NULL,
  status ENUM('rascunho','publicado') NOT NULL DEFAULT 'rascunho',
  autor_id INT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (autor_id) REFERENCES users(id) ON DELETE SET NULL
);
CREATE TABLE sac_quick_replies (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  titulo VARCHAR(150) NOT NULL,
  conteudo TEXT NOT NULL,
  categoria VARCHAR(50) NULL,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);

-- -------------------------------------------------------------------------------------
-- 58. create_sac_filas_equipes.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE sac_teams (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  nome VARCHAR(150) NOT NULL,
  descricao VARCHAR(255) NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);
CREATE TABLE sac_team_members (
  team_id INT NOT NULL,
  user_id INT NOT NULL,
  PRIMARY KEY (team_id, user_id),
  FOREIGN KEY (team_id) REFERENCES sac_teams(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE sac_queues (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  nome VARCHAR(150) NOT NULL,
  descricao VARCHAR(255) NULL,
  team_id INT NULL,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (team_id) REFERENCES sac_teams(id) ON DELETE SET NULL
);

-- -------------------------------------------------------------------------------------
-- 59. create_sac_module.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE sac_tickets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  customer_id INT NULL,
  order_id INT NULL,
  assunto VARCHAR(255) NOT NULL,
  descricao TEXT NULL,
  categoria VARCHAR(50) NOT NULL DEFAULT 'outros',
  prioridade ENUM('baixa','normal','alta','urgente') NOT NULL DEFAULT 'normal',
  status ENUM('novo','em_atendimento','aguardando_cliente','aguardando_empresa','resolvido','encerrado','reaberto') NOT NULL DEFAULT 'novo',
  canal ENUM('email','whatsapp','chat','formulario','marketplace','outros') NOT NULL DEFAULT 'chat',
  responsavel_id INT NULL,
  primeira_resposta_em DATETIME NULL,
  resolvido_em DATETIME NULL,
  encerrado_em DATETIME NULL,
  reaberto_em DATETIME NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL,
  FOREIGN KEY (responsavel_id) REFERENCES users(id) ON DELETE SET NULL
);
CREATE TABLE sac_messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ticket_id INT NOT NULL,
  remetente_id INT NULL,
  tipo ENUM('cliente','atendente','sistema') NOT NULL,
  conteudo TEXT NOT NULL,
  interna BOOLEAN NOT NULL DEFAULT FALSE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (ticket_id) REFERENCES sac_tickets(id) ON DELETE CASCADE,
  FOREIGN KEY (remetente_id) REFERENCES users(id) ON DELETE SET NULL
);
CREATE TABLE sac_ticket_historico (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ticket_id INT NOT NULL,
  usuario_id INT NULL,
  evento VARCHAR(100) NOT NULL,
  valor_anterior VARCHAR(100) NULL,
  valor_novo VARCHAR(100) NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (ticket_id) REFERENCES sac_tickets(id) ON DELETE CASCADE
);

-- -------------------------------------------------------------------------------------
-- 60. create_sac_qualidade.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE sac_ratings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ticket_id INT NOT NULL UNIQUE,
  tenant_id INT NOT NULL,
  nota TINYINT NOT NULL,
  comentario VARCHAR(500) NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (ticket_id) REFERENCES sac_tickets(id) ON DELETE CASCADE,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  CHECK (nota BETWEEN 1 AND 5)
);

-- -------------------------------------------------------------------------------------
-- 61. create_sac_sla.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE sac_sla_rules (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  prioridade ENUM('baixa','normal','alta','urgente') NOT NULL,
  primeira_resposta_minutos INT NOT NULL,
  resolucao_minutos INT NOT NULL,
  UNIQUE KEY uk_tenant_prioridade (tenant_id, prioridade),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);
INSERT INTO sac_sla_rules (tenant_id, prioridade, primeira_resposta_minutos, resolucao_minutos)
SELECT id, 'urgente', 15, 240 FROM tenants
UNION ALL SELECT id, 'alta', 60, 480 FROM tenants
UNION ALL SELECT id, 'normal', 240, 1440 FROM tenants
UNION ALL SELECT id, 'baixa', 480, 4320 FROM tenants;

-- -------------------------------------------------------------------------------------
-- 62. create_sales_channels.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS sales_channels (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  tipo ENUM('loja_fisica','site','marketplace','rede_social','outro') NOT NULL,
  nome VARCHAR(100) NOT NULL,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  taxa_media_percentual DECIMAL(5,2) NULL,
  prazo_medio_dias INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_sales_channels_tenant (tenant_id)
);
CREATE TABLE IF NOT EXISTS stores (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  sales_channel_id INT NULL,
  nome VARCHAR(150) NOT NULL,
  endereco VARCHAR(255) NULL,
  cidade VARCHAR(100) NULL,
  estado CHAR(2) NULL,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (sales_channel_id) REFERENCES sales_channels(id) ON DELETE SET NULL,
  INDEX idx_stores_tenant (tenant_id)
);
ALTER TABLE orders ADD COLUMN sales_channel_id INT NULL AFTER canal;
ALTER TABLE orders ADD COLUMN store_id INT NULL AFTER sales_channel_id;
ALTER TABLE orders ADD COLUMN vendedor_id INT NULL AFTER store_id;
ALTER TABLE orders ADD FOREIGN KEY (sales_channel_id) REFERENCES sales_channels(id) ON DELETE SET NULL;
ALTER TABLE orders ADD FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE SET NULL;
ALTER TABLE orders ADD FOREIGN KEY (vendedor_id) REFERENCES users(id) ON DELETE SET NULL;
INSERT INTO sales_channels (tenant_id, tipo, nome, ativo)
SELECT id, 'site', 'Loja Própria', TRUE FROM tenants;
UPDATE orders o
JOIN sales_channels sc ON sc.tenant_id = o.tenant_id AND sc.nome = 'Loja Própria'
SET o.sales_channel_id = sc.id
WHERE o.sales_channel_id IS NULL;

-- -------------------------------------------------------------------------------------
-- 63. create_scenarios.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS scenarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  nome VARCHAR(150) NOT NULL,
  tipo ENUM('variacao_percentual', 'contratar_demitir', 'novo_contrato', 'livre') NOT NULL,
  parametros JSON NOT NULL,
  meses_projecao INT NOT NULL DEFAULT 6,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_scenarios_tenant ON scenarios(tenant_id);

-- -------------------------------------------------------------------------------------
-- 64. evolucao_contas_pagar_receber.sql
-- -------------------------------------------------------------------------------------
ALTER TABLE financial_entries
  ADD COLUMN entidade_nome VARCHAR(150) NULL COMMENT 'nome do fornecedor (despesa) ou cliente (receita)' AFTER descricao,
  ADD COLUMN entidade_documento VARCHAR(30) NULL COMMENT 'CPF/CNPJ do fornecedor/cliente' AFTER entidade_nome,
  ADD COLUMN parcela_atual INT NULL DEFAULT 1 AFTER data_vencimento,
  ADD COLUMN total_parcelas INT NULL DEFAULT 1 AFTER parcela_atual,
  ADD COLUMN grupo_parcelamento VARCHAR(36) NULL COMMENT 'UUID que agrupa parcelas da mesma compra/venda' AFTER total_parcelas,
  ADD COLUMN forma_pagamento VARCHAR(30) NULL AFTER grupo_parcelamento,
  ADD COLUMN aprovacao_status ENUM('nao_requer','pendente','aprovado','rejeitado') NOT NULL DEFAULT 'nao_requer' AFTER status,
  ADD COLUMN aprovado_por INT NULL AFTER aprovacao_status,
  ADD COLUMN aprovado_em DATETIME NULL AFTER aprovado_por,
  ADD CONSTRAINT fk_financial_entries_aprovado_por FOREIGN KEY (aprovado_por) REFERENCES users(id) ON DELETE SET NULL;
CREATE INDEX idx_financial_entries_grupo ON financial_entries(grupo_parcelamento);

-- -------------------------------------------------------------------------------------
-- 65. fix_modulos_logistica_relatorios_financeiro.sql
-- -------------------------------------------------------------------------------------
UPDATE modules_catalog SET disponivel = 1 WHERE id = 'financeiro';
UPDATE modules_catalog SET rota = '/logistica',  disponivel = 1 WHERE id = 'logistica';
UPDATE modules_catalog SET rota = '/relatorios', disponivel = 1 WHERE id = 'relatorios';
INSERT IGNORE INTO tenant_modules (tenant_id, module_id, status)
SELECT t.id, m.id, 'active'
FROM tenants t
JOIN modules_catalog m ON m.id IN ('logistica', 'relatorios')
WHERE t.ativo = 1;

-- -------------------------------------------------------------------------------------
-- 66. fix_user_tenants_empresa_padrao.sql
-- -------------------------------------------------------------------------------------
INSERT INTO user_tenants (user_id, tenant_id, role, is_default)
SELECT u.id, u.tenant_id, u.role, 1
FROM users u
WHERE u.tenant_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM user_tenants ut
    WHERE ut.user_id = u.id AND ut.tenant_id = u.tenant_id
  );
UPDATE user_tenants ut
JOIN users u ON u.id = ut.user_id AND u.tenant_id = ut.tenant_id
SET ut.role = u.role;

-- -------------------------------------------------------------------------------------
-- 67. merge_ecommerce_module.sql
-- -------------------------------------------------------------------------------------
INSERT INTO tenant_modules (tenant_id, module_id, status)
SELECT DISTINCT tenant_id, 'ecommerce', 'active'
FROM tenant_modules
WHERE module_id IN ('produtos', 'pedidos', 'clientes') AND status = 'active'
ON DUPLICATE KEY UPDATE status = 'active';
DELETE FROM modules_catalog WHERE id IN ('produtos', 'pedidos', 'clientes');

-- -------------------------------------------------------------------------------------
-- 68. remove_atendimento_modulo_catalogo.sql
-- -------------------------------------------------------------------------------------
DELETE FROM tenant_modules WHERE module_id = 'atendimento';
DELETE FROM modules_catalog WHERE id = 'atendimento';

-- -------------------------------------------------------------------------------------
-- 69. remove_compras_modulo_catalogo.sql
-- -------------------------------------------------------------------------------------
DELETE FROM modules_catalog WHERE id = 'compras';

-- -------------------------------------------------------------------------------------
-- 70. remove_fiscal_modulo_catalogo.sql
-- -------------------------------------------------------------------------------------
DELETE FROM modules_catalog WHERE id = 'fiscal';

-- -------------------------------------------------------------------------------------
-- 71. add_certificado_digital.sql
-- -------------------------------------------------------------------------------------
ALTER TABLE company_fiscal_data ADD COLUMN certificado_arquivo LONGBLOB NULL;
ALTER TABLE company_fiscal_data ADD COLUMN certificado_senha_criptografada VARBINARY(512) NULL;
ALTER TABLE company_fiscal_data ADD COLUMN certificado_validade DATE NULL;
ALTER TABLE company_fiscal_data ADD COLUMN certificado_status ENUM('nao_configurado','ativo','vencido','invalido') NOT NULL DEFAULT 'nao_configurado';
ALTER TABLE company_fiscal_data ADD COLUMN certificado_nome_arquivo VARCHAR(255) NULL;

-- -------------------------------------------------------------------------------------
-- 72. add_crm_module.sql
-- -------------------------------------------------------------------------------------
INSERT IGNORE INTO modules_catalog (id, label, descricao, icon, rota, disponivel)
VALUES ('crm', 'CRM', 'Pipeline de vendas, oportunidades e relacionamento com clientes', '💼', '/crm/pipeline', 1);
INSERT IGNORE INTO tenant_modules (tenant_id, module_id, status)
VALUES (1, 'crm', 'active');

-- -------------------------------------------------------------------------------------
-- 73. add_crm_task_notified.sql
-- -------------------------------------------------------------------------------------
ALTER TABLE crm_tasks
  ADD COLUMN overdue_notified_at DATETIME NULL AFTER prazo;
INSERT IGNORE INTO event_types (code, label, category, description, module) VALUES
  ('crm_task_overdue', 'Tarefa de CRM vencida', 'crm', 'Disparado uma unica vez quando uma tarefa do CRM passa do prazo sem ser concluida', 'crm');

-- -------------------------------------------------------------------------------------
-- 74. add_financial_events.sql
-- -------------------------------------------------------------------------------------
ALTER TABLE financial_entries
  ADD COLUMN overdue_notified_at DATETIME NULL AFTER data_vencimento;
INSERT IGNORE INTO event_types (code, label, category, description, module) VALUES
  ('financial.account_receivable.overdue', 'Conta a receber vencida', 'financeiro', 'Disparado uma unica vez quando uma conta a receber ultrapassa a data de vencimento sem ter sido paga', 'financeiro');

-- -------------------------------------------------------------------------------------
-- 75. add_integracao_ativa_flag.sql
-- -------------------------------------------------------------------------------------
ALTER TABLE integrations_catalog ADD COLUMN sincronizacao_real BOOLEAN NOT NULL DEFAULT FALSE;
UPDATE integrations_catalog SET sincronizacao_real = TRUE WHERE id = 'mercadolivre';

-- -------------------------------------------------------------------------------------
-- 76. add_logistics_events.sql
-- -------------------------------------------------------------------------------------
INSERT INTO event_types (code, label, category, description, module) VALUES
  ('ORDER_PICKING_STARTED', 'Separacao iniciada', 'logistica', 'Disparado quando a separacao de um envio comeca', 'logistica'),
  ('ORDER_PACKED', 'Pedido embalado', 'logistica', 'Disparado quando a embalagem de um envio e registrada', 'logistica'),
  ('ORDER_SHIPPED', 'Pedido expedido', 'logistica', 'Disparado quando um envio e despachado', 'logistica'),
  ('ORDER_DELIVERED', 'Pedido entregue', 'logistica', 'Disparado quando um envio e marcado como entregue', 'logistica'),
  ('TRACKING_UPDATED', 'Rastreamento atualizado', 'logistica', 'Disparado quando um codigo de rastreio e registrado', 'logistica'),
  ('RETURN_CREATED', 'Devolucao criada', 'logistica', 'Disparado quando uma solicitacao de devolucao e criada', 'logistica'),
  ('RETURN_RECEIVED', 'Devolucao recebida', 'logistica', 'Disparado quando um produto devolvido e recebido de volta', 'logistica');

-- -------------------------------------------------------------------------------------
-- 77. add_logistics_operation.sql
-- -------------------------------------------------------------------------------------
ALTER TABLE logistics_shipments
  ADD COLUMN separacao_operador_id INT NULL AFTER prioridade,
  ADD COLUMN separacao_inicio DATETIME NULL AFTER separacao_operador_id,
  ADD COLUMN separacao_fim DATETIME NULL AFTER separacao_inicio,
  ADD COLUMN embalagem_operador_id INT NULL AFTER separacao_fim,
  ADD COLUMN embalagem_dimensoes VARCHAR(50) NULL AFTER embalagem_operador_id,
  ADD COLUMN embalagem_custo DECIMAL(10,2) NULL AFTER embalagem_dimensoes,
  ADD FOREIGN KEY (separacao_operador_id) REFERENCES users(id) ON DELETE SET NULL,
  ADD FOREIGN KEY (embalagem_operador_id) REFERENCES users(id) ON DELETE SET NULL;

-- -------------------------------------------------------------------------------------
-- 78. add_modulo_conexoes.sql
-- -------------------------------------------------------------------------------------
INSERT IGNORE INTO modules_catalog (id, label, descricao, icon, rota, disponivel)
VALUES ('conexoes', 'Conexões', 'Leitor de código de barras e QR code, impressoras e leitura de nota fiscal por foto', '🔌', '/conexoes/leitor', 1);

-- -------------------------------------------------------------------------------------
-- 79. add_onboarding_ia.sql
-- -------------------------------------------------------------------------------------
ALTER TABLE company_onboarding ADD COLUMN descricao_empresa LONGTEXT NULL;
ALTER TABLE company_onboarding ADD COLUMN documento_nome VARCHAR(255) NULL;
ALTER TABLE company_onboarding ADD COLUMN documento_pdf MEDIUMBLOB NULL;
ALTER TABLE company_onboarding ADD COLUMN plano_ia JSON NULL;
ALTER TABLE company_onboarding ADD COLUMN resumo_ia TEXT NULL;

-- -------------------------------------------------------------------------------------
-- 80. alter_fiscal_calculos_add_obrigacao.sql
-- -------------------------------------------------------------------------------------
ALTER TABLE fiscal_calculos
  ADD COLUMN obrigacao_id INT DEFAULT NULL AFTER financial_entry_id,
  ADD CONSTRAINT fk_fiscal_calculos_obrigacao
    FOREIGN KEY (obrigacao_id) REFERENCES fiscal_obligations(id) ON DELETE SET NULL;

-- -------------------------------------------------------------------------------------
-- 81. alter_modules_nativo.sql
-- -------------------------------------------------------------------------------------
ALTER TABLE modules_catalog
  ADD COLUMN nativo TINYINT(1) NOT NULL DEFAULT 0;
UPDATE modules_catalog SET nativo = 1 WHERE id IN ('automacoes', 'integracoes', 'financeiro');

-- -------------------------------------------------------------------------------------
-- 82. create_bancos.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS bank_accounts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  nome VARCHAR(100) NOT NULL COMMENT 'Ex: Conta Corrente Itaú',
  banco VARCHAR(100),
  agencia VARCHAR(20),
  numero_conta VARCHAR(30),
  tipo ENUM('corrente','poupanca','caixa','digital') NOT NULL DEFAULT 'corrente',
  conta_contabil_id INT NULL COMMENT 'vincula ao plano de contas (ex: 1.1.02 Bancos)',
  saldo_inicial DECIMAL(12,2) NOT NULL DEFAULT 0,
  ativo BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (conta_contabil_id) REFERENCES chart_of_accounts(id) ON DELETE SET NULL
);
CREATE TABLE IF NOT EXISTS bank_transactions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  bank_account_id INT NOT NULL,
  data DATE NOT NULL,
  descricao VARCHAR(255) NOT NULL,
  tipo ENUM('entrada','saida') NOT NULL,
  valor DECIMAL(12,2) NOT NULL,
  conciliado BOOLEAN DEFAULT FALSE,
  financial_entry_id INT NULL COMMENT 'lançamento financeiro (Resumo) associado, se conciliado',
  accounting_entry_id INT NULL COMMENT 'lançamento contábil associado, se conciliado',
  origem VARCHAR(50) DEFAULT 'manual',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (bank_account_id) REFERENCES bank_accounts(id) ON DELETE CASCADE,
  FOREIGN KEY (financial_entry_id) REFERENCES financial_entries(id) ON DELETE SET NULL,
  FOREIGN KEY (accounting_entry_id) REFERENCES accounting_entries(id) ON DELETE SET NULL
);

-- -------------------------------------------------------------------------------------
-- 83. create_cartoes_corporativos.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS corporate_cards (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  nome VARCHAR(150) NOT NULL,
  bandeira ENUM('visa', 'mastercard', 'elo', 'amex', 'outro') NOT NULL DEFAULT 'outro',
  banco VARCHAR(100) NULL,
  final_cartao VARCHAR(4) NULL,
  limite DECIMAL(12,2) NOT NULL,
  dia_fechamento TINYINT NOT NULL DEFAULT 25,
  dia_vencimento TINYINT NOT NULL DEFAULT 10,
  cost_center_id INT NOT NULL,
  ativo TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_cards_cost_center FOREIGN KEY (cost_center_id) REFERENCES cost_centers(id)
);
CREATE TABLE IF NOT EXISTS card_transactions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  card_id INT NOT NULL,
  data DATE NOT NULL,
  descricao VARCHAR(255) NOT NULL,
  categoria VARCHAR(50) NOT NULL DEFAULT 'outros',
  valor DECIMAL(12,2) NOT NULL,
  cost_center_id INT NULL,
  competencia VARCHAR(7) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_ct_card FOREIGN KEY (card_id) REFERENCES corporate_cards(id) ON DELETE CASCADE,
  CONSTRAINT fk_ct_cost_center FOREIGN KEY (cost_center_id) REFERENCES cost_centers(id)
);
CREATE TABLE IF NOT EXISTS card_invoices (
  id INT AUTO_INCREMENT PRIMARY KEY,
  card_id INT NOT NULL,
  competencia VARCHAR(7) NOT NULL,
  valor_total DECIMAL(12,2) NOT NULL DEFAULT 0,
  status ENUM('aberta', 'fechada', 'paga') NOT NULL DEFAULT 'aberta',
  financial_entry_id INT NULL,
  data_fechamento DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_ci_card FOREIGN KEY (card_id) REFERENCES corporate_cards(id) ON DELETE CASCADE,
  CONSTRAINT fk_ci_entry FOREIGN KEY (financial_entry_id) REFERENCES financial_entries(id) ON DELETE SET NULL,
  UNIQUE KEY uq_card_competencia (card_id, competencia)
);
CREATE INDEX idx_cards_tenant ON corporate_cards(tenant_id);
CREATE INDEX idx_ct_card_competencia ON card_transactions(card_id, competencia);
INSERT IGNORE INTO event_types (code, label, category, description, module) VALUES
  ('lead_created', 'Lead criado', 'marketing', 'Disparado quando um novo lead e cadastrado no sistema', 'marketing'),
  ('lead_status_changed', 'Status do lead alterado', 'marketing', 'Disparado quando o status de um lead muda (ex: qualificado, perdido)', 'marketing'),
  ('campaign_started', 'Campanha iniciada', 'marketing', 'Disparado quando uma campanha de marketing e ativada', 'marketing');

-- -------------------------------------------------------------------------------------
-- 84. create_centros_custo.sql
-- -------------------------------------------------------------------------------------
ALTER TABLE financial_entries ADD COLUMN cost_center_id INT NULL AFTER categoria;
UPDATE financial_entries fe
JOIN cost_centers cc ON cc.tenant_id = fe.tenant_id AND cc.codigo = 'GERAL'
SET fe.cost_center_id = cc.id
WHERE fe.cost_center_id IS NULL;
ALTER TABLE financial_entries
  MODIFY COLUMN cost_center_id INT NOT NULL,
  ADD CONSTRAINT fk_financial_entries_cost_center FOREIGN KEY (cost_center_id) REFERENCES cost_centers(id);
ALTER TABLE accounting_entry_lines ADD COLUMN cost_center_id INT NULL AFTER conta_id;
UPDATE accounting_entry_lines l
JOIN accounting_entries e ON e.id = l.entry_id
JOIN cost_centers cc ON cc.tenant_id = e.tenant_id AND cc.codigo = 'GERAL'
SET l.cost_center_id = cc.id
WHERE l.cost_center_id IS NULL;
ALTER TABLE accounting_entry_lines
  MODIFY COLUMN cost_center_id INT NOT NULL,
  ADD CONSTRAINT fk_accounting_lines_cost_center FOREIGN KEY (cost_center_id) REFERENCES cost_centers(id);

-- -------------------------------------------------------------------------------------
-- 85. create_compras_cotacoes.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE compras_cotacao_fornecedores (
  cotacao_id INT NOT NULL,
  fornecedor_id INT NOT NULL,
  PRIMARY KEY (cotacao_id, fornecedor_id),
  FOREIGN KEY (cotacao_id) REFERENCES compras_cotacoes(id) ON DELETE CASCADE,
  FOREIGN KEY (fornecedor_id) REFERENCES compras_fornecedores(id) ON DELETE CASCADE
);
CREATE TABLE compras_cotacao_precos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  cotacao_item_id INT NOT NULL,
  fornecedor_id INT NOT NULL,
  preco_unitario DECIMAL(10,2) NOT NULL,
  prazo_entrega_dias INT NULL,
  UNIQUE KEY uk_item_fornecedor (cotacao_item_id, fornecedor_id),
  FOREIGN KEY (cotacao_item_id) REFERENCES compras_cotacao_itens(id) ON DELETE CASCADE,
  FOREIGN KEY (fornecedor_id) REFERENCES compras_fornecedores(id) ON DELETE CASCADE
);

-- -------------------------------------------------------------------------------------
-- 86. create_contratos.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS contract_generated_entries (
  id INT AUTO_INCREMENT PRIMARY KEY,
  contract_id INT NOT NULL,
  competencia VARCHAR(7) NOT NULL,
  financial_entry_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_cge_contract FOREIGN KEY (contract_id) REFERENCES contracts(id) ON DELETE CASCADE,
  CONSTRAINT fk_cge_entry FOREIGN KEY (financial_entry_id) REFERENCES financial_entries(id) ON DELETE CASCADE,
  UNIQUE KEY uq_contrato_competencia (contract_id, competencia)
);

-- -------------------------------------------------------------------------------------
-- 87. create_crm.sql
-- -------------------------------------------------------------------------------------
INSERT IGNORE INTO event_types (code, label, category, description, module) VALUES
  ('deal_created', 'Oportunidade criada', 'crm', 'Disparado quando uma nova oportunidade e criada no pipeline', 'crm'),
  ('deal_stage_changed', 'Estagio da oportunidade alterado', 'crm', 'Disparado quando uma oportunidade muda de estagio', 'crm'),
  ('deal_won', 'Oportunidade ganha', 'crm', 'Disparado quando uma oportunidade e marcada como ganha', 'crm'),
  ('deal_lost', 'Oportunidade perdida', 'crm', 'Disparado quando uma oportunidade e marcada como perdida', 'crm');

-- -------------------------------------------------------------------------------------
-- 88. create_estoque_movimentacoes.sql
-- -------------------------------------------------------------------------------------
INSERT IGNORE INTO event_types (code, label, category, description, module) VALUES
  ('stock_movement', 'Movimentacao de estoque', 'estoque', 'Disparado sempre que o estoque de um produto e alterado (entrada, saida ou ajuste)', 'estoque');

-- -------------------------------------------------------------------------------------
-- 89. create_financeiro.sql
-- -------------------------------------------------------------------------------------
UPDATE modules_catalog SET rota = '/financeiro' WHERE id = 'financeiro';

-- -------------------------------------------------------------------------------------
-- 90. create_sac_filas_equipes.sql
-- -------------------------------------------------------------------------------------
ALTER TABLE sac_tickets ADD COLUMN queue_id INT NULL AFTER categoria;
ALTER TABLE sac_tickets ADD FOREIGN KEY (queue_id) REFERENCES sac_queues(id) ON DELETE SET NULL;

-- -------------------------------------------------------------------------------------
-- 91. create_tesouraria.sql
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS bank_transfers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  conta_origem_id INT NOT NULL,
  conta_destino_id INT NOT NULL,
  valor DECIMAL(12,2) NOT NULL,
  data DATE NOT NULL,
  descricao VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (conta_origem_id) REFERENCES bank_accounts(id),
  FOREIGN KEY (conta_destino_id) REFERENCES bank_accounts(id)
);
CREATE TABLE IF NOT EXISTS investments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  bank_account_id INT NOT NULL COMMENT 'conta de origem do dinheiro aplicado',
  nome VARCHAR(150) NOT NULL,
  tipo ENUM('cdb','tesouro_direto','fundo','poupanca','outro') NOT NULL DEFAULT 'outro',
  valor_aplicado DECIMAL(12,2) NOT NULL,
  valor_atual DECIMAL(12,2) NOT NULL,
  data_aplicacao DATE NOT NULL,
  data_vencimento DATE NULL COMMENT 'null = sem vencimento definido (liquidez diaria)',
  status ENUM('ativo','resgatado') NOT NULL DEFAULT 'ativo',
  data_resgate DATE NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (bank_account_id) REFERENCES bank_accounts(id)
);

-- -------------------------------------------------------------------------------------
-- 92. merge_ecommerce_module.sql
-- -------------------------------------------------------------------------------------
INSERT IGNORE INTO modules_catalog (id, label, descricao, icon, rota, disponivel, nativo)
VALUES ('ecommerce', 'E-commerce', 'Gerencie seus produtos, pedidos e clientes em um só lugar.', '🛒', '/products', 1, 0);

-- -------------------------------------------------------------------------------------
-- 93. sistema: marketing (criado pelo próprio sistema)
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS marketing_tenant_setup (
    tenant_id INT PRIMARY KEY,
    scoring_seed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
  );
CREATE TABLE IF NOT EXISTS marketing_funnels (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tenant_id INT NOT NULL,
    nome VARCHAR(150) NOT NULL,
    descricao VARCHAR(255) NULL,
    padrao BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
    INDEX idx_tenant (tenant_id)
  );
CREATE TABLE IF NOT EXISTS marketing_funnel_stages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    funnel_id INT NOT NULL,
    tenant_id INT NOT NULL,
    nome VARCHAR(100) NOT NULL,
    ordem INT NOT NULL DEFAULT 0,
    tipo ENUM('etapa','ganho','perdido') NOT NULL DEFAULT 'etapa',
    status_lead VARCHAR(20) NULL,
    FOREIGN KEY (funnel_id) REFERENCES marketing_funnels(id) ON DELETE CASCADE,
    INDEX idx_funnel (funnel_id)
  );
CREATE TABLE IF NOT EXISTS marketing_lead_events (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tenant_id INT NOT NULL,
    lead_id INT NOT NULL,
    tipo VARCHAR(40) NOT NULL,
    descricao VARCHAR(500) NULL,
    dados JSON NULL,
    user_id INT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (lead_id) REFERENCES marketing_leads(id) ON DELETE CASCADE,
    INDEX idx_lead (lead_id),
    INDEX idx_tenant_tipo (tenant_id, tipo, created_at)
  );
CREATE TABLE IF NOT EXISTS marketing_tracking_links (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tenant_id INT NOT NULL,
    nome VARCHAR(150) NOT NULL,
    slug VARCHAR(40) NOT NULL UNIQUE,
    destino VARCHAR(1000) NOT NULL,
    utm_source VARCHAR(100) NULL,
    utm_medium VARCHAR(100) NULL,
    utm_campaign VARCHAR(150) NULL,
    utm_content VARCHAR(150) NULL,
    utm_term VARCHAR(150) NULL,
    campaign_id INT NULL,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
    INDEX idx_tenant (tenant_id)
  );
CREATE TABLE IF NOT EXISTS marketing_link_clicks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    link_id INT NOT NULL,
    tenant_id INT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (link_id) REFERENCES marketing_tracking_links(id) ON DELETE CASCADE,
    INDEX idx_link (link_id, created_at)
  );
CREATE TABLE IF NOT EXISTS marketing_spend (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tenant_id INT NOT NULL,
    campaign_id INT NULL,
    data DATE NOT NULL,
    valor DECIMAL(12,2) NOT NULL,
    canal VARCHAR(100) NULL,
    observacao VARCHAR(255) NULL,
    created_by INT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
    INDEX idx_tenant_data (tenant_id, data),
    INDEX idx_campaign (campaign_id)
  );
CREATE TABLE IF NOT EXISTS marketing_recommendations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tenant_id INT NOT NULL,
    tipo VARCHAR(40) NOT NULL,
    titulo VARCHAR(255) NOT NULL,
    descricao TEXT NULL,
    motivo TEXT NULL,
    impacto ENUM('baixo','medio','alto') NOT NULL DEFAULT 'medio',
    esforco ENUM('baixo','medio','alto') NOT NULL DEFAULT 'medio',
    confianca INT NOT NULL DEFAULT 50,
    custo_estimado DECIMAL(12,2) NULL,
    prioridade INT NOT NULL DEFAULT 0,
    dados JSON NULL,
    tarefas JSON NULL,
    status ENUM('pendente','aceita','descartada') NOT NULL DEFAULT 'pendente',
    chave VARCHAR(120) NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
    UNIQUE KEY uq_tenant_chave (tenant_id, chave),
    INDEX idx_tenant_status (tenant_id, status)
  );
CREATE TABLE IF NOT EXISTS marketing_tasks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tenant_id INT NOT NULL,
    titulo VARCHAR(255) NOT NULL,
    descricao TEXT NULL,
    prioridade ENUM('baixa','media','alta') NOT NULL DEFAULT 'media',
    status ENUM('aguardando_aprovacao','aberta','em_andamento','concluida','cancelada') NOT NULL DEFAULT 'aberta',
    prazo DATE NULL,
    responsavel_id INT NULL,
    lead_id INT NULL,
    customer_id INT NULL,
    campaign_id INT NULL,
    recomendacao_id INT NULL,
    estrategia_id INT NULL,
    origem ENUM('manual','aria','recuperacao') NOT NULL DEFAULT 'manual',
    requer_aprovacao BOOLEAN NOT NULL DEFAULT FALSE,
    aprovada_em DATETIME NULL,
    concluida_em DATETIME NULL,
    chave VARCHAR(120) NULL,
    created_by INT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
    INDEX idx_tenant_status (tenant_id, status),
    INDEX idx_chave (tenant_id, chave)
  );
CREATE TABLE IF NOT EXISTS marketing_recovery_rules (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tenant_id INT NOT NULL,
    tipo ENUM('lead_sem_contato','negociacao_parada','proposta_parada','cliente_inativo','recompra','pedido_pendente') NOT NULL,
    dias INT NOT NULL,
    ativa BOOLEAN NOT NULL DEFAULT TRUE,
    criar_tarefa BOOLEAN NOT NULL DEFAULT TRUE,
    disparar_automacao BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
    UNIQUE KEY uq_tenant_tipo (tenant_id, tipo)
  );
CREATE TABLE IF NOT EXISTS marketing_strategies (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tenant_id INT NOT NULL,
    pedido TEXT NOT NULL,
    origem ENUM('ia','regras') NOT NULL DEFAULT 'regras',
    dados_suficientes BOOLEAN NOT NULL DEFAULT FALSE,
    plano JSON NOT NULL,
    status ENUM('rascunho','aplicada','descartada') NOT NULL DEFAULT 'rascunho',
    created_by INT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
    INDEX idx_tenant (tenant_id, created_at)
  );
ALTER TABLE marketing_leads ADD COLUMN utm_source VARCHAR(150) NULL;
ALTER TABLE marketing_leads ADD COLUMN utm_medium VARCHAR(150) NULL;
ALTER TABLE marketing_leads ADD COLUMN utm_campaign VARCHAR(150) NULL;
ALTER TABLE marketing_leads ADD COLUMN utm_content VARCHAR(150) NULL;
ALTER TABLE marketing_leads ADD COLUMN utm_term VARCHAR(150) NULL;
ALTER TABLE marketing_leads ADD COLUMN campaign_id INT NULL;
ALTER TABLE marketing_leads ADD COLUMN funnel_stage_id INT NULL;
ALTER TABLE marketing_leads ADD COLUMN funnel_max_ordem INT NULL;
ALTER TABLE marketing_leads ADD COLUMN tracking_link_id INT NULL;
ALTER TABLE marketing_leads ADD COLUMN deal_id INT NULL;
ALTER TABLE marketing_leads ADD COLUMN interesse VARCHAR(255) NULL;
ALTER TABLE marketing_leads ADD COLUMN valor_estimado DECIMAL(12,2) NULL;
ALTER TABLE marketing_leads ADD COLUMN proxima_acao VARCHAR(255) NULL;
ALTER TABLE marketing_leads ADD COLUMN motivo_perda VARCHAR(255) NULL;
ALTER TABLE marketing_leads ADD COLUMN consentimento TINYINT NULL;
ALTER TABLE marketing_leads ADD COLUMN ultimo_contato_em DATETIME NULL;
ALTER TABLE marketing_leads ADD COLUMN convertido_em DATETIME NULL;
UPDATE marketing_leads SET convertido_em = updated_at WHERE status = 'cliente' AND convertido_em IS NULL;
ALTER TABLE marketing_leads ADD COLUMN telefone_normalizado VARCHAR(20) NULL;
ALTER TABLE marketing_campaigns ADD COLUMN canal VARCHAR(100) NULL;
ALTER TABLE marketing_campaigns ADD COLUMN etapa_funil VARCHAR(20) NULL;
ALTER TABLE marketing_campaigns ADD COLUMN meta_leads INT NULL;
ALTER TABLE marketing_campaigns ADD COLUMN meta_clientes INT NULL;
ALTER TABLE marketing_campaigns ADD COLUMN meta_receita DECIMAL(12,2) NULL;
ALTER TABLE marketing_campaigns ADD COLUMN responsavel_id INT NULL;
ALTER TABLE marketing_campaigns ADD COLUMN conteudo TEXT NULL;
ALTER TABLE marketing_campaigns ADD COLUMN criativos TEXT NULL;
ALTER TABLE marketing_scoring_rules ADD COLUMN tipo VARCHAR(10) NOT NULL DEFAULT 'evento';
ALTER TABLE marketing_scoring_rules ADD COLUMN campo VARCHAR(40) NULL;
ALTER TABLE marketing_scoring_rules ADD COLUMN operador VARCHAR(20) NULL;
ALTER TABLE marketing_scoring_rules ADD COLUMN valor VARCHAR(150) NULL;
ALTER TABLE marketing_segments ADD COLUMN base VARCHAR(10) NOT NULL DEFAULT 'leads';
CREATE INDEX idx_mkt_leads_email ON marketing_leads (tenant_id, email);
CREATE INDEX idx_mkt_leads_campaign ON marketing_leads (campaign_id);
CREATE INDEX idx_mkt_leads_tel ON marketing_leads (tenant_id, telefone_normalizado);
CREATE INDEX idx_mkt_leads_created ON marketing_leads (tenant_id, created_at);
INSERT IGNORE INTO event_types (code, label, category, description, module) VALUES ('lead_enviado_crm', 'Lead enviado ao CRM', 'marketing', 'Disparado quando um lead de marketing vira oportunidade no CRM', 'marketing');
INSERT IGNORE INTO event_types (code, label, category, description, module) VALUES ('marketing_oportunidade_recuperacao', 'Oportunidade de recuperação', 'marketing', 'Disparado quando uma regra de recuperação encontra uma oportunidade (lead parado, cliente inativo etc.)', 'marketing');
INSERT IGNORE INTO event_types (code, label, category, description, module) VALUES ('marketing_tarefa_criada', 'Tarefa de marketing criada', 'marketing', 'Disparado quando uma tarefa de marketing é criada', 'marketing');

-- -------------------------------------------------------------------------------------
-- 94. sistema: fechamento de caixa
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS fechamentos_caixa (
      id INT AUTO_INCREMENT PRIMARY KEY,
      tenant_id INT NOT NULL,
      competencia CHAR(7) NOT NULL,
      status ENUM('fechado','reaberto') NOT NULL DEFAULT 'fechado',
      qtd_pedidos INT NOT NULL DEFAULT 0,
      receita_pedidos DECIMAL(14,2) NOT NULL DEFAULT 0,
      receita_manual DECIMAL(14,2) NOT NULL DEFAULT 0,
      despesas_pagas DECIMAL(14,2) NOT NULL DEFAULT 0,
      despesas_abertas DECIMAL(14,2) NOT NULL DEFAULT 0,
      receber_aberto DECIMAL(14,2) NOT NULL DEFAULT 0,
      saldo DECIMAL(14,2) NOT NULL DEFAULT 0,
      total_pendencias INT NOT NULL DEFAULT 0,
      checklist JSON NULL,
      observacao TEXT NULL,
      fechado_por INT NULL,
      fechado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uq_tenant_competencia (tenant_id, competencia),
      INDEX idx_tenant (tenant_id)
    );

-- -------------------------------------------------------------------------------------
-- 95. sistema: automações
-- -------------------------------------------------------------------------------------
ALTER TABLE `automations` ADD COLUMN `settings` JSON NULL;
ALTER TABLE `automation_executions` ADD COLUMN `mode` VARCHAR(20) NOT NULL DEFAULT 'trigger';
ALTER TABLE `automation_executions` ADD COLUMN `parent_execution_id` INT NULL;
ALTER TABLE `automation_executions` ADD COLUMN `retry_of` INT NULL;

-- -------------------------------------------------------------------------------------
-- 96. sistema: permissões do SAC
-- -------------------------------------------------------------------------------------
INSERT IGNORE INTO permissions (chave, label, modulo, descricao) VALUES
    ('sac.ver', 'Ver SAC', 'sac', 'Visualizar tickets e métricas do SAC'),
    ('sac.editar', 'Editar SAC', 'sac', 'Criar e atualizar tickets do SAC');

-- -------------------------------------------------------------------------------------
-- 97. zz_endurecimento_multiempresa.sql
-- -------------------------------------------------------------------------------------
ALTER TABLE card_transactions ADD INDEX idx_card_transactions_tenant (tenant_id);
ALTER TABLE marketing_form_submissions ADD INDEX idx_marketing_form_submissions_tenant (tenant_id);
ALTER TABLE marketing_funnel_stages ADD INDEX idx_marketing_funnel_stages_tenant (tenant_id);
ALTER TABLE marketing_lead_score_history ADD INDEX idx_marketing_lead_score_history_tenant (tenant_id);
ALTER TABLE marketing_link_clicks ADD INDEX idx_marketing_link_clicks_tenant (tenant_id);
ALTER TABLE aria_acoes ADD CONSTRAINT fk_aria_acoes_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE;
ALTER TABLE automations ADD CONSTRAINT fk_automations_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE;
ALTER TABLE automation_events ADD CONSTRAINT fk_automation_events_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE;
ALTER TABLE automation_executions ADD CONSTRAINT fk_automation_executions_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE;
ALTER TABLE card_transactions ADD CONSTRAINT fk_card_transactions_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE;
ALTER TABLE company_onboarding ADD CONSTRAINT fk_company_onboarding_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE;
ALTER TABLE contracts ADD CONSTRAINT fk_contracts_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE;
ALTER TABLE corporate_cards ADD CONSTRAINT fk_corporate_cards_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE;
ALTER TABLE crm_activities ADD CONSTRAINT fk_crm_activities_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE;
ALTER TABLE fechamentos_caixa ADD CONSTRAINT fk_fechamentos_caixa_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE;
ALTER TABLE fiscal_calculos ADD CONSTRAINT fk_fiscal_calculos_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE;
ALTER TABLE login_attempts ADD CONSTRAINT fk_login_attempts_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE;
ALTER TABLE marketing_form_submissions ADD CONSTRAINT fk_marketing_form_submissions_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE;
ALTER TABLE marketing_funnel_stages ADD CONSTRAINT fk_marketing_funnel_stages_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE;
ALTER TABLE marketing_lead_events ADD CONSTRAINT fk_marketing_lead_events_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE;
ALTER TABLE marketing_lead_score_history ADD CONSTRAINT fk_marketing_lead_score_history_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE;
ALTER TABLE marketing_link_clicks ADD CONSTRAINT fk_marketing_link_clicks_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE;
ALTER TABLE sales_channels ADD CONSTRAINT fk_sales_channels_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE;
ALTER TABLE scenarios ADD CONSTRAINT fk_scenarios_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE;
ALTER TABLE stores ADD CONSTRAINT fk_stores_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE;
ALTER TABLE tenant_integrations ADD CONSTRAINT fk_tenant_integrations_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE;
ALTER TABLE tenant_modules ADD CONSTRAINT fk_tenant_modules_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE;

-- -------------------------------------------------------------------------------------
-- 98. endurecimento: isolamento entre empresas e valores
-- -------------------------------------------------------------------------------------
DROP TRIGGER IF EXISTS `trg_iso_stock_movements_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_stock_movements_bi` BEFORE INSERT ON `stock_movements` FOR EACH ROW BEGIN
IF NEW.`product_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `products` x WHERE x.`id` = NEW.`product_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: stock_movements.product_id aponta para products de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_stock_movements_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_stock_movements_bu` BEFORE UPDATE ON `stock_movements` FOR EACH ROW BEGIN
IF NEW.`product_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `products` x WHERE x.`id` = NEW.`product_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: stock_movements.product_id aponta para products de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_automation_executions_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_automation_executions_bi` BEFORE INSERT ON `automation_executions` FOR EACH ROW BEGIN
IF NEW.`automation_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `automations` x WHERE x.`id` = NEW.`automation_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: automation_executions.automation_id aponta para automations de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_automation_executions_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_automation_executions_bu` BEFORE UPDATE ON `automation_executions` FOR EACH ROW BEGIN
IF NEW.`automation_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `automations` x WHERE x.`id` = NEW.`automation_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: automation_executions.automation_id aponta para automations de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_audit_logs_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_audit_logs_bi` BEFORE INSERT ON `audit_logs` FOR EACH ROW BEGIN
IF NEW.`user_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `users` x WHERE x.`id` = NEW.`user_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: audit_logs.user_id aponta para users de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_audit_logs_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_audit_logs_bu` BEFORE UPDATE ON `audit_logs` FOR EACH ROW BEGIN
IF NEW.`user_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `users` x WHERE x.`id` = NEW.`user_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: audit_logs.user_id aponta para users de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_automation_edges_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_automation_edges_bi` BEFORE INSERT ON `automation_edges` FOR EACH ROW BEGIN
IF NEW.`automation_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `automations` p0 WHERE p0.`id` = NEW.`automation_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `automations` x WHERE x.`id` = NEW.`automation_id`) <> (SELECT p0.tenant_id FROM `automations` p0 WHERE p0.`id` = NEW.`automation_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: automation_edges.automation_id aponta para automations de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_automation_edges_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_automation_edges_bu` BEFORE UPDATE ON `automation_edges` FOR EACH ROW BEGIN
IF NEW.`automation_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `automations` p0 WHERE p0.`id` = NEW.`automation_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `automations` x WHERE x.`id` = NEW.`automation_id`) <> (SELECT p0.tenant_id FROM `automations` p0 WHERE p0.`id` = NEW.`automation_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: automation_edges.automation_id aponta para automations de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_logistics_returns_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_logistics_returns_bi` BEFORE INSERT ON `logistics_returns` FOR EACH ROW BEGIN
IF NEW.`shipment_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `logistics_shipments` x WHERE x.`id` = NEW.`shipment_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: logistics_returns.shipment_id aponta para logistics_shipments de outra empresa';
END IF;
IF NEW.`responsavel_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `users` x WHERE x.`id` = NEW.`responsavel_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: logistics_returns.responsavel_id aponta para users de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_logistics_returns_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_logistics_returns_bu` BEFORE UPDATE ON `logistics_returns` FOR EACH ROW BEGIN
IF NEW.`shipment_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `logistics_shipments` x WHERE x.`id` = NEW.`shipment_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: logistics_returns.shipment_id aponta para logistics_shipments de outra empresa';
END IF;
IF NEW.`responsavel_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `users` x WHERE x.`id` = NEW.`responsavel_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: logistics_returns.responsavel_id aponta para users de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_bank_transactions_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_bank_transactions_bi` BEFORE INSERT ON `bank_transactions` FOR EACH ROW BEGIN
IF NEW.`bank_account_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `bank_accounts` x WHERE x.`id` = NEW.`bank_account_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: bank_transactions.bank_account_id aponta para bank_accounts de outra empresa';
END IF;
IF NEW.`financial_entry_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `financial_entries` x WHERE x.`id` = NEW.`financial_entry_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: bank_transactions.financial_entry_id aponta para financial_entries de outra empresa';
END IF;
IF NEW.`accounting_entry_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `accounting_entries` x WHERE x.`id` = NEW.`accounting_entry_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: bank_transactions.accounting_entry_id aponta para accounting_entries de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_bank_transactions_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_bank_transactions_bu` BEFORE UPDATE ON `bank_transactions` FOR EACH ROW BEGIN
IF NEW.`bank_account_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `bank_accounts` x WHERE x.`id` = NEW.`bank_account_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: bank_transactions.bank_account_id aponta para bank_accounts de outra empresa';
END IF;
IF NEW.`financial_entry_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `financial_entries` x WHERE x.`id` = NEW.`financial_entry_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: bank_transactions.financial_entry_id aponta para financial_entries de outra empresa';
END IF;
IF NEW.`accounting_entry_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `accounting_entries` x WHERE x.`id` = NEW.`accounting_entry_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: bank_transactions.accounting_entry_id aponta para accounting_entries de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_marketing_journey_enrollments_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_marketing_journey_enrollments_bi` BEFORE INSERT ON `marketing_journey_enrollments` FOR EACH ROW BEGIN
IF NEW.`campaign_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `marketing_campaigns` x WHERE x.`id` = NEW.`campaign_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: marketing_journey_enrollments.campaign_id aponta para marketing_campaigns de outra empresa';
END IF;
IF NEW.`execution_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `automation_executions` x WHERE x.`id` = NEW.`execution_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: marketing_journey_enrollments.execution_id aponta para automation_executions de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_marketing_journey_enrollments_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_marketing_journey_enrollments_bu` BEFORE UPDATE ON `marketing_journey_enrollments` FOR EACH ROW BEGIN
IF NEW.`campaign_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `marketing_campaigns` x WHERE x.`id` = NEW.`campaign_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: marketing_journey_enrollments.campaign_id aponta para marketing_campaigns de outra empresa';
END IF;
IF NEW.`execution_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `automation_executions` x WHERE x.`id` = NEW.`execution_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: marketing_journey_enrollments.execution_id aponta para automation_executions de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_corporate_cards_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_corporate_cards_bi` BEFORE INSERT ON `corporate_cards` FOR EACH ROW BEGIN
IF NEW.`cost_center_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `cost_centers` x WHERE x.`id` = NEW.`cost_center_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: corporate_cards.cost_center_id aponta para cost_centers de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_corporate_cards_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_corporate_cards_bu` BEFORE UPDATE ON `corporate_cards` FOR EACH ROW BEGIN
IF NEW.`cost_center_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `cost_centers` x WHERE x.`id` = NEW.`cost_center_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: corporate_cards.cost_center_id aponta para cost_centers de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_accounting_entry_lines_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_accounting_entry_lines_bi` BEFORE INSERT ON `accounting_entry_lines` FOR EACH ROW BEGIN
IF NEW.`entry_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `accounting_entries` p0 WHERE p0.`id` = NEW.`entry_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `accounting_entries` x WHERE x.`id` = NEW.`entry_id`) <> (SELECT p0.tenant_id FROM `accounting_entries` p0 WHERE p0.`id` = NEW.`entry_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: accounting_entry_lines.entry_id aponta para accounting_entries de outra empresa';
END IF;
IF NEW.`conta_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `accounting_entries` p0 WHERE p0.`id` = NEW.`entry_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `chart_of_accounts` x WHERE x.`id` = NEW.`conta_id`) <> (SELECT p0.tenant_id FROM `accounting_entries` p0 WHERE p0.`id` = NEW.`entry_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: accounting_entry_lines.conta_id aponta para chart_of_accounts de outra empresa';
END IF;
IF NEW.`cost_center_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `accounting_entries` p0 WHERE p0.`id` = NEW.`entry_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `cost_centers` x WHERE x.`id` = NEW.`cost_center_id`) <> (SELECT p0.tenant_id FROM `accounting_entries` p0 WHERE p0.`id` = NEW.`entry_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: accounting_entry_lines.cost_center_id aponta para cost_centers de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_accounting_entry_lines_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_accounting_entry_lines_bu` BEFORE UPDATE ON `accounting_entry_lines` FOR EACH ROW BEGIN
IF NEW.`entry_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `accounting_entries` p0 WHERE p0.`id` = NEW.`entry_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `accounting_entries` x WHERE x.`id` = NEW.`entry_id`) <> (SELECT p0.tenant_id FROM `accounting_entries` p0 WHERE p0.`id` = NEW.`entry_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: accounting_entry_lines.entry_id aponta para accounting_entries de outra empresa';
END IF;
IF NEW.`conta_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `accounting_entries` p0 WHERE p0.`id` = NEW.`entry_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `chart_of_accounts` x WHERE x.`id` = NEW.`conta_id`) <> (SELECT p0.tenant_id FROM `accounting_entries` p0 WHERE p0.`id` = NEW.`entry_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: accounting_entry_lines.conta_id aponta para chart_of_accounts de outra empresa';
END IF;
IF NEW.`cost_center_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `accounting_entries` p0 WHERE p0.`id` = NEW.`entry_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `cost_centers` x WHERE x.`id` = NEW.`cost_center_id`) <> (SELECT p0.tenant_id FROM `accounting_entries` p0 WHERE p0.`id` = NEW.`entry_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: accounting_entry_lines.cost_center_id aponta para cost_centers de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_crm_tasks_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_crm_tasks_bi` BEFORE INSERT ON `crm_tasks` FOR EACH ROW BEGIN
IF NEW.`customer_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `customers` x WHERE x.`id` = NEW.`customer_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: crm_tasks.customer_id aponta para customers de outra empresa';
END IF;
IF NEW.`deal_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `crm_deals` x WHERE x.`id` = NEW.`deal_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: crm_tasks.deal_id aponta para crm_deals de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_crm_tasks_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_crm_tasks_bu` BEFORE UPDATE ON `crm_tasks` FOR EACH ROW BEGIN
IF NEW.`customer_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `customers` x WHERE x.`id` = NEW.`customer_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: crm_tasks.customer_id aponta para customers de outra empresa';
END IF;
IF NEW.`deal_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `crm_deals` x WHERE x.`id` = NEW.`deal_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: crm_tasks.deal_id aponta para crm_deals de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_automation_execution_state_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_automation_execution_state_bi` BEFORE INSERT ON `automation_execution_state` FOR EACH ROW BEGIN
IF NEW.`execution_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `automation_executions` p0 WHERE p0.`id` = NEW.`execution_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `automation_executions` x WHERE x.`id` = NEW.`execution_id`) <> (SELECT p0.tenant_id FROM `automation_executions` p0 WHERE p0.`id` = NEW.`execution_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: automation_execution_state.execution_id aponta para automation_executions de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_automation_execution_state_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_automation_execution_state_bu` BEFORE UPDATE ON `automation_execution_state` FOR EACH ROW BEGIN
IF NEW.`execution_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `automation_executions` p0 WHERE p0.`id` = NEW.`execution_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `automation_executions` x WHERE x.`id` = NEW.`execution_id`) <> (SELECT p0.tenant_id FROM `automation_executions` p0 WHERE p0.`id` = NEW.`execution_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: automation_execution_state.execution_id aponta para automation_executions de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_user_tenants_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_user_tenants_bi` BEFORE INSERT ON `user_tenants` FOR EACH ROW BEGIN
IF NEW.`user_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `users` x WHERE x.`id` = NEW.`user_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: user_tenants.user_id aponta para users de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_user_tenants_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_user_tenants_bu` BEFORE UPDATE ON `user_tenants` FOR EACH ROW BEGIN
IF NEW.`user_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `users` x WHERE x.`id` = NEW.`user_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: user_tenants.user_id aponta para users de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_compras_cotacao_itens_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_compras_cotacao_itens_bi` BEFORE INSERT ON `compras_cotacao_itens` FOR EACH ROW BEGIN
IF NEW.`cotacao_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `compras_cotacoes` p0 WHERE p0.`id` = NEW.`cotacao_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `compras_cotacoes` x WHERE x.`id` = NEW.`cotacao_id`) <> (SELECT p0.tenant_id FROM `compras_cotacoes` p0 WHERE p0.`id` = NEW.`cotacao_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: compras_cotacao_itens.cotacao_id aponta para compras_cotacoes de outra empresa';
END IF;
IF NEW.`product_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `compras_cotacoes` p0 WHERE p0.`id` = NEW.`cotacao_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `products` x WHERE x.`id` = NEW.`product_id`) <> (SELECT p0.tenant_id FROM `compras_cotacoes` p0 WHERE p0.`id` = NEW.`cotacao_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: compras_cotacao_itens.product_id aponta para products de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_compras_cotacao_itens_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_compras_cotacao_itens_bu` BEFORE UPDATE ON `compras_cotacao_itens` FOR EACH ROW BEGIN
IF NEW.`cotacao_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `compras_cotacoes` p0 WHERE p0.`id` = NEW.`cotacao_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `compras_cotacoes` x WHERE x.`id` = NEW.`cotacao_id`) <> (SELECT p0.tenant_id FROM `compras_cotacoes` p0 WHERE p0.`id` = NEW.`cotacao_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: compras_cotacao_itens.cotacao_id aponta para compras_cotacoes de outra empresa';
END IF;
IF NEW.`product_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `compras_cotacoes` p0 WHERE p0.`id` = NEW.`cotacao_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `products` x WHERE x.`id` = NEW.`product_id`) <> (SELECT p0.tenant_id FROM `compras_cotacoes` p0 WHERE p0.`id` = NEW.`cotacao_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: compras_cotacao_itens.product_id aponta para products de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_financial_automation_logs_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_financial_automation_logs_bi` BEFORE INSERT ON `financial_automation_logs` FOR EACH ROW BEGIN
IF NEW.`rule_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `financial_automation_rules` x WHERE x.`id` = NEW.`rule_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: financial_automation_logs.rule_id aponta para financial_automation_rules de outra empresa';
END IF;
IF NEW.`financial_entry_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `financial_entries` x WHERE x.`id` = NEW.`financial_entry_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: financial_automation_logs.financial_entry_id aponta para financial_entries de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_financial_automation_logs_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_financial_automation_logs_bu` BEFORE UPDATE ON `financial_automation_logs` FOR EACH ROW BEGIN
IF NEW.`rule_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `financial_automation_rules` x WHERE x.`id` = NEW.`rule_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: financial_automation_logs.rule_id aponta para financial_automation_rules de outra empresa';
END IF;
IF NEW.`financial_entry_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `financial_entries` x WHERE x.`id` = NEW.`financial_entry_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: financial_automation_logs.financial_entry_id aponta para financial_entries de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_marketing_segment_members_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_marketing_segment_members_bi` BEFORE INSERT ON `marketing_segment_members` FOR EACH ROW BEGIN
IF NEW.`segment_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `marketing_segments` p0 WHERE p0.`id` = NEW.`segment_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `marketing_segments` x WHERE x.`id` = NEW.`segment_id`) <> (SELECT p0.tenant_id FROM `marketing_segments` p0 WHERE p0.`id` = NEW.`segment_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: marketing_segment_members.segment_id aponta para marketing_segments de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_marketing_segment_members_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_marketing_segment_members_bu` BEFORE UPDATE ON `marketing_segment_members` FOR EACH ROW BEGIN
IF NEW.`segment_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `marketing_segments` p0 WHERE p0.`id` = NEW.`segment_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `marketing_segments` x WHERE x.`id` = NEW.`segment_id`) <> (SELECT p0.tenant_id FROM `marketing_segments` p0 WHERE p0.`id` = NEW.`segment_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: marketing_segment_members.segment_id aponta para marketing_segments de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_marketing_campaigns_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_marketing_campaigns_bi` BEFORE INSERT ON `marketing_campaigns` FOR EACH ROW BEGIN
IF NEW.`segment_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `marketing_segments` x WHERE x.`id` = NEW.`segment_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: marketing_campaigns.segment_id aponta para marketing_segments de outra empresa';
END IF;
IF NEW.`automation_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `automations` x WHERE x.`id` = NEW.`automation_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: marketing_campaigns.automation_id aponta para automations de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_marketing_campaigns_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_marketing_campaigns_bu` BEFORE UPDATE ON `marketing_campaigns` FOR EACH ROW BEGIN
IF NEW.`segment_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `marketing_segments` x WHERE x.`id` = NEW.`segment_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: marketing_campaigns.segment_id aponta para marketing_segments de outra empresa';
END IF;
IF NEW.`automation_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `automations` x WHERE x.`id` = NEW.`automation_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: marketing_campaigns.automation_id aponta para automations de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_card_invoices_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_card_invoices_bi` BEFORE INSERT ON `card_invoices` FOR EACH ROW BEGIN
IF NEW.`card_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `corporate_cards` p0 WHERE p0.`id` = NEW.`card_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `corporate_cards` x WHERE x.`id` = NEW.`card_id`) <> (SELECT p0.tenant_id FROM `corporate_cards` p0 WHERE p0.`id` = NEW.`card_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: card_invoices.card_id aponta para corporate_cards de outra empresa';
END IF;
IF NEW.`financial_entry_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `corporate_cards` p0 WHERE p0.`id` = NEW.`card_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `financial_entries` x WHERE x.`id` = NEW.`financial_entry_id`) <> (SELECT p0.tenant_id FROM `corporate_cards` p0 WHERE p0.`id` = NEW.`card_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: card_invoices.financial_entry_id aponta para financial_entries de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_card_invoices_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_card_invoices_bu` BEFORE UPDATE ON `card_invoices` FOR EACH ROW BEGIN
IF NEW.`card_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `corporate_cards` p0 WHERE p0.`id` = NEW.`card_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `corporate_cards` x WHERE x.`id` = NEW.`card_id`) <> (SELECT p0.tenant_id FROM `corporate_cards` p0 WHERE p0.`id` = NEW.`card_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: card_invoices.card_id aponta para corporate_cards de outra empresa';
END IF;
IF NEW.`financial_entry_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `corporate_cards` p0 WHERE p0.`id` = NEW.`card_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `financial_entries` x WHERE x.`id` = NEW.`financial_entry_id`) <> (SELECT p0.tenant_id FROM `corporate_cards` p0 WHERE p0.`id` = NEW.`card_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: card_invoices.financial_entry_id aponta para financial_entries de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_marketing_lead_score_history_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_marketing_lead_score_history_bi` BEFORE INSERT ON `marketing_lead_score_history` FOR EACH ROW BEGIN
IF NEW.`lead_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `marketing_leads` x WHERE x.`id` = NEW.`lead_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: marketing_lead_score_history.lead_id aponta para marketing_leads de outra empresa';
END IF;
IF NEW.`rule_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `marketing_scoring_rules` x WHERE x.`id` = NEW.`rule_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: marketing_lead_score_history.rule_id aponta para marketing_scoring_rules de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_marketing_lead_score_history_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_marketing_lead_score_history_bu` BEFORE UPDATE ON `marketing_lead_score_history` FOR EACH ROW BEGIN
IF NEW.`lead_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `marketing_leads` x WHERE x.`id` = NEW.`lead_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: marketing_lead_score_history.lead_id aponta para marketing_leads de outra empresa';
END IF;
IF NEW.`rule_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `marketing_scoring_rules` x WHERE x.`id` = NEW.`rule_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: marketing_lead_score_history.rule_id aponta para marketing_scoring_rules de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_investments_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_investments_bi` BEFORE INSERT ON `investments` FOR EACH ROW BEGIN
IF NEW.`bank_account_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `bank_accounts` x WHERE x.`id` = NEW.`bank_account_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: investments.bank_account_id aponta para bank_accounts de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_investments_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_investments_bu` BEFORE UPDATE ON `investments` FOR EACH ROW BEGIN
IF NEW.`bank_account_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `bank_accounts` x WHERE x.`id` = NEW.`bank_account_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: investments.bank_account_id aponta para bank_accounts de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_marketing_ab_variants_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_marketing_ab_variants_bi` BEFORE INSERT ON `marketing_ab_variants` FOR EACH ROW BEGIN
IF NEW.`ab_test_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `marketing_ab_tests` p0 WHERE p0.`id` = NEW.`ab_test_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `marketing_ab_tests` x WHERE x.`id` = NEW.`ab_test_id`) <> (SELECT p0.tenant_id FROM `marketing_ab_tests` p0 WHERE p0.`id` = NEW.`ab_test_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: marketing_ab_variants.ab_test_id aponta para marketing_ab_tests de outra empresa';
END IF;
IF NEW.`automation_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `marketing_ab_tests` p0 WHERE p0.`id` = NEW.`ab_test_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `automations` x WHERE x.`id` = NEW.`automation_id`) <> (SELECT p0.tenant_id FROM `marketing_ab_tests` p0 WHERE p0.`id` = NEW.`ab_test_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: marketing_ab_variants.automation_id aponta para automations de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_marketing_ab_variants_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_marketing_ab_variants_bu` BEFORE UPDATE ON `marketing_ab_variants` FOR EACH ROW BEGIN
IF NEW.`ab_test_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `marketing_ab_tests` p0 WHERE p0.`id` = NEW.`ab_test_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `marketing_ab_tests` x WHERE x.`id` = NEW.`ab_test_id`) <> (SELECT p0.tenant_id FROM `marketing_ab_tests` p0 WHERE p0.`id` = NEW.`ab_test_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: marketing_ab_variants.ab_test_id aponta para marketing_ab_tests de outra empresa';
END IF;
IF NEW.`automation_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `marketing_ab_tests` p0 WHERE p0.`id` = NEW.`ab_test_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `automations` x WHERE x.`id` = NEW.`automation_id`) <> (SELECT p0.tenant_id FROM `marketing_ab_tests` p0 WHERE p0.`id` = NEW.`ab_test_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: marketing_ab_variants.automation_id aponta para automations de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_financial_documents_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_financial_documents_bi` BEFORE INSERT ON `financial_documents` FOR EACH ROW BEGIN
IF NEW.`uploaded_by` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `users` x WHERE x.`id` = NEW.`uploaded_by`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: financial_documents.uploaded_by aponta para users de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_financial_documents_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_financial_documents_bu` BEFORE UPDATE ON `financial_documents` FOR EACH ROW BEGIN
IF NEW.`uploaded_by` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `users` x WHERE x.`id` = NEW.`uploaded_by`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: financial_documents.uploaded_by aponta para users de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_accounting_entries_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_accounting_entries_bi` BEFORE INSERT ON `accounting_entries` FOR EACH ROW BEGIN
IF NEW.`usuario_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `users` x WHERE x.`id` = NEW.`usuario_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: accounting_entries.usuario_id aponta para users de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_accounting_entries_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_accounting_entries_bu` BEFORE UPDATE ON `accounting_entries` FOR EACH ROW BEGIN
IF NEW.`usuario_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `users` x WHERE x.`id` = NEW.`usuario_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: accounting_entries.usuario_id aponta para users de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_sac_tickets_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_sac_tickets_bi` BEFORE INSERT ON `sac_tickets` FOR EACH ROW BEGIN
IF NEW.`customer_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `customers` x WHERE x.`id` = NEW.`customer_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: sac_tickets.customer_id aponta para customers de outra empresa';
END IF;
IF NEW.`order_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `orders` x WHERE x.`id` = NEW.`order_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: sac_tickets.order_id aponta para orders de outra empresa';
END IF;
IF NEW.`responsavel_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `users` x WHERE x.`id` = NEW.`responsavel_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: sac_tickets.responsavel_id aponta para users de outra empresa';
END IF;
IF NEW.`queue_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `sac_queues` x WHERE x.`id` = NEW.`queue_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: sac_tickets.queue_id aponta para sac_queues de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_sac_tickets_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_sac_tickets_bu` BEFORE UPDATE ON `sac_tickets` FOR EACH ROW BEGIN
IF NEW.`customer_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `customers` x WHERE x.`id` = NEW.`customer_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: sac_tickets.customer_id aponta para customers de outra empresa';
END IF;
IF NEW.`order_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `orders` x WHERE x.`id` = NEW.`order_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: sac_tickets.order_id aponta para orders de outra empresa';
END IF;
IF NEW.`responsavel_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `users` x WHERE x.`id` = NEW.`responsavel_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: sac_tickets.responsavel_id aponta para users de outra empresa';
END IF;
IF NEW.`queue_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `sac_queues` x WHERE x.`id` = NEW.`queue_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: sac_tickets.queue_id aponta para sac_queues de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_marketing_ab_assignments_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_marketing_ab_assignments_bi` BEFORE INSERT ON `marketing_ab_assignments` FOR EACH ROW BEGIN
IF NEW.`ab_test_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `marketing_ab_tests` p0 WHERE p0.`id` = NEW.`ab_test_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `marketing_ab_tests` x WHERE x.`id` = NEW.`ab_test_id`) <> (SELECT p0.tenant_id FROM `marketing_ab_tests` p0 WHERE p0.`id` = NEW.`ab_test_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: marketing_ab_assignments.ab_test_id aponta para marketing_ab_tests de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_marketing_ab_assignments_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_marketing_ab_assignments_bu` BEFORE UPDATE ON `marketing_ab_assignments` FOR EACH ROW BEGIN
IF NEW.`ab_test_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `marketing_ab_tests` p0 WHERE p0.`id` = NEW.`ab_test_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `marketing_ab_tests` x WHERE x.`id` = NEW.`ab_test_id`) <> (SELECT p0.tenant_id FROM `marketing_ab_tests` p0 WHERE p0.`id` = NEW.`ab_test_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: marketing_ab_assignments.ab_test_id aponta para marketing_ab_tests de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_sac_ticket_historico_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_sac_ticket_historico_bi` BEFORE INSERT ON `sac_ticket_historico` FOR EACH ROW BEGIN
IF NEW.`ticket_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `sac_tickets` p0 WHERE p0.`id` = NEW.`ticket_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `sac_tickets` x WHERE x.`id` = NEW.`ticket_id`) <> (SELECT p0.tenant_id FROM `sac_tickets` p0 WHERE p0.`id` = NEW.`ticket_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: sac_ticket_historico.ticket_id aponta para sac_tickets de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_sac_ticket_historico_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_sac_ticket_historico_bu` BEFORE UPDATE ON `sac_ticket_historico` FOR EACH ROW BEGIN
IF NEW.`ticket_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `sac_tickets` p0 WHERE p0.`id` = NEW.`ticket_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `sac_tickets` x WHERE x.`id` = NEW.`ticket_id`) <> (SELECT p0.tenant_id FROM `sac_tickets` p0 WHERE p0.`id` = NEW.`ticket_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: sac_ticket_historico.ticket_id aponta para sac_tickets de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_sac_ratings_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_sac_ratings_bi` BEFORE INSERT ON `sac_ratings` FOR EACH ROW BEGIN
IF NEW.`ticket_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `sac_tickets` x WHERE x.`id` = NEW.`ticket_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: sac_ratings.ticket_id aponta para sac_tickets de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_sac_ratings_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_sac_ratings_bu` BEFORE UPDATE ON `sac_ratings` FOR EACH ROW BEGIN
IF NEW.`ticket_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `sac_tickets` x WHERE x.`id` = NEW.`ticket_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: sac_ratings.ticket_id aponta para sac_tickets de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_marketing_lead_events_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_marketing_lead_events_bi` BEFORE INSERT ON `marketing_lead_events` FOR EACH ROW BEGIN
IF NEW.`lead_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `marketing_leads` x WHERE x.`id` = NEW.`lead_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: marketing_lead_events.lead_id aponta para marketing_leads de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_marketing_lead_events_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_marketing_lead_events_bu` BEFORE UPDATE ON `marketing_lead_events` FOR EACH ROW BEGIN
IF NEW.`lead_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `marketing_leads` x WHERE x.`id` = NEW.`lead_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: marketing_lead_events.lead_id aponta para marketing_leads de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_marketing_landing_pages_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_marketing_landing_pages_bi` BEFORE INSERT ON `marketing_landing_pages` FOR EACH ROW BEGIN
IF NEW.`form_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `marketing_forms` x WHERE x.`id` = NEW.`form_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: marketing_landing_pages.form_id aponta para marketing_forms de outra empresa';
END IF;
IF NEW.`campaign_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `marketing_campaigns` x WHERE x.`id` = NEW.`campaign_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: marketing_landing_pages.campaign_id aponta para marketing_campaigns de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_marketing_landing_pages_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_marketing_landing_pages_bu` BEFORE UPDATE ON `marketing_landing_pages` FOR EACH ROW BEGIN
IF NEW.`form_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `marketing_forms` x WHERE x.`id` = NEW.`form_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: marketing_landing_pages.form_id aponta para marketing_forms de outra empresa';
END IF;
IF NEW.`campaign_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `marketing_campaigns` x WHERE x.`id` = NEW.`campaign_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: marketing_landing_pages.campaign_id aponta para marketing_campaigns de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_automation_nodes_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_automation_nodes_bi` BEFORE INSERT ON `automation_nodes` FOR EACH ROW BEGIN
IF NEW.`automation_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `automations` p0 WHERE p0.`id` = NEW.`automation_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `automations` x WHERE x.`id` = NEW.`automation_id`) <> (SELECT p0.tenant_id FROM `automations` p0 WHERE p0.`id` = NEW.`automation_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: automation_nodes.automation_id aponta para automations de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_automation_nodes_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_automation_nodes_bu` BEFORE UPDATE ON `automation_nodes` FOR EACH ROW BEGIN
IF NEW.`automation_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `automations` p0 WHERE p0.`id` = NEW.`automation_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `automations` x WHERE x.`id` = NEW.`automation_id`) <> (SELECT p0.tenant_id FROM `automations` p0 WHERE p0.`id` = NEW.`automation_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: automation_nodes.automation_id aponta para automations de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_logistics_transfers_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_logistics_transfers_bi` BEFORE INSERT ON `logistics_transfers` FOR EACH ROW BEGIN
IF NEW.`product_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `products` x WHERE x.`id` = NEW.`product_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: logistics_transfers.product_id aponta para products de outra empresa';
END IF;
IF NEW.`warehouse_origem_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `logistics_warehouses` x WHERE x.`id` = NEW.`warehouse_origem_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: logistics_transfers.warehouse_origem_id aponta para logistics_warehouses de outra empresa';
END IF;
IF NEW.`warehouse_destino_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `logistics_warehouses` x WHERE x.`id` = NEW.`warehouse_destino_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: logistics_transfers.warehouse_destino_id aponta para logistics_warehouses de outra empresa';
END IF;
IF NEW.`responsavel_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `users` x WHERE x.`id` = NEW.`responsavel_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: logistics_transfers.responsavel_id aponta para users de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_logistics_transfers_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_logistics_transfers_bu` BEFORE UPDATE ON `logistics_transfers` FOR EACH ROW BEGIN
IF NEW.`product_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `products` x WHERE x.`id` = NEW.`product_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: logistics_transfers.product_id aponta para products de outra empresa';
END IF;
IF NEW.`warehouse_origem_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `logistics_warehouses` x WHERE x.`id` = NEW.`warehouse_origem_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: logistics_transfers.warehouse_origem_id aponta para logistics_warehouses de outra empresa';
END IF;
IF NEW.`warehouse_destino_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `logistics_warehouses` x WHERE x.`id` = NEW.`warehouse_destino_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: logistics_transfers.warehouse_destino_id aponta para logistics_warehouses de outra empresa';
END IF;
IF NEW.`responsavel_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `users` x WHERE x.`id` = NEW.`responsavel_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: logistics_transfers.responsavel_id aponta para users de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_financial_entries_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_financial_entries_bi` BEFORE INSERT ON `financial_entries` FOR EACH ROW BEGIN
IF NEW.`aprovado_por` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `users` x WHERE x.`id` = NEW.`aprovado_por`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: financial_entries.aprovado_por aponta para users de outra empresa';
END IF;
IF NEW.`cost_center_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `cost_centers` x WHERE x.`id` = NEW.`cost_center_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: financial_entries.cost_center_id aponta para cost_centers de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_financial_entries_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_financial_entries_bu` BEFORE UPDATE ON `financial_entries` FOR EACH ROW BEGIN
IF NEW.`aprovado_por` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `users` x WHERE x.`id` = NEW.`aprovado_por`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: financial_entries.aprovado_por aponta para users de outra empresa';
END IF;
IF NEW.`cost_center_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `cost_centers` x WHERE x.`id` = NEW.`cost_center_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: financial_entries.cost_center_id aponta para cost_centers de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_marketing_form_submissions_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_marketing_form_submissions_bi` BEFORE INSERT ON `marketing_form_submissions` FOR EACH ROW BEGIN
IF NEW.`form_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `marketing_forms` x WHERE x.`id` = NEW.`form_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: marketing_form_submissions.form_id aponta para marketing_forms de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_marketing_form_submissions_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_marketing_form_submissions_bu` BEFORE UPDATE ON `marketing_form_submissions` FOR EACH ROW BEGIN
IF NEW.`form_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `marketing_forms` x WHERE x.`id` = NEW.`form_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: marketing_form_submissions.form_id aponta para marketing_forms de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_fiscal_documents_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_fiscal_documents_bi` BEFORE INSERT ON `fiscal_documents` FOR EACH ROW BEGIN
IF NEW.`customer_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `customers` x WHERE x.`id` = NEW.`customer_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: fiscal_documents.customer_id aponta para customers de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_fiscal_documents_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_fiscal_documents_bu` BEFORE UPDATE ON `fiscal_documents` FOR EACH ROW BEGIN
IF NEW.`customer_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `customers` x WHERE x.`id` = NEW.`customer_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: fiscal_documents.customer_id aponta para customers de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_sac_messages_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_sac_messages_bi` BEFORE INSERT ON `sac_messages` FOR EACH ROW BEGIN
IF NEW.`ticket_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `sac_tickets` p0 WHERE p0.`id` = NEW.`ticket_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `sac_tickets` x WHERE x.`id` = NEW.`ticket_id`) <> (SELECT p0.tenant_id FROM `sac_tickets` p0 WHERE p0.`id` = NEW.`ticket_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: sac_messages.ticket_id aponta para sac_tickets de outra empresa';
END IF;
IF NEW.`remetente_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `sac_tickets` p0 WHERE p0.`id` = NEW.`ticket_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `users` x WHERE x.`id` = NEW.`remetente_id`) <> (SELECT p0.tenant_id FROM `sac_tickets` p0 WHERE p0.`id` = NEW.`ticket_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: sac_messages.remetente_id aponta para users de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_sac_messages_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_sac_messages_bu` BEFORE UPDATE ON `sac_messages` FOR EACH ROW BEGIN
IF NEW.`ticket_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `sac_tickets` p0 WHERE p0.`id` = NEW.`ticket_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `sac_tickets` x WHERE x.`id` = NEW.`ticket_id`) <> (SELECT p0.tenant_id FROM `sac_tickets` p0 WHERE p0.`id` = NEW.`ticket_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: sac_messages.ticket_id aponta para sac_tickets de outra empresa';
END IF;
IF NEW.`remetente_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `sac_tickets` p0 WHERE p0.`id` = NEW.`ticket_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `users` x WHERE x.`id` = NEW.`remetente_id`) <> (SELECT p0.tenant_id FROM `sac_tickets` p0 WHERE p0.`id` = NEW.`ticket_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: sac_messages.remetente_id aponta para users de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_order_financial_breakdown_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_order_financial_breakdown_bi` BEFORE INSERT ON `order_financial_breakdown` FOR EACH ROW BEGIN
IF NEW.`order_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `orders` x WHERE x.`id` = NEW.`order_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: order_financial_breakdown.order_id aponta para orders de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_order_financial_breakdown_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_order_financial_breakdown_bu` BEFORE UPDATE ON `order_financial_breakdown` FOR EACH ROW BEGIN
IF NEW.`order_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `orders` x WHERE x.`id` = NEW.`order_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: order_financial_breakdown.order_id aponta para orders de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_stores_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_stores_bi` BEFORE INSERT ON `stores` FOR EACH ROW BEGIN
IF NEW.`sales_channel_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `sales_channels` x WHERE x.`id` = NEW.`sales_channel_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: stores.sales_channel_id aponta para sales_channels de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_stores_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_stores_bu` BEFORE UPDATE ON `stores` FOR EACH ROW BEGIN
IF NEW.`sales_channel_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `sales_channels` x WHERE x.`id` = NEW.`sales_channel_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: stores.sales_channel_id aponta para sales_channels de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_compras_pedidos_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_compras_pedidos_bi` BEFORE INSERT ON `compras_pedidos` FOR EACH ROW BEGIN
IF NEW.`fornecedor_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `compras_fornecedores` x WHERE x.`id` = NEW.`fornecedor_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: compras_pedidos.fornecedor_id aponta para compras_fornecedores de outra empresa';
END IF;
IF NEW.`created_by` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `users` x WHERE x.`id` = NEW.`created_by`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: compras_pedidos.created_by aponta para users de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_compras_pedidos_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_compras_pedidos_bu` BEFORE UPDATE ON `compras_pedidos` FOR EACH ROW BEGIN
IF NEW.`fornecedor_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `compras_fornecedores` x WHERE x.`id` = NEW.`fornecedor_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: compras_pedidos.fornecedor_id aponta para compras_fornecedores de outra empresa';
END IF;
IF NEW.`created_by` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `users` x WHERE x.`id` = NEW.`created_by`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: compras_pedidos.created_by aponta para users de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_marketing_forms_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_marketing_forms_bi` BEFORE INSERT ON `marketing_forms` FOR EACH ROW BEGIN
IF NEW.`campaign_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `marketing_campaigns` x WHERE x.`id` = NEW.`campaign_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: marketing_forms.campaign_id aponta para marketing_campaigns de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_marketing_forms_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_marketing_forms_bu` BEFORE UPDATE ON `marketing_forms` FOR EACH ROW BEGIN
IF NEW.`campaign_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `marketing_campaigns` x WHERE x.`id` = NEW.`campaign_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: marketing_forms.campaign_id aponta para marketing_campaigns de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_bank_transfers_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_bank_transfers_bi` BEFORE INSERT ON `bank_transfers` FOR EACH ROW BEGIN
IF NEW.`conta_origem_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `bank_accounts` x WHERE x.`id` = NEW.`conta_origem_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: bank_transfers.conta_origem_id aponta para bank_accounts de outra empresa';
END IF;
IF NEW.`conta_destino_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `bank_accounts` x WHERE x.`id` = NEW.`conta_destino_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: bank_transfers.conta_destino_id aponta para bank_accounts de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_bank_transfers_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_bank_transfers_bu` BEFORE UPDATE ON `bank_transfers` FOR EACH ROW BEGIN
IF NEW.`conta_origem_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `bank_accounts` x WHERE x.`id` = NEW.`conta_origem_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: bank_transfers.conta_origem_id aponta para bank_accounts de outra empresa';
END IF;
IF NEW.`conta_destino_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `bank_accounts` x WHERE x.`id` = NEW.`conta_destino_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: bank_transfers.conta_destino_id aponta para bank_accounts de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_card_transactions_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_card_transactions_bi` BEFORE INSERT ON `card_transactions` FOR EACH ROW BEGIN
IF NEW.`card_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `corporate_cards` x WHERE x.`id` = NEW.`card_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: card_transactions.card_id aponta para corporate_cards de outra empresa';
END IF;
IF NEW.`cost_center_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `cost_centers` x WHERE x.`id` = NEW.`cost_center_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: card_transactions.cost_center_id aponta para cost_centers de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_card_transactions_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_card_transactions_bu` BEFORE UPDATE ON `card_transactions` FOR EACH ROW BEGIN
IF NEW.`card_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `corporate_cards` x WHERE x.`id` = NEW.`card_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: card_transactions.card_id aponta para corporate_cards de outra empresa';
END IF;
IF NEW.`cost_center_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `cost_centers` x WHERE x.`id` = NEW.`cost_center_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: card_transactions.cost_center_id aponta para cost_centers de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_budgets_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_budgets_bi` BEFORE INSERT ON `budgets` FOR EACH ROW BEGIN
IF NEW.`cost_center_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `cost_centers` x WHERE x.`id` = NEW.`cost_center_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: budgets.cost_center_id aponta para cost_centers de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_budgets_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_budgets_bu` BEFORE UPDATE ON `budgets` FOR EACH ROW BEGIN
IF NEW.`cost_center_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `cost_centers` x WHERE x.`id` = NEW.`cost_center_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: budgets.cost_center_id aponta para cost_centers de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_fiscal_calculos_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_fiscal_calculos_bi` BEFORE INSERT ON `fiscal_calculos` FOR EACH ROW BEGIN
IF NEW.`financial_entry_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `financial_entries` x WHERE x.`id` = NEW.`financial_entry_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: fiscal_calculos.financial_entry_id aponta para financial_entries de outra empresa';
END IF;
IF NEW.`obrigacao_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `fiscal_obligations` x WHERE x.`id` = NEW.`obrigacao_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: fiscal_calculos.obrigacao_id aponta para fiscal_obligations de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_fiscal_calculos_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_fiscal_calculos_bu` BEFORE UPDATE ON `fiscal_calculos` FOR EACH ROW BEGIN
IF NEW.`financial_entry_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `financial_entries` x WHERE x.`id` = NEW.`financial_entry_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: fiscal_calculos.financial_entry_id aponta para financial_entries de outra empresa';
END IF;
IF NEW.`obrigacao_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `fiscal_obligations` x WHERE x.`id` = NEW.`obrigacao_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: fiscal_calculos.obrigacao_id aponta para fiscal_obligations de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_chart_of_accounts_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_chart_of_accounts_bi` BEFORE INSERT ON `chart_of_accounts` FOR EACH ROW BEGIN
IF NEW.`conta_pai_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `chart_of_accounts` x WHERE x.`id` = NEW.`conta_pai_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: chart_of_accounts.conta_pai_id aponta para chart_of_accounts de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_chart_of_accounts_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_chart_of_accounts_bu` BEFORE UPDATE ON `chart_of_accounts` FOR EACH ROW BEGIN
IF NEW.`conta_pai_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `chart_of_accounts` x WHERE x.`id` = NEW.`conta_pai_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: chart_of_accounts.conta_pai_id aponta para chart_of_accounts de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_sac_queues_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_sac_queues_bi` BEFORE INSERT ON `sac_queues` FOR EACH ROW BEGIN
IF NEW.`team_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `sac_teams` x WHERE x.`id` = NEW.`team_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: sac_queues.team_id aponta para sac_teams de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_sac_queues_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_sac_queues_bu` BEFORE UPDATE ON `sac_queues` FOR EACH ROW BEGIN
IF NEW.`team_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `sac_teams` x WHERE x.`id` = NEW.`team_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: sac_queues.team_id aponta para sac_teams de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_logistics_stock_by_warehouse_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_logistics_stock_by_warehouse_bi` BEFORE INSERT ON `logistics_stock_by_warehouse` FOR EACH ROW BEGIN
IF NEW.`product_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `products` x WHERE x.`id` = NEW.`product_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: logistics_stock_by_warehouse.product_id aponta para products de outra empresa';
END IF;
IF NEW.`warehouse_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `logistics_warehouses` x WHERE x.`id` = NEW.`warehouse_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: logistics_stock_by_warehouse.warehouse_id aponta para logistics_warehouses de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_logistics_stock_by_warehouse_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_logistics_stock_by_warehouse_bu` BEFORE UPDATE ON `logistics_stock_by_warehouse` FOR EACH ROW BEGIN
IF NEW.`product_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `products` x WHERE x.`id` = NEW.`product_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: logistics_stock_by_warehouse.product_id aponta para products de outra empresa';
END IF;
IF NEW.`warehouse_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `logistics_warehouses` x WHERE x.`id` = NEW.`warehouse_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: logistics_stock_by_warehouse.warehouse_id aponta para logistics_warehouses de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_crm_interactions_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_crm_interactions_bi` BEFORE INSERT ON `crm_interactions` FOR EACH ROW BEGIN
IF NEW.`customer_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `customers` x WHERE x.`id` = NEW.`customer_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: crm_interactions.customer_id aponta para customers de outra empresa';
END IF;
IF NEW.`deal_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `crm_deals` x WHERE x.`id` = NEW.`deal_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: crm_interactions.deal_id aponta para crm_deals de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_crm_interactions_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_crm_interactions_bu` BEFORE UPDATE ON `crm_interactions` FOR EACH ROW BEGIN
IF NEW.`customer_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `customers` x WHERE x.`id` = NEW.`customer_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: crm_interactions.customer_id aponta para customers de outra empresa';
END IF;
IF NEW.`deal_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `crm_deals` x WHERE x.`id` = NEW.`deal_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: crm_interactions.deal_id aponta para crm_deals de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_orders_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_orders_bi` BEFORE INSERT ON `orders` FOR EACH ROW BEGIN
IF NEW.`customer_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `customers` x WHERE x.`id` = NEW.`customer_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: orders.customer_id aponta para customers de outra empresa';
END IF;
IF NEW.`sales_channel_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `sales_channels` x WHERE x.`id` = NEW.`sales_channel_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: orders.sales_channel_id aponta para sales_channels de outra empresa';
END IF;
IF NEW.`store_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `stores` x WHERE x.`id` = NEW.`store_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: orders.store_id aponta para stores de outra empresa';
END IF;
IF NEW.`vendedor_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `users` x WHERE x.`id` = NEW.`vendedor_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: orders.vendedor_id aponta para users de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_orders_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_orders_bu` BEFORE UPDATE ON `orders` FOR EACH ROW BEGIN
IF NEW.`customer_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `customers` x WHERE x.`id` = NEW.`customer_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: orders.customer_id aponta para customers de outra empresa';
END IF;
IF NEW.`sales_channel_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `sales_channels` x WHERE x.`id` = NEW.`sales_channel_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: orders.sales_channel_id aponta para sales_channels de outra empresa';
END IF;
IF NEW.`store_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `stores` x WHERE x.`id` = NEW.`store_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: orders.store_id aponta para stores de outra empresa';
END IF;
IF NEW.`vendedor_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `users` x WHERE x.`id` = NEW.`vendedor_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: orders.vendedor_id aponta para users de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_automation_logs_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_automation_logs_bi` BEFORE INSERT ON `automation_logs` FOR EACH ROW BEGIN
IF NEW.`execution_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `automation_executions` p0 WHERE p0.`id` = NEW.`execution_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `automation_executions` x WHERE x.`id` = NEW.`execution_id`) <> (SELECT p0.tenant_id FROM `automation_executions` p0 WHERE p0.`id` = NEW.`execution_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: automation_logs.execution_id aponta para automation_executions de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_automation_logs_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_automation_logs_bu` BEFORE UPDATE ON `automation_logs` FOR EACH ROW BEGIN
IF NEW.`execution_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `automation_executions` p0 WHERE p0.`id` = NEW.`execution_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `automation_executions` x WHERE x.`id` = NEW.`execution_id`) <> (SELECT p0.tenant_id FROM `automation_executions` p0 WHERE p0.`id` = NEW.`execution_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: automation_logs.execution_id aponta para automation_executions de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_compras_cotacao_fornecedores_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_compras_cotacao_fornecedores_bi` BEFORE INSERT ON `compras_cotacao_fornecedores` FOR EACH ROW BEGIN
IF NEW.`cotacao_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `compras_cotacoes` p0 WHERE p0.`id` = NEW.`cotacao_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `compras_cotacoes` x WHERE x.`id` = NEW.`cotacao_id`) <> (SELECT p0.tenant_id FROM `compras_cotacoes` p0 WHERE p0.`id` = NEW.`cotacao_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: compras_cotacao_fornecedores.cotacao_id aponta para compras_cotacoes de outra empresa';
END IF;
IF NEW.`fornecedor_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `compras_cotacoes` p0 WHERE p0.`id` = NEW.`cotacao_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `compras_fornecedores` x WHERE x.`id` = NEW.`fornecedor_id`) <> (SELECT p0.tenant_id FROM `compras_cotacoes` p0 WHERE p0.`id` = NEW.`cotacao_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: compras_cotacao_fornecedores.fornecedor_id aponta para compras_fornecedores de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_compras_cotacao_fornecedores_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_compras_cotacao_fornecedores_bu` BEFORE UPDATE ON `compras_cotacao_fornecedores` FOR EACH ROW BEGIN
IF NEW.`cotacao_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `compras_cotacoes` p0 WHERE p0.`id` = NEW.`cotacao_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `compras_cotacoes` x WHERE x.`id` = NEW.`cotacao_id`) <> (SELECT p0.tenant_id FROM `compras_cotacoes` p0 WHERE p0.`id` = NEW.`cotacao_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: compras_cotacao_fornecedores.cotacao_id aponta para compras_cotacoes de outra empresa';
END IF;
IF NEW.`fornecedor_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `compras_cotacoes` p0 WHERE p0.`id` = NEW.`cotacao_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `compras_fornecedores` x WHERE x.`id` = NEW.`fornecedor_id`) <> (SELECT p0.tenant_id FROM `compras_cotacoes` p0 WHERE p0.`id` = NEW.`cotacao_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: compras_cotacao_fornecedores.fornecedor_id aponta para compras_fornecedores de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_compras_itens_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_compras_itens_bi` BEFORE INSERT ON `compras_itens` FOR EACH ROW BEGIN
IF NEW.`pedido_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `compras_pedidos` p0 WHERE p0.`id` = NEW.`pedido_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `compras_pedidos` x WHERE x.`id` = NEW.`pedido_id`) <> (SELECT p0.tenant_id FROM `compras_pedidos` p0 WHERE p0.`id` = NEW.`pedido_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: compras_itens.pedido_id aponta para compras_pedidos de outra empresa';
END IF;
IF NEW.`product_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `compras_pedidos` p0 WHERE p0.`id` = NEW.`pedido_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `products` x WHERE x.`id` = NEW.`product_id`) <> (SELECT p0.tenant_id FROM `compras_pedidos` p0 WHERE p0.`id` = NEW.`pedido_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: compras_itens.product_id aponta para products de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_compras_itens_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_compras_itens_bu` BEFORE UPDATE ON `compras_itens` FOR EACH ROW BEGIN
IF NEW.`pedido_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `compras_pedidos` p0 WHERE p0.`id` = NEW.`pedido_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `compras_pedidos` x WHERE x.`id` = NEW.`pedido_id`) <> (SELECT p0.tenant_id FROM `compras_pedidos` p0 WHERE p0.`id` = NEW.`pedido_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: compras_itens.pedido_id aponta para compras_pedidos de outra empresa';
END IF;
IF NEW.`product_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `compras_pedidos` p0 WHERE p0.`id` = NEW.`pedido_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `products` x WHERE x.`id` = NEW.`product_id`) <> (SELECT p0.tenant_id FROM `compras_pedidos` p0 WHERE p0.`id` = NEW.`pedido_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: compras_itens.product_id aponta para products de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_marketing_conversions_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_marketing_conversions_bi` BEFORE INSERT ON `marketing_conversions` FOR EACH ROW BEGIN
IF NEW.`campaign_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `marketing_campaigns` x WHERE x.`id` = NEW.`campaign_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: marketing_conversions.campaign_id aponta para marketing_campaigns de outra empresa';
END IF;
IF NEW.`order_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `orders` x WHERE x.`id` = NEW.`order_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: marketing_conversions.order_id aponta para orders de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_marketing_conversions_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_marketing_conversions_bu` BEFORE UPDATE ON `marketing_conversions` FOR EACH ROW BEGIN
IF NEW.`campaign_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `marketing_campaigns` x WHERE x.`id` = NEW.`campaign_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: marketing_conversions.campaign_id aponta para marketing_campaigns de outra empresa';
END IF;
IF NEW.`order_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `orders` x WHERE x.`id` = NEW.`order_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: marketing_conversions.order_id aponta para orders de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_contract_generated_entries_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_contract_generated_entries_bi` BEFORE INSERT ON `contract_generated_entries` FOR EACH ROW BEGIN
IF NEW.`contract_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `contracts` p0 WHERE p0.`id` = NEW.`contract_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `contracts` x WHERE x.`id` = NEW.`contract_id`) <> (SELECT p0.tenant_id FROM `contracts` p0 WHERE p0.`id` = NEW.`contract_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: contract_generated_entries.contract_id aponta para contracts de outra empresa';
END IF;
IF NEW.`financial_entry_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `contracts` p0 WHERE p0.`id` = NEW.`contract_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `financial_entries` x WHERE x.`id` = NEW.`financial_entry_id`) <> (SELECT p0.tenant_id FROM `contracts` p0 WHERE p0.`id` = NEW.`contract_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: contract_generated_entries.financial_entry_id aponta para financial_entries de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_contract_generated_entries_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_contract_generated_entries_bu` BEFORE UPDATE ON `contract_generated_entries` FOR EACH ROW BEGIN
IF NEW.`contract_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `contracts` p0 WHERE p0.`id` = NEW.`contract_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `contracts` x WHERE x.`id` = NEW.`contract_id`) <> (SELECT p0.tenant_id FROM `contracts` p0 WHERE p0.`id` = NEW.`contract_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: contract_generated_entries.contract_id aponta para contracts de outra empresa';
END IF;
IF NEW.`financial_entry_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `contracts` p0 WHERE p0.`id` = NEW.`contract_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `financial_entries` x WHERE x.`id` = NEW.`financial_entry_id`) <> (SELECT p0.tenant_id FROM `contracts` p0 WHERE p0.`id` = NEW.`contract_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: contract_generated_entries.financial_entry_id aponta para financial_entries de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_order_items_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_order_items_bi` BEFORE INSERT ON `order_items` FOR EACH ROW BEGIN
IF NEW.`order_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `orders` p0 WHERE p0.`id` = NEW.`order_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `orders` x WHERE x.`id` = NEW.`order_id`) <> (SELECT p0.tenant_id FROM `orders` p0 WHERE p0.`id` = NEW.`order_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: order_items.order_id aponta para orders de outra empresa';
END IF;
IF NEW.`product_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `orders` p0 WHERE p0.`id` = NEW.`order_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `products` x WHERE x.`id` = NEW.`product_id`) <> (SELECT p0.tenant_id FROM `orders` p0 WHERE p0.`id` = NEW.`order_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: order_items.product_id aponta para products de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_order_items_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_order_items_bu` BEFORE UPDATE ON `order_items` FOR EACH ROW BEGIN
IF NEW.`order_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `orders` p0 WHERE p0.`id` = NEW.`order_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `orders` x WHERE x.`id` = NEW.`order_id`) <> (SELECT p0.tenant_id FROM `orders` p0 WHERE p0.`id` = NEW.`order_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: order_items.order_id aponta para orders de outra empresa';
END IF;
IF NEW.`product_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `orders` p0 WHERE p0.`id` = NEW.`order_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `products` x WHERE x.`id` = NEW.`product_id`) <> (SELECT p0.tenant_id FROM `orders` p0 WHERE p0.`id` = NEW.`order_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: order_items.product_id aponta para products de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_logistics_tracking_events_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_logistics_tracking_events_bi` BEFORE INSERT ON `logistics_tracking_events` FOR EACH ROW BEGIN
IF NEW.`shipment_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `logistics_shipments` x WHERE x.`id` = NEW.`shipment_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: logistics_tracking_events.shipment_id aponta para logistics_shipments de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_logistics_tracking_events_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_logistics_tracking_events_bu` BEFORE UPDATE ON `logistics_tracking_events` FOR EACH ROW BEGIN
IF NEW.`shipment_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `logistics_shipments` x WHERE x.`id` = NEW.`shipment_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: logistics_tracking_events.shipment_id aponta para logistics_shipments de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_marketing_ab_tests_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_marketing_ab_tests_bi` BEFORE INSERT ON `marketing_ab_tests` FOR EACH ROW BEGIN
IF NEW.`segment_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `marketing_segments` x WHERE x.`id` = NEW.`segment_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: marketing_ab_tests.segment_id aponta para marketing_segments de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_marketing_ab_tests_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_marketing_ab_tests_bu` BEFORE UPDATE ON `marketing_ab_tests` FOR EACH ROW BEGIN
IF NEW.`segment_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `marketing_segments` x WHERE x.`id` = NEW.`segment_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: marketing_ab_tests.segment_id aponta para marketing_segments de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_bank_accounts_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_bank_accounts_bi` BEFORE INSERT ON `bank_accounts` FOR EACH ROW BEGIN
IF NEW.`conta_contabil_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `chart_of_accounts` x WHERE x.`id` = NEW.`conta_contabil_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: bank_accounts.conta_contabil_id aponta para chart_of_accounts de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_bank_accounts_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_bank_accounts_bu` BEFORE UPDATE ON `bank_accounts` FOR EACH ROW BEGIN
IF NEW.`conta_contabil_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `chart_of_accounts` x WHERE x.`id` = NEW.`conta_contabil_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: bank_accounts.conta_contabil_id aponta para chart_of_accounts de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_logistics_shipments_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_logistics_shipments_bi` BEFORE INSERT ON `logistics_shipments` FOR EACH ROW BEGIN
IF NEW.`order_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `orders` x WHERE x.`id` = NEW.`order_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: logistics_shipments.order_id aponta para orders de outra empresa';
END IF;
IF NEW.`warehouse_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `logistics_warehouses` x WHERE x.`id` = NEW.`warehouse_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: logistics_shipments.warehouse_id aponta para logistics_warehouses de outra empresa';
END IF;
IF NEW.`carrier_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `logistics_carriers` x WHERE x.`id` = NEW.`carrier_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: logistics_shipments.carrier_id aponta para logistics_carriers de outra empresa';
END IF;
IF NEW.`separacao_operador_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `users` x WHERE x.`id` = NEW.`separacao_operador_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: logistics_shipments.separacao_operador_id aponta para users de outra empresa';
END IF;
IF NEW.`embalagem_operador_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `users` x WHERE x.`id` = NEW.`embalagem_operador_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: logistics_shipments.embalagem_operador_id aponta para users de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_logistics_shipments_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_logistics_shipments_bu` BEFORE UPDATE ON `logistics_shipments` FOR EACH ROW BEGIN
IF NEW.`order_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `orders` x WHERE x.`id` = NEW.`order_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: logistics_shipments.order_id aponta para orders de outra empresa';
END IF;
IF NEW.`warehouse_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `logistics_warehouses` x WHERE x.`id` = NEW.`warehouse_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: logistics_shipments.warehouse_id aponta para logistics_warehouses de outra empresa';
END IF;
IF NEW.`carrier_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `logistics_carriers` x WHERE x.`id` = NEW.`carrier_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: logistics_shipments.carrier_id aponta para logistics_carriers de outra empresa';
END IF;
IF NEW.`separacao_operador_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `users` x WHERE x.`id` = NEW.`separacao_operador_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: logistics_shipments.separacao_operador_id aponta para users de outra empresa';
END IF;
IF NEW.`embalagem_operador_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `users` x WHERE x.`id` = NEW.`embalagem_operador_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: logistics_shipments.embalagem_operador_id aponta para users de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_marketing_link_clicks_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_marketing_link_clicks_bi` BEFORE INSERT ON `marketing_link_clicks` FOR EACH ROW BEGIN
IF NEW.`link_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `marketing_tracking_links` x WHERE x.`id` = NEW.`link_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: marketing_link_clicks.link_id aponta para marketing_tracking_links de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_marketing_link_clicks_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_marketing_link_clicks_bu` BEFORE UPDATE ON `marketing_link_clicks` FOR EACH ROW BEGIN
IF NEW.`link_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `marketing_tracking_links` x WHERE x.`id` = NEW.`link_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: marketing_link_clicks.link_id aponta para marketing_tracking_links de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_crm_deals_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_crm_deals_bi` BEFORE INSERT ON `crm_deals` FOR EACH ROW BEGIN
IF NEW.`customer_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `customers` x WHERE x.`id` = NEW.`customer_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: crm_deals.customer_id aponta para customers de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_crm_deals_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_crm_deals_bu` BEFORE UPDATE ON `crm_deals` FOR EACH ROW BEGIN
IF NEW.`customer_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `customers` x WHERE x.`id` = NEW.`customer_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: crm_deals.customer_id aponta para customers de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_financial_automation_rules_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_financial_automation_rules_bi` BEFORE INSERT ON `financial_automation_rules` FOR EACH ROW BEGIN
IF NEW.`condicao_cost_center_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `cost_centers` x WHERE x.`id` = NEW.`condicao_cost_center_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: financial_automation_rules.condicao_cost_center_id aponta para cost_centers de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_financial_automation_rules_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_financial_automation_rules_bu` BEFORE UPDATE ON `financial_automation_rules` FOR EACH ROW BEGIN
IF NEW.`condicao_cost_center_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `cost_centers` x WHERE x.`id` = NEW.`condicao_cost_center_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: financial_automation_rules.condicao_cost_center_id aponta para cost_centers de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_user_permissions_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_user_permissions_bi` BEFORE INSERT ON `user_permissions` FOR EACH ROW BEGIN
IF NEW.`user_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `users` p0 WHERE p0.`id` = NEW.`user_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `users` x WHERE x.`id` = NEW.`user_id`) <> (SELECT p0.tenant_id FROM `users` p0 WHERE p0.`id` = NEW.`user_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: user_permissions.user_id aponta para users de outra empresa';
END IF;
IF NEW.`concedido_por` IS NOT NULL AND (SELECT p0.tenant_id FROM `users` p0 WHERE p0.`id` = NEW.`user_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `users` x WHERE x.`id` = NEW.`concedido_por`) <> (SELECT p0.tenant_id FROM `users` p0 WHERE p0.`id` = NEW.`user_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: user_permissions.concedido_por aponta para users de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_user_permissions_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_user_permissions_bu` BEFORE UPDATE ON `user_permissions` FOR EACH ROW BEGIN
IF NEW.`user_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `users` p0 WHERE p0.`id` = NEW.`user_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `users` x WHERE x.`id` = NEW.`user_id`) <> (SELECT p0.tenant_id FROM `users` p0 WHERE p0.`id` = NEW.`user_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: user_permissions.user_id aponta para users de outra empresa';
END IF;
IF NEW.`concedido_por` IS NOT NULL AND (SELECT p0.tenant_id FROM `users` p0 WHERE p0.`id` = NEW.`user_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `users` x WHERE x.`id` = NEW.`concedido_por`) <> (SELECT p0.tenant_id FROM `users` p0 WHERE p0.`id` = NEW.`user_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: user_permissions.concedido_por aponta para users de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_contracts_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_contracts_bi` BEFORE INSERT ON `contracts` FOR EACH ROW BEGIN
IF NEW.`cost_center_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `cost_centers` x WHERE x.`id` = NEW.`cost_center_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: contracts.cost_center_id aponta para cost_centers de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_contracts_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_contracts_bu` BEFORE UPDATE ON `contracts` FOR EACH ROW BEGIN
IF NEW.`cost_center_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `cost_centers` x WHERE x.`id` = NEW.`cost_center_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: contracts.cost_center_id aponta para cost_centers de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_compras_cotacao_precos_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_compras_cotacao_precos_bi` BEFORE INSERT ON `compras_cotacao_precos` FOR EACH ROW BEGIN
IF NEW.`fornecedor_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `compras_fornecedores` p0 WHERE p0.`id` = NEW.`fornecedor_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `compras_fornecedores` x WHERE x.`id` = NEW.`fornecedor_id`) <> (SELECT p0.tenant_id FROM `compras_fornecedores` p0 WHERE p0.`id` = NEW.`fornecedor_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: compras_cotacao_precos.fornecedor_id aponta para compras_fornecedores de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_compras_cotacao_precos_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_compras_cotacao_precos_bu` BEFORE UPDATE ON `compras_cotacao_precos` FOR EACH ROW BEGIN
IF NEW.`fornecedor_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `compras_fornecedores` p0 WHERE p0.`id` = NEW.`fornecedor_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `compras_fornecedores` x WHERE x.`id` = NEW.`fornecedor_id`) <> (SELECT p0.tenant_id FROM `compras_fornecedores` p0 WHERE p0.`id` = NEW.`fornecedor_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: compras_cotacao_precos.fornecedor_id aponta para compras_fornecedores de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_sac_kb_articles_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_sac_kb_articles_bi` BEFORE INSERT ON `sac_kb_articles` FOR EACH ROW BEGIN
IF NEW.`autor_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `users` x WHERE x.`id` = NEW.`autor_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: sac_kb_articles.autor_id aponta para users de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_sac_kb_articles_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_sac_kb_articles_bu` BEFORE UPDATE ON `sac_kb_articles` FOR EACH ROW BEGIN
IF NEW.`autor_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `users` x WHERE x.`id` = NEW.`autor_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: sac_kb_articles.autor_id aponta para users de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_compras_cotacoes_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_compras_cotacoes_bi` BEFORE INSERT ON `compras_cotacoes` FOR EACH ROW BEGIN
IF NEW.`created_by` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `users` x WHERE x.`id` = NEW.`created_by`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: compras_cotacoes.created_by aponta para users de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_compras_cotacoes_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_compras_cotacoes_bu` BEFORE UPDATE ON `compras_cotacoes` FOR EACH ROW BEGIN
IF NEW.`created_by` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `users` x WHERE x.`id` = NEW.`created_by`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: compras_cotacoes.created_by aponta para users de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_sac_team_members_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_sac_team_members_bi` BEFORE INSERT ON `sac_team_members` FOR EACH ROW BEGIN
IF NEW.`team_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `sac_teams` p0 WHERE p0.`id` = NEW.`team_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `sac_teams` x WHERE x.`id` = NEW.`team_id`) <> (SELECT p0.tenant_id FROM `sac_teams` p0 WHERE p0.`id` = NEW.`team_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: sac_team_members.team_id aponta para sac_teams de outra empresa';
END IF;
IF NEW.`user_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `sac_teams` p0 WHERE p0.`id` = NEW.`team_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `users` x WHERE x.`id` = NEW.`user_id`) <> (SELECT p0.tenant_id FROM `sac_teams` p0 WHERE p0.`id` = NEW.`team_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: sac_team_members.user_id aponta para users de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_sac_team_members_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_sac_team_members_bu` BEFORE UPDATE ON `sac_team_members` FOR EACH ROW BEGIN
IF NEW.`team_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `sac_teams` p0 WHERE p0.`id` = NEW.`team_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `sac_teams` x WHERE x.`id` = NEW.`team_id`) <> (SELECT p0.tenant_id FROM `sac_teams` p0 WHERE p0.`id` = NEW.`team_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: sac_team_members.team_id aponta para sac_teams de outra empresa';
END IF;
IF NEW.`user_id` IS NOT NULL AND (SELECT p0.tenant_id FROM `sac_teams` p0 WHERE p0.`id` = NEW.`team_id`) IS NOT NULL AND (SELECT x.tenant_id FROM `users` x WHERE x.`id` = NEW.`user_id`) <> (SELECT p0.tenant_id FROM `sac_teams` p0 WHERE p0.`id` = NEW.`team_id`) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: sac_team_members.user_id aponta para users de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_marketing_funnel_stages_bi`;
DELIMITER $$
CREATE TRIGGER `trg_iso_marketing_funnel_stages_bi` BEFORE INSERT ON `marketing_funnel_stages` FOR EACH ROW BEGIN
IF NEW.`funnel_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `marketing_funnels` x WHERE x.`id` = NEW.`funnel_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: marketing_funnel_stages.funnel_id aponta para marketing_funnels de outra empresa';
END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_iso_marketing_funnel_stages_bu`;
DELIMITER $$
CREATE TRIGGER `trg_iso_marketing_funnel_stages_bu` BEFORE UPDATE ON `marketing_funnel_stages` FOR EACH ROW BEGIN
IF NEW.`funnel_id` IS NOT NULL AND NEW.tenant_id IS NOT NULL AND (SELECT x.tenant_id FROM `marketing_funnels` x WHERE x.`id` = NEW.`funnel_id`) <> NEW.tenant_id THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Isolamento entre empresas: marketing_funnel_stages.funnel_id aponta para marketing_funnels de outra empresa';
END IF;
END$$
DELIMITER ;
ALTER TABLE `products` ADD CONSTRAINT `chk_products_preco` CHECK (preco >= 0);
ALTER TABLE `products` ADD CONSTRAINT `chk_products_estoque` CHECK (estoque >= 0);
ALTER TABLE `orders` ADD CONSTRAINT `chk_orders_total` CHECK (total >= 0);
ALTER TABLE `order_items` ADD CONSTRAINT `chk_order_items_qtd` CHECK (quantidade > 0);
ALTER TABLE `order_items` ADD CONSTRAINT `chk_order_items_preco` CHECK (preco_unitario >= 0);

-- Fim. Confira: SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'ecomcapfinal';  (esperado: 122)
