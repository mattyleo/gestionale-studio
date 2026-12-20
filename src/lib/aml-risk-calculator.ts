// src/lib/aml-risk-calculator.ts
// Motore di calcolo Antiriciclaggio conforme alle 2 Schede Excel ufficiali CNDCEC (Regole Tecniche n. 1 e n. 2 — 16/01/2025):
// 1) Scheda Valutazione Rischio Cliente (Art. 17 D.Lgs. 231/2007 — RT n. 2): Tabella 1 (14 prestazioni + 6 Regole di Condotta),
//    Tabella 2 (gradi 2/3/4), Esonero Tabella B (RS = Tot. A / 4), Formula RE = RI * 0.30 + RS * 0.70.
// 2) Scheda Autovalutazione Rischio Studio (Artt. 15 e 16-ter D.Lgs. 231/2007 — RT n. 1): RI (40%) + Vulnerabilità (60%) = Rischio Residuo.

export interface PrestazioneTabella1 {
  codice: string
  descrizione: string
  livello: 1
  regolaCondottaNumero: 1 | 2 | 3 | 4 | 5 | 6
  regolaCondottaTesto: string
}

export interface PrestazioneTabella2 {
  codice: string
  descrizione: string
  livello: 2 | 3 | 4
  esoneroTabellaB: boolean
  fasciaColore: 'GIALLO' | 'ARANCIONE' | 'ROSSO'
}

export const PRESTAZIONI_TABELLA_1: PrestazioneTabella1[] = [
  {
    codice: 'T1_01',
    descrizione: 'Collegio sindacale / Sindaco unico senza revisione legale dei conti',
    livello: 1,
    regolaCondottaNumero: 1,
    regolaCondottaTesto: 'Il Professionista acquisisce e conserva copia del Verbale di Nomina.',
  },
  {
    codice: 'T1_02',
    descrizione: 'Apposizione visto di conformità su dichiarazioni fiscali',
    livello: 1,
    regolaCondottaNumero: 2,
    regolaCondottaTesto: "Il Professionista acquisisce e conserva copia del Documento d'Identità del Cliente.",
  },
  {
    codice: 'T1_03',
    descrizione: 'Predisposizione di interpelli con inoltro a Ministeri e Agenzie fiscali',
    livello: 1,
    regolaCondottaNumero: 2,
    regolaCondottaTesto: "Il Professionista acquisisce e conserva copia del Documento d'Identità del Cliente.",
  },
  {
    codice: 'T1_04',
    descrizione: 'Risposte a quesiti di carattere fiscale e societario — Pareri pro-veritate',
    livello: 1,
    regolaCondottaNumero: 2,
    regolaCondottaTesto: "Il Professionista acquisisce e conserva copia del Documento d'Identità del Cliente.",
  },
  {
    codice: 'T1_05',
    descrizione: 'Consulente Tecnico di Parte (CTP)',
    livello: 1,
    regolaCondottaNumero: 5,
    regolaCondottaTesto: 'Il Professionista acquisisce e conserva copia del Mandato Professionale.',
  },
  {
    codice: 'T1_06',
    descrizione: 'Funzioni di assistenza, difesa e rappresentanza innanzi ad Autorità Giudiziale',
    livello: 1,
    regolaCondottaNumero: 5,
    regolaCondottaTesto: 'Il Professionista acquisisce e conserva copia del Mandato Professionale.',
  },
  {
    codice: 'T1_07',
    descrizione: 'Funzioni di mediazione e arbitrato',
    livello: 1,
    regolaCondottaNumero: 5,
    regolaCondottaTesto: 'Il Professionista acquisisce e conserva copia del Mandato Professionale.',
  },
  {
    codice: 'T1_08',
    descrizione: "Incarichi di nomine giurisdizionali (interlocuzione con l'Autorità Giudiziaria)",
    livello: 1,
    regolaCondottaNumero: 3,
    regolaCondottaTesto: "Il Professionista acquisisce e conserva copia della Nomina conferita dall'A.G.",
  },
  {
    codice: 'T1_09',
    descrizione: 'Incarichi di Gestore della Crisi ed Esperto Indipendente nella composizione della crisi',
    livello: 1,
    regolaCondottaNumero: 3,
    regolaCondottaTesto: "Il Professionista acquisisce e conserva copia della Nomina conferita dall'A.G.",
  },
  {
    codice: 'T1_10',
    descrizione: "Incarichi professionali nel settore della formazione e dell'editoria",
    livello: 1,
    regolaCondottaNumero: 4,
    regolaCondottaTesto: "Il Professionista acquisisce e conserva copia dell'Incarico Professionale.",
  },
  {
    codice: 'T1_11',
    descrizione: 'Componente di Organismo di Vigilanza ex D.Lgs. 231/2001 (OdV)',
    livello: 1,
    regolaCondottaNumero: 1,
    regolaCondottaTesto: 'Il Professionista acquisisce e conserva copia del Verbale di Nomina.',
  },
  {
    codice: 'T1_12',
    descrizione: 'Predisposizione e/o invio telematico di pratiche varie / dichiarativi / buste paga (Art. 17 c. 7)',
    livello: 1,
    regolaCondottaNumero: 6,
    regolaCondottaTesto: "Nessun adempimento AVC (esonero previsto dall'art. 17, co. 7, D.Lgs. 231/2007). Resta fermo obbligo SOS.",
  },
  {
    codice: 'T1_13',
    descrizione: 'Predisposizione presso uffici pubblici di pratiche di prima iscrizione e rinnovo per tutela diritti',
    livello: 1,
    regolaCondottaNumero: 2,
    regolaCondottaTesto: "Il Professionista acquisisce e conserva copia del Documento d'Identità del Cliente.",
  },
  {
    codice: 'T1_14',
    descrizione: 'Assistenza tecnica e consulenza specialistica a supporto certificazione risorse pubbliche/UE',
    livello: 1,
    regolaCondottaNumero: 4,
    regolaCondottaTesto: "Il Professionista acquisisce e conserva copia dell'Incarico Professionale.",
  },
]

