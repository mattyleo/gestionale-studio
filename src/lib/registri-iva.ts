// src/lib/registri-iva.ts
// Modulo Registri IVA, Regole di Numerazione Protocolli e Scritture NO IVA (Contabilità Semplificata)
// Specifiche Dott. Antonio Tuzio & Normativa Fiscale DPR 633/1972 - DPR 600/1973

export interface RegistroIvaDef {
  codice: string
  nome: string
  tipo: 'ACQUISTI' | 'VENDITE' | 'CORRISPETTIVI' | 'RIEPILOGATIVO' | 'GENERALE'
  descrizione: string
  sezionaleDefault: string
  annotazioneAnnoSuccessivo?: boolean
  reverseCharge?: boolean
  intracomunitario?: boolean
  ventilazione?: boolean
  isNotaCredito?: boolean
  isAttivoDefault: boolean
}

// 1. Registri IVA Standard predisposti automaticamente per ogni azienda
export const REGISTRI_IVA_STANDARD: RegistroIvaDef[] = [
  // ── Registri Acquisti ──
  {
    codice: 'A1',
    nome: 'Registro Acquisti Ordinari',
    tipo: 'ACQUISTI',
    descrizione: 'Fatture di acquisto fornitori nazionali, prestazioni di servizi e spese generali',
    sezionaleDefault: 'A1',
    isAttivoDefault: true,
  },
  {
    codice: 'AS1',
    nome: 'Acquisti Annotati Anno Successivo',
    tipo: 'ACQUISTI',
    descrizione: 'Fatture passive a cavallo d\'anno registrate nell\'anno successivo con detrazione differita',
    sezionaleDefault: 'AS1',
    annotazioneAnnoSuccessivo: true,
    isAttivoDefault: true,
  },
  {
    codice: 'AI1',
    nome: 'Acquisti Intracomunitari',
    tipo: 'ACQUISTI',
    descrizione: 'Acquisti di beni da Paesi membri UE con integrazione d\'imposta (Autofattura TD18)',
    sezionaleDefault: 'AI1',
    intracomunitario: true,
    isAttivoDefault: true,
  },
  {
    codice: 'AR1',
    nome: 'Acquisti Reverse Charge',
    tipo: 'ACQUISTI',
    descrizione: 'Acquisti soggetti a inversione contabile interna (subappalto edile, pulizie, telefonia - TD16)',
    sezionaleDefault: 'AR1',
    reverseCharge: true,
    isAttivoDefault: true,
  },
  {
    codice: 'AD1',
    nome: 'Bollette Doganali',
    tipo: 'ACQUISTI',
    descrizione: 'Importazioni da paesi Extra-UE con attestazione del tributo assolto in dogana',
    sezionaleDefault: 'AD1',
    isAttivoDefault: true,
  },
  {
    codice: 'NCA1',
    nome: 'Note di Credito Acquisti (Ricevute)',
    tipo: 'ACQUISTI',
    descrizione: 'Registro separato per note di credito e storni ricevuti da fornitori (art. 26 DPR 633/72) a decurtazione dell\'IVA acquisti',
    sezionaleDefault: 'NCA1',
    isNotaCredito: true,
    isAttivoDefault: true,
  },

  // ── Registri Vendite ──
  {
    codice: 'V1',
    nome: 'Registro Vendite Ordinario',
    tipo: 'VENDITE',
    descrizione: 'Fatture attive emesse nei confronti di clienti nazionali B2B e B2C',
    sezionaleDefault: 'V1',
    isAttivoDefault: true,
  },
  {
    codice: 'V2',
    nome: 'Vendite Intra-UE & Integrazioni (RC / Split)',
    tipo: 'VENDITE',
    descrizione: 'Cessioni Intra-UE (art. 41) e scritture gemelle di integrazione Reverse Charge, Acquisti Intra-UE e Split Payment',
    sezionaleDefault: 'V2',
    intracomunitario: true,
    isAttivoDefault: true,
  },
  {
    codice: 'NCV1',
    nome: 'Note di Credito Vendite (Emesse)',
    tipo: 'VENDITE',
    descrizione: 'Registro separato per note di credito emesse verso clienti e storni di integrazioni (art. 26 DPR 633/72) a decurtazione dell\'IVA vendite',
    sezionaleDefault: 'NCV1',
    isNotaCredito: true,
    isAttivoDefault: true,
  },
  {
    codice: 'VS1',
    nome: 'Vendite per Acquisti Anno Successivo',
    tipo: 'VENDITE',
    descrizione: 'Annotazioni per autofatture o integrazioni con competenza differita',
    sezionaleDefault: 'VS1',
    annotazioneAnnoSuccessivo: true,
    isAttivoDefault: false,
  },

  // ── Registri Corrispettivi ──
  {
    codice: 'C1',
    nome: 'Corrispettivi a Scorporo',
    tipo: 'CORRISPETTIVI',
    descrizione: 'Corrispettivi giornalieri RT con scorporo analitico per aliquota IVA',
    sezionaleDefault: 'C1',
    isAttivoDefault: false,
  },
  {
    codice: 'CV1',
    nome: 'Corrispettivi a Ventilazione',
    tipo: 'CORRISPETTIVI',
    descrizione: 'Corrispettivi per commercio al minuto con metodo della ventilazione (D.M. 24/02/1973)',
    sezionaleDefault: 'CV1',
    ventilazione: true,
    isAttivoDefault: false,
  },

  // ── Riepilogativo ──
  {
    codice: 'R1',
    nome: 'Registro Riepilogativo IVA',
    tipo: 'RIEPILOGATIVO',
    descrizione: 'Riepilogo periodico delle liquidazioni IVA mensili o trimestrali',
    sezionaleDefault: 'R1',
    isAttivoDefault: true,
  },

  // ── Prima Nota Generale ──
  {
    codice: 'GEN',
    nome: 'Prima Nota Generale / Operazioni Libere',
    tipo: 'GENERALE',
    descrizione: 'Giroconti, prelievi, apporti soci e scritture di apertura/chiusura',
    sezionaleDefault: 'GEN',
    isAttivoDefault: true,
  },
]

