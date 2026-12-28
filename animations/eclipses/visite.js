// visite.js : visite guidée. Chaque étape choisit une vue, ses réglages, et peut lancer la lecture.
(function () {
    'use strict';
    const S = window.Sim, C = window.Calcul, { $ } = S;
    const regler = (o) => { for (const id in o) $(id).value = o[id]; };
    const lire = mode => document.querySelector(`.mode[data-pour~="${mode}"] .lecture`).click();
    const ETAPES = [
        { mode: 'ombre', titre: 'Trois astres alignés', texte: 'Lors d\'une éclipse de Soleil, la Lune passe entre le Soleil et la Terre. Son ombre touche le sol en un petit endroit : là, et seulement là, le Soleil disparaît. Changez la position de l\'observateur pour en sortir.', faire: () => regler({ 'o-exemple': '', 'o-dist': 21, 'o-haut': 0, 'o-lat': 0 }) },
        { mode: 'ombre', titre: 'L\'anneau de feu', texte: 'La distance de la Lune varie. Quand elle est loin, son ombre s\'arrête avant le sol et la Lune paraît trop petite pour cacher tout le Soleil. Rapprochez-la pour retrouver une éclipse totale.', faire: () => regler({ 'o-exemple': '', 'o-dist': 28, 'o-haut': 0, 'o-lat': 0 }) },
        { mode: 'echelle', titre: 'La vraie échelle', texte: 'Le schéma précédent trichait beaucoup. Voici les vraies tailles et les vraies distances, de la Terre jusqu\'au Soleil.', faire: () => { regler({ 'e-zoom': 30 }); lire('echelle'); } },
        { mode: 'orbite', titre: 'Pourquoi pas tous les mois ?', texte: 'L\'orbite de la Lune est inclinée. La plupart du temps, la Lune passe au-dessus ou en dessous de l\'alignement. Ici, l\'inclinaison est exagérée : ramenez-la à 5,1° pour voir la réalité.', faire: () => { regler({ 'b-incl': 18, 'b-lune': 20 }); lire('orbite'); } },
        { mode: 'saisons', titre: 'Les saisons d\'éclipses', texte: 'Deux fois par an environ, le Soleil s\'aligne avec les points où la Lune traverse le plan. Suivez la Terre : quand elle passe sur un arc jaune, une éclipse devient possible.', faire: () => { regler({ 's-terre': 60, 's-lune': 0, 's-lat': 0 }); lire('saisons'); } },
        { mode: 'carte', titre: 'L\'ombre en voyage', texte: 'Voici la vraie trajectoire du 2 août 2027. L\'ombre traverse la Terre en quelques heures, du détroit de Gibraltar à la péninsule Arabique. Cliquez n\'importe où pour savoir ce qu\'on y verra.', faire: () => { S.choisirLieu(S.ville('Toulouse')); S.choisirEclipse('2027-08-02'); regler({ 'c-temps': 200 }); lire('carte'); } },
        { mode: 'sol', titre: 'Sous l\'ombre, à Louxor', texte: 'Regardez le paysage plus que le Soleil. Le jour résiste longtemps, puis tout bascule en quelques secondes : le ciel s\'assombrit et des planètes apparaissent.', faire: () => { S.choisirLieu(S.ville('Louxor')); S.choisirEclipse('2027-08-02'); const { bilan } = S.etat(); S.placer(bilan.max - 0.9); lire('sol'); } },
        { mode: 'relief', titre: 'Le diamant', texte: 'Juste avant la totalité, les derniers rayons passent entre les montagnes de la Lune. Ce sont les grains de Baily, puis l\'anneau de diamant.', faire: () => { regler({ 'r-temps': -16, 'r-relief': 6 }); lire('relief'); } },
        { mode: 'lune', titre: 'Et la Lune ?', texte: 'Deux semaines avant ou après, c\'est parfois la Lune qui traverse l\'ombre de la Terre et devient rouge. Tout le monde peut la voir là où il fait nuit, à l\'œil nu et sans danger.', faire: () => { S.lune.regler({ passage: -3, haut: 0.15 }); lire('lune'); } },
        { mode: 'proches', titre: 'À vous de jouer', texte: 'Choisissez votre ville pour trouver votre prochaine éclipse. Et avant de lever les yeux vers le Soleil, lisez les bons gestes, en bas de ce panneau.', faire: () => { S.choisirLieu(S.ville('Toulouse')); } }
    ];
    let n = -1;
    function montrer(i) {
        n = i; const e = ETAPES[i]; S.choisirMode(e.mode); e.faire(); S.redessiner();
        $('guide').hidden = false; $('guide-etape').textContent = `Étape ${i + 1} sur ${ETAPES.length}`; $('guide-titre').textContent = e.titre; $('guide-texte').textContent = e.texte;
        $('guide-avant').hidden = i === 0; $('guide-apres').textContent = i === ETAPES.length - 1 ? 'Terminer' : 'Suivant'; $('guide-fin').hidden = i === ETAPES.length - 1;
        document.querySelector('.panneau').scrollTop = 0; if (window.innerWidth <= 860) window.scrollTo({ top: 0 });
        $('guide-titre').focus({ preventScroll: true }); $('visite').textContent = 'Recommencer';
    }
    function fermer() { n = -1; $('guide').hidden = true; $('visite').textContent = 'Visite guidée'; }
    function quitter() { fermer(); $('visite').focus({ preventScroll: true }); }
    S.quitterVisite = fermer;
    $('visite').addEventListener('click', () => montrer(0));
    $('guide-avant').addEventListener('click', () => montrer(n - 1));
    $('guide-apres').addEventListener('click', () => n === ETAPES.length - 1 ? quitter() : montrer(n + 1));
    $('guide-fin').addEventListener('click', quitter);
    // Changer de vue soi-même quitte la visite
    document.querySelector('.onglets').addEventListener('click', e => { if (n >= 0 && e.target.closest('button')) fermer(); });
    if (new URLSearchParams(location.search).has('visite')) document.addEventListener('DOMContentLoaded', () => montrer(0));
})();
