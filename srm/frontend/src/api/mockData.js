import geodata from '../data/geodata.json'

const vocationOverride = {
  'Haddada': 'industriel', 'Saknia (Quartier Industriel Saknia)': 'industriel', 'ZI Bir Rami Est': 'industriel', 'Quartier Industriel': 'industriel',
  'Souk Sebt': 'commercial',
  'Place Moulay Youssef': 'administratif/commercial', 'Gare de Kénitra (LGV / Ville)': 'administratif/transport', 'Gare de Kénitra Médina': 'transport',
  'La Base (quartier militaire/aéronautique)': 'militaire',
  'Corniche Sebou': 'touristique/loisirs',
  'Bir Rami - Quest': 'mixte', 'Bir Rami est': 'mixte', 'Bir Rami': 'mixte', 'Mimosa': 'mixte',
  'La Ville Haute': 'mixte', 'Mehdia': 'mixte', 'Nkhakhsa': 'mixte', 'Sidi Taibi': 'mixte', 'Bab Fès': 'mixte',
}

function getVocation(f) {
  const p = f.properties
  if (!p.place || p.place === 'landmark') return null
  if (vocationOverride[p.name]) return vocationOverride[p.name]
  const map = { suburb: 'résidentiel', neighbourhood: 'résidentiel', quarter: 'résidentiel', village: 'mixte', town: 'mixte', historical_site: 'touristique', square: 'administratif/commercial' }
  return map[p.place] || 'résidentiel'
}

const seenNames = new Map()
const neighborhoodsGeo = geodata.features
  .filter(f => f.properties.name && f.properties.place && f.properties.place !== 'landmark')
  .filter(f => { const dup = seenNames.has(f.properties.name); if (!dup) seenNames.set(f.properties.name, true); return !dup })
  .map(f => ({
    name: f.properties.name,
    lat: f.geometry.coordinates[1],
    lon: f.geometry.coordinates[0],
    place: f.properties.place,
    vocation: getVocation(f),
  }))
  .filter(n => n.vocation !== null)

const now = new Date()
const CY = now.getFullYear()
const CM = now.getMonth()
const HIST_END_Y = 2026
const HIST_END_M = 3 // April (0-indexed)
const HIST_START_Y = 2022
const HIST_START_M = 11 // December (0-indexed)
const TOTAL_HIST_MONTHS = (HIST_END_Y - HIST_START_Y) * 12 + (HIST_END_M - HIST_START_M) + 1 // 41 months
const PRED_START_Y = 2026
const PRED_START_M = 4 // May (0-indexed) — first month after last consumption

const firstNames = [
  'Mohammed', 'Fatima', 'Hassan', 'Amina', 'Youssef', 'Khadija', 'Rachid', 'Nadia',
  'Driss', 'Samira', 'Ahmed', 'Zineb', 'Mustapha', 'Latifa', 'Karim', 'Sanae',
  'Abdelkader', 'Nawal', 'Hicham', 'Meryem', 'Abderrahim', 'Aicha', 'Brahim', 'Malika',
  'Omar', 'Saida', 'Tarik', 'Ghita', 'Khalid', 'Soukaina', 'Noureddine', 'Imane',
  'Jamal', 'Salma', 'Abdellah', 'Hind', 'Mourad', 'Asmaa', 'Adil', 'Laila',
  'El Mehdi', 'Najat', 'Younes', 'Kawtar', 'Hamid', 'Mouna', 'Idriss', 'Leila',
  'Ali', 'Hasnaa', 'Aziz', 'Touria', 'Zakaria', 'Rania', 'Hicham', 'Mariam',
  'Abdellatif', 'Keltoum', 'Mbarek', 'Najwa', 'Rachid', 'Ilham', 'Fahd', 'Safaa',
  'Yassine', 'Wafaa', 'Anas', 'Naima', 'Badr', 'Hayat', 'Mehdi', 'Aziza',
  'Khalid', 'Jamila', 'Taha', 'Mina', 'Ghassan', 'Nezha', 'Rayan', 'Maha',
  'Ayoub', 'Rhizlane', 'Ilyas', 'Samia', 'Amine', 'Amal', 'Salah', 'Nora',
  'Saad', 'Dalal', 'Ismail', 'Kenza', 'Hicham', 'Sana', 'Mounir', 'Siham',
  'Yahya', 'Fouzia', 'Redouane', 'Rachida', 'Soufiane', 'Mina', 'Moustafa', 'Naima',
]

