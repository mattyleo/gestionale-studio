// src/lib/unilav-parser.ts
// Parser XML per Comunicazioni Obbligatorie UNILAV (Ministero del Lavoro / CO / SARE / SINTESI / Cliclavoro)
// Estrae automaticamente i dati del lavoratore e del rapporto di lavoro per compilare l'anagrafica dipendente

import { XMLParser } from 'fast-xml-parser'

export interface DatiUnilavEstratti {
  codiceUnilav?: string
  tipoComunicazione: 'ASSUNZIONE' | 'PROROGA' | 'TRASFORMAZIONE' | 'CESSAZIONE'
  dataInvioUnilav?: string

  // Dati Datore di Lavoro (per controllo coerenza)
  datoreRagioneSociale?: string
  datoreCodiceFiscale?: string

  // Dati Anagrafici Lavoratore
  cognome: string
  nome: string
  codiceFiscale: string
  sesso?: string
  dataNascita?: string
  luogoNascita?: string
  provinciaNascita?: string
  cittadinanza?: string
  indirizzo?: string
  cap?: string
  comune?: string
  provincia?: string
  email?: string
  telefono?: string

  // Dati Rapporto di Lavoro
  tipoContratto: 'TEMPO_INDETERMINATO' | 'TEMPO_DETERMINATO' | 'APPRENDISTATO' | 'INTERMITTENTE' | 'TIROCINIO' | 'COLLABORAZIONE'
  codiceContrattoMinisteriale?: string
  dataAssunzione?: string
  dataScadenzaContratto?: string
  dataCessazione?: string
  orarioTipo: 'TEMPO_PIENO' | 'PART_TIME'
  oreSettimanali?: number
  percentualePartTime?: number
  ccnl?: string
  livelloInquadramento?: string
  qualificaMansione?: string
  codiceQualificaIstat?: string
  sedeLavoro?: string
  retribuzioneLordaMensile?: number
  ralAnnua?: number

  avvisi: string[]
}

/**
 * Ricerca ricorsiva case-insensitive e insensibile ai trattini/underscore/namespace
 * dentro un oggetto JSON generato da fast-xml-parser.
 */
function normalizzaChiave(k: string): string {
  // Rimuove prefissi namespace (es. "co:codice-fiscale" -> "codicefiscale")
  const senzaNs = k.includes(':') ? k.split(':').pop()! : k
  return senzaNs.replace(/[@_-]/g, '').toLowerCase()
}

function trovaValore(obj: any, chiaviPossibili: string[]): string | undefined {
  if (!obj || typeof obj !== 'object') return undefined
  const targetSet = new Set(chiaviPossibili.map(normalizzaChiave))

  // Prima controlla le chiavi dirette
  for (const [k, v] of Object.entries(obj)) {
    if (targetSet.has(normalizzaChiave(k))) {
      if (typeof v === 'string' || typeof v === 'number') {
        const s = String(v).trim()
        if (s) return s
      } else if (v && typeof v === 'object' && '#text' in v) {
        const s = String((v as any)['#text']).trim()
        if (s) return s
      }
    }
  }

  // Poi cerca ricorsivamente nei figli
  for (const v of Object.values(obj)) {
    if (v && typeof v === 'object') {
      if (Array.isArray(v)) {
        for (const item of v) {
          const found = trovaValore(item, chiaviPossibili)
          if (found) return found
        }
      } else {
        const found = trovaValore(v, chiaviPossibili)
        if (found) return found
      }
    }
  }
  return undefined
}

function trovaSezione(obj: any, nomiSezione: string[]): any {
  if (!obj || typeof obj !== 'object') return undefined
  const targetSet = new Set(nomiSezione.map(normalizzaChiave))

  for (const [k, v] of Object.entries(obj)) {
    if (targetSet.has(normalizzaChiave(k)) && v && typeof v === 'object') {
      return Array.isArray(v) ? v[0] : v
    }
  }
  for (const v of Object.values(obj)) {
    if (v && typeof v === 'object') {
      if (Array.isArray(v)) {
        for (const item of v) {
          const found = trovaSezione(item, nomiSezione)
          if (found) return found
        }
      } else {
        const found = trovaSezione(v, nomiSezione)
        if (found) return found
      }
    }
  }
  return undefined
}

