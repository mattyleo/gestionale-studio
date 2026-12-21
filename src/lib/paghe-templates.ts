// src/lib/paghe-templates.ts
// Modelli documentali predefiniti dello Studio per:
// 1. Lettera di Assunzione Individuale
// 2. Modello Informativa Decreto Trasparenza (D.Lgs. 104/2022) — allegato automatico
// 3. Informativa Privacy Dipendente (Art. 13 Reg. UE 2016/679 - GDPR) — allegato automatico

export interface PayrollTemplateDef {
  codice: 'LETTERA_ASSUNZIONE' | 'MODELLO_TRASPARENZA' | 'PRIVACY_DIPENDENTE'
  titolo: string
  descrizione: string
  allegaAutomaticamente: boolean
  contenuto: string
}

export const MODELLI_PAGHE_DEFAULT: PayrollTemplateDef[] = [
  {
    codice: 'LETTERA_ASSUNZIONE',
    titolo: 'Lettera di Assunzione Individuale',
    descrizione: 'Contratto individuale di lavoro subordinato personalizzabile per singolo dipendente.',
    allegaAutomaticamente: true,
    contenuto: `Spett.le / Gentile Sig./Sig.ra
{{DIPENDENTE_NOME_COMPLETO}}
C.F. {{DIPENDENTE_CF}}
{{DIPENDENTE_INDIRIZZO}}

{{AZIENDA_COMUNE}}, lì {{DATA_ASSUNZIONE}}

OGGETTO: Lettera di assunzione — Contratto individuale di lavoro subordinato ({{TIPO_CONTRATTO}})

Gentile {{DIPENDENTE_NOME_COMPLETO}},

con la presente la sottoscritta impresa {{AZIENDA_RAGIONE_SOCIALE}} (C.F. {{AZIENDA_CF}} / P.IVA {{AZIENDA_PIVA}}), con sede in {{AZIENDA_INDIRIZZO}}, in persona del legale rappresentante pro tempore {{AZIENDA_RAPPRESENTANTE}}, Le conferma l'assunzione alle proprie dipendenze alle seguenti condizioni:

1. DECORRENZA E TIPOLOGIA CONTRATTUALE
Il rapporto di lavoro avrà inizio in data {{DATA_ASSUNZIONE}} con contratto di lavoro subordinato a {{TIPO_CONTRATTO}}{{RIGA_SCADENZA}}.
Codice comunicazione obbligatoria UNILAV: {{CODICE_UNILAV}}.

2. INQUADRAMENTO, MANSIONI E CCNL APPLICATO
Al rapporto di lavoro si applica il CCNL {{CCNL}}.
Lei viene inquadrato/a al Livello {{LIVELLO}} con la qualifica/mansione di {{MANSIONE}}.

3. SEDE DI LAVORO
La sede di lavoro è fissata presso {{SEDE_LAVORO}}, fatta salva la facoltà aziendale di disporre trasferte o assegnazioni temporanee per esigenze tecniche, organizzative e produttive.

4. ORARIO DI LAVORO
La prestazione lavorativa si svolgerà con regime orario {{ORARIO_TIPO}} pari a {{ORE_SETTIMANALI}} ore settimanali, distribuite secondo le esigenze organizzative aziendali e nel rispetto delle norme di legge e del CCNL applicato.

5. PERIODO DI PROVA
L'assunzione è subordinata al superamento di un periodo di prova di {{PERIODO_PROVA}}, durante il quale ciascuna delle parti potrà recedere dal contratto senza obbligo di preavviso né di indennità sostitutiva.

6. TRATTAMENTO ECONOMICO / RETRIBUTIVO
La retribuzione lorda mensile è stabilita in {{RETRIBUZIONE_MENSILE}} (oltre mensilità aggiuntive e istituti previsti dal CCNL applicato).
{{NOTE_RETRIBUZIONE}}
La retribuzione verrà corrisposta mensilmente mediante bonifico bancario sul conto corrente da Lei indicato.

7. RINVIO E ALLEGATI OBBLIGATORI
Per tutto quanto non espressamente previsto nella presente lettera, si fa rinvio alle disposizioni di legge e al CCNL vigente.
Costituiscono parte integrante e sostanziale della presente lettera di assunzione gli allegati consegnati contestualmente (Modello Informativa Decreto Trasparenza D.Lgs. 104/2022 e Informativa Privacy Dipendente ex art. 13 GDPR).

Voglia restituire copia della presente debitamente sottoscritta in segno di integrale accettazione e ricevuta degli allegati.`,
  },
  {
    codice: 'MODELLO_TRASPARENZA',
    titolo: 'Modello Informativa Decreto Trasparenza (D.Lgs. 104/2022)',
    descrizione: 'Informativa obbligatoria sulle condizioni di lavoro ai sensi del D.Lgs. 152/1997 come modificato dal D.Lgs. 104/2022. Allegato automaticamente alla lettera di assunzione.',
    allegaAutomaticamente: true,
    contenuto: `INFORMATIVA OBBLIGATORIA AI SENSI DEL D.LGS. 104/2022 ("DECRETO TRASPARENZA")
(Modifiche al D.Lgs. 26 maggio 1997, n. 152 — Direttiva UE 2019/1152)

DATORE DI LAVORO: {{AZIENDA_RAGIONE_SOCIALE}} — C.F. {{AZIENDA_CF}} / P.IVA {{AZIENDA_PIVA}} — Sede: {{AZIENDA_INDIRIZZO}}
LAVORATORE: {{DIPENDENTE_NOME_COMPLETO}} — C.F. {{DIPENDENTE_CF}} — Nato/a a {{DIPENDENTE_LUOGO_NASCITA}} il {{DIPENDENTE_DATA_NASCITA}}

In ottemperanza agli obblighi di informazione previsti dall'art. 1 del D.Lgs. 152/1997, come novellato dal D.Lgs. 104/2022, si forniscono al lavoratore le seguenti informazioni analitiche sul rapporto di lavoro:

1. IDENTITÀ DELLE PARTI E SEDE DI LAVORO
Datore di lavoro: {{AZIENDA_RAGIONE_SOCIALE}}. Sede di lavoro: {{SEDE_LAVORO}}.

2. INQUADRAMENTO, LIVELLO E QUALIFICA
CCNL applicato: {{CCNL}} — Livello: {{LIVELLO}} — Qualifica/Mansione: {{MANSIONE}}.

3. DATA DI INIZIO, TIPOLOGIA E DURATA DEL RAPPORTO
Data di inizio: {{DATA_ASSUNZIONE}} — Tipologia: {{TIPO_CONTRATTO}}{{RIGA_SCADENZA}}.

4. PERIODO DI PROVA
Durata del periodo di prova: {{PERIODO_PROVA}} (art. 7 D.Lgs. 104/2022 e CCNL applicato).

5. DIRITTO ALLA FORMAZIONE
Il lavoratore ha diritto alla formazione obbligatoria in materia di salute e sicurezza sui luoghi di lavoro (D.Lgs. 81/2008) e all'eventuale formazione prevista dal CCNL di riferimento.

6. FERIE E CONGEDI RETRIBUITI
La durata delle ferie annuali retribuite e dei permessi/ROL retribuiti è determinata secondo quanto stabilito dal CCNL {{CCNL}} (fermo restando il minimo legale di 4 settimane annue ex D.Lgs. 66/2003).

7. PROCEDURA, FORMA E TERMINI DI PREAVVISO IN CASO DI RECESSO
In caso di licenziamento o dimissioni, la forma scritta/telematica e i termini di preavviso sono regolati dalla legge vigente (art. 2118 c.c. e art. 26 D.Lgs. 151/2015) e dalle tabelle del CCNL {{CCNL}} in relazione al livello di inquadramento e all'anzianità di servizio.

8. IMPORTO INIZIALE DELLA RETRIBUZIONE E MODALITÀ DI PAGAMENTO
Retribuzione lorda mensile: {{RETRIBUZIONE_MENSILE}}.
{{NOTE_RETRIBUZIONE}}
Periodo di pagamento: mensile, entro il mese successivo a quello di maturazione, mediante bonifico bancario tracciabile.

9. PROGRAMMAZIONE DELL'ORARIO DI LAVORO E STRAORDINARI
Regime orario: {{ORARIO_TIPO}} — {{ORE_SETTIMANALI}} ore settimanali. Le condizioni relative al lavoro straordinario, alle maggiorazioni e ai cambi turno sono disciplinate dal D.Lgs. 66/2003 e dal CCNL {{CCNL}}.

10. ENTI E ISTITUTI PREVIDENZIALI E ASSICURATIVI
I contributi previdenziali e assicurativi obbligatori sono versati presso INPS e INAIL secondo la normativa vigente. Eventuali fondi di previdenza complementare o assistenza sanitaria integrativa sono quelli previsti dal CCNL applicato.

Il/La sottoscritto/a {{DIPENDENTE_NOME_COMPLETO}} dichiara di aver ricevuto e preso visione della presente informativa ex D.Lgs. 104/2022 contestualmente all'instaurazione del rapporto di lavoro.`,
  },
  {
    codice: 'PRIVACY_DIPENDENTE',
    titolo: 'Informativa Privacy Dipendente (Art. 13 Reg. UE 2016/679 - GDPR)',
    descrizione: 'Informativa sul trattamento dei dati personali del lavoratore dipendente con ricevuta di presa visione. Allegato automaticamente alla lettera di assunzione.',
    allegaAutomaticamente: true,
    contenuto: `INFORMATIVA SUL TRATTAMENTO DEI DATI PERSONALI DEI LAVORATORI DIPENDENTI
(ai sensi dell'art. 13 del Regolamento UE 2016/679 — GDPR e del D.Lgs. 196/2003 e s.m.i.)

TITOLARE DEL TRATTAMENTO:
{{AZIENDA_RAGIONE_SOCIALE}} — C.F. {{AZIENDA_CF}} / P.IVA {{AZIENDA_PIVA}}
Sede legale: {{AZIENDA_INDIRIZZO}} — Email/PEC: {{AZIENDA_EMAIL}}

INTERESSATO (LAVORATORE):
{{DIPENDENTE_NOME_COMPLETO}} — C.F. {{DIPENDENTE_CF}}

1. FINALITÀ E BASE GIURIDICA DEL TRATTAMENTO
I dati personali da Lei forniti (anagrafici, fiscali, bancari, previdenziali, nonché eventuali categorie particolari di dati ex art. 9 GDPR quali idoneità sanitaria, assenze per malattia/infortunio, permessi L. 104/92, adesione sindacale) sono trattati esclusivamente per:
a) l'instaurazione, la gestione amministrativa, contabile, retributiva e previdenziale del rapporto di lavoro (art. 6, par. 1, lett. b GDPR);
b) l'adempimento di obblighi di legge, fiscali, previdenziali, assicurativi e di sicurezza sul lavoro (art. 6, par. 1, lett. c e art. 9, par. 2, lett. b GDPR).

2. MODALITÀ DI TRATTAMENTO E CONSERVAZIONE
Il trattamento avviene con strumenti cartacei ed elettronici nel rispetto delle misure di sicurezza previste dall'art. 32 GDPR. I dati saranno conservati per tutta la durata del rapporto di lavoro e, successivamente alla cessazione, per il periodo prescritto dalla legge (di norma 10 anni per gli adempimenti civilistici, fiscali e previdenziali).

3. COMUNICAZIONE DEI DATI A TERZI
I dati potranno essere comunicati, nei limiti strettamente pertinenti agli obblighi di legge e contrattuali, a:
- Studio professionale / Consulente del Lavoro incaricato dell'elaborazione paghe e adempimenti (Responsabile esterno ex art. 28 GDPR);
- Enti pubblici e previdenziali (INPS, INAIL, Agenzia delle Entrate, Ispettorato del Lavoro, Centro per l'Impiego);
- Istituti bancari per l'accredito delle retribuzioni, Medico Competente (D.Lgs. 81/2008) e fondi previdenziali/sanitari di categoria.
I dati non saranno oggetto di diffusione.

4. DIRITTI DELL'INTERESSATO
In ogni momento Lei può esercitare i diritti previsti dagli artt. 15–22 del Regolamento UE 2016/679 (accesso, rettifica, cancellazione nei limiti di legge, limitazione, opposizione e reclamo al Garante per la Protezione dei Dati Personali) scrivendo al Titolare del trattamento.

DICHIARAZIONE DI PRESA VISIONE
Il/La sottoscritto/a {{DIPENDENTE_NOME_COMPLETO}} dichiara di aver ricevuto, letto e compreso la presente informativa sul trattamento dei dati personali ai sensi dell'art. 13 del Regolamento UE 2016/679 (GDPR).`,
  },
]

