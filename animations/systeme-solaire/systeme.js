// systeme.js : le système solaire posé sur la carte
(function () {
    'use strict';
    const P = window.Planetes, $ = id => document.getElementById(id), TAU = Math.PI * 2;
    const { ASTRES, longueur, duree, nombre } = P;
    const COUL = { encre: '#0F0D1D', marine: '#191631', creme: '#FAF0C9', soleil: '#FFDE3B', lavande: '#A6A9D1' };
    const GEO = 'https://data.geopf.fr/geocodage/';

    // Départ : place du Capitole ; Neptune tombe alors près de la Cité de l'espace
    const etat = { lat: 43.60435, lon: 1.44305, neptune: 4500, cap: 116, mode: 'ligne', date: new Date(), choix: 0, extra: false, tailles: false, zones: false };
    const NMIN = 50, NMAX = 60000, versCurseur = m => Math.round(1000 * Math.log(m / NMIN) / Math.log(NMAX / NMIN)), deCurseur = x => { const m = NMIN * (NMAX / NMIN) ** (x / 1000), p = 10 ** (Math.floor(Math.log10(m)) - 1); return Math.round(m / p) * p; };
    const k = () => P.facteur(etat.neptune), visibles = () => ASTRES.filter(a => a.zone ? etat.zones : etat.extra || !a.extra), choisi = () => ASTRES[etat.choix];

    // --- Où sont les astres ? ---------------------------------------------------------------
    function placer(a) {
        if (!a.ua) return { lat: etat.lat, lon: etat.lon, d: 0 };
        // Une région entoure le Soleil : ce point ne sert qu'à poser son nom, à l'écart du parcours
        if (a.zone) { const d = a.ua * P.UA * k(), [lat, lon] = P.destination(etat.lat, etat.lon, etat.mode === 'ligne' ? etat.cap + 38 : 200, d); return { lat, lon, d: a.zone[0] * P.UA * k() }; }
        // Voyager 1 file vers la constellation d'Ophiuchus, vers 255° de longitude écliptique
        const p = etat.mode === 'ligne' ? { cap: etat.cap, r: a.ua } : a.sonde ? { cap: P.cap(255 * P.RAD), r: a.ua } : (q => ({ cap: P.cap(q.lon), r: q.r }))(P.position(a, etat.date));
        const d = p.r * P.UA * k(), [lat, lon] = P.destination(etat.lat, etat.lon, p.cap, d);
        return { lat, lon, d, cap: p.cap };
    }

    // --- Dessin -----------------------------------------------------------------------------
    const RAYONS = { soleil: 15, mercure: 5, venus: 7, terre: 7.5, mars: 6, jupiter: 12, saturne: 10.5, uranus: 9, neptune: 9, pluton: 4.5, voyager: 5 };
    const rayonDe = a => Math.max(RAYONS[a.id], a.km * 500 * k() / resolution());
    let rayon = null;                                        // rayon de lumière en cours : { t0, d (ua), fin (ua) }
    // Régions : des points semés au hasard, toujours les mêmes, entre les deux bords
    const SEMIS = (() => { let g = 11; const h = () => (g = (g * 16807) % 2147483647) / 2147483647; return Array.from({ length: 700 }, () => [h() * 360, h(), 0.6 + h() * 0.9]); })();
    const LOIN = 4.5e6;                                      // au-delà (mètres), un cercle n'a plus de sens sur une carte plate
    function region(x, a, E, cercle, W, H) {
        const [d0, d1] = a.zone.map(u => u * P.UA * k()), infini = d1 > LOIN; if (d0 > LOIN) return;
        const px = d0 / resolution(); if (px < 8) return;
        const dedans = cercle(a.zone[0]), dehors = infini ? null : cercle(a.zone[1]), trace = pts => { pts.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.closePath(); };
        x.save(); x.beginPath(); if (infini) x.rect(-10, -10, W + 20, H + 20); else trace(dehors); trace(dedans);
        x.globalAlpha = a === choisi() ? 0.34 : 0.2; x.fillStyle = a.coul; x.fill('evenodd');
        x.globalAlpha = a === choisi() ? 1 : 0.75; x.strokeStyle = a.coul; x.lineWidth = 1; if (a === choisi()) { x.beginPath(); trace(dedans); if (dehors) trace(dehors); x.lineWidth = 2; x.stroke(); }
        const bout = Math.min(d1, LOIN, d0 * 8), n = Math.min(SEMIS.length, Math.round(px * 3 + 60));
        for (let i = 0; i < n; i++) { const [c, u, r] = SEMIS[i], [X, Y] = E(...P.destination(etat.lat, etat.lon, c, Math.sqrt(d0 * d0 + (bout * bout - d0 * d0) * u))); if (X > -3 && Y > -3 && X < W + 3 && Y < H + 3) { x.beginPath(); x.arc(X, Y, r, 0, TAU); x.fill(); } }
        x.restore();
    }
    function boule(x, a, X, Y, r) {
        if (a.zone) {
            x.fillStyle = COUL.soleil; x.beginPath(); x.arc(X, Y, a.id === 'oort' ? 1.5 : 4, 0, TAU); x.fill(); x.fillStyle = a.coul;
            for (const [c, u, s] of SEMIS.slice(0, 170)) { const d = a.id === 'oort' ? r * (0.55 + u) : r * (0.95 + u * 0.4), t = c * P.RAD; x.beginPath(); x.arc(X + d * Math.cos(t), Y + d * Math.sin(t), s * 0.8, 0, TAU); x.fill(); } return;
        }
        if (a.anneau) { x.beginPath(); x.ellipse(X, Y, r * 2, r * 0.6, -0.35, 0, TAU); x.lineWidth = r * 0.34; x.strokeStyle = 'rgba(241,221,160,0.75)'; x.stroke(); }
        if (a.sonde) { x.beginPath(); x.moveTo(X, Y - r * 1.2); x.lineTo(X + r * 1.2, Y); x.lineTo(X, Y + r * 1.2); x.lineTo(X - r * 1.2, Y); x.closePath(); x.fillStyle = a.coul; x.fill(); return; }
        if (a.id === 'soleil') { const g = x.createRadialGradient(X, Y, r * 0.8, X, Y, r * 2.2); g.addColorStop(0, 'rgba(255,222,59,0.6)'); g.addColorStop(1, 'rgba(255,222,59,0)'); x.beginPath(); x.arc(X, Y, r * 2.2, 0, TAU); x.fillStyle = g; x.fill(); }
        x.beginPath(); x.arc(X, Y, r, 0, TAU); x.fillStyle = a.coul; x.fill();
        if (a.anneau) { x.save(); x.beginPath(); x.rect(X - r * 3, Y, r * 6, r * 3); x.clip(); x.beginPath(); x.ellipse(X, Y, r * 2, r * 0.6, -0.35, 0, TAU); x.lineWidth = r * 0.34; x.strokeStyle = '#D9C27F'; x.stroke(); x.restore(); }
    }
    function dessiner(x, W, H) {
        const E = (lat, lon) => carte.ecran(lat, lon), [sx, sy] = E(etat.lat, etat.lon);
        const chemin = (pts, c, l, tirets) => { x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.strokeStyle = c; x.lineWidth = l; x.setLineDash(tirets || []); x.stroke(); x.setLineDash([]); };
        const cercle = ua => Array.from({ length: 121 }, (_, i) => E(...P.destination(etat.lat, etat.lon, i * 3, ua * P.UA * k())));
        for (const a of visibles()) if (a.zone) region(x, a, E, cercle, W, H);
        for (const a of visibles()) {
            if (!a.ua || a.zone || (a.sonde && etat.mode === 'reel')) continue;
            const pts = etat.mode === 'ligne' ? cercle(a.ua) : P.contour(a).map(q => E(...P.destination(etat.lat, etat.lon, P.cap(q.lon), q.r * P.UA * k())));
            if (Math.hypot(pts[0][0] - sx, pts[0][1] - sy) < 5) continue;
            chemin(pts, 'rgba(15,13,29,0.55)', 4); chemin(pts, a === choisi() ? a.coul : 'rgba(250,240,201,0.6)', a === choisi() ? 2.5 : 1.3);
        }
        const L = visibles().map(a => { const p = placer(a), [X, Y] = E(p.lat, p.lon); return { a, X, Y }; });
        const dernier = L.filter(p => !p.a.zone).pop();
        if (etat.mode === 'ligne') chemin([[sx, sy], [dernier.X, dernier.Y]], COUL.soleil, 2.5, [8, 7]);
        if (rayon) { const pts = cercle(rayon.d); chemin(pts, 'rgba(255,222,59,0.35)', 12); chemin(pts, COUL.soleil, 3.5); }

        // Le dernier dessiné est au-dessus : l'astre choisi, puis le Soleil
        const ordre = [...L].sort((p, q) => (p.a === choisi()) - (q.a === choisi()) || q.a.ua - p.a.ua);
        for (const { a, X, Y } of ordre) {
            if (a.zone) continue;
            const r = rayonDe(a);
            const pres = a !== choisi() && a.ua && Math.hypot(X - sx, Y - sy) < 14 && etat.choix !== ASTRES.indexOf(a); if (pres) continue;      // confondu avec le Soleil
            if (a === choisi()) { x.beginPath(); x.arc(X, Y, r + 6, 0, TAU); x.fillStyle = 'rgba(15,13,29,0.7)'; x.fill(); x.strokeStyle = COUL.creme; x.lineWidth = 2.5; x.stroke(); }
            else { x.beginPath(); x.arc(X, Y, r + 2.5, 0, TAU); x.fillStyle = 'rgba(15,13,29,0.7)'; x.fill(); }
            boule(x, a, X, Y, r);
        }
        // Noms : le choisi d'abord, puis du plus loin au plus proche, sans chevauchement
        const pris = []; x.textBaseline = 'middle'; x.lineJoin = 'round';
        for (const { a, X, Y } of [...L].sort((p, q) => (q.a === choisi()) - (p.a === choisi()) || !!p.a.ua - !!q.a.ua || q.a.ua - p.a.ua)) {
            if (X < -20 || X > W + 20 || Y < -20 || Y > H + 20) continue;
            if (a.zone && (Math.hypot(X - sx, Y - sy) < 60 || a.zone[0] * P.UA * k() > LOIN)) continue;
            x.font = `700 ${a === choisi() ? 18 : 16}px 'Josefin Sans', sans-serif`;
            const l = x.measureText(a.nom).width, r = (RAYONS[a.id] || 8) * (a.anneau ? 2 : 1) + 9;
            const places = (a.zone ? [[X - l / 2, Y], [X - l / 2, Y + 24], [X - l / 2, Y - 24], [X + 10, Y + 12]] : [[X + r, Y], [X - r - l, Y], [X - l / 2, Y - r - 9], [X - l / 2, Y + r + 9]]).map(([u, v]) => [u, v, u - 4, v - 11, u + l + 4, v + 11]);
            const q = places.find(b => b[2] > 0 && b[4] < W && pris.every(c => b[2] > c[4] || b[4] < c[2] || b[3] > c[5] || b[5] < c[3]) && L.every(o => o.a === a || o.a.zone || o.X < b[2] - 6 || o.X > b[4] + 6 || o.Y < b[3] || o.Y > b[5])) || (a === choisi() || !a.ua ? places[2] : null);
            if (!q) continue; pris.push(q.slice(0)); x.textAlign = 'left'; x.lineWidth = 5; x.strokeStyle = COUL.encre; x.strokeText(a.nom, q[0], q[1] + 1); x.fillStyle = a === choisi() ? COUL.soleil : COUL.creme; x.fillText(a.nom, q[0], q[1] + 1);
        }
    }
    const resolution = () => { const v = carte.etat(); return 156543 * Math.cos(v.lat * P.RAD) / 2 ** v.z; };        // mètres par pixel

    function saisir(x, y) {
        let m = null, d = 26;
        for (const a of visibles()) { const p = placer(a), [X, Y] = carte.ecran(p.lat, p.lon), e = Math.hypot(x - X, y - Y) - (a.ua ? 0 : 6); if (e < d) { d = e; m = a; } }
        if (!m) return null;
        const clic = () => choisir(ASTRES.indexOf(m), false);
        if (!m.ua) return { clic, bouger: (lat, lon) => { etat.lat = lat; etat.lon = lon; maj(); }, fin: adresseBientot };
        if (etat.mode === 'ligne' && !m.zone) return { clic, bouger: (lat, lon) => { etat.cap = Math.round(P.mesure(etat.lat, etat.lon, lat, lon).cap); maj(); }, fin: adresseBientot };
        return { clic };
    }
    const carte = window.creerCarte({ fond: $('fond'), dessus: $('dessus'), dessiner, saisir, surEtat: e => { $('hors-ligne').hidden = !e.vide; } });

    // --- Encadré des tailles : le Soleil et les planètes côte à côte, à la même échelle --------
    let cases = [];
    function comparer() {
        const c = $('comparer'), on = etat.tailles; $('scene').classList.toggle('tailles', on); carte.marge(on ? c.offsetHeight + 14 : 0); if (!on) return;
        const q = Math.min(2, window.devicePixelRatio || 1), { width: W, height: H } = c.getBoundingClientRect(), x = c.getContext('2d'), petit = W < 700; if (!W) return;
        c.width = W * q; c.height = H * q; x.setTransform(q, 0, 0, q, 0, 0);
        const L = visibles().filter(a => a.ua && !a.zone && !a.sonde), jup = ASTRES.find(a => a.id === 'jupiter').km, mini = petit ? 25 : 66, bord = petit ? 34 : 78;
        // Largeur de chaque astre pour un Jupiter de d pixels ; on prend le plus grand d qui tient
        const large = (a, d) => Math.max(mini, a.km / jup * d * (a.anneau ? 2.35 : 1) + (petit ? 6 : 16)), somme = d => L.reduce((t, a) => t + large(a, d), 0);
        let d = petit ? 56 : Math.min(92, H - 58); while (d > 10 && somme(d) > W - bord - 6) d--;
        const jeu = (W - bord - 6 - somme(d)) / L.length, cy = petit ? 38 : (H - 44) / 2 + 1, rS = ASTRES[0].km / jup * d / 2;
        x.save(); x.beginPath(); x.roundRect(0, 0, W, H, 16); x.clip(); x.fillStyle = 'rgba(15,13,29,0.94)'; x.fillRect(0, 0, W, H);
        const g = x.createRadialGradient(bord - 14 - rS, cy, rS, bord - 14 - rS, cy, rS + 26); g.addColorStop(0, 'rgba(255,222,59,0.45)'); g.addColorStop(1, 'rgba(255,222,59,0)'); x.fillStyle = g; x.fillRect(0, 0, bord + 14, H);
        x.beginPath(); x.arc(bord - 14 - rS, cy, rS, 0, TAU); x.fillStyle = COUL.soleil; x.fill(); x.restore();
        const ecrire = (t, X, Y, coul, taille, gras) => { x.font = `${gras ? 700 : 400} ${taille}px 'Josefin Sans', sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = coul; x.fillText(t, X, Y); };
        if (petit) { x.save(); x.translate(11, H / 2); x.rotate(-Math.PI / 2); ecrire('Soleil', 0, 1, COUL.marine, 13, true); x.restore(); }
        else { ecrire('Soleil', 31, H - 34, COUL.marine, 15, true); ecrire(longueur(ASTRES[0].km * 1000 * k()), 31, H - 16, COUL.marine, 14); }
        cases = [{ a: ASTRES[0], x0: 0, x1: bord }]; let X = bord;
        L.forEach((a, i) => {
            const l = large(a, d) + jeu, m = X + l / 2, on = a === choisi(), r = a.km / jup * d / 2; boule(x, a, m, cy, r);
            if (r < 1.5) { x.beginPath(); x.arc(m, cy, 6, 0, TAU); x.strokeStyle = 'rgba(250,240,201,0.55)'; x.lineWidth = 1; x.stroke(); }      // cercle repère : l'astre est presque invisible à cette échelle
            ecrire(a.nom, petit ? Math.min(m, W - 6 - a.nom.length * 3.8) : m, petit ? H - (i % 2 ? 12 : 28) : H - 34, on ? COUL.soleil : COUL.creme, petit ? 13 : 15, true); if (!petit) ecrire(longueur(a.km * 1000 * k()), m, H - 16, COUL.lavande, 14);
            cases.push({ a, x0: X, x1: X + l }); X += l;
        });
    }
    $('comparer').addEventListener('click', e => { const X = e.clientX - $('comparer').getBoundingClientRect().left, z = cases.find(c => X >= c.x0 && X < c.x1); if (z) choisir(ASTRES.indexOf(z.a)); });
    new ResizeObserver(() => comparer()).observe($('comparer'));

    // --- Textes du panneau ------------------------------------------------------------------
    const CAPS = ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ouest', 'ouest', 'nord-ouest'];
    const etendue = a => { const [u, v] = a.zone.map(x => longueur(x * P.UA * k())), n = u.split(' ').pop(); return v.endsWith(` ${n}`) && !v.includes('million') ? `de ${u.slice(0, -n.length - 1)} à ${v}` : `de ${u} à ${v}`; };
    const comme = a => a.zone ? `S'étend ${etendue(a)}` : a.sonde ? 'Invisible à cette échelle' : `${longueur(a.km * 1000 * k())}, comme ${P.objet(a.km * 1000 * k())}`;
    const marche = d => duree(d / (5000 / 3600));
    function image() {
        const c = $('f-image'), q = Math.min(2, window.devicePixelRatio || 1), x = c.getContext('2d'), a = choisi(); c.width = c.height = 76 * q; x.scale(q, q); boule(x, a, 38, 38, a.zone ? 23 : a.anneau ? 15 : a.ua ? 22 : 20);
    }
    function maj() {
        const a = choisi(), p = placer(a), i = visibles().indexOf(a);
        $('f-nom').textContent = a.nom; $('f-objet').textContent = comme(a); image();
        for (const l of ['distance', 'marche', 'lumiere']) $('f-l-' + l).hidden = !a.ua;
        $('f-distance').textContent = (a.zone ? 'dès ' : '') + longueur(p.d); $('f-marche').textContent = marche(p.d); $('f-lumiere').textContent = duree(p.d / k() / P.LUMIERE);
        $('f-fait').textContent = a.fait(k());
        $('f-avant').hidden = i === 0; $('f-apres').textContent = i === 0 ? 'Partir du Soleil' : i === visibles().length - 1 ? 'Revenir au Soleil' : visibles()[i + 1].zone ? visibles()[i + 1].nom : `Vers ${visibles()[i + 1].nom}`;

        $('e-neptune').value = versCurseur(etat.neptune); $('e-valeur').textContent = longueur(etat.neptune); $('e-neptune').setAttribute('aria-valuetext', longueur(etat.neptune));
        $('e-choix').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.m === etat.neptune)));
        $('e-note').textContent = `Le Soleil mesure ${longueur(ASTRES[0].km * 1000 * k())} et 1 cm représente ${longueur(0.01 / k())}.`;
        $('d-mode').value = etat.mode; document.querySelectorAll('[data-d]').forEach(e => { e.hidden = e.dataset.d !== etat.mode; });
        $('d-cap').value = etat.cap; $('d-cap-valeur').textContent = CAPS[Math.round(etat.cap / 45) % 8]; $('d-cap').setAttribute('aria-valuetext', $('d-cap-valeur').textContent);
        const jour = etat.date.toISOString().slice(0, 10); if ($('d-date').value !== jour) $('d-date').value = jour;

        const c = P.LUMIERE * k();
        $('l-texte').textContent = `À cette échelle, la lumière avance de ${longueur(c)} par seconde${c < 1.39 ? ', moins vite qu\'une personne qui marche' : c < 7 ? ', comme un cycliste ou un coureur' : ''}. Elle met pourtant ${duree(P.NEPTUNE * P.UA / P.LUMIERE)} pour rejoindre Neptune.`;
        const px = 4.2465 * 63241.077 * P.UA * k();
        $('proxima').textContent = `Et l'étoile la plus proche ? Proxima du Centaure serait à ${longueur(px)}${px > 40.075e6 ? ', plus que le tour de la Terre' : px > 3e6 ? ', bien au-delà de l\'Europe' : ''}.`;
        const aide = etat.mode === 'ligne' ? 'Déplacez le Soleil, ou une planète pour tourner le parcours.' : 'Déplacez le Soleil. Vue de dessus : les planètes tournent toutes dans le même sens.'; if ($('aide').textContent !== aide) $('aide').textContent = aide;
        liste(); comparer(); carte.rafraichir(); adresseBientot();
    }
    function liste() {
        const L = visibles();
        if ($('liste').children.length !== L.length) $('liste').innerHTML = L.map(a => `<li><button type="button" data-id="${a.id}"><i style="background:${a.coul}"></i><span><strong>${a.nom}</strong><small></small></span><b></b></button></li>`).join('');
        [...$('liste').querySelectorAll('button')].forEach((b, i) => { const a = L[i]; b.querySelector('small').textContent = comme(a); b.querySelector('b').textContent = a.ua && !a.zone ? longueur(placer(a).d) : ''; if (a === choisi()) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    }
    function toutVoir(ms) {
        const pts = visibles().filter(a => !a.sonde && !a.zone).map(placer).map(p => [p.lat, p.lon]);
        if (etat.zones && etat.mode === 'ligne') pts.push(P.destination(etat.lat, etat.lon, etat.cap, 50 * P.UA * k()));
        if (etat.mode === 'reel') for (const c of [0, 90, 180, 270]) pts.push(P.destination(etat.lat, etat.lon, c, (etat.zones ? 50 : etat.extra ? 40 : 30.3) * P.UA * k()));
        carte.cadrer(pts, ms);
    }
    // voyage : la carte vole jusqu'à l'astre
    function choisir(i, voyage = true) {
        etat.choix = i; maj(); if (!voyage) return;
        if (window.innerWidth > 860) document.querySelector('.panneau').scrollTop = 0; else window.scrollTo({ top: 0 });
        const a = choisi(), p = placer(a); if (!a.ua) return toutVoir();
        if (a.zone) { const d = (a.id === 'oort' ? Math.min(a.zone[0] * 1.5 * P.UA * k(), LOIN) : a.zone[1] * P.UA * k()); return carte.cadrer([0, 90, 180, 270].map(c => P.destination(etat.lat, etat.lon, c, d))); }
        const voisin = Math.min(...visibles().filter(b => b !== a && !b.zone).map(b => Math.abs(b.ua - a.ua))) * P.UA * k();        // assez près pour le distinguer du voisin
        carte.aller(p.lat, p.lon, Math.min(18.5, Math.log2(156543 * Math.cos(p.lat * P.RAD) * 130 / voisin)));
    }

    // --- Adresses (IGN) ---------------------------------------------------------------------
    const memoire = new Map(); let attente = 0;
    async function adresse(p) {
        const cle = `${p.lat.toFixed(5)},${p.lon.toFixed(5)}`; if (memoire.has(cle)) return memoire.get(cle);
        const r = await fetch(`${GEO}reverse?lon=${p.lon.toFixed(5)}&lat=${p.lat.toFixed(5)}&limit=1`); if (!r.ok) throw new Error(r.status);
        const f = (await r.json()).features[0], q = f && f.properties;
        const t = !q ? '' : q.distance > 150 ? `à ${longueur(q.distance)} de ${q.name || q.label}, ${q.city}` : `${q.name || q.label}, ${q.city}`;
        memoire.set(cle, t); return t;
    }
    function adresseBientot() {
        clearTimeout(attente); $('f-adresse').textContent = ''; if (rayon || lecture || choisi().zone) return;
        attente = setTimeout(async () => { const a = choisi(), p = placer(a); try { const t = await adresse(p), q = placer(choisi()); if (choisi() === a && q.lat === p.lat && q.lon === p.lon && t) $('f-adresse').textContent = `Ici : ${t}`; } catch (_) { /* hors connexion : pas d'adresse */ } }, 600);
    }
    function poser(lat, lon) { etat.lat = lat; etat.lon = lon; etat.choix = 0; stop(); maj(); toutVoir(); }
    const erreur = t => { $('r-erreur').textContent = t; $('r-erreur').hidden = !t; };
    $('recherche').addEventListener('submit', async ev => {
        ev.preventDefault(); const q = $('r-texte').value.trim(), zone = $('r-liste'); zone.textContent = ''; if (q.length < 3) return erreur('Écrivez au moins trois lettres.');
        erreur('Recherche…');
        try {
            const r = await fetch(`${GEO}search?q=${encodeURIComponent(q)}&index=address,poi&limit=6`); if (!r.ok) throw new Error(r.status);
            const l = (await r.json()).features; erreur(l.length ? '' : 'Aucun lieu trouvé en France. Essayez avec le nom de la ville.');
            for (const f of l) {
                const p = f.properties, b = document.createElement('button'), s = document.createElement('strong'), m = document.createElement('small'), un = x => Array.isArray(x) ? x[0] : x || '';
                b.type = 'button'; s.textContent = p.toponym || un(p.name) || p.label; m.textContent = [un(p.category), [un(p.postcode), un(p.city)].filter(Boolean).join(' ')].filter(Boolean).join(', '); b.append(s, m);
                b.addEventListener('click', () => { zone.textContent = ''; $('r-texte').value = s.textContent; const [lon, lat] = f.geometry.coordinates; poser(lat, lon); }); zone.append(b);
            }
        } catch (_) { erreur('La recherche demande une connexion à Internet. Vous pouvez aussi déplacer le Soleil sur la carte.'); }
    });
    $('r-position').addEventListener('click', () => {
        if (!navigator.geolocation) return erreur('Votre navigateur ne donne pas accès à la position.');
        erreur('Recherche de votre position…'); navigator.geolocation.getCurrentPosition(p => { erreur(''); poser(p.coords.latitude, p.coords.longitude); }, () => erreur('Position indisponible. Cherchez une adresse.'), { timeout: 10000, maximumAge: 6e5 });
    });

    // --- Animations : planètes en mouvement, rayon de lumière -------------------------------
    let lecture = 0;
    function stop() {
        if (lecture) cancelAnimationFrame(lecture); lecture = 0; $('d-lecture').textContent = 'Lecture';
        if (rayon) cancelAnimationFrame(rayon.id); rayon = null; $('chrono').hidden = true; $('l-lancer').textContent = 'Lancer un rayon de lumière'; carte.rafraichir();
    }
    $('d-lecture').addEventListener('click', () => {
        if (lecture) { stop(); return adresseBientot(); } stop(); $('d-lecture').textContent = 'Pause'; let avant = 0;
        const pas = t => { const d = avant ? Math.min(100, t - avant) : 0; avant = t; const n = new Date(etat.date.getTime() + d / 1000 * $('d-vitesse').value * 864e5); if (n.getUTCFullYear() > 2100) { stop(); return; } etat.date = n; lecture = requestAnimationFrame(pas); maj(); };
        lecture = requestAnimationFrame(pas);
    });
    $('l-lancer').addEventListener('click', () => {
        if (rayon) { stop(); return adresseBientot(); } stop(); toutVoir(); if (window.innerWidth <= 860) window.scrollTo({ top: 0 });
        const fin = etat.zones ? 50 : etat.extra ? 40.5 : 31, total = 26000; $('l-lancer').textContent = 'Arrêter'; $('chrono').hidden = false; rayon = { d: 0, id: 0 }; adresseBientot();
        // Départ lent pour voir passer les planètes proches ; le chronomètre donne le vrai temps écoulé
        let t0 = 0; const pas = t => {
            t0 = t0 || t; const u = Math.min(1, (t - t0) / total); rayon.d = fin * u ** 2.2; const pass = visibles().filter(a => a.ua && !a.zone && placer(a).d / k() / P.UA <= rayon.d).pop();
            $('chrono').textContent = `${duree(rayon.d * P.UA / P.LUMIERE)}${pass ? `, ${pass.nom} dépassée`.replace('Pluton dépassée', 'Pluton dépassé') : ''}`; carte.rafraichir();
            if (u < 1) rayon.id = requestAnimationFrame(pas); else { stop(); adresseBientot(); }
        };
        rayon.id = requestAnimationFrame(pas);
    });

    // --- Réglages ---------------------------------------------------------------------------
    $('f-avant').addEventListener('click', () => choisir(ASTRES.indexOf(visibles()[visibles().indexOf(choisi()) - 1])));
    $('a-zones').addEventListener('change', e => { stop(); etat.zones = e.target.checked; if (choisi().zone && !etat.zones) etat.choix = 0; maj(); toutVoir(); });
    $('f-apres').addEventListener('click', () => choisir(ASTRES.indexOf(visibles()[(visibles().indexOf(choisi()) + 1) % visibles().length])));
    $('liste').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { choisir(ASTRES.findIndex(a => a.id === b.dataset.id)); $('f-nom').focus({ preventScroll: true }); } });
    $('e-neptune').addEventListener('input', e => { etat.neptune = deCurseur(+e.target.value); maj(); toutVoir(0); });
    $('e-tailles').addEventListener('change', e => { etat.tailles = e.target.checked; comparer(); toutVoir(); });
    $('e-choix').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { etat.neptune = +b.dataset.m; etat.choix = 0; maj(); toutVoir(); } });
    $('d-mode').addEventListener('change', e => { stop(); etat.mode = e.target.value; maj(); toutVoir(); });
    $('d-cap').addEventListener('input', e => { etat.cap = +e.target.value; maj(); });
    $('d-date').addEventListener('change', e => { stop(); const d = new Date(e.target.value + 'T12:00:00Z'); if (!isNaN(d)) { etat.date = d; maj(); } });
    $('a-fond').addEventListener('change', e => { document.body.dataset.fond = e.target.value; carte.changerFond(e.target.value); });
    $('a-extra').addEventListener('change', e => { stop(); etat.extra = e.target.checked; if (choisi().extra && !etat.extra) etat.choix = 0; maj(); toutVoir(); });
    $('plus').addEventListener('click', () => carte.zoomer(1)); $('moins').addEventListener('click', () => carte.zoomer(-1)); $('tout').addEventListener('click', () => toutVoir());
    if (!document.fullscreenEnabled) $('plein-ecran').hidden = true;
    $('plein-ecran').addEventListener('click', () => $('appli').requestFullscreen());

    // --- Partage et impression --------------------------------------------------------------
    const adresseWeb = () => `${location.href.split('#')[0]}#${[etat.lat.toFixed(5), etat.lon.toFixed(5), etat.neptune, etat.cap, etat.mode, etat.extra ? 1 : 0, etat.tailles ? 1 : 0, etat.zones ? 1 : 0].join(',')}`;
    $('p-lien').addEventListener('click', async () => {
        const u = adresseWeb(); try { history.replaceState(null, '', u); } catch (_) { /* fichier local */ }
        try { await navigator.clipboard.writeText(u); $('p-etat').textContent = 'Lien copié. Il ouvre la carte avec les mêmes réglages.'; } catch (_) { $('p-etat').textContent = 'Le lien est dans la barre d\'adresse : copiez-le.'; }
    });
    function lireAdresse() {
        const [lat, lon, n, c, m, x, g, w] = location.hash.slice(1).split(','), v = [lat, lon, n, c].map(Number);
        if (v.length < 4 || v.some(isNaN) || !lat || Math.abs(v[0]) > 80 || Math.abs(v[1]) > 180 || v[2] < NMIN || v[2] > NMAX) return;
        Object.assign(etat, { lat: v[0], lon: v[1], neptune: v[2], cap: ((v[3] % 360) + 360) % 360, mode: m === 'reel' ? 'reel' : 'ligne', extra: x === '1', tailles: g === '1', zones: w === '1' }); $('a-zones').checked = etat.zones; $('a-extra').checked = etat.extra; $('e-tailles').checked = etat.tailles;
    }
    async function preparerParcours() {
        $('i-echelle').textContent = `1 cm représente ${longueur(0.01 / k())}. ${etat.mode === 'ligne' ? `Direction : ${CAPS[Math.round(etat.cap / 45) % 8]}.` : `Positions du ${etat.date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}.`}`;
        const lignes = await Promise.all(visibles().filter(a => !a.sonde && !a.zone).map(async a => { const p = placer(a); let ou = ''; try { ou = await adresse(p); } catch (_) { /* hors connexion */ } return [a.nom, comme(a), a.ua ? `${longueur(p.d)}, ${marche(p.d)} à pied` : '', ou || `${p.lat.toFixed(5)}, ${p.lon.toFixed(5)}`]; }));
        $('i-lignes').textContent = ''; for (const l of lignes) { const tr = document.createElement('tr'); for (const c of l) { const td = document.createElement('td'); td.textContent = c; tr.append(td); } $('i-lignes').append(tr); }
    }
    $('p-imprimer').addEventListener('click', async () => { $('p-etat').textContent = 'Préparation…'; stop(); toutVoir(0); await preparerParcours(); $('p-etat').textContent = ''; window.print(); });

    document.body.dataset.fond = 'plan'; lireAdresse(); maj(); toutVoir(0);
    window.addEventListener('hashchange', () => { stop(); lireAdresse(); maj(); toutVoir(); });
    if (document.fonts) document.fonts.ready.then(() => { comparer(); carte.rafraichir(); });
    window.Systeme = { etat, carte, choisir, placer, maj, toutVoir, poser, preparerParcours, lumiere: () => rayon && rayon.d };
})();
