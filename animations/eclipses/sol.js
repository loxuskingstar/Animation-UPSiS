// sol.js : le paysage pendant l'éclipse choisie sur la carte (même lieu, même heure)
(function () {
    'use strict';
    const S = window.Sim, C = window.Calcul, { $, ctx, COUL, nb, borne, melange, disque, halo, texte, trait } = S, RAD = C.RAD;
    // Étoiles brillantes : ascension droite et déclinaison en degrés (J2000)
    const BRILLANTES = { Sirius: [101.3, -16.7], Canopus: [96, -52.7], Arcturus: [213.9, 19.2], Véga: [279.2, 38.8], Capella: [79.2, 46], Rigel: [78.6, -8.2], Procyon: [114.8, 5.2], Bételgeuse: [88.8, 7.4], Altaïr: [297.7, 8.9], Aldébaran: [69, 16.5], Antarès: [247.4, -26.4], Spica: [201.3, -11.2], Pollux: [116.3, 28], Régulus: [152.1, 12], Deneb: [310.4, 45.3] };

    // Hauteur et azimut (depuis le nord vers l'est), en degrés
    function horizon(H, dec, lat) {
        const h = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H));
        return [h / RAD, Math.atan2(-Math.cos(dec) * Math.sin(H), Math.sin(dec) * Math.cos(lat) - Math.cos(dec) * Math.sin(lat) * Math.cos(H)) / RAD];
    }
    // L'air réagit avec retard : moyenne de la part cachée sur l'heure écoulée
    function refroidissement(ecl, L, lon, t) {
        let s = 0, p = 0;
        for (let m = 0; m <= 60; m += 3) { const v = C.vue(C.ombre(ecl, t - m / 60), L, lon), w = Math.exp(-m / 15); p += w; if (v.haut > 0) s += w * C.obscuration(v.sep, v.lune) * v.haut; }
        return 8 * s / p;
    }

    function dessin() {
        const [W, H] = S.taille(), { ecl, place, bilan } = S.etat(), t = S.instant(), o = C.ombre(ecl, t), L = C.latitude(place.lat), v = C.vue(o, L, place.lon);
        const lat = place.lat * RAD, HS = o.mu + place.lon * RAD, dS = Math.asin(o.sd);
        const [alt, az] = horizon(HS, dS, lat); v.hauteur = alt;
        const leve = alt > 0, cache = leve ? C.obscuration(v.sep, v.lune) : 0, type = leve ? C.genre(v.sep, v.lune) : 'aucune', totale = type === 'totale';
        // L'œil s'adapte : le ciel ne paraît sombre que tout près de la totalité
        const jour = borne((alt + 7) / 14, 0, 1), lum = jour * (totale ? 0.1 : Math.max(0.1, Math.pow(1 - cache, 0.14)));

        const sol = H * 0.8, k = (sol - 40) / 90, g = ctx.createLinearGradient(0, 0, 0, sol);
        g.addColorStop(0, melange(COUL.encre, '#7079CC', lum)); g.addColorStop(1, melange('#2A2348', '#D3D6F2', lum));
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

        const pos = (a, z) => { const d = ((z - az + 540) % 360) - 180; return [W / 2 + d * Math.cos(a * RAD) * k * 1.1, sol - a * k, Math.abs(d)]; };
        const [sx, sy] = pos(alt, az);
        // Lueur orangée : tout autour de l'horizon pendant la totalité, du côté du Soleil quand il est bas
        const lueur = (x, a, l) => { ctx.save(); ctx.translate(x, sol); ctx.scale(l, 1); halo(ctx, 0, 0, 0, H * 0.3, '242,150,100', a); ctx.restore(); };
        if (totale) {
            const b = ctx.createLinearGradient(0, sol - H * 0.24, 0, sol + H * 0.03); b.addColorStop(0, 'rgba(242,150,100,0)'); b.addColorStop(1, 'rgba(242,150,100,0.6)');
            ctx.fillStyle = b; ctx.fillRect(0, sol - H * 0.24, W, H * 0.3);
        }
        if (alt < 14 && alt > -9) lueur(sx, 0.75 * (1 - Math.abs(alt - 1) / 14), 2.4);

        const noir = totale ? 1 : Math.max(1 - jour, 0);
        const noms = [];
        const point = (nom, H0, dec, r, a, coul) => {
            const [h, z] = horizon(H0, dec, lat), [x, y, d] = pos(h, z); if (h < 2 || a <= 0 || (d > 110 && h < 60) || Math.hypot(x - sx, y - sy) < 45) return;
            const libre = noms.every(p => Math.abs(p[0] - x) > 80 || Math.abs(p[1] - y) > 16); if (libre) noms.push([x, y]);
            ctx.globalAlpha = a; disque(ctx, x, y, r, coul); if (W > 560 && libre && x > 8 && x < W - 8) { const g = x > W - 100; texte(nom, x + (g ? -r - 7 : r + 7), y + 1, coul, g ? 'right' : 'left', 14); } ctx.globalAlpha = 1;
        };
        for (const n in ecl.planetes) {
            const vis = { Vénus: borne((cache - 0.93) / 0.05, 0, 1), Jupiter: borne((cache - 0.985) / 0.012, 0, 1) }[n] || 0;
            point(n, HS + (ecl.ad - ecl.planetes[n][0]) * RAD, ecl.planetes[n][1] * RAD, n === 'Vénus' ? 4 : n === 'Jupiter' ? 3.2 : 2.2, Math.max(noir, vis), COUL.creme);
        }
        for (const n in BRILLANTES) point(n, HS + (ecl.ad - BRILLANTES[n][0]) * RAD, BRILLANTES[n][1] * RAD, 1.5, noir * 0.75, COUL.lavande);

        const R = borne(H * 0.035, 13, 26), mx = sx + v.dx * R, my = sy - v.dy * R;
        if (alt > -4) {
            if (totale) halo(ctx, sx, sy, R * 0.9, R * 3.4, '250,240,201', 0.95);
            else { halo(ctx, sx, sy, R * 0.8, R * (4 + 5 * (1 - cache)), '255,240,170', Math.max(0.5, 0.75 * Math.pow(1 - cache, 0.3))); disque(ctx, sx, sy, R, '#FFF3B0'); }
            if (cache > 0) { ctx.save(); if (!totale) { ctx.beginPath(); ctx.arc(sx, sy, R + 0.6, 0, S.TAU); ctx.clip(); } disque(ctx, mx, my, v.lune * R, totale ? '#07060F' : melange('#1B1838', '#6F74B8', lum)); ctx.restore(); }
        }

        // Paysage
        const colline = (base, amp, f, ph, coul) => { ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W + 8; x += 8) ctx.lineTo(x, base - amp * (Math.sin(x / W * f + ph) + 0.5 * Math.sin(x / W * f * 2.3 + ph * 2))); ctx.lineTo(W, H); ctx.fillStyle = coul; ctx.fill(); };
        const teinte = (nuit, jourC) => melange(nuit, jourC, lum);
        colline(sol + 4, H * 0.022, 7, 1, teinte('#1C1938', '#8A8EC2')); colline(sol + H * 0.05, H * 0.018, 5, 3.4, teinte('#141127', '#5D6296'));
        const devant = teinte('#0C0A18', '#3C3F6C'); colline(sol + H * 0.105, H * 0.01, 4, 0.4, devant);
        const pied = sol + H * 0.12, u = H * 0.0016, noirs = teinte('#050409', '#1D1A36');
        // Arbre, télescope et observateurs, en silhouettes
        const ax = W * 0.14; ctx.fillStyle = noirs; ctx.fillRect(ax - 5 * u, pied - 90 * u, 10 * u, 95 * u);
        for (const [x, y, r] of [[0, -120, 42], [-32, -95, 30], [32, -98, 32], [-14, -150, 28], [20, -145, 26]]) disque(ctx, ax + x * u, pied + y * u, r * u, noirs);
        const tx = W * 0.83; trait([[tx - 16 * u, pied + 2], [tx, pied - 34 * u], [tx + 16 * u, pied + 2]], noirs, 4 * u);
        const at = -borne(alt, 5, 70) * RAD; ctx.save(); ctx.translate(tx, pied - 38 * u); ctx.rotate(Math.PI - at); ctx.fillStyle = noirs; ctx.fillRect(-24 * u, -7 * u, 56 * u, 14 * u); ctx.restore();
        for (const [x, h] of [[0.7, 1], [0.745, 0.94], [0.775, 0.62], [0.9, 1.03]]) {
            const X = W * x, h2 = 62 * u * h; ctx.fillStyle = noirs; ctx.beginPath(); ctx.roundRect(X - 9 * u * h, pied - h2 * 0.78, 18 * u * h, h2 * 0.82, 7 * u * h); ctx.fill(); disque(ctx, X, pied - h2 * 0.93, 8.5 * u * Math.sqrt(h), noirs);
        }
        // Sous l'arbre, chaque trou du feuillage projette une image renversée du Soleil
        if (leve && !totale && alt > 12) for (let i = 0; i < 13; i++) {
            const x = ax + (-62 + (i * 37) % 130) * u, y = pied + H * 0.018 + (i * 29 % 40) * u, r = Math.max(3.5, 6 * u);
            ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, S.TAU); ctx.clip(); disque(ctx, x, y, r, melange('#3C3F6C', '#FAF0C9', 0.35 + 0.6 * lum)); if (cache > 0) disque(ctx, x - v.dx * r, y + v.dy * r, v.lune * r, devant); ctx.restore();
        }

        S.dessinerCiel(v);
        $('ciel-lieu').textContent = `${place.nom}, ${C.heure(ecl, t, place.tz)}`;
        const reste = totale ? 0 : 100 * (1 - cache), dT = refroidissement(ecl, L, place.lon, t);
        $('g-lumiere').textContent = !leve ? 'Il fait nuit' : totale ? 'Couronne seule' : `${nb(reste, reste < 10 ? 1 : 0)} %`;
        $('g-temp').textContent = dT < 0.5 ? 'Inchangée' : `−${Math.round(dT)} °C`;
        $('g-lunettes').textContent = !leve ? 'Inutiles' : totale ? 'Retrait possible' : 'Obligatoires';
        $('g-lunettes').style.color = leve && !totale ? COUL.corail : '';

        const apres = bilan && t > bilan.max;
        if (!bilan) S.constat('Rien à voir d\'ici', 'Cette éclipse n\'est pas visible depuis ce lieu. Choisissez une autre ville, ou placez-vous là où elle est la plus forte.');
        else if (!leve) S.constat('Le Soleil est couché', 'Déplacez le curseur de l\'heure pour revenir au moment de l\'éclipse.');
        else if (totale) S.constat('La nuit en plein jour', 'Le ciel devient celui d\'un crépuscule, avec une lueur orangée sur tout l\'horizon. Les planètes apparaissent et les oiseaux se taisent souvent.');
        else if (type === 'annulaire') S.constat('L\'anneau de feu', 'Le jour reste clair : l\'anneau suffit à éclairer le paysage. Les lunettes restent indispensables.');
        else if (cache > 0.9) S.constat(apres ? 'La lumière revient' : 'Une lumière étrange', 'Les couleurs deviennent métalliques, les ombres plus nettes, et l\'air fraîchit. Pourtant, il fait encore jour.');
        else if (cache > 0.45) S.constat('Des croissants au sol', 'La lumière baisse un peu. Sous les arbres, chaque petite tache de lumière prend la forme du Soleil entamé.');
        else if (cache > 0) S.constat('Presque rien ne change', 'Sans lunettes d\'éclipse, personne ne remarquerait que la Lune passe devant le Soleil.');
        else S.constat(apres ? 'L\'éclipse est finie' : 'Avant l\'éclipse', 'Le Soleil brille normalement. Lancez la lecture pour suivre l\'éclipse.');
    }
    S.ajouter('sol', { dessin, ciel: 1, fixe: 1, aide: 'Le Soleil est dessiné bien plus gros que dans la réalité.' });
})();