const lastNames = [
  'Alaoui', 'Benali', 'Ouazzani', 'Berrada', 'El Fassi', 'Tazi', 'El Khoury', 'Bouzidi',
  'Benkirane', 'Joundy', 'Benzakour', 'El Ouarzazi', 'Lahlou', 'Amrani', 'Bennani', 'Guedira',
  'Slimani', 'Chraibi', 'El Haddad', 'Aït Taleb', 'Benbrahim', 'El Idrissi', 'Lamrani', 'Fikri',
  'El Habib', 'Kabbaj', 'Bennis', 'Sebti', 'El Mansouri', 'Ammour', 'Reguigui', 'Filali',
  'Zniber', 'Kettani', 'Essaadi', 'Gueddari', 'Lazaar', 'Bensouda', 'El Amrani', 'Chaouni',
  'Rifki', 'El Alami', 'Moutaoukil', 'Sefrioui', 'Belhaj', 'Khalfi', 'Mellouk', 'Slaoui',
  'Doukkali', 'El Hachemi', 'Jebli', 'Soussi', 'Rami', 'Cherkaoui', 'Bahri', 'El Omrani',
  'Naciri', 'Fassi', 'Mokri', 'El Filali', 'Hamdani', 'Sebbani', 'Diani', 'Badaoui',
  'El Habti', 'Daki', 'Laghrari', 'Akhannouch', 'Boujida', 'El Malki', 'Slimani', 'Gharbi',
  'Fezzani', 'Hajji', 'Belkhayat', 'Alami', 'Boukhari', 'Sahraoui', 'Bennouna', 'Cherif',
]

const tariffTypes = ['Domestique', 'Patente', 'Force Motrice', 'Eclairage Privée', 'Eclairage Administratif', 'Eclairage Public']
const tariffWeights = [0.50, 0.15, 0.10, 0.08, 0.10, 0.07]

const tariffConsumptionRanges = {
  Domestique: [150, 700],
  Patente: [800, 3500],
  'Force Motrice': [2000, 8000],
  'Eclairage Privée': [80, 450],
  'Eclairage Administratif': [1000, 5500],
  'Eclairage Public': [3000, 18000],
}

function pickRandom(arr) { return arr[Math.floor(Math.random() * arr.length)] }

function randomInt(min, max) { return Math.round(min + Math.random() * (max - min)) }

function pickTariff() {
  const r = Math.random()
  let cumulative = 0
  for (let i = 0; i < tariffTypes.length; i++) {
    cumulative += tariffWeights[i]
    if (r <= cumulative) return tariffTypes[i]
  }
  return tariffTypes[0]
}

const CLIENT_COUNT = 930

function generateClient(id) {
  const firstName = pickRandom(firstNames)
  const lastName = pickRandom(lastNames)
  const tariff = pickTariff()
  const [cMin, cMax] = tariffConsumptionRanges[tariff]
  const consommation = randomInt(cMin, cMax)
  const hood = pickRandom(neighborhoodsGeo)
  return {
    id,
    nom: `${firstName} ${lastName}`,
    adresse: `${randomInt(1, 200)} ${pickRandom(['Rue', 'Avenue', 'Place', 'Boulevard', 'Impasse'])} ${pickRandom(['Mohammed V', 'Hassan II', 'Ibn Sina', 'Omar Ibn Khattab', 'Al Massira', 'Moulay Ismail', 'Abdelkrim', 'Allal Fassi', 'Fès', 'Marrakech', 'Agadir', 'Oujda', 'Rabat', 'Tarik Ibn Ziad', 'Ibn Rochd', 'Al Azrak', 'Mekki Nassiri', 'Fal Ould Oumeir', 'Tensift', 'Sefrou', 'Baghdad', 'Oued Aknoul', 'Ghazza', 'Abou Inane', 'Al Massira'])}`,
    type_tarif: tariff,
    police: `P-${id}`,
    agence: pickRandom(['Kénitra Centre', 'Kénitra Agence', 'Kénitra Sud', 'Kénitra Nord', 'Mehdia']),
    coefficient: tariff === 'Force Motrice' ? +(1.5 + Math.random() * 1.0).toFixed(1) : tariff === 'Eclairage Public' ? +(1.0 + Math.random() * 0.5).toFixed(1) : 1.0,
    numero_facture: `F-${id}-01`,
    num_compteur: `C-${id}`,
    consommation,
    name: hood.name,
    lat: +(hood.lat + (Math.random() - 0.5) * 0.002).toFixed(6),
    lon: +(hood.lon + (Math.random() - 0.5) * 0.002).toFixed(6),
    neighborhood: hood.name,
  }
}

const clients = Array.from({ length: CLIENT_COUNT }, (_, i) => generateClient(1001 + i))

