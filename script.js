//carte
var map = L.map('map', {zoomControl: false}).setView([47.45, -1.18], 10);

//ordre pour que les points soient au dessus des régions 
map.createPane('RegionPane'); 
map.getPane('RegionPane').style.zIndex = 400;

map.createPane('pointPane'); 
map.getPane('pointPane').style.zIndex = 650; 

//style de base
function styledebase(){
    return{
        color : '#333',
        weight : 1.5,        
        fillColor : "transparent", 
        opacity : 0.6,
        dashArray : '5.5' 
    }
}

//fond de carte
var osm_archi = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, attribution: '© OpenStreetMap'
}).addTo(map);

//bank des variables
var allMarker = [];
var markCluster = L.markerClusterGroup({
    spiderfyOnMaxZoom: true,
    showCoverageOnHover: false,
    zoomToBoundsOnClick: true,
    maxClusterRadius: 30,
    removeOutsideVisibleBounds: true,
    iconCreateFunction: function(cluster) {
        return L.divIcon({ 
            html: '<div>' + cluster.getChildCount() + '</div>', 
            className: 'mon-cluster', 
            iconSize: L.point(40, 40) 
        });
    }
});
map.addLayer(markCluster); 


var PointFixe = null;

//région
fetch('https://raw.githubusercontent.com/gregoiredavid/france-geojson/master/regions.geojson')
    .then(response => response.json())
    .then(data => {
        L.geoJSON(data, {
            pane: 'RegionPane', 
            style: function() {
                return {
                    color: "#333",       
                    weight: 1.5,         
                    fillColor: "transparent", 
                    opacity: 0.6,
                    dashArray : '5.5'         
                };
            },
            onEachFeature : function(feature, layer){
                layer.on ('click', function(e) {
                    if (PointFixe === null){
                        map.fitBounds(e.target.getBounds());
                    }
                });
                layer.on ('mouseover', function() {this.setStyle({ weight : 3, color : '#5f5f5f', fillOpacity : null, dashArray : null}); this.bringToFront()});
                layer.on ('mouseout', function() {this.setStyle (styledebase()); });
            }
        }).addTo(map);
    }) // <--- Correction ici : fermeture du bloc .then
    .catch(error => console.error('Erreur lors du chargement des régions :', error));

L.control.scale({imperial : false, position : 'bottomright'}).addTo(map);

//Chargement CSV
var googlesheetUrl = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vR7FpjuzSBuxEfoV8zB939V-kv1XbfbdSqv-6ZcYy_Nwxdsnx9M40UVOxDs8LZjd1lkYki14Nkkzwmh/pub?gid=679751388&single=true&output=csv';

function stylePoints(typeStr) {
    if (!typeStr) return {typeSimple : "Autre", color : "grey" };
    let typeSimple = "Autre";
    let color = "gray";
    const isSport = typeStr.includes("Sportif");
    const isCult = typeStr.includes("Culturel");
    const isEns = typeStr.includes("Enseignement");
    const isLoge = typeStr.includes("Logement");
    const isTert = typeStr.includes("Tertiaire");
    const isSant = typeStr.includes("Sante / EHPAD");

    if (isSport){ typeSimple = "Sportif"; color = "#c75252"; } 
    else if (isCult){ typeSimple = "Culture"; color = "#6ac1db"; } 
    else if (isEns){ typeSimple = "Enseignement"; color = "#6cd494"; }
    else if (isLoge){ typeSimple = "Logement"; color = "#e293de"; }
    else if (isTert){ typeSimple = "Tertiaire"; color = "#d2e28c"; }
    else if (isSant){ typeSimple = "Sante / EHPAD"; color = "#e6be75"; }
    return {typeSimple, color};
}

// MAJ du panneau
function MAJPanneauPosition() {
    
    if (PointFixe === null) return;

    var panneau = document.getElementById('info-panneau');
    
    var PixelClick = map.latLngToContainerPoint(PointFixe);
    
    var largeurEcran = map.getSize().x;
    var hauteurEcran = map.getSize().y;

    
    var largeurPanneau = 400; 
    var hauteurPanneau = 300; 
    var marge = 15;

    //suppression du panneau quand il sort de l'écran
    if (PixelClick.x < -100 || PixelClick.x > largeurEcran + 100 || 
        PixelClick.y < -100 || PixelClick.y > hauteurEcran + 100) {
        panneau.style.display = 'none';
        return;
    }
    
    panneau.style.display = 'block';

    panneau.style.top = 'auto';
    panneau.style.bottom = 'auto';
    panneau.style.right = 'auto';
    panneau.style.left = 'auto';

    //Positionnement Latéral
    if (PixelClick.x > largeurEcran / 2) {
        panneau.style.right = (largeurEcran - PixelClick.x + marge) + 'px';
    } else {
        panneau.style.left = (PixelClick.x + marge) + 'px';
    }

    // positionnement vertical
    var positionhaut = PixelClick.y - (hauteurPanneau / 2);

    if(positionhaut < 10) { positionhaut = 10; }
    
    var limiteBas = hauteurEcran - hauteurPanneau - 10;
    if (positionhaut > limiteBas) { positionhaut = limiteBas; }

    panneau.style.top = positionhaut + 'px';
}