export function formatTipoContrattoLabel(tipo?: string | null): string {
  switch (tipo) {
    case 'TEMPO_INDETERMINATO':
      return 'Tempo Indeterminato'
    case 'TEMPO_DETERMINATO':
      return 'Tempo Determinato'
    case 'APPRENDISTATO':
      return 'Apprendistato'
    case 'INTERMITTENTE':
      return 'Intermittente / A chiamata'
    case 'TIROCINIO':
      return 'Tirocinio / Stage'
    case 'COLLABORAZIONE':
      return 'Collaborazione (Co.Co.Co.)'
    default:
      return tipo || 'Tempo Indeterminato'
  }
}

export function calcolaAlertScadenza(
  dataScadenza?: Date | string | null,
  stato?: string | null
): {
  livello: 'SCADUTO' | 'URGENTE' | 'IN_SCADENZA' | 'ATTENZIONE' | 'NESSUNO'
  giorniRimanenti: number | null
  messaggio: string | null
} {
  if (!dataScadenza || stato === 'CESSATO') {
    return { livello: 'NESSUNO', giorniRimanenti: null, messaggio: null }
  }
  const oggi = new Date()
  oggi.setHours(0, 0, 0, 0)
  const scad = new Date(dataScadenza)
  scad.setHours(0, 0, 0, 0)
  const diffMs = scad.getTime() - oggi.getTime()
  const giorni = Math.ceil(diffMs / (1000 * 60 * 60 * 24))
  const dataFmt = scad.toLocaleDateString('it-IT')

  if (giorni < 0) {
    return {
      livello: 'SCADUTO',
      giorniRimanenti: giorni,
      messaggio: `SCADUTO da ${Math.abs(giorni)} giorni (il ${dataFmt}) — Verificare proroga, trasformazione o cessazione!`,
    }
  }
  if (giorni === 0) {
    return {
      livello: 'URGENTE',
      giorniRimanenti: 0,
      messaggio: `SCADE OGGI (${dataFmt})!`,
    }
  }
  if (giorni <= 15) {
    return {
      livello: 'URGENTE',
      giorniRimanenti: giorni,
      messaggio: `Scade tra ${giorni} giorni (il ${dataFmt}) — Attenzione scadenza imminente!`,
    }
  }
  if (giorni <= 30) {
    return {
      livello: 'IN_SCADENZA',
      giorniRimanenti: giorni,
      messaggio: `In scadenza tra ${giorni} giorni (il ${dataFmt})`,
    }
  }
  if (giorni <= 60) {
    return {
      livello: 'ATTENZIONE',
      giorniRimanenti: giorni,
      messaggio: `Scadenza tra ${giorni} giorni (il ${dataFmt})`,
    }
  }
  return { livello: 'NESSUNO', giorniRimanenti: giorni, messaggio: null }
}

