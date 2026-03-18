-- Tabela de senhas
CREATE TABLE IF NOT EXISTS public.senhas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  numero INTEGER NOT NULL,
  tipo VARCHAR(50) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'aguardando',
  guiche INTEGER,
  chamada_em TIMESTAMP WITH TIME ZONE,
  finalizada_em TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de logs de auditoria
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  action VARCHAR(100) NOT NULL,
  details JSONB,
  user_id VARCHAR(255),
  ip_address VARCHAR(45),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de configurações do sistema
CREATE TABLE IF NOT EXISTS public.settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key VARCHAR(100) UNIQUE NOT NULL,
  value JSONB NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para melhor performance
CREATE INDEX IF NOT EXISTS idx_senhas_status ON public.senhas(status);
CREATE INDEX IF NOT EXISTS idx_senhas_tipo ON public.senhas(tipo);
CREATE INDEX IF NOT EXISTS idx_senhas_created_at ON public.senhas(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON public.audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_settings_key ON public.settings(key);

-- Comentários nas tabelas
COMMENT ON TABLE public.senhas IS 'Armazena todas as senhas geradas no sistema';
COMMENT ON TABLE public.audit_logs IS 'Registra todas as ações importantes do sistema para auditoria';
COMMENT ON TABLE public.settings IS 'Armazena configurações do sistema';
