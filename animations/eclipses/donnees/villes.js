// Villes proposées : nom, latitude, longitude (est positif), fuseau horaire.
// L'ordre donne la priorité d'affichage des noms sur la carte.
window.VILLES = [
    ['Toulouse', 43.60, 1.44, 'Europe/Paris'], ['Paris', 48.86, 2.35, 'Europe/Paris'], ['Reims', 49.26, 4.03, 'Europe/Paris'], ['Strasbourg', 48.57, 7.75, 'Europe/Paris'],
    ['Brest', 48.39, -4.49, 'Europe/Paris'], ['Nantes', 47.22, -1.55, 'Europe/Paris'], ['Bordeaux', 44.84, -0.58, 'Europe/Paris'], ['Lyon', 45.76, 4.84, 'Europe/Paris'],
    ['Marseille', 43.30, 5.37, 'Europe/Paris'], ['Lille', 50.63, 3.06, 'Europe/Paris'], ['Madrid', 40.42, -3.70, 'Europe/Madrid'], ['Burgos', 42.34, -3.70, 'Europe/Madrid'],
    ['Barcelone', 41.39, 2.17, 'Europe/Madrid'], ['Séville', 37.39, -5.98, 'Europe/Madrid'], ['Lisbonne', 38.72, -9.14, 'Europe/Lisbon'], ['Londres', 51.51, -0.13, 'Europe/London'],
    ['Reykjavik', 64.15, -21.94, 'Atlantic/Reykjavik'], ['Berlin', 52.52, 13.40, 'Europe/Berlin'], ['Munich', 48.14, 11.58, 'Europe/Berlin'], ['Vienne', 48.21, 16.37, 'Europe/Vienna'],
    ['Rome', 41.90, 12.50, 'Europe/Rome'], ['Bucarest', 44.43, 26.10, 'Europe/Bucharest'], ['Istanbul', 41.01, 28.98, 'Europe/Istanbul'], ['Moscou', 55.76, 37.62, 'Europe/Moscow'],
    ['Oslo', 59.91, 10.75, 'Europe/Oslo'], ['Rennes', 48.11, -1.68, 'Europe/Paris'], ['Nice', 43.70, 7.27, 'Europe/Paris'], ['Montpellier', 43.61, 3.88, 'Europe/Paris'],
    ['Clermont-Ferrand', 45.78, 3.08, 'Europe/Paris'], ['Ajaccio', 41.93, 8.74, 'Europe/Paris'],
    ['Casablanca', 33.57, -7.59, 'Africa/Casablanca'], ['Alger', 36.75, 3.06, 'Africa/Algiers'], ['Tunis', 36.81, 10.18, 'Africa/Tunis'], ['Le Caire', 30.04, 31.24, 'Africa/Cairo'],
    ['Louxor', 25.69, 32.64, 'Africa/Cairo'], ['La Mecque', 21.42, 39.83, 'Asia/Riyadh'], ['Dakar', 14.72, -17.47, 'Africa/Dakar'], ['Téhéran', 35.69, 51.39, 'Asia/Tehran'],
    ['Karachi', 24.86, 67.00, 'Asia/Karachi'], ['New Delhi', 28.61, 77.21, 'Asia/Kolkata'], ['Tokyo', 35.68, 139.69, 'Asia/Tokyo'], ['Sydney', -33.87, 151.21, 'Australia/Sydney'],
    ['New York', 40.71, -74.01, 'America/New_York'], ['Montréal', 45.50, -73.57, 'America/Toronto'], ['Los Angeles', 34.05, -118.24, 'America/Los_Angeles'],
    ['Albuquerque', 35.08, -106.65, 'America/Denver'], ['San Antonio', 29.42, -98.49, 'America/Chicago'], ['Mexico', 19.43, -99.13, 'America/Mexico_City'],
    ['Bogota', 4.71, -74.07, 'America/Bogota'], ['Quito', -0.18, -78.47, 'America/Guayaquil'], ['Lima', -12.05, -77.04, 'America/Lima'], ['Rio de Janeiro', -22.91, -43.17, 'America/Sao_Paulo'],
    ['Cayenne', 4.92, -52.31, 'America/Cayenne'], ['Fort-de-France', 14.60, -61.07, 'America/Martinique'], ['Pointe-à-Pitre', 16.24, -61.53, 'America/Guadeloupe'],
    ['Saint-Denis (Réunion)', -20.88, 55.45, 'Indian/Reunion'], ['Mamoudzou', -12.78, 45.23, 'Indian/Mayotte'], ['Nouméa', -22.27, 166.44, 'Pacific/Noumea'], ['Papeete', -17.54, -149.57, 'Pacific/Tahiti']
];
