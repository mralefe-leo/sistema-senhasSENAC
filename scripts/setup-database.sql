-- Script para configuração inicial do banco de dados
-- Execute este script no seu servidor MySQL/MariaDB

CREATE DATABASE IF NOT EXISTS sistema_senhas CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE sistema_senhas;

-- Tabela de senhas
CREATE TABLE IF NOT EXISTS senhas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    numero VARCHAR(10) NOT NULL,
    tipo ENUM('normal', 'preferencial') DEFAULT 'normal',
    status ENUM('aguardando', 'chamando', 'atendido', 'cancelado') DEFAULT 'aguardando',
    guiche INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    called_at TIMESTAMP NULL,
    finished_at TIMESTAMP NULL,
    INDEX idx_status (status),
    INDEX idx_tipo (tipo),
    INDEX idx_created_at (created_at)
);

-- Tabela de configurações
CREATE TABLE IF NOT EXISTS configuracoes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    chave VARCHAR(50) UNIQUE NOT NULL,
    valor TEXT NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Inserir configurações padrão
INSERT IGNORE INTO configuracoes (chave, valor) VALUES 
('contador_normal', '0'),
('contador_preferencial', '0'),
('guiches_ativos', '3'),
('mensagem_display', 'Bem-vindos ao nosso atendimento'),
('tempo_chamada', '30'),
('som_notificacao', '1');

-- Tabela de logs para auditoria (opcional)
CREATE TABLE IF NOT EXISTS logs_sistema (
    id INT AUTO_INCREMENT PRIMARY KEY,
    acao VARCHAR(100) NOT NULL,
    detalhes TEXT,
    usuario VARCHAR(50),
    ip_address VARCHAR(45),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_acao (acao),
    INDEX idx_created_at (created_at)
);

-- Inserir dados de exemplo (opcional - remover em produção)
INSERT INTO senhas (numero, tipo, status, created_at) VALUES 
('N001', 'normal', 'atendido', DATE_SUB(NOW(), INTERVAL 2 HOUR)),
('P001', 'preferencial', 'atendido', DATE_SUB(NOW(), INTERVAL 1 HOUR)),
('N002', 'normal', 'atendido', DATE_SUB(NOW(), INTERVAL 30 MINUTE));