const neighborhoodsData = neighborhoodsGeo.map(h => {
  const hoodClients = clients.filter(c => c.neighborhood === h.name)
  const total = hoodClients.reduce((s, c) => s + c.consommation, 0)
  const count = hoodClients.length
  return {
    name: h.name,
    total_consumption: total || randomInt(100, 1000),
    avg_consumption: count > 0 ? +(total / count).toFixed(2) : +(Math.random() * 500 + 100).toFixed(2),
    client_count: count,
  }
})

const substations = neighborhoodsGeo.map(h => {
  const hoodClients = clients.filter(c => c.neighborhood === h.name)
  const avgLat = hoodClients.reduce((s, c) => s + c.lat, 0) / (hoodClients.length || 1)
  const avgLon = hoodClients.reduce((s, c) => s + c.lon, 0) / (hoodClients.length || 1)
  const angle = Math.random() * 2 * Math.PI
  const distance = 0.003 + Math.random() * 0.005
  return {
    id: `SS-${h.name.replace(/\s+/g, '-').toLowerCase()}`,
    name: `Poste ${h.name}`,
    neighborhood: h.name,
    lat: +(avgLat + Math.cos(angle) * distance).toFixed(6),
    lon: +(avgLon + Math.sin(angle) * distance).toFixed(6),
    puissance_kva: randomInt(50, 500),
    tension_kv: pickRandom(['0.4', '5.5', '20', '60']),
    etat: pickRandom(['Actif', 'Actif', 'Actif', 'En maintenance', 'Actif']),
  }
})

const seasonalFactors = [0.92, 0.87, 0.95, 0.90, 1.00, 1.12, 1.22, 1.25, 1.10, 1.02, 0.93, 0.88]

function monthOffsetToDate(offset) {
  let m = HIST_START_M + offset
  let y = HIST_START_Y
  while (m > 11) { m -= 12; y += 1 }
  return { year: y, month: m }
}

function seasonalConsumption(base, month) {
  return Math.round(base * seasonalFactors[month] * (0.92 + Math.random() * 0.16))
}

const historyByClient = {}
const clientStartOffsets = []

for (const c of clients) {
  // Balanced start: uniform distribution across the 41 months
  const startOffset = Math.floor(Math.random() * TOTAL_HIST_MONTHS)
  clientStartOffsets.push(startOffset)
  const entries = []
  let index = 1000 + randomInt(0, 500)

  for (let off = startOffset; off < TOTAL_HIST_MONTHS; off++) {
    const { year: y, month: m } = monthOffsetToDate(off)
    const cons = seasonalConsumption(c.consommation, m)
    const nb_jour = 28 + Math.floor(Math.random() * 4)
    const prevMonth = m === 0 ? 11 : m - 1
    const prevYear = m === 0 ? y - 1 : y
    index += randomInt(0, 20)

    entries.push({
      date_releve_precedent: `${prevYear}-${String(prevMonth + 1).padStart(2, '0')}-01`,
      date_releve_courant: `${y}-${String(m + 1).padStart(2, '0')}-28`,
      consommation: cons,
      index_precedent: index,
      index_courant: index + cons,
      nb_jour,
      mois: m + 1,
      annee: y,
      numero_facture: `F-${c.id}-${String(m + 1).padStart(2, '0')}${String(y).slice(2)}`,
    })
    index += cons
  }
  historyByClient[c.id] = entries
}

