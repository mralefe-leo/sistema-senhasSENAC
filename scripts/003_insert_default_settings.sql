-- Inserir configurações padrão do sistema
INSERT INTO public.settings (key, value) VALUES
  ('admin_password', '"senac2024"'::jsonb),
  ('session_timeout', '28800'::jsonb),
  ('enable_sound', 'true'::jsonb),
  ('sound_volume', '0.7'::jsonb),
  ('enable_notifications', 'true'::jsonb),
  ('auto_advance', 'true'::jsonb),
  ('display_theme', '"light"'::jsonb),
  ('show_waiting_count', 'true'::jsonb),
  ('show_clock', 'true'::jsonb),
  ('max_senhas_per_day', '1000'::jsonb),
  ('backup_enabled', 'true'::jsonb),
  ('backup_interval', '30'::jsonb)
ON CONFLICT (key) DO NOTHING;
