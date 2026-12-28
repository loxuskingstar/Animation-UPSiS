// carte.js : petite carte déplaçable, sans bibliothèque. Fonds de l'IGN (Géoplateforme, France).
(function () {
    'use strict';
    const COUCHES = {
        plan: ['GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2', 'image/png', 18],            // au-delà, le plan affiche les numéros de parcelles
        photo: ['ORTHOIMAGERY.ORTHOPHOTOS', 'image/jpeg', 19]
    };
    const borne = (x, a, b) => Math.max(a, Math.min(b, x)), ZMIN = 3, ZMAX = 20;
    const doux = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // fond : canvas des tuiles ; dessus : canvas des dessins ; dessiner(ctx, W, H) est appelé après chaque mouvement
    window.creerCarte = function ({ fond, dessus, dessiner, saisir, surEtat }) {
        const cf = fond.getContext('2d'), cd = dessus.getContext('2d'), v = { lat: 43.6, lon: 1.44, z: 13 };
        let W = 0, H = 0, couche = 'plan', bas = 0, tuiles = new Map(), prevu = false, vol = 0, ok = 0, rate = 0;

        // Projection de Mercator, en fractions du monde
        const mx = lon => (lon + 180) / 360, my = lat => { const s = Math.sin(lat * Math.PI / 180); return 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI); };
        const latDe = y => Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180 / Math.PI, monde = z => 256 * 2 ** z;
        const ecran = (lat, lon) => [(mx(lon) - mx(v.lon)) * monde(v.z) + W / 2, (my(lat) - my(v.lat)) * monde(v.z) + H / 2];
        const lieu = (x, y) => [latDe(my(v.lat) + (y - H / 2) / monde(v.z)), (mx(v.lon) + (x - W / 2) / monde(v.z)) * 360 - 180];

        function tuile(z, x, y) {
            const cle = `${couche}/${z}/${x}/${y}`; let t = tuiles.get(cle);
            if (t) { tuiles.delete(cle); tuiles.set(cle, t); return t; }              // les plus récentes à la fin
            const [nom, format] = COUCHES[couche]; t = new Image(); t.decoding = 'async';
            t.onload = () => { t.pret = true; ok++; rafraichir(); }; t.onerror = () => { t.echec = true; rate++; rafraichir(); };
            t.src = `https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=${nom}&STYLE=normal&FORMAT=${format}&TILEMATRIXSET=PM&TILEMATRIX=${z}&TILECOL=${x}&TILEROW=${y}`;
            tuiles.set(cle, t); if (tuiles.size > 500) tuiles.delete(tuiles.keys().next().value);
            return t;
        }
        function peindre() {
            const k = Math.min(2, window.devicePixelRatio || 1), z = borne(Math.round(v.z + (k > 1 ? 0.6 : 0)), ZMIN, COUCHES[couche][2]), taille = monde(v.z) / 2 ** z;
            for (const [c, x] of [[fond, cf], [dessus, cd]]) { const w = Math.round(W * k), h = Math.round(H * k); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, W, H); }
            const gx = mx(v.lon) * monde(v.z) - W / 2, gy = my(v.lat) * monde(v.z) - H / 2, n = 2 ** z;
            for (let y = Math.max(0, Math.floor(gy / taille)); y <= Math.min(n - 1, Math.floor((gy + H) / taille)); y++) for (let x = Math.max(0, Math.floor(gx / taille)); x <= Math.min(n - 1, Math.floor((gx + W) / taille)); x++) {
                const X = x * taille - gx, Y = y * taille - gy, t = vol ? tuiles.get(`${couche}/${z}/${x}/${y}`) : tuile(z, x, y);
                if (t && t.pret) { cf.drawImage(t, X, Y, taille + 0.6, taille + 0.6); continue; }
                // En attendant : un morceau d'une tuile plus large, déjà chargée
                for (let d = 1; d <= 6 && z - d >= ZMIN; d++) {
                    const q = tuiles.get(`${couche}/${z - d}/${x >> d}/${y >> d}`); if (!q || !q.pret) continue;
                    const s = 256 / 2 ** d; cf.drawImage(q, (x & (2 ** d - 1)) * s, (y & (2 ** d - 1)) * s, s, s, X, Y, taille + 0.6, taille + 0.6); break;
                }
            }
            dessiner(cd, W, H); if (surEtat) surEtat({ vide: !ok && rate > 3 });
        }
        function rafraichir() { if (prevu) return; prevu = true; requestAnimationFrame(() => { prevu = false; const r = dessus.getBoundingClientRect(); W = r.width; H = r.height; if (W && H) peindre(); }); }

        function arreter() { if (vol) cancelAnimationFrame(vol); vol = 0; }
        // Vol vers un point : on prend de la hauteur si c'est loin
        function aller(lat, lon, z, ms = 1100) {
            arreter(); z = borne(z, ZMIN, ZMAX);
            const a = { ...v }, [X, Y] = ecran(lat, lon), loin = Math.hypot(X - W / 2, Y - H / 2) / Math.max(W, H, 1), saut = Math.min(3, Math.max(0, Math.log2(loin))), t0 = performance.now();
            if (!doux || !ms) { Object.assign(v, { lat, lon, z }); return rafraichir(); }
            const y0 = my(a.lat), y1 = my(lat);
            const pas = t => {
                const u = borne((t - t0) / ms, 0, 1), e = u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) ** 2;
                v.lat = latDe(y0 + (y1 - y0) * e); v.lon = a.lon + (lon - a.lon) * e; v.z = a.z + (z - a.z) * e - saut * Math.sin(Math.PI * u);
                vol = u < 1 ? requestAnimationFrame(pas) : 0; rafraichir();
            };
            vol = requestAnimationFrame(pas);
        }
        // Cadre une liste de points [lat, lon]
        function cadrer(points, ms) {
            const xs = points.map(p => mx(p[1])), ys = points.map(p => my(p[0])), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), marge = Math.min(70, W * 0.13);
            const z = Math.log2(Math.min((W - 2 * marge) / (x1 - x0 || 1e-9), (H - bas - 2 * Math.min(marge, (H - bas) * 0.2)) / (y1 - y0 || 1e-9)) / 256);
            const zz = borne(z, ZMIN, 19); aller(latDe((y0 + y1) / 2 + bas / 2 / monde(zz)), (x0 + x1) / 2 * 360 - 180, zz, ms);      // bas : hauteur cachée par un encadré
        }
        function zoomer(d, X = W / 2, Y = H / 2) {
            arreter(); const [lat, lon] = lieu(X, Y); v.z = borne(v.z + d, ZMIN, ZMAX);
            const [x, y] = ecran(lat, lon), m = monde(v.z); v.lat = latDe(my(v.lat) + (y - Y) / m); v.lon = (mx(v.lon) + (x - X) / m) * 360 - 180; rafraichir();
        }

        // Souris et doigts. saisir(x, y) renvoie un objet { bouger(lat, lon), clic() } ou null
        const doigts = new Map(); let prise = null, bouge = 0;
        const pos = e => { const r = dessus.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
        dessus.addEventListener('pointerdown', e => {
            arreter(); const p = pos(e); doigts.set(e.pointerId, p); try { dessus.setPointerCapture(e.pointerId); } catch (_) { /* pointeur simulé */ }
            if (doigts.size === 1) { bouge = 0; prise = saisir(...p); } else { prise = null; bouge = 99; }
        });
        dessus.addEventListener('pointermove', e => {
            const a = doigts.get(e.pointerId), p = pos(e);
            if (!a) { dessus.style.cursor = saisir(...p) ? 'pointer' : 'grab'; return; }
            const dx = p[0] - a[0], dy = p[1] - a[1]; bouge += Math.hypot(dx, dy); doigts.set(e.pointerId, p);
            if (doigts.size === 2) {
                const b = [...doigts].find(([id]) => id !== e.pointerId)[1];
                zoomer(Math.log2(Math.hypot(p[0] - b[0], p[1] - b[1]) / (Math.hypot(a[0] - b[0], a[1] - b[1]) || 1)), (p[0] + b[0]) / 2, (p[1] + b[1]) / 2);
            } else if (prise && prise.bouger) { if (bouge > 5) { dessus.style.cursor = 'grabbing'; prise.bouger(...lieu(...p)); } return; }
            if (bouge > 5) { const m = monde(v.z); v.lat = latDe(borne(my(v.lat) - dy / m, 0.01, 0.99)); v.lon = (mx(v.lon) - dx / m) * 360 - 180; dessus.style.cursor = 'grabbing'; rafraichir(); }
        });
        const lacher = e => { if (!doigts.delete(e.pointerId)) return; if (e.type === 'pointerup' && prise) { if (bouge <= 5) prise.clic(); else if (prise.fin) prise.fin(); } prise = null; dessus.style.cursor = ''; };
        dessus.addEventListener('pointerup', lacher); dessus.addEventListener('pointercancel', lacher);
        dessus.addEventListener('wheel', e => { e.preventDefault(); zoomer(-e.deltaY * 0.0022, ...pos(e)); }, { passive: false });
        new ResizeObserver(rafraichir).observe(dessus);
        { const r = dessus.getBoundingClientRect(); W = r.width; H = r.height; }

        return { marge: b => { bas = b; }, ecran, lieu, aller, cadrer, zoomer, rafraichir, etat: () => ({ ...v, W, H, ok, rate, vol: !!vol }), changerFond: c => { couche = c; ok = rate = 0; rafraichir(); } };
    };
})();