const anomalies = [
  { client_id: 1001, client_nom: clients[0].nom, mois: 2, annee: 2023, anomaly_type: 'Surconsommation', severity: 'Critique', anomaly_score: 0.94, description: 'Consommation au-dessus de 3 écarts-types pour un client Domestique en février.', detected_at: '2023-03-05T09:15:00' },
  { client_id: 1003, client_nom: clients[2].nom, mois: 5, annee: 2023, anomaly_type: 'Surconsommation', severity: 'Élevée', anomaly_score: 0.83, description: 'Forte augmentation pour un Patente en mai (3500+ kWh).', detected_at: '2023-06-02T10:30:00' },
  { client_id: 1014, client_nom: clients[13].nom, mois: 8, annee: 2023, anomaly_type: 'Sous-consommation', severity: 'Moyenne', anomaly_score: 0.62, description: 'Consommation Domestique inhabituellement basse. Possible absence prolongée.', detected_at: '2023-09-05T14:00:00' },
  { client_id: 1007, client_nom: clients[6].nom, mois: 11, annee: 2023, anomaly_type: 'Changement_brutal', severity: 'Moyenne', anomaly_score: 0.56, description: 'Variation soudaine pour un client Eclairage Privée entre octobre et novembre.', detected_at: '2023-12-01T09:45:00' },
  { client_id: 1020, client_nom: clients[19].nom, mois: 2, annee: 2024, anomaly_type: 'Surconsommation', severity: 'Faible', anomaly_score: 0.44, description: 'Légère augmentation au-delà du seuil attendu pour un Force Motrice.', detected_at: '2024-03-10T11:30:00' },
  { client_id: 1009, client_nom: clients[8].nom, mois: 5, annee: 2024, anomaly_type: 'Sous-consommation', severity: 'Faible', anomaly_score: 0.33, description: 'Baisse modérée par rapport à l\'hiver précédent pour un Eclairage Administratif.', detected_at: '2024-06-12T16:00:00' },
  { client_id: 1011, client_nom: clients[10].nom, mois: 8, annee: 2024, anomaly_type: 'Changement_brutal', severity: 'Élevée', anomaly_score: 0.75, description: 'Pic soudain de consommation Force Motrice en août.', detected_at: '2024-09-01T07:20:00' },
  { client_id: 1004, client_nom: clients[3].nom, mois: 11, annee: 2024, anomaly_type: 'Surconsommation', severity: 'Critique', anomaly_score: 0.89, description: 'Consommation hivernale excessive Eclairage Public (18000+ kWh).', detected_at: '2024-12-05T13:10:00' },
  { client_id: 1008, client_nom: clients[7].nom, mois: 2, annee: 2025, anomaly_type: 'Changement_brutal', severity: 'Moyenne', anomaly_score: 0.53, description: 'Fluctuation atypique de consommation Patente en février.', detected_at: '2025-03-08T10:00:00' },
  { client_id: 1002, client_nom: clients[1].nom, mois: 5, annee: 2025, anomaly_type: 'Sous-consommation', severity: 'Faible', anomaly_score: 0.28, description: 'Légère baisse printanière dans les limites acceptables.', detected_at: '2025-06-03T09:30:00' },
  { client_id: 1018, client_nom: clients[17].nom, mois: 8, annee: 2025, anomaly_type: 'Surconsommation', severity: 'Élevée', anomaly_score: 0.79, description: 'Augmentation estivale Eclairage Administratif au-dessus du seuil.', detected_at: '2025-09-10T15:45:00' },
  { client_id: 1013, client_nom: clients[12].nom, mois: 11, annee: 2025, anomaly_type: 'Surconsommation', severity: 'Moyenne', anomaly_score: 0.52, description: 'Hiver rigoureux: consommation de chauffage plus élevée que prévu.', detected_at: '2025-12-10T08:00:00' },
  { client_id: 1005, client_nom: clients[4].nom, mois: 1, annee: 2026, anomaly_type: 'Surconsommation', severity: 'Élevée', anomaly_score: 0.77, description: 'Client Domestique en forte hausse hivernale.', detected_at: '2026-02-05T11:00:00' },
  { client_id: 1019, client_nom: clients[18].nom, mois: 2, annee: 2026, anomaly_type: 'Sous-consommation', severity: 'Faible', anomaly_score: 0.31, description: 'Baisse légère pour un Patente en février.', detected_at: '2026-03-05T08:15:00' },
  { client_id: 1032, client_nom: clients[31].nom, mois: 4, annee: 2026, anomaly_type: 'Surconsommation', severity: 'Moyenne', anomaly_score: 0.48, description: 'Consommation Domestique légèrement au-dessus de la moyenne en avril.', detected_at: '2026-05-05T14:30:00' },
]

const featureImportanceTemplates = [
  { label: 'Température moyenne', percentage: 32, direction: 'positive', correlation: 0.78, explanation: 'Chaque degré au-dessus de 25°C augmente la consommation de 3% (climatisation, ventilation).' },
  { label: 'Type de tarif', percentage: 25, direction: 'positive', correlation: 0.71, explanation: 'Les clients Force Motrice et Eclairage Public consomment 15x plus que les Domestiques.' },
  { label: 'Saison', percentage: 18, direction: 'positive', correlation: 0.65, explanation: 'L\'été (juillet-août) montre un pic de consommation de 25% par rapport au printemps.' },
  { label: 'Type de journée', percentage: 10, direction: 'negative', correlation: -0.32, explanation: 'Les week-ends et jours fériés baissent la consommation des tarifs Patente et Administratif de 20%.' },
  { label: 'Nombre de jours de facturation', percentage: 6, direction: 'positive', correlation: 0.25, explanation: 'Les périodes plus longues (31 jours vs 28) augmentent mécaniquement la consommation.' },
  { label: 'Humidité relative', percentage: 5, direction: 'positive', correlation: 0.20, explanation: 'L\'humidité élevée combinée à la chaleur augmente l\'usage de la climatisation.' },
  { label: 'Coefficient tarifaire', percentage: 3, direction: 'positive', correlation: 0.15, explanation: 'Les coefficients élevés sont associés à des consommations plus importantes.' },
  { label: 'Précipitations', percentage: 1, direction: 'negative', correlation: -0.07, explanation: 'Impact marginal: les jours de pluie réduisent légèrement certaines activités économiques.' },
]

