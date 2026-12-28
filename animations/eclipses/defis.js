// defis.js : mode défi. Chaque défi place le simulateur dans une situation, puis surveille la réussite.
//   faire : situation de départ ; reussi : objectif atteint ? ; solution : réglages qui le résolvent
(function () {
    'use strict';
    const S = window.Sim, C = window.Calcul, { $ } = S;
    const TENUE = 700;                     // ms : l'objectif doit être tenu, pas seulement traversé
    const regler = o => { for (const id in o) $(id).value = o[id]; };
    // Réglages des cônes d'ombre : tout revient à l'origine, sauf ce qui est précisé
    const cones = o => { document.querySelectorAll('[data-pour="ombre"] input').forEach(i => { i.value = i.defaultValue; }); regler({ 'o-exemple': '', ...o }); };
    const soleil = (nom, id) => { S.choisirLieu(S.ville(nom)); S.choisirEclipse(id); };

    const DEFIS = [
        {
            mode: 'ombre', titre: 'Éteindre l\'anneau', texte: 'L\'observateur voit un anneau de Soleil autour de la Lune. Transformez cette éclipse annulaire en éclipse totale.',
            indice: 'Pour cacher tout le Soleil, la Lune doit paraître plus grande. Que se passe-t-il quand un objet se rapproche ?',
            bravo: 'Plus la Lune est proche, plus elle paraît grande. Sa distance à la Terre varie vraiment, d\'environ 356 000 à 407 000 km.',
            faire: () => cones({ 'o-dist': 28 }), reussi: m => m.type === 'totale', solution: () => cones({ 'o-dist': 21 })
        },
        {
            mode: 'orbite', titre: 'Le point de rencontre', texte: 'Une éclipse n\'est possible que si la Lune est presque dans le plan de l\'orbite terrestre. Amenez-la à moins de 1° de ce plan, sans toucher à l\'inclinaison.',
            indice: 'Le trait corail mesure l\'écart entre la Lune et le plan. Il disparaît en deux points de l\'orbite, marqués en jaune.',
            bravo: 'Ces deux points s\'appellent les nœuds. La Lune passe par l\'un d\'eux toutes les deux semaines environ.',
            faire: () => regler({ 'b-lune': 75, 'b-incl': 18 }), reussi: () => S.val('b-incl') >= 5 && Math.abs(Math.sin(S.val('b-lune') * C.RAD) * Math.sin(S.val('b-incl') * C.RAD)) < Math.sin(C.RAD), solution: () => regler({ 'b-lune': 180 })
        },
        {
            mode: 'ombre', titre: 'Raté !', texte: 'La plupart des nouvelles Lunes ne donnent aucune éclipse. Faites passer l\'ombre et la pénombre entièrement à côté de la Terre.',
            indice: 'Gardez la Lune à la même distance et changez sa hauteur, presque jusqu\'au bout.',
            bravo: 'Il suffit que la Lune passe trop haut ou trop bas. C\'est ce qui arrive à la plupart des nouvelles Lunes, car son orbite est inclinée.',
            faire: () => cones({ 'o-dist': 22 }), reussi: m => m.terre === 'aucune', solution: () => cones({ 'o-dist': 22, 'o-haut': 10 })
        },
        {
            mode: 'ombre', titre: 'Livraison d\'ombre', texte: 'Cette fois, l\'observateur ne bouge pas : il reste à 40° nord. Déplacez la Lune pour lui offrir une éclipse totale.',
            indice: 'Montez la Lune petit à petit, en regardant où la pointe de l\'ombre touche la Terre. Si vous voyez un anneau, rapprochez-la.',
            bravo: 'L\'ombre ne couvre qu\'une toute petite partie de la Terre. Un léger déplacement de la Lune suffit pour qu\'une autre région en profite.',
            faire: () => cones({ 'o-dist': 21, 'o-lat': 40 }), reussi: m => m.type === 'totale' && Math.abs(S.val('o-lat') - 40) < 0.5, solution: () => cones({ 'o-dist': 20, 'o-haut': 4.42, 'o-lat': 40 })
        },
        {
            mode: 'saisons', titre: 'Dans l\'ombre de la Terre', texte: 'Placez la Terre et la Lune pour provoquer une éclipse de Lune.',
            indice: 'Il faut deux conditions : la Terre sur un arc jaune, et la Lune à l\'opposé du Soleil, donc une pleine Lune, environ 15 jours après la nouvelle Lune.',
            bravo: 'Une éclipse de Lune demande une pleine Lune pendant une saison d\'éclipses. Deux semaines avant ou après, une éclipse de Soleil a lieu quelque part.',
            faire: () => regler({ 's-terre': 90, 's-lune': 4, 's-lat': 0 }), reussi: m => m.saison === 'lune', solution: () => regler({ 's-terre': 182.5, 's-lune': 14.77 })
        },
        {
            mode: 'sol', titre: 'Sans lunettes', texte: 'Vous êtes à Louxor, le 2 août 2027. Trouvez un moment où l\'on peut retirer ses lunettes d\'éclipse.',
            indice: 'Un seul moment convient : quand le Soleil est entièrement caché. Avancez doucement vers 13 h, en surveillant la part du Soleil cachée.',
            bravo: 'On ne retire ses lunettes que pendant la totalité. Au premier rayon qui revient, on les remet aussitôt.',
            faire: () => { soleil('Louxor', '2027-08-02'); S.placer(S.etat().bilan.debut); }, reussi: (m, e) => m.type === 'totale' && e.ecl.id === '2027-08-02', solution: () => { soleil('Louxor', '2027-08-02'); }
        },
        {
            mode: 'relief', titre: 'Le diamant', texte: 'Au tout début et à la toute fin de la totalité, un seul point de lumière brille au bord de la Lune. Arrêtez-la à l\'un de ces instants, sans aplanir ses montagnes.',
            indice: 'C\'est plus facile à la fin : traversez la totalité, puis avancez très lentement jusqu\'au retour du premier rayon.',
            bravo: 'C\'est l\'anneau de diamant : un unique rayon passe au fond d\'une vallée, au bord de la Lune. En vrai, il ne dure qu\'un instant.',
            faire: () => regler({ 'r-temps': -28, 'r-relief': 6 }), reussi: m => m.relief === 'diamant' && S.val('r-relief') >= 2, solution: () => regler({ 'r-temps': 3.5, 'r-relief': 6 })
        },
        {
            mode: 'carte', titre: 'Plus de six minutes', texte: 'Le 2 août 2027, la nuit en plein jour dépassera six minutes à certains endroits. Trouvez-en un.',
            indice: 'Restez sur la ligne jaune, au centre de la bande. La durée est la plus longue vers le milieu du trajet, en Égypte.',
            bravo: 'La durée est maximale au centre de la bande, vers le milieu du trajet. Il faudra attendre 2114 pour retrouver une totalité aussi longue.',
            faire: () => { S.recadrer(); soleil('Toulouse', '2027-08-02'); }, reussi: (m, e) => e.ecl.id === '2027-08-02' && !!e.bilan && e.bilan.type === 'totale' && e.bilan.duree >= 360, solution: () => soleil('Louxor', '2027-08-02')
        },
        {
            mode: 'lune', titre: 'Chasseur de Lune rouge', texte: 'Le 31 décembre 2028, la Lune deviendra rouge, mais Mexico ne la verra pas. Trouvez une ville et une heure pour l\'admirer.',
            indice: 'Il doit faire nuit pendant l\'éclipse. Essayez l\'Asie, puis cherchez l\'heure où la Lune est entièrement dans l\'ombre.',
            bravo: 'Une éclipse de Lune se voit de partout où la Lune est levée, soit environ la moitié de la Terre en même temps.',
            faire: () => { S.choisirLieu(S.ville('Mexico')); S.lune.choisir('2028-12-31'); regler({ 'l-temps': 60 }); },
            reussi: (m, e) => { const l = S.lune.etat(); return l.e.id === '2028-12-31' && l.phase === 'totale' && C.hauteurLune(l.e, l.t, e.place.lat, e.place.lon) > 0; },
            solution: () => { S.choisirLieu(S.ville('Tokyo')); S.lune.choisir('2028-12-31'); }
        },
        {
            mode: 'proches', titre: 'Paris dans la nuit', texte: 'Une éclipse totale passera sur Paris avant la fin du siècle. Trouvez-la et ouvrez-la sur la carte.',
            indice: 'Choisissez Paris, puis affichez « Les plus spectaculaires ». Cherchez une éclipse de Soleil totale et cliquez dessus.',
            bravo: 'Deux éclipses totales passeront sur Paris : le 3 septembre 2081 et le 23 septembre 2090. En un même lieu, il faut attendre près de 400 ans en moyenne.',
            faire: () => { regler({ 'p-filtre': '' }); soleil('Toulouse', '2027-08-02'); }, reussi: (m, e) => ['carte', 'sol'].includes(e.mode) && e.place.nom === 'Paris' && !!e.bilan && e.bilan.type === 'totale', solution: () => { soleil('Paris', '2081-09-03'); S.choisirMode('carte'); }
        }
    ];

    const total = DEFIS.length;
    // etat : cherche (en cours), gagne ou montre (solution affichée) ; faits : vrai si réussi
    let n = -1, etat = '', aide = false, faits = new Set(), attente = 0, presse = false;

    $('defi-points').innerHTML = DEFIS.map((d, i) => `<li><button type="button" data-i="${i}">${i + 1}</button></li>`).join('');
    const points = [...$('defi-points').querySelectorAll('button')];
    const pluriel = k => `${k} réussi${k > 1 ? 's' : ''}`;

    function afficher() {
        const d = DEFIS[n], fini = etat === 'bilan';
        $('defi').dataset.etat = etat;
        $('defi-etape').textContent = fini ? 'Bilan' : `Défi ${n + 1} sur ${total}, ${pluriel(faits.size)}`;
        $('defi-titre').textContent = fini ? (faits.size === total ? 'Sans faute !' : `${faits.size} défi${faits.size > 1 ? 's' : ''} sur ${total}`) : etat === 'gagne' ? 'Réussi !' : etat === 'montre' ? 'La solution' : d.titre;
        $('defi-texte').textContent = fini ? (faits.size === total ? 'Vous avez résolu tous les défis. Les éclipses n\'ont plus de secret pour vous.' : 'Choisissez un numéro pour reprendre un défi, ou recommencez depuis le début.') : etat === 'cherche' ? d.texte : d.bravo;
        $('defi-indice').hidden = !(etat === 'cherche' && aide); $('defi-indice').textContent = fini ? '' : d.indice;
        $('defi-aide').hidden = etat !== 'cherche'; $('defi-aide').textContent = aide ? 'Voir la solution' : 'Un indice';
        $('defi-refaire').hidden = etat !== 'montre';
        $('defi-suivant').textContent = fini ? 'Recommencer' : etat === 'cherche' ? 'Passer' : n === total - 1 ? 'Voir le bilan' : 'Défi suivant';
        points.forEach((b, i) => {
            b.classList.toggle('fait', faits.has(i));
            if (i === n && !fini) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
            b.setAttribute('aria-label', `Défi ${i + 1} : ${DEFIS[i].titre}${faits.has(i) ? ', réussi' : ''}`);
        });
    }
    function voirCarte() { document.querySelector('.panneau').scrollTop = 0; if (window.innerWidth <= 860) window.scrollTo({ top: 0 }); }
    function annuler() { clearTimeout(attente); attente = 0; }
    function montrer(i) {
        annuler(); S.quitterVisite();
        n = i; etat = 'cherche'; aide = false; document.body.dataset.defi = i + 1;
        S.choisirMode(DEFIS[i].mode); DEFIS[i].faire(); S.redessiner();
        $('defi').hidden = false; $('defis').setAttribute('aria-pressed', 'true'); $('defi-bravo').hidden = true;
        afficher(); voirCarte(); $('defi-titre').focus({ preventScroll: true });
    }
    function quitter() {
        annuler(); n = -1; etat = ''; delete document.body.dataset.defi;
        $('defi').hidden = $('defi-bravo').hidden = true; $('defis').setAttribute('aria-pressed', 'false');
    }
    function bilan() { annuler(); etat = 'bilan'; $('defi-bravo').hidden = true; afficher(); voirCarte(); $('defi-titre').focus({ preventScroll: true }); }

    // Appelé après chaque dessin : l'objectif est-il atteint, et depuis assez longtemps ?
    const atteint = () => { const e = S.etat(); return (e.mode === DEFIS[n].mode || DEFIS[n].mode === 'proches') && DEFIS[n].reussi(e.mesure, e); };
    function surveiller() {
        if (etat !== 'cherche') return;
        if (!atteint()) return annuler();
        if (!attente) attente = setTimeout(valider, TENUE);
    }
    function valider() {
        attente = 0; if (etat !== 'cherche' || !atteint()) return;
        if (presse) { attente = setTimeout(valider, 150); return; }     // on attend que le curseur soit lâché
        S.arreter(); faits.add(n); etat = 'gagne'; $('defi-bravo').hidden = false; afficher(); voirCarte();
    }
    S.apresDessin(surveiller);
    window.addEventListener('pointerdown', () => { presse = true; }, true);
    for (const t of ['pointerup', 'pointercancel']) window.addEventListener(t, () => { presse = false; }, true);
    window.addEventListener('blur', e => { if (e.target === window) presse = false; });

    $('defis').addEventListener('click', () => { if (n >= 0) return quitter(); faits = new Set(); montrer(0); });
    $('defi-points').addEventListener('click', e => { const b = e.target.closest('button'); if (b) montrer(+b.dataset.i); });
    $('defi-aide').addEventListener('click', () => {
        if (!aide) { aide = true; return afficher(); }
        annuler(); etat = 'montre'; if (S.etat().mode !== DEFIS[n].mode) S.choisirMode(DEFIS[n].mode);
        S.arreter(); DEFIS[n].solution(); S.redessiner(); afficher(); voirCarte(); $('defi-titre').focus({ preventScroll: true });
    });
    $('defi-refaire').addEventListener('click', () => montrer(n));
    $('defi-suivant').addEventListener('click', () => {
        if (etat === 'bilan') { faits = new Set(); return montrer(0); }
        if (n === total - 1) return bilan();
        montrer(n + 1);
    });
    $('defi-fin').addEventListener('click', () => { quitter(); $('defis').focus({ preventScroll: true }); });
    $('visite').addEventListener('click', quitter);
    if (new URLSearchParams(location.search).has('defis')) document.addEventListener('DOMContentLoaded', () => montrer(0));
    S.defis = { DEFIS, montrer, etat: () => ({ n, etat, faits: faits.size }) };
})();
