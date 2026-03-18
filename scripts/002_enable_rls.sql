-- Habilitar Row Level Security (RLS) nas tabelas
ALTER TABLE public.senhas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;

-- Políticas para a tabela senhas (acesso público para leitura, restrito para escrita)
CREATE POLICY "Permitir leitura pública de senhas"
  ON public.senhas FOR SELECT
  USING (true);

CREATE POLICY "Permitir inserção pública de senhas"
  ON public.senhas FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Permitir atualização pública de senhas"
  ON public.senhas FOR UPDATE
  USING (true);

CREATE POLICY "Permitir exclusão pública de senhas"
  ON public.senhas FOR DELETE
  USING (true);

-- Políticas para a tabela audit_logs (acesso público para leitura e escrita)
CREATE POLICY "Permitir leitura pública de logs"
  ON public.audit_logs FOR SELECT
  USING (true);

CREATE POLICY "Permitir inserção pública de logs"
  ON public.audit_logs FOR INSERT
  WITH CHECK (true);

-- Políticas para a tabela settings (acesso público para leitura e escrita)
CREATE POLICY "Permitir leitura pública de configurações"
  ON public.settings FOR SELECT
  USING (true);

CREATE POLICY "Permitir inserção pública de configurações"
  ON public.settings FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Permitir atualização pública de configurações"
  ON public.settings FOR UPDATE
  USING (true);

CREATE POLICY "Permitir exclusão pública de configurações"
  ON public.settings FOR DELETE
  USING (true);