/**
 * Converte vari formati data (YYYY-MM-DD, DD/MM/YYYY, YYYYMMDD, ISO) in YYYY-MM-DD
 */
function normalizzaData(raw?: string): string | undefined {
  if (!raw) return undefined
  const s = raw.trim()
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10)
  const mIt = s.match(/^(\d{2})[/.-](\d{2})[/.-](\d{4})$/)
  if (mIt) return `${mIt[3]}-${mIt[2]}-${mIt[1]}`
  const mCompact = s.match(/^(\d{4})(\d{2})(\d{2})$/)
  if (mCompact) return `${mCompact[1]}-${mCompact[2]}-${mCompact[3]}`
  return undefined
}

function normalizzaNumero(raw?: string): number | undefined {
  if (!raw) return undefined
  const pulito = raw.replace(/[€\s]/g, '').replace(/\.(?=\d{3}(?:[,.]|$))/g, '').replace(',', '.')
  const n = parseFloat(pulito)
  return isNaN(n) ? undefined : n
}

/**
 * Mappa i codici ministeriali UNILAV / CO nella tipologia contrattuale del gestionale
 */
function mappaTipoContratto(codice?: string, haDataFine?: boolean): DatiUnilavEstratti['tipoContratto'] {
  if (!codice) return haDataFine ? 'TEMPO_DETERMINATO' : 'TEMPO_INDETERMINATO'
  const c = codice.toUpperCase().trim()

  if (c.includes('APPREND') || c.startsWith('A.03')) return 'APPRENDISTATO'
  if (c.includes('INTERMITT') || c.includes('CHIAMATA') || c.startsWith('A.04') || c.startsWith('A.05')) return 'INTERMITTENTE'
  if (c.includes('TIROCIN') || c.includes('STAGE') || c.startsWith('I.01') || c.startsWith('I.02')) return 'TIROCINIO'
  if (c.includes('COLLAB') || c.includes('COCOCO') || c.startsWith('B.')) return 'COLLABORAZIONE'
  if (c.includes('DETERMINAT') || c.startsWith('A.02')) return 'TEMPO_DETERMINATO'
  if (c.includes('INDETERMINAT') || c.startsWith('A.01')) return 'TEMPO_INDETERMINATO'

  return haDataFine ? 'TEMPO_DETERMINATO' : 'TEMPO_INDETERMINATO'
}