map.on('move', MAJPanneauPosition);
map.on('zoom', MAJPanneauPosition);


map.on('click', function (){
    PointFixe = null;
    document.getElementById('info-panneau').style.display = 'none';
});


// Chargement des points
function chargementdespoints(data) {
    data.forEach(function(projet){
        if(projet.lat && projet.long) {
            var lat = parseFloat (projet.lat.replace (',','.'));
            var long = parseFloat (projet.long.replace (',','.'));

            if (!isNaN(lat) && !isNaN(long)) {
                var styleInfo = stylePoints(projet.Type);

                var marker = L.circleMarker([lat, long], {
                    pane : 'pointPane', 
                    radius : 7,
                    color : 'white',
                    weight : 1, 
                    fillColor : styleInfo.color,
                    opacity : 1,
                    fillOpacity : 1,
                });

                marker.dataProjet = projet;

                //clique sur le point
                marker.on('click', function(e){
                    L.DomEvent.stopPropagation(e);
                                                
                    var data = e.target.dataProjet;
                    var panneau = document.getElementById('info-panneau');
                    
                    // Remplissage HTML / texte
                    document.getElementById('titre-panneau').innerText = data.Nom; 
                    document.getElementById('contenu-panneau').innerText = data.Architect + "\nCoût : "+data.Montant + "\nLivraison : "+data.Livraison;

                    //intégration de l'image 
                    var photo = document.getElementById('photo-panneau')

                    if (data.ID_Photo && data.ID_Photo !==""){
                        var lienDrive = "https://lh3.googleusercontent.com/d/" + data.ID_Photo;
                        photo.src = lienDrive;
                        photo.style.display = 'block';

                        } else {
                            photo.style.display = 'none';
                        }
                    
                    //panneau clicable
                    if (data.lien && data.lien !==""){
                        panneau.style.cursor = 'pointer';
                        panneau.onclick = function(){
                            window.open(data.lien, '_blank')
                        };
                    } else {
                        panneau.style.cursor = 'default';
                        panneau.onclick = null;
                    }
                    
                    PointFixe = e.latlng;
                    MAJPanneauPosition();
                });

                markCluster.addLayer(marker);
            }
        }
    });
} 

//bandeau Haut
function bandeauHaut(listeCategories, data, nombreTotalProjet){
    const conteneur = document.getElementById('Les-boutons-haut');
    if (conteneur) {
        conteneur.innerHTML = "";
        const NBBouton = `Tout (${nombreTotalProjet})`;
        creerBouton(NBBouton, "all", conteneur, data);

        listeCategories.forEach(categorie => {
            creerBouton (categorie, categorie, conteneur, data);
        });
    }
}

function panneauLateral(listeCategories, data, nombreTotalProjet){
    const conteneur = document.getElementById('Les-boutons-lateraux');
    if (conteneur) {
        conteneur.innerHTML = "";
        const NBBouton = `Tout  | ${nombreTotalProjet}`;
        creerBouton(NBBouton, "all", conteneur, data);

        listeCategories.forEach(categorie => {
            creerBouton (categorie, categorie, conteneur, data);
        });
    }
}


//function de filtre et nettoyage 
function filtreBouton(critere, dataComplet){
    markCluster.clearLayers();
    let dataFiltre = [];
    if (critere === "all"){
        dataFiltre = dataComplet; 
    } else {
        dataFiltre = dataComplet.filter(function(projet){
            return projet.Type && projet.Type.includes(critere);
        });
    }
    chargementdespoints(dataFiltre);
}

function creerBouton(nomAffiché, valeurReelle, parent, dataComplet,) {
    const btn = document.createElement('div');
    btn.className = 'Style-boutons'; 
    btn.innerText = nomAffiché;

    if(valeurReelle !== "all"){
        const styleAll = stylePoints(valeurReelle);
        btn.style.border = `1.5px solid ${styleAll.color}`;
    } else {
        btn.style.border = `1px solid #333`;
    }
    
    btn.addEventListener('click', function() {
        document.querySelectorAll('.Style-boutons').forEach(b => b.classList.remove('actif'));
        this.classList.add('actif');

        filtreBouton(valeurReelle, dataComplet);
    });

    parent.appendChild(btn);
}

function appelGeneral(){
    Papa.parse(googlesheetUrl, {
        download : true, 
        header : true, 
        complete : function (results){
            const data = results.data;

            //compte pour "tout"
            let nombreTotalProjet = 0; 
            data.forEach(ligne => {
                if (ligne.lat && ligne.long && ligne.lat.trim() !== "" && ligne.long.trim() !== ""){
                    nombreTotalProjet++;
                }
            });

            chargementdespoints(data);
            const listeBouton = new Set (); 

            data.forEach(ligne => {
                if (ligne.Type && ligne.Type.trim() !==""){
                    listeBouton.add(ligne.Type.trim());
                }
            });

            const listeTrie = Array.from(listeBouton).sort();

            bandeauHaut(listeTrie, data, nombreTotalProjet);
            panneauLateral(listeTrie, data, nombreTotalProjet);
        }
    })
}

appelGeneral();