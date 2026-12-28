// js/commun.js : fonctions partagées par l'accueil et les fiches
(function () {
    'use strict';
    const SITE = window.SITE || {};
    const params = new URLSearchParams(location.search);
    const avecBrouillons = params.get('brouillons') === '1';
    const toutes = Array.isArray(window.CATALOGUE) ? window.CATALOGUE : null;

    const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    // Texte affiché : espaces insécables avant la ponctuation double et les unités de temps
    const txt = t => esc(String(t ?? '').replace(/ (?=[:;?!»]|(?:h|min)\b)/g, '\u00a0'));
    const estExterne = u => /^https?:\/\//i.test(u || '');
    // Refuse les adresses du genre « javascript: »
    const lienSur = u => (/^[a-z][a-z0-9+.-]*:/i.test(u || '') && !/^(https?|mailto|tel):/i.test(u)) ? '#' : (u || '');

    const trace = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
    const ICONES = {
        jeu: trace('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01"/>'),
        animation: trace('<circle cx="12" cy="12" r="9"/><path d="M10 8.5l5.5 3.5-5.5 3.5z"/>'),
        prestation: trace('<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M16 5a3.5 3.5 0 010 6.5M18 14.6c1.9.9 3 2.9 3 5.4"/>'),
        etoile: trace('<path d="M12 3c.8 5.4 3.6 8.2 9 9-5.4.8-8.2 3.6-9 9-.8-5.4-3.6-8.2-9-9 5.4-.8 8.2-3.6 9-9z"/>'),
        externe: trace('<path d="M8 16L18 6M10 6h8v8"/>')
    };

    const typeDe = e => (SITE.types && SITE.types[e.type]) || { nom: e.type, pluriel: e.type, icone: 'etoile', action: 'Ouvrir' };

    // Constellation tirée de l'identifiant : toujours la même pour une même entrée
    function constellation(id) {
        let g = 2166136261;
        for (const c of String(id)) g = Math.imul(g ^ c.charCodeAt(0), 16777619);
        const alea = () => {
            g = (g + 0x6D2B79F5) | 0;
            let t = Math.imul(g ^ (g >>> 15), 1 | g);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
        const n = 6 + Math.floor(alea() * 2), pts = [];
        for (let i = 0; i < n; i++) pts.push([70 + i * (260 / (n - 1)) + (alea() - 0.5) * 22, (i % 2 ? 72 : 138) + (alea() - 0.5) * 56]);
        const pivot = 2 + Math.floor(alea() * (n - 4));
        const branche = [pts[pivot][0] + (alea() - 0.5) * 36, pts[pivot][1] > 112 ? 190 : 34];
        const p = q => q.map(v => v.toFixed(1)).join(' ');
        let s = `<path d="M${pts.map(p).join('L')}M${p(pts[pivot])}L${p(branche)}" fill="none" stroke="currentColor" stroke-width="1.5" opacity=".5"/>`;
        for (let i = 0; i < 22; i++) s += `<circle cx="${(alea() * 400).toFixed(1)}" cy="${(alea() * 225).toFixed(1)}" r="${(0.7 + alea()).toFixed(1)}" opacity=".45"/>`;
        const grande = Math.floor(alea() * n);
        [...pts, branche].forEach((q, i) => {
            s += i === grande
                ? `<path transform="translate(${(q[0] - 18).toFixed(1)} ${(q[1] - 18).toFixed(1)}) scale(1.5)" d="M12 0C12.9 7.2 16.8 11.1 24 12C16.8 12.9 12.9 16.8 12 24C11.1 16.8 7.2 12.9 0 12C7.2 11.1 11.1 7.2 12 0Z"/>`
                : `<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${(3.4 + alea() * 2).toFixed(1)}"/>`;
        });
        return `<svg viewBox="0 0 400 225" preserveAspectRatio="xMidYMid slice" fill="currentColor" aria-hidden="true">${s}</svg>`;
    }

    function vignette(e) {
        const classes = ['vignette', e.fond, e.cadrage === 'contenir' ? 'contenir' : ''].filter(Boolean).map(esc).join(' ');
        return `<div class="${classes}">${e.image ? `<img src="${esc(lienSur(e.image))}" alt="">` : constellation(e.id)}</div>`;
    }

    function lienContact(e) {
        const c = SITE.contact || {};
        if (c.formulaire) return c.formulaire;
        if (c.email) return `mailto:${c.email}?subject=${encodeURIComponent(e ? `Demande : ${e.titre}` : 'Demande de renseignements')}`;
        return '';
    }

    function bouton(url, texte, classe) {
        const ext = estExterne(url);
        return `<a class="btn ${classe}" href="${esc(lienSur(url))}"${ext ? ' target="_blank" rel="noopener"' : ''}>${esc(texte)}${ext ? ICONES.externe + '<span class="sr"> (nouvel onglet)</span>' : ''}</a>`;
    }

    // Bouton principal : le lien, sinon le contact, sinon rien
    function boutonPrincipal(e) {
        if (e.statut === 'bientot') return '';
        if (e.lien) return bouton(e.lien, e.action || typeDe(e).action, 'btn-principal');
        const c = lienContact(e);
        return c ? bouton(c, 'Nous contacter', 'btn-principal') : '';
    }

    function ligneType(e) {
        const t = typeDe(e);
        const statut = { bientot: 'Bientôt disponible', brouillon: 'Brouillon' }[e.statut];
        return `<div class="type">${ICONES[t.icone] || ICONES.etoile}<span>${esc(t.nom)}</span>${statut ? `<span class="statut">${statut}</span>` : ''}</div>`;
    }

    function pied() {
        const contact = lienContact(), el = document.getElementById('pied');
        el.innerHTML = `<img class="pied-vague" src="assets/blob.svg" alt="">
            <i class="etoile scintille" style="--s:24px; left:46%; bottom:64px"></i><i class="etoile" style="--s:11px; left:51%; bottom:112px"></i>
            <div class="pied-corps large">
                ${contact ? `<div class="pied-contact"><h2>Une animation vous intéresse ?</h2><p>Écrivez-nous pour en parler ou pour organiser une venue.</p>${bouton(contact, 'Nous contacter', 'btn-principal')}</div>` : ''}
                <div class="pied-liens"><span>${esc(SITE.association)}</span>${(SITE.liens || []).map(l => `<a href="${esc(lienSur(l.url))}">${esc(l.titre)}</a>`).join('')}</div>
            </div>`;
    }

    window.UPS = {
        SITE, params, avecBrouillons, toutes, esc, txt, ICONES, typeDe, vignette, bouton, boutonPrincipal, ligneType, lienSur, estExterne, pied,
        entrees: (toutes || []).filter(e => e.statut !== 'brouillon' || avecBrouillons),
        urlFiche: e => `fiche.html?id=${encodeURIComponent(e.id)}${avecBrouillons ? '&brouillons=1' : ''}`
    };
})();
