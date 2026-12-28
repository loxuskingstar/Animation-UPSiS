// js/fiche.js : page détaillée d'une entrée (fiche.html?id=...)
(function () {
    'use strict';
    const { SITE, params, avecBrouillons, entrees, esc, txt, vignette, boutonPrincipal, ligneType, lienSur, estExterne, pied } = window.UPS;
    const zone = document.getElementById('fiche');
    pied();
    if (avecBrouillons) document.querySelectorAll('.barre a').forEach(a => { a.href = 'index.html?brouillons=1'; });

    const e = entrees.find(x => x.id === params.get('id'));
    if (!e) {
        document.title = `Fiche introuvable - ${SITE.association}`;
        zone.innerHTML = '<div class="message"><h1>Fiche introuvable</h1><p>Cette animation n\'est pas, ou plus, au catalogue.</p><a class="btn btn-principal" href="index.html">Voir le catalogue</a></div>';
        return;
    }
    document.title = `${e.titre} - ${SITE.association}`;

    const infos = Object.entries({ ...(e.publics && e.publics.length ? { 'Public': e.publics.join(', ') } : {}), ...(e.infos || {}) });
    const section = (titre, contenu) => `<section><h2>${titre}</h2>${contenu}</section>`;
    const puces = (classe, l) => `<ul class="${classe}">${l.map(x => `<li>${x}</li>`).join('')}</ul>`;

    const texte = [
        e.description && section('Présentation', `<div class="prose">${e.description.map(p => `<p>${txt(p)}</p>`).join('')}</div>`),
        e.etapes && section('Déroulé', `<ol class="etapes">${e.etapes.map(x => `<li>${txt(x)}</li>`).join('')}</ol>`)
    ].filter(Boolean).join('');
    const pratique = [
        infos.length && section('En pratique', `<dl>${infos.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${txt(v)}</dd></div>`).join('')}</dl>`),
        e.materiel && section('À prévoir', puces('materiel', e.materiel.map(txt))),
        e.liens && section('Liens utiles', puces('liens', e.liens.map(l => `<a href="${esc(lienSur(l.url))}"${estExterne(l.url) ? ' target="_blank" rel="noopener"' : ''}>${esc(l.titre)}</a>`)))
    ].filter(Boolean).join('');

    zone.innerHTML = `
        <div class="fiche-haut">
            <div>
                ${ligneType(e)}
                <h1>${txt(e.titre)}</h1>
                <p class="resume">${txt(e.resume)}</p>
                <div class="actions">${boutonPrincipal(e)}</div>
            </div>
            ${vignette(e)}
        </div>
        <div class="fiche-bas${texte && pratique ? '' : ' seul'}">
            ${texte ? `<div class="fiche-texte">${texte}</div>` : ''}
            ${pratique ? `<aside class="pratique">${pratique}</aside>` : ''}
        </div>`;
})();
