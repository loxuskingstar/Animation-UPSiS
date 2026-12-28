// lune.js : éclipses de Lune
(function () {
    'use strict';
    const S = window.Sim, C = window.Calcul, { $, ctx, ciel, cc, COUL, borne, disque, halo, texte, trait, forme } = S;
    const LUNES = window.ECLIPSES_LUNE;
    let e = LUNES.find(x => C.instantMs(x, 0) > Date.now() && x.genre === 'totale') || LUNES[0], k = C.contactsLune(e);
    const debut = () => k.penombre[0] - 0.1, fin = () => k.penombre[1] + 0.1;
    const instant = () => debut() + (fin() - debut()) * S.val('l-temps') / 1000;
    const placer = t => { $('l-temps').value = Math.round((t - debut()) / (fin() - debut()) * 1000); };
    const MERS = [[-0.35, -0.35, 0.3, 0.26], [0.22, -0.38, 0.2, 0.17], [0.42, -0.12, 0.22, 0.18], [0.62, 0.1, 0.13, 0.18], [-0.5, 0.08, 0.28, 0.36], [-0.2, 0.38, 0.22, 0.16], [0.68, -0.3, 0.1, 0.08], [0.45, 0.22, 0.12, 0.14]];

    // Lune de rayon R en (X, Y), avec l'ombre de la Terre. Est à gauche, nord en haut.
    function lune(x, X, Y, R, s) {
        const q = R / s.rl, ox = X + s.dx * q, oy = Y + s.dy * q;            // centre de l'ombre
        const enfonce = borne((s.ro + s.rl - s.sep) / (2 * s.rl), 0, 1), rouge = borne((enfonce - 0.55) / 0.4, 0, 1);
        x.save(); x.beginPath(); x.arc(X, Y, R, 0, S.TAU); x.clip();
        x.fillStyle = COUL.creme; x.fillRect(X - R, Y - R, 2 * R, 2 * R);
        for (const [a, b, c, d] of MERS) { x.beginPath(); x.ellipse(X + a * R, Y + b * R, c * R, d * R, a, 0, S.TAU); x.fillStyle = 'rgba(166,160,170,0.5)'; x.fill(); }
        const pen = x.createRadialGradient(ox, oy, s.ro * q, ox, oy, s.rp * q);
        pen.addColorStop(0, 'rgba(25,22,49,0.6)'); pen.addColorStop(0.5, 'rgba(25,22,49,0.2)'); pen.addColorStop(1, 'rgba(25,22,49,0)');
        x.fillStyle = pen; x.fillRect(X - R, Y - R, 2 * R, 2 * R);
        // Tant qu'une partie est au soleil, l'œil ébloui voit l'ombre presque noire ; ensuite le rouge apparaît
        const c = (n, r) => n.map((v, i) => Math.round(v + (r[i] - v) * rouge)).join();
        const omb = x.createRadialGradient(ox, oy, 0, ox, oy, s.ro * q);
        omb.addColorStop(0, `rgba(${c([20, 14, 26], [92, 26, 20])},0.93)`); omb.addColorStop(0.7, `rgba(${c([24, 17, 30], [158, 58, 36])},0.88)`); omb.addColorStop(1, `rgba(${c([38, 28, 44], [214, 116, 78])},0.8)`);
        disque(x, ox, oy, s.ro * q, omb);
        x.restore();
    }
    const phase = t => { const s = C.etatLune(e, t); return s.sep < s.ro - s.rl ? 'totale' : s.sep < s.ro + s.rl ? 'partielle' : s.sep < s.rp + s.rl ? 'penombre' : 'aucune'; };

    function dessin() {
        const [W, H] = S.taille(), t = instant(), s = C.etatLune(e, t), { place } = S.etat(), h = C.hauteurLune(e, t, place.lat, place.lon), p = phase(t);
        ctx.fillStyle = COUL.encre; ctx.fillRect(0, 0, W, H); S.etoiles();
        const schema = H > 480, HV = schema ? H * 0.64 : H, X = W / 2, Y = HV / 2 + 6, q = Math.min(W / 2 / 1.7, HV / 2 / 1.42);
        disque(ctx, X, Y, s.rp * q, 'rgba(166,169,209,0.1)'); disque(ctx, X, Y, s.ro * q, 'rgba(242,120,90,0.16)');
        for (const r of [s.rp, s.ro]) { ctx.beginPath(); ctx.arc(X, Y, r * q, 0, S.TAU); ctx.strokeStyle = r === s.ro ? 'rgba(242,163,154,0.6)' : 'rgba(166,169,209,0.35)'; ctx.lineWidth = 1.5; ctx.stroke(); }
        const P = z => { const a = C.etatLune(e, z); return [X - a.dx * q, Y - a.dy * q]; };
        trait([P(debut()), P(fin())], 'rgba(250,240,201,0.35)', 1.5, [5, 6]);
        const bas = s.dy < 0 || (s.dy === 0 && C.etatLune(e, k.max).dy < 0) ? -1 : 1;    // noms du côté libre
        texte('Ombre de la Terre', X, Y + bas * s.ro * q * 0.72, COUL.corail, 'center', W < 600 ? 14 : 16); texte('Pénombre', X, Y + bas * (s.ro + s.rp) / 2 * q, COUL.lavande, 'center', W < 600 ? 14 : 16);
        const [lx, ly] = P(t), R = s.rl * q;
        if (p !== 'totale') halo(ctx, lx, ly, R * 0.9, R * 1.5, '250,240,201', 0.25);
        lune(ctx, lx, ly, R, s);

        if (schema) {
            // Vue de dessus : pourquoi l'ombre est rouge
            const y0 = HV, h0 = H - HV, cy = y0 + h0 * 0.52, rT = h0 * 0.2, xT = W * 0.4, xL = W * 0.86, rL = rT * 0.272, rO = rL * s.ro / s.rl, rP = rL * s.rp / s.rl;
            const yl = cy - s.dx / s.rl * rL, cible = borne(yl, cy - rO + rL, cy + rO - rL);
            ctx.save(); ctx.beginPath(); ctx.rect(0, y0, W, h0); ctx.clip();
            ctx.fillStyle = COUL.marine; ctx.fillRect(0, y0, W, h0);
            const loin = f => (W - xT) / (xL - xT) * (f - rT) + rT;
            forme([[xT, cy - rT], [W, cy - loin(rP)], [W, cy + loin(rP)], [xT, cy + rT]], 'rgba(15,13,29,0.45)');
            const g = ctx.createLinearGradient(xT, 0, W, 0); g.addColorStop(0, '#0F0D1D'); g.addColorStop(1, '#5A2620');
            forme([[xT, cy - rT], [W, cy - loin(rO)], [W, cy + loin(rO)], [xT, cy + rT]], g);
            for (const c of [-1, 1]) for (const d of [0.1, 0.8]) trait([[0, cy + c * rT * 1.5], [xT, cy + c * rT * 1.05], [xL, cible - c * rL * d]], 'rgba(242,140,110,0.75)', 1.5);
            halo(ctx, 0, cy, h0 * 0.2, h0 * 0.75, '255,222,59', 0.6); disque(ctx, 0, cy, h0 * 0.34, COUL.soleil);
            disque(ctx, xT, cy, rT * 1.09, 'rgba(242,163,154,0.8)'); disque(ctx, xT, cy, rT, COUL.ardoise);
            disque(ctx, xL, yl, rL, p === 'totale' ? '#C4643F' : p === 'partielle' ? '#A08C8C' : COUL.creme); ctx.restore();
            texte('Soleil', 12, y0 + h0 * 0.93, COUL.creme, 'left', 15); texte('Terre et son atmosphère', xT, y0 + h0 * 0.93, COUL.creme, 'center', 15);
            texte('Seule la lumière rouge atteint la Lune', (xT + xL) / 2 + 10, y0 + h0 * 0.1, COUL.corail, 'center', 15);
        }

        // Vue depuis le lieu choisi
        const [w, hc] = S.ajuster(ciel, cc); cc.fillStyle = h > 0 ? COUL.encre : COUL.marine; cc.fillRect(0, 0, w, hc);
        if (h > 0) { if (p !== 'totale') halo(cc, w / 2, hc / 2, hc * 0.28, hc * 0.5, '250,240,201', 0.3); lune(cc, w / 2, hc / 2, hc * 0.33, s); }
        $('ciel-lieu').textContent = `${place.nom}, ${C.heure(e, t, place.tz)}`;
        $('ciel-type').textContent = h > 0 ? { totale: 'Lune rouge', partielle: 'Éclipse partielle', penombre: 'Dans la pénombre', aucune: 'Pleine Lune' }[p] : 'Lune couchée';
        $('ciel-cache').textContent = h > 0 ? `La Lune est à ${Math.round(h)}° de hauteur.` : 'La Lune est sous l\'horizon.';

        const plageTxt = z => `de ${C.heure(e, z[0], place.tz)} à ${C.heure(e, z[1], place.tz)}`;
        const horaires = `Le ${C.jour(e, k.max, place.tz)}, la Lune est dans l'ombre ${plageTxt(k.partielle)}${k.totale ? `, et entièrement ${plageTxt(k.totale)}` : ''}.`;
        const texteP = {
            totale: 'L\'atmosphère de la Terre dévie vers la Lune un peu de lumière rouge, celle de tous les couchers de Soleil du moment.',
            partielle: 'La Lune entre dans l\'ombre de la Terre. Le bord de cette ombre est rond : une preuve, connue dès l\'Antiquité, que la Terre l\'est aussi.',
            penombre: 'La Terre cache une partie du Soleil vu de la Lune. L\'assombrissement est à peine visible.', aucune: 'La pleine Lune n\'a pas encore atteint l\'ombre, ou vient d\'en sortir.'
        }[p];
        S.constat({ totale: 'Pourquoi est-elle rouge ?', partielle: 'L\'ombre de la Terre', penombre: 'Dans la pénombre', aucune: 'Pleine Lune' }[p], `${texteP} ${horaires}`);
    }

    function choisir(id, t) { e = LUNES.find(x => x.id === id); k = C.contactsLune(e); $('l-eclipse').value = id; placer(t === undefined ? k.max : t); }
    $('l-eclipse').innerHTML = LUNES.map(x => `<option value="${x.id}">${x.titre}, ${x.genre}</option>`).join('');
    $('l-eclipse').addEventListener('change', ev => { S.arreter(); choisir(ev.target.value); S.redessiner(); });
    $('l-max').addEventListener('click', () => { S.arreter(); placer(k.max); S.redessiner(); });
    choisir(e.id);
    // Visible d'un lieu si la Lune est levée pendant une partie du passage dans l'ombre
    function visible(x, lat, lon) {
        const c = C.contactsLune(x); let mieux = null;
        for (let i = 0; i <= 40; i++) { const t = c.partielle[0] + (c.partielle[1] - c.partielle[0]) * i / 40, h = C.hauteurLune(x, t, lat, lon), s = C.etatLune(x, t); if (h > 0 && (!mieux || s.sep < mieux.s.sep)) mieux = { t, h, s }; }
        return mieux && { t: mieux.t, hauteur: mieux.h, type: mieux.s.sep < mieux.s.ro - mieux.s.rl ? 'totale' : 'partielle', part: borne((mieux.s.ro + mieux.s.rl - mieux.s.sep) / (2 * mieux.s.rl), 0, 1), contacts: c };
    }
    S.ajouter('lune', { dessin, ciel: 1, fixe: 1, lectures: { 'l-temps': () => C.heure(e, instant(), S.etat().place.tz) } });
    S.lune = { choisir, visible, LUNES, dessiner: lune, etat: () => ({ e, k, t: instant(), phase: phase(instant()) }) };
})();
