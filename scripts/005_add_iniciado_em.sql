-- Adiciona coluna iniciado_em para rastrear quando o atendimento começou
-- Isso permite calcular a duração do atendimento

ALTER TABLE senhas ADD COLUMN IF NOT EXISTS iniciado_em TIMESTAMP WITH TIME ZONE;

-- Atualizar senhas existentes que estão em status "chamada" ou "atendida"
-- para ter um valor em iniciado_em baseado em chamada_em
UPDATE senhas 
SET iniciado_em = chamada_em 
WHERE iniciado_em IS NULL 
AND status IN ('chamada', 'atendida', 'em_atendimento');
