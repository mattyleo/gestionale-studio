// src/lib/f24-telematico.ts
// Generatore Tracciato Record Ministeriale F24 Telematico (F24A0 — Entratel / Fisconline / Desktop Telematico)
// Specifiche Agenzia delle Entrate: record a lunghezza fissa di 1.900 byte ASCII (pos 1..1897 dati/filler, pos 1898 'A', pos 1899-1900 CRLF).

import sediInpsData from '@/data/sedi-inps.json'

export interface F24Contribuente {
  codiceFiscale: string
  denominazione: string
  comune: string
  provincia: string
  codiceCatastale: string
  codiceRegioneF24: string
  iban: string
  dataVersamento: string // YYYY-MM-DD
  cfIntermediario?: string
  tipoFornitore?: string // '01' contribuente, '10' intermediario/commercialista
}

export interface F24RigaErario {
  id: string
  codiceTributo: string
  rateazione: string
  anno: string
  debito: string
  credito: string
}

export interface F24RigaInps {
  id: string
  codiceSede: string
  causale: string
  matricola: string
  periodoDa: string // MM/AAAA
  periodoA: string // MM/AAAA
  debito: string
  credito: string
}

export interface F24RigaRegioni {
  id: string
  codiceRegione: string
  codiceTributo: string
  rateazione: string
  anno: string
  debito: string
  credito: string
}

export interface F24RigaImu {
  id: string
  codiceEnte: string
  codiceTributo: string
  ravv: boolean
  acc: boolean
  saldo: boolean
  numImmobili: string
  anno: string
  debito: string
  credito: string
}

export interface F24RigaInail {
  id: string
  codiceSede: string
  posizione: string
  numeroRif: string
  causale: string
  debito: string
  credito: string
}

export interface F24Input {
  contribuente: F24Contribuente
  erario: F24RigaErario[]
  inps: F24RigaInps[]
  regioni: F24RigaRegioni[]
  imu: F24RigaImu[]
  inail: F24RigaInail[]
}

export interface F24ValidazioneResult {
  valido: boolean
  errori: string[]
  avvisi: string[]
  saldoFinale: number
  totaleDebiti: number
  totaleCrediti: number
}

export interface F24TracciatoResult {
  contenuto: string
  nomeFile: string
  numeroRecord: number
  dimensioneByte: number
  multiplo1900: boolean
  righeValide: {
    erario: number
    inps: number
    regioni: number
    imu: number
    inail: number
  }
  avvisi: string[]
}

const SEDI_INPS_SET = new Set((sediInpsData as Array<{ codice: string }>).map((s) => s.codice))

export function r2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100
}

/**
 * Converte qualunque testo in ASCII 7-bit pulito ammesso dai tracciati AdE (maiuscolo, senza accenti/simboli illegali).
 */
