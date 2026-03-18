<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

// Database configuration
class Database {
    private $host = 'localhost';
    private $db_name = 'sistema_senhas';
    private $username = 'root';
    private $password = '';
    public $conn;

    public function getConnection() {
        $this->conn = null;
        try {
            $this->conn = new PDO("mysql:host=" . $this->host . ";dbname=" . $this->db_name, 
                                $this->username, $this->password);
            $this->conn->exec("set names utf8");
            $this->conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        } catch(PDOException $exception) {
            echo json_encode(["error" => "Connection error: " . $exception->getMessage()]);
        }
        return $this->conn;
    }
}

// Initialize database tables
function initDatabase() {
    $database = new Database();
    $db = $database->getConnection();
    
    // Create senhas table
    $query = "CREATE TABLE IF NOT EXISTS senhas (
        id INT AUTO_INCREMENT PRIMARY KEY,
        numero VARCHAR(10) NOT NULL,
        tipo ENUM('normal', 'preferencial') DEFAULT 'normal',
        status ENUM('aguardando', 'chamando', 'atendido', 'cancelado') DEFAULT 'aguardando',
        guiche INT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        called_at TIMESTAMP NULL,
        finished_at TIMESTAMP NULL
    )";
    $db->exec($query);
    
    // Create configuracoes table
    $query = "CREATE TABLE IF NOT EXISTS configuracoes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        chave VARCHAR(50) UNIQUE NOT NULL,
        valor TEXT NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )";
    $db->exec($query);
    
    // Insert default configurations
    $configs = [
        ['contador_normal', '0'],
        ['contador_preferencial', '0'],
        ['guiches_ativos', '3'],
        ['mensagem_display', 'Bem-vindos ao nosso atendimento']
    ];
    
    foreach ($configs as $config) {
        $query = "INSERT IGNORE INTO configuracoes (chave, valor) VALUES (?, ?)";
        $stmt = $db->prepare($query);
        $stmt->execute($config);
    }
}

// Initialize database on first load
initDatabase();
?>
