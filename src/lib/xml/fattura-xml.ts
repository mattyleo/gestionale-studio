// src/lib/xml/fattura-xml.ts
// Generatore XML FatturaPA v1.2 conforme allo schema ufficiale AdE
// Riferimento: https://www.agenziaentrate.gov.it/portale/web/english/electronic-invoicing

import { create } from 'xmlbuilder2'

export interface DatiEmittente {
  denominazione: string
  codiceFiscale: string
  partitaIva?: string | null
  indirizzo: string
  cap: string
  comune: string
  provincia: string
  paese: string
  telefono?: string | null
  email?: string | null
  pec?: string | null
  regimeFiscale: string     // es. RF19
  cassaPrevidenziale?: string | null // es. TC02
  aliquotaCassa: number     // es. 4
  iban?: string | null
}

export interface DatiCliente {
  ragioneSociale: string
  tipoSoggetto: string
  codiceFiscale?: string | null
  partitaIva?: string | null
  indirizzo?: string | null
  cap?: string | null
  comune?: string | null
  provincia?: string | null
  paese?: string | null
  codiceDestinatarioSdi?: string | null
  pec?: string | null
}

export interface RigaFattura {
  numero: number
  descrizione: string
  quantita: number
  unitaMisura?: string
  prezzoUnitario: number
  importo: number
  aliquotaIva: string   // es. "0.00"
  naturaIva?: string    // es. "N2.2"
}

export interface DatiFattura {
  numeroCompleto: string  // es. "FT 1/2026"
  numero: number          // es. 1
  sezionale: string       // es. "FT"
  anno: number            // es. 2026
  dataDocumento: Date
  dataScadenza?: Date | null
  modalitaPagamento: string   // es. "MP05"
  terminiPagamento: number    // giorni
  ibanDestinatario?: string | null
  imponibile: number
  totaleCassa: number
  totaleIva: number
  bollo: number
  totaleDocumento: number
  note?: string | null
  righe: RigaFattura[]
  emittente: DatiEmittente
  cliente: DatiCliente
}

/**
 * Pulisce una stringa per i tipi LatinType di FatturaPA (es. String100LatinType, String200LatinType).
 * Sostituisce caratteri tipografici speciali (trattini lunghi em-dash, virgolette curve) con ASCII standard,
 * rimuove ritorni a capo (\r, \n, \t) e limita la lunghezza massima.
 */
export function cleanLatinString(str: string, maxLen = 100): string {
  if (!str) return ''
  return str
    .replace(/[\u2010\u2011\u2012\u2013\u2014\u2015]/g, '-') // dash / em-dash / en-dash -> '-'
    .replace(/[\u2018\u2019\u201A\u201B]/g, "'")             // single quotes -> "'"
    .replace(/[\u201C\u201D\u201E\u201F]/g, '"')             // double quotes -> '"'
    .replace(/[\u2026]/g, '...')                             // ellipsis -> '...'
    .replace(/[\r\n\t]+/g, ' ')                               // a capo / tab -> spazio
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '')                   // caratteri ammessi in BasicLatin e Latin-1 Supplement
    .replace(/\s+/g, ' ')                                     // collassa spazi multipli
    .trim()
    .substring(0, maxLen)
}

/**
 * Formatta una data in formato FatturaPA: YYYY-MM-DD
 */
function formatDataXml(d: Date): string {
  return d.toISOString().split('T')[0]
}

/**
 * Formatta un numero in formato FatturaPA: decimale con punto, 2 cifre
 */
function formatImporto(n: number): string {
  return n.toFixed(2)
}

/**
 * Ricava l'ID fiscale del cliente per l'XML
 */
function getIdFiscaleCliente(cliente: DatiCliente): { idPaese: string; idCodice: string } | null {
  if (cliente.partitaIva) {
    return { idPaese: cliente.paese || 'IT', idCodice: cliente.partitaIva }
  }
  return null
}

/**
 * Normalizza il codice Natura IVA secondo lo schema FatturaPA v1.2.2 (rifiuta codici obsoleti come N2/N3/N6).
 * Riconosce automaticamente righe Art. 15 (N1) anche se non impostate esplicitamente.
 */
