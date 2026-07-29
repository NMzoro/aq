import sqlite3
import random
import os

os.chdir(os.path.dirname(os.path.abspath(__file__)))

conn = sqlite3.connect('data/srm_energy.db')
cur = conn.cursor()

# Create tables if they don't exist
cur.executescript('''
CREATE TABLE IF NOT EXISTS clients (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id       INTEGER NOT NULL,
    client_nom      VARCHAR(255) NOT NULL,
    telephone       VARCHAR(50),
    email           VARCHAR(255),
    adresse         TEXT,
    num_compteur    VARCHAR(100) NOT NULL,
    numero_facture  VARCHAR(100),
    police          VARCHAR(100),
    agence          VARCHAR(255),
    coefficient     FLOAT DEFAULT 1.0,
    tarif           VARCHAR(50),
    type_tarif      VARCHAR(50),
    neighborhood    VARCHAR(255),
    latitude        FLOAT,
    longitude       FLOAT,
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS ix_clients_id ON clients (id);
CREATE INDEX IF NOT EXISTS ix_clients_client_id ON clients (client_id);
CREATE INDEX IF NOT EXISTS ix_clients_neighborhood ON clients (neighborhood);
CREATE INDEX IF NOT EXISTS ix_clients_type_tarif ON clients (type_tarif);

CREATE TABLE IF NOT EXISTS consommations (
    id                          INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id                   INTEGER NOT NULL,
    index_precedent             FLOAT,
    index_courant               FLOAT,
    consommation                FLOAT NOT NULL,
    nb_jour                     INTEGER,
    code_releve                 VARCHAR(10),
    date_releve_precedent       DATE,
    date_releve_courant         DATE,
    mois                        INTEGER,
    annee                       INTEGER,
    consommation_journaliere    FLOAT,
    created_at                  DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (client_id) REFERENCES clients (id)
);
CREATE INDEX IF NOT EXISTS ix_consommations_id ON consommations (id);
CREATE INDEX IF NOT EXISTS ix_consommations_client_id ON consommations (client_id);
CREATE INDEX IF NOT EXISTS ix_consommations_date ON consommations (date_releve_courant);
CREATE INDEX IF NOT EXISTS ix_consommations_client_date ON consommations (client_id, date_releve_courant);
''')

