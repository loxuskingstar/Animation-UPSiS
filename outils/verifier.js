// outils/verifier.js : vérifie contenu/site.js et contenu/catalogue.js
// Utilisation : node outils/verifier.js
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const racine = path.join(__dirname, '..');
const ctx = { window: {} };
for (const f of ['contenu/site.js', 'contenu/catalogue.js']) {
    try { vm.runInNewContext(fs.readFileSync(path.join(racine, f), 'utf8'), ctx, { filename: f }); }
    catch (e) { console.error(`✗ ${f} ne peut pas être lu :\n${e.stack.split('\n').slice(0, 5).join('\n')}`); process.exit(1); }
}
const { SITE, CATALOGUE } = ctx.window, erreurs = [], ids = new Set();
const externe = u => /^(https?|mailto|tel):/i.test(u);
const existe = u => {
    const f = path.join(racine, u.split(/[?#]/)[0]);
    return fs.existsSync(f) && (!fs.statSync(f).isDirectory() || fs.existsSync(path.join(f, 'index.html')));
};
CATALOGUE.forEach((e, i) => {
    const err = m => erreurs.push(`${e.id || `entrée n° ${i + 1}`} : ${m}`);
    for (const c of ['id', 'type', 'titre', 'resume']) if (!e[c]) err(`champ « ${c} » manquant`);
    if (e.id && !/^[a-z0-9-]+$/.test(e.id)) err('« id » : seulement minuscules sans accent, chiffres et tirets');
    if (ids.has(e.id)) err('« id » déjà utilisé');
    ids.add(e.id);
    if (e.type && !SITE.types[e.type]) err(`type « ${e.type} » inconnu (possibles : ${Object.keys(SITE.types).join(', ')})`);
    if (e.fond && !['ardoise', 'nuit', 'creme', 'soleil'].includes(e.fond)) err(`fond « ${e.fond} » inconnu`);
    if (e.statut && !['brouillon', 'bientot'].includes(e.statut)) err(`statut « ${e.statut} » inconnu`);
    for (const c of ['publics', 'description', 'etapes', 'materiel', 'liens', 'motsCles']) if (e[c] && !Array.isArray(e[c])) err(`« ${c} » doit être une liste entre crochets [ ]`);
    for (const u of [e.lien, e.image, ...(Array.isArray(e.liens) ? e.liens.map(l => l.url) : [])]) if (u && !externe(u) && !existe(u)) err(`fichier introuvable : ${u}`);
});
if (erreurs.length) { console.error(erreurs.map(x => '✗ ' + x).join('\n')); process.exit(1); }
console.log(`✓ Catalogue valide : ${CATALOGUE.length} entrées, dont ${CATALOGUE.filter(e => e.statut === 'brouillon').length} brouillons.`);