export const PRESTAZIONI_TABELLA_2: PrestazioneTabella2[] = [
  // Grado 2 — Poco significativo (Campo Giallo)
  {
    codice: 'T2_01',
    descrizione: 'Amministrazione e liquidazione di società, enti, aziende, patrimoni, singoli beni (nomina non giudiziale)',
    livello: 2,
    esoneroTabellaB: false,
    fasciaColore: 'GIALLO',
  },
  {
    codice: 'T2_02',
    descrizione: 'Consulenza in materia tributaria',
    livello: 2,
    esoneroTabellaB: false,
    fasciaColore: 'GIALLO',
  },
  {
    codice: 'T2_03',
    descrizione: 'Consulenza contrattuale (incl. Consulenza del Lavoro non esente)',
    livello: 2,
    esoneroTabellaB: false,
    fasciaColore: 'GIALLO',
  },
  {
    codice: 'T2_04',
    descrizione: 'Custodia e conservazione di beni e aziende (nomina non giudiziale)',
    livello: 2,
    esoneroTabellaB: false,
    fasciaColore: 'GIALLO',
  },
  {
    codice: 'T2_05',
    descrizione: 'Valutazione di quote sociali, aziende, rami di aziende, patrimoni, singoli beni e diritti (non CTP)',
    livello: 2,
    esoneroTabellaB: false,
    fasciaColore: 'GIALLO',
  },
  // Grado 3 — Abbastanza significativo (Campo Arancione)
  {
    codice: 'T2_06',
    descrizione: 'Tenuta della contabilità (Ordinaria / Semplificata / Forfetario continuativo)',
    livello: 3,
    esoneroTabellaB: true,
    fasciaColore: 'ARANCIONE',
  },
  {
    codice: 'T2_07',
    descrizione: 'Consulenza in materia di redazione del bilancio',
    livello: 3,
    esoneroTabellaB: true,
    fasciaColore: 'ARANCIONE',
  },
  {
    codice: 'T2_08',
    descrizione: 'Revisione legale dei conti',
    livello: 3,
    esoneroTabellaB: true,
    fasciaColore: 'ARANCIONE',
  },
  {
    codice: 'T2_09',
    descrizione: 'Assistenza e consulenza aziendale, contabile, fiscale e societaria continuativa e generica',
    livello: 3,
    esoneroTabellaB: true,
    fasciaColore: 'ARANCIONE',
  },
  {
    codice: 'T2_10',
    descrizione: 'Costituzione di società, enti, trust o strutture analoghe',
    livello: 3,
    esoneroTabellaB: false,
    fasciaColore: 'ARANCIONE',
  },
  {
    codice: 'T2_11',
    descrizione: 'Consulenza economico-finanziaria-patrimoniale',
    livello: 3,
    esoneroTabellaB: false,
    fasciaColore: 'ARANCIONE',
  },
  {
    codice: 'T2_12',
    descrizione: "Valutazione iniziativa d'impresa e asseverazione business plan per accesso a finanziamenti pubblici",
    livello: 3,
    esoneroTabellaB: false,
    fasciaColore: 'ARANCIONE',
  },
  {
    codice: 'T2_13',
    descrizione: 'Amministrazione di trust o istituti giuridici affini',
    livello: 3,
    esoneroTabellaB: false,
    fasciaColore: 'ARANCIONE',
  },
  // Grado 4 — Molto significativo (Campo Rosso)
  {
    codice: 'T2_14',
    descrizione: 'Consulenza in operazioni di finanza straordinaria',
    livello: 4,
    esoneroTabellaB: false,
    fasciaColore: 'ROSSO',
  },
]

