<?php
// Paramètres issus de votre fichier docker-compose.yml
$host = 'db';       // Nom du conteneur PostgreSQL dans Docker (et non localhost)
$port = '5432';     // Port interne de PostgreSQL
$db   = 'mydb';     // Nom de la base de données
$user = 'postgres'; // Utilisateur PostgreSQL
$pass = 'postgres'; // Mot de passe PostgreSQL

try {
    $dsn = "pgsql:host=$host;port=$port;dbname=$db;";
    $pdo = new PDO($dsn, $user, $pass, [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION, // Affiche les erreurs SQL clairement
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC        // Renvoie les résultats en tableaux associatifs
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    header('Content-Type: application/json');
    echo json_encode(['error' => 'Erreur de connexion à la base de données : ' . $e->getMessage()]);
    exit;
}