export function parseXmlUnilav(xmlContent: string): DatiUnilavEstratti {
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '@_',
    parseTagValue: false,
    trimValues: true,
  })

  const parsed = parser.parse(xmlContent)
  const avvisi: string[] = []

  // Individua le sezioni principali del tracciato UNILAV / CO
  const sezLavoratore =
    trovaSezione(parsed, ['Lavoratore', 'DatiLavoratore', 'Dipendente', 'SoggettoLavoratore']) || parsed
  const sezDatore =
    trovaSezione(parsed, ['DatoreLavoro', 'DatoreDiLavoro', 'Azienda', 'SoggettoDatore'])
  const sezInizio =
    trovaSezione(parsed, ['InizioRapporto', 'Assunzione', 'RapportoLavoro', 'DatiRapporto', 'Contratto'])
  const sezProroga = trovaSezione(parsed, ['Proroga', 'DatiProroga'])
  const sezTrasformazione = trovaSezione(parsed, ['Trasformazione', 'DatiTrasformazione'])
  const sezCessazione = trovaSezione(parsed, ['Cessazione', 'DatiCessazione'])
  const sezSede = trovaSezione(parsed, ['SedeLavoro', 'LuogoLavoro', 'UnitaOperativa'])
  const sezIndirizzoLav =
    trovaSezione(sezLavoratore, ['IndirizzoLavoratore', 'Domicilio', 'Residenza', 'Indirizzo']) || sezLavoratore

  // Tipo comunicazione
  let tipoComunicazione: DatiUnilavEstratti['tipoComunicazione'] = 'ASSUNZIONE'
  if (sezCessazione) tipoComunicazione = 'CESSAZIONE'
  else if (sezProroga) tipoComunicazione = 'PROROGA'
  else if (sezTrasformazione) tipoComunicazione = 'TRASFORMAZIONE'
  else {
    const tipoRaw = trovaValore(parsed, ['tipoComunicazione', 'tipo-comunicazione', 'TipoModulo'])?.toUpperCase() || ''
    if (tipoRaw.includes('CESS')) tipoComunicazione = 'CESSAZIONE'
    else if (tipoRaw.includes('PROR')) tipoComunicazione = 'PROROGA'
    else if (tipoRaw.includes('TRASF')) tipoComunicazione = 'TRASFORMAZIONE'
  }

  const sezRapporto = sezProroga || sezTrasformazione || sezCessazione || sezInizio || parsed

  // Estrazione Dati Lavoratore
  const cognome = trovaValore(sezLavoratore, ['cognome', 'Cognome']) || ''
  const nome = trovaValore(sezLavoratore, ['nome', 'Nome']) || ''
  const codiceFiscale = (trovaValore(sezLavoratore, ['codice-fiscale', 'codiceFiscale', 'CF']) || '').toUpperCase()
  const sesso = trovaValore(sezLavoratore, ['sesso', 'Sesso'])?.toUpperCase()
  const dataNascita = normalizzaData(trovaValore(sezLavoratore, ['data-nascita', 'dataNascita', 'datanascita']))
  const luogoNascita = trovaValore(sezLavoratore, ['comune-nascita', 'comuneNascita', 'luogo-nascita', 'luogoNascita', 'comunenascita'])
  const provinciaNascita = trovaValore(sezLavoratore, ['provincia-nascita', 'provinciaNascita'])
  const cittadinanza = trovaValore(sezLavoratore, ['cittadinanza', 'Cittadinanza']) || 'ITALIANA'

  const indirizzo = trovaValore(sezIndirizzoLav, ['indirizzo', 'Indirizzo', 'via', 'toponimo'])
  const cap = trovaValore(sezIndirizzoLav, ['cap', 'CAP'])
  const comune = trovaValore(sezIndirizzoLav, ['comune', 'Comune', 'comune-domicilio', 'comune-residenza'])
  const provincia = trovaValore(sezIndirizzoLav, ['provincia', 'Provincia'])
  const email = trovaValore(sezLavoratore, ['email', 'e-mail', 'posta-elettronica'])
  const telefono = trovaValore(sezLavoratore, ['telefono', 'cellulare', 'recapito-telefonico'])

  // Estrazione Dati Rapporto di Lavoro
  const codiceUnilav = trovaValore(parsed, [
    'codiceComunicazione',
    'codice-comunicazione',
    'codiceUnilav',
    'codice-unilav',
    'idComunicazione',
  ])
  const dataInvioUnilav = normalizzaData(
    trovaValore(parsed, ['dataInvio', 'data-invio', 'dataComunicazione', 'data-comunicazione'])
  )

  const dataAssunzione = normalizzaData(
    trovaValore(sezRapporto, ['data-inizio', 'dataInizio', 'data-assunzione', 'dataAssunzione', 'data-decorrenza']) ||
      trovaValore(parsed, ['data-inizio', 'dataInizio', 'data-assunzione'])
  )
  const dataScadenzaContratto = normalizzaData(
    trovaValore(sezRapporto, [
      'data-fine-proroga',
      'dataFineProroga',
      'data-fine',
      'dataFine',
      'data-fine-rapporto',
      'dataFineRapporto',
      'data-scadenza',
    ])
  )
  const dataCessazione =
    tipoComunicazione === 'CESSAZIONE'
      ? normalizzaData(
          trovaValore(sezCessazione || sezRapporto, ['data-cessazione', 'dataCessazione', 'data-fine', 'dataFine'])
        )
      : undefined

  const codiceContrattoMinisteriale = trovaValore(sezRapporto, [
    'tipo-contratto',
    'tipoContratto',
    'tipologia-contrattuale',
    'tipologiaContrattuale',
    'codice-contratto',
  ])
  const tipoContratto = mappaTipoContratto(codiceContrattoMinisteriale, Boolean(dataScadenzaContratto))

  const tipoOrarioRaw = (
    trovaValore(sezRapporto, ['tipo-orario', 'tipoOrario', 'orario', 'Orario']) || ''
  ).toUpperCase()
  const oreSettimanali = normalizzaNumero(
    trovaValore(sezRapporto, ['ore-settimanali', 'oreSettimanali', 'ore-settimanali-medie', 'oreSettimanaliMedie'])
  )
  const orarioTipo: DatiUnilavEstratti['orarioTipo'] =
    tipoOrarioRaw.includes('PART') ||
    tipoOrarioRaw === 'P' ||
    tipoOrarioRaw.startsWith('P.') ||
    (oreSettimanali !== undefined && oreSettimanali > 0 && oreSettimanali < 36)
      ? 'PART_TIME'
      : 'TEMPO_PIENO'

  const percentualePartTime =
    orarioTipo === 'PART_TIME' && oreSettimanali ? Math.round((oreSettimanali / 40) * 10000) / 100 : undefined

  const ccnl = trovaValore(sezRapporto, ['ccnl', 'CCNL', 'contratto-collettivo', 'codice-ccnl', 'descrizione-ccnl'])
  const livelloInquadramento = trovaValore(sezRapporto, [
    'livello-inquadramento',
    'livelloInquadramento',
    'livello',
    'inquadramento',
  ])
  const qualificaMansione = trovaValore(sezRapporto, [
    'descrizione-qualifica',
    'descrizioneQualifica',
    'mansione',
    'qualifica',
    'qualifica-professionale',
  ])
  const codiceQualificaIstat = trovaValore(sezRapporto, [
    'qualifica-istat',
    'codice-qualifica',
    'qualificaProfessionale',
    'codice-cp2011',
  ])

  const sedeComune = sezSede ? trovaValore(sezSede, ['comune', 'Comune']) : undefined
  const sedeIndirizzo = sezSede ? trovaValore(sezSede, ['indirizzo', 'Indirizzo', 'via']) : undefined
  const sedeLavoro =
    [sedeIndirizzo, sedeComune].filter(Boolean).join(', ') ||
    trovaValore(sezRapporto, ['sede-lavoro', 'sedeLavoro', 'comune-sede-lavoro'])

  const retribuzioneRaw = normalizzaNumero(
    trovaValore(sezRapporto, [
      'retribuzione',
      'retribuzione-compenso',
      'retribuzioneCompenso',
      'retribuzione-lorda',
      'compenso',
    ])
  )
  // Nell'UNILAV la retribuzione è spesso indicata come RAL annua (es. > 8000) o mensile
  let ralAnnua: number | undefined
  let retribuzioneLordaMensile: number | undefined
  if (retribuzioneRaw && retribuzioneRaw > 0) {
    if (retribuzioneRaw >= 7000) {
      ralAnnua = retribuzioneRaw
      retribuzioneLordaMensile = Math.round((retribuzioneRaw / 13) * 100) / 100
    } else {
      retribuzioneLordaMensile = retribuzioneRaw
    }
  }

  const datoreRagioneSociale = sezDatore
    ? trovaValore(sezDatore, ['denominazione', 'ragione-sociale', 'ragioneSociale'])
    : undefined
  const datoreCodiceFiscale = sezDatore
    ? trovaValore(sezDatore, ['codice-fiscale', 'codiceFiscale', 'partita-iva'])?.toUpperCase()
    : undefined

  if (!codiceFiscale) avvisi.push('Codice Fiscale del lavoratore non individuato automaticamente nel file XML.')
  if (!cognome || !nome) avvisi.push('Cognome o Nome del lavoratore incompleti: verifica i campi prima di salvare.')
  if (!dataAssunzione && tipoComunicazione === 'ASSUNZIONE') {
    avvisi.push('Data di inizio rapporto non individuata nell\'XML: inseriscila manualmente prima di confermare.')
  }

  return {
    codiceUnilav,
    tipoComunicazione,
    dataInvioUnilav,
    datoreRagioneSociale,
    datoreCodiceFiscale,
    cognome,
    nome,
    codiceFiscale,
    sesso,
    dataNascita,
    luogoNascita,
    provinciaNascita,
    cittadinanza,
    indirizzo,
    cap,
    comune,
    provincia,
    email,
    telefono,
    tipoContratto,
    codiceContrattoMinisteriale,
    dataAssunzione,
    dataScadenzaContratto,
    dataCessazione,
    orarioTipo,
    oreSettimanali,
    percentualePartTime,
    ccnl,
    livelloInquadramento,
    qualificaMansione,
    codiceQualificaIstat,
    sedeLavoro,
    retribuzioneLordaMensile,
    ralAnnua,
    avvisi,
  }
}
