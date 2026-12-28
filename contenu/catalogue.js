// contenu/catalogue.js : LA liste des animations, jeux et prestations
// ---------------------------------------------------------------------------
// Pour ajouter une entrée : copier un bloc { ... }, le coller dans la liste, changer les textes.
// L'ordre de la liste est l'ordre d'affichage. Vérifier ensuite avec : node outils/verifier.js
//
// OBLIGATOIRE
//   id         nom court unique, en minuscules sans espace ni accent (sert d'adresse : fiche.html?id=...)
//   type       'jeu', 'animation' ou 'prestation' (catégories définies dans contenu/site.js)
//   titre      nom affiché
//   resume     une ou deux phrases, affichées sur la carte
//
// FACULTATIF (un champ absent n'est simplement pas affiché)
//   lien         où mène le bouton principal :
//                  - animation codée dans ce site : 'animations/mon-animation/'
//                  - animation hébergée ailleurs  : 'https://...'
//                  - prestation sans page web     : ne pas mettre de lien (le bouton devient « Nous contacter »)
//   action       texte du bouton principal, s'il doit être différent de celui de la catégorie
//   image        ex. 'assets/vignettes/mon-image.jpg'. Sans image, une constellation unique est dessinée.
//   cadrage      'contenir' pour un logo (image entière) ; sinon l'image remplit le cadre
//   fond         couleur de la vignette : 'ardoise' (défaut), 'nuit', 'creme' ou 'soleil'
//   vedette      true : grande carte sur toute la largeur
//   statut       'brouillon' : visible seulement sur index.html?brouillons=1
//                'bientot'   : visible, avec la mention « Bientôt disponible » et sans bouton
//   publics      liste, sert aussi de filtre : ['Tout public', 'Scolaires']
//   infos        informations pratiques, libellés libres : { 'Durée': '1 h', 'Lieu': 'En salle' }
//   description  liste de paragraphes
//   etapes       déroulé, dans l'ordre
//   materiel     liste de ce qu'il faut prévoir
//   liens        liens secondaires : [{ titre: 'Mode d\'emploi', url: '...' }]
//   motsCles     mots en plus pour la recherche (non affichés)
// ---------------------------------------------------------------------------
window.CATALOGUE = [
    {
        id: 'questions-pour-un-astronome',
        type: 'jeu',
        titre: 'Questions pour un Astronome',
        resume: 'Un quiz d\'astronomie en direct : un grand écran, les téléphones des équipes comme buzzers, et un animateur qui mène la partie.',
        lien: 'https://ups-in-space.github.io/Question-pour-un-astronome/',
        image: 'assets/vignettes/questions-pour-un-astronome.png',
        cadrage: 'contenir',
        vedette: true,
        publics: ['Tout public', 'Scolaires'],
        infos: {
            'Durée': 'Réglable, avec des modèles de 30 min ou 1 h',
            'Participants': 'En équipes ou chacun pour soi',
            'Animation': 'Un animateur, ou en autonomie avec le mode stand'
        },
        description: [
            'Les équipes scannent un QR code et leur téléphone devient un buzzer. Rien à installer, aucun compte à créer : tout se passe dans le navigateur.',
            'Le quiz de base se joue en trois manches. D\'autres quiz sont prêts à jouer (Système solaire, missions spatiales, constellations, sons de l\'espace), et un éditeur permet de créer les siens.',
            'Une version enfants allonge les minuteurs et retire les points négatifs.'
        ],
        etapes: [
            'Ouvrir le jeu sur l\'ordinateur relié au grand écran.',
            'Chaque équipe scanne le QR code et choisit son nom.',
            'L\'animateur lance la partie et valide les réponses, à l\'écran ou depuis son téléphone.'
        ],
        materiel: [
            'Un ordinateur relié à un vidéoprojecteur ou à une télévision',
            'Une connexion Internet',
            'Un téléphone par équipe'
        ],
        liens: [
            { titre: 'Mode d\'emploi', url: 'https://ups-in-space.github.io/Question-pour-un-astronome/aide.html' },
            { titre: 'Créer un quiz', url: 'https://ups-in-space.github.io/Question-pour-un-astronome/editor.html' },
            { titre: 'Code source', url: 'https://github.com/UPS-in-Space/Question-pour-un-astronome' }
        ],
        motsCles: ['quizz', 'buzzer', 'astronomie', 'soirée', 'stand']
    },

    // --- Exemples à copier (brouillons : invisibles pour le public) ---------------------------
    {
        id: 'exemple-animation',
        statut: 'brouillon',
        type: 'animation',
        titre: 'Exemple : animation codée dans ce site',
        resume: 'Son code est dans le dossier animations/modele. À copier pour démarrer une nouvelle animation.',
        lien: 'animations/modele/',
        publics: ['Tout public'],
        infos: { 'Durée': '10 min' }
    },
    {
        id: 'exemple-prestation',
        statut: 'brouillon',
        type: 'prestation',
        titre: 'Exemple : prestation sur place',
        resume: 'Une prestation n\'a pas forcément de page web : sa fiche présente le déroulé et le matériel.',
        fond: 'creme',
        publics: ['Scolaires'],
        infos: { 'Durée': 'À préciser', 'Lieu': 'À préciser' },
        etapes: ['Première étape', 'Deuxième étape'],
        materiel: ['Une salle', 'Une prise électrique']
    }
];