function normalizzaNaturaIva(naturaRaw?: string | null, descrizione = ''): string {
  const desc = (descrizione || '').toLowerCase()
  const isArt15Desc =
    desc.includes('art. 15') ||
    desc.includes('art.15') ||
    desc.includes('articolo 15') ||
    desc.includes('spese vive') ||
    desc.includes('spese anticipate') ||
    desc.includes('sanzione')

  const raw = (naturaRaw || '').trim().toUpperCase()
  if (isArt15Desc && (!raw || raw === 'N2' || raw === 'N2.2')) return 'N1'

  const valid = new Set([
    'N1', 'N2.1', 'N2.2',
    'N3.1', 'N3.2', 'N3.3', 'N3.4', 'N3.5', 'N3.6',
    'N4', 'N5',
    'N6.1', 'N6.2', 'N6.3', 'N6.4', 'N6.5', 'N6.6', 'N6.7', 'N6.8', 'N6.9',
    'N7',
  ])
  if (valid.has(raw)) return raw
  if (raw === 'N2') return 'N2.2'
  if (raw === 'N3') return 'N3.1'
  if (raw === 'N6') return 'N6.9'
  return 'N2.2'
}

/**
 * Genera l'XML FatturaPA v1.2 conforme allo schema ufficiale
 * Restituisce la stringa XML completa
 */
