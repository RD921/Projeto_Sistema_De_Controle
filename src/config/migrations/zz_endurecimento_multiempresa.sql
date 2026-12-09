-- Endurecimento do isolamento entre empresas (rodar por último: prefixo zz_).
-- 1) todo tenant_id passa a ter índice inicial (consultas por empresa rápidas)
-- 2) todo tenant_id passa a ter chave estrangeira para tenants (nenhum dado órfão ou de empresa inexistente)
-- Seguro rodar de novo: o que já existe é ignorado pelo criar-banco.js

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