// ============================================================
// Forecasting Engine — 3 niveaux cohérents (bottom-up)
// ============================================================

function pad2(n) { return String(n).padStart(2, '0') }

function forecastDate(offset) {
  const m = (PRED_START_M + offset) % 12
  const y = PRED_START_Y + Math.floor((PRED_START_M + offset) / 12)
  return `${y}-${pad2(m + 1)}-01`
}

function computeRollingMean(clientId) {
  const hist = historyByClient[clientId]
  if (!hist || hist.length === 0) return 0
  return hist.reduce((s, h) => s + h.consommation, 0) / hist.length
}

function computeRecentTrend(clientId) {
  const hist = historyByClient[clientId]
  if (!hist || hist.length < 3) return 0
  const recent = hist.slice(-3)
  const slopes = []
  for (let i = 1; i < recent.length; i++) {
    slopes.push(recent[i].consommation - recent[i - 1].consommation)
  }
  return slopes.reduce((s, v) => s + v, 0) / slopes.length
}

function getLastConsumption(clientId) {
  const hist = historyByClient[clientId]
  return hist && hist.length > 0 ? hist[hist.length - 1].consommation : 0
}

function predictClient(clientId, months) {
  const rollingMean = computeRollingMean(clientId)
  const trend = computeRecentTrend(clientId)
  const lastVal = getLastConsumption(clientId)
  const base = rollingMean > 0 ? rollingMean : lastVal
  const annualGrowth = 0.018
  const monthlyGrowth = annualGrowth / 12
  const client = clients.find(c => c.id === clientId)
  const tariff = client?.type_tarif || 'Domestique'
  const volatilityMap = {
    'Domestique': 0.08, 'Patente': 0.06, 'Force Motrice': 0.05,
    'Eclairage Privée': 0.10, 'Eclairage Administratif': 0.06, 'Eclairage Public': 0.04,
  }
  const volatility = volatilityMap[tariff] || 0.08
  const lowerBound = []
  const upperBound = []
  const predictions = []
  const residualStd = base * 0.10

  for (let i = 0; i < months; i++) {
    const futureMonth = (PRED_START_M + i) % 12
    const seasonalFactor = seasonalFactors[futureMonth]
    const growthFactor = 1 + monthlyGrowth * (i + 1)
    const trendFactor = 1 + (trend / Math.max(base, 1)) * Math.min(i, 3) * 0.3
    const noise = 1 + (Math.random() - 0.5) * 2 * volatility
    const val = Math.round(base * seasonalFactor * growthFactor * trendFactor * noise)
    const ci = 1.645 * residualStd * (1 + i * 0.02)
    predictions.push(val)
    lowerBound.push(Math.max(0, Math.round(val - ci)))
    upperBound.push(Math.round(val + ci))
  }
  return { predictions, lowerBound, upperBound }
}

function predictNeighborhood(neighborhoodName, months) {
  const hoodClients = clients.filter(c => c.neighborhood === neighborhoodName)
  const aggregated = Array(months).fill(0)
  const lowerBounds = Array(months).fill(0)
  const upperBounds = Array(months).fill(0)
  for (const c of hoodClients) {
    const result = predictClient(c.id, months)
    for (let i = 0; i < months; i++) {
      aggregated[i] += result.predictions[i]
      lowerBounds[i] += result.lowerBound[i]
      upperBounds[i] += result.upperBound[i]
    }
  }
  return { predictions: aggregated, lowerBound: lowerBounds, upperBound: upperBounds }
}

function predictGlobal(months) {
  const aggregated = Array(months).fill(0)
  const lowerBounds = Array(months).fill(0)
  const upperBounds = Array(months).fill(0)
  for (const c of clients) {
    const result = predictClient(c.id, months)
    for (let i = 0; i < months; i++) {
      aggregated[i] += result.predictions[i]
      lowerBounds[i] += result.lowerBound[i]
      upperBounds[i] += result.upperBound[i]
    }
  }
  return { predictions: aggregated, lowerBound: lowerBounds, upperBound: upperBounds }
}

// Pre-compute client forecasts (cached for performance in mock responses)
const clientForecastCache = {}
const totalMonthlyConsumption = clients.reduce((s, c) => s + c.consommation, 0)

function computeHistoricalMonthlyValues() {
  const monthTotals = {}
  for (const c of clients) {
    const hist = historyByClient[c.id]
    if (!hist) continue
    for (const h of hist) {
      const key = `${h.annee}-${String(h.mois).padStart(2, '0')}`
      monthTotals[key] = (monthTotals[key] || 0) + h.consommation
    }
  }
  const last12 = Object.entries(monthTotals).sort().slice(-12)
  return last12.map(([key, total]) => {
    return { date: key + '-01', consommation_totale: total }
  })
}