neighborhoodsGeo = [
    {'name': 'Le Valon', 'lat': 34.2619159, 'lon': -6.6057494},
    {'name': 'Bir Rami - Quest', 'lat': 34.2569584, 'lon': -6.601574},
    {'name': 'Lotissement Alliance', 'lat': 34.2450088, 'lon': -6.6558001},
    {'name': 'ERAC', 'lat': 34.2632068, 'lon': -6.6445362},
    {'name': 'Tissir', 'lat': 34.2518708, 'lon': -6.639593},
    {'name': 'Bab Fès', 'lat': 34.2693265, 'lon': -6.5621896},
    {'name': 'La Cigogne', 'lat': 34.2594252, 'lon': -6.5684942},
    {'name': 'Maghreb Al Arabi', 'lat': 34.2538313, 'lon': -6.6112252},
    {'name': 'Bir Rami est', 'lat': 34.2461009, 'lon': -6.6016561},
    {'name': 'Assaknia', 'lat': 34.2515804, 'lon': -6.5485278},
    {'name': 'Ouled Oujih', 'lat': 34.2595543, 'lon': -6.6218953},
    {'name': 'Maamora', 'lat': 34.2583411, 'lon': -6.5830166},
    {'name': 'Al Ismailia', 'lat': 34.2741244, 'lon': -6.608235},
    {'name': 'Sayad', 'lat': 34.2691527, 'lon': -6.6053381},
    {'name': 'Al Houzia', 'lat': 34.2696457, 'lon': -6.6149549},
    {'name': 'Fouarat', 'lat': 34.2531394, 'lon': -6.5225199},
    {'name': 'Khabbazate', 'lat': 34.2629294, 'lon': -6.5653434},
    {'name': 'La Ville Haute', 'lat': 34.2609146, 'lon': -6.5902809},
    {'name': 'El Mellah', 'lat': 34.2649142, 'lon': -6.5726682},
    {'name': 'Haddada', 'lat': 34.2676705, 'lon': -6.6260358},
    {'name': 'Bir Rami sud', 'lat': 34.2329255, 'lon': -6.6100263},
    {'name': 'Bir Rami', 'lat': 34.2472614, 'lon': -6.6029709},
    {'name': 'Mimosa', 'lat': 34.2548715, 'lon': -6.5918093},
    {'name': 'Ain Sebaa', 'lat': 34.2296268, 'lon': -6.528318},
    {'name': 'Golf', 'lat': 34.2679741, 'lon': -6.6368589},
    {'name': 'Hay Al Bassatine', 'lat': 34.2552714, 'lon': -6.5222871},
    {'name': 'Hay Maamora', 'lat': 34.2426287, 'lon': -6.5528144},
    {'name': 'Hay Safaa', 'lat': 34.2443171, 'lon': -6.5464988},
    {'name': 'Hay Al Amal', 'lat': 34.2517173, 'lon': -6.5549674},
    {'name': 'Hay Nahda', 'lat': 34.2531661, 'lon': -6.5521319},
    {'name': 'Hay Al Ouahda', 'lat': 34.2555019, 'lon': -6.5500119},
    {'name': 'Hay Essalam', 'lat': 34.2566402, 'lon': -6.5548983},
    {'name': 'Hay Al Inara', 'lat': 34.2585345, 'lon': -6.5576513},
    {'name': 'Hay Lalla Meryem', 'lat': 34.257291, 'lon': -6.5473973},
    {'name': 'Hay Rabia', 'lat': 34.2560193, 'lon': -6.5451915},
    {'name': 'hay El Wafaa', 'lat': 34.2304611, 'lon': -6.5467341},
    {'name': 'Hay Ouled Arfaa', 'lat': 34.2415775, 'lon': -6.5400629},
    {'name': 'Jnane', 'lat': 34.2243742, 'lon': -6.61938},
    {'name': 'Al Bouhaira', 'lat': 34.2383026, 'lon': -6.6407752},
    {'name': 'Les Jardins de Hellala', 'lat': 34.2252109, 'lon': -6.6419097},
    {'name': 'Kasbat El Mehdia', 'lat': 34.2564105, 'lon': -6.6477771},
    {'name': 'Mehdia', 'lat': 34.2564899, 'lon': -6.6720598},
    {'name': 'Val-Fleury', 'lat': 34.2671725, 'lon': -6.5933176},
    {'name': 'Saknia', 'lat': 34.2455003, 'lon': -6.5519685},
    {'name': 'Hay Al Fath', 'lat': 34.2558211, 'lon': -6.5574403},
    {'name': 'El Menzah', 'lat': 34.2574367, 'lon': -6.6192247},
    {'name': 'Corcica (Corsica)', 'lat': 34.2695017, 'lon': -6.6042434},
    {'name': 'Ibn Abbad', 'lat': 34.2621301, 'lon': -6.5714436},
    {'name': 'Diour Chaabi', 'lat': 34.2791135, 'lon': -6.5406466},
    {'name': 'Taïbia', 'lat': 34.2734926, 'lon': -6.6003638},
    {'name': 'Souk Sebt', 'lat': 34.226906, 'lon': -6.5195392},
    {'name': 'Atlas', 'lat': 34.2619982, 'lon': -6.5595785},
    {'name': 'Hay Atlas 2', 'lat': 34.2653294, 'lon': -6.5553315},
    {'name': 'Afca (Hay Afca)', 'lat': 34.267477, 'lon': -6.560428},
    {'name': 'Place Moulay Youssef', 'lat': 34.2644532, 'lon': -6.5701851},
    {'name': 'Gare de Kénitra', 'lat': 34.2522819, 'lon': -6.5803275},
    {'name': 'Gare de Kénitra Médina', 'lat': 34.2649776, 'lon': -6.5681771},
    {'name': 'Hay Errahma', 'lat': 34.2535618, 'lon': -6.5426721},
    {'name': 'Hay Ourida', 'lat': 34.2592624, 'lon': -6.5536237},
    {'name': 'PAM 2', 'lat': 34.2555044, 'lon': -6.5969761},
    {'name': 'Nkhakhsa', 'lat': 34.2935722, 'lon': -6.5223089},
    {'name': 'Hay Al Irchad', 'lat': 34.2372817, 'lon': -6.5561053},
    {'name': 'Hay Nesma', 'lat': 34.2662154, 'lon': -6.6267714},
    {'name': 'El Assam', 'lat': 34.2866652, 'lon': -6.5370141},
    {'name': 'La Base', 'lat': 34.2753867, 'lon': -6.6121367},
    {'name': 'ZI Bir Rami Est', 'lat': 34.2377573, 'lon': -6.6090425},
    {'name': 'Douar Larma', 'lat': 34.2570899, 'lon': -6.5554953},
    {'name': 'Diour Makhzen', 'lat': 34.2591119, 'lon': -6.5611859},
    {'name': 'Douar Oulad Arfa', 'lat': 34.2421064, 'lon': -6.5457484},
    {'name': 'Al Wifaq', 'lat': 34.2765389, 'lon': -6.5961608},
    {'name': 'Lotissement Zaitoune', 'lat': 34.2315603, 'lon': -6.6202367},
    {'name': 'Corniche Sebou', 'lat': 34.2669215, 'lon': -6.5902523},
    {'name': 'Quartier Al Ismailia', 'lat': 34.2745877, 'lon': -6.6057044},
    {'name': 'Hay Errabii', 'lat': 34.2567368, 'lon': -6.5453152},
    {'name': 'Tajziat Al Wafaa', 'lat': 34.2299827, 'lon': -6.5476496},
    {'name': 'Quartier Industriel', 'lat': 34.2805175, 'lon': -6.5596566},
    {'name': 'Quartier El Haouzia', 'lat': 34.2706627, 'lon': -6.6143838},
    {'name': 'Quartier La Cité', 'lat': 34.2745792, 'lon': -6.5930213},
    {'name': 'Lotissement Al Montazah', 'lat': 34.2533713, 'lon': -6.5629923},
    {'name': 'Sidi Taibi', 'lat': 34.1914698, 'lon': -6.6839655},
    {'name': 'Lotissement Al Hadika', 'lat': 34.2379045, 'lon': -6.6402294},
]