/**
 * Calcola l'alert scatto aliquota INPS Apprendisti per aziende fino a 9 dipendenti (L. 183/2011):
 * - 1° anno: 1,5% carico ditta
 * - 2° anno: 3,0% carico ditta
 * - Dal 3° anno in poi: aliquota ordinaria apprendisti (10% carico ditta)
 * Genera un ALERT ROSSO ("CRITICO") entro 45 giorni dalla scadenza del 1° o del 2° anno (o nei 30 gg successivi).
 */
export function calcolaAlertApprendista(
  dipendente: { tipoContratto?: string | null; dataAssunzione?: Date | string | null; stato?: string | null },
  totaleDipendentiAttivi: number
): {
  attivo: boolean
  sottoSoglia9Dipendenti: boolean
  annoCorrente: 1 | 2 | 3
  aliquotaAttuale: string
  aliquotaSuccessiva: string | null
  dataProssimoScatto: string | null
  giorniAlProssimoScatto: number | null
  livello: 'CRITICO' | 'ATTENZIONE' | 'INFO' | 'NESSUNO'
  messaggio: string | null
} {
  if (
    dipendente.stato === 'CESSATO' ||
    (dipendente.tipoContratto || '').toUpperCase() !== 'APPRENDISTATO' ||
    !dipendente.dataAssunzione
  ) {
    return {
      attivo: false,
      sottoSoglia9Dipendenti: totaleDipendentiAttivi <= 9,
      annoCorrente: 1,
      aliquotaAttuale: '',
      aliquotaSuccessiva: null,
      dataProssimoScatto: null,
      giorniAlProssimoScatto: null,
      livello: 'NESSUNO',
      messaggio: null,
    }
  }

  const sottoSoglia = totaleDipendentiAttivi <= 9
  const oggi = new Date()
  oggi.setHours(0, 0, 0, 0)
  const ass = new Date(dipendente.dataAssunzione)
  ass.setHours(0, 0, 0, 0)

  const fineAnno1 = new Date(ass)
  fineAnno1.setFullYear(fineAnno1.getFullYear() + 1)
  const fineAnno2 = new Date(ass)
  fineAnno2.setFullYear(fineAnno2.getFullYear() + 2)

  const diff1 = Math.ceil((fineAnno1.getTime() - oggi.getTime()) / (1000 * 60 * 60 * 24))
  const diff2 = Math.ceil((fineAnno2.getTime() - oggi.getTime()) / (1000 * 60 * 60 * 24))

  if (!sottoSoglia) {
    return {
      attivo: true,
      sottoSoglia9Dipendenti: false,
      annoCorrente: diff1 > 0 ? 1 : diff2 > 0 ? 2 : 3,
      aliquotaAttuale: '10% (Ordinaria > 9 dip.)',
      aliquotaSuccessiva: null,
      dataProssimoScatto: null,
      giorniAlProssimoScatto: null,
      livello: 'INFO',
      messaggio: `Apprendista in azienda con ${totaleDipendentiAttivi} dipendenti (> 9): aliquota INPS ordinaria apprendisti (10%).`,
    }
  }

  // Azienda <= 9 dipendenti: agevolazione 1° anno 1,5%, 2° anno 3%, dal 3° anno 10%
  if (diff1 >= -30 && diff1 <= 45) {
    return {
      attivo: true,
      sottoSoglia9Dipendenti: true,
      annoCorrente: diff1 > 0 ? 1 : 2,
      aliquotaAttuale: diff1 > 0 ? '1,5% (1° anno)' : '3,0% (2° anno)',
      aliquotaSuccessiva: '3,0% (2° anno)',
      dataProssimoScatto: fineAnno1.toLocaleDateString('it-IT'),
      giorniAlProssimoScatto: diff1,
      livello: 'CRITICO',
      messaggio:
        diff1 > 0
          ? `CAMBIO ALIQUOTA APPRENDISTA (≤ 9 dip.): fine 1° anno tra ${diff1} giorni (il ${fineAnno1.toLocaleDateString('it-IT')}) — Aggiornare aliquota INPS ditta da 1,5% a 3% nel programma paghe!`
          : `SCADUTO 1° ANNO APPRENDISTA (il ${fineAnno1.toLocaleDateString('it-IT')}) — Verificare di aver cambiato l'aliquota INPS ditta da 1,5% a 3% nel programma paghe!`,
    }
  }

  if (diff2 >= -30 && diff2 <= 45) {
    return {
      attivo: true,
      sottoSoglia9Dipendenti: true,
      annoCorrente: diff2 > 0 ? 2 : 3,
      aliquotaAttuale: diff2 > 0 ? '3,0% (2° anno)' : '10% (Ordinaria)',
      aliquotaSuccessiva: '10% (Ordinaria apprendisti)',
      dataProssimoScatto: fineAnno2.toLocaleDateString('it-IT'),
      giorniAlProssimoScatto: diff2,
      livello: 'CRITICO',
      messaggio:
        diff2 > 0
          ? `CAMBIO ALIQUOTA APPRENDISTA (≤ 9 dip.): fine 2° anno tra ${diff2} giorni (il ${fineAnno2.toLocaleDateString('it-IT')}) — Aggiornare aliquota INPS ditta da 3% ad aliquota ordinaria apprendisti (10%)!`
          : `SCADUTO 2° ANNO APPRENDISTA (il ${fineAnno2.toLocaleDateString('it-IT')}) — Verificare di aver passato l'aliquota INPS ditta da 3% all'aliquota ordinaria (10%)!`,
    }
  }

  if (diff1 > 45) {
    return {
      attivo: true,
      sottoSoglia9Dipendenti: true,
      annoCorrente: 1,
      aliquotaAttuale: '1,5% (1° anno)',
      aliquotaSuccessiva: '3,0% (2° anno)',
      dataProssimoScatto: fineAnno1.toLocaleDateString('it-IT'),
      giorniAlProssimoScatto: diff1,
      livello: 'INFO',
      messaggio: `Apprendista (≤ 9 dip.) — 1° anno agevolato (aliquota ditta 1,5%). Prossimo cambio al 3% il ${fineAnno1.toLocaleDateString('it-IT')}.`,
    }
  }

  if (diff2 > 45) {
    return {
      attivo: true,
      sottoSoglia9Dipendenti: true,
      annoCorrente: 2,
      aliquotaAttuale: '3,0% (2° anno)',
      aliquotaSuccessiva: '10% (Ordinaria)',
      dataProssimoScatto: fineAnno2.toLocaleDateString('it-IT'),
      giorniAlProssimoScatto: diff2,
      livello: 'INFO',
      messaggio: `Apprendista (≤ 9 dip.) — 2° anno agevolato (aliquota ditta 3%). Passaggio ad aliquota ordinaria il ${fineAnno2.toLocaleDateString('it-IT')}.`,
    }
  }

  return {
    attivo: true,
    sottoSoglia9Dipendenti: true,
    annoCorrente: 3,
    aliquotaAttuale: '10% (Ordinaria)',
    aliquotaSuccessiva: null,
    dataProssimoScatto: null,
    giorniAlProssimoScatto: null,
    livello: 'INFO',
    messaggio: 'Apprendista dal 3° anno in poi — Aliquota INPS ordinaria apprendisti (10%).',
  }
}

