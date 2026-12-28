// contenu/site.js : réglages généraux du site (textes, contact, catégories)
// ⚠️ Ce fichier est public : n'y mettez jamais de mot de passe.
window.SITE = {
    association: 'UPS in Space',
    accroche: 'Le catalogue de médiation scientifique d\'UPS in Space : à lancer dans le navigateur ou à faire venir chez vous.',

    // Contact : une adresse e-mail OU l'adresse d'un formulaire.
    // Tant que les deux sont vides, le bloc et les boutons de contact restent cachés.
    contact: {
        email: '',
        formulaire: ''      // ex. 'https://...'
    },

    // Liens du bas de page (en ajouter autant que voulu)
    liens: [
        { titre: 'GitHub', url: 'https://github.com/UPS-in-Space' }
    ],

    // Catégories du catalogue. Pour en créer une : ajouter une ligne ici, puis utiliser son nom
    // dans le champ « type » de contenu/catalogue.js.
    // icone : 'jeu', 'animation', 'prestation' ou 'etoile'
    // action : texte du bouton principal
    types: {
        jeu:        { nom: 'Jeu',        pluriel: 'Jeux',        icone: 'jeu',        action: 'Jouer' },
        animation:  { nom: 'Animation',  pluriel: 'Animations',  icone: 'animation',  action: 'Lancer l\'animation' },
        prestation: { nom: 'Prestation', pluriel: 'Prestations', icone: 'prestation', action: 'En savoir plus' }
    }
};