firstNames = [
    'Mohammed', 'Fatima', 'Hassan', 'Amina', 'Youssef', 'Khadija', 'Rachid', 'Nadia',
    'Driss', 'Samira', 'Ahmed', 'Zineb', 'Mustapha', 'Latifa', 'Karim', 'Sanae',
    'Abdelkader', 'Nawal', 'Hicham', 'Meryem', 'Abderrahim', 'Aicha', 'Brahim', 'Malika',
    'Omar', 'Saida', 'Tarik', 'Ghita', 'Khalid', 'Soukaina', 'Noureddine', 'Imane',
    'Jamal', 'Salma', 'Abdellah', 'Hind', 'Mourad', 'Asmaa', 'Adil', 'Laila',
    'El Mehdi', 'Najat', 'Younes', 'Kawtar', 'Hamid', 'Mouna', 'Idriss', 'Leila',
    'Ali', 'Hasnaa', 'Aziz', 'Touria', 'Zakaria', 'Rania', 'Mariam',
    'Abdellatif', 'Keltoum', 'Mbarek', 'Najwa', 'Ilham', 'Fahd', 'Safaa',
    'Yassine', 'Wafaa', 'Anas', 'Naima', 'Badr', 'Hayat', 'Mehdi', 'Aziza',
    'Jamila', 'Taha', 'Mina', 'Ghassan', 'Nezha', 'Rayan', 'Maha',
    'Ayoub', 'Rhizlane', 'Ilyas', 'Samia', 'Amine', 'Amal', 'Salah', 'Nora',
    'Saad', 'Dalal', 'Ismail', 'Kenza', 'Sana', 'Mounir', 'Siham',
    'Yahya', 'Fouzia', 'Redouane', 'Rachida', 'Soufiane', 'Moustafa',
]