export function normalizzaAsciiF24(input: string): string {
  return (input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9 .,'/&-]/g, ' ')
}

function padAlpha(val: string, len: number): string {
  return normalizzaAsciiF24(val).slice(0, len).padEnd(len, ' ')
}

function padNum(val: string | number, len: number): string {
  const digits = String(val ?? '').replace(/\D/g, '')
  return digits.slice(-len).padStart(len, '0')
}

function padCents(val: number, len = 15): string {
  const cents = Math.round(Math.max(0, val) * 100)
  return String(cents).slice(-len).padStart(len, '0')
}

function formatPeriodoMMAAAA(p: string): string {
  const digits = (p || '').replace(/\D/g, '')
  if (digits.length === 6) return digits
  return padNum(digits, 6)
}

function formatDataGGMMAAAA(isoDate: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((isoDate || '').trim())
  if (!m) return '00000000'
  return `${m[3]}${m[2]}${m[1]}`
}

/**
 * Costruisce un record fisso di esattamente 1.900 byte:
 * pos 1..1897 (1897 byte dati/spazi) + pos 1898 ('A') + pos 1899..1900 ('\r\n').
 */
function chiudiRecord1900(body: string): string {
  const ascii = normalizzaAsciiF24(body)
  const padded = ascii.slice(0, 1897).padEnd(1897, ' ')
  return `${padded}A\r\n`
}

/**
 * Inserisce un campo in una posizione 1-based dentro un buffer di 1897 caratteri.
 */
function setPos(buf: string[], pos1Based: number, value: string): void {
  const start = pos1Based - 1
  for (let i = 0; i < value.length && start + i < buf.length; i++) {
    buf[start + i] = value[i]
  }
}

export function validaDelegaF24(input: F24Input): F24ValidazioneResult {
  const errori: string[] = []
  const avvisi: string[] = []

  const cf = (input.contribuente.codiceFiscale || '').trim().toUpperCase()
  if (!cf || (cf.length !== 11 && cf.length !== 16)) {
    errori.push('Codice Fiscale contribuente mancante o lunghezza non valida (deve essere 11 o 16 caratteri).')
  }
  if (!input.contribuente.denominazione?.trim()) {
    errori.push('Ragione Sociale / Cognome e Nome del contribuente obbligatori.')
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.contribuente.dataVersamento || '')) {
    errori.push('Data di versamento/addebito non valida (formato AAAA-MM-GG).')
  }

  const activeErario = input.erario.filter((x) => (parseFloat(x.debito) || 0) + (parseFloat(x.credito) || 0) > 0)
  const activeInps = input.inps.filter((x) => (parseFloat(x.debito) || 0) + (parseFloat(x.credito) || 0) > 0)
  const activeRegioni = input.regioni.filter((x) => (parseFloat(x.debito) || 0) + (parseFloat(x.credito) || 0) > 0)
  const activeImu = input.imu.filter((x) => (parseFloat(x.debito) || 0) + (parseFloat(x.credito) || 0) > 0)
  const activeInail = input.inail.filter((x) => (parseFloat(x.debito) || 0) + (parseFloat(x.credito) || 0) > 0)

  const totRighe = activeErario.length + activeInps.length + activeRegioni.length + activeImu.length + activeInail.length
  if (totRighe === 0) {
    errori.push('Inserisci almeno un rigo con importo a debito o a credito maggiore di zero.')
  }

  const sumArr = (arr: Array<{ debito: string; credito: string }>) => ({
    deb: r2(arr.reduce((s, x) => s + (parseFloat(x.debito) || 0), 0)),
    cred: r2(arr.reduce((s, x) => s + (parseFloat(x.credito) || 0), 0)),
  })

  const sE = sumArr(activeErario)
  const sI = sumArr(activeInps)
  const sR = sumArr(activeRegioni)
  const sM = sumArr(activeImu)
  const sA = sumArr(activeInail)

  const totaleDebiti = r2(sE.deb + sI.deb + sR.deb + sM.deb + sA.deb)
  const totaleCrediti = r2(sE.cred + sI.cred + sR.cred + sM.cred + sA.cred)
  const saldoFinale = r2(totaleDebiti - totaleCrediti)

  if (saldoFinale < 0) {
    errori.push(`Saldo finale F24 negativo (€ ${saldoFinale.toFixed(2)}): non ammesso dal sistema AdE.`)
  }

  const ibanClean = (input.contribuente.iban || '').replace(/\s+/g, '').toUpperCase()
  if (saldoFinale > 0) {
    if (!ibanClean) {
      errori.push('IBAN di addebito obbligatorio quando il saldo finale F24 è maggiore di € 0,00.')
    } else if (!/^IT\d{2}[A-Z]\d{22}$/.test(ibanClean)) {
      errori.push('Formato IBAN italiano non valido (attesi 27 caratteri: IT + 2 cifre + 1 lettera CIN + 22 cifre).')
    }
  } else if (saldoFinale === 0 && totRighe > 0) {
    avvisi.push('Delega a saldo zero (compensazione totale): invio obbligatorio tramite Entratel/Fisconline; IBAN non richiesto.')
  }

  // Controlli puntuali righe INPS
  activeInps.forEach((r, idx) => {
    const sede = (r.codiceSede || '').trim().padStart(4, '0')
    if (!r.codiceSede?.trim() || sede.length !== 4 || !/^\d{4}$/.test(sede)) {
      errori.push(`Sezione INPS rigo ${idx + 1}: Codice Sede INPS mancante o non a 4 cifre.`)
    } else if (!SEDI_INPS_SET.has(sede)) {
      avvisi.push(`Sezione INPS rigo ${idx + 1}: Codice Sede ${sede} non presente nella tabella AdE standard (verifica prima dell'invio).`)
    }
    if (!r.causale?.trim()) {
      errori.push(`Sezione INPS rigo ${idx + 1}: Causale contributo obbligatoria (es. DM10, CXX, AF, CF).`)
    }
    if (!r.matricola?.trim()) {
      errori.push(`Sezione INPS rigo ${idx + 1}: Matricola / Codice INPS obbligatorio.`)
    }
  })

  // Controlli puntuali righe Erario
  activeErario.forEach((r, idx) => {
    if (!r.codiceTributo?.trim()) errori.push(`Sezione Erario rigo ${idx + 1}: Codice tributo obbligatorio.`)
    if (!/^\d{4}$/.test((r.anno || '').trim())) errori.push(`Sezione Erario rigo ${idx + 1}: Anno di riferimento a 4 cifre obbligatorio.`)
  })

  // Controlli puntuali righe Regioni
  activeRegioni.forEach((r, idx) => {
    if (!r.codiceRegione?.trim()) errori.push(`Sezione Regioni rigo ${idx + 1}: Codice Regione F24 obbligatorio.`)
    if (!r.codiceTributo?.trim()) errori.push(`Sezione Regioni rigo ${idx + 1}: Codice tributo obbligatorio.`)
  })

  // Controlli puntuali righe IMU
  activeImu.forEach((r, idx) => {
    if (!r.codiceEnte?.trim()) errori.push(`Sezione IMU rigo ${idx + 1}: Codice Ente/Comune catastale obbligatorio.`)
    if (!r.codiceTributo?.trim()) errori.push(`Sezione IMU rigo ${idx + 1}: Codice tributo obbligatorio.`)
  })

  // Controlli puntuali righe INAIL
  activeInail.forEach((r, idx) => {
    if (!r.codiceSede?.trim()) errori.push(`Sezione INAIL rigo ${idx + 1}: Codice Sede INAIL obbligatorio.`)
    if (!r.posizione?.trim()) errori.push(`Sezione INAIL rigo ${idx + 1}: Numero posizione / Codice Ditta INAIL obbligatorio.`)
  })

  return {
    valido: errori.length === 0,
    errori,
    avvisi,
    saldoFinale,
    totaleDebiti,
    totaleCrediti,
  }
}

