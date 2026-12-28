// Code propre à cette animation
(function () {
    'use strict';
    // Plein écran (utile au vidéoprojecteur) ; bouton caché si le navigateur ne le permet pas
    const scene = document.getElementById('scene'), plein = document.getElementById('plein-ecran');
    if (!document.fullscreenEnabled) plein.hidden = true;
    plein.addEventListener('click', () => scene.requestFullscreen());

    // Exemple à remplacer : une étoile à chaque clic
    const ciel = document.getElementById('ciel');
    ciel.addEventListener('click', ev => {
        const r = ciel.getBoundingClientRect(), taille = 14 + Math.random() * 26;
        const e = document.createElement('i');
        e.className = 'etoile scintille';
        e.style.cssText = `--s:${taille}px; left:${ev.clientX - r.left - taille / 2}px; top:${ev.clientY - r.top - taille / 2}px`;
        ciel.append(e);
    });
    document.getElementById('effacer').addEventListener('click', () => ciel.replaceChildren());
})();
