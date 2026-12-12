-- Tabelas base do EcomFlow (as que as migrações do projeto não criam).
-- Colunas levantadas a partir do código (controllers, services e migrações que fazem ALTER nelas).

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

-- Sem tenant_id aqui: add_tenant_id_integrations.sql e add_tenant_id_marketplace_orders.sql o adicionam.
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

-- Planos de partida (o cadastro de empresa usa plano 1 por padrão)
INSERT INTO plans (id, nome, descricao, preco_mensal, limite_produtos, limite_pedidos_mes, limite_usuarios, marketplaces_permitidos) VALUES
 (1, 'Básico', 'Para começar', 0, 100, 500, 5, JSON_ARRAY('mercadolivre')),
 (2, 'Profissional', 'Para crescer', 99.90, 1000, 5000, 15, JSON_ARRAY('mercadolivre','shopee','amazon')),
 (3, 'Empresarial', 'Sem limites práticos', 299.90, 100000, 100000, 100, JSON_ARRAY('mercadolivre','shopee','amazon','magalu'));

-- Empresa padrão (várias migrações trazem dados iniciais para o tenant 1)
INSERT INTO tenants (id, nome, email, plan_id) VALUES (1, 'Minha Empresa', NULL, 3);