/**
 * Calcola lo stato delle Proroghe per contratti a Tempo Determinato (max 4 proroghe — Art. 21 D.Lgs. 81/2015).
 */
export function calcolaAlertProroghe(dipendente: {
  tipoContratto?: string | null
  numeroProroghe?: number | null
  stato?: string | null
}): {
  applicabile: boolean
  usate: number
  massimo: number
  residue: number
  livello: 'CRITICO' | 'ATTENZIONE' | 'OK' | 'NESSUNO'
  messaggio: string | null
} {
  const tipo = (dipendente.tipoContratto || '').toUpperCase()
  if (dipendente.stato === 'CESSATO' || (tipo !== 'TEMPO_DETERMINATO' && tipo !== 'STAGIONALE')) {
    return { applicabile: false, usate: 0, massimo: 4, residue: 4, livello: 'NESSUNO', messaggio: null }
  }
  const usate = Math.max(0, Number(dipendente.numeroProroghe || 0))
  const massimo = 4
  const residue = Math.max(0, massimo - usate)

  if (usate >= massimo) {
    return {
      applicabile: true,
      usate,
      massimo,
      residue: 0,
      livello: 'CRITICO',
      messaggio: `PROROGHE ESAURITE (${usate}/4 — Art. 21 D.Lgs. 81/2015): Non è più possibile prorogare! Alla scadenza occorre trasformare a Tempo Indeterminato o cessare.`,
    }
  }
  if (usate === massimo - 1) {
    return {
      applicabile: true,
      usate,
      massimo,
      residue: 1,
      livello: 'ATTENZIONE',
      messaggio: `Attenzione: ${usate}/4 proroghe già effettuate — Rimane 1 sola proroga disponibile!`,
    }
  }
  return {
    applicabile: true,
    usate,
    massimo,
    residue,
    livello: 'OK',
    messaggio: `Proroghe effettuate: ${usate}/4 (${residue} ancora disponibili).`,
  }
}