export function trovaRegistroIva(codice: string): RegistroIvaDef {
  const reg = REGISTRI_IVA_STANDARD.find(r => r.codice.toUpperCase() === codice.toUpperCase())
  return reg || {
    codice: codice.toUpperCase(),
    nome: `Registro ${codice.toUpperCase()}`,
    tipo: 'ACQUISTI',
    descrizione: 'Registro IVA personalizzato',
    sezionaleDefault: codice.toUpperCase(),
    isAttivoDefault: true,
  }
}

/**
 * Predispone automaticamente la mappa completa di tutti i Registri IVA standard
 * al momento della costituzione di una nuova azienda (A1, AS1, AI1, AR1, V1, V2, VS1, C1, CV1, R1).
 */
export function predisponiRegistriIvaAzienda(): Record<string, boolean> {
  const mappa: Record<string, boolean> = {
    vendite: true,
    acquisti: true,
    corrispettivi: true,
    reverseCharge: true,
  }
  for (const reg of REGISTRI_IVA_STANDARD) {
    if (reg.codice !== 'GEN') {
      mappa[reg.codice] = true
    }
  }
  return mappa
}

// 2. Modello di Predisposizione Scrittura "NO IVA" per Contabilità Semplificata (Paghe, Assicurazioni, INAIL, ecc.)
export interface ScritturaNoIvaConfig {
  causaleCodice: string
  causaleDescrizione: string
  anagraficaFittizia: string
  registroDestinazione: string
  codiceCgn: string
  naturaSdi?: string
}

export const TIPI_SCRITTURE_NO_IVA: ScritturaNoIvaConfig[] = [
  {
    causaleCodice: '899',
    causaleDescrizione: 'Liquidazione Stipendi e Buste Paga del personale',
    anagraficaFittizia: 'Dipendenti Studio / Dipendenti Aziendali',
    registroDestinazione: 'A1',
    codiceCgn: 'NO_IVA',
  },
  {
    causaleCodice: '899-INPS',
    causaleDescrizione: 'Versamento Contributi Previdenziali INPS (Modello F24)',
    anagraficaFittizia: 'Fornitori Non IVA (INPS)',
    registroDestinazione: 'A1',
    codiceCgn: 'NO_IVA',
  },
  {
    causaleCodice: '899-INAIL',
    causaleDescrizione: 'Premio Assicurativo Obbligatorio INAIL',
    anagraficaFittizia: 'Fornitori Non IVA (INAIL)',
    registroDestinazione: 'A1',
    codiceCgn: 'NO_IVA',
  },
  {
    causaleCodice: '899-ASS',
    causaleDescrizione: 'Polizze Assicurative Incendio/Furto/RCT (Esenti Art. 10 n. 2)',
    anagraficaFittizia: 'Compagnia Assicurativa / Fornitori Non IVA',
    registroDestinazione: 'A1',
    codiceCgn: 'A1002',
    naturaSdi: 'N4',
  },
  {
    causaleCodice: '899-INT',
    causaleDescrizione: 'Interessi Passivi Bancari e Oneri Finanziari (Esenti Art. 10 n. 1)',
    anagraficaFittizia: 'Istituto Bancario / Fornitori Non IVA',
    registroDestinazione: 'A1',
    codiceCgn: 'A1001',
    naturaSdi: 'N4',
  },
  {
    causaleCodice: '899-FA',
    causaleDescrizione: 'Scritture di Fine Anno (Ratei, Risconti, Ammortamenti, Rimanenze)',
    anagraficaFittizia: 'Fornitori Non IVA',
    registroDestinazione: 'A1',
    codiceCgn: 'ESCL_IVA',
    naturaSdi: 'Fuori campo',
  },
  {
    causaleCodice: '899-CLI',
    causaleDescrizione: 'Proventi / Operazioni Attive Fuori Campo IVA',
    anagraficaFittizia: 'Clienti Non IVA',
    registroDestinazione: 'V1',
    codiceCgn: 'NO_IVA',
    naturaSdi: 'Fuori campo',
  },
  {
    causaleCodice: '899-GEN',
    causaleDescrizione: 'Operazione non soggetta ad IVA (Spese Generali / Fuori Campo)',
    anagraficaFittizia: 'Fornitori Non IVA',
    registroDestinazione: 'A1',
    codiceCgn: 'NO_IVA',
    naturaSdi: 'Fuori campo',
  },
]
