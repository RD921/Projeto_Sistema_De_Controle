-- Assistente Aria: histórico da conversa de cada usuário (fica salvo mesmo com o balão fechado ou o painel recarregado).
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
