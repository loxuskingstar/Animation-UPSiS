// planetes.js : données des astres et calculs d'échelle (aucun affichage ici)
(function () {
    'use strict';
    const RAD = Math.PI / 180, UA = 1.495978707e11, LUMIERE = 299792458, RT = 6371008;    // mètres, m/s
    const NEPTUNE = 30.07;
    // ua : distance moyenne au Soleil ; km : diamètre ; zone : une région, du bord intérieur au bord extérieur (ua)
    // orbite : éléments moyens du JPL (Standish) pour J2000 [a, e, L, périhélie], puis variation par siècle de [L, périhélie]
    const ASTRES = [
        { id: 'soleil', nom: 'Soleil', ua: 0, km: 1391400, coul: '#FFDE3B', fait: () => 'Il contient à lui seul 99,8 % de la masse du système solaire.' },
        { id: 'mercure', nom: 'Mercure', ua: 0.387, km: 4879, coul: '#C9BFB5', orbite: [0.38709927, 0.20563593, 252.2503235, 77.45779628, 149472.67411175, 0.16047689], fait: () => 'Son année ne dure que 88 jours.' },
        { id: 'venus', nom: 'Vénus', ua: 0.723, km: 12104, coul: '#F3DDA6', orbite: [0.72333566, 0.00677672, 181.9790995, 131.60246718, 58517.81538729, 0.00268329], fait: () => 'C\'est la planète la plus chaude : environ 465 °C au sol.' },
        { id: 'terre', nom: 'Terre', ua: 1, km: 12742, coul: '#7FA9EA', orbite: [1.00000261, 0.01671123, 100.46457166, 102.93768193, 35999.37244981, 0.32327364], fait: k => `La Lune serait à ${longueur(384.4e6 * k)} d'elle. Aucun humain n'est allé beaucoup plus loin.` },
        { id: 'mars', nom: 'Mars', ua: 1.524, km: 6779, coul: '#EC8464', orbite: [1.52371034, 0.0933941, -4.55343205, -23.94362959, 19140.30268499, 0.44441088], fait: () => 'Pour y aller depuis la Terre, une sonde met environ sept mois.' },
        { id: 'asteroides', nom: 'Ceinture d\'astéroïdes', ua: 2.7, zone: [2.1, 3.3], coul: '#C9B8A2', fait: () => 'Réunis, tous ses astéroïdes pèsent bien moins que la Lune. Ils sont si éloignés les uns des autres que les sondes la traversent sans danger.' },
        { id: 'jupiter', nom: 'Jupiter', ua: 5.203, km: 139820, coul: '#EBC59B', orbite: [5.202887, 0.04838624, 34.39644051, 14.72847983, 3034.74612775, 0.21252668], fait: () => 'On pourrait y ranger environ 1 300 Terres.' },
        { id: 'saturne', nom: 'Saturne', ua: 9.537, km: 116460, coul: '#F1DDA0', anneau: true, orbite: [9.53667594, 0.05386179, 49.95424423, 92.59887831, 1222.49362201, -0.41897216], fait: k => `Ses anneaux principaux mesureraient ${longueur(273.5e6 * k)} de large.` },
        { id: 'uranus', nom: 'Uranus', ua: 19.19, km: 50724, coul: '#A9DFE2', orbite: [19.18916464, 0.04725744, 313.23810451, 170.9542763, 428.48202785, 0.40805281], fait: () => 'Elle tourne sur elle-même presque couchée sur le côté.' },
        { id: 'neptune', nom: 'Neptune', ua: NEPTUNE, km: 49244, coul: '#7C93F0', orbite: [30.06992276, 0.00859048, -55.12002969, 44.96476227, 218.45945325, -0.32241464], fait: () => 'Le calcul a permis de la trouver en 1846, avant même de l\'avoir vue.' },
        { id: 'kuiper', nom: 'Ceinture de Kuiper', ua: 40, zone: [30, 50], coul: '#A9C4E8', fait: () => 'Elle rassemble des mondes glacés, dont Pluton. Certaines comètes en viennent.' },
        { id: 'pluton', nom: 'Pluton', ua: 39.48, km: 2377, coul: '#D9C2AE', extra: true, orbite: [39.48211675, 0.2488273, 238.92903833, 224.06891629, 145.20780515, -0.04062942], fait: () => 'Planète naine depuis 2006, elle a été survolée par la sonde New Horizons en 2015.' },
        // Distance approchée fin 2026 ; la sonde s'éloigne d'environ 3,6 ua par an
        { id: 'voyager', nom: 'Voyager 1', ua: 173, km: 0, coul: '#FAF0C9', extra: true, sonde: true, fait: () => 'Partie en 1977, c\'est l\'objet fabriqué par l\'humanité le plus lointain.' },
        { id: 'oort', nom: 'Nuage d\'Oort', ua: 2300, zone: [2000, 100000], coul: '#B9B4EA', fait: () => 'Personne ne l\'a jamais vu : on le devine grâce aux comètes qui en arrivent, et ses limites sont mal connues. Voyager 1 l\'atteindra dans environ 300 ans.' }
    ];
    // Objets de comparaison : diamètre en mètres
    const OBJETS = [[0.0001, 'un grain de farine'], [0.0003, 'un grain de sel'], [0.0007, 'un grain de sable'], [0.0015, 'une tête d\'épingle'], [0.004, 'un grain de poivre'], [0.008, 'un petit pois'], [0.012, 'une myrtille'], [0.016, 'une bille'], [0.022, 'une cerise'], [0.03, 'une noix'], [0.04, 'une balle de ping-pong'], [0.067, 'une balle de tennis'], [0.08, 'une orange'], [0.12, 'un pamplemousse'], [0.22, 'un ballon de football'], [0.3, 'une pastèque'], [0.65, 'un ballon de gymnastique'], [1.1, 'un enfant debout'], [1.7, 'un adulte debout'], [4.2, 'une voiture'], [8, 'une maison'], [12, 'un autobus'], [18, 'une montgolfière']];
    const objet = m => OBJETS.reduce((a, b) => Math.abs(Math.log(b[0] / m)) < Math.abs(Math.log(a[0] / m)) ? b : a)[1];

    // --- Textes -----------------------------------------------------------------------------
    // Deux chiffres utiles suffisent à cette précision
    function nombre(x) {
        const p = 10 ** (Math.floor(Math.log10(x)) - 1);
        return (Math.round(x / p) * p).toLocaleString('fr-FR', { maximumFractionDigits: x < 1 ? 2 : x < 10 ? 1 : 0 });
    }
    function longueur(m) {
        if (m >= 1e9) return `${nombre(m / 1e9)} million${m >= 2e9 ? 's' : ''} de km`;
        return m >= 995 ? `${nombre(m / 1000)} km` : m >= 0.995 ? `${nombre(m)} m` : m >= 0.00995 ? `${nombre(m * 100)} cm` : `${nombre(m * 1000)} mm`;
    }
    function duree(s) {
        if (s < 59.5) return `${Math.max(1, Math.round(s))} s`;
        const m = Math.round(s / 60); if (m < 60) return `${m} min`;
        const h = Math.floor(m / 60); return h < 48 ? `${h} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}` : `${Math.round(m / 1440).toLocaleString('fr-FR')} jours`;
    }

    // --- Positions --------------------------------------------------------------------------
    const siecles = date => (date.getTime() / 864e5 + 2440587.5 - 2451545) / 36525;
    // Longitude (radians) et distance (ua) pour une anomalie moyenne donnée. L'inclinaison des orbites est négligée.
    function kepler(a, e, peri, M) {
        let E = M; for (let i = 0; i < 8; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
        return { lon: peri + 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2)), r: a * (1 - e * Math.cos(E)) };
    }
    function position(astre, date) {
        const [a, e, L, w, dL, dw] = astre.orbite, T = siecles(date), peri = (w + dw * T) * RAD, tour = 2 * Math.PI;
        return kepler(a, e, peri, (((L + dL * T) * RAD - peri) % tour + tour) % tour);
    }
    const contour = (astre, n = 120) => { const [a, e, , w] = astre.orbite; return Array.from({ length: n + 1 }, (_, i) => kepler(a, e, w * RAD, i / n * 2 * Math.PI)); };
    // Vue du nord, les planètes tournent dans le sens inverse des aiguilles d'une montre. Longitude 0 vers l'est.
    const cap = lon => 90 - lon / RAD;

    // Point situé à d mètres de (lat, lon), dans la direction cap (degrés depuis le nord)
    function destination(lat, lon, capDeg, d) {
        const f = lat * RAD, t = capDeg * RAD, a = d / RT, s = Math.sin(f) * Math.cos(a) + Math.cos(f) * Math.sin(a) * Math.cos(t);
        return [Math.asin(s) / RAD, lon + Math.atan2(Math.sin(t) * Math.sin(a) * Math.cos(f), Math.cos(a) - Math.sin(f) * s) / RAD];
    }
    function mesure(lat1, lon1, lat2, lon2) {
        const f = lat1 * RAD, g = lat2 * RAD, l = (lon2 - lon1) * RAD, h = Math.sin((g - f) / 2) ** 2 + Math.cos(f) * Math.cos(g) * Math.sin(l / 2) ** 2;
        return { d: 2 * RT * Math.asin(Math.sqrt(h)), cap: (Math.atan2(Math.sin(l) * Math.cos(g), Math.cos(f) * Math.sin(g) - Math.sin(f) * Math.cos(g) * Math.cos(l)) / RAD + 360) % 360 };
    }
    const facteur = neptune => neptune / (NEPTUNE * UA);         // mètres sur le terrain par mètre réel

    const P = { RAD, UA, LUMIERE, NEPTUNE, ASTRES, objet, nombre, longueur, duree, position, contour, cap, destination, mesure, facteur };
    if (typeof module !== 'undefined') module.exports = P; else window.Planetes = P;
})();
