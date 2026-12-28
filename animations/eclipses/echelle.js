// echelle.js : tailles et distances réelles, en kilomètres
(function () {
    'use strict';
    const S = window.Sim, { $, ctx, COUL, nb, disque, halo, texte, trait, forme } = S;
    const TERRE = 12742, LUNE = 3474, D_LUNE = 384400, SOLEIL = 1391400, D_SOLEIL = 149597870;
    const largeur = () => 20000 * Math.pow(9000, S.val('e-zoom') / 100);       // km visibles : de 20 000 à 180 millions
    const km = x => x >= 1e6 ? `${nb(x / 1e6, x < 1e7 ? 1 : 0)} millions de km` : `${Math.round(x / 10 ** Math.floor(Math.log10(x) - 1)) * 10 ** Math.floor(Math.log10(x) - 1)}`.replace(/\B(?=(\d{3})+$)/g, '\u202f') + ' km';
    const metres = m => m >= 1000 ? `${nb(m / 1000)} km` : m >= 10 ? `${Math.round(m)} m` : m >= 1 ? `${nb(m)} m` : m >= 0.1 ? `${Math.round(m * 100)} cm` : m >= 0.01 ? `${nb(m * 100)} cm` : `${nb(m * 1000)} mm`;

    function dessin() {
        const [W, H] = S.taille(), l = largeur(), k = W * 0.8 / l, x0 = W * 0.1, cy = H * 0.5, X = d => x0 + d * k, ta = W < 600 ? 14 : 17;
        ctx.fillStyle = COUL.encre; ctx.fillRect(0, 0, W, H); S.etoiles();
        const rT = TERRE / 2 * k, rL = LUNE / 2 * k, rS = SOLEIL / 2 * k, xT = X(l < 60000 ? TERRE / 2 : 0), xL = X(D_LUNE), xS = X(D_SOLEIL);
        trait([[xT, cy], [Math.min(W, xS), cy]], 'rgba(250,240,201,0.25)', 1, [3, 6]);
        const astre = (x, r, coul, nom, haut) => {
            if (x - r > W) return;
            disque(ctx, x, cy, Math.max(r, 0.7), coul);
            // Trop petit pour être vu : on l'entoure
            if (r < 3) { ctx.beginPath(); ctx.arc(x, cy, 11, 0, S.TAU); ctx.strokeStyle = COUL.corail; ctx.lineWidth = 1.5; ctx.stroke(); }
            texte(nom, Math.max(x, 40), cy + (haut ? -1 : 1) * (Math.max(r, 11) + 18), COUL.creme, 'center', ta);
        };
        if (xL - LUNE * k < W && xL - xT > 30) {
            // Cône d'ombre de la Lune, longueur moyenne à la nouvelle Lune
            const bout = xL - 374000 * k; forme([[xL, cy - rL], [bout, cy], [xL, cy + rL]], 'rgba(242,163,154,0.55)');
        }
        if (xS - rS < W) halo(ctx, xS, cy, rS, Math.max(rS * 4, 26), '255,222,59', 0.5);
        const proches = xL - xT < 60;
        astre(xT, rT, COUL.lavande, proches ? 'Terre et Lune' : 'Terre'); if (!proches) astre(xL, rL, COUL.creme, 'Lune'); astre(xS, rS, COUL.soleil, 'Soleil');
        const cote = (a, b, t) => { const y = cy - H * 0.2; if (b > W || b - a < 120) return; trait([[a, y], [b, y]], COUL.lavande, 1.5); for (const x of [a, b]) trait([[x, y - 6], [x, y + 6]], COUL.lavande, 1.5); texte(t, (a + b) / 2, y - 18, COUL.creme, 'center', ta); };
        cote(xT, xL, W < 600 ? '384 400 km' : '384 400 km, soit 30 fois la Terre'); cote(xT, xS, W < 600 ? '150 millions de km' : '150 millions de km, soit 8 min 20 s à la vitesse de la lumière');
        if (xL > W) texte('Lune, plus loin →', W - 16, cy + H * 0.2, COUL.lavande, 'right', ta); else if (xS - rS > W) texte('Soleil, bien plus loin →', W - 16, cy + H * 0.2, COUL.lavande, 'right', ta);

        const o = S.val('e-objet') / TERRE;
        $('e-lune').textContent = metres(LUNE * o); $('e-dlune').textContent = metres(D_LUNE * o); $('e-soleil').textContent = metres(SOLEIL * o); $('e-dsoleil').textContent = metres(D_SOLEIL * o);
        if (l < 345000) S.constat('La Terre, notre point de départ', 'Elle mesure 12 742 km de diamètre. Prenez du recul jusqu\'à voir apparaître la Lune : elle est plus loin qu\'on ne l\'imagine.');
        else if (l < 6e6) S.constat('La Terre et la Lune', 'On pourrait aligner 30 Terres entre les deux. L\'ombre de la Lune, en corail, est une aiguille dont la pointe atteint à peine la Terre : voilà pourquoi la totalité est si rare.');
        else if (l < 1.45e8) S.constat('Presque rien', 'Il n\'y a que du vide entre le couple Terre-Lune et le Soleil. Continuez à reculer.');
        else S.constat('Une incroyable coïncidence', 'Le Soleil est environ 400 fois plus large que la Lune, mais aussi 400 fois plus loin. Dans notre ciel, ils ont donc presque la même taille.');
    }
    $('e-objet').addEventListener('change', () => S.redessiner());
    S.ajouter('echelle', { dessin, fixe: 1, lectures: { 'e-zoom': () => `${km(largeur())} de large` } });
})();
