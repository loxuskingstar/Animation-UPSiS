// simulateur.js : cœur de l'animation (dessin, réglages, lecture) et cinq premières vues.
// Les autres vues s'ajoutent avec Sim.ajouter() : sol.js, lune.js, proches.js, echelle.js.
// visite.js et defis.js pilotent ces vues.
// Les calculs sont dans calcul.js.
(function () {
    'use strict';
    const $ = id => document.getElementById(id);
    const { RAD, ombre, latitude, vue, obscuration, genre, trajet, lieu, pointMax, heure, jour, normaliser } = window.Calcul;
    const TAU = Math.PI * 2;
    const COUL = { encre: '#0F0D1D', marine: '#191631', surface: '#221F40', surface2: '#2C2952', ardoise: '#585C89', lavande: '#A6A9D1', creme: '#FAF0C9', soleil: '#FFDE3B', corail: '#F2A39A' };
    const nb = (x, d = 1) => x.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
    const val = id => parseFloat($(id).value);
    const borne = (x, a, b) => Math.max(a, Math.min(b, x));

    const scene = $('scene'), ctx = scene.getContext('2d'), ciel = $('ciel'), cc = ciel.getContext('2d');
    let W = 0, H = 0, mode = 'ombre';
    const mesure = {}, suivis = [];        // ce que montre le dernier dessin, et fonctions à prévenir (défis)
    const NOMS = { totale: 'Éclipse totale', annulaire: 'Éclipse annulaire', partielle: 'Éclipse partielle', aucune: 'Pas d\'éclipse' };

    // --- Outils de dessin -------------------------------------------------------------------
    function ajuster(c, x) {
        const r = c.getBoundingClientRect(), k = Math.min(2, window.devicePixelRatio || 1), w = Math.round(r.width * k), h = Math.round(r.height * k);
        if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
        x.setTransform(k, 0, 0, k, 0, 0);
        return [r.width, r.height];
    }
    function disque(x, X, Y, r, couleur) { x.beginPath(); x.arc(X, Y, Math.max(0, r), 0, TAU); x.fillStyle = couleur; x.fill(); }
    function halo(x, X, Y, r0, r1, rgb, a) {
        const g = x.createRadialGradient(X, Y, r0, X, Y, r1);
        g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(0.35, `rgba(${rgb},${a * 0.35})`); g.addColorStop(1, `rgba(${rgb},0)`);
        disque(x, X, Y, r1, g);
    }
    function texte(t, X, Y, couleur = COUL.creme, align = 'center', taille = 16) {
        ctx.font = `600 ${taille}px 'Josefin Sans', sans-serif`; ctx.textAlign = align; ctx.textBaseline = 'middle';
        ctx.fillStyle = couleur; ctx.fillText(t, X, Y);
    }
    function trait(points, couleur, l = 1, tirets = []) {
        ctx.beginPath(); points.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
        ctx.strokeStyle = couleur; ctx.lineWidth = l; ctx.setLineDash(tirets); ctx.stroke(); ctx.setLineDash([]);
    }
    function forme(points, couleur) { ctx.beginPath(); points.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.fillStyle = couleur; ctx.fill(); }
    const melange = (a, b, t) => 'rgb(' + [1, 3, 5].map(i => Math.round(parseInt(a.substr(i, 2), 16) * (1 - t) + parseInt(b.substr(i, 2), 16) * t)).join() + ')';

    const ETOILES = (() => { let g = 7; const a = () => (g = (g * 16807) % 2147483647) / 2147483647; return Array.from({ length: 90 }, () => [a(), a(), 0.4 + a() * 0.9, 0.15 + a() * 0.45]); })();
    function etoiles() { for (const [x, y, r, a] of ETOILES) disque(ctx, x * W, y * H, r, `rgba(250,240,201,${a})`); }

    // --- Déplacement et zoom ----------------------------------------------------------------
    const vues = {};
    const camera = () => vues[mode] || (vues[mode] = { z: 1, x: 0, y: 0 });
    const ecran = (X, Y) => { const c = camera(); return [(X - W / 2) * c.z + W / 2 + c.x, (Y - H / 2) * c.z + H / 2 + c.y]; };
    function zoomer(f, X = W / 2, Y = H / 2) {
        if (!CONF[mode].zoom) return;
        const c = camera(), z = borne(c.z * f, mode === 'carte' ? 0.3 : 0.6, mode === 'carte' ? 14 : 8), q = z / c.z;
        c.x = (X - W / 2) * (1 - q) + c.x * q; c.y = (Y - H / 2) * (1 - q) + c.y * q; c.z = z;
        redessiner();
    }

    // --- Vue du ciel : unité = rayon apparent du Soleil -------------------------------------
    //  v : { sep, lune, dx, dy, hauteur (degrés, facultatif) }
    function dessinerCiel(v) {
        const [w, h] = ajuster(ciel, cc), R = h * 0.27, X = w / 2, Y = h / 2;
        const couche = v.hauteur !== undefined && v.hauteur <= 0;
        const type = couche ? 'aucune' : genre(v.sep, v.lune), cache = couche ? 0 : obscuration(v.sep, v.lune);
        const nuit = type === 'totale' ? 1 : Math.pow(cache, 5) * 0.75;
        cc.fillStyle = couche ? COUL.encre : melange(COUL.ardoise, COUL.encre, nuit); cc.fillRect(0, 0, w, h);
        if (!couche) {
            if (type === 'totale') halo(cc, X, Y, R * 0.9, R * 2.4, '250,240,201', 0.95);
            else halo(cc, X, Y, R * 0.9, R * 1.9, '255,222,59', 0.45 * (1 - cache * 0.7));
            disque(cc, X, Y, R, COUL.soleil);
            const mx = X + v.dx * R, my = Y - v.dy * R;
            disque(cc, mx, my, v.lune * R, melange('#3B3D66', COUL.encre, Math.max(nuit, cache > 0 ? 0.35 : 0)));
            if (v.hauteur !== undefined) {
                const sol = Y + v.hauteur / 0.266 * R;
                if (sol < h) { cc.fillStyle = COUL.marine; cc.fillRect(0, sol, w, h - sol); cc.fillStyle = COUL.lavande; cc.fillRect(0, sol, w, 1); }
            }
        }
        mesure.type = type;
        $('ciel-type').textContent = couche ? 'Soleil couché' : NOMS[type];
        // Une éclipse presque totale ne doit pas s'afficher « 100 % »
        $('ciel-cache').textContent = couche ? 'Le Soleil est sous l\'horizon.' : `${nb(type === 'totale' ? 100 : Math.min(99.9, Math.floor(cache * 1000) / 10))} % du Soleil caché`;
        return type;
    }
    function constat(titre, txt) {
        if ($('constat-titre').textContent !== titre) $('constat-titre').textContent = titre;
        if ($('constat-texte').textContent !== txt) $('constat-texte').textContent = txt;
    }

    // --- 1. Cônes d'ombre -------------------------------------------------------------------
    // Repère : Soleil à l'origine, Terre à droite, y vers le haut
    const EXEMPLES = {
        1999: { d: 20.5, h: 5.13, lat: 49 }, 2023: { d: 26.5, h: 2.21, lat: 20 }, 2026: { d: 21, h: 4.55, lat: 42 },
        2027: { d: 19.5, h: 4, lat: 35 }, 2081: { d: 20.8, h: 4.96, lat: 47 }
    };
    function depuisSol(p, latDeg) {
        const a = latDeg * RAD, ox = p.ds - p.rt * Math.cos(a), oy = p.rt * Math.sin(a), mx = p.ds - p.dl;
        const aS = Math.asin(Math.min(1, p.rs / Math.hypot(ox, oy))), aL = Math.asin(Math.min(1, p.rl / Math.hypot(ox - mx, p.h - oy)));
        const dy = (Math.atan2(p.h - oy, ox - mx) - Math.atan2(-oy, ox)) / aS;
        return { sep: Math.abs(dy), lune: aL / aS, dx: 0, dy, ox, oy };
    }
    function dessinerOmbre() {
        const p = { rs: val('o-rs'), rt: val('o-rt'), rl: val('o-rl'), ds: val('o-ds'), dl: val('o-dist'), h: val('o-haut') };
        const marge = W < 600 ? 14 : 50, s = Math.min((W - 2 * marge) / (p.ds + p.rs + p.rt), H / 34), x0 = (W - s * (p.ds + p.rt - p.rs)) / 2;
        const P = (x, y) => ecran(x0 + x * s, H / 2 - y * s), k = s * camera().z;
        const M = [p.ds - p.dl, p.h], D = Math.hypot(...M), ux = M[0] / D, uy = M[1] / D, LOIN = p.ds * 3;

        // Fond éclairci : c'est l'espace éclairé par le Soleil, pour que l'ombre et la pénombre ressortent
        ctx.fillStyle = '#3B3C69'; ctx.fillRect(0, 0, W, H); etoiles();

        // Tangentes communes aux deux disques. ext : cône d'ombre ; sinon pénombre
        const bord = (ext, sens) => {
            const c = borne((ext ? p.rs - p.rl : -(p.rs + p.rl)) / D, -1, 1), q = sens * Math.sqrt(1 - c * c), nx = ux * c - uy * q, ny = uy * c + ux * q, r = ext ? p.rs : -p.rs;
            const a = [M[0] + p.rl * nx, M[1] + p.rl * ny], dx = a[0] - r * nx, dy = a[1] - r * ny, n = Math.hypot(dx, dy);
            return [a, [a[0] + dx / n * LOIN, a[1] + dy / n * LOIN]];
        };
        const [p1, p2] = [bord(false, 1), bord(false, -1)], [o1, o2] = [bord(true, 1), bord(true, -1)];
        const poly = (pts, c) => forme(pts.map(q => P(...q)), c);
        poly([p1[0], p1[1], p2[1], p2[0]], 'rgba(15,13,29,0.45)');
        if (p.rs > p.rl) {
            const r = p.rl / (p.rs - p.rl), pointe = [M[0] * (1 + r), M[1] * (1 + r)];
            poly([pointe, o1[1], o2[1]], 'rgba(255,222,59,0.2)');
            poly([o1[0], pointe, o2[0]], COUL.encre);
        } else poly([o1[0], o1[1], o2[1], o2[0]], COUL.encre);

        // Derrière la Terre : son ombre
        const [tx, ty] = P(p.ds, 0), rt = p.rt * k;
        ctx.fillStyle = COUL.marine; ctx.fillRect(tx, ty - rt, Math.max(0, W - tx) + 10, rt * 2);

        const [sx, sy] = P(0, 0), rs = p.rs * k, [lx, ly] = P(...M);
        trait([[sx, sy], [tx, ty]], 'rgba(250,240,201,0.18)', 1, [5, 6]);
        halo(ctx, sx, sy, rs * 0.9, rs * 1.7, '255,222,59', 0.5); disque(ctx, sx, sy, rs, COUL.soleil);
        disque(ctx, tx, ty, rt, COUL.ardoise);
        ctx.save(); ctx.beginPath(); ctx.arc(tx, ty, rt, 0, TAU); ctx.clip(); ctx.fillStyle = 'rgba(15,13,29,0.55)'; ctx.fillRect(tx, ty - rt, rt, rt * 2); ctx.restore();
        disque(ctx, lx, ly, p.rl * k, COUL.lavande);
        ctx.save(); ctx.beginPath(); ctx.arc(lx, ly, p.rl * k, 0, TAU); ctx.clip(); ctx.fillStyle = 'rgba(15,13,29,0.6)'; ctx.fillRect(lx, ly - p.rl * k, p.rl * k, p.rl * k * 2); ctx.restore();

        // Lumière reçue au sol, latitude par latitude ; on en déduit ce qui se passe sur Terre
        const compte = { totale: 0, annulaire: 0, partielle: 0, aucune: 0 };
        ctx.lineWidth = borne(rt * 0.09, 3, 9);
        for (let lat = -89.75; lat < 90; lat += 0.5) {
            const v = depuisSol(p, lat), g = genre(v.sep, v.lune); compte[g]++;
            const a = Math.PI + lat * RAD;
            ctx.beginPath(); ctx.arc(tx, ty, rt, a - 0.0065, a + 0.0065);
            ctx.strokeStyle = g === 'annulaire' ? COUL.soleil : g === 'totale' ? '#000' : melange(COUL.creme, COUL.encre, obscuration(v.sep, v.lune)); ctx.stroke();
        }

        const v = depuisSol(p, val('o-lat')), [ox, oy] = P(v.ox, v.oy);
        trait([[ox, oy], [sx, sy]], 'rgba(242,163,154,0.45)', 1.5, [2, 5]);
        disque(ctx, ox, oy, 7, COUL.encre); disque(ctx, ox, oy, 5, COUL.corail);

        const ta = W < 600 ? 14 : 17;
        texte('Soleil', sx, sy + rs + 20, COUL.creme, 'center', ta); texte('Terre', tx, ty + rt + 20, COUL.creme, 'center', ta);
        texte('Lune', lx, ly - p.rl * k - 14, COUL.creme, 'center', ta);

        dessinerCiel(v);
        const t = compte.totale ? 'totale' : compte.annulaire ? 'annulaire' : compte.partielle ? 'partielle' : 'aucune';
        mesure.terre = t;
        constat({ totale: 'Totale quelque part sur Terre', annulaire: 'Annulaire quelque part sur Terre', partielle: 'Seulement partielle', aucune: 'L\'ombre manque la Terre' }[t], {
            totale: 'La pointe du cône d\'ombre touche le sol. Dans cette petite zone, la Lune cache tout le Soleil.',
            annulaire: 'La Lune est trop loin : son cône d\'ombre s\'arrête avant le sol et un anneau de Soleil reste visible.',
            partielle: 'L\'ombre passe à côté de la Terre, mais la pénombre la touche encore.',
            aucune: 'La Lune passe trop haut ou trop bas. C\'est ce qui arrive à la plupart des nouvelles Lunes.'
        }[t]);
    }

    // --- 2. Carte ---------------------------------------------------------------------------
    const CADRES = { '1999-08-11': [22, 42, 120], '2023-10-14': [-88, 18, 125], '2026-08-12': [-12, 56, 100], '2027-08-02': [22, 27, 120], '2028-01-26': [-38, 22, 125], '2081-09-03': [45, 32, 130] };
    const TERRE = new Path2D();
    for (const a of window.TERRES) { for (let i = 0; i < a.length; i += 2) i ? TERRE.lineTo(a[i] / 10, a[i + 1] / 10) : TERRE.moveTo(a[i] / 10, a[i + 1] / 10); TERRE.closePath(); }
    const VILLES = window.VILLES, trajets = {}, voile = document.createElement('canvas'), vx = voile.getContext('2d');
    let ecl = null, tr = null, place = null, bilan = null, sommet = null, projection = null;

    const instant = () => tr.debut + (tr.fin - tr.debut) * val('c-temps') / 1000;
    const placer = t => { $('c-temps').value = Math.round((t - tr.debut) / (tr.fin - tr.debut) * 1000); };
    function choisirEclipse(id, recadrer = true) {
        ecl = window.ECLIPSES.find(e => e.id === id);
        tr = trajets[id] || (trajets[id] = trajet(ecl)); sommet = pointMax(ecl);
        $('c-eclipse').value = id;
        if (recadrer) vues.carte = null;
        choisirLieu(place);
    }
    function choisirLieu(p) {
        place = p; bilan = lieu(ecl, p.lat, p.lon);
        placer(bilan ? bilan.max : sommet[2]);
        const i = VILLES.findIndex(v => v[0] === p.nom);
        document.querySelectorAll('.choix-lieu').forEach(s => {
            const libre = s.querySelector('[value="-1"]');
            libre.hidden = libre.disabled = i >= 0; libre.textContent = i >= 0 ? '' : p.nom; s.value = String(i);
        });
        $('c-max').disabled = !bilan;
    }
    function dessinerCarte() {
        const m = tr.ligne[tr.ligne.length >> 1] || sommet, [lon0, lat0, large] = CADRES[ecl.id] || [m[0], borne(m[1], -45, 50), 130], kc = Math.cos(borne(lat0, -50, 50) * RAD), s = Math.max(W / (large * kc), H / 150);
        const c = camera(), K = s * c.z;
        const P = (lon, lat) => ecran(W / 2 + (lon - lon0) * kc * s, H / 2 - (lat - lat0) * s);
        const [ox, oy] = P(0, 0), inv = (X, Y) => [(X - ox) / (K * kc), (oy - Y) / K];
        projection = inv;
        const t = instant(), o = ombre(ecl, t), couleur = COUL.soleil;

        ctx.fillStyle = COUL.encre; ctx.fillRect(0, 0, W, H);
        const [, yN] = P(0, 90), [, yS] = P(0, -90); ctx.fillStyle = COUL.ardoise; ctx.fillRect(0, yN, W, yS - yN);
        const tours = []; for (let i = Math.floor((inv(0, 0)[0] + 180) / 360); i <= Math.floor((inv(W, 0)[0] + 180) / 360); i++) tours.push(i * 360);
        for (const d of tours) {
            ctx.save(); ctx.translate(...P(d, 0)); ctx.scale(K * kc, -K); ctx.fillStyle = COUL.lavande; ctx.fill(TERRE, 'evenodd'); ctx.restore();
        }

        // Nuit et pénombre, calculées point par point sur la zone affichée
        const gw = Math.ceil(W / 5), gh = Math.ceil(H / 5), im = vx.createImageData(voile.width = gw, voile.height = gh);
        for (let j = 0; j < gh; j++) {
            const la = inv(0, (j + 0.5) * H / gh)[1]; if (Math.abs(la) > 90) continue;
            const L = latitude(la);
            for (let i = 0; i < gw; i++) {
                const v = vue(o, L, inv((i + 0.5) * W / gw, 0)[0]), n = borne(0.5 - v.haut * 8, 0, 1) * 0.62;
                const q = v.haut > -0.02 ? obscuration(v.sep, v.lune) : 0, m = (j * gw + i) * 4;
                im.data[m] = 15; im.data[m + 1] = 13; im.data[m + 2] = 29; im.data[m + 3] = 255 * (1 - (1 - n) * (1 - q * 0.9));
            }
        }
        vx.putImageData(im, 0, 0); ctx.imageSmoothingEnabled = true; ctx.drawImage(voile, 0, 0, W, H);

        for (const d of tours) {
            const pts = tr.ligne.map((q, i) => [P(q[0] + d, q[1]), P(tr.nord[i][0] + d, tr.nord[i][1]), P(tr.sud[i][0] + d, tr.sud[i][1])]);
            ctx.beginPath();
            for (let i = 1; i < pts.length; i++) {
                if (Math.abs(tr.ligne[i][0] - tr.ligne[i - 1][0]) > 90) continue;
                ctx.moveTo(...pts[i - 1][1]); ctx.lineTo(...pts[i][1]); ctx.lineTo(...pts[i][2]); ctx.lineTo(...pts[i - 1][2]); ctx.closePath();
            }
            ctx.fillStyle = 'rgba(255,222,59,0.5)'; ctx.fill();
            ctx.beginPath();
            for (let i = 1; i < pts.length; i++) if (Math.abs(tr.ligne[i][0] - tr.ligne[i - 1][0]) < 90) { ctx.moveTo(...pts[i - 1][0]); ctx.lineTo(...pts[i][0]); }
            ctx.strokeStyle = couleur; ctx.lineWidth = 1.5; ctx.stroke();
        }

        // Villes : on évite les noms qui se chevauchent
        const pris = [], libre = b => pris.every(a => b[0] > a[2] || b[2] < a[0] || b[1] > a[3] || b[3] < a[1]);
        const etiquette = (nom, X, Y, coul, force) => {
            ctx.font = `600 ${force ? 17 : 15}px 'Josefin Sans', sans-serif`;
            const l = ctx.measureText(nom).width, b = [X - 6, Y - 10, X + l + 14, Y + 10];
            if (!force && !libre(b)) return false;
            pris.push(b); ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.strokeStyle = COUL.encre; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
            ctx.strokeText(nom, X + 10, Y + 1); ctx.fillStyle = coul; ctx.fillText(nom, X + 10, Y + 1); return true;
        };
        for (const d of tours) {
            const [X, Y] = P(place.lon + d, place.lat);
            disque(ctx, X, Y, 8, COUL.encre); disque(ctx, X, Y, 6, COUL.corail); etiquette(place.nom, X, Y, COUL.corail, true);
            const q = window.Calcul.centre(ecl, t);
            if (q) { const [A, B] = P(q[0] + d, q[1]); ctx.beginPath(); ctx.arc(A, B, 11, 0, TAU); ctx.lineWidth = 5; ctx.strokeStyle = COUL.encre; ctx.stroke(); ctx.lineWidth = 2.5; ctx.strokeStyle = COUL.creme; ctx.stroke(); }
        }
        for (const d of tours) for (const [nom, la, lo] of VILLES) {
            if (nom === place.nom) continue;
            const [X, Y] = P(lo + d, la); if (X < -50 || X > W || Y < 0 || Y > H) continue;
            if (etiquette(nom, X, Y, COUL.creme, false)) { disque(ctx, X, Y, 4, COUL.encre); disque(ctx, X, Y, 2.5, COUL.creme); }
        }

        const v = vue(o, latitude(place.lat), place.lon); v.hauteur = Math.asin(borne(v.haut, -1, 1)) / RAD;
        dessinerCiel(v);
        $('ciel-lieu').textContent = `${place.nom}, ${heure(ecl, t, place.tz)}`;
        if (!bilan) constat('Rien à voir d\'ici', 'Depuis ce lieu, la Lune ne cache pas le Soleil, ou bien il fait nuit. Choisissez un autre lieu, ou placez-vous là où l\'éclipse est la plus forte.');
        else {
            const part = Math.min(99.9, Math.floor(bilan.cache * 1000) / 10), min = Math.floor(Math.round(bilan.duree) / 60), sec = Math.round(bilan.duree) % 60;
            const soleil = bilan.hauteur < 1 ? 'Soleil sur l\'horizon' : `Soleil à ${Math.round(bilan.hauteur)}° de hauteur`;
            const duree = min ? `${min} min ${sec} s` : `${sec} s`;
            constat(`${NOMS[bilan.type]} ${bilan.type === 'totale' ? `pendant ${duree}` : bilan.type === 'annulaire' ? `pendant ${duree}` : `à ${nb(part)} %`}`,
                `Visible de ${heure(ecl, bilan.debut, place.tz)} à ${heure(ecl, bilan.fin, place.tz)}, maximum à ${heure(ecl, bilan.max, place.tz)}, ${soleil}.`);
        }
    }

    // --- 3. Saisons -------------------------------------------------------------------------
    // Vue du nord, Terre au jour j ; le nœud ascendant de la Lune est fixé à l'angle 0
    const INCL = 5.145, D_LUNE = 58.5, LIMITE = 1.58;                 // degrés, rayons terrestres, degrés
    const DEMI_SAISON = Math.asin(LIMITE / INCL);
    function dessinerSaisons() {
        const aT = val('s-terre') / 365 * TAU, ph = val('s-lune') / 29.53 * TAU, aL = aT + Math.PI + ph, F = aL;
        const beta = INCL * Math.sin(F), s = Math.min(W, H) / 2 / 1.3, k = s * camera().z, rl = 0.17;
        const P = (x, y) => ecran(W / 2 + x * s, H / 2 - y * s), T = [Math.cos(aT), Math.sin(aT)];
        const [sx, sy] = P(0, 0), [tx, ty] = P(...T);
        ctx.fillStyle = COUL.encre; ctx.fillRect(0, 0, W, H); etoiles();

        ctx.beginPath(); ctx.arc(sx, sy, k, 0, TAU); ctx.strokeStyle = 'rgba(166,169,209,0.35)'; ctx.lineWidth = 2; ctx.stroke();
        for (const a of [0, Math.PI]) {
            ctx.beginPath(); ctx.arc(sx, sy, k, -a - DEMI_SAISON, -a + DEMI_SAISON); ctx.strokeStyle = 'rgba(255,222,59,0.75)'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.stroke(); ctx.lineCap = 'butt';
        }
        halo(ctx, sx, sy, 10, k * 0.3, '255,222,59', 0.55); disque(ctx, sx, sy, k * 0.085, COUL.soleil);
        trait([[sx, sy], [tx + (tx - sx) * rl * 1.25, ty + (ty - sy) * rl * 1.25]], 'rgba(255,222,59,0.4)', 1.5);
        trait([P(T[0] - rl * 1.45, T[1]), P(T[0] + rl * 1.45, T[1])], 'rgba(250,240,201,0.7)', 1.5, [4, 5]);
        // Moitié de l'orbite au-dessus du plan (trait plein), moitié en dessous (pointillés)
        ctx.lineWidth = 3; ctx.strokeStyle = COUL.creme; ctx.beginPath(); ctx.arc(tx, ty, rl * k, -Math.PI, 0); ctx.stroke();
        ctx.strokeStyle = COUL.ardoise; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.arc(tx, ty, rl * k, 0, Math.PI); ctx.stroke(); ctx.setLineDash([]);
        disque(ctx, tx, ty, k * 0.042, COUL.lavande);
        const [lx, ly] = P(T[0] + rl * Math.cos(aL), T[1] + rl * Math.sin(aL));
        disque(ctx, lx, ly, k * 0.024 + 3, COUL.encre); disque(ctx, lx, ly, k * 0.024, beta >= 0 ? COUL.creme : COUL.ardoise);
        const ta = W < 600 ? 14 : 17;
        const cote = T[0] > 0 ? -1 : 1;            // du côté opposé à la Terre, pour ne rien recouvrir
        texte('Saison d\'éclipses', P(cote * 0.95, 0)[0], sy + 1, COUL.soleil, cote > 0 ? 'right' : 'left', ta);

        // Ciel : écart en longitude et en latitude, corrigé de la position de l'observateur (parallaxe)
        const lat = val('s-lat') * RAD, dist = D_LUNE - Math.cos(lat), dl = ((ph / RAD + 180) % 360) - 180, rS = 0.2666;
        const y = beta - Math.atan(Math.sin(lat) / dist) / RAD, r = Math.asin(0.2725 / dist) / RAD;
        const v = { dx: -dl / rS, dy: y / rS, sep: Math.hypot(dl, y) / rS, lune: r / rS };
        dessinerCiel(v);
        if (v.sep > 5) $('ciel-cache').textContent = 'La Lune est hors du champ de vision.';
        $('s-elev').textContent = `${beta >= 0 ? '+' : '−'}${nb(Math.abs(beta), 2)}°`;
        $('s-ecart').textContent = `${nb(Math.acos(borne(Math.cos(dl * RAD) * Math.cos(y * RAD), -1, 1)) / RAD, 2)}°`;

        const ecartNoeud = Math.asin(Math.abs(Math.sin(aT))), saison = ecartNoeud < DEMI_SAISON;
        const solaire = Math.hypot(dl, beta), lunaire = Math.hypot(180 - Math.abs(dl), beta);
        mesure.saison = solaire < LIMITE ? 'soleil' : lunaire < 0.96 ? 'lune' : '';
        if (solaire < LIMITE) constat('Éclipse de Soleil', 'Nouvelle Lune près d\'un nœud : l\'ombre de la Lune touche la Terre. Déplacez l\'observateur pour la trouver.');
        else if (lunaire < 0.96) constat('Éclipse de Lune', `Pleine Lune près d'un nœud : la Lune entre ${lunaire < 0.44 ? 'entièrement' : 'en partie'} dans l'ombre de la Terre.`);
        else if (Math.abs(dl) < 7 && !saison) constat('Nouvelle Lune, sans éclipse', `La Lune passe trop ${beta > 0 ? 'haut' : 'bas'} : son ombre manque la Terre.`);
        else if (180 - Math.abs(dl) < 7 && !saison) constat('Pleine Lune, sans éclipse', `La Lune passe ${beta > 0 ? 'au-dessus' : 'en dessous'} de l'ombre de la Terre.`);
        else if (saison) constat('Saison d\'éclipses', 'Le Soleil est aligné avec les nœuds, les points où la Lune traverse le plan de l\'orbite terrestre. Une éclipse est possible à la nouvelle Lune et à la pleine Lune.');
        else constat('Hors saison', 'L\'orbite de la Lune est inclinée d\'environ 5°. À cette période, elle passe au-dessus ou en dessous de l\'axe Terre-Soleil.');
    }

    // --- 4. Orbite en 3D --------------------------------------------------------------------
    function dessinerOrbite() {
        const c = camera(), a = val('b-lune') * RAD, inc = val('b-incl') * RAD, s = Math.min(W * 0.31, H * 0.42);
        const cap = 0.6 + c.x * 0.008, el = borne(0.38 + c.y * 0.006, 0.06, 1.5);
        const P = (x, y, z) => { const X = x * Math.cos(cap) - y * Math.sin(cap), Y = x * Math.sin(cap) + y * Math.cos(cap); return [W / 2 + X * s, H / 2 - (z * Math.cos(el) + Y * Math.sin(el)) * s, Y * Math.cos(el) - z * Math.sin(el)]; };
        const O = t => [Math.cos(t), Math.sin(t) * Math.cos(inc), Math.sin(t) * Math.sin(inc)], cercle = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
        ctx.fillStyle = COUL.encre; ctx.fillRect(0, 0, W, H); etoiles();

        const dessous = cercle(48, t => P(...O(Math.PI + t * Math.PI))), dessus = cercle(48, t => P(...O(t * Math.PI)));
        trait(dessous, COUL.lavande, 3, [7, 6]);
        forme(cercle(72, t => P(1.45 * Math.cos(t * TAU), 1.45 * Math.sin(t * TAU), 0)), 'rgba(88,92,137,0.42)');
        trait([P(-1.45, 0, 0), P(1.45, 0, 0)], COUL.soleil, 1.5, [4, 5]);
        const m = O(a), Lm = P(...m), T = P(0, 0, 0), pied = P(m[0], m[1], 0), rt = s * 0.1, rl = s * 0.045;
        const terre = () => { disque(ctx, T[0], T[1], rt, COUL.lavande); };
        const lune = () => {
            trait([T, Lm], 'rgba(250,240,201,0.35)', 1.5);
            trait([Lm, pied], COUL.corail, 2.5); disque(ctx, pied[0], pied[1], 3, COUL.corail);
            disque(ctx, Lm[0], Lm[1], rl + 2, COUL.encre); disque(ctx, Lm[0], Lm[1], rl, COUL.creme);
        };
        trait(dessus, COUL.creme, 3);
        if (Lm[2] > T[2]) { lune(); terre(); } else { terre(); lune(); }
        for (const x of [-1, 1]) { const n = P(x, 0, 0); disque(ctx, n[0], n[1], 5, COUL.soleil); texte('Nœud', n[0], n[1] + 20, COUL.soleil); }
        texte('Terre', T[0], T[1] + rt + 16); texte('Lune', Lm[0], Lm[1] - rl - 14);
        texte('Plan de l\'orbite terrestre', W / 2, H / 2 + 1.45 * s * Math.sin(el) + 20, COUL.lavande);

        const b = Math.asin(m[2]) / RAD, ecart = Math.abs(b);
        if (inc < 0.001) constat('Orbites dans le même plan', 'Sans inclinaison, il y aurait une éclipse de Soleil à chaque nouvelle Lune et une éclipse de Lune à chaque pleine Lune.');
        else if (ecart < LIMITE) constat('Près d\'un nœud', `La Lune est à ${nb(ecart)}° du plan. Si le Soleil est aligné à ce moment-là, une éclipse est possible.`);
        else constat(b > 0 ? 'Au-dessus du plan' : 'En dessous du plan', `La Lune est à ${nb(ecart)}° du plan de l'orbite terrestre : pas d'éclipse possible.`);
    }

    // --- 5. Grains de Baily -----------------------------------------------------------------
    // Unité : rayon du Soleil. Le profil lunaire est imaginaire, avec deux vallées profondes.
    const R_LUNE = 1.024;
    const creux = (a, c) => { const d = Math.atan2(Math.sin(a - c), Math.cos(a - c)); return Math.exp(-(d * d) / 0.0016); };
    const profil = a => (Math.sin(a * 35) * 0.3 + Math.cos(a * 65 + 1) * 0.2 + Math.sin(a * 110) * 0.15 + Math.cos(a * 220) * 0.08) * 0.4 - (creux(a, 0.32) + creux(a, Math.PI - 0.24)) * 0.32;
    const PROTUBERANCES = [[0.7, 0.05], [1.9, 0.035], [2.75, 0.055], [4.1, 0.04], [5.6, 0.05]];
    function dessinerRelief() {
        const t = val('r-temps') / 250, amp = val('r-relief') / 250, R = Math.min(W, H) * 0.3, X = W / 2, Y = H / 2, mx = -t;
        // Bord du Soleil encore visible
        const n = 2160, vus = [];
        for (let i = 0; i < n; i++) { const a = i / n * TAU, x = Math.cos(a) - mx, y = Math.sin(a); vus.push(Math.hypot(x, y) > R_LUNE + profil(Math.atan2(y, x)) * amp); }
        const grains = []; let total = 0;
        const dep = vus.indexOf(false);
        for (let i = 0, d = -1; i <= n; i++) { const q = (dep + i) % n, on = i < n && vus[q]; if (on) { total++; if (d < 0) d = i; } else if (d >= 0) { grains.push([(dep + (d + i - 1) / 2) / n * TAU, (i - d) / n]); d = -1; } }
        const f = total / n;

        ctx.fillStyle = COUL.encre; ctx.fillRect(0, 0, W, H);
        const couronne = borne(1 - f * 3, 0.12, 1);
        ctx.save(); ctx.globalAlpha = couronne; etoiles(); halo(ctx, X, Y, R * 0.95, R * 2, '250,240,201', 0.85);
        ctx.globalCompositeOperation = 'lighter';
        for (const [a, l, e] of [[0.15, 2.5, 0.42], [3.3, 2.4, 0.4], [1.25, 1.75, 0.3], [2.3, 2.1, 0.3], [4.4, 1.8, 0.3], [5.4, 2.2, 0.32]]) {
            ctx.save(); ctx.translate(X, Y); ctx.rotate(a); ctx.scale(1, e); const g = ctx.createRadialGradient(R * 0.7, 0, R * 0.3, R * 0.7, 0, R * (l - 0.7));
            g.addColorStop(0, 'rgba(250,240,201,0.32)'); g.addColorStop(1, 'rgba(250,240,201,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(R * 0.7, 0, R * (l - 0.7), 0, TAU); ctx.fill(); ctx.restore();
        }
        ctx.restore();
        disque(ctx, X, Y, R * 1.012, COUL.corail);
        for (const [a, h] of PROTUBERANCES) disque(ctx, X + Math.cos(a) * R, Y - Math.sin(a) * R, R * h, COUL.corail);
        disque(ctx, X, Y, R, '#FFFDF2');
        ctx.beginPath();
        for (let i = 0; i <= n; i++) { const a = i / n * TAU, r = (R_LUNE + profil(a) * amp) * R, x = X + mx * R + Math.cos(a) * r, y = Y - Math.sin(a) * r; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
        ctx.closePath(); ctx.fillStyle = '#07060F'; ctx.fill();
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (const [a, l] of grains.slice(0, 60)) halo(ctx, X + Math.cos(a) * R, Y - Math.sin(a) * R, 0, R * borne(0.07 + Math.sqrt(l) * 1.6, 0, 0.75), '255,246,214', 0.9);
        ctx.restore();

        mesure.relief = !total ? 'totalite' : grains.length === 1 && f < 0.05 ? 'diamant' : '';
        if (!total) constat('Totalité', 'Le Soleil est entièrement caché. Sa couronne, un million de fois moins lumineuse, devient visible.');
        else if (mesure.relief) constat('Anneau de diamant', 'Un dernier point de lumière passe par une vallée profonde, au bord de la couronne.');
        else if (grains.length > 1 && f < 0.32) constat('Grains de Baily', `La lumière passe entre les montagnes de la Lune : ${grains.length} grains sont visibles.`);
        else constat('Fin croissant', 'L\'éclipse est encore partielle. Le bord du Soleil dépasse derrière la Lune.');
    }

    // --- Réglages ---------------------------------------------------------------------------
    const degres = x => `${nb(Math.abs(x))}°${x > 0 ? ' nord' : x < 0 ? ' sud' : ''}`;
    const LECTURES = {
        'o-dist': x => nb(x, 2), 'o-haut': x => (x > 0 ? '+' : '') + nb(x, 2), 'o-lat': degres, 'o-rs': x => nb(x), 'o-rt': x => nb(x), 'o-rl': x => nb(x, 2), 'o-ds': x => nb(x),
        'c-temps': () => heure(ecl, instant(), place.tz), 's-terre': x => `Jour ${Math.floor(x)}`, 's-lune': x => `Jour ${nb(x)}`, 's-lat': degres,
        'b-lune': x => `${Math.round(x)}°`, 'b-incl': x => `${nb(x)}°`,
        'r-temps': x => Math.abs(x) < 3 ? 'Pendant' : x < 0 ? 'Avant' : 'Après', 'r-relief': x => x < 0.05 ? 'Lisse' : x < 4 ? 'Faible' : x < 8 ? 'Moyen' : 'Fort'
    };
    const CONF = { ombre: { zoom: 1, ciel: 1 }, carte: { zoom: 1, ciel: 1 }, saisons: { zoom: 1, ciel: 1 }, orbite: {}, relief: { fixe: 1 } };
    const DESSINS = { ombre: dessinerOmbre, carte: dessinerCarte, saisons: dessinerSaisons, orbite: dessinerOrbite, relief: dessinerRelief };
    const AIDES = {
        ombre: 'Faites glisser pour déplacer, molette ou deux doigts pour agrandir.', carte: 'Cliquez sur la carte pour choisir un autre lieu.',
        saisons: 'Vue de dessus. Trait plein : la Lune est au-dessus du plan ; pointillés : en dessous.', orbite: 'Faites glisser pour tourner autour de la Terre.', relief: ''
    };
    let prevu = false;
    function redessiner() {
        if (prevu) return; prevu = true;
        requestAnimationFrame(() => {
            prevu = false; [W, H] = ajuster(scene, ctx);
            document.querySelectorAll('.mode.actif .reglage').forEach(r => { const i = r.querySelector('input'), t = LECTURES[i.id](parseFloat(i.value)); r.querySelector('output').textContent = t; i.setAttribute('aria-valuetext', t); });
            const c = camera(); $('recentrer').hidden = c.z === 1 && !c.x && !c.y;
            DESSINS[mode]();
            suivis.forEach(f => f());
        });
    }
    function choisirMode(m) {
        arreter(); mode = DESSINS[m] ? m : 'ombre';
        document.querySelectorAll('.onglets button').forEach(b => { const on = b.dataset.mode === mode; b.setAttribute('aria-pressed', String(on)); if (on) b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
        document.querySelectorAll('.mode').forEach(s => s.classList.toggle('actif', s.dataset.pour.split(' ').includes(mode)));
        $('ciel-bloc').hidden = !CONF[mode].ciel;
        document.body.dataset.mode = mode;
        $('zoom-plus').hidden = $('zoom-moins').hidden = !CONF[mode].zoom;
        $('ciel-lieu').textContent = 'Vu par l\'observateur';
        $('aide').textContent = AIDES[mode]; $('liste').hidden = mode !== 'proches';
        if (CONF[mode].entree) CONF[mode].entree();
        redessiner();
    }

    // --- Lecture automatique ----------------------------------------------------------------
    let lecture = null;
    function arreter() { if (!lecture) return; cancelAnimationFrame(lecture.id); lecture.bouton.textContent = 'Lecture'; lecture = null; }
    function lire(b) {
        if (lecture) return arreter();
        const annee = b.dataset.cible === 'annee', i = $(annee ? 's-terre' : b.dataset.cible), min = +i.min, max = +i.max, duree = b.dataset.duree * 1000;
        let x = +i.value, lune = val('s-lune'), avant = null;
        if (x >= max) x = min;
        lecture = { bouton: b }; b.textContent = 'Pause';
        const pas = h => {
            const d = avant === null ? 0 : Math.min(100, h - avant) / duree * (max - min); avant = h; x += d;
            if (annee) { lune = (lune + d) % 29.53; $('s-lune').value = lune; }
            const fini = x >= max; if (fini) x = b.hasAttribute('data-boucle') || annee ? min : max;
            i.value = x; redessiner();
            if (fini && x === max) return arreter();
            lecture.id = requestAnimationFrame(pas);
        };
        lecture.id = requestAnimationFrame(pas);
    }

    // --- Évènements -------------------------------------------------------------------------
    document.querySelector('.onglets').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { choisirMode(b.dataset.mode); try { history.replaceState(null, '', '#' + mode); } catch (_) { /* fichier local */ } } });
    document.querySelectorAll('.lecture').forEach(b => b.addEventListener('click', () => lire(b)));
    document.querySelectorAll('input[type=range]').forEach(i => i.addEventListener('input', () => {
        arreter(); if (['o-dist', 'o-haut', 'o-lat'].includes(i.id)) $('o-exemple').value = ''; redessiner();
    }));
    $('o-exemple').addEventListener('change', e => {
        const x = EXEMPLES[e.target.value]; if (!x) return;
        $('o-dist').value = x.d; $('o-haut').value = x.h; $('o-lat').value = x.lat;
        for (const id of ['o-rs', 'o-rt', 'o-rl', 'o-ds']) $(id).value = $(id).defaultValue;
        redessiner();
    });
    const option = e => `<option value="${e.id}">${e.titre}, ${e.genre}</option>`;
    const reste = window.ECLIPSES.filter(e => !CADRES[e.id]), decennies = [...new Set(reste.map(e => Math.floor(e.date[0] / 10) * 10))];
    $('c-eclipse').innerHTML = `<optgroup label="À la une">${window.ECLIPSES.filter(e => CADRES[e.id]).map(option).join('')}</optgroup>` +
        decennies.map(d => `<optgroup label="Années ${d}">${reste.filter(e => Math.floor(e.date[0] / 10) * 10 === d).map(option).join('')}</optgroup>`).join('');
    const listeLieux = '<option value="-1" hidden disabled></option>' + VILLES.map((v, i) => [v[0], i]).sort((a, b) => a[0].localeCompare(b[0], 'fr')).map(([n, i]) => `<option value="${i}">${n}</option>`).join('');
    $('c-eclipse').addEventListener('change', e => { arreter(); choisirEclipse(e.target.value); redessiner(); });
    const ville = nom => { const v = VILLES.find(x => x[0] === nom); return { nom: v[0], lat: v[1], lon: v[2], tz: v[3] }; };
    document.querySelectorAll('.choix-lieu').forEach(s => {
        s.innerHTML = listeLieux;
        s.addEventListener('change', () => { arreter(); choisirLieu(ville(VILLES[s.value][0])); redessiner(); });
    });
    $('c-sommet').addEventListener('click', () => {
        arreter(); const [lon, lat] = sommet; choisirLieu({ nom: coord(lat, lon), lat, lon }); redessiner();
    });
    $('c-max').addEventListener('click', () => { arreter(); if (bilan) placer(bilan.max); redessiner(); });

    const coord = (lat, l) => `${nb(Math.abs(lat))}° ${lat >= 0 ? 'N' : 'S'}, ${nb(Math.abs(l))}° ${l >= 0 ? 'E' : 'O'}`;
    const doigts = new Map(); let bouge = 0;
    const pos = e => { const r = scene.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    scene.addEventListener('pointerdown', e => { if (!doigts.size) bouge = 0; else bouge = 99; doigts.set(e.pointerId, pos(e)); try { scene.setPointerCapture(e.pointerId); } catch (_) { /* pointeur simulé */ } scene.classList.add('saisi'); });
    scene.addEventListener('pointermove', e => {
        const a = doigts.get(e.pointerId); if (!a) return;
        const p = pos(e), dx = p[0] - a[0], dy = p[1] - a[1];
        if (doigts.size === 2) {
            const b = [...doigts].find(([id]) => id !== e.pointerId)[1];
            zoomer(Math.hypot(p[0] - b[0], p[1] - b[1]) / (Math.hypot(a[0] - b[0], a[1] - b[1]) || 1), (p[0] + b[0]) / 2, (p[1] + b[1]) / 2);
        } else { bouge += Math.hypot(dx, dy); if (bouge > 4 && !CONF[mode].fixe) { const c = camera(); c.x += dx; c.y += dy; } }
        doigts.set(e.pointerId, p); redessiner();
    });
    const lacher = e => {
        const etait = doigts.delete(e.pointerId); if (!doigts.size) scene.classList.remove('saisi');
        if (etait && e.type === 'pointerup' && bouge <= 4 && mode === 'carte') {
            const [lon, lat] = projection(...pos(e)); if (Math.abs(lat) > 89) return;
            arreter(); const l = normaliser(lon); choisirLieu({ nom: coord(lat, l), lat, lon: l }); redessiner();
        }
    };
    scene.addEventListener('pointerup', lacher); scene.addEventListener('pointercancel', lacher);
    scene.addEventListener('wheel', e => { if (!CONF[mode].zoom) return; e.preventDefault(); zoomer(Math.exp(-e.deltaY * 0.0015), ...pos(e)); }, { passive: false });
    $('zoom-plus').addEventListener('click', () => zoomer(1.5)); $('zoom-moins').addEventListener('click', () => zoomer(1 / 1.5));
    $('recentrer').addEventListener('click', () => { vues[mode] = null; redessiner(); });

    const plein = $('plein-ecran'); if (!document.fullscreenEnabled) plein.hidden = true;
    plein.addEventListener('click', () => $('simulateur').requestFullscreen());
    new ResizeObserver(redessiner).observe(scene);
    window.addEventListener('hashchange', () => choisirMode(location.hash.slice(1)));
    if (document.fonts) document.fonts.ready.then(() => redessiner());

    place = ville('Toulouse');
    window.Sim = {
        $, scene, ctx, ciel, cc, COUL, TAU, nb, val, borne, melange, ajuster, disque, halo, texte, trait, forme, etoiles, constat, dessinerCiel, redessiner, arreter, choisirMode, choisirEclipse, choisirLieu, ville, instant, placer,
        taille: () => [W, H], etat: () => ({ mode, ecl, place, bilan, sommet, mesure }),
        apresDessin: f => suivis.push(f), recadrer: () => { vues[mode] = null; },
        ajouter(nom, { dessin, aide = '', lectures = {}, ...conf }) { DESSINS[nom] = dessin; AIDES[nom] = aide; CONF[nom] = conf; Object.assign(LECTURES, lectures); }
    };
    choisirEclipse('2027-08-02');
    // Les autres vues sont enregistrées par les scripts suivants
    document.addEventListener('DOMContentLoaded', () => choisirMode(location.hash.slice(1)));
})();
