// src/app/api/agenti-ia/autocompila/route.ts
// Autocompilazione Intelligente di Lettere e Atti da Formulari PDF/Testo dello Studio
// Legge il formulario caricato nella Biblioteca IA + i dati reali di Azienda e Dipendente (Paghe/UNILAV)
// e restituisce il documento compilato pronto per la stampa PDF.

import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { assureDbSchemaAligned } from '@/lib/db-align'
import { compilaTemplatePaghe, formatTipoContrattoLabel } from '@/lib/paghe-templates'

/**
 * Estrae la sezione più pertinente da un formulario gigantesco (anche di centinaia di pagine)
 * in base al tipo di lettera/atto richiesto dal Dottore.
 */
function estraiSezioneDaFormulario(testoCompleto: string, richiesta: string): string {
  if (testoCompleto.length <= 5000) return testoCompleto

  const parole = richiesta
    .toLowerCase()
    .replace(/[^a-z0-9àèéìòù\s]/gi, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4)

  if (parole.length === 0) {
    return testoCompleto.slice(0, 5000)
  }

  // Suddivide in blocchi sovrapposti da ~2500 caratteri e trova quello con più corrispondenze
  const step = 1200
  const windowSize = 3500
  let bestScore = -1
  let bestStart = 0

  for (let start = 0; start < testoCompleto.length; start += step) {
    const chunk = testoCompleto.slice(start, start + windowSize).toLowerCase()
    let score = 0
    for (const p of parole) {
      if (chunk.includes(p)) score += 3
    }
    // Bonus se il blocco contiene parole tipiche di un fac-simile / lettera
    if (chunk.includes('oggetto:') || chunk.includes('spett.le') || chunk.includes('gentile') || chunk.includes('sottoscritto')) {
      score += 2
    }
    if (score > bestScore) {
      bestScore = score
      bestStart = start
    }
  }

  return testoCompleto.slice(bestStart, bestStart + 4500).trim()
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

  // 1. Prima passa i placeholder standard {{...}}
  let testo = compilaTemplatePaghe(facSimile, azienda, dipendente)

  // 2. Sostituisce segnaposto tra parentesi quadre o angolari comuni nei formulari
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
    [/\[(?:data|data\s*odierna|oggi)\]/gi, new Date().toLocaleDateString('it-IT')],
    [/\[(?:luogo|comune)\]/gi, azienda?.comune || ''],
  ]

  for (const [rx, val] of sostituzioni) {
    if (val) {
      testo = testo.replace(rx, val)
    }
  }

  // 3. Sostituzioni contestuali per puntini/trattini tipici dei formulari cartacei (es. "nato/a a _____ il _____")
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

  // Aggiunge intestazione riepilogativa se il fac-simile non aveva intestazione azienda/dipendente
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

    // Recupera il formulario scelto oppure cerca tra tutti i documenti caricati nella Biblioteca IA
    let documentoScelto: any = null
    if (documentId && documentId !== 'AUTO') {
      documentoScelto = await prisma.studioKnowledgeDocument.findUnique({
        where: { id: documentId },
      })
    } else {
      const tuttiDocs = await prisma.studioKnowledgeDocument.findMany({
        where: { attivo: true },
        orderBy: { createdAt: 'desc' },
      })
      const q = (richiesta || 'lettera assunzione').toLowerCase()
      const parole = q.split(/\s+/).filter((w: string) => w.length >= 4)

      let bestDoc: any = null
      let bestScore = -1
      for (const doc of tuttiDocs) {
        const hay = `${doc.titolo} ${doc.categoria} ${doc.descrizione || ''} ${doc.testoEstratto.slice(0, 15000)}`.toLowerCase()
        let score = doc.categoria.toLowerCase().includes('formulari') || doc.categoria.toLowerCase().includes('lavoro') ? 5 : 0
        for (const p of parole) {
          if (hay.includes(p)) score += 2
        }
        if (score > bestScore) {
          bestScore = score
          bestDoc = doc
        }
      }
      documentoScelto = bestDoc
    }

    if (!documentoScelto) {
      return NextResponse.json(
        {
          error:
            'Nessun formulario trovato nella Biblioteca IA. Carica prima il tuo formulario PDF/testo in "Agenti IA & Fiscale → Biblioteca Normativa & Formulari".',
        },
        { status: 404 }
      )
    }

    const sezioneFormulario = estraiSezioneDaFormulario(
      documentoScelto.testoEstratto,
      richiesta || 'lettera assunzione'
    )

    // Prepara JSON strutturato con i dati reali di Azienda + Dipendente per l'Agente IA locale
    const datiRealiJson = JSON.stringify(
      {
        dataOdierna: new Date().toLocaleDateString('it-IT'),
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

    // 1. Tenta compilazione tramite Ollama Locale (se attivo sul server dello studio)
    const endpointLocale = process.env.OLLAMA_API_URL || 'http://127.0.0.1:11434/api/generate'
    const modello = process.env.OLLAMA_MODEL || 'llama3'

    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 8000)

      const resOllama = await fetch(endpointLocale, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: modello,
          prompt: `Sei l'Assistente Paghe dello Studio Dott. Antonio Tuzio.
Compila la lettera/documento richiesto utilizzando il fac-simile estratto dal formulario dello studio e sostituendo TUTTI i campi vuoti con i dati reali dell'azienda e del dipendente forniti in JSON.
Restituisci SOLO il testo finale della lettera pronta per la firma, in italiano formale e professionale, senza commenti introduttivi.

RICHIESTA DEL DOTTORE: ${richiesta || 'Compila la lettera dal formulario'}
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
            titoloDocumento: richiesta?.trim() || documentoScelto.titolo,
            testoCompilato: data.response.trim(),
            fonteFormulario: documentoScelto.titolo,
            motore: 'OLLAMA_LOCALE',
          })
        }
      }
    } catch {
      // Ollama non attivo: fallback istantaneo al compilatore deterministico locale
    }

    // 2. Fallback deterministico locale istantaneo (zero latenza, sempre funzionante)
    const testoCompilato = compilaFormularioDeterministico(
      sezioneFormulario,
      azienda,
      dipendente,
      istruzioniExtra
    )

    return NextResponse.json({
      successo: true,
      titoloDocumento: richiesta?.trim() || documentoScelto.titolo,
      testoCompilato,
      fonteFormulario: documentoScelto.titolo,
      motore: 'MOTORE_AUTOCOMPILAZIONE_STUDIO',
    })
  } catch (error: any) {
    console.error('Errore autocompilazione formulario:', error)
    return NextResponse.json({ error: error.message || 'Errore durante l\'autocompilazione' }, { status: 500 })
  }
}
