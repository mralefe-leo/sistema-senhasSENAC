-- Script para adicionar constraints de segurança no banco de dados

-- Adicionar constraint única para evitar senhas duplicadas
-- Isso previne race conditions na geração de senhas
ALTER TABLE senhas 
ADD CONSTRAINT unique_senha_por_tipo 
UNIQUE (tipo, numero);

-- Adicionar índice para melhorar performance nas consultas
CREATE INDEX IF NOT EXISTS idx_senhas_status ON senhas(status);
CREATE INDEX IF NOT EXISTS idx_senhas_tipo ON senhas(tipo);
CREATE INDEX IF NOT EXISTS idx_senhas_created_at ON senhas(created_at DESC);

-- Criar tabela de settings se não existir
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Comentários para documentação
COMMENT ON CONSTRAINT unique_senha_por_tipo ON senhas IS 
'Garante que não existam senhas duplicadas do mesmo tipo';

COMMENT ON TABLE settings IS 
'Tabela para armazenar configurações do sistema, como data do último relatório';
