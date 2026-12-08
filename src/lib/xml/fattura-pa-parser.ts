// src/lib/xml/fattura-pa-parser.ts
// Parser nativo per Fattura Elettronica Italiana (FatturaPA XML v1.2+ e buste firmate .p7m)
// Estrae Cedente, Cessionario (per auto-creazione anagrafica clienti/fornitori), Testata,
// DettaglioLinee e Castelletto IVA (DatiRiepilogo).

export interface SoggettoFatturaPa {
  denominazione: string
  partitaIva: string | null
  codiceFiscale: string | null
  indirizzo: string | null
  cap: string | null
  comune: string | null
  provincia: string | null
  nazione: string
  codiceSdi?: string | null
  pec?: string | null
}

export interface RigoCastellettoXml {
  aliquota: number
  imponibile: number
  imposta: number
  natura: string | null
  esigibilita: string | null
  riferimentoNormativo: string | null
}

export interface RigaDettaglioXml {
  numeroLinea: number
  descrizione: string
  quantita: number
  prezzoUnitario: number
  prezzoTotale: number
  aliquotaIva: number
  natura: string | null
}

export interface FatturaPaParsed {
  tipoDocumento: string
  divisa: string
  numeroDocumento: string
  dataDocumento: string // YYYY-MM-DD
  cedente: SoggettoFatturaPa
  cessionario: SoggettoFatturaPa
  imponibile: number
  impostaIva: number
  totaleDocumento: number
  ritenutaImporto: number | null
  bolloImporto: number | null
  castellettoIva: RigoCastellettoXml[]
  righeDettaglio: RigaDettaglioXml[]
}

function decodeXmlEntities(s: string): string {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(parseInt(n, 10)))
    .replace(/\s+/g, ' ')
    .trim()
}

/** Estrae l'XML pulito anche da buste firmate CAdES (.xml.p7m) */
export function estraiXmlPulitoDaBuffer(buf: Buffer): string {
  // Prova UTF-8, poi latin1 se contiene byte binari P7M
  let raw = buf.toString('utf8')
  const startMatch = raw.match(/<(?:[a-zA-Z0-9_-]+:)?FatturaElettronica\b/)
  const endMatch = raw.match(/<\/(?:[a-zA-Z0-9_-]+:)?FatturaElettronica\s*>/)
  if (startMatch && endMatch && startMatch.index != null && endMatch.index != null) {
    return raw.slice(startMatch.index, endMatch.index + endMatch[0].length)
  }

  raw = buf.toString('latin1')
  const s2 = raw.match(/<(?:[a-zA-Z0-9_-]+:)?FatturaElettronica\b/)
  const e2 = raw.match(/<\/(?:[a-zA-Z0-9_-]+:)?FatturaElettronica\s*>/)
  if (s2 && e2 && s2.index != null && e2.index != null) {
    // Rimuove eventuali byte sporchi inseriti dal chunking ASN.1 dei file .p7m
    return raw
      .slice(s2.index, e2.index + e2[0].length)
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
  }
  return buf.toString('utf8')
}

function getBlock(xml: string, tag: string): string {
  const rx = new RegExp(`<(?:[a-zA-Z0-9_-]+:)?${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/(?:[a-zA-Z0-9_-]+:)?${tag}>`, 'i')
  const m = xml.match(rx)
  return m ? m[1] : ''
}

function getAllBlocks(xml: string, tag: string): string[] {
  const rx = new RegExp(`<(?:[a-zA-Z0-9_-]+:)?${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/(?:[a-zA-Z0-9_-]+:)?${tag}>`, 'gi')
  const out: string[] = []
  let m: RegExpExecArray | null
  while ((m = rx.exec(xml)) !== null) {
    out.push(m[1])
  }
  return out
}

function getTag(xml: string, tag: string): string | null {
  const v = getBlock(xml, tag)
  if (!v) return null
  const clean = decodeXmlEntities(v.replace(/<[^>]+>/g, ''))
  return clean || null
}

function parseSoggetto(block: string, headerBlock?: string): SoggettoFatturaPa {
  const datiAnag = getBlock(block, 'DatiAnagrafici')
  const anag = getBlock(datiAnag, 'Anagrafica')
  const idFisc = getBlock(datiAnag, 'IdFiscaleIVA')
  const sede = getBlock(block, 'Sede')

  const denom = getTag(anag, 'Denominazione')
  const nome = getTag(anag, 'Nome')
  const cognome = getTag(anag, 'Cognome')
  const denominazione = denom || [cognome, nome].filter(Boolean).join(' ') || 'Soggetto senza denominazione'

  const idPaese = getTag(idFisc, 'IdPaese')
  const idCodice = getTag(idFisc, 'IdCodice')
  const partitaIva = idCodice ? idCodice.replace(/\s+/g, '').toUpperCase() : null
  const codiceFiscale = getTag(datiAnag, 'CodiceFiscale')?.toUpperCase() || null

  const ind = getTag(sede, 'Indirizzo')
  const numCiv = getTag(sede, 'NumeroCivico')
  const indirizzo = [ind, numCiv].filter(Boolean).join(', ') || null

  const datiTrasm = headerBlock ? getBlock(headerBlock, 'DatiTrasmissione') : ''

  return {
    denominazione,
    partitaIva,
    codiceFiscale,
    indirizzo,
    cap: getTag(sede, 'CAP'),
    comune: getTag(sede, 'Comune'),
    provincia: getTag(sede, 'Provincia')?.toUpperCase() || null,
    nazione: (getTag(sede, 'Nazione') || idPaese || 'IT').toUpperCase(),
    codiceSdi: headerBlock ? getTag(datiTrasm, 'CodiceDestinatario')?.toUpperCase() || null : null,
    pec: headerBlock ? getTag(datiTrasm, 'PECDestinatario')?.toLowerCase() || null : null,
  }
}

