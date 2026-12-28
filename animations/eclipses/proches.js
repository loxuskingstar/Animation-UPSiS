// proches.js : prochaines éclipses visibles depuis un lieu
(function () {
    'use strict';
    const S = window.Sim, C = window.Calcul, { $, nb } = S, zone = $('liste');
    const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    let cle = '', liste = [];

    function calculer(p) {
        const maintenant = Date.now(), r = [];
        for (const e of window.ECLIPSES) {
            if (C.instantMs(e, 4) < maintenant) continue;
            const b = C.lieu(e, p.lat, p.lon); if (!b || b.cache < 0.01 || C.instantMs(e, b.fin) < maintenant) continue;
            const v = C.vue(C.ombre(e, b.max), C.latitude(p.lat), p.lon);
            r.push({ genre: 'soleil', e, t: b.max, type: b.type, fort: b.type !== 'partielle' || b.cache >= 0.8, hauteur: b.hauteur, detail: b.type === 'partielle' ? `${nb(Math.min(99.9, Math.floor(b.cache * 1000) / 10), b.cache > 0.9 ? 1 : 0)} % du Soleil caché` : `pendant ${Math.floor(Math.round(b.duree) / 60)} min ${Math.round(b.duree) % 60} s`, v });
        }
        for (const e of S.lune.LUNES) {
            if (C.instantMs(e, 4) < maintenant) continue;
            const b = S.lune.visible(e, p.lat, p.lon); if (!b || b.part < 0.01) continue;
            const m = b.contacts.totale ? Math.round((b.contacts.totale[1] - b.contacts.totale[0]) * 60) : 0;
            r.push({ genre: 'lune', e, t: b.t, type: b.type, fort: b.type === 'totale', hauteur: b.hauteur, detail: b.type === 'totale' ? `totalité de ${m} min` : `${Math.round(b.part * 100)} % du diamètre dans l'ombre`, s: C.etatLune(e, b.t) });
        }
        return r.sort((a, b) => C.instantMs(a.e, a.t) - C.instantMs(b.e, b.t));
    }
    function icone(c, x) {
        const k = Math.min(2, window.devicePixelRatio || 1); c.width = c.height = 56 * k; const g = c.getContext('2d'); g.scale(k, k);
        if (x.genre === 'lune') return S.lune.dessiner(g, 28, 28, 19, x.s);
        const R = 18; if (x.type === 'totale') S.halo(g, 28, 28, R * 0.9, 28, '250,240,201', 1);
        S.disque(g, 28, 28, R, S.COUL.soleil); g.save(); if (x.type !== 'totale') { g.beginPath(); g.arc(28, 28, R + 0.7, 0, S.TAU); g.clip(); }
        S.disque(g, 28 + x.v.dx * R, 28 - x.v.dy * R, x.v.lune * R, S.COUL.surface); g.restore();
    }
    function dessin() {
        const { place } = S.etat(), f = $('p-filtre').value, nouvelle = [place.nom, place.lat, place.lon, f].join();
        if (nouvelle === cle) return; cle = nouvelle;
        const tout = calculer(place); liste = tout.filter(x => !f || (f === 'fortes' ? x.fort : x.genre === f));
        zone.innerHTML = liste.length ? `<ol>${liste.map((x, i) => `<li><button type="button" data-i="${i}">
            <canvas aria-hidden="true"></canvas>
            <span><strong>${C.jour(x.e, x.t, place.tz)}</strong><span>${x.genre === 'lune' ? 'Lune' : 'Soleil'}, ${x.type}, ${esc(x.detail)}</span></span>
            <span class="liste-heure">${C.heure(x.e, x.t, place.tz)}<small>${x.hauteur < 1 ? 'sur l\'horizon' : `à ${Math.round(x.hauteur)}° de hauteur`}</small></span></button></li>`).join('')}</ol>` : '<p>Aucune éclipse de ce type n\'est visible depuis ce lieu avant la fin du siècle.</p>';
        zone.querySelectorAll('canvas').forEach((c, i) => icone(c, liste[i])); zone.scrollTop = 0;
        const s = tout.find(x => x.genre === 'soleil'), total = tout.find(x => x.genre === 'soleil' && x.type === 'totale');
        const jours = s ? Math.max(0, Math.ceil((C.instantMs(s.e, s.t) - Date.now()) / 864e5)) : 0;
        S.constat(s ? `Prochaine éclipse de Soleil : ${jours > 1 ? `dans ${jours.toLocaleString('fr-FR')} jours` : 'très bientôt'}` : 'Aucune éclipse de Soleil',
            (s ? `Le ${C.jour(s.e, s.t, place.tz)}, ${s.type}, ${s.detail}. ` : '') + (total ? `Prochaine totalité à cet endroit : le ${C.jour(total.e, total.t, place.tz)}.` : 'Aucune totalité à cet endroit avant la fin du siècle : il faudra voyager !'));
    }
    zone.addEventListener('click', ev => {
        const b = ev.target.closest('button'); if (!b) return; const x = liste[b.dataset.i];
        if (x.genre === 'lune') { S.lune.choisir(x.e.id, x.t); S.choisirMode('lune'); } else { S.choisirEclipse(x.e.id); S.choisirMode('carte'); }
        try { history.replaceState(null, '', '#' + S.etat().mode); } catch (_) { /* fichier local */ }
    });
    $('p-filtre').addEventListener('change', () => S.redessiner());
    const erreur = t => { $('p-erreur').textContent = t; $('p-erreur').hidden = !t; };
    $('p-position').addEventListener('click', () => {
        if (!navigator.geolocation) return erreur('Votre navigateur ne donne pas accès à la position. Choisissez une ville proche.');
        erreur('Recherche de votre position…');
        navigator.geolocation.getCurrentPosition(p => {
            erreur(''); S.choisirLieu({ nom: 'Ma position', lat: p.coords.latitude, lon: p.coords.longitude, tz: Intl.DateTimeFormat().resolvedOptions().timeZone }); S.redessiner();
        }, () => erreur('Position indisponible. Choisissez une ville proche dans la liste.'), { timeout: 10000, maximumAge: 6e5 });
    });
    S.ajouter('proches', { dessin, fixe: 1, entree: () => { cle = ''; } });
})();