lastNames = [
    'Alaoui', 'Benali', 'Ouazzani', 'Berrada', 'El Fassi', 'Tazi', 'El Khoury', 'Bouzidi',
    'Benkirane', 'Joundy', 'Benzakour', 'El Ouarzazi', 'Lahlou', 'Amrani', 'Bennani', 'Guedira',
    'Slimani', 'Chraibi', 'El Haddad', 'Aït Taleb', 'Benbrahim', 'El Idrissi', 'Lamrani', 'Fikri',
    'El Habib', 'Kabbaj', 'Bennis', 'Sebti', 'El Mansouri', 'Ammour', 'Reguigui', 'Filali',
    'Zniber', 'Kettani', 'Essaadi', 'Gueddari', 'Lazaar', 'Bensouda', 'El Amrani', 'Chaouni',
    'Rifki', 'El Alami', 'Moutaoukil', 'Sefrioui', 'Belhaj', 'Khalfi', 'Mellouk', 'Slaoui',
    'Doukkali', 'El Hachemi', 'Jebli', 'Soussi', 'Rami', 'Cherkaoui', 'Bahri', 'El Omrani',
    'Naciri', 'Fassi', 'Mokri', 'El Filali', 'Hamdani', 'Sebbani', 'Diani', 'Badaoui',
    'El Habti', 'Daki', 'Laghrari', 'Akhannouch', 'Boujida', 'El Malki', 'Gharbi',
    'Fezzani', 'Hajji', 'Belkhayat', 'Alami', 'Boukhari', 'Sahraoui', 'Bennouna', 'Cherif',
]

streets = [
    'Mohammed V', 'Hassan II', 'Ibn Sina', 'Omar Ibn Khattab', 'Al Massira', 'Moulay Ismail',
    'Abdelkrim', 'Allal Fassi', 'Fès', 'Marrakech', 'Agadir', 'Oujda', 'Rabat', 'Tarik Ibn Ziad',
    'Ibn Rochd', 'Al Azrak', 'Mekki Nassiri', 'Fal Ould Oumeir', 'Tensift', 'Sefrou',
    'Baghdad', 'Oued Aknoul', 'Ghazza', 'Abou Inane', 'Al Massira',
]

street_types = ['Rue', 'Avenue', 'Place', 'Boulevard', 'Impasse']

tariffTypes = ['Domestique', 'Patente', 'Force Motrice', 'Eclairage Privée', 'Eclairage Administratif', 'Eclairage Public']
tariffWeights = [0.50, 0.15, 0.10, 0.08, 0.10, 0.07]
tariffConsumptionRanges = {
    'Domestique': (150, 700),
    'Patente': (800, 3500),
    'Force Motrice': (2000, 8000),
    'Eclairage Privée': (80, 450),
    'Eclairage Administratif': (1000, 5500),
    'Eclairage Public': (3000, 18000),
}

agences = ['Kénitra Centre', 'Kénitra Agence', 'Kénitra Sud', 'Kénitra Nord', 'Mehdia']

def pick_random(arr):
    return random.choice(arr)

def random_float(a, b):
    return round(a + random.random() * (b - a), 6)

