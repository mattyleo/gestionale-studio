// src/app/api/agenti-ia/autocompila/route.ts
// Autocompilazione Intelligente di Lettere e Atti da Formulari PDF/Testo dello Studio
// Legge il formulario caricato nella Biblioteca IA + i dati reali di Azienda e Dipendente (Paghe/UNILAV)
// Se il formulario caricato non contiene il fac-simile richiesto (es. Proroga, Distacco, Smart Working, ecc.),
// utilizza automaticamente il corrispondente Modello Giuslavoristico Standard dello Studio (evitando di restituire schede CCNL/Trasparenza errate).

import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { assureDbSchemaAligned } from '@/lib/db-align'
import { compilaTemplatePaghe, formatTipoContrattoLabel } from '@/lib/paghe-templates'
import { generaLetteraStandardPaghe } from '@/lib/paghe-lettere-standard'

const STOPWORDS_RICHIESTA = new Set([
  'lettera', 'lettere', 'contratto', 'contratti', 'lavoro', 'tempo', 'modello', 'modelli',
  'atto', 'atti', 'studio', 'della', 'dello', 'delle', 'degli', 'nella', 'nello',
  'nelle', 'negli', 'sulla', 'sullo', 'come', 'con', 'per', 'tra', 'fra', 'uno', 'una',
  'dipendente', 'lavoratore', 'azienda', 'ditta', 'comunicazione', 'accordo',
])

function estraiParoleSpecifiche(richiesta: string): string[] {
  const tutte = richiesta
    .toLowerCase()
    .replace(/[^a-z0-9àèéìòù\s]/gi, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4)

  const specifiche = tutte.filter((w) => !STOPWORDS_RICHIESTA.has(w))
  return specifiche.length > 0 ? specifiche : tutte
}

function isDocumentoTrasparenzaCcnl(doc: { titolo?: string | null; categoria?: string | null; descrizione?: string | null }): boolean {
  const meta = `${doc.titolo || ''} ${doc.categoria || ''} ${doc.descrizione || ''}`.toLowerCase()
  return (
    meta.includes('trasparenza') ||
    meta.includes('sintesi') ||
    meta.includes('minimi') ||
    meta.includes('ccnl') ||
    meta.includes('tabell')
  )
}

/**
 * Estrae la sezione più pertinente da un formulario (anche di centinaia di pagine)
 * in base alle parole specifiche della lettera richiesta e restituisce anche il punteggio di pertinenza.
 */
function estraiSezioneDaFormulario(
  testoCompleto: string,
  richiesta: string
): { sezione: string; score: number; keywordHits: number; haStrutturaLettera: boolean } {
  const parole = estraiParoleSpecifiche(richiesta)
  if (!testoCompleto || testoCompleto.trim().length === 0) {
    return { sezione: '', score: 0, keywordHits: 0, haStrutturaLettera: false }
  }

  const windowSize = 3800
  const step = 1200
  let bestScore = -1
  let bestStart = 0
  let bestHits = 0
  let bestHasLetter = false

  const maxStart = Math.max(0, testoCompleto.length - 1)
  for (let start = 0; start <= maxStart; start += step) {
    const chunk = testoCompleto.slice(start, start + windowSize).toLowerCase()
    let hits = 0
    for (const p of parole) {
      if (chunk.includes(p)) hits++
    }
    const haStrutturaLettera =
      chunk.includes('oggetto:') ||
      chunk.includes('spett.le') ||
      chunk.includes('gentile') ||
      chunk.includes('egregio') ||
      chunk.includes('fac-simile') ||
      chunk.includes('distinti saluti')

    // Penalizza i blocchi che sembrano chiaramente tabelle CCNL / patto di prova / classificazione
    const sembraTabellaCcnl =
      chunk.includes('classificazione del personale') ||
      chunk.includes('minimi retributivi') ||
      chunk.includes('paga base') ||
      chunk.includes('indennità di contingenza')

    let score = hits * 10 + (haStrutturaLettera ? 5 : 0) - (sembraTabellaCcnl ? 12 : 0)
    if (score > bestScore) {
      bestScore = score
      bestStart = start
      bestHits = hits
      bestHasLetter = haStrutturaLettera
    }
    if (start + windowSize >= testoCompleto.length) break
  }

  return {
    sezione: testoCompleto.slice(bestStart, bestStart + 4500).trim(),
    score: bestScore,
    keywordHits: bestHits,
    haStrutturaLettera: bestHasLetter,
  }
}

/**
 * Compilatore deterministico locale per formulari italiani (funziona sempre anche senza Ollama):
 * sostituisce sia placeholder {{...}} sia segnaposto tipici dei formulari ([...], ___, ....).
 */
