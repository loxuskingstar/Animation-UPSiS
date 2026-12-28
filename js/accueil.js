// js/accueil.js : grille du catalogue et filtres
(function () {
    'use strict';
    const { SITE, params, avecBrouillons, toutes, entrees, esc, txt, typeDe, vignette, boutonPrincipal, bouton, ligneType, urlFiche, pied } = window.UPS;
    const $ = id => document.getElementById(id);
    const sansAccents = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

    $('accroche').textContent = SITE.accroche || '';
    pied();

    if (!toutes) {
        $('grille').outerHTML = '<div class="message"><h3>Le catalogue n\'a pas pu être chargé</h3><p>Le fichier contenu/catalogue.js contient sans doute une erreur (virgule ou apostrophe). La commande « node outils/verifier.js » indique la ligne.</p></div>';
        return;
    }

    const types = Object.keys(SITE.types || {}).filter(t => entrees.some(e => e.type === t));
    const publics = [...new Set(entrees.flatMap(e => e.publics || []))];
    const etat = { type: params.get('type') || '', public: params.get('public') || '', q: params.get('q') || '' };
    if (!types.includes(etat.type)) etat.type = '';
    if (!publics.includes(etat.public)) etat.public = '';

    const index = new Map(entrees.map(e => [e, sansAccents([e.titre, e.resume, typeDe(e).nom, typeDe(e).pluriel, ...(e.publics || []), ...(e.motsCles || []), ...(e.description || []), ...Object.values(e.infos || {})].join(' '))]));

    function carte(e, seule) {
        const grande = e.vedette || seule;
        const duree = e.infos && e.infos['Durée'];
        const meta = [(e.publics || []).join(', '), duree].filter(Boolean);
        const actions = boutonPrincipal(e) + (grande ? bouton(urlFiche(e), 'Voir la fiche', 'btn-secondaire') : '');
        return `<li class="carte${grande ? ' vedette' : ''}">
            ${vignette(e)}
            <div class="carte-corps">
                ${ligneType(e)}
                <h3 class="carte-titre"><a href="${esc(urlFiche(e))}">${txt(e.titre)}</a></h3>
                <p>${txt(e.resume)}</p>
                ${meta.length ? `<div class="meta">${meta.map(m => `<div>${txt(m)}</div>`).join('')}</div>` : ''}
                ${actions ? `<div class="actions">${actions}</div>` : ''}
            </div>
        </li>`;
    }

    function afficher() {
        const mots = sansAccents(etat.q).split(/\s+/).filter(Boolean);
        const liste = entrees.filter(e =>
            (!etat.type || e.type === etat.type) &&
            (!etat.public || (e.publics || []).includes(etat.public)) &&
            mots.every(m => index.get(e).includes(m)));
        $('grille').innerHTML = liste.map(e => carte(e, entrees.length === 1)).join('');
        $('vide').hidden = liste.length > 0;
        $('resultat').textContent = `${liste.length} ${liste.length > 1 ? 'résultats' : 'résultat'}`;
        $('filtre-types').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.type === etat.type)));
        $('filtre-public').value = etat.public;

        // Les filtres sont dans l'adresse : une sélection peut être partagée
        const p = new URLSearchParams();
        for (const c of ['type', 'public', 'q']) if (etat[c]) p.set(c, etat[c]);
        if (avecBrouillons) p.set('brouillons', '1');
        try { history.replaceState(null, '', (p.size ? '?' + p : location.pathname) + location.hash); } catch (_) { /* ouvert depuis le disque */ }
    }

    // Un filtre n'apparaît que s'il est utile
    $('filtres').hidden = entrees.length < 2;
    $('filtre-types').hidden = types.length < 2;
    $('bloc-public').hidden = publics.length < 2;
    $('filtre-types').innerHTML = `<button type="button" data-type="">Tout</button>` + types.map(t =>
        `<button type="button" data-type="${esc(t)}">${esc(SITE.types[t].pluriel)}<small>${entrees.filter(e => e.type === t).length}</small></button>`).join('');
    $('filtre-public').innerHTML = '<option value="">Tous les publics</option>' + publics.map(p => `<option>${esc(p)}</option>`).join('');
    $('filtre-texte').value = etat.q;

    $('filtres').addEventListener('submit', ev => ev.preventDefault());
    $('filtre-types').addEventListener('click', ev => {
        const b = ev.target.closest('button');
        if (b) { etat.type = b.dataset.type; afficher(); }
    });
    $('filtre-public').addEventListener('change', ev => { etat.public = ev.target.value; afficher(); });
    $('filtre-texte').addEventListener('input', ev => { etat.q = ev.target.value.trim(); afficher(); });
    $('effacer').addEventListener('click', () => {
        etat.type = etat.public = etat.q = $('filtre-texte').value = '';
        afficher();
        $('filtre-texte').focus();
    });
    afficher();
})();
