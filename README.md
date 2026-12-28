# Animations UPS in Space

Le catalogue des animations, jeux et prestations de médiation scientifique d'UPS in Space.
Site statique : rien à installer ni à compiler, il suffit d'ouvrir `index.html`.

## Ajouter une entrée au catalogue

Tout se passe dans [`contenu/catalogue.js`](contenu/catalogue.js). Copier un bloc `{ ... }`, changer les textes, enregistrer.
Quatre champs suffisent :

```js
{
    id: 'mon-animation',
    type: 'animation',            // 'jeu', 'animation' ou 'prestation'
    titre: 'Mon animation',
    resume: 'Une ou deux phrases de présentation.',
    lien: 'https://exemple.fr'    // facultatif
},
```

Tous les champs facultatifs (durée, public, déroulé, matériel, image…) sont expliqués en haut du fichier.

| Cas | Champ `lien` |
|---|---|
| Animation hébergée ailleurs | `'https://...'` |
| Animation codée dans ce site | `'animations/mon-animation/'` |
| Prestation sans page web | pas de `lien` : le bouton devient « Nous contacter » |

Vérifier ensuite : `node outils/verifier.js` (champs oubliés, fichiers introuvables, erreurs de syntaxe).

## Coder une animation dans ce site

1. Copier le dossier `animations/modele` et le renommer, par exemple `animations/phases-de-la-lune`.
2. Écrire l'animation dans `index.html`, `style.css` et `script.js`. Les couleurs, boutons et étoiles de la charte viennent de `css/theme.css`.
3. L'ajouter au catalogue avec `lien: 'animations/phases-de-la-lune/'`.

### Simulateur d'éclipses

`animations/eclipses/` :

| Fichier | Rôle |
|---|---|
| `calcul.js` | Géométrie des éclipses, sans affichage |
| `simulateur.js` | Cœur de l'animation et vues Cônes d'ombre, Carte, Saisons, Orbite, Grains de Baily |
| `sol.js`, `lune.js`, `proches.js`, `echelle.js` | Une vue par fichier, ajoutée avec `Sim.ajouter()` |
| `visite.js` | Textes et étapes de la visite guidée |
| `defis.js` | Mode défi : énoncés, indices, objectifs et solutions |
| `observer.html` | Les bons gestes pour observer, imprimable |
| `donnees/` | Éclipses, côtes et villes (ajouter une ville : `villes.js`) |

Les éclipses de 2025 à 2100 sont calculées par [`outils/eclipses.py`](outils/eclipses.py).
Adresses utiles : `?visite` lance la visite guidée ; `?defis` lance les défis ; `#carte`, `#sol`, `#lune`, `#proches`… ouvrent une vue.
Sources : éphémérides DE440 de la NASA/JPL et contours Natural Earth (domaine public).

### Le système solaire dans ta ville

`animations/systeme-solaire/` :

| Fichier | Rôle |
|---|---|
| `planetes.js` | Tailles, distances, anecdotes, objets de comparaison et calculs d'échelle |
| `carte.js` | Carte déplaçable |
| `systeme.js` | Affichage, voyage, rayon de lumière, recherche et impression |

La carte, les photos aériennes et les adresses viennent de la [Géoplateforme de l'IGN](https://geoservices.ign.fr/) : gratuit et sans clé, mais limité à la France et à une utilisation connectée.
Les positions réelles des planètes utilisent les éléments orbitaux approchés du JPL (NASA).
Le bouton « Copier le lien » donne une adresse qui rouvre la carte avec les mêmes réglages.

## Préparer sans publier

Avec `statut: 'brouillon'`, une entrée n'apparaît que sur `index.html?brouillons=1`. Deux exemples y sont déjà.
Elle est cachée, pas secrète : le fichier reste public. Avec `statut: 'bientot'`, elle est annoncée « Bientôt disponible ».

## Régler le site

[`contenu/site.js`](contenu/site.js) : phrase d'accueil, contact, liens du bas de page et catégories.
**Le contact est vide pour l'instant** : les boutons « Nous contacter » apparaîtront une fois l'adresse remplie.

## Mettre en ligne (GitHub Pages)

Dans le dépôt : *Settings › Pages › Deploy from a branch*, branche `main`, dossier `/ (root)`.

## Fichiers

| Chemin | Rôle |
|---|---|
| `contenu/` | Les textes : à modifier au quotidien |
| `animations/` | Les animations codées dans ce site |
| `assets/vignettes/` | Les images des cartes |
| `index.html`, `fiche.html`, `css/`, `js/` | Le fonctionnement du site |

La charte graphique vient de [Questions pour un Astronome](https://github.com/UPS-in-Space/Question-pour-un-astronome).
Polices Chau Philomene One et Josefin Sans : SIL Open Font License 1.1.