const historicalMonthlyValues = computeHistoricalMonthlyValues()

const monthlyTrendFromHistory = historicalMonthlyValues.map(h => ({
  month: new Date(h.date).toLocaleDateString('fr-FR', { month: 'short' }),
  consumption: h.consommation_totale,
}))

const globalForecast12 = predictGlobal(12)
const forecastGlobalPredictions = globalForecast12.predictions

const predictedMonthlyDated = forecastGlobalPredictions.map((v, i) => {
  return { date: forecastDate(i), value: v }
})

const allModelsPerformance = {
  RandomForest: { MAE: 45230, RMSE: 58700, R2: 0.85 },
  GradientBoosting: { MAE: 38900, RMSE: 51200, R2: 0.89 },
  XGBoost: { MAE: 35600, RMSE: 47800, R2: 0.92 },
  LightGBM: { MAE: 34100, RMSE: 46200, R2: 0.93 },
  SARIMAX: { MAE: 52300, RMSE: 68100, R2: 0.76 },
  ETS: { MAE: 58900, RMSE: 75200, R2: 0.70 },
}

const trainingHistory = [
  { training_date: '2026-07-20T10:30:00', best_model: 'LightGBM', best_metrics: { MAE: 34100, R2: 0.93 }, duration_seconds: 445 },
  { training_date: '2026-07-15T14:00:00', best_model: 'LightGBM', best_metrics: { MAE: 34800, R2: 0.925 }, duration_seconds: 432 },
  { training_date: '2026-07-10T09:15:00', best_model: 'LightGBM', best_metrics: { MAE: 35200, R2: 0.92 }, duration_seconds: 438 },
  { training_date: '2026-07-05T11:45:00', best_model: 'XGBoost', best_metrics: { MAE: 36100, R2: 0.915 }, duration_seconds: 389 },
  { training_date: '2026-06-28T08:00:00', best_model: 'XGBoost', best_metrics: { MAE: 37500, R2: 0.90 }, duration_seconds: 405 },
  { training_date: '2026-06-20T16:30:00', best_model: 'GradientBoosting', best_metrics: { MAE: 39500, R2: 0.88 }, duration_seconds: 365 },
]

// Pre-compute neighborhood forecasts
const neighborhoodForecastCache = {}
for (const h of neighborhoodsGeo) {
  if (clients.some(c => c.neighborhood === h.name)) {
    neighborhoodForecastCache[h.name] = predictNeighborhood(h.name, 12)
  }
}

const mockStore = {
  'GET /dashboard/stats': {
    total_consumption_kwh: totalMonthlyConsumption,
    unique_clients: clients.length,
    total_anomalies: anomalies.length,
    avg_consumption_kwh: +(totalMonthlyConsumption / clients.length).toFixed(2),
    monthly_trend: monthlyTrendFromHistory,
    top_consuming_neighborhoods: neighborhoodsData.filter(n => n.client_count > 0).sort((a, b) => b.total_consumption - a.total_consumption).slice(0, 10).map(n => ({ name: n.name, consumption: n.total_consumption })),
  },
  'GET /dashboard/neighborhoods': neighborhoodsData,
  'GET /dashboard/substations': substations,
  'GET /dashboard/anomalies': anomalies,
  'GET /dashboard/map': { clients },
  'GET /admin/data-status': { is_outdated: false },
  'GET /forecast/all-neighborhoods': Object.fromEntries(Object.entries(neighborhoodForecastCache).filter(([_, v]) => v.predictions.some(p => p > 0)).map(([name, f]) => {
    return [name, {
      total_predicted: f.predictions.reduce((a, b) => a + b, 0),
      evolution_pct: +((f.predictions[f.predictions.length - 1] / f.predictions[0] - 1) * 100).toFixed(1),
      predictions: f.predictions.map(v => ({ value: v })),
      lower_bound: f.lowerBound,
      upper_bound: f.upperBound,
    }]
  })),
  'GET /forecast/models': {
    trained: true,
    best_model: 'LightGBM',
    all_models_performance: allModelsPerformance,
    best_metrics: { MAE: 34100, RMSE: 46200, R2: 0.93 },
  },
  'GET /timeseries/analysis': {
    monthly_series: historicalMonthlyValues,
    adf_test: { p_value: 0.028, statistic: -3.62, is_stationary: true },
    acf: [0.82, 0.68, 0.55, 0.42, 0.30, 0.18, 0.10, 0.03, -0.04, -0.10, -0.14, -0.18, -0.12, -0.06, 0.01, 0.07, 0.12, 0.10, 0.06, 0.02],
    pacf: [0.82, 0.25, 0.12, 0.06, 0.02, -0.03, -0.06, -0.04, 0.00, 0.03, -0.02, -0.08, 0.04, 0.01, -0.04, 0.05, 0.07, 0.02, -0.02, 0.01],
    suggested_order: { p: 2, d: 1, q: 1, P: 1, D: 1, Q: 1, s: 12 },
  },
  'GET /forecast/ts-forecast': {
    sarimax_forecast: forecastGlobalPredictions.map(v => v * (0.98 + Math.random() * 0.04)),
    ets_forecast: forecastGlobalPredictions.map(v => v * (0.97 + Math.random() * 0.06)),
    historical_monthly: historicalMonthlyValues.map(h => ({ date: h.date, value: h.consommation_totale })),
  },
  'GET /training/status': {
    trained: true,
    best_model: 'LightGBM',
    all_models_performance: allModelsPerformance,
    best_metrics: { MAE: 34100, RMSE: 46200, R2: 0.93 },
  },
  'GET /training/continuous-learning/status': {
    total_retrains: 6,
    last_training_date: '2026-07-20T10:30:00',
    auto_retrain_enabled: true,
    performance_trend: 'improving',
  },
}

