<?php

declare(strict_types=1);

require_once __DIR__ . '/../flight/Flight.php';
require_once __DIR__ . '/db.php';

/**
 * Formate une ligne SQL pour le retour JSON :
 * - Convertit explicitement les nombres et booléens
 * - Décode le champ JSONB 'icone'
 * - Extrait les coordonnées GPS (lat/lng) pour Leaflet
 */
function formaterObjet(array $obj): array {
    $obj['id'] = (int)$obj['id'];
    $obj['min_zoom_visible'] = (int)$obj['min_zoom_visible'];
    $obj['depart'] = (bool)$obj['depart'];
    $obj['code'] = $obj['code'] !== null ? (int)$obj['code'] : null;
    $obj['id_objet_requis'] = $obj['id_objet_requis'] !== null ? (int)$obj['id_objet_requis'] : null;
    $obj['id_objet_libere'] = $obj['id_objet_libere'] !== null ? (int)$obj['id_objet_libere'] : null;

    $obj['icone'] = json_decode((string)$obj['icone'], true);
    $obj['point'] = [
        'lat' => (float)$obj['lat'],
        'lng' => (float)$obj['lng']
    ];
    unset($obj['lat'], $obj['lng']);

    return $obj;
}

// 1. GET /api/objets (objets de départ) OU GET /api/objets?id=N
Flight::route('GET /objets', function() use ($pdo) {
    $id = Flight::request()->query['id'] ?? null;

    if ($id !== null) {
        $stmt = $pdo->prepare("
            SELECT id, nom, type, icone, min_zoom_visible, depart, code, indice, id_objet_requis, id_objet_libere,
                   ST_X(geom) AS lng, ST_Y(geom) AS lat
            FROM objets
            WHERE id = ?
        ");
        $stmt->execute([(int)$id]);
        $obj = $stmt->fetch();

        if ($obj) {
            Flight::json(formaterObjet($obj));
        } else {
            Flight::json(['error' => 'Objet introuvable'], 404);
        }
        return;
    }

    $stmt = $pdo->query("
        SELECT id, nom, type, icone, min_zoom_visible, depart, code, indice, id_objet_requis, id_objet_libere,
               ST_X(geom) AS lng, ST_Y(geom) AS lat
        FROM objets
        WHERE depart = true
    ");
    $objets = array_map('formaterObjet', $stmt->fetchAll());
    Flight::json($objets);
});

// 2. GET /api/objets/@id (objet débloqué par son identifiant)
Flight::route('GET /objets/@id', function($id) use ($pdo) {
    $stmt = $pdo->prepare("
        SELECT id, nom, type, icone, min_zoom_visible, depart, code, indice, id_objet_requis, id_objet_libere,
               ST_X(geom) AS lng, ST_Y(geom) AS lat
        FROM objets
        WHERE id = ?
    ");
    $stmt->execute([(int)$id]);
    $obj = $stmt->fetch();

    if ($obj) {
        Flight::json(formaterObjet($obj));
    } else {
        Flight::json(['error' => 'Objet introuvable'], 404);
    }
});

// 3. GET /api/scores (Top 10 pour le Hall of Fame)
Flight::route('GET /scores', function() use ($pdo) {
    $stmt = $pdo->query("SELECT id, pseudo, score, date_partie FROM scores ORDER BY score DESC LIMIT 10");
    $scores = $stmt->fetchAll();
    foreach ($scores as &$s) {
        $s['id'] = (int)$s['id'];
        $s['score'] = (int)$s['score'];
    }
    Flight::json($scores);
});

// 4. POST /api/scores (Sauvegarde du score en fin de partie)
Flight::route('POST /scores', function() use ($pdo) {
    $body = json_decode(file_get_contents('php://input'), true) ?? [];
    $data = Flight::request()->data;
    $pseudo = trim((string)($body['pseudo'] ?? $data->pseudo ?? ''));
    $score = (int)($body['score'] ?? $data->score ?? 0);

    if ($pseudo === '') {
        Flight::json(['error' => 'Le pseudo est obligatoire'], 400);
        return;
    }

    $stmt = $pdo->prepare("INSERT INTO scores (pseudo, score) VALUES (?, ?)");
    $stmt->execute([$pseudo, $score]);
    Flight::json(['success' => true]);
});

Flight::start();