export function generaFatturaXML(dati: DatiFattura): string {
  const { emittente, cliente, righe } = dati

  // Numero progressivo per il file (es. "IT05389400481_FT00001.xml")
  const pIva = emittente.partitaIva || emittente.codiceFiscale
  const progFile = `FT${String(dati.numero).padStart(5, '0')}`
  const nomeFile = `${pIva}_${progFile}`

  // FormatoTrasmissione: FPA12 per PA (6 caratteri), FPR12 per privati/imprese (7 caratteri)
  const codDestRaw = (cliente.codiceDestinatarioSdi || '').trim().toUpperCase()
  const isPA = codDestRaw.length === 6
  const formatoTrasmissione = isPA ? 'FPA12' : 'FPR12'
  const codDest = codDestRaw || (isPA ? '000000' : '0000000')

  const root = create({ version: '1.0', encoding: 'UTF-8' })
    .ele('p:FatturaElettronica', {
      'versione': formatoTrasmissione,
      'xmlns:p': 'http://ivaservizi.agenziaentrate.gov.it/docs/xsd/fatture/v1.2',
      'xmlns:ds': 'http://www.w3.org/2000/09/xmldsig#',
      'xmlns:xsi': 'http://www.w3.org/2001/XMLSchema-instance',
      'xsi:schemaLocation': 'http://ivaservizi.agenziaentrate.gov.it/docs/xsd/fatture/v1.2 http://www.fatturapa.gov.it/export/fatturazione/sdi/fatturapa/v1.2/Schema_del_file_xml_FatturaPA_versione_1.2.xsd',
    })

  // ─── FatturaElettronicaHeader ───────────────────────────────────────
  const header = root.ele('FatturaElettronicaHeader')

  // DatiTrasmissione
  const datiTrasmissione = header.ele('DatiTrasmissione')
  datiTrasmissione.ele('IdTrasmittente')
    .ele('IdPaese').txt('IT').up()
    .ele('IdCodice').txt((emittente.partitaIva || emittente.codiceFiscale).replace(/\s/g, '')).up()
    .up()
  datiTrasmissione.ele('ProgressivoInvio').txt(progFile)
  datiTrasmissione.ele('FormatoTrasmissione').txt(formatoTrasmissione)
  datiTrasmissione.ele('CodiceDestinatario').txt(codDest)

  // ContattiTrasmittente (opzionale)
  if (emittente.email || emittente.pec) {
    const contatti = datiTrasmissione.ele('ContattiTrasmittente')
    if (emittente.telefono) contatti.ele('Telefono').txt(emittente.telefono)
    if (emittente.email) contatti.ele('Email').txt(emittente.email)
  }

  // Se c'è PEC del destinatario, usarla
  if (cliente.pec && (!cliente.codiceDestinatarioSdi || codDest === '0000000')) {
    datiTrasmissione.ele('PECDestinatario').txt(cliente.pec.trim())
  }

  // CedentePrestatore (emittente)
  const cedente = header.ele('CedentePrestatore')
  const datiAnagCedente = cedente.ele('DatiAnagrafici')
  const idFiscaleCedente = datiAnagCedente.ele('IdFiscaleIVA')
  idFiscaleCedente.ele('IdPaese').txt('IT')
  idFiscaleCedente.ele('IdCodice').txt((emittente.partitaIva || emittente.codiceFiscale).replace(/\s/g, ''))

  if (emittente.codiceFiscale && emittente.partitaIva) {
    datiAnagCedente.ele('CodiceFiscale').txt(emittente.codiceFiscale.replace(/\s/g, '').toUpperCase())
  }

  datiAnagCedente.ele('Anagrafica').ele('Denominazione').txt(emittente.denominazione)
  datiAnagCedente.ele('RegimeFiscale').txt(emittente.regimeFiscale || 'RF19')

  const sedeCedente = cedente.ele('Sede')
  sedeCedente.ele('Indirizzo').txt(emittente.indirizzo)
  sedeCedente.ele('CAP').txt(emittente.cap)
  sedeCedente.ele('Comune').txt(emittente.comune)
  if (emittente.provincia) sedeCedente.ele('Provincia').txt(emittente.provincia)
  sedeCedente.ele('Nazione').txt(emittente.paese || 'IT')

  if (emittente.telefono || emittente.email) {
    const contattiCedente = cedente.ele('Contatti')
    if (emittente.telefono) contattiCedente.ele('Telefono').txt(emittente.telefono)
    if (emittente.email) contattiCedente.ele('Email').txt(emittente.email)
  }

  // CessionarioCommittente (cliente)
  const cessionario = header.ele('CessionarioCommittente')
  const datiAnagCess = cessionario.ele('DatiAnagrafici')

  const idFiscaleCliente = getIdFiscaleCliente(cliente)
  if (idFiscaleCliente && idFiscaleCliente.idCodice.trim()) {
    const idFisc = datiAnagCess.ele('IdFiscaleIVA')
    idFisc.ele('IdPaese').txt(idFiscaleCliente.idPaese)
    idFisc.ele('IdCodice').txt(idFiscaleCliente.idCodice.replace(/\s/g, ''))
  }

  if (cliente.codiceFiscale && cliente.codiceFiscale.trim()) {
    datiAnagCess.ele('CodiceFiscale').txt(cliente.codiceFiscale.replace(/\s/g, '').toUpperCase())
  }

  // Anagrafica cliente: Persona fisica usa Nome/Cognome, altri Denominazione
  const anagCess = datiAnagCess.ele('Anagrafica')
  if (cliente.tipoSoggetto === 'PERSONA_FISICA' && cliente.ragioneSociale.trim().includes(' ')) {
    const parti = cliente.ragioneSociale.trim().split(/\s+/)
    anagCess.ele('Nome').txt(parti[0])
    anagCess.ele('Cognome').txt(parti.slice(1).join(' '))
  } else {
    anagCess.ele('Denominazione').txt(cliente.ragioneSociale)
  }

  // Sede cliente
  const sedeCess = cessionario.ele('Sede')
  sedeCess.ele('Indirizzo').txt(cliente.indirizzo || 'N/D')
  sedeCess.ele('CAP').txt(cliente.cap || '00000')
  sedeCess.ele('Comune').txt(cliente.comune || 'N/D')
  if (cliente.provincia) sedeCess.ele('Provincia').txt(cliente.provincia)
  sedeCess.ele('Nazione').txt(cliente.paese || 'IT')

  // ─── FatturaElettronicaBody ─────────────────────────────────────────
  const body = root.ele('FatturaElettronicaBody')

  // DatiGenerali
  const datiGen = body.ele('DatiGenerali')
  const datiGenDoc = datiGen.ele('DatiGeneraliDocumento')
  datiGenDoc.ele('TipoDocumento').txt('TD01') // Fattura ordinaria
  datiGenDoc.ele('Divisa').txt('EUR')
  datiGenDoc.ele('Data').txt(formatDataXml(dati.dataDocumento))
  datiGenDoc.ele('Numero').txt(String(dati.numero))

  // Verifica se è una fattura di sole spese Art. 15 (esenti da bollo ex art. 5 Tab. B DPR 642/72)
  const isSoloArt15 = righe.length > 0 && righe.every(
    r => r.naturaIva === 'N1' ||
      r.descrizione.toLowerCase().includes('art. 15') ||
      r.descrizione.toLowerCase().includes('art.15') ||
      r.descrizione.toLowerCase().includes('spese vive') ||
      r.descrizione.toLowerCase().includes('sanzione')
  )

  // Bollo virtuale: rispetta ESATTAMENTE il bollo calcolato/confermato sulla fattura
  // (non aggiunge mai 2€ se la fattura è stata impostata senza bollo, sotto soglia 77,47€, o sole spese Art. 15)
  const bolloVal = !isSoloArt15 && dati.bollo > 0 ? dati.bollo : 0

  // 1. DatiBollo (DEVE precedere DatiCassaPrevidenziale, ImportoTotaleDocumento e Causale da schema XSD AdE)
  if (bolloVal > 0) {
    const bolloEle = datiGenDoc.ele('DatiBollo')
    bolloEle.ele('BolloVirtuale').txt('SI')
    bolloEle.ele('ImportoBollo').txt(formatImporto(bolloVal))
  }

  // 2. DatiCassaPrevidenziale (DEVE precedere ImportoTotaleDocumento e Causale da schema XSD AdE)
  if (!isSoloArt15 && dati.totaleCassa > 0 && dati.imponibile > 0 && emittente.cassaPrevidenziale) {
    const cassa = datiGenDoc.ele('DatiCassaPrevidenziale')
    cassa.ele('TipoCassa').txt(emittente.cassaPrevidenziale) // TC02
    cassa.ele('AlCassa').txt(formatImporto(emittente.aliquotaCassa)) // 4.00
    cassa.ele('ImportoContributoCassa').txt(formatImporto(dati.totaleCassa))
    cassa.ele('ImponibileCassa').txt(formatImporto(dati.imponibile))
    cassa.ele('AliquotaIVA').txt('0.00')
    cassa.ele('Natura').txt('N2.2')
  }

  // 3. ImportoTotaleDocumento (deve precedere Causale)
  datiGenDoc.ele('ImportoTotaleDocumento').txt(formatImporto(dati.totaleDocumento))

  // 4. Causale (dopo ImportoTotaleDocumento da schema XSD AdE)
  const causaleForfettario =
    "Operazione non soggetta a ritenuta alla fonte a titolo di acconto ai sensi dell'articolo 1, comma 67, l. n. 190 del 2014 e successive modificazioni"
  datiGenDoc.ele('Causale').txt(cleanLatinString(causaleForfettario, 200))

  if (dati.note && dati.note.trim() && dati.note.trim() !== causaleForfettario) {
    datiGenDoc.ele('Causale').txt(cleanLatinString(dati.note, 200))
  }

  // DatiBeniServizi — righe prestazioni
  const datiBeni = body.ele('DatiBeniServizi')

  // Assicura che la riga "addebito bolli" 2€ N2.2 sia presente SOLO se il bollo è dovuto (e mai su sole spese Art. 15)
  const righeFinali = [...righe]
  const haRigaBollo = righeFinali.some(
    r => r.descrizione.toLowerCase().includes('bolli') || r.descrizione.toLowerCase().includes('bollo')
  )
  if (!haRigaBollo && bolloVal > 0 && !isSoloArt15) {
    righeFinali.push({
      numero: righeFinali.length + 1,
      descrizione: 'addebito bolli',
      quantita: 1,
      prezzoUnitario: bolloVal,
      importo: bolloVal,
      aliquotaIva: '0',
      naturaIva: 'N2.2',
    })
  }

  for (let i = 0; i < righeFinali.length; i++) {
    const riga = righeFinali[i]
    const aliqNum = parseFloat(String(riga.aliquotaIva || '0').replace(',', '.'))
    const hasIva = !isNaN(aliqNum) && aliqNum > 0
    const dettaglio = datiBeni.ele('DettaglioLinee')
    dettaglio.ele('NumeroLinea').txt(String(i + 1))
    dettaglio.ele('Descrizione').txt(cleanLatinString(riga.descrizione, 1000))
    dettaglio.ele('Quantita').txt(formatImporto(riga.quantita))
    if (riga.unitaMisura) dettaglio.ele('UnitaMisura').txt(cleanLatinString(riga.unitaMisura, 10))
    dettaglio.ele('PrezzoUnitario').txt(formatImporto(riga.prezzoUnitario))
    dettaglio.ele('PrezzoTotale').txt(formatImporto(riga.importo))
    dettaglio.ele('AliquotaIVA').txt(formatImporto(hasIva ? aliqNum : 0))
    // Schema FatturaPA v1.2.2 + Aruba: <Natura> va emesso SOLO quando AliquotaIVA == 0.00, con codice esatto (N1, N2.2, ecc.)
    if (!hasIva) {
      dettaglio.ele('Natura').txt(normalizzaNaturaIva(riga.naturaIva, riga.descrizione))
    }
  }

  // DatiRiepilogo IVA — raggruppamento conforme a FatturaPA v1.2.2 e importazione Aruba
  // 1. Righe imponibili (AliquotaIVA > 0): con Imposta calcolata ed EsigibilitaIVA = 'I' (senza Natura)
  const gruppiConIva = new Map<string, number>()
  const gruppiSenzaIva = new Map<string, number>()

  for (const r of righeFinali) {
    const aliqNum = parseFloat(String(r.aliquotaIva || '0').replace(',', '.'))
    if (!isNaN(aliqNum) && aliqNum > 0) {
      const key = aliqNum.toFixed(2)
      gruppiConIva.set(key, (gruppiConIva.get(key) || 0) + Number(r.importo))
    } else {
      const nat = normalizzaNaturaIva(r.naturaIva, r.descrizione)
      gruppiSenzaIva.set(nat, (gruppiSenzaIva.get(nat) || 0) + Number(r.importo))
    }
  }

  // Aggiunge la Cassa Previdenziale al riepilogo N2.2 (per regime forfettario RF19)
  if (!isSoloArt15 && (dati.totaleCassa || 0) > 0) {
    gruppiSenzaIva.set('N2.2', (gruppiSenzaIva.get('N2.2') || 0) + Number(dati.totaleCassa))
  }

  const riferimentiNormativi: Record<string, string> = {
    'N1': 'Escluso ex art. 15 DPR 633/72',
    'N2.1': 'Non soggetto ex artt. 7-7septies DPR 633/72',
    'N2.2': 'Art. 1 c. 58 L. 190/2014 - Regime forfetario',
    'N3.1': 'Non imponibile esportazione art. 8 DPR 633/72',
    'N3.2': 'Non imponibile cessione intra art. 41 DL 331/93',
    'N3.5': 'Non imponibile con dichiarazione intento art. 8 c. 1 lett. c',
    'N4': 'Esente ex art. 10 DPR 633/72',
    'N5': 'Regime del margine DL 41/1995',
    'N6.3': 'Inversione contabile subappalto edile art. 17 c. 6 lett. a',
    'N6.7': 'Inversione contabile pulizie/impianti art. 17 c. 6 lett. a-ter',
  }

  // Emette DatiRiepilogo per aliquote imponibili (> 0%)
  for (const [aliqStr, impTot] of gruppiConIva.entries()) {
    if (impTot <= 0) continue
    const aliqNum = parseFloat(aliqStr)
    const imposta = Math.round(impTot * aliqNum) / 100
    const riep = datiBeni.ele('DatiRiepilogo')
    riep.ele('AliquotaIVA').txt(aliqStr)
    riep.ele('ImponibileImporto').txt(formatImporto(impTot))
    riep.ele('Imposta').txt(formatImporto(imposta))
    riep.ele('EsigibilitaIVA').txt('I')
  }

  // Emette DatiRiepilogo per operazioni senza IVA (0.00% + Natura + RiferimentoNormativo obbligatorio per Aruba)
  for (const [nat, impTot] of gruppiSenzaIva.entries()) {
    if (impTot <= 0) continue
    const riep = datiBeni.ele('DatiRiepilogo')
    riep.ele('AliquotaIVA').txt('0.00')
    riep.ele('Natura').txt(nat)
    riep.ele('ImponibileImporto').txt(formatImporto(impTot))
    riep.ele('Imposta').txt('0.00')
    riep.ele('RiferimentoNormativo').txt(
      cleanLatinString(riferimentiNormativi[nat] || `Operazione senza IVA - Natura ${nat}`, 100)
    )
  }

  // DatiPagamento
  const datiPagamento = body.ele('DatiPagamento')
  datiPagamento.ele('CondizioniPagamento').txt('TP02') // Pagamento completo

  const dettaglioPag = datiPagamento.ele('DettaglioPagamento')
  dettaglioPag.ele('ModalitaPagamento').txt(dati.modalitaPagamento || 'MP05')
  if (dati.dataScadenza) {
    dettaglioPag.ele('DataScadenzaPagamento').txt(formatDataXml(dati.dataScadenza))
  }
  dettaglioPag.ele('ImportoPagamento').txt(formatImporto(dati.totaleDocumento))
  if (dati.ibanDestinatario) {
    dettaglioPag.ele('IBAN').txt(dati.ibanDestinatario)
  }

  // Genera XML come stringa
  return root.end({ prettyPrint: true })
}

