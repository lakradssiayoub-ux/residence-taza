# Résidence Taza

[Visiter le site](https://lakradssiayoub-ux.github.io/residence-taza/) · [Continuer dans Codex](HANDOFF.md) · [Guide de développement](AGENTS.md)

Site immobilier en français avec catalogue de 45 appartements, plans par étage et trois visites 3D du GH 2 de 49,53 m², 67,17 m² et 103,73 m².

![Les trois immeubles de la résidence](dist/img/32-small.webp)

## Reprendre le projet

Pour gérer votre propre version du site, créez un fork dans votre compte GitHub, ouvrez ce fork dans Codex et utilisez [le message de démarrage](HANDOFF.md). Les nouveaux déploiements du fork sont indépendants du site original hébergé sur ChatGPT Sites.

## Aperçu local

Site statique en français. Ouvrir `dist/index.html` via un serveur HTTP local, par exemple avec `python -m http.server 5173 --directory dist`, puis accéder à http://localhost:5173.

## Visite

La molette et le glissement vertical pilotent la caméra. La lecture automatique, le curseur, la pause et les flèches gauche et droite permettent de parcourir les pièces. Le glissement horizontal fait tourner la maquette ou le regard. Le bouton en forme de cube affiche les trois logements visitables du GH 2.

## Sources

Les plans et perspectives d’Archi Marmar proviennent du dossier « Résidence isolée en R+3 ». Le tableau des surfaces recense 45 appartements et la loge du concierge, comptée à part. Le nom court « Résidence Taza » vient du lotissement. Les contours de repérage sont approximatifs.

Les intérieurs sont des reconstitutions indicatives des plans du GH 2, aux pages 6 et 10 du fichier. La hauteur de plafond, les finitions, le mobilier, les vues depuis les fenêtres et la lumière sont des choix de visualisation. Les cotes et surfaces des plans originaux priment.

## Maintenance

Le dossier `dist` est la version prête à servir par HTTP. Il inclut les plans originaux, les images compressées, les polices et les trois appartements. La visite nécessite WebGL 2. Les plans restent accessibles sans accélération 3D.

Après `npm ci` sous Node 24, exécuter `npm run assets` pour régénérer les images WebP et les textures, puis `npm run build` pour générer les fichiers binaires et compiler le lecteur.

- `src/bake.mjs` définit le mobilier, les cotes, les parcours et le calcul des éclairages. Chaque appartement possède sa géométrie, ses trajectoires et sa carte de lumière dans un seul fichier.
- `src/tour.js` pilote la caméra, le cache des modèles et la résolution adaptative.
- `dist/app.js` gère les interactions, le défilement et le catalogue.
- `src/originals` conserve les perspectives du PDF à leur résolution initiale.
## Publication
Le workflow GitHub Actions vérifie les fichiers avec `npm test` et publie le contenu de `dist/` sur GitHub Pages à chaque envoi sur `main`. Les instructions de configuration sont dans [HANDOFF.md](HANDOFF.md). Les mises à jour GitHub ne modifient pas la démonstration hébergée sur ChatGPT Sites.
