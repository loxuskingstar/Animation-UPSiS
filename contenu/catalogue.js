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

    {
        id: 'simulateur-eclipses',
        type: 'animation',
        titre: 'Simulateur d\'éclipses',
        resume: 'Pourquoi une éclipse est-elle totale, annulaire ou partielle ? Manipulez les astres, suivez les vraies trajectoires et trouvez la prochaine éclipse visible de chez vous.',
        lien: 'animations/eclipses/',
        image: 'assets/vignettes/eclipses.svg',
        fond: 'nuit',
        vedette: true,
        publics: ['Tout public', 'Scolaires'],
        infos: {
            'Support': 'Ordinateur, tablette ou téléphone',
            'Utilisation': 'En autonomie, ou projeté par un animateur'
        },
        description: [
            'Déplacez la Lune et regardez son ombre toucher la Terre, tout en voyant ce qu\'observe une personne au sol.',
            'Choisissez votre ville pour obtenir toutes les éclipses de Soleil et de Lune visibles jusqu\'en 2100, avec les horaires et la part du Soleil cachée. La carte montre leur trajectoire, et la vue au sol fait vivre l\'assombrissement du paysage.',
            'D\'autres vues expliquent pourquoi il n\'y a pas d\'éclipse tous les mois, pourquoi la Lune devient rouge, et à quelles distances se trouvent vraiment les astres.',
            'Pour observer une vraie éclipse, il faut toujours porter des lunettes certifiées ISO 12312-2.'
        ],
        etapes: [
            'Lancer la visite guidée : dix étapes commentées pour découvrir toutes les vues.',
            'Relever les défis : dix énigmes à résoudre en manipulant le simulateur, avec indices et solutions.',
            'Cônes d\'ombre : éloigner la Lune jusqu\'à transformer une éclipse totale en éclipse annulaire.',
            'Au sol : vivre l\'éclipse de 2027 depuis Louxor.',
            'Éclipse de Lune : attraper la Lune, la faire entrer dans l\'ombre, puis enlever l\'atmosphère de la Terre.',
            'Près de chez moi : trouver sa prochaine éclipse.'
        ],
        liens: [
            { titre: 'Les bons gestes pour observer une éclipse', url: 'animations/eclipses/observer.html' },
            { titre: 'Commencer par la visite guidée', url: 'animations/eclipses/?visite' },
            { titre: 'Relever les défis', url: 'animations/eclipses/?defis' },
            { titre: 'Trouver ma prochaine éclipse', url: 'animations/eclipses/#proches' }
        ],
        motsCles: ['éclipse', 'soleil', 'lune', 'ombre', 'pénombre', 'baily', 'nœud', 'lunettes', 'sécurité', 'lune rouge']
    },

    {
        id: 'systeme-solaire-ville',
        type: 'animation',
        titre: 'Le système solaire dans ta ville',
        resume: 'Posez le Soleil devant chez vous : dans quelle rue tombe la Terre, et jusqu\'où faut-il marcher pour atteindre Neptune ?',
        lien: 'animations/systeme-solaire/',
        image: 'assets/vignettes/systeme-solaire.svg',
        fond: 'nuit',
        publics: ['Tout public', 'Scolaires'],
        infos: {
            'Support': 'Ordinateur, tablette ou téléphone',
            'Connexion': 'Internet nécessaire pour la carte',
            'Lieux': 'Toute la France'
        },
        description: [
            'Choisissez un lieu et une échelle : les planètes se placent sur une vraie carte, à la bonne distance, avec la taille qu\'elles auraient. Si le Soleil a la taille d\'une personne, la Terre n\'est plus qu\'une myrtille, à deux minutes de marche.',
            'En option, un encadré compare les tailles du Soleil et des planètes, et la carte montre la ceinture d\'astéroïdes, celle de Kuiper et le nuage d\'Oort, qui commence à des centaines de kilomètres.',
            'Un rayon de lumière traverse ensuite la ville. À cette échelle, il avance moins vite qu\'un piéton.',
            'Le parcours s\'imprime avec les adresses, pour organiser une vraie balade ou poser les planètes dans une cour d\'école.'
        ],
        etapes: [
            'Chercher l\'adresse de l\'école ou du stand et y poser le Soleil.',
            'Faire deviner où tombe la Terre, puis voyager d\'une planète à l\'autre.',
            'Lancer un rayon de lumière.',
            'Placer les planètes à leur vraie position du jour, puis lancer la lecture.',
            'Imprimer le parcours et partir en balade.'
        ],
        motsCles: ['système solaire', 'planètes', 'astéroïdes', 'kuiper', 'oort', 'comètes', 'échelle', 'distance', 'carte', 'balade', 'parcours', 'lumière', 'neptune', 'soleil']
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