function getMock(config) {
  const url = config.url.split('?')[0]
  const key = `${config.method.toUpperCase()} ${url}`
  const data = mockStore[key]
  if (data !== undefined) return data

  if (url === '/training/history') return { history: trainingHistory }
  if (url === '/pipeline/history') return []

  if (url.startsWith('/dashboard/client/') && url.endsWith('/history')) {
    const id = url.match(/\/dashboard\/client\/(\d+)\/history/)?.[1]
    return id ? (historyByClient[+id] || []) : []
  }

  if (url.startsWith('/clients/') && url.endsWith('/feature-importance')) {
    const id = url.match(/\/clients\/(\d+)\/feature-importance/)?.[1]
    if (!id) return undefined
    const client = clients.find(c => c.id === +id)
    const tariffFeatures = {
      'Domestique': { label: 'Température moyenne', pct: 35, dir: 'positive', corr: 0.82 },
      'Patente': { label: 'Jours ouvrables', pct: 30, dir: 'positive', corr: 0.75 },
      'Force Motrice': { label: 'Volume de production', pct: 38, dir: 'positive', corr: 0.85 },
      'Eclairage Privée': { label: 'Saison estivale', pct: 28, dir: 'positive', corr: 0.70 },
      'Eclairage Administratif': { label: 'Jours ouvrés', pct: 32, dir: 'positive', corr: 0.78 },
      'Eclairage Public': { label: 'Durée d\'éclairage', pct: 40, dir: 'positive', corr: 0.88 },
    }
    const tf = tariffFeatures[client?.type_tarif] || tariffFeatures['Domestique']
    return {
      features: featureImportanceTemplates.map((f, idx) => {
        const orderFactor = 1 - idx * 0.03
        return {
          ...f,
          percentage: idx === 0 ? tf.pct : Math.round(f.percentage * orderFactor * (0.85 + Math.random() * 0.3)),
          correlation: +(f.correlation * (0.9 + Math.random() * 0.2)).toFixed(2),
        }
      }).sort((a, b) => b.percentage - a.percentage),
      model_r2: +(0.92 + Math.random() * 0.05).toFixed(3),
      samples_count: 48,
      total_features_used: featureImportanceTemplates.length,
      direction_summary: {
        augmentation: [
          { label: tf.label, percentage: tf.pct, correlation: tf.corr, explanation: 'Principal facteur influençant la consommation de ce type de tarif.' },
          { label: 'Saison', percentage: 22, correlation: 0.65, explanation: 'L\'été (juillet-août) montre un pic de consommation de 25%.' },
          { label: 'Type de tarif', percentage: 18, correlation: 0.60, explanation: 'Le type de tarif détermine le profil de consommation de base.' },
        ],
        diminution: [
          { label: 'Type de journée', percentage: 8, correlation: -0.32, explanation: 'Les week-ends et jours fériés baissent la consommation.' },
          { label: 'Précipitations', percentage: 3, correlation: -0.12, explanation: 'Impact marginal: les jours de pluie réduisent légèrement certaines activités.' },
        ],
      },
    }
  }

  if (url === '/dashboard/predictions') {
    return { all_predictions_series: predictedMonthlyDated, best_model: 'LightGBM', best_metrics: { MAE: 34100, RMSE: 46200, R2: 0.93 } }
  }

  if (url === '/dashboard/data-exploration') {
    const totalRows = clients.length * 12
    return {
      total_rows: totalRows,
      unique_clients: clients.length,
      date_min: `${CY - 2}-01-01`,
      date_max: `2026-04-01`,
      consumption_stats: {
        mean: +(totalMonthlyConsumption / clients.length).toFixed(2),
        median: 450, std: 120, min: 80, max: 18000, q25: 250, q75: 1200, count: totalRows,
      },
      missing_values: { police: 0, agence: 0, coefficient: 45, longitude: 12, latitude: 12, type_tarif: 0, neighbourhood: 8 },
      client_distribution: clients.slice(0, 50).map(c => ({ client_nom: c.nom, client_id: c.id, total_consumption: c.consommation * 12 })),
      columns: ['client_id', 'client_nom', 'date_releve', 'consommation', 'index_precedent', 'index_courant', 'nb_jour', 'mois', 'annee', 'type_tarif', 'police', 'agence', 'coefficient', 'neighbourhood', 'latitude', 'longitude'],
    }
  }

  return undefined
}