export function parseFatturaPaXml(buffer: Buffer): FatturaPaParsed {
  const xml = estraiXmlPulitoDaBuffer(buffer)
  const header = getBlock(xml, 'FatturaElettronicaHeader')
  const body = getBlock(xml, 'FatturaElettronicaBody')

  if (!header || !body) {
    throw new Error('File non riconosciuto come Fattura Elettronica FatturaPA valida (mancano Header o Body).')
  }

  const cedente = parseSoggetto(getBlock(header, 'CedentePrestatore'))
  const cessionario = parseSoggetto(getBlock(header, 'CessionarioCommittente'), header)

  const datiGenDoc = getBlock(getBlock(body, 'DatiGenerali'), 'DatiGeneraliDocumento')
  const tipoDocumento = (getTag(datiGenDoc, 'TipoDocumento') || 'TD01').toUpperCase()
  const divisa = (getTag(datiGenDoc, 'Divisa') || 'EUR').toUpperCase()
  const numeroDocumento = getTag(datiGenDoc, 'Numero') || 'S/N'
  const dataRaw = getTag(datiGenDoc, 'Data') || new Date().toISOString().split('T')[0]
  const dataDocumento = /^\d{4}-\d{2}-\d{2}/.test(dataRaw) ? dataRaw.slice(0, 10) : new Date().toISOString().split('T')[0]

  const ritenutaBlock = getBlock(datiGenDoc, 'DatiRitenuta')
  const ritenutaImporto = ritenutaBlock ? parseFloat(getTag(ritenutaBlock, 'ImportoRitenuta') || '0') || null : null

  const bolloBlock = getBlock(datiGenDoc, 'DatiBollo')
  const bolloImporto = bolloBlock ? parseFloat(getTag(bolloBlock, 'ImportoBollo') || '0') || null : null

  const datiBeni = getBlock(body, 'DatiBeniServizi')

  // Righe dettaglio
  const righeDettaglio: RigaDettaglioXml[] = getAllBlocks(datiBeni, 'DettaglioLinee').map((b, idx) => ({
    numeroLinea: parseInt(getTag(b, 'NumeroLinea') || String(idx + 1), 10) || idx + 1,
    descrizione: getTag(b, 'Descrizione') || 'Prestazione / Bene',
    quantita: parseFloat(getTag(b, 'Quantita') || '1') || 1,
    prezzoUnitario: parseFloat(getTag(b, 'PrezzoUnitario') || '0') || 0,
    prezzoTotale: parseFloat(getTag(b, 'PrezzoTotale') || '0') || 0,
    aliquotaIva: parseFloat(getTag(b, 'AliquotaIVA') || '0') || 0,
    natura: getTag(b, 'Natura'),
  }))

  // Castelletto IVA (DatiRiepilogo)
  const castellettoIva: RigoCastellettoXml[] = getAllBlocks(datiBeni, 'DatiRiepilogo').map((b) => ({
    aliquota: parseFloat(getTag(b, 'AliquotaIVA') || '0') || 0,
    imponibile: parseFloat(getTag(b, 'ImponibileImporto') || '0') || 0,
    imposta: parseFloat(getTag(b, 'Imposta') || '0') || 0,
    natura: getTag(b, 'Natura'),
    esigibilita: getTag(b, 'EsigibilitaIVA'),
    riferimentoNormativo: getTag(b, 'RiferimentoNormativo'),
  }))

  const sumImp = Math.round(castellettoIva.reduce((s, r) => s + r.imponibile, 0) * 100) / 100
  const sumIva = Math.round(castellettoIva.reduce((s, r) => s + r.imposta, 0) * 100) / 100
  const totDocTag = parseFloat(getTag(datiGenDoc, 'ImportoTotaleDocumento') || '')
  const totaleDocumento = Number.isFinite(totDocTag) && totDocTag > 0 ? totDocTag : Math.round((sumImp + sumIva) * 100) / 100

  return {
    tipoDocumento,
    divisa,
    numeroDocumento,
    dataDocumento,
    cedente,
    cessionario,
    imponibile: sumImp,
    impostaIva: sumIva,
    totaleDocumento,
    ritenutaImporto,
    bolloImporto,
    castellettoIva,
    righeDettaglio,
  }
}
