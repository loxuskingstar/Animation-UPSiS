// calcul.js : géométrie des éclipses (aucun affichage ici)
// Pour la carte : éléments de Bessel (donnees/eclipses.js). Heures t en heures TU depuis e.h0, angles en radians.
(function () {
    'use strict';
    const RAD = Math.PI / 180;
    const EXC2 = 0.00669438;                 // aplatissement de la Terre (e²)
    const poly = (c, t) => c.reduceRight((s, k) => s * t + k, 0);

    // Position de l'ombre à l'instant t
    function ombre(e, t) {
        const d = poly(e.d, t);
        return { x: poly(e.x, t), y: poly(e.y, t), sd: Math.sin(d), cd: Math.cos(d), mu: poly(e.mu, t), l1: poly(e.l1, t), l2: poly(e.l2, t), tf1: e.tf1, tf2: e.tf2 };
    }

    // Coordonnées géocentriques d'un lieu, à calculer une seule fois par latitude
    function latitude(latDeg) {
        const s = Math.sin(latDeg * RAD), c = Math.cos(latDeg * RAD), n = 1 / Math.sqrt(1 - EXC2 * s * s);
        return { rs: n * (1 - EXC2) * s, rc: n * c };
    }

    // Ce que voit un observateur. Unité : le rayon apparent du Soleil.
    //   sep : distance entre les centres ; lune : rayon apparent de la Lune
    //   dx, dy : décalage de la Lune, zénith en haut ; haut : sinus de la hauteur du Soleil
    function vue(o, L, lonDeg) {
        const H = o.mu + lonDeg * RAD, sh = Math.sin(H), ch = Math.cos(H);
        const xi = L.rc * sh, eta = L.rs * o.cd - L.rc * o.sd * ch, zeta = L.rs * o.sd + L.rc * o.cd * ch;
        const L1 = o.l1 - zeta * o.tf1, L2 = o.l2 - zeta * o.tf2, k = 2 / (L1 + L2);
        const u = (o.x - xi) * k, v = (o.y - eta) * k, n = Math.hypot(xi, eta) || 1;
        return {
            sep: Math.hypot(u, v), lune: (L1 - L2) / (L1 + L2), haut: zeta,
            dx: (-u * eta + v * xi) / n, dy: (u * xi + v * eta) / n
        };
    }

    // Part de la surface du Soleil cachée (0 à 1)
    function obscuration(sep, r) {
        if (sep >= 1 + r) return 0;
        if (sep <= Math.abs(1 - r)) return Math.min(1, r * r);
        const a = Math.acos((sep * sep + 1 - r * r) / (2 * sep)), b = Math.acos((sep * sep + r * r - 1) / (2 * sep * r));
        return (a - Math.sin(2 * a) / 2 + r * r * (b - Math.sin(2 * b) / 2)) / Math.PI;
    }
    function genre(sep, r) {
        if (sep >= 1 + r) return 'aucune';
        if (r >= 1 && sep <= r - 1) return 'totale';
        if (r < 1 && sep <= 1 - r) return 'annulaire';
        return 'partielle';
    }

    // Point de la Terre situé sur l'axe de l'ombre : [lon, lat] en degrés, ou null si l'axe passe à côté
    function centre(e, t) {
        const o = ombre(e, t), w = 1 / Math.sqrt(1 - EXC2 * o.cd * o.cd), y1 = w * o.y, B2 = 1 - o.x * o.x - y1 * y1;
        if (B2 < 0) return null;
        const B = Math.sqrt(B2), b1 = w * o.sd, b2 = Math.sqrt(1 - EXC2) * w * o.cd;
        const s = B * b1 + y1 * b2, lat = Math.atan(Math.tan(Math.asin(s)) / Math.sqrt(1 - EXC2));
        const H = Math.atan2(o.x, B * b2 - y1 * b1);
        return [normaliser((H - o.mu) / RAD), lat / RAD];
    }
    const normaliser = lon => ((lon + 180) % 360 + 360) % 360 - 180;

    // Premier et dernier instant où un test est vrai, dans les 4 h autour de h0
    function plage(test, a = -4, b = 4, pas = 1 / 60) {
        let t0 = null, t1 = null;
        for (let t = a; t <= b; t += pas) if (test(t)) { if (t0 === null) t0 = t; t1 = t; }
        if (t0 === null) return null;
        const bord = (hors, dans) => { for (let i = 0; i < 16; i++) { const m = (hors + dans) / 2; if (test(m)) dans = m; else hors = m; } return dans; };
        return [bord(t0 - pas, t0), bord(t1 + pas, t1)];
    }

    // Minimum de la distance Soleil-Lune pour un lieu, autour de l'instant t
    function plusProche(e, L, lon, t, demi) {
        let a = t - demi, b = t + demi;
        const f = x => vue(ombre(e, x), L, lon).sep;
        for (let i = 0; i < 26; i++) { const p = a + (b - a) / 3, q = b - (b - a) / 3; if (f(p) < f(q)) b = q; else a = p; }
        return (a + b) / 2;
    }

    // Résumé pour un lieu : maximum visible (Soleil levé), début, fin, durée de la phase centrale
    function lieu(e, lat, lon) {
        const L = latitude(lat);
        const visible = t => { const v = vue(ombre(e, t), L, lon); return v.haut > 0 && v.sep < 1 + v.lune; };
        const p = plage(visible);
        if (!p) return null;
        let t = p[0], mieux = Infinity;
        for (let i = 0; i <= 120; i++) { const q = p[0] + (p[1] - p[0]) * i / 120, s = vue(ombre(e, q), L, lon).sep; if (s < mieux) { mieux = s; t = q; } }
        const fin = plusProche(e, L, lon, t, 0.03);
        if (fin >= p[0] && fin <= p[1]) t = fin;
        const v = vue(ombre(e, t), L, lon), type = genre(v.sep, v.lune);
        let duree = 0;
        if (type === 'totale' || type === 'annulaire') {
            const c = plage(q => { const w = vue(ombre(e, q), L, lon); return w.haut > 0 && genre(w.sep, w.lune) === type; }, t - 0.15, t + 0.15, 1 / 600);
            duree = c ? (c[1] - c[0]) * 3600 : 0;
        }
        return { debut: p[0], fin: p[1], max: t, type, cache: obscuration(v.sep, v.lune), duree, hauteur: Math.asin(Math.min(1, v.haut)) / RAD };
    }

    // Trajectoire : instants de passage, ligne centrale, bords de la bande de totalité (ou d'annularité)
    function trajet(e) {
        const terre = plage(t => { const o = ombre(e, t); return Math.hypot(o.x, o.y) < 1 + o.l1; });
        const axe = plage(t => centre(e, t) !== null);
        // Éclipse partielle partout : pas de ligne centrale
        if (!axe) return { debut: terre[0], fin: terre[1], ligne: [], nord: [], sud: [] };
        const ligne = [], nord = [], sud = [], n = 160;
        for (let i = 0; i <= n; i++) {
            // Points resserrés aux extrémités, où l'ombre va très vite
            const t = axe[0] + (axe[1] - axe[0]) * (1 - Math.cos(Math.PI * i / n)) / 2;
            const c = centre(e, t);
            if (c) ligne.push([...c, t]);
        }
        ligne.forEach((c, i) => {
            const p = ligne[Math.max(0, i - 1)], q = ligne[Math.min(ligne.length - 1, i + 1)], k = Math.cos(c[1] * RAD) || 0.01;
            const dx = normaliser(q[0] - p[0]) * k, dy = q[1] - p[1], n2 = Math.hypot(dx, dy) || 1, nx = -dy / n2, ny = dx / n2;
            for (const [cote, sens] of [[nord, 1], [sud, -1]]) {
                let a = 0, b = 5;
                const dedans = r => {
                    const L = latitude(c[1] + sens * ny * r), lon = c[0] + sens * nx * r / k;
                    const v = vue(ombre(e, plusProche(e, L, lon, c[2], 0.12)), L, lon);
                    return v.sep < Math.abs(1 - v.lune);
                };
                for (let j = 0; j < 12; j++) { const m = (a + b) / 2; if (dedans(m)) a = m; else b = m; }
                cote.push([c[0] + sens * nx * a / k, c[1] + sens * ny * a]);
            }
        });
        return { debut: terre[0], fin: terre[1], ligne, nord, sud };
    }

    // Lieu où l'éclipse est la plus forte : [lon, lat, t]
    function pointMax(e) {
        let t = 0, g = Infinity;
        for (let q = -3; q <= 3; q += 1 / 120) { const o = ombre(e, q), d = Math.hypot(o.x, o.y); if (d < g) { g = d; t = q; } }
        const ecart = q => { const o = ombre(e, q); return Math.hypot(o.x, o.y); };
        for (let a = t - 0.02, b = t + 0.02, i = 0; i < 30; i++) { const p = a + (b - a) / 3, q = b - (b - a) / 3; if (ecart(p) < ecart(q)) b = q; else a = p; t = (a + b) / 2; }
        g = ecart(t);
        const c = centre(e, t);
        if (c) return [...c, t];
        // L'axe passe à côté de la Terre : point du bord le plus proche
        const o = ombre(e, t), x = o.x / g * 0.9999, y = o.y / g * 0.9999, z = Math.sqrt(1 - x * x - y * y);
        const lat = Math.asin(y * o.cd + z * o.sd), H = Math.atan2(x, z * o.cd - y * o.sd);
        return [normaliser((H - o.mu) / RAD), lat / RAD, t];
    }

    // --- Éclipses de Lune (angles en degrés, dx vers l'est, dy vers le nord) ---
    function etatLune(e, t) {
        const dx = poly(e.dx, t), dy = poly(e.dy, t);
        return { dx, dy, sep: Math.hypot(dx, dy), ro: e.ro, rp: e.rp, rl: e.rl };
    }
    function hauteurLune(e, t, lat, lon) {
        const d = poly(e.dec, t) * RAD, H = (poly(e.H, t) + lon) * RAD, f = lat * RAD;
        const h = Math.asin(Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.cos(H));
        return h / RAD - 0.95 * Math.cos(h);      // parallaxe : la Lune est vue un peu plus bas
    }
    function contactsLune(e) {
        const sous = r => plage(t => etatLune(e, t).sep < r);
        let max = 0, m = Infinity;
        for (let t = -2; t <= 2; t += 1 / 240) { const s = etatLune(e, t).sep; if (s < m) { m = s; max = t; } }
        return { penombre: sous(e.rp + e.rl), partielle: sous(e.ro + e.rl), totale: e.genre === 'totale' ? sous(e.ro - e.rl) : null, max, grandeur: (e.ro + e.rl - m) / (2 * e.rl) };
    }

    // --- Dates et heures ---
    const instantMs = (e, t) => Date.UTC(e.date[0], e.date[1] - 1, e.date[2]) + (e.h0 + t) * 3600e3;
    const formats = {};
    const format = (cle, tz, o) => formats[cle + tz] || (formats[cle + tz] = new Intl.DateTimeFormat('fr-FR', { timeZone: tz || 'UTC', ...o }));
    // Heure du lieu si son fuseau est connu, sinon temps universel (TU)
    function heure(e, t, tz) {
        const p = Object.fromEntries(format('h', tz, { hour: 'numeric', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(instantMs(e, t) + 30e3)).map(x => [x.type, x.value]));
        return `${+p.hour} h ${p.minute}${tz ? '' : ' TU'}`;
    }
    const jour = (e, t, tz) => format('j', tz, { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(instantMs(e, t))).replace(/^1 /, '1er ');

    const Calcul = { RAD, ombre, latitude, vue, obscuration, genre, centre, trajet, lieu, pointMax, heure, jour, instantMs, normaliser, etatLune, hauteurLune, contactsLune };
    if (typeof module !== 'undefined') module.exports = Calcul; else window.Calcul = Calcul;
})();