def pick_tariff():
    r = random.random()
    cumulative = 0
    for i, t in enumerate(tariffTypes):
        cumulative += tariffWeights[i]
        if r <= cumulative:
            return t
    return tariffTypes[0]

# Clear existing data
cur.execute('DELETE FROM consommations')
cur.execute('DELETE FROM clients')

CLIENT_COUNT = 930
clients_data = []
client_ids = []

for i in range(CLIENT_COUNT):
    client_id_val = 1001 + i
    first = pick_random(firstNames)
    last = pick_random(lastNames)
    nom = f'{first} {last}'
    tariff = pick_tariff()
    coeff = 1.0
    if tariff == 'Force Motrice':
        coeff = round(1.5 + random.random() * 1.0, 1)
    elif tariff == 'Eclairage Public':
        coeff = round(1.0 + random.random() * 0.5, 1)
    hood = pick_random(neighborhoodsGeo)
    lat = round(hood['lat'] + (random.random() - 0.5) * 0.002, 6)
    lon = round(hood['lon'] + (random.random() - 0.5) * 0.002, 6)
    adresse = f'{random.randint(1, 200)} {pick_random(street_types)} {pick_random(streets)}'
    telephone = f'06{random.randint(10,99)}{random.randint(10,99)}{random.randint(10,99)}{random.randint(10,99)}'
    email = f'{first.lower()}.{last.lower()}{client_id_val}@email.com'
    num_compteur = f'C-{client_id_val}'

    clients_data.append((
        client_id_val, nom, telephone, email, adresse,
        num_compteur, tariff, tariff, hood['name'], lat, lon
    ))
    client_ids.append(client_id_val)

cur.executemany('''
    INSERT INTO clients
        (client_id, client_nom, telephone, email, adresse,
         num_compteur, tarif, type_tarif, neighborhood, latitude, longitude)
    VALUES (?,?,?,?,?,?,?,?,?,?,?)
''', clients_data)

conn.commit()
count = cur.execute('SELECT COUNT(*) FROM clients').fetchone()[0]
print(f'{count} clients insérés avec succès')

# === Generate consumption history: Dec 2022 to Apr 2026 ===
from datetime import datetime, timedelta
random.seed(42)

HIST_START_Y, HIST_START_M = 2022, 12
HIST_END_Y, HIST_END_M = 2026, 4
TOTAL_HIST_MONTHS = (HIST_END_Y - HIST_START_Y) * 12 + (HIST_END_M - HIST_START_M) + 1

seasonal_factors = [0.92, 0.87, 0.95, 0.90, 1.00, 1.12, 1.22, 1.25, 1.10, 1.02, 0.93, 0.88]

tariff_consumption_ranges = {
    'Domestique': (150, 700),
    'Patente': (800, 3500),
    'Force Motrice': (2000, 8000),
    'Eclairage Privée': (80, 450),
    'Eclairage Administratif': (1000, 5500),
    'Eclairage Public': (3000, 18000),
}

cons_data = []

cur.execute('SELECT id, client_id, type_tarif FROM clients')
all_clients = cur.fetchall()

for db_id, cid, tariff in all_clients:
    base_range = tariff_consumption_ranges.get(tariff, (150, 700))
    base_cons = random.randint(base_range[0], base_range[1])
    index = 1000 + random.randint(0, 500)

    start_offset = random.randint(0, TOTAL_HIST_MONTHS - 1)

    for off in range(start_offset, TOTAL_HIST_MONTHS):
        total_offset = (HIST_START_M - 1) + off
        y = HIST_START_Y + total_offset // 12
        m = total_offset % 12  # 0-indexed
        cons = round(base_cons * seasonal_factors[m] * (0.92 + random.random() * 0.16))
        nb_jour = 28 + random.randint(0, 3)
        prev_m = 11 if m == 0 else m - 1
        prev_y = y - 1 if m == 0 else y
        index += random.randint(0, 20)
        cons_jour = round(cons / nb_jour, 2)
        date_prec = f'{prev_y}-{str(prev_m + 1).zfill(2)}-01'
        date_cour = f'{y}-{str(m + 1).zfill(2)}-28'

        cons_data.append((
            db_id, index, index + cons, cons, nb_jour,
            date_prec, date_cour, m + 1, y, cons_jour
        ))
        index += cons

