"""outils/eclipses.py : calcule animations/eclipses/donnees/eclipses.js

Toutes les éclipses de Soleil et toutes les éclipses de Lune partielles ou totales entre DEBUT et FIN,
plus les éclipses de Soleil passées citées dans ANCIENNES.
    pip install skyfield numpy
    python outils/eclipses.py
Les éphémérides de440s de la NASA/JPL (32 Mo) sont téléchargées au premier lancement, dans le dossier courant.

Chaque éclipse est décrite par des polynômes du temps, en heures depuis h0 (temps universel) :
  Soleil : éléments de Bessel (position de l'ombre de la Lune) ; Lune : position par rapport à l'ombre de la Terre.
"""
import datetime, json, os
import numpy as np
from numpy.polynomial import polynomial as P
from skyfield import almanac
from skyfield.api import load

DEBUT, FIN = 2025, 2100
ANCIENNES = [(1999, 8, 11, 11), (2023, 10, 14, 18)]
MOIS = 'janvier février mars avril mai juin juillet août septembre octobre novembre décembre'.split()
RT = 6378.137                  # rayon équatorial de la Terre (km)
RS = 696000 / RT               # rayon du Soleil
K1, K2 = 0.2725076, 0.272281   # rayon de la Lune (pénombre ; ombre, au fond des vallées)

ts = load.timescale()
eph = load('de440s.bsp')
terre = eph['earth']
PLANETES = {'Mercure': 'mercury', 'Vénus': 'venus', 'Mars': 'mars barycenter', 'Jupiter': 'jupiter barycenter', 'Saturne': 'saturn barycenter'}
h = np.linspace(-4, 4, 65)

def position(t, astre):
    ra, dec, r = terre.at(t).observe(eph[astre]).apparent().radec(epoch='date')
    a, d, r = ra.radians, dec.radians, r.km / RT
    return a, d, r, np.array([r * np.cos(d) * np.cos(a), r * np.cos(d) * np.sin(a), r * np.sin(d)])

def ajuster(v, deg, tol):
    c = P.polyfit(h, v, deg)
    ecart = np.abs(P.polyval(h, c) - v).max()
    assert ecart < tol, ecart
    return [round(float(q), 7) for q in c]

def heure_ronde(t):
    d = t.utc_datetime() + datetime.timedelta(minutes=30)
    return d.year, d.month, d.day, d.hour

def base(j):
    return {'date': list(j[:3]), 'h0': j[3], 'titre': f"{'1er' if j[2] == 1 else j[2]} {MOIS[j[1] - 1]} {j[0]}"}

def soleil(j):
    t = ts.ut1(j[0], j[1], j[2], j[3] + h)     # UT1 : à moins d'une seconde du temps universel usuel
    asol, _, _, S = position(t, 'sun')
    _, _, _, M = position(t, 'moon')
    G = S - M
    g = np.linalg.norm(G, axis=0)
    a, d = np.unwrap(np.arctan2(G[1], G[0])), np.arcsin(G[2] / g)
    x = -M[0] * np.sin(a) + M[1] * np.cos(a)
    y = -M[0] * np.sin(d) * np.cos(a) - M[1] * np.sin(d) * np.sin(a) + M[2] * np.cos(d)
    z = M[0] * np.cos(d) * np.cos(a) + M[1] * np.cos(d) * np.sin(a) + M[2] * np.sin(d)
    s1, s2 = (RS + K1) / g, (RS - K2) / g
    t1, t2 = np.tan(np.arcsin(s1)), np.tan(np.arcsin(s2))
    l1, l2 = (z + K1 / s1) * t1, (z - K2 / s2) * t2
    fin = np.linspace(-4, 4, 4801)
    gam = np.hypot(P.polyval(fin, P.polyfit(h, x, 4)), P.polyval(fin, P.polyfit(h, y, 4)))
    gamma = gam.min()
    m = np.abs(h - fin[gam.argmin()]).argmin()
    if gamma > 0.997 + l1[m]:
        return None
    if gamma > 0.997 + abs(l2[m]):
        genre = 'partielle'
    else:
        sol = l2[m] - np.sqrt(max(0, 1 - gamma ** 2)) * t2[m]
        genre = 'annulaire' if sol > 0 else 'hybride' if l2[m] > 0 else 'totale'
    mu = np.unwrap(np.radians(t.gast * 15) - a)
    mu -= 2 * np.pi * np.round(mu[32] / (2 * np.pi))
    e = {**base(j), 'genre': genre}
    for nom, v, deg in [('x', x, 4), ('y', y, 4), ('d', d, 2), ('mu', mu, 2), ('l1', l1, 3), ('l2', l2, 3)]:
        e[nom] = ajuster(v, deg, 4e-5)
    e['tf1'], e['tf2'] = round(float(t1.mean()), 8), round(float(t2.mean()), 8)
    # Ascension droite du Soleil, puis position des planètes (degrés), pour le ciel pendant la totalité
    e['ad'] = round(float(np.degrees(asol[32])) % 360, 2)
    e['planetes'] = {}
    for nom, cle in PLANETES.items():
        q = position(ts.ut1(j[0], j[1], j[2], j[3]), cle)
        e['planetes'][nom] = [round(float(np.degrees(q[0])), 1), round(float(np.degrees(q[1])), 1)]
    return e

