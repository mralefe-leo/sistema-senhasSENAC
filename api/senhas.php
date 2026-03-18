<?php
require_once 'config.php';

class SenhaManager {
    private $conn;
    
    public function __construct() {
        $database = new Database();
        $this->conn = $database->getConnection();
    }
    
    // Generate new password
    public function gerarSenha($tipo = 'normal') {
        try {
            // Get current counter
            $query = "SELECT valor FROM configuracoes WHERE chave = ?";
            $stmt = $this->conn->prepare($query);
            $stmt->execute(['contador_' . $tipo]);
            $contador = (int)$stmt->fetchColumn();
            
            // Increment counter
            $contador++;
            $prefixo = $tipo === 'preferencial' ? 'P' : 'N';
            $numero = $prefixo . str_pad($contador, 3, '0', STR_PAD_LEFT);
            
            // Update counter
            $query = "UPDATE configuracoes SET valor = ? WHERE chave = ?";
            $stmt = $this->conn->prepare($query);
            $stmt->execute([$contador, 'contador_' . $tipo]);
            
            // Insert new password
            $query = "INSERT INTO senhas (numero, tipo, status) VALUES (?, ?, 'aguardando')";
            $stmt = $this->conn->prepare($query);
            $stmt->execute([$numero, $tipo]);
            
            return [
                'success' => true,
                'senha' => [
                    'id' => $this->conn->lastInsertId(),
                    'numero' => $numero,
                    'tipo' => $tipo,
                    'status' => 'aguardando',
                    'created_at' => date('Y-m-d H:i:s')
                ]
            ];
        } catch (Exception $e) {
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }
    
    // Get queue status
    public function getFilaStatus() {
        try {
            $query = "SELECT 
                        COUNT(CASE WHEN status = 'aguardando' AND tipo = 'normal' THEN 1 END) as normal_aguardando,
                        COUNT(CASE WHEN status = 'aguardando' AND tipo = 'preferencial' THEN 1 END) as preferencial_aguardando,
                        COUNT(CASE WHEN status = 'chamando' THEN 1 END) as sendo_chamadas,
                        COUNT(CASE WHEN status = 'atendido' AND DATE(finished_at) = CURDATE() THEN 1 END) as atendidas_hoje
                      FROM senhas";
            $stmt = $this->conn->prepare($query);
            $stmt->execute();
            $stats = $stmt->fetch(PDO::FETCH_ASSOC);
            
            return ['success' => true, 'stats' => $stats];
        } catch (Exception $e) {
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }
    
    // Call next password
    public function chamarProxima($guiche) {
        try {
            // First try preferential
            $query = "SELECT * FROM senhas 
                     WHERE status = 'aguardando' AND tipo = 'preferencial' 
                     ORDER BY created_at ASC LIMIT 1";
            $stmt = $this->conn->prepare($query);
            $stmt->execute();
            $senha = $stmt->fetch(PDO::FETCH_ASSOC);
            
            // If no preferential, get normal
            if (!$senha) {
                $query = "SELECT * FROM senhas 
                         WHERE status = 'aguardando' AND tipo = 'normal' 
                         ORDER BY created_at ASC LIMIT 1";
                $stmt = $this->conn->prepare($query);
                $stmt->execute();
                $senha = $stmt->fetch(PDO::FETCH_ASSOC);
            }
            
            if ($senha) {
                // Update password status
                $query = "UPDATE senhas SET status = 'chamando', guiche = ?, called_at = NOW() WHERE id = ?";
                $stmt = $this->conn->prepare($query);
                $stmt->execute([$guiche, $senha['id']]);
                
                $senha['status'] = 'chamando';
                $senha['guiche'] = $guiche;
                $senha['called_at'] = date('Y-m-d H:i:s');
                
                return ['success' => true, 'senha' => $senha];
            } else {
                return ['success' => false, 'error' => 'Nenhuma senha na fila'];
            }
        } catch (Exception $e) {
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }
    
    // Get current called passwords
    public function getSenhasChamando() {
        try {
            $query = "SELECT * FROM senhas WHERE status = 'chamando' ORDER BY called_at DESC";
            $stmt = $this->conn->prepare($query);
            $stmt->execute();
            $senhas = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            return ['success' => true, 'senhas' => $senhas];
        } catch (Exception $e) {
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }
    
    // Finish password service
    public function finalizarAtendimento($id) {
        try {
            $query = "UPDATE senhas SET status = 'atendido', finished_at = NOW() WHERE id = ?";
            $stmt = $this->conn->prepare($query);
            $stmt->execute([$id]);
            
            return ['success' => true];
        } catch (Exception $e) {
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }
}

// Handle API requests
$method = $_SERVER['REQUEST_METHOD'];
$manager = new SenhaManager();

switch ($method) {
    case 'POST':
        $data = json_decode(file_get_contents('php://input'), true);
        $action = $data['action'] ?? '';
        
        switch ($action) {
            case 'gerar':
                $tipo = $data['tipo'] ?? 'normal';
                echo json_encode($manager->gerarSenha($tipo));
                break;
                
            case 'chamar':
                $guiche = $data['guiche'] ?? 1;
                echo json_encode($manager->chamarProxima($guiche));
                break;
                
            case 'finalizar':
                $id = $data['id'] ?? 0;
                echo json_encode($manager->finalizarAtendimento($id));
                break;
                
            default:
                echo json_encode(['success' => false, 'error' => 'Ação inválida']);
        }
        break;
        
    case 'GET':
        $action = $_GET['action'] ?? '';
        
        switch ($action) {
            case 'status':
                echo json_encode($manager->getFilaStatus());
                break;
                
            case 'chamando':
                echo json_encode($manager->getSenhasChamando());
                break;
                
            default:
                echo json_encode(['success' => false, 'error' => 'Ação inválida']);
        }
        break;
        
    default:
        echo json_encode(['success' => false, 'error' => 'Método não permitido']);
}
?>
