const { createApp } = Vue;

createApp({
  data() {
    return {
      titre: "ReTake — Protocole Valorant",
      pseudoJoueur: "",
      partieCommencee: false,
      briefingBrimstoneVisible: false,
      partieTerminee: false,
      scoreFinal: 0,
      tempsFinal: 0,
      tempsDebut: null,
      enigmeActuelle: "",
      map: null,
      marqueurs: [],
      inventaire: [],
      objetSelectionne: null,
      scores: [],
      codeWashingtonDebloque: false,
      tricheActive: false,
      coucheHeatMap: null

    };
  },
  mounted() {
    this.map = L.map('map').setView([25, 10], 2);

    L.tileLayer('https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png', {
      maxZoom: 20,
      attribution: '© OpenStreetMap contributors, tiles by OSM France'
    }).addTo(this.map);

    this.map.on('zoomend', () => this.mettreAJourVisibiliteZoom());

    this.chargerScores();
  },
  methods: {
    async demarrerPartie() {
      if (!this.pseudoJoueur) return;

      this.codeWashingtonDebloque = false;
      this.partieCommencee = true;
      this.briefingBrimstoneVisible = true;
      this.partieTerminee = false;
      this.inventaire = [];
      this.objetSelectionne = null;
      this.enigmeActuelle = "Rejoignez le QG de Brimstone à Washington pour décrypter le code d'accès d'Omen.";

      this.$nextTick(() => {
        setTimeout(() => {
          if (this.map) this.map.invalidateSize();
        }, 100);
      });

      await this.chargerObjetsDepart();
      this.mettreAJourHeatMap();
    },

    fermerBriefing() {
      this.briefingBrimstoneVisible = false;
      this.tempsDebut = Date.now();
      this.map.flyTo([38.9072, -77.0369], 4);
    },

    async chargerObjetsDepart() {
      try {
        const response = await fetch('api/objets');
        const objets = await response.json();
        objets.forEach(obj => this.ajouterMarqueur(obj));
      } catch (e) {
        console.error("Erreur chargement objets :", e);
      }
    },

    async chargerScores() {
      try {
        const response = await fetch('api/scores');
        const data = await response.json();
        this.scores = Array.isArray(data) ? data : [];
      } catch (e) {
        console.error("Erreur chargement scores :", e);
        this.scores = [];
      }
    },

    creerIconeAgent(obj, zoom) {
      const configIcone = typeof obj.icone === 'string' ? JSON.parse(obj.icone) : obj.icone;

      // Taille agrandie : démarre à 64px au zoom d'apparition et grandit jusqu'à 120px
      const tailleBase = 72;
      const zoomRef = obj.min_zoom_visible || 10;
      const taille = Math.max(60, Math.min(150, Math.round(tailleBase + (zoom - 6) * 10)));

      // L'ancre reste centrée sur le point GPS
      const ancre = [Math.round(taille / 2), Math.round(taille / 2)];

      if (configIcone && configIcone.url) {
        return L.icon({
          iconUrl: configIcone.url,
          className: 'agent-map-icon',
          iconSize: [taille, taille],
          iconAnchor: ancre,
          tooltipAnchor: [0, -ancre[1]]
        });
      }

      const couleur = obj.type === 'bloque_objet' ? '#ff4655' : (obj.type === 'bloque_code' ? '#f39c12' : '#0f1923');
      const label = obj.nom.replace('Agent ', '').replace('Omega ', '').substring(0, 3).toUpperCase();

      return L.divIcon({
        className: 'custom-marker',
        html: `<div style="background:${couleur};color:#fff;border:2px solid #ffffff;border-radius:50%;width:${taille}px;height:${taille}px;display:flex;align-items:center;justify-content:center;font-weight:bold;font-size:${Math.max(12, Math.round(taille * 0.28))}px;box-shadow:0 2px 6px rgba(0,0,0,0.5);">${label}</div>`,
        iconSize: [taille, taille],
        iconAnchor: ancre
      });
    },

    ajouterMarqueur(obj) {
      const zoomActuel = this.map ? this.map.getZoom() : 6;
      const marker = L.marker([obj.point.lat, obj.point.lng], {
        icon: this.creerIconeAgent(obj, zoomActuel)
      });

      marker.bindTooltip(obj.nom);
      marker.on('click', () => this.traiterClicObjet(obj, marker));

      this.marqueurs.push({ obj, marker });
      this.mettreAJourVisibiliteZoom();
      this.mettreAJourHeatMap();
    },

    mettreAJourVisibiliteZoom() {
      const zoom = this.map.getZoom();
      this.marqueurs.forEach(({ obj, marker }) => {
        if (zoom >= obj.min_zoom_visible) {
          marker.setIcon(this.creerIconeAgent(obj, zoom));
          if (!this.map.hasLayer(marker)) marker.addTo(this.map);
        } else {
          if (this.map.hasLayer(marker)) this.map.removeLayer(marker);
        }
      });
    },

    retirerMarqueur(id, marker) {
      this.map.removeLayer(marker);
      this.marqueurs = this.marqueurs.filter(m => m.obj.id !== id);
      this.mettreAJourHeatMap();
    },

    async libererObjet(idObjetLibere) {
      if (!idObjetLibere) return;
      const response = await fetch(`api/objets/${idObjetLibere}`);
      const nouvelObjet = await response.json();
      this.ajouterMarqueur(nouvelObjet);
    },

    async traiterClicObjet(obj, marker) {
      if (obj.type === 'recuperable') {
        this.inventaire.push(obj);
        this.retirerMarqueur(obj.id, marker);

        if (obj.indice) {
          this.enigmeActuelle = obj.indice;
          alert(`${obj.nom} a rejoint l'équipe !\n\n${obj.indice}`);
        }
        if (obj.id_objet_libere) {
          await this.libererObjet(obj.id_objet_libere);
        }
        if (obj.id === 14) {
          await this.terminerPartie();
        }
      } else if (obj.type === 'code') {
        const reponse = prompt(
          `${obj.nom}\n\n${obj.indice || 'Résolvez cette équation pour obtenir le code d\'accès :'}\n\nEntrez votre résultat :`
        );

        if (reponse !== null) {
          if (Number(reponse.trim()) === Number(obj.code)) {
            this.codeWashingtonDebloque = true; 
            this.mettreAJourHeatMap();          
            this.enigmeActuelle = `Code ${obj.code} décrypté ! Rendez-vous à la Station Polaire en Arctique pour libérer Omen.`;
            alert(`Exact ! Le code de décryptage est bien ${obj.code}.\nRendez-vous maintenant à la Station Polaire en Arctique pour libérer Omen !`);
          } else {
            alert(`Résultat incorrect ! Réessayez l'équation :\n${obj.indice}`);
          }
        }
      } else if (obj.type === 'bloque_code') {
        const saisie = prompt(`${obj.nom}\nIndice : ${obj.indice}`);
        if (saisie !== null && parseInt(saisie, 10) === obj.code) {
          if (obj.id === 6) {
            this.enigmeActuelle = "La Station Polaire est ouverte ! Cliquez sur l'Agent Omen en Arctique pour le recruter.";
          } else if (obj.id === 13) {
            this.enigmeActuelle = "Le Spike est neutralisé ! Récupérez le Spike Désamorcé pour terminer la mission.";
          }
          alert("Code validé ! Nouvel objectif débloqué sur la carte.");
          this.retirerMarqueur(obj.id, marker);
          await this.libererObjet(obj.id_objet_libere);
        } else if (saisie !== null) {
          alert("Code incorrect !");
        }
      } else if (obj.type === 'bloque_objet') {
        if (this.objetSelectionne && this.objetSelectionne.id === obj.id_objet_requis) {
          alert(`${this.objetSelectionne.nom} a neutralisé ${obj.nom} !`);
          this.retirerMarqueur(obj.id, marker);
          if (obj.id === 12) {
            this.enigmeActuelle = "Omega Phoenix est vaincu ! Désamorcez le Spike Piégé à Notre-Dame (code 7391).";
          }
          await this.libererObjet(obj.id_objet_libere);
        } else {
          alert(`${obj.nom} est protégé !\nIndice : ${obj.indice}`);
        }
      }
    },

    selectionnerObjet(item) {
      this.objetSelectionne = item;
    },

    getObjetsActifs() {
      // 1. Début de partie : uniquement le QG Brimstone à Washington (id = 1)
      if (!this.codeWashingtonDebloque) {
        return this.marqueurs.filter(m => m.obj.id === 1);
      }

      // 2. Code résolu : uniquement la Station Polaire en Arctique tant qu'elle est verrouillée (id = 6)
      const stationPolaire = this.marqueurs.find(m => m.obj.id === 6);
      if (stationPolaire) {
        return [stationPolaire];
      }

      // 3. Recrutement séquentiel : uniquement l'agent Alpha actuellement actif sur la carte
      if (this.inventaire.length < 5) {
        return this.marqueurs.filter(
          m => m.obj.id !== 1 && m.obj.id !== 6 && m.obj.min_zoom_visible < 12
        );
      }

      // 4. Mission finale : uniquement les objectifs encore actifs à Paris
      return this.marqueurs.filter(m => m.obj.min_zoom_visible >= 12);
    },

    construireFiltreHeatMap() {
      const actifs = this.getObjetsActifs();
      if (actifs.length === 0) {
        return "nom = '__aucun__'";
      }
      const noms = actifs.map(m => `'${m.obj.nom.replace(/'/g, "''")}'`);
      return `nom IN (${noms.join(',')})`;
    },

    mettreAJourHeatMap() {
      if (this.tricheActive && this.coucheHeatMap) {
        this.coucheHeatMap.setParams({
          cql_filter: this.construireFiltreHeatMap()
        });
      }
    },

    basculerTriche() {
      if (this.tricheActive) {
        this.coucheHeatMap = L.tileLayer.wms('http://localhost:8080/geoserver/Retake/wms', {
          layers: 'Retake:objets',
          styles: 'HeatMap',
          format: 'image/png',
          transparent: true,
          tileSize: 512,
          zIndex: 400,
          cql_filter: this.construireFiltreHeatMap()
        }).addTo(this.map);
      } else if (this.coucheHeatMap) {
        this.map.removeLayer(this.coucheHeatMap);
        this.coucheHeatMap = null;
      }
    },

    async terminerPartie() {
      this.tempsFinal = Math.floor((Date.now() - this.tempsDebut) / 1000);
      this.scoreFinal = Math.max(500, 3000 - this.tempsFinal * 5);

      try {
        await fetch('api/scores', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            pseudo: this.pseudoJoueur,
            score: this.scoreFinal
          })
        });
        await this.chargerScores();
      } catch (e) {
        console.error("Erreur lors de l'enregistrement du score :", e);
      }

      this.partieTerminee = true;
    },

    rejouer() {
      this.marqueurs.forEach(({ marker }) => this.map.removeLayer(marker));
      this.marqueurs = [];
      this.map.setView([25, 10], 2);
      this.partieTerminee = false;
      this.partieCommencee = false;
    }
  }
}).mount('#app');