// lune.js : éclipses de Lune, réelles ou réglées à la main.
// Une seule position (geo) sert à toutes les vues : depuis la Terre, depuis l'espace et depuis la Lune.
//   dx, dy : décalage de la Lune par rapport au centre de l'ombre, vers l'est et vers le nord (degrés)
//   ro, rp, rl : rayons de l'ombre, de la pénombre et de la Lune (degrés)
(function () {
    'use strict';
    const S = window.Sim, C = window.Calcul, { $, ctx, ciel, cc, COUL, nb, val, borne, melange, disque, halo, texte, trait, forme, scene } = S;
    const LUNES = window.ECLIPSES_LUNE;
    let e = LUNES.find(x => C.instantMs(x, 0) > Date.now() && x.genre === 'totale') || LUNES[0], k = C.contactsLune(e), libre = true;
    const MERS = [[-0.35, -0.35, 0.3, 0.26], [0.22, -0.38, 0.2, 0.17], [0.42, -0.12, 0.22, 0.18], [0.62, 0.1, 0.13, 0.18], [-0.5, 0.08, 0.28, 0.36], [-0.2, 0.38, 0.22, 0.16], [0.68, -0.3, 0.1, 0.08], [0.45, 0.22, 0.12, 0.14]];
    // Teintes de l'ombre, du centre vers le bord, selon l'état de l'atmosphère terrestre
    const AIRS = {
        claire: { ombre: [[150, 58, 28], [206, 96, 50], [242, 164, 104]], force: 0.85, anneau: '255,150,90' },
        moyenne: { ombre: [[92, 26, 20], [158, 58, 36], [214, 116, 78]], force: 0.88, anneau: '242,110,70' },
        chargee: { ombre: [[34, 16, 20], [66, 30, 28], [112, 62, 52]], force: 0.92, anneau: '150,60,42' },
        aucune: { ombre: [[9, 8, 15], [9, 8, 15], [9, 8, 15]], force: 0.97, anneau: null }
    };
    const air = () => AIRS[$('l-air').value];

    // --- Position de la Lune ----------------------------------------------------------------
    const debut = () => k.penombre[0] - 0.1, fin = () => k.penombre[1] + 0.1;
    const instant = () => debut() + (fin() - debut()) * val('l-temps') / 1000;
    const placer = t => { $('l-temps').value = Math.round((t - debut()) / (fin() - debut()) * 1000); };
    const vitesse = () => 0.508 * Math.pow(384.4 / val('l-dist'), 2);        // degrés par heure, par rapport à l'ombre
    function geoLibre(t) {
        const km = val('l-dist') * 1000, deg = x => Math.asin(x / km) / C.RAD, par = 1.01 * deg(6378) + 0.0024;
        const dx = t * vitesse(), dy = val('l-haut');
        return { dx, dy, sep: Math.hypot(dx, dy), ro: par - 0.2666, rp: par + 0.2666, rl: deg(1737.4) };
    }
    const geoA = t => libre ? geoLibre(t) : C.etatLune(e, t);
    const maintenant = () => libre ? val('l-passage') : instant();
    const bornes = () => libre ? [-3.5, 3.5] : [debut(), fin()];
    const phaseDe = s => s.sep < s.ro - s.rl ? 'totale' : s.sep < s.ro + s.rl ? 'partielle' : s.sep < s.rp + s.rl ? 'penombre' : 'aucune';
    const partOmbre = s => C.obscuration(s.sep / s.rl, s.ro / s.rl);         // part du disque lunaire dans l'ombre

    // Tant qu'une partie est au soleil, l'œil ébloui voit l'ombre presque noire ; ensuite la teinte apparaît
    const NOIR = [[20, 14, 26], [24, 17, 30], [38, 28, 44]];
    function teintes(s, a) {
        const rouge = borne(((s.ro + s.rl - s.sep) / (2 * s.rl) - 0.55) / 0.4, 0, 1);
        return NOIR.map((n, i) => n.map((v, j) => v + (a.ombre[i][j] - v) * rouge));
    }

    // --- La Lune vue de la Terre. Rayon R en (X, Y), est à gauche, nord en haut -------------
    function lune(x, X, Y, R, s, a = AIRS.moyenne) {
        const q = R / s.rl, ox = X + s.dx * q, oy = Y + s.dy * q;            // centre de l'ombre
        const o = teintes(s, a), c = i => o[i].map(Math.round).join();
        x.save(); x.beginPath(); x.arc(X, Y, R, 0, S.TAU); x.clip();
        x.fillStyle = COUL.creme; x.fillRect(X - R, Y - R, 2 * R, 2 * R);
        for (const [m, n, c, d] of MERS) { x.beginPath(); x.ellipse(X + m * R, Y + n * R, c * R, d * R, m, 0, S.TAU); x.fillStyle = 'rgba(166,160,170,0.5)'; x.fill(); }
        const pen = x.createRadialGradient(ox, oy, s.ro * q, ox, oy, s.rp * q);
        pen.addColorStop(0, 'rgba(25,22,49,0.6)'); pen.addColorStop(0.5, 'rgba(25,22,49,0.2)'); pen.addColorStop(1, 'rgba(25,22,49,0)');
        x.fillStyle = pen; x.fillRect(X - R, Y - R, 2 * R, 2 * R);
        const omb = x.createRadialGradient(ox, oy, 0, ox, oy, s.ro * q);
        omb.addColorStop(0, `rgba(${c(0)},${a.force + 0.03})`); omb.addColorStop(0.7, `rgba(${c(1)},${a.force})`); omb.addColorStop(1, `rgba(${c(2)},${Math.max(0.8, a.force - 0.08)})`);
        disque(x, ox, oy, s.ro * q, omb);
        x.restore();
    }

    // Zones où l'on peut attraper la Lune : { x, y, r } et position écran -> décalage
    let prises = [];
    const ellipse = (X, Y, a, b, fond, bord) => { ctx.beginPath(); ctx.ellipse(X, Y, a, b, 0, 0, S.TAU); if (fond) { ctx.fillStyle = fond; ctx.fill(); } if (bord) { ctx.strokeStyle = bord; ctx.lineWidth = 1.5; ctx.stroke(); } };

    // --- Vue 1 : depuis la Terre ------------------------------------------------------------
    function vueTerre(W, H, s, p) {
        const X = W / 2, Y = H / 2 + 4, q = Math.min(W / 2 / 2.05, H / 2 / (libre ? 1.9 : 1.42)), R = s.rl * q, taille = W < 600 ? 14 : 16;
        const P = g => [X - g.dx * q, Y - g.dy * q], [lx, ly] = P(s);
        if ($('l-ombre').checked) {
            disque(ctx, X, Y, s.rp * q, 'rgba(166,169,209,0.1)'); disque(ctx, X, Y, s.ro * q, 'rgba(242,120,90,0.16)');
            ellipse(X, Y, s.rp * q, s.rp * q, null, 'rgba(166,169,209,0.35)'); ellipse(X, Y, s.ro * q, s.ro * q, null, 'rgba(242,163,154,0.6)');
            const [a, b] = bornes(); trait([P(geoA(a)), P(geoA(b))], 'rgba(250,240,201,0.35)', 1.5, [5, 6]);
            const haut = (libre ? s.dy : C.etatLune(e, k.max).dy) < 0 ? -1 : 1;             // noms du côté libre
            texte('Ombre de la Terre', X, Y + haut * s.ro * q * 0.72, COUL.corail, 'center', taille); texte('Pénombre', X, Y + haut * (s.ro + s.rp) / 2 * q, COUL.lavande, 'center', taille);
        }
        if (p !== 'totale') halo(ctx, lx, ly, R * 0.9, R * 1.5, '250,240,201', 0.25);
        lune(ctx, lx, ly, R, s, air());
        prises.push({ x: lx, y: ly, r: Math.max(34, R * 1.2), vers: (x, y) => [(X - x) / q, (Y - y) / q] });
    }

    // --- Vue 2 : depuis l'espace, de trois quarts -------------------------------------------
    // L'ombre est coupée à la distance de la Lune : cette coupe est exactement le dessin de la vue 1, vu de biais.
    const BIAIS = 0.5, boule = document.createElement('canvas'), bx = boule.getContext('2d');
    // La face dessinée est celle tournée vers la Terre : la part sombre est la même que dans la vue 1
    function luneEspace(X, Y, R, s) {
        const d = Math.min(2, window.devicePixelRatio || 1), n = Math.max(8, Math.ceil(R * 2 * d)), im = bx.createImageData(boule.width = n, boule.height = n), o = teintes(s, air()), clair = [250, 240, 201];
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
            const u = (i + 0.5) / n * 2 - 1, v = (j + 0.5) / n * 2 - 1, r2 = u * u + v * v; if (r2 > 1) continue;
            const r = Math.hypot(s.dx - u * s.rl, s.dy - v * s.rl), jour = 1 - 0.3 * r2, pen = borne((r - s.ro) / (s.rp - s.ro), 0, 1), f = r / s.ro, m = (j * n + i) * 4;
            for (let c = 0; c < 3; c++) {
                const ombre = f < 0.7 ? o[0][c] + (o[1][c] - o[0][c]) * f / 0.7 : o[1][c] + (o[2][c] - o[1][c]) * borne((f - 0.7) / 0.3, 0, 1);
                im.data[m + c] = (r < s.ro ? ombre : clair[c] * (0.6 + 0.4 * pen)) * jour;
            }
            im.data[m + 3] = 255 * borne((1 - Math.sqrt(r2)) * n / 2, 0, 1);
        }
        bx.putImageData(im, 0, 0); ctx.drawImage(boule, X - R, Y - R, 2 * R, 2 * R);
    }
    function vueEspace(W, y0, h0, s, p) {
        const cy = y0 + h0 * 0.53, q = Math.min(h0 / 2 / 1.95, W / 9.5), xT = W * 0.38, xL = W * 0.78, rT = (s.ro + s.rp) / 2 * q, rO = s.ro * q, rP = s.rp * q, a = air(), petit = W < 600 ? 13 : 15;
        const P = g => [xL - g.dx * q * BIAIS, cy - g.dy * q], loin = r => rT + (r - rT) * (W - xT) / (xL - xT), part = partOmbre(s);
        ctx.save(); ctx.beginPath(); ctx.rect(0, y0, W, h0); ctx.clip();
        ctx.fillStyle = COUL.marine; ctx.fillRect(0, y0, W, h0);
        const cone = (r, c) => forme([[xT, cy - rT], [W, cy - loin(r)], [W, cy + loin(r)], [xT, cy + rT]], c);
        cone(rP, 'rgba(15,13,29,0.4)');
        const g = ctx.createLinearGradient(xT, 0, W, 0), fond = a.ombre[1].map(v => Math.round(v * 0.55)); g.addColorStop(0, '#0F0D1D'); g.addColorStop(1, `rgb(${fond.join()})`);
        cone(rO, g);
        const rS = Math.min(h0 * 0.36, (xT - rT * 1.06) * 0.8); halo(ctx, 0, cy, rS * 0.7, rS * 1.9, '255,222,59', 0.55); disque(ctx, 0, cy, rS, COUL.soleil);
        // Coupe de l'ombre à la distance de la Lune
        ellipse(xL, cy, rP * BIAIS, rP, 'rgba(166,169,209,0.12)', 'rgba(166,169,209,0.5)'); ellipse(xL, cy, rO * BIAIS, rO, 'rgba(242,120,90,0.22)', 'rgba(242,163,154,0.8)');
        const [b0, b1] = bornes(); trait([P(geoA(b0)), P(geoA(b1))], 'rgba(250,240,201,0.4)', 1.5, [5, 6]);
        // Lumière déviée par l'atmosphère, seulement vers la partie de la Lune qui est dans l'ombre
        const [lx, ly] = P(s), R = s.rl * q;
        if (a.anneau && part > 0) for (const c of [-1, 1]) for (const d of [-0.5, 0.5]) trait([[rS * 0.5, cy + c * rS * 0.85], [xT, cy + c * rT * 1.03], [lx, ly + d * R]], `rgba(${a.anneau},${0.15 + 0.65 * part})`, 1.5);
        if (a.anneau) disque(ctx, xT, cy, rT * 1.06, `rgba(${a.anneau},0.75)`);
        const t = ctx.createLinearGradient(xT - rT, 0, xT + rT, 0); t.addColorStop(0, '#8C90C4'); t.addColorStop(0.45, COUL.ardoise); t.addColorStop(0.6, '#23204A'); t.addColorStop(1, '#141127');
        disque(ctx, xT, cy, rT, t);
        luneEspace(lx, ly, R, s);
        prises.push({ x: lx, y: ly, r: Math.max(30, R * 1.3), vers: (x, y) => [(xL - x) / (q * BIAIS), (cy - y) / q] });
        texte('Soleil', 12, cy, COUL.marine, 'left', petit); texte('Terre', xT, Math.min(cy + rT * 1.06 + 16, y0 + h0 - 16), COUL.creme, 'center', petit);
        texte(p === 'totale' ? (a.anneau ? 'Seule la lumière rouge atteint la Lune' : 'Plus aucune lumière n\'atteint la Lune') : { partielle: 'Une partie de la Lune est encore au soleil', penombre: 'La Terre cache une partie du Soleil', aucune: 'La Lune est en plein soleil' }[p],
            W < 600 ? W / 2 : xT, y0 + 18, p === 'totale' ? COUL.corail : COUL.creme, 'center', petit);
        ctx.restore();
    }

    // --- Vue 3 : depuis la Lune. La Terre passe devant le Soleil ----------------------------
    function vueLune(x, W, H, s, noms) {
        const X = W / 2, Y = H / 2, q = Math.min(H / 2 / 1.9, W / 2 / 1.9), rT = (s.ro + s.rp) / 2 * q, rS = (s.rp - s.ro) / 2 * q, sx = X + s.dx * q, sy = Y - s.dy * q, a = air();
        const cache = C.obscuration(s.sep / ((s.rp - s.ro) / 2), (s.rp + s.ro) / (s.rp - s.ro));
        x.fillStyle = COUL.encre; x.fillRect(0, 0, W, H);
        if (cache < 1) halo(x, sx, sy, rS * 0.8, rS * (2 + 3 * (1 - cache)), '255,240,170', 0.8 * Math.pow(1 - cache, 0.4));
        disque(x, sx, sy, rS, COUL.soleil);
        // Tous les levers et couchers de Soleil de la Terre, plus vifs du côté du Soleil
        const vif = borne((s.rp + 0.15 - s.sep) / 0.45, 0, 1);
        if (a.anneau && vif > 0) {
            const l = Math.min(1, s.sep / s.ro), g = x.createLinearGradient(X - (sx - X) / (s.sep * q || 1) * rT, Y - (sy - Y) / (s.sep * q || 1) * rT, X + (sx - X) / (s.sep * q || 1) * rT, Y + (sy - Y) / (s.sep * q || 1) * rT);
            g.addColorStop(0, `rgba(${a.anneau},${vif * (1 - 0.85 * l)})`); g.addColorStop(1, `rgba(${a.anneau},${vif})`);
            halo(x, X, Y, rT, rT * 1.22, a.anneau, 0.4 * vif * (1 - 0.5 * l)); disque(x, X, Y, rT * 1.035, g);
        }
        disque(x, X, Y, rT, '#1B1838');
        if (noms) { texte('Terre, côté nuit', X, Y, COUL.lavande, 'center', 16); if (cache < 0.5) texte('Soleil', sx, sy + (sy > Y ? 1 : -1) * (rS + 18), COUL.soleil, 'center', 16); }
        return cache;
    }

    // --- Dessin -----------------------------------------------------------------------------
    const duree = h => { const m = Math.round(h * 60); return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${m} min`; };
    function dessin() {
        const [W, H] = S.taille(), t = maintenant(), s = geoA(t), p = phaseDe(s), { place } = S.etat();
        let v = $('l-vue').value; if (v === 'double' && H <= 480) v = 'terre';
        prises = []; ctx.fillStyle = COUL.encre; ctx.fillRect(0, 0, W, H); S.etoiles();
        const HV = v === 'double' ? Math.round(H * 0.57) : H;
        if (v === 'double' || v === 'terre') vueTerre(W, HV, s, p);
        if (v === 'double') vueEspace(W, HV, H - HV, s, p); else if (v === 'espace') vueEspace(W, 0, H, s, p); else if (v === 'lune') vueLune(ctx, W, H, s, true);

        const [w, hc] = S.ajuster(ciel, cc), cache = vueLune(cc, w, hc, s, false);
        $('ciel-lieu').textContent = 'Vu depuis le centre de la Lune';
        $('ciel-type').textContent = cache >= 1 ? 'Soleil caché par la Terre' : cache > 0 ? 'Soleil en partie caché' : 'Soleil visible';
        $('ciel-cache').textContent = `${nb(cache >= 1 ? 100 : Math.min(99.9, Math.floor(cache * 1000) / 10))} % du Soleil caché`;

        const part = partOmbre(s) * 100, demi = Math.sqrt(Math.max(0, (s.ro - s.rl) ** 2 - s.dy ** 2)) / vitesse();
        $('l-part').textContent = p === 'totale' ? '100 %' : `${Math.min(99, Math.floor(part))} %`;
        const total = libre ? 2 * demi : k.totale ? k.totale[1] - k.totale[0] : 0;
        $('l-duree').textContent = total * 60 >= 0.5 ? duree(total) : 'Pas de totalité';
        if (!libre) { const h = C.hauteurLune(e, t, place.lat, place.lon); $('l-lieu').textContent = `Depuis ${place.nom}`; $('l-hauteur').textContent = h > 0 ? `à ${Math.round(h)}° de hauteur` : 'sous l\'horizon'; $('l-hauteur').style.color = h > 0 ? '' : COUL.corail; }

        const plageTxt = z => `de ${C.heure(e, z[0], place.tz)} à ${C.heure(e, z[1], place.tz)}`;
        const horaires = libre ? '' : ` Le ${C.jour(e, k.max, place.tz)}, la Lune est dans l'ombre ${plageTxt(k.partielle)}${k.totale ? `, et entièrement ${plageTxt(k.totale)}` : ''}${place.tz ? `, heure de ${place.nom}` : ''}.`;
        const teinte = { claire: 'L\'air est propre : la Lune prend une belle couleur orangée.', moyenne: 'L\'atmosphère de la Terre dévie vers la Lune un peu de lumière rouge, celle de tous les levers et couchers de Soleil du moment.', chargee: 'Après une grande éruption volcanique, les poussières arrêtent la lumière : la Lune devient très sombre, presque invisible.', aucune: 'Si la Terre n\'avait pas d\'atmosphère, aucune lumière ne serait déviée : la Lune disparaîtrait complètement.' }[$('l-air').value];
        S.constat({ totale: $('l-air').value === 'aucune' ? 'La Lune disparaît' : 'Pourquoi cette couleur ?', partielle: 'L\'ombre de la Terre', penombre: 'Dans la pénombre', aucune: 'Pleine Lune' }[p], {
            totale: teinte, partielle: 'Une partie de la Lune est dans l\'ombre de la Terre. Le bord de cette ombre est rond : une preuve, connue dès l\'Antiquité, que la Terre l\'est aussi.',
            penombre: 'La Terre cache une partie du Soleil vu de la Lune. Depuis la Terre, l\'assombrissement est à peine visible.', aucune: 'La Lune est en dehors de l\'ombre et de la pénombre. C\'est ce qui arrive à la plupart des pleines Lunes.'
        }[p] + horaires);
    }

    // --- Réglages ---------------------------------------------------------------------------
    function basculer(l) {
        libre = l; $('l-eclipse').value = l ? '' : e.id;
        document.querySelectorAll('[data-l]').forEach(x => { x.hidden = (x.dataset.l === 'libre') !== l; });
        $('l-lecture').dataset.cible = l ? 'l-passage' : 'l-temps';
    }
    function choisir(id, t) { e = LUNES.find(x => x.id === id); k = C.contactsLune(e); placer(t === undefined ? k.max : t); basculer(false); }
    function regler({ passage = 0, haut = 0, dist = 384.4 } = {}) { $('l-dist').value = dist; $('l-haut').value = haut; $('l-passage').value = passage; basculer(true); }
    // Reprend l'éclipse affichée comme point de départ d'un réglage libre
    function liberer() {
        if (libre) return;
        const sens = Math.sign(instant() - k.max), s = C.etatLune(e, instant()), m = C.etatLune(e, k.max), dist = 1.7374 / Math.sin(s.rl * C.RAD), haut = Math.sign(m.dy) * m.sep;
        regler({ dist, haut }); $('l-passage').value = sens * Math.sqrt(Math.max(0, s.sep ** 2 - m.sep ** 2)) / vitesse();
    }
    const SITUATIONS = { totale: 0.15, partielle: 0.7, penombre: 1.15, aucune: 1.6 };
    $('l-eclipse').innerHTML = '<option value="">Réglage libre</option>' + LUNES.map(x => `<option value="${x.id}">${x.titre}, ${x.genre}</option>`).join('');
    $('l-eclipse').addEventListener('change', ev => { S.arreter(); const id = ev.target.value; if (id) choisir(id); else liberer(); S.redessiner(); });
    $('l-liberer').addEventListener('click', () => { S.arreter(); liberer(); S.redessiner(); $('l-haut').focus({ preventScroll: true }); });
    $('l-max').addEventListener('click', () => { S.arreter(); if (libre) $('l-passage').value = 0; else placer(k.max); S.redessiner(); });
    $('l-situations').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; S.arreter(); regler({ haut: SITUATIONS[b.dataset.s] }); S.redessiner(); });
    for (const id of ['l-vue', 'l-air', 'l-ombre']) $(id).addEventListener('change', () => S.redessiner());

    // Attraper la Lune : librement, ou le long de sa trajectoire pour une éclipse réelle
    let prise = null;
    const pos = ev => { const r = scene.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
    const sous = (x, y) => prises.find(z => Math.hypot(x - z.x, y - z.y) < z.r);
    scene.addEventListener('pointerdown', ev => {
        if (S.etat().mode !== 'lune' || prise) return; const [x, y] = pos(ev), z = sous(x, y); if (!z) return;
        S.arreter(); prise = { id: ev.pointerId, ex: x - z.x, ey: y - z.y, vers: z.vers };
    });
    scene.addEventListener('pointermove', ev => {
        if (S.etat().mode !== 'lune') { scene.style.cursor = ''; return; }
        const [x, y] = pos(ev); scene.style.cursor = prise ? 'grabbing' : sous(x, y) ? 'grab' : 'default';
        if (!prise || ev.pointerId !== prise.id) return;
        const [dx, dy] = prise.vers(x - prise.ex, y - prise.ey);
        if (libre) { $('l-haut').value = dy; $('l-passage').value = dx / vitesse(); }
        else { const [a, b] = bornes(), A = geoA(a), B = geoA(b), ux = B.dx - A.dx, uy = B.dy - A.dy; placer(a + (b - a) * borne(((dx - A.dx) * ux + (dy - A.dy) * uy) / (ux * ux + uy * uy), 0, 1)); }
        S.redessiner();
    });
    for (const n of ['pointerup', 'pointercancel']) scene.addEventListener(n, ev => { if (prise && ev.pointerId === prise.id) { prise = null; scene.style.cursor = ''; } });

    // Visible d'un lieu si la Lune est levée pendant une partie du passage dans l'ombre
    function visible(x, lat, lon) {
        const c = C.contactsLune(x); let mieux = null;
        for (let i = 0; i <= 40; i++) { const t = c.partielle[0] + (c.partielle[1] - c.partielle[0]) * i / 40, h = C.hauteurLune(x, t, lat, lon), s = C.etatLune(x, t); if (h > 0 && (!mieux || s.sep < mieux.s.sep)) mieux = { t, h, s }; }
        return mieux && { t: mieux.t, hauteur: mieux.h, type: mieux.s.sep < mieux.s.ro - mieux.s.rl ? 'totale' : 'partielle', part: borne((mieux.s.ro + mieux.s.rl - mieux.s.sep) / (2 * mieux.s.rl), 0, 1), contacts: c };
    }
    regler({ passage: -1.4, haut: 0.15 });
    S.ajouter('lune', {
        dessin, ciel: 1, fixe: 1, aide: 'Attrapez la Lune pour la déplacer.',
        lectures: {
            'l-temps': () => C.heure(e, instant(), S.etat().place.tz),
            'l-passage': x => Math.abs(x) < 0.02 ? 'Milieu' : `${duree(Math.abs(x))} ${x < 0 ? 'avant' : 'après'}`,
            'l-haut': x => Math.abs(x) < 0.005 ? 'Au centre' : `${nb(Math.abs(x), 2)}° ${x > 0 ? 'au-dessus' : 'en dessous'}`,
            'l-dist': x => `${Math.round(x * 1000 / 100) * 100}`.replace(/(\d{3})$/, ' $1') + ' km'
        }
    });
    S.lune = { choisir, regler, visible, LUNES, dessiner: lune, etat: () => ({ e: libre ? { id: '' } : e, k, t: maintenant(), geo: geoA(maintenant()), phase: phaseDe(geoA(maintenant())), prises }) };
})();