cur.executemany('''
    INSERT INTO consommations
        (client_id, index_precedent, index_courant, consommation, nb_jour,
         date_releve_precedent, date_releve_courant, mois, annee, consommation_journaliere)
    VALUES (?,?,?,?,?,?,?,?,?,?)
''', cons_data)

conn.commit()
cons_count = cur.execute('SELECT COUNT(*) FROM consommations').fetchone()[0]
print(f'{cons_count} consommations insérées ({cons_count // count} par client)')

# === Generate predictions table and data ===
PRED_START_Y = 2026
PRED_START_M = 5  # May (1-indexed)
cur.executescript('''
CREATE TABLE IF NOT EXISTS predictions (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id           INTEGER NOT NULL,
    model_name          VARCHAR(100) NOT NULL,
    prediction_date     DATE NOT NULL,
    predicted_value     FLOAT NOT NULL,
    lower_bound         FLOAT,
    upper_bound         FLOAT,
    confidence_score    FLOAT,
    created_at          DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (client_id) REFERENCES clients (id)
);
CREATE INDEX IF NOT EXISTS ix_predictions_id ON predictions (id);
CREATE INDEX IF NOT EXISTS ix_predictions_client_id ON predictions (client_id);
CREATE INDEX IF NOT EXISTS ix_predictions_date ON predictions (prediction_date);
''')

cur.execute('DELETE FROM predictions')

prediction_data = []
volatility_map = {
    'Domestique': 0.08, 'Patente': 0.06, 'Force Motrice': 0.05,
    'Eclairage Privée': 0.10, 'Eclairage Administratif': 0.06, 'Eclairage Public': 0.04,
}
annual_growth = 0.018
monthly_growth = annual_growth / 12

cur.execute('SELECT id, client_id, type_tarif FROM clients')
all_clients = cur.fetchall()

for db_id, cid, tariff in all_clients:
    cur.execute('SELECT AVG(consommation) FROM consommations WHERE client_id = ?', (db_id,))
    row = cur.fetchone()
    rolling_mean = row[0] or 500
    volatility = volatility_map.get(tariff, 0.08)
    residual_std = rolling_mean * 0.10

    # 12 months of predictions
    for i in range(12):
        total_offset = (PRED_START_M - 1) + i
        future_y = PRED_START_Y + total_offset // 12
        future_m = total_offset % 12  # 0-indexed
        seasonal_factor = seasonal_factors[future_m]
        growth_factor = 1 + monthly_growth * (i + 1)
        noise = 1 + (random.random() - 0.5) * 2 * volatility
        predicted = round(rolling_mean * seasonal_factor * growth_factor * noise)
        ci = 1.645 * residual_std * (1 + i * 0.02)
        lower = max(0, round(predicted - ci))
        upper = round(predicted + ci)
        pred_date = f'{future_y}-{str(future_m + 1).zfill(2)}-01'
        confidence = round(1.0 - (ci / max(predicted, 1)) * 0.5, 2)

        prediction_data.append((
            db_id, 'XGBoost', pred_date, predicted, lower, upper, confidence
        ))

cur.executemany('''
    INSERT INTO predictions
        (client_id, model_name, prediction_date, predicted_value, lower_bound, upper_bound, confidence_score)
    VALUES (?,?,?,?,?,?,?)
''', prediction_data)

conn.commit()
pred_count = cur.execute('SELECT COUNT(*) FROM predictions').fetchone()[0]
print(f'{pred_count} prévisions insérées ({pred_count // count} par client)')
conn.close()
