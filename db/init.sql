-- 1. Activation de l'extension PostGIS
CREATE EXTENSION IF NOT EXISTS postgis;

-- 2. Nettoyage des tables existantes
DROP TABLE IF EXISTS scores CASCADE;
DROP TABLE IF EXISTS objets CASCADE;

-- 3. Structure de la table objets (Single Table Inheritance)
CREATE TABLE objets (
    id SERIAL PRIMARY KEY,
    nom VARCHAR(100) NOT NULL,
    type VARCHAR(30) NOT NULL CHECK (type IN ('recuperable', 'code', 'bloque_objet', 'bloque_code')),
    geom GEOMETRY(Point, 4326) NOT NULL,
    icone JSONB NOT NULL,
    min_zoom_visible INT DEFAULT 6,
    depart BOOLEAN DEFAULT false,
    code INT NULL,
    indice TEXT NULL,
    id_objet_requis INT REFERENCES objets(id) ON DELETE SET NULL,
    id_objet_libere INT REFERENCES objets(id) ON DELETE SET NULL
);

-- Index spatial pour PostGIS et GeoServer
CREATE INDEX idx_objets_geom ON objets USING GIST (geom);

-- 4. Table des scores (Hall of Fame)
CREATE TABLE scores (
    id SERIAL PRIMARY KEY,
    pseudo VARCHAR(50) NOT NULL,
    score INT NOT NULL,
    date_partie TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ==========================================
-- PHASE 1 : Monde (Chaîne d'énigmes & lore, Zoom 7)
-- ==========================================

-- 1. QG Brimstone (Washington) - Donne l'équation pour la Station Polaire
INSERT INTO objets (id, nom, type, geom, icone, min_zoom_visible, depart, code, indice) VALUES
(1, 'QG Brimstone (Washington)', 'code', ST_SetSRID(ST_MakePoint(-77.0369, 38.9072), 4326), '{"url": "assets/brimstone.png", "taille": [40, 40], "position": [20, 40]}', 7, true, 4512, 'Pour déverrouiller la Station Polaire en Arctique et libérer Omen, résolvez cette équation : (45 × 100) + (3 × 4) = ?');

-- 2. Agent Sova (Moscou, Russie) -> Assaut final à Paris
INSERT INTO objets (id, nom, type, geom, icone, min_zoom_visible, depart, indice) VALUES
(4, 'Agent Sova', 'recuperable', ST_SetSRID(ST_MakePoint(37.6173, 55.7558), 4326), '{"url": "assets/sova.png", "taille": [36, 36], "position": [18, 36]}', 7, false, '« Où qu''ils se cachent, je les trouverai. » L''équipe Alpha est désormais au complet ! Cap sur PARIS : déployez vos agents contre la Team Omega et désamorcez le Spike !');

-- 3. Agent Reyna (Mexico, Mexique) -> Énigme pour Sova (id = 4)
INSERT INTO objets (id, nom, type, geom, icone, min_zoom_visible, depart, indice, id_objet_libere) VALUES
(3, 'Agent Reyna', 'recuperable', ST_SetSRID(ST_MakePoint(-99.1332, 19.4326), 4326), '{"url": "assets/reyna.png", "taille": [36, 36], "position": [18, 36]}', 7, false, '« Ils me craindront ! » Il ne manque plus que notre archer éclaireur pour lancer l''assaut final. Né dans la toundra glacée, son œil de hibou bionique et son arc électrique ne ratent jamais leur cible. Traquez-le jusqu''au cœur de la Place Rouge, à l''ombre des remparts du Kremlin.', 4);

-- 4. Agent Sage (Pékin, Chine) -> Acrostiche à la ligne pour Reyna (id = 3)
INSERT INTO objets (id, nom, type, geom, icone, min_zoom_visible, depart, indice, id_objet_libere) VALUES
(5, 'Agent Sage', 'recuperable', ST_SetSRID(ST_MakePoint(116.4074, 39.9042), 4326), '{"url": "assets/sage.png", "taille": [36, 36], "position": [18, 36]}', 6, false, E'« Votre devoir n''est pas terminé. » La prochaine recrue est une duelliste redoutable qui se nourrit de l''âme de ses ennemis vaincus. Sa ville natale est cachée dans son dossier :\nMon cœur bat pour la vengeance.\nEnnemis ou proies, ils tomberont tous.\nXénophobes et tyrans redoutent mon regard.\nIls connaîtront la peur de l''impératrice.\nCette terre aztèque est mon royaume.\nOmbres et âmes m''appartiennent.', 3);
-- 5. Agent Jett (Séoul, Corée du Sud) -> Énigme pour Sage (id = 5)
INSERT INTO objets (id, nom, type, geom, icone, min_zoom_visible, depart, indice, id_objet_libere) VALUES
(2, 'Agent Jett', 'recuperable', ST_SetSRID(ST_MakePoint(126.9780, 37.5665), 4326), '{"url": "assets/jett.png", "taille": [36, 36], "position": [18, 36]}', 7, false, '« Garde les yeux ouverts, je suis trop rapide pour eux ! » Notre prochaine alliée est le pilier de l''équipe : capable de ramener les morts à la vie et de dresser des murs de glace impénétrables. Pour la retrouver, voyagez vers l''Empire du Milieu, là où serpente la Grande Muraille et où s''élève la Cité Interdite.', 5);

-- 6. Agent Omen (Arctique, Svalbard) -> Énigme pour Jett (id = 2)
INSERT INTO objets (id, nom, type, geom, icone, min_zoom_visible, depart, indice, id_objet_libere) VALUES
(7, 'Agent Omen', 'recuperable', ST_SetSRID(ST_MakePoint(15.6500, 78.2250), 4326), '{"url": "assets/omen.png", "taille": [36, 36], "position": [18, 36]}', 7, false, '« L''ombre rejoint vos rangs... » Voici les archives sur notre prochaine recrue : insaisissable, elle manie le vent et ses kunais d''acier plus vite que l''éclair. Assemblez certaines lettres spéciales pour trouver sa ville natale : "Sa vitesse Surpasse le vent, son Élan fend l''air, l''Orage suit ses lames, son Univers est le ciel, et sa Légende commence là-bas."', 2);

-- 7. Station Polaire -> Libération d'Omen (id = 7) avec le code 4512
INSERT INTO objets (id, nom, type, geom, icone, min_zoom_visible, depart, code, indice, id_objet_libere) VALUES
(6, 'Station Polaire (Omen)', 'bloque_code', ST_SetSRID(ST_MakePoint(15.6469, 78.2232), 4326), '{"url": "assets/ice_station.png", "taille": [40, 40], "position": [20, 40]}', 7, true, 4512, '« J''étais un homme, autrefois... avant d''être déchiré entre les dimensions. » Les ombres d''Omen se matérialisent dans la glace. Entrez le code de décryptage obtenu auprès de Brimstone à Washington pour le libérer !', 7);

-- ==========================================
-- PHASE 2 : Paris (min_zoom_visible = 12)
-- ==========================================

-- 1. Viper à la Tour Eiffel / Champ de Mars (Vaincue par Sage)
INSERT INTO objets (id, nom, type, geom, icone, min_zoom_visible, depart, indice, id_objet_requis) VALUES
(8, 'Omega Viper', 'bloque_objet', ST_SetSRID(ST_MakePoint(2.2945, 48.8584), 4326), '{"url": "assets/viper.png", "taille": [38, 38], "position": [19, 38]}', 12, true, 'Utilisez l''Agent Sage pour ériger un mur et contrer les toxines de Viper.', 5);

-- 2. Chamber au Musée du Louvre (Vaincu par Omen)
INSERT INTO objets (id, nom, type, geom, icone, min_zoom_visible, depart, indice, id_objet_requis) VALUES
(9, 'Omega Chamber', 'bloque_objet', ST_SetSRID(ST_MakePoint(2.3376, 48.8606), 4326), '{"url": "assets/chamber.png", "taille": [38, 38], "position": [19, 38]}', 12, true, 'Utilisez l''Agent Omen pour vous téléporter derrière le sniper de Chamber.', 7);

-- 3. Yoru à l'Arc de Triomphe (Vaincu par Jett)
INSERT INTO objets (id, nom, type, geom, icone, min_zoom_visible, depart, indice, id_objet_requis) VALUES
(10, 'Omega Yoru', 'bloque_objet', ST_SetSRID(ST_MakePoint(2.2950, 48.8738), 4326), '{"url": "assets/yoru.png", "taille": [38, 38], "position": [19, 38]}', 12, true, 'Utilisez la vitesse de l''Agent Jett pour rattraper les failles de Yoru.', 2);

-- 4. Breach à Montmartre / Sacré-Cœur (Vaincu par Sova)
INSERT INTO objets (id, nom, type, geom, icone, min_zoom_visible, depart, indice, id_objet_requis) VALUES
(11, 'Omega Breach', 'bloque_objet', ST_SetSRID(ST_MakePoint(2.3431, 48.8867), 4326), '{"url": "assets/breach.png", "taille": [38, 38], "position": [19, 38]}', 12, true, 'Utilisez la flèche de reconnaissance de Sova pour localiser Breach à travers les séismes.', 4);

-- 5. Spike Désamorcé (Victoire finale, inséré avant le Spike Piégé qui le libère)
INSERT INTO objets (id, nom, type, geom, icone, min_zoom_visible, depart) VALUES
(14, 'Spike Désamorcé', 'recuperable', ST_SetSRID(ST_MakePoint(2.3505, 48.8535), 4326), '{"url": "assets/victory.png", "taille": [45, 45], "position": [22, 45]}', 12, false);

-- 6. Spike Piégé à Notre-Dame (Libéré après la défaite de Phoenix)
INSERT INTO objets (id, nom, type, geom, icone, min_zoom_visible, depart, code, indice, id_objet_libere) VALUES
(13, 'Spike Piégé', 'bloque_code', ST_SetSRID(ST_MakePoint(2.3499, 48.8530), 4326), '{"url": "assets/spike.png", "taille": [42, 42], "position": [21, 42]}', 12, false, 7391, 'Entrez la séquence de désamorçage d''urgence (7391) pour sécuriser Paris.', 14);

-- 7. Phoenix au Jardin du Luxembourg (Vaincu par Reyna -> Libère le Spike)
INSERT INTO objets (id, nom, type, geom, icone, min_zoom_visible, depart, indice, id_objet_requis, id_objet_libere) VALUES
(12, 'Omega Phoenix', 'bloque_objet', ST_SetSRID(ST_MakePoint(2.3371, 48.8462), 4326), '{"url": "assets/phoenix_omega.png", "taille": [40, 40], "position": [20, 40]}', 12, true, 'Utilisez l''Agent Reyna pour devancer le feu de Phoenix et récupérer l''accès au Spike.', 3, 13);

-- Réinitialisation du séquentiel d'ID
SELECT setval('objets_id_seq', (SELECT MAX(id) FROM objets));

-- Exemples de scores pour le Hall of Fame
INSERT INTO scores (pseudo, score) VALUES ('TenZ', 2400), ('Asuna', 2150);