/**
 * Genera il file telematico F24 conforme alla struttura ministeriale A / M / V / Z a lunghezza fissa di 1.900 byte per record.
 */
export function generaTracciatoF24Ministeriale(input: F24Input): F24TracciatoResult {
  const val = validaDelegaF24(input)
  if (!val.valido) {
    throw new Error(val.errori.join(' '))
  }

  const activeErario = input.erario.filter((x) => (parseFloat(x.debito) || 0) + (parseFloat(x.credito) || 0) > 0)
  const activeInps = input.inps.filter((x) => (parseFloat(x.debito) || 0) + (parseFloat(x.credito) || 0) > 0)
  const activeRegioni = input.regioni.filter((x) => (parseFloat(x.debito) || 0) + (parseFloat(x.credito) || 0) > 0)
  const activeImu = input.imu.filter((x) => (parseFloat(x.debito) || 0) + (parseFloat(x.credito) || 0) > 0)
  const activeInail = input.inail.filter((x) => (parseFloat(x.debito) || 0) + (parseFloat(x.credito) || 0) > 0)

  const cfContribuente = padAlpha(input.contribuente.codiceFiscale.trim(), 16)
  const cfFornitore = padAlpha((input.contribuente.cfIntermediario || input.contribuente.codiceFiscale).trim(), 16)
  const tipoFornitore = padNum(input.contribuente.tipoFornitore || (input.contribuente.cfIntermediario ? '10' : '01'), 2)
  const dataGGMMAAAA = formatDataGGMMAAAA(input.contribuente.dataVersamento)
  const dataCompatta = (input.contribuente.dataVersamento || '').replace(/-/g, '')
  const ibanClean = val.saldoFinale > 0 ? (input.contribuente.iban || '').replace(/\s+/g, '').toUpperCase() : ''

  // Estrazione componenti IBAN italiano (IT + 2 check + 1 CIN + 5 ABI + 5 CAB + 12 CC = 27 char)
  const ibanPaese = ibanClean.slice(0, 2)
  const ibanCheck = ibanClean.slice(2, 4)
  const ibanCin = ibanClean.slice(4, 5)
  const ibanAbi = ibanClean.slice(5, 10)
  const ibanCab = ibanClean.slice(10, 15)
  const ibanCc = ibanClean.slice(15, 27)

  const records: string[] = []

  // ── 1. RECORD A (Testa Fornitura F24A0 — 1.900 byte) ────────────────────────
  {
    const buf = new Array(1897).fill(' ')
    setPos(buf, 1, 'A') // Tipo record
    setPos(buf, 16, 'F24A0') // Codice fornitura F24 telematico AdE
    setPos(buf, 21, tipoFornitore) // Tipo fornitore (01=Contribuente, 10=Intermediario)
    setPos(buf, 23, cfFornitore) // Codice Fiscale fornitore/intermediario
    setPos(buf, 520, '0001') // Progressivo invio nell'ambito della fornitura
    setPos(buf, 524, '0001') // Numero totale invii
    records.push(chiudiRecord1900(buf.join('')))
  }

  // ── 2. RECORD M (Contribuente / Delegante + IBAN + Saldo — 1.900 byte) ─────
  {
    const buf = new Array(1897).fill(' ')
    setPos(buf, 1, 'M') // Tipo record
    setPos(buf, 2, cfContribuente) // Codice Fiscale contribuente (16)
    setPos(buf, 18, padNum(1, 8)) // Progressivo delega (8)
    setPos(buf, 60, padAlpha(input.contribuente.denominazione, 55)) // Denominazione / Cognome Nome (55)
    setPos(buf, 140, padAlpha(input.contribuente.comune, 40)) // Comune domicilio fiscale (40)
    setPos(buf, 180, padAlpha(input.contribuente.provincia, 2)) // Provincia (2)
    setPos(buf, 210, dataGGMMAAAA) // Data versamento / addebito (GGMMAAAA)
    setPos(buf, 218, 'E') // Valuta Euro
    setPos(buf, 219, padCents(val.saldoFinale, 15)) // Saldo finale delega in centesimi
    if (ibanClean.length === 27) {
      setPos(buf, 240, padAlpha(ibanPaese, 2))
      setPos(buf, 242, padAlpha(ibanCheck, 2))
      setPos(buf, 244, padAlpha(ibanCin, 1))
      setPos(buf, 245, padAlpha(ibanAbi, 5))
      setPos(buf, 250, padAlpha(ibanCab, 5))
      setPos(buf, 255, padAlpha(ibanCc, 12))
      setPos(buf, 267, padAlpha(ibanClean, 27))
    }
    records.push(chiudiRecord1900(buf.join('')))
  }

  // ── 3. RECORD V (Dati Contabili Tributi per Sezione — 1.900 byte) ──────────
  // Un Record V contiene blocchi posizionali per Erario (max 6 righe/rec), INPS (max 4), Regioni (max 4), IMU (max 4), INAIL (max 3).
  // Se ci sono più righe, si emettono più Record V progressivi (progressivo modulo 1, 2, ...).
  const maxModuli = Math.max(
    1,
    Math.ceil(activeErario.length / 6),
    Math.ceil(activeInps.length / 4),
    Math.ceil(activeRegioni.length / 4),
    Math.ceil(activeImu.length / 4),
    Math.ceil(activeInail.length / 3)
  )

  let countV = 0
  for (let m = 0; m < maxModuli; m++) {
    const buf = new Array(1897).fill(' ')
    setPos(buf, 1, 'V') // Tipo record
    setPos(buf, 2, cfContribuente) // Codice Fiscale contribuente (16)
    setPos(buf, 18, padNum(1, 8)) // Progressivo delega (8)
    setPos(buf, 26, padNum(m + 1, 3)) // Progressivo modulo V (3)

    // Blocco Erario (pos 40, 6 righe × 42 char = 252 char)
    const sliceE = activeErario.slice(m * 6, (m + 1) * 6)
    sliceE.forEach((r, idx) => {
      const base = 40 + idx * 42
      setPos(buf, base, padAlpha(r.codiceTributo, 4))
      setPos(buf, base + 4, padAlpha(r.rateazione || '0101', 4))
      setPos(buf, base + 8, padNum(r.anno, 4))
      setPos(buf, base + 12, padCents(parseFloat(r.debito) || 0, 15))
      setPos(buf, base + 27, padCents(parseFloat(r.credito) || 0, 15))
    })

    // Blocco INPS (pos 340, 4 righe × 67 char = 268 char)
    const sliceI = activeInps.slice(m * 4, (m + 1) * 4)
    sliceI.forEach((r, idx) => {
      const base = 340 + idx * 67
      setPos(buf, base, padNum(r.codiceSede, 4))
      setPos(buf, base + 4, padAlpha(r.causale, 4))
      setPos(buf, base + 8, padAlpha(r.matricola, 17))
      setPos(buf, base + 25, formatPeriodoMMAAAA(r.periodoDa))
      setPos(buf, base + 31, formatPeriodoMMAAAA(r.periodoA))
      setPos(buf, base + 37, padCents(parseFloat(r.debito) || 0, 15))
      setPos(buf, base + 52, padCents(parseFloat(r.credito) || 0, 15))
    })

    // Blocco Regioni (pos 660, 4 righe × 44 char = 176 char)
    const sliceR = activeRegioni.slice(m * 4, (m + 1) * 4)
    sliceR.forEach((r, idx) => {
      const base = 660 + idx * 44
      setPos(buf, base, padNum(r.codiceRegione, 2))
      setPos(buf, base + 2, padAlpha(r.codiceTributo, 4))
      setPos(buf, base + 6, padAlpha(r.rateazione || '0101', 4))
      setPos(buf, base + 10, padNum(r.anno, 4))
      setPos(buf, base + 14, padCents(parseFloat(r.debito) || 0, 15))
      setPos(buf, base + 29, padCents(parseFloat(r.credito) || 0, 15))
    })

    // Blocco IMU / Altri Tributi Locali (pos 880, 4 righe × 48 char = 192 char)
    const sliceM = activeImu.slice(m * 4, (m + 1) * 4)
    sliceM.forEach((r, idx) => {
      const base = 880 + idx * 48
      setPos(buf, base, padAlpha(r.codiceEnte, 4))
      setPos(buf, base + 4, r.ravv ? '1' : '0')
      setPos(buf, base + 5, r.acc ? '1' : '0')
      setPos(buf, base + 6, r.saldo ? '1' : '0')
      setPos(buf, base + 7, padNum(r.numImmobili || '0', 3))
      setPos(buf, base + 10, padAlpha(r.codiceTributo, 4))
      setPos(buf, base + 14, padNum(r.anno, 4))
      setPos(buf, base + 18, padCents(parseFloat(r.debito) || 0, 15))
      setPos(buf, base + 33, padCents(parseFloat(r.credito) || 0, 15))
    })

    // Blocco INAIL / Altri Enti Previdenziali (pos 1120, 3 righe × 52 char = 156 char)
    const sliceA = activeInail.slice(m * 3, (m + 1) * 3)
    sliceA.forEach((r, idx) => {
      const base = 1120 + idx * 52
      setPos(buf, base, padNum(r.codiceSede, 5))
      setPos(buf, base + 5, padAlpha(r.posizione, 9))
      setPos(buf, base + 14, padAlpha(r.numeroRif, 6))
      setPos(buf, base + 20, padAlpha(r.causale || 'P', 2))
      setPos(buf, base + 22, padCents(parseFloat(r.debito) || 0, 15))
      setPos(buf, base + 37, padCents(parseFloat(r.credito) || 0, 15))
    })

    // Riepilogo saldo modulo (pos 1850)
    if (m === maxModuli - 1) {
      setPos(buf, 1850, padCents(val.saldoFinale, 15))
    }

    records.push(chiudiRecord1900(buf.join('')))
    countV++
  }

  // ── 4. RECORD Z (Coda Fornitura — 1.900 byte) ───────────────────────────────
  {
    const buf = new Array(1897).fill(' ')
    setPos(buf, 1, 'Z') // Tipo record
    setPos(buf, 16, padNum(1, 9)) // Numero record M (deleghe)
    setPos(buf, 25, padNum(countV, 9)) // Numero record V (moduli contabili)
    setPos(buf, 34, padNum(records.length + 1, 9)) // Totale record file (A + M + V + Z)
    setPos(buf, 43, padCents(val.saldoFinale, 15)) // Somma saldi finali
    records.push(chiudiRecord1900(buf.join('')))
  }

  const contenuto = records.join('')
  const dimensioneByte = new TextEncoder().encode(contenuto).length
  const multiplo1900 = dimensioneByte > 0 && dimensioneByte % 1900 === 0

  if (!multiplo1900) {
    throw new Error(`Errore interno generatore F24: dimensione ${dimensioneByte} byte non multipla di 1.900.`)
  }

  return {
    contenuto,
    nomeFile: `F24_${input.contribuente.codiceFiscale.trim().toUpperCase()}_${dataCompatta}.f24`,
    numeroRecord: records.length,
    dimensioneByte,
    multiplo1900,
    righeValide: {
      erario: activeErario.length,
      inps: activeInps.length,
      regioni: activeRegioni.length,
      imu: activeImu.length,
      inail: activeInail.length,
    },
    avvisi: val.avvisi,
  }
}
