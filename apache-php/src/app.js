const { createApp } = Vue;

createApp({
  data() {
    return {
      titre: "ReTake",
      map: null,
      inventaire: [] // Stocke les objets/agents ramassés
    };
  },
  mounted() {
    // 1. Initialisation de la carte (vue mondiale centrée avec zoom 2.5)
    this.map = L.map('map').setView([20, 0], 2.5);

    // 2. Tuiles OpenStreetMap France (Noms en français, sans clé API)
    L.tileLayer('https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png', {
      maxZoom: 20,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, tiles by <a href="https://openstreetmap.fr">OSM France</a>'
    }).addTo(this.map);

    // 3. Charger les objets initiaux depuis votre API FlightPHP
    this.chargerObjetsDepart();
  },
  methods: {
    async chargerObjetsDepart() {
      try {
        const response = await fetch('api/objets');
        const objets = await response.json();
        
        // Exemple pour ajouter chaque marqueur sur la carte Leaflet
        objets.forEach(obj => {
          if (obj.point) {
            const marker = L.marker([obj.point.lat, obj.point.lng]).addTo(this.map);
            marker.bindPopup(`<b>${obj.nom}</b>`);
          }
        });
      } catch (error) {
        console.error("Erreur lors du chargement des objets de départ :", error);
      }
    }
  }
}).mount('#app');