export interface InputRischioClienteArt17 {
  tabella: 'TAB1' | 'TAB2'
  prestazioneCodice: string
  esoneroTabellaB: boolean
  isPep?: boolean
  // Tabella A — Aspetti connessi al cliente (1..4)
  a1NaturaGiuridica: number
  a2AttivitaSvolta: number
  a3Comportamento: number
  a4AreaGeografica: number
  // Tabella B — Aspetti connessi alla prestazione (1..4, usati solo se !esoneroTabellaB)
  b1Tipologia: number
  b2Modalita: number
  b3Ammontare: number
  b4FrequenzaDurata: number
  b5Ragionevolezza: number
  b6AreaDestinazione: number
}

export interface RisultatoRischioClienteArt17 {
  rischioInerente: number
  totaleA: number
  mediaA: number
  totaleB: number
  mediaB: number
  rischioSpecifico: number
  riPonderato30: number
  rsPonderato70: number
  rischioEffettivo: number
  fascia: 'NON SIGNIFICATIVO' | 'POCO SIGNIFICATIVO' | 'ABBASTANZA SIGNIFICATIVO' | 'MOLTO SIGNIFICATIVO'
  misuraAvc: 'REGOLA DI CONDOTTA' | 'SEMPLIFICATA' | 'ORDINARIA' | 'RAFFORZATA'
  mesiControlloCostante: 36 | 24 | 12
  classeRischioDb: 'BASSO' | 'MEDIO' | 'ALTO'
  punteggio100: number
  regolaCondotta?: PrestazioneTabella1
  prestazioneDescrizione: string
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100
}

export function calcolaRischioClienteArt17(input: InputRischioClienteArt17): RisultatoRischioClienteArt17 {
  if (input.tabella === 'TAB1') {
    const p1 = PRESTAZIONI_TABELLA_1.find((x) => x.codice === input.prestazioneCodice) || PRESTAZIONI_TABELLA_1[11]
    return {
      rischioInerente: 1,
      totaleA: 4,
      mediaA: 1,
      totaleB: 0,
      mediaB: 0,
      rischioSpecifico: 1,
      riPonderato30: 0.3,
      rsPonderato70: 0.7,
      rischioEffettivo: 1.0,
      fascia: 'NON SIGNIFICATIVO',
      misuraAvc: 'REGOLA DI CONDOTTA',
      mesiControlloCostante: 36,
      classeRischioDb: 'BASSO',
      punteggio100: 25,
      regolaCondotta: p1,
      prestazioneDescrizione: p1.descrizione,
    }
  }

  const p2 = PRESTAZIONI_TABELLA_2.find((x) => x.codice === input.prestazioneCodice) || PRESTAZIONI_TABELLA_2[5]
  const ri = p2.livello
  const totA = input.a1NaturaGiuridica + input.a2AttivitaSvolta + input.a3Comportamento + input.a4AreaGeografica
  const mediaA = round2(totA / 4)

  const totB = input.esoneroTabellaB
    ? 0
    : input.b1Tipologia +
      input.b2Modalita +
      input.b3Ammontare +
      input.b4FrequenzaDurata +
      input.b5Ragionevolezza +
      input.b6AreaDestinazione
  const mediaB = input.esoneroTabellaB ? 0 : round2(totB / 6)

  // Formula ufficiale RT n. 2 CNDCEC 16/01/2025:
  // Con esonero Tabella B -> RS = Tot. A / 4
  // Senza esonero Tabella B -> RS = (Tot. A + Tot. B) / 10
  const rs = input.esoneroTabellaB ? round2(totA / 4) : round2((totA + totB) / 10)
  const ri30 = round2(ri * 0.3)
  const rs70 = round2(rs * 0.7)
  const re = round2(ri30 + rs70)

  let fascia: RisultatoRischioClienteArt17['fascia'] = 'NON SIGNIFICATIVO'
  let misuraAvc: RisultatoRischioClienteArt17['misuraAvc'] = 'SEMPLIFICATA'
  let mesiControlloCostante: 36 | 24 | 12 = 36
  let classeRischioDb: 'BASSO' | 'MEDIO' | 'ALTO' = 'BASSO'

  if (input.isPep || re >= 3.6) {
    fascia = 'MOLTO SIGNIFICATIVO'
    misuraAvc = 'RAFFORZATA'
    mesiControlloCostante = 12
    classeRischioDb = 'ALTO'
  } else if (re >= 2.6) {
    fascia = 'ABBASTANZA SIGNIFICATIVO'
    misuraAvc = 'ORDINARIA'
    mesiControlloCostante = 24
    classeRischioDb = 'MEDIO'
  } else if (re >= 1.6) {
    fascia = 'POCO SIGNIFICATIVO'
    misuraAvc = 'SEMPLIFICATA'
    mesiControlloCostante = 36
    classeRischioDb = 'BASSO'
  } else {
    fascia = 'NON SIGNIFICATIVO'
    misuraAvc = 'SEMPLIFICATA'
    mesiControlloCostante = 36
    classeRischioDb = 'BASSO'
  }

  return {
    rischioInerente: ri,
    totaleA: totA,
    mediaA,
    totaleB: totB,
    mediaB,
    rischioSpecifico: rs,
    riPonderato30: ri30,
    rsPonderato70: rs70,
    rischioEffettivo: re,
    fascia,
    misuraAvc,
    mesiControlloCostante,
    classeRischioDb,
    punteggio100: Math.min(100, Math.round((re / 4) * 100)),
    prestazioneDescrizione: p2.descrizione,
  }
}

