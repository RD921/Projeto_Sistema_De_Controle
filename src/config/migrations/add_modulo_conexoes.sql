-- Módulo Conexões: leitor de código de barras/QR code, impressoras e leitura de nota fiscal por foto.
INSERT IGNORE INTO modules_catalog (id, label, descricao, icon, rota, disponivel)
VALUES ('conexoes', 'Conexões', 'Leitor de código de barras e QR code, impressoras e leitura de nota fiscal por foto', '🔌', '/conexoes/leitor', 1);

-- Código de barras (EAN/GTIN) do produto, para achar o produto no leitor
ALTER TABLE products ADD COLUMN codigo_barras VARCHAR(64) NULL;
CREATE INDEX idx_products_barras ON products (tenant_id, codigo_barras);

-- Aparelhos cadastrados pela empresa (nome, tipo e ajustes como largura do papel)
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

-- Notas fiscais lidas (foto, XML ou PDF). A chave de acesso evita lançar a mesma nota duas vezes.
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