/**
 * Valida l'XML generato (verifica struttura minima)
 * Ritorna lista di errori trovati (array vuoto = valido)
 */
export function validaFatturaXML(xml: string): string[] {
  const errori: string[] = []

  const campiObbligatori = [
    'FatturaElettronica',
    'FatturaElettronicaHeader',
    'FatturaElettronicaBody',
    'DatiTrasmissione',
    'CedentePrestatore',
    'CessionarioCommittente',
    'DatiGenerali',
    'DatiBeniServizi',
    'DatiPagamento',
    'TipoDocumento',
    'Data',
    'Numero',
    'ImportoTotaleDocumento',
    'AliquotaIVA',
    'ModalitaPagamento',
  ]

  for (const campo of campiObbligatori) {
    const regex = new RegExp(`<(?:[a-zA-Z0-9_]+:)?${campo}[\\s>]`)
    if (!regex.test(xml)) {
      errori.push(`Campo obbligatorio mancante: <${campo}>`)
    }
  }

  // Verifica che il totale non sia zero
  const matchTotale = xml.match(/<ImportoTotaleDocumento>([\d.]+)<\/ImportoTotaleDocumento>/)
  if (matchTotale && parseFloat(matchTotale[1]) === 0) {
    errori.push('ImportoTotaleDocumento è zero')
  }

  // Verifica sequenza XSD AdE in DatiGeneraliDocumento:
  // DatiBollo e DatiCassaPrevidenziale DEVONO precedere ImportoTotaleDocumento e Causale
  const posBollo = xml.indexOf('<DatiBollo>')
  const posCassa = xml.indexOf('<DatiCassaPrevidenziale>')
  const posTotale = xml.indexOf('<ImportoTotaleDocumento>')
  const posCausale = xml.indexOf('<Causale>')

  if (posBollo !== -1 && posTotale !== -1 && posBollo > posTotale) {
    errori.push('Sequenza XSD non valida: DatiBollo deve precedere ImportoTotaleDocumento')
  }
  if (posBollo !== -1 && posCausale !== -1 && posBollo > posCausale) {
    errori.push('Sequenza XSD non valida: DatiBollo deve precedere Causale')
  }
  if (posCassa !== -1 && posTotale !== -1 && posCassa > posTotale) {
    errori.push('Sequenza XSD non valida: DatiCassaPrevidenziale deve precedere ImportoTotaleDocumento')
  }
  if (posCassa !== -1 && posCausale !== -1 && posCassa > posCausale) {
    errori.push('Sequenza XSD non valida: DatiCassaPrevidenziale deve precedere Causale')
  }

  // Verifica vincoli String100LatinType su RiferimentoNormativo (no em-dash \u2014, no ritorni a capo)
  const matchRif = xml.match(/<RiferimentoNormativo>([\s\S]*?)<\/RiferimentoNormativo>/g)
  if (matchRif) {
    for (const rif of matchRif) {
      const val = rif.replace(/<\/?RiferimentoNormativo>/g, '')
      if (val.length > 100) {
        errori.push(`RiferimentoNormativo supera 100 caratteri (${val.length})`)
      }
      if (/[^\x20-\x7E\xA0-\xFF]/.test(val)) {
        errori.push(`RiferimentoNormativo contiene caratteri non ammessi da String100LatinType: "${val}"`)
      }
    }
  }

  return errori
}