export interface InputAutovalutazioneStudioArt15 {
  // Sezione 1.0 — Rischio Inerente Studio (40%)
  tipologiaClientela: number // 1..4
  areaGeografica: number // 1..4
  canaliDistributivi: number // 1..4
  serviziOfferti: number // 1..4
  // Sezione 2.0 — Livello di Vulnerabilità Studio (60%)
  formazione: number // 1..4
  adeguataVerifica: number // 1..4
  conservazione: number // 1..4
  sosComunicazioneMef: number // 1..4
}

export interface RisultatoAutovalutazioneStudioArt15 {
  mediaRischioInerente: number
  mediaVulnerabilita: number
  riPonderato40: number
  vulnPonderata60: number
  rischioResiduo: number
  fascia: 'NON SIGNIFICATIVO' | 'POCO SIGNIFICATIVO' | 'ABBASTANZA SIGNIFICATIVO' | 'MOLTO SIGNIFICATIVO'
  azionePresidi: string
}

export function calcolaAutovalutazioneStudioArt15(
  input: InputAutovalutazioneStudioArt15
): RisultatoAutovalutazioneStudioArt15 {
  const mediaRI = round2(
    (input.tipologiaClientela + input.areaGeografica + input.canaliDistributivi + input.serviziOfferti) / 4
  )
  const mediaVuln = round2(
    (input.formazione + input.adeguataVerifica + input.conservazione + input.sosComunicazioneMef) / 4
  )
  const ri40 = round2(mediaRI * 0.4)
  const vuln60 = round2(mediaVuln * 0.6)
  const residuo = round2(ri40 + vuln60)

  let fascia: RisultatoAutovalutazioneStudioArt15['fascia'] = 'NON SIGNIFICATIVO'
  let azionePresidi = 'Presidi completi e strutturati: mantenere monitoraggio triennale.'

  if (residuo >= 3.6) {
    fascia = 'MOLTO SIGNIFICATIVO'
    azionePresidi = 'Presidi insufficienti: intervenire con urgenza su formazione, procedure AVC, conservazione e SOS.'
  } else if (residuo >= 2.6) {
    fascia = 'ABBASTANZA SIGNIFICATIVO'
    azionePresidi = 'Presidi lacunosi: rafforzare procedure interne, controlli periodici e formazione continua.'
  } else if (residuo >= 1.6) {
    fascia = 'POCO SIGNIFICATIVO'
    azionePresidi = 'Presidi ordinari adeguati: consolidare formazione annuale e controlli a campione.'
  }

  return {
    mediaRischioInerente: mediaRI,
    mediaVulnerabilita: mediaVuln,
    riPonderato40: ri40,
    vulnPonderata60: vuln60,
    rischioResiduo: residuo,
    fascia,
    azionePresidi,
  }
}