def lune(j):
    t = ts.ut1(j[0], j[1], j[2], j[3] + h)
    _, _, ds, S = position(t, 'sun')
    a, d, dm, M = position(t, 'moon')
    A = -S / ds                                # centre de l'ombre
    aa, da = np.arctan2(A[1], A[0]), np.arcsin(A[2])
    c = np.sin(da) * np.sin(d) + np.cos(da) * np.cos(d) * np.cos(a - aa)
    dx = np.degrees(np.cos(d) * np.sin(a - aa) / c)
    dy = np.degrees((np.cos(da) * np.sin(d) - np.sin(da) * np.cos(d) * np.cos(a - aa)) / c)
    sep = np.where(c > 0, np.hypot(dx, dy), 99)
    m = sep.argmin()
    par = np.degrees(np.arcsin(1 / dm[m])) * 1.01      # ombre agrandie de 1 % par l'atmosphère (Danjon)
    ps, rs = np.degrees(1 / ds[m]), np.degrees(RS / ds[m])
    ro, rp, rl = par + ps - rs, par + ps + rs, np.degrees(np.arcsin(K1 / dm[m]))
    fin = np.linspace(-4, 4, 2401)
    mini = np.hypot(P.polyval(fin, P.polyfit(h, dx, 3)), P.polyval(fin, P.polyfit(h, dy, 3))).min()
    if mini > ro + rl:
        return None
    H = np.degrees(np.unwrap(np.radians(t.gast * 15) - a))
    H -= 360 * np.round(H[32] / 360)
    return {**base(j), 'genre': 'totale' if mini < ro - rl else 'partielle', 'dx': ajuster(dx, 3, 1e-3), 'dy': ajuster(dy, 3, 1e-3),
            'H': ajuster(H, 2, 2e-2), 'dec': ajuster(np.degrees(d), 2, 2e-2), 'ro': round(float(ro), 4), 'rp': round(float(rp), 4), 'rl': round(float(rl), 4)}

temps, phases = almanac.find_discrete(ts.utc(DEBUT), ts.utc(FIN + 1), almanac.moon_phases(eph))
lat = terre.at(temps).observe(eph['moon']).apparent().ecliptic_latlon('date')[0].degrees
soleils, lunes = [soleil(j) for j in ANCIENNES], []
for t, p, b in zip(temps, phases, lat):
    if p == 0 and abs(b) < 1.7: soleils.append(soleil(heure_ronde(t)))
    if p == 2 and abs(b) < 1.2: lunes.append(lune(heure_ronde(t)))
soleils, lunes = [e for e in soleils if e], [e for e in lunes if e]
for l in (soleils, lunes):
    for e in l: e['id'] = '-'.join(f'{q:02d}' for q in e['date'])

dest = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'animations', 'eclipses', 'donnees', 'eclipses.js')
ligne = lambda l: ',\n'.join(json.dumps(e, ensure_ascii=False, separators=(',', ':')) for e in l)
with open(dest, 'w', encoding='utf8', newline='\n') as f:
    f.write('// Fichier généré par outils/eclipses.py (éphémérides NASA/JPL DE440). Ne pas modifier à la main.\n')
    f.write(f'window.ECLIPSES = [\n{ligne(soleils)}\n];\nwindow.ECLIPSES_LUNE = [\n{ligne(lunes)}\n];\n')
print(len(soleils), 'éclipses de Soleil,', len(lunes), 'éclipses de Lune')
