const { createApp } = Vue;

createApp({
  data() {
    return {
      titre: "ReTake — Protocole Valorant",
      map: null,
      marqueurs: [],
      inventaire: [],
      objetSelectionne: null,
      scores: [],
      tricheActive: false,
      coucheHeatMap: null,
      tempsDebut: Date.now()
    };
  },
  mounted() {
    // 1. Initialisation de la carte centrée sur le monde
    this.map = L.map('map').setView([25, 10], 2);

    L.tileLayer('https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png', {
      maxZoom: 20,
      attribution: '© OpenStreetMap contributors, tiles by OSM France'
    }).addTo(this.map);

    // 2. Affichage conditionnel selon le niveau de zoom (Phase 1 Monde vs Phase 2 Paris)
    this.map.on('zoomend', () => this.mettreAJourVisibiliteZoom());

    // 3. Chargement initial depuis l'API
    this.chargerObjetsDepart();
    this.chargerScores();
  },
  methods: {
    async chargerObjetsDepart() {
      const response = await fetch('api/objets');
      const objets = await response.json();
      objets.forEach(obj => this.ajouterMarqueur(obj));
    },

    async chargerScores() {
      try {
        const response = await fetch('api/scores');
        this.scores = await response.json();
      } catch (e) {
        console.error("Erreur chargement scores :", e);
      }
    },

    ajouterMarqueur(obj) {
      // Pastille stylisée garantie sans erreur 404 d'image
      const couleur = obj.type === 'bloque_objet' ? '#ff4655' : (obj.type === 'bloque_code' ? '#f39c12' : '#0f1923');
      const label = obj.nom.replace('Agent ', '').replace('Omega ', '').substring(0, 3).toUpperCase();

      const badgeIcon = L.divIcon({
        className: 'custom-marker',
        html: `<div style="background:${couleur};color:#fff;border:2px solid #ffffff;border-radius:50%;width:36px;height:36px;display:flex;align-items:center;justify-content:center;font-weight:bold;font-size:11px;box-shadow:0 2px 6px rgba(0,0,0,0.5);">${label}</div>`,
        iconSize: [36, 36],
        iconAnchor: [18, 18]
      });

      const marker = L.marker([obj.point.lat, obj.point.lng], { icon: badgeIcon });
      marker.bindTooltip(obj.nom);
      marker.on('click', () => this.traiterClicObjet(obj, marker));

      this.marqueurs.push({ obj, marker });
      this.mettreAJourVisibiliteZoom();
    },

    mettreAJourVisibiliteZoom() {
      const zoom = this.map.getZoom();
      this.marqueurs.forEach(({ obj, marker }) => {
        if (zoom >= obj.min_zoom_visible) {
          if (!this.map.hasLayer(marker)) marker.addTo(this.map);
        } else {
          if (this.map.hasLayer(marker)) this.map.removeLayer(marker);
        }
      });
    },

    retirerMarqueur(id, marker) {
      this.map.removeLayer(marker);
      this.marqueurs = this.marqueurs.filter(m => m.obj.id !== id);
    },

    async libererObjet(idObjetLibere) {
      if (!idObjetLibere) return;
      const response = await fetch(`api/objets/${idObjetLibere}`);
      const nouvelObjet = await response.json();
      this.ajouterMarqueur(nouvelObjet);
    },

    async traiterClicObjet(obj, marker) {
      // 1. Objet récupérable (Agents Alpha ou Spike désamorcé)
      if (obj.type === 'recuperable') {
        this.inventaire.push(obj);
        this.retirerMarqueur(obj.id, marker);
        if (obj.id === 14) {
          await this.terminerPartie();
        }
      }
      // 2. Objet code (Briefing Brimstone)
      else if (obj.type === 'code') {
        alert(`${obj.nom}\nCode de décryptage : ${obj.code}`);
      }
      // 3. Objet bloqué par code (Station Polaire d'Omen ou Spike Piégé)
      else if (obj.type === 'bloque_code') {
        const saisie = prompt(`${obj.nom}\nIndice : ${obj.indice}`);
        if (saisie !== null && parseInt(saisie, 10) === obj.code) {
          alert("Code validé ! Nouvel objectif débloqué sur la carte.");
          this.retirerMarqueur(obj.id, marker);
          await this.libererObjet(obj.id_objet_libere);
        } else if (saisie !== null) {
          alert("Code incorrect !");
        }
      }
      // 4. Objet bloqué par un autre objet (Agents Omega à Paris)
      else if (obj.type === 'bloque_objet') {
        if (this.objetSelectionne && this.objetSelectionne.id === obj.id_objet_requis) {
          alert(`${this.objetSelectionne.nom} a neutralisé ${obj.nom} !`);
          this.retirerMarqueur(obj.id, marker);
          await this.libererObjet(obj.id_objet_libere);
        } else {
          alert(`${obj.nom} est protégé !\nIndice : ${obj.indice}`);
        }
      }
    },

    selectionnerObjet(item) {
      this.objetSelectionne = item;
    },

    basculerTriche() {
      if (this.tricheActive) {
        this.coucheHeatMap = L.tileLayer.wms('http://localhost:8080/geoserver/Retake/wms', {
          layers: 'Retake:objets',
          format: 'image/png',
          transparent: true
        }).addTo(this.map);
      } else if (this.coucheHeatMap) {
        this.map.removeLayer(this.coucheHeatMap);
      }
    },

    async terminerPartie() {
      const secondes = Math.floor((Date.now() - this.tempsDebut) / 1000);
      const scoreFinal = Math.max(500, 3000 - secondes * 5);
      const pseudo = prompt(`Victoire ! Temps : ${secondes}s | Score : ${scoreFinal}\nEntrez votre pseudo pour le Hall of Fame :`);

      if (pseudo) {
        await fetch('api/scores', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pseudo, score: scoreFinal })
        });
        await this.chargerScores();
      }
    }
  }
}).mount('#app');