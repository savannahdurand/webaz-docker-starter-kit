<?php
// apache-php/src/api/db.php
$host = 'db'; // Nom du service dans docker-compose.yml
$db   = 'mydb';
$user = 'postgres';
$pass = 'postgres';

try {
    $pdo = new PDO("pgsql:host=$host;port=5432;dbname=$db;", $user, $pass, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC
    ]);
} catch (PDOException $e) {
    die(json_encode(['error' => 'Erreur de connexion BDD : ' . $e->getMessage()]));
}