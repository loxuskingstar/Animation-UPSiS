// observer.js : frise des phases d'une éclipse, avec ou sans lunettes
(function () {
    'use strict';
    const R = 26, disque = (x, r, c) => `<circle cx="${40 + x}" cy="40" r="${r}" fill="${c}"/>`;
    const dessin = (dx, r, totale) => `<svg viewBox="0 0 80 80" aria-hidden="true"><rect width="80" height="80" rx="14" fill="#191631"/>${totale ? '<circle cx="40" cy="40" r="36" fill="#FAF0C9" opacity=".25"/><circle cx="40" cy="40" r="31" fill="#FAF0C9" opacity=".6"/>' : disque(0, R, '#FFDE3B')}${dx === null ? '' : disque(dx, r, '#0F0D1D')}</svg>`;
    const FRISES = [
        ['Éclipse totale, dans la bande de totalité', [[32, 27], [8, 27], [0, 27, 1], [-8, 27], [-32, 27]]],
        ['Éclipse annulaire', [[32, 23], [8, 23], [0, 23], [-8, 23], [-32, 23]]],
        ['Éclipse partielle', [[42, 26], [30, 26], [20, 26], [-30, 26], [-42, 26]]]
    ];
    document.getElementById('phases').innerHTML = FRISES.map(([titre, l]) => `<div><h3>${titre}</h3><ol>${l.map(([x, r, t]) => `<li class="${t ? 'sans' : ''}">${dessin(x, r, t)}${t ? 'Sans lunettes' : 'Lunettes'}</li>`).join('')}</ol></div>`).join('');
    document.getElementById('imprimer').addEventListener('click', () => window.print());
})();