function compilaFormularioDeterministico(
  facSimile: string,
  azienda: any,
  dipendente: any,
  istruzioniExtra?: string
): string {
  const fmtData = (d?: Date | string | null) => {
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
  const nomeCompleto = `${dipendente?.cognome || ''} ${dipendente?.nome || ''}`.trim()
  const retribStr =
    dipendente?.retribuzioneLordaMensile != null
      ? `€ ${Number(dipendente.retribuzioneLordaMensile).toLocaleString('it-IT', { minimumFractionDigits: 2 })}`
      : 'come da CCNL vigente'

  let testo = compilaTemplatePaghe(facSimile, azienda, dipendente)

  const sostituzioni: Array<[RegExp, string]> = [
    [/\[(?:ragione\s*sociale|denominazione|datore\s*di\s*lavoro|azienda|societ[àa])\]/gi, azienda?.ragioneSociale || ''],
    [/\[(?:p\.?\s*iva|partita\s*iva)(?:\s*azienda)?\]/gi, azienda?.partitaIva || ''],
    [/\[(?:c\.?\s*f\.?|codice\s*fiscale)\s*(?:azienda|datore)\]/gi, azienda?.codiceFiscale || azienda?.partitaIva || ''],
    [/\[(?:sede\s*legale|indirizzo\s*azienda|sede)\]/gi, azIndirizzo || ''],
    [/\[(?:legale\s*rappresentante|titolare)\]/gi, azienda?.legaleRappresentante || azienda?.referente || 'il Legale Rappresentante'],
    [/\[(?:nome\s*e\s*cognome|cognome\s*e\s*nome|lavoratore|dipendente)\]/gi, nomeCompleto],
    [/\[(?:c\.?\s*f\.?|codice\s*fiscale)(?:\s*(?:lavoratore|dipendente))?\]/gi, dipendente?.codiceFiscale || ''],
    [/\[(?:luogo\s*di\s*nascita|nato\s*a)\]/gi, dipendente?.luogoNascita || ''],
    [/\[(?:data\s*di\s*nascita|nato\s*il)\]/gi, fmtData(dipendente?.dataNascita)],
    [/\[(?:residenza|indirizzo\s*(?:lavoratore|dipendente))\]/gi, dipIndirizzo || ''],
    [/\[(?:data\s*assunzione|data\s*inizio)\]/gi, fmtData(dipendente?.dataAssunzione)],
    [/\[(?:data\s*scadenza|data\s*fine|termine)\]/gi, fmtData(dipendente?.dataScadenzaContratto)],
    [/\[(?:tipo\s*contratto|tipologia\s*contrattuale)\]/gi, formatTipoContrattoLabel(dipendente?.tipoContratto)],
    [/\[(?:ccnl|contratto\s*collettivo)\]/gi, dipendente?.ccnl || ''],
    [/\[(?:livello|inquadramento)\]/gi, dipendente?.livelloInquadramento || ''],
    [/\[(?:mansione|qualifica)\]/gi, dipendente?.qualificaMansione || ''],
    [/\[(?:orario|ore\s*settimanali)\]/gi, dipendente?.oreSettimanali ? `${dipendente.oreSettimanali} ore settimanali` : '40 ore settimanali'],
    [/\[(?:retribuzione|stipendio|compenso)\]/gi, retribStr],
    [/\[(?:codice\s*unilav|unilav)\]/gi, dipendente?.codiceUnilav || ''],
    [/\[(?:data|data\s*odierna|oggi)\]/gi, '____/____/________'],
    [/\[(?:luogo|comune)\]/gi, azienda?.comune || ''],
  ]

  for (const [rx, val] of sostituzioni) {
    if (val) {
      testo = testo.replace(rx, val)
    }
  }

  if (dipendente?.luogoNascita) {
    testo = testo.replace(/(nato\/?a?\s+a\s+)[_.…]{3,}/gi, `$1${dipendente.luogoNascita}`)
  }
  if (dipendente?.dataNascita) {
    testo = testo.replace(/(nato\/?a?\s+a\s+[^\n,]{2,40}\s+il\s+)[_.…]{3,}/gi, `$1${fmtData(dipendente.dataNascita)}`)
  }
  if (dipendente?.codiceFiscale) {
    testo = testo.replace(/(C\.?F\.?\s*[:.]?\s*)[_.…]{3,}/gi, `$1${dipendente.codiceFiscale}`)
  }
  if (dipIndirizzo) {
    testo = testo.replace(/(residente\s+in\s+)[_.…]{3,}/gi, `$1${dipIndirizzo}`)
  }
  if (dipendente?.ccnl) {
    testo = testo.replace(/(CCNL\s+)[_.…]{3,}/gi, `$1${dipendente.ccnl}`)
  }
  if (dipendente?.livelloInquadramento) {
    testo = testo.replace(/(livello\s+)[_.…]{3,}/gi, `$1${dipendente.livelloInquadramento}`)
  }

  const hasDipName = nomeCompleto && testo.toLowerCase().includes(nomeCompleto.toLowerCase())
  if (!hasDipName) {
    const header = `DATORE DI LAVORO: ${azienda?.ragioneSociale || ''} (P.IVA ${azienda?.partitaIva || '—'} · C.F. ${azienda?.codiceFiscale || '—'})\nSede: ${azIndirizzo || '—'}\n\nLAVORATORE: ${nomeCompleto} — C.F. ${dipendente?.codiceFiscale || '—'}\nContratto: ${formatTipoContrattoLabel(dipendente?.tipoContratto)} dal ${fmtData(dipendente?.dataAssunzione)}${dipendente?.dataScadenzaContratto ? ` al ${fmtData(dipendente.dataScadenzaContratto)}` : ''} · CCNL: ${dipendente?.ccnl || '—'} · Livello: ${dipendente?.livelloInquadramento || '—'}\n${istruzioniExtra ? `Note/Condizioni richieste: ${istruzioniExtra}\n` : ''}\n────────────────────────────────────────────────────────────\n\n`
    testo = header + testo
  } else if (istruzioniExtra?.trim()) {
    testo += `\n\nNOTE E CONDIZIONI AGGIUNTIVE:\n${istruzioniExtra.trim()}`
  }

  return testo
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Non autorizzato' }, { status: 401 })

  try {
    await assureDbSchemaAligned()
    const body = await request.json()
    const { companyId, employeeId, documentId, richiesta, istruzioniExtra } = body

    if (!companyId || !employeeId) {
      return NextResponse.json({ error: 'Seleziona sia l\'azienda sia il dipendente.' }, { status: 400 })
    }

    const [azienda, dipendente] = await Promise.all([
      prisma.company.findUnique({ where: { id: companyId } }),
      prisma.companyEmployee.findFirst({ where: { id: employeeId, companyId } }),
    ])

    if (!azienda || !dipendente) {
      return NextResponse.json({ error: 'Azienda o dipendente non trovati.' }, { status: 404 })
    }

    const richiestaEffettiva = (richiesta || '').trim() || 'Lettera di proroga contratto a tempo determinato'
    const qLower = richiestaEffettiva.toLowerCase()
    const cercaTrasparenza = qLower.includes('trasparenza') || qLower.includes('ccnl')

    // 1. Cerca nella Biblioteca IA uno specifico fac-simile pertinente (senza mai pescare schede Decreto Trasparenza CCNL!)
    let documentoScelto: any = null
    let estrazioneScelta: { sezione: string; score: number; keywordHits: number; haStrutturaLettera: boolean } | null = null

    if (documentId && documentId !== 'AUTO') {
      const doc = await prisma.studioKnowledgeDocument.findUnique({ where: { id: documentId } })
      if (doc) {
        documentoScelto = doc
        estrazioneScelta = estraiSezioneDaFormulario(doc.testoEstratto, richiestaEffettiva)
      }
    } else {
      const tuttiDocs = await prisma.studioKnowledgeDocument.findMany({
        where: { attivo: true },
        orderBy: { createdAt: 'desc' },
      })

      let bestDoc: any = null
      let bestExt: { sezione: string; score: number; keywordHits: number; haStrutturaLettera: boolean } | null = null

      for (const doc of tuttiDocs) {
        // Esclude le schede Trasparenza / CCNL quando il Dottore chiede una lettera (es. proroga, distacco, contestazione...)
        if (!cercaTrasparenza && isDocumentoTrasparenzaCcnl(doc)) {
          continue
        }

        const ext = estraiSezioneDaFormulario(doc.testoEstratto, richiestaEffettiva)
        // Richiede almeno 1 parola specifica trovata + struttura di lettera/fac-simile per evitare falsi positivi
        if (ext.keywordHits >= 1 && ext.haStrutturaLettera && ext.score > (bestExt?.score ?? -1)) {
          bestDoc = doc
          bestExt = ext
        }
      }

      documentoScelto = bestDoc
      estrazioneScelta = bestExt
    }

    // 2. Se NESSUN formulario caricato contiene la lettera richiesta, usa il Modello Giuslavoristico Standard dello Studio!
    if (!documentoScelto || !estrazioneScelta || !estrazioneScelta.sezione) {
      const modelloStandard = generaLetteraStandardPaghe({
        richiesta: richiestaEffettiva,
        azienda,
        dipendente,
        istruzioniExtra,
      })

      return NextResponse.json({
        successo: true,
        titoloDocumento: modelloStandard.titolo,
        testoCompilato: modelloStandard.testo,
        fonteFormulario: modelloStandard.fonte,
        motore: 'MODELLO_GIUSLAVORISTICO_STUDIO',
      })
    }

    const sezioneFormulario = estrazioneScelta.sezione

    const datiRealiJson = JSON.stringify(
      {
        datoreDiLavoro: {
          ragioneSociale: azienda.ragioneSociale,
          partitaIva: azienda.partitaIva,
          codiceFiscale: azienda.codiceFiscale,
          indirizzo: [azienda.indirizzo, azienda.cap, azienda.comune, azienda.provincia].filter(Boolean).join(' '),
          legaleRappresentante: azienda.legaleRappresentante || azienda.referente,
          pec: azienda.pec,
        },
        lavoratore: {
          cognome: dipendente.cognome,
          nome: dipendente.nome,
          codiceFiscale: dipendente.codiceFiscale,
          dataNascita: dipendente.dataNascita ? new Date(dipendente.dataNascita).toLocaleDateString('it-IT') : null,
          luogoNascita: dipendente.luogoNascita,
          residenza: [dipendente.indirizzo, dipendente.cap, dipendente.comune, dipendente.provincia].filter(Boolean).join(' '),
          tipoContratto: formatTipoContrattoLabel(dipendente.tipoContratto),
          dataAssunzione: new Date(dipendente.dataAssunzione).toLocaleDateString('it-IT'),
          dataScadenzaContratto: dipendente.dataScadenzaContratto
            ? new Date(dipendente.dataScadenzaContratto).toLocaleDateString('it-IT')
            : null,
          orario: dipendente.orarioTipo === 'PART_TIME' ? 'Part-Time' : 'Tempo Pieno',
          oreSettimanali: dipendente.oreSettimanali ? Number(dipendente.oreSettimanali) : 40,
          ccnl: dipendente.ccnl,
          livello: dipendente.livelloInquadramento,
          mansione: dipendente.qualificaMansione,
          sedeLavoro: dipendente.sedeLavoro,
          retribuzioneLordaMensile: dipendente.retribuzioneLordaMensile
            ? `€ ${Number(dipendente.retribuzioneLordaMensile).toFixed(2)}`
            : null,
          periodoProva: dipendente.periodoProva,
          noteRetribuzione: dipendente.noteRetribuzione,
          codiceUnilav: dipendente.codiceUnilav,
        },
      },
      null,
      2
    )

    // 3. Tenta compilazione tramite Ollama Locale (se attivo sul server dello studio)
    const endpointLocale = process.env.OLLAMA_API_URL || 'http://127.0.0.1:11434/api/generate'
    const modello = process.env.OLLAMA_MODEL || 'llama3'

    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 18000)

      const resOllama = await fetch(endpointLocale, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: modello,
          prompt: `Sei l'Assistente Paghe dello Studio.
Compila la lettera/documento richiesto utilizzando il fac-simile estratto dal formulario dello studio e sostituendo TUTTI i campi vuoti con i dati reali dell'azienda e del dipendente forniti in JSON.
Restituisci SOLO il testo finale della lettera pronta per la firma, in italiano formale e professionale, senza commenti introduttivi.

RICHIESTA: ${richiestaEffettiva}
${istruzioniExtra ? `ISTRUZIONI AGGIUNTIVE: ${istruzioniExtra}` : ''}

DATI REALI AZIENDA E DIPENDENTE:
${datiRealiJson}

ESTRATTO DAL FORMULARIO DELLO STUDIO ("${documentoScelto.titolo}"):
${sezioneFormulario}`,
          stream: false,
        }),
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      if (resOllama.ok) {
        const data = await resOllama.json()
        if (data?.response?.trim()) {
          return NextResponse.json({
            successo: true,
            titoloDocumento: richiestaEffettiva,
            testoCompilato: data.response.trim(),
            fonteFormulario: documentoScelto.titolo,
            motore: 'OLLAMA_LOCALE',
          })
        }
      }
    } catch {
      // Ollama non attivo: prosegue con compilazione deterministica istantanea
    }

    // 4. Compilatore deterministico sul fac-simile trovato in Biblioteca IA
    const testoCompilato = compilaFormularioDeterministico(
      sezioneFormulario,
      azienda,
      dipendente,
      istruzioniExtra
    )

    return NextResponse.json({
      successo: true,
      titoloDocumento: richiestaEffettiva,
      testoCompilato,
      fonteFormulario: documentoScelto.titolo,
      motore: 'MOTORE_AUTOCOMPILAZIONE_STUDIO',
    })
  } catch (error: any) {
    console.error('Errore autocompilazione formulario:', error)
    return NextResponse.json({ error: error.message || 'Errore durante l\'autocompilazione' }, { status: 500 })
  }
}