export function compilaTemplatePaghe(
  template: string,
  azienda: any,
  dipendente: any,
  override?: {
    retribuzioneLordaMensile?: string
    periodoProva?: string
    noteRetribuzione?: string
    sedeLavoro?: string
  }
): string {
  const fmtData = (d?: string | Date | null) => {
    if (!d) return '___/___/______'
    const dt = new Date(d)
    return isNaN(dt.getTime()) ? '___/___/______' : dt.toLocaleDateString('it-IT')
  }

  const azIndirizzo = [azienda?.indirizzo, azienda?.cap, azienda?.comune, azienda?.provincia ? `(${azienda.provincia})` : '']
    .filter(Boolean)
    .join(' ')
  const dipIndirizzo = [dipendente?.indirizzo, dipendente?.cap, dipendente?.comune, dipendente?.provincia ? `(${dipendente.provincia})` : '']
    .filter(Boolean)
    .join(' ')

  const scadenzaStr = dipendente?.dataScadenzaContratto
    ? ` fino al ${fmtData(dipendente.dataScadenzaContratto)}`
    : ''

  const retribVal =
    override?.retribuzioneLordaMensile ||
    (dipendente?.retribuzioneLordaMensile != null
      ? `€ ${Number(dipendente.retribuzioneLordaMensile).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      : 'come da tabelle minime del CCNL applicato')

  const mappa: Record<string, string> = {
    '{{DATA_OGGI}}': new Date().toLocaleDateString('it-IT'),
    '{{AZIENDA_RAGIONE_SOCIALE}}': azienda?.ragioneSociale || '________________',
    '{{AZIENDA_CF}}': azienda?.codiceFiscale || azienda?.partitaIva || '________________',
    '{{AZIENDA_PIVA}}': azienda?.partitaIva || '________________',
    '{{AZIENDA_INDIRIZZO}}': azIndirizzo || '________________',
    '{{AZIENDA_COMUNE}}': azienda?.comune || '________________',
    '{{AZIENDA_RAPPRESENTANTE}}': azienda?.legaleRappresentante || azienda?.referente || 'il Legale Rappresentante',
    '{{AZIENDA_EMAIL}}': azienda?.pec || azienda?.emailAmministrativa || '________________',
    '{{DIPENDENTE_NOME_COMPLETO}}': `${dipendente?.cognome || ''} ${dipendente?.nome || ''}`.trim() || '________________',
    '{{DIPENDENTE_COGNOME}}': dipendente?.cognome || '',
    '{{DIPENDENTE_NOME}}': dipendente?.nome || '',
    '{{DIPENDENTE_CF}}': dipendente?.codiceFiscale || '________________',
    '{{DIPENDENTE_DATA_NASCITA}}': fmtData(dipendente?.dataNascita),
    '{{DIPENDENTE_LUOGO_NASCITA}}': dipendente?.luogoNascita || '________________',
    '{{DIPENDENTE_INDIRIZZO}}': dipIndirizzo || '________________',
    '{{TIPO_CONTRATTO}}': formatTipoContrattoLabel(dipendente?.tipoContratto),
    '{{DATA_ASSUNZIONE}}': fmtData(dipendente?.dataAssunzione),
    '{{RIGA_SCADENZA}}': scadenzaStr,
    '{{CODICE_UNILAV}}': dipendente?.codiceUnilav || 'In corso di rilascio / da allegare',
    '{{CCNL}}': dipendente?.ccnl || '________________',
    '{{LIVELLO}}': dipendente?.livelloInquadramento || '________________',
    '{{MANSIONE}}': dipendente?.qualificaMansione || '________________',
    '{{SEDE_LAVORO}}': override?.sedeLavoro || dipendente?.sedeLavoro || azIndirizzo || 'sede aziendale',
    '{{ORARIO_TIPO}}': dipendente?.orarioTipo === 'PART_TIME' ? 'Part-Time' : 'Tempo Pieno',
    '{{ORE_SETTIMANALI}}': dipendente?.oreSettimanali ? String(dipendente.oreSettimanali) : '40',
    '{{PERIODO_PROVA}}': override?.periodoProva || dipendente?.periodoProva || 'secondo quanto previsto dal CCNL applicato',
    '{{RETRIBUZIONE_MENSILE}}': retribVal,
    '{{NOTE_RETRIBUZIONE}}': override?.noteRetribuzione || dipendente?.noteRetribuzione || '',
  }

  let out = template
  for (const [k, v] of Object.entries(mappa)) {
    out = out.split(k).join(v)
  }
  return out
}
