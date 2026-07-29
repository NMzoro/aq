/**
 * Logique tarifaire replicant les triggers MySQL trg_details_facture_insert/update.
 * Calcule la TVA, le libellé, le prix TTC et le montant selon le type de tarif
 * et la consommation (quantité).
 */

function getTVA() {
  return 20
}

const TARIFS_DOMESTIQUE_PRIVE = [
  { min: 0,   max: 100,  libelle: 'CONSOMMATION TRANCHE PROGRESSIVE 1', prix: 0.9010 },
  { min: 101, max: 150,  libelle: 'CONSOMMATION TRANCHE PROGRESSIVE 2', prix: 1.0732 },
  { min: 151, max: 210,  libelle: 'CONSOMMATION TRANCHE SELECTIVE 1',   prix: 1.0732 },
  { min: 211, max: 310,  libelle: 'CONSOMMATION TRANCHE SELECTIVE 2',   prix: 1.1676 },
  { min: 311, max: 510,  libelle: 'CONSOMMATION TRANCHE SELECTIVE 3',   prix: 1.3817 },
  { min: 511, max: Infinity, libelle: 'CONSOMMATION TRANCHE SUPERIEURE', prix: 1.5958 },
]

const TARIFS_FORCE_MOTRICE = [
  { min: 0,   max: 100,  libelle: 'CONSOMMATION TRANCHE PROGRESSIVE 1', prix: 1.3639 },
  { min: 101, max: 500,  libelle: 'CONSOMMATION TRANCHE PROGRESSIVE 2', prix: 1.4663 },
  { min: 501, max: Infinity, libelle: 'CONSOMMATION TRANCHE SUPERIEURE', prix: 1.6758 },
]

const TARIFS_PATENTE = [
  { min: 0,   max: 150,  libelle: 'CONSOMMATION TRANCHE PROGRESSIVE 1', prix: 1.5146 },
  { min: 151, max: Infinity, libelle: 'CONSOMMATION TRANCHE PROGRESSIVE 2', prix: 1.7090 },
]

function findTranche(quantite, tranches) {
  for (const t of tranches) {
    if (quantite >= t.min && quantite <= t.max) {
      return { libelle: t.libelle, prix_ttc: t.prix }
    }
  }
  return { libelle: '', prix_ttc: 0 }
}

/**
 * Calcule le détail tarifaire pour une ligne de consommation.
 * @param {string} typeTarif - Le type de tarif du client
 * @param {number} quantite - La consommation en kWh
 * @param {string} dateRelevePrecedent - Date du relevé précédent (YYYY-MM-DD)
 * @param {string} dateReleveCourant - Date du relevé courant (YYYY-MM-DD)
 * @returns {{ tva: number, libelle: string, prix_ttc: number, montant: number }}
 */
export function calculerTarification(typeTarif, quantite, dateRelevePrecedent, dateReleveCourant, coefficient = 1) {
  const adjustedQuantite = (quantite ?? 0) * coefficient
  const tva = getTVA(dateRelevePrecedent, dateReleveCourant)

  if (adjustedQuantite == null || adjustedQuantite <= 0) {
    return { tva, libelle: '', prix_ttc: 0, montant: 0, montant_final: 26.55 }
  }

  const normalizedType = (typeTarif || '').toUpperCase().replace(/\s+/g, '_')
  let libelle = ''
  let prix_ttc = 0

  if (normalizedType === 'DOMESTIQUE' || normalizedType === 'ECLAIRAGE_PRIVE') {
    const tranche = findTranche(adjustedQuantite, TARIFS_DOMESTIQUE_PRIVE)
    libelle = tranche.libelle
    prix_ttc = tranche.prix_ttc
  } else if (normalizedType === 'ECLAIRAGE_ADMINISTRATIF') {
    libelle = 'CONSOMMATION TRANCHE UNIQUE'
    prix_ttc = 1.6452
  } else if (normalizedType === 'ECLAIRAGE_PUBLIC') {
    libelle = 'CONSOMMATION TRANCHE UNIQUE'
    prix_ttc = 1.3558
  } else if (normalizedType === 'FORCE_MOTRICE' || normalizedType === 'FORCE_MATRICE') {
    const tranche = findTranche(adjustedQuantite, TARIFS_FORCE_MOTRICE)
    libelle = tranche.libelle
    prix_ttc = tranche.prix_ttc
  } else if (normalizedType === 'PATENTE') {
    const tranche = findTranche(adjustedQuantite, TARIFS_PATENTE)
    libelle = tranche.libelle
    prix_ttc = tranche.prix_ttc
  } else {
    return { tva, libelle: 'CONSOMMATION TRANCHE UNIQUE', prix_ttc: 0, montant: 0, montant_final: 26.55 }
  }

  const montant = parseFloat((adjustedQuantite * prix_ttc).toFixed(2))
  const montant_final = parseFloat((montant + 26.55).toFixed(2))
  return { tva, libelle, prix_ttc, montant, montant_final }
}

/**
 * Formate un nombre en format MON (dirhams marocains).
 */
export function formatMAD(value) {
  return value.toFixed(2) + ' DH'
}