function getMockPost(config) {
  if (config.url === '/forecast/global') {
    return {
      global_predictions: forecastGlobalPredictions,
      all_dated_predictions: predictedMonthlyDated,
      lower_bound: globalForecast12.lowerBound,
      upper_bound: globalForecast12.upperBound,
      best_model: 'LightGBM',
      best_metrics: { MAE: 34100, RMSE: 46200, R2: 0.93 },
    }
  }

  if (config.url.startsWith('/forecast/neighborhood/')) {
    const name = decodeURIComponent(config.url.replace('/forecast/neighborhood/', ''))
    const cached = neighborhoodForecastCache[name]
    if (cached) {
      const predictions = cached.predictions.map((v, i) => ({
        date: forecastDate(i),
        value: v,
      }))
      return {
        predictions,
        all_predictions: predictions,
        lower_bound: cached.lowerBound,
        upper_bound: cached.upperBound,
        model_used: 'LightGBM',
        metrics: { MAE: Math.round(cached.predictions[0] * 0.08), RMSE: Math.round(cached.predictions[0] * 0.11), R2: 0.92 },
      }
    }
    return { predictions: [], all_predictions: [], model_used: 'LightGBM', metrics: { MAE: 0, RMSE: 0, R2: 0 } }
  }

  if (config.url.startsWith('/forecast/client/')) {
    const id = config.url.match(/\/forecast\/client\/(\d+)/)?.[1]
    const client = clients.find(c => c.id === +id)
    if (!client) return { all_predictions_series: [], client_predictions_series: [], best_model: 'LightGBM', best_metrics: { MAE: 0, RMSE: 0 } }

    const result = predictClient(client.id, 6)
    const datedSeries = result.predictions.map((v, i) => ({
      date: forecastDate(i),
      valeur: v,
    }))
    const rollingMean = computeRollingMean(client.id)
    const mae = Math.round(rollingMean * 0.06 * 10) / 10
    const rmse = Math.round(rollingMean * 0.08 * 10) / 10
    return {
      all_predictions_series: datedSeries,
      client_predictions_series: datedSeries,
      lower_bound: result.lowerBound,
      upper_bound: result.upperBound,
      best_model: 'XGBoost',
      best_metrics: { MAE: mae, RMSE: rmse },
    }
  }

  if (config.url === '/pipeline/run') return { pipeline_id: 'mock-' + Date.now() }

  if (config.url.startsWith('/pipeline/') && config.url.endsWith('/status')) {
    return { status: 'completed', duration_seconds: 85, best_model: 'LightGBM' }
  }

  if (config.url === '/training/train') {
    return { best_model: 'LightGBM', best_metrics: { MAE: 33800, RMSE: 45900, R2: 0.935 } }
  }

  if (config.url === '/training/continuous-learning/check') {
    return { should_retrain: false, reason: 'Le modèle est performant (MAE=33800, R²=0.935). Aucun réentraînement nécessaire.', status: { total_retrains: 6, last_training_date: '2026-07-20T10:30:00', auto_retrain_enabled: true, performance_trend: 'improving' } }
  }

  if (config.url === '/training/continuous-learning/configure') return { success: true }
  if (config.url === '/training/retrain') {
    return { best_model: 'LightGBM', best_metrics: { MAE: 33600, RMSE: 45600, R2: 0.937 } }
  }

  return undefined
}

export function getMockResponse(config) {
  try {
    if (config.method === 'get') {
      const result = getMock(config)
      if (result !== undefined) return result
    }
    if (config.method === 'post') {
      const result = getMockPost(config)
      if (result !== undefined) return result
    }
    return undefined
  } catch {
    return undefined
  }
}
