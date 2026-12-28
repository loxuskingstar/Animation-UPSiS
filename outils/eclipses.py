"""outils/eclipses.py : calcule les données d'éclipses de animations/eclipses/donnees/eclipses.js

Pour ajouter une éclipse : ajouter une ligne dans ECLIPSES (date et heure TU approximative du maximum), puis
    pip install skyfield numpy
    python outils/eclipses.py
Les éphémérides de440s de la NASA/JPL (32 Mo) sont téléchargées au premier lancement, dans le dossier courant.

Le résultat est une liste d'éléments de Bessel : la position de l'ombre de la Lune, en polynômes du temps.
Le simulateur en déduit la trajectoire et ce que l'on voit depuis n'importe quel lieu.
"""
import json, os
import numpy as np
from skyfield.api import load

ECLIPSES = [  # identifiant, année, mois, jour, heure TU approximative, titre
    ('1999', 1999, 8, 11, 11, '11 août 1999'),
    ('2023', 2023, 10, 14, 18, '14 octobre 2023'),
    ('2026', 2026, 8, 12, 18, '12 août 2026'),
    ('2027', 2027, 8, 2, 10, '2 août 2027'),
    ('2028', 2028, 1, 26, 15, '26 janvier 2028'),
    ('2081', 2081, 9, 3, 9, '3 septembre 2081'),
]
RT = 6378.137          # rayon équatorial de la Terre (km)
RS = 696000 / RT       # rayon du Soleil
K1, K2 = 0.2725076, 0.272281   # rayon de la Lune (pénombre ; ombre, au fond des vallées)

ts = load.timescale()
eph = load('de440s.bsp')
terre, soleil, lune = eph['earth'], eph['sun'], eph['moon']

def elements(t):
    def pos(astre):
        ra, dec, r = terre.at(t).observe(astre).apparent().radec(epoch='date')
        a, d, r = ra.radians, dec.radians, r.km / RT
        return np.array([r * np.cos(d) * np.cos(a), r * np.cos(d) * np.sin(a), r * np.sin(d)])
    S, M = pos(soleil), pos(lune)
    G = S - M
    g = np.linalg.norm(G, axis=0)
    a, d = np.arctan2(G[1], G[0]), np.arcsin(G[2] / g)
    x = -M[0] * np.sin(a) + M[1] * np.cos(a)
    y = -M[0] * np.sin(d) * np.cos(a) - M[1] * np.sin(d) * np.sin(a) + M[2] * np.cos(d)
    z = M[0] * np.cos(d) * np.cos(a) + M[1] * np.cos(d) * np.sin(a) + M[2] * np.sin(d)
    s1, s2 = (RS + K1) / g, (RS - K2) / g
    t1, t2 = np.tan(np.arcsin(s1)), np.tan(np.arcsin(s2))
    mu = np.unwrap(np.radians(t.gast * 15) - a)
    return x, y, d, mu, (z + K1 / s1) * t1, (z - K2 / s2) * t2, t1, t2

sortie = []
for ident, an, mois, jour, h0, titre in ECLIPSES:
    h = np.linspace(-4, 4, 97)
    # Heures en UT1 (à moins d'une seconde du TU)
    t = ts.ut1(an, mois, jour, h0 + h)
    noms = ['x', 'y', 'd', 'mu', 'l1', 'l2']
    vals = elements(t)
    e = {'id': ident, 'titre': titre, 'h0': h0}
    for nom, v, deg in zip(noms, vals, [4, 4, 2, 2, 3, 3]):
        c = np.polynomial.polynomial.polyfit(h, v, deg)
        err = np.abs(np.polynomial.polynomial.polyval(h, c) - v).max()
        assert err < 3e-5, (ident, nom, err)
        e[nom] = [round(float(q), 8) for q in c]
    e['tf1'], e['tf2'] = (round(float(v.mean()), 8) for v in vals[6:])
    sortie.append(e)

dest = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'animations', 'eclipses', 'donnees', 'eclipses.js')
with open(dest, 'w', encoding='utf8', newline='\n') as f:
    f.write('// Fichier généré par outils/eclipses.py (éphémérides NASA/JPL DE440). Ne pas modifier à la main.\nwindow.ECLIPSES = [\n')
    f.write(',\n'.join('    ' + json.dumps(e, ensure_ascii=False) for e in sortie) + '\n];\n')
print(len(sortie), 'éclipses calculées')
