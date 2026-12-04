// src/app/api/aziende/[id]/dipendenti/verifica-busta/route.ts
// Verifica Intelligente Busta Paga (Cedolino PDF) incrociata con:
// 1. Scheda reale del Dipendente (CF, CCNL, Livello, Orario, Retribuzione)
// 2. Tutta la Normativa / CCNL / Manuali indicizzati nella Biblioteca IA (anche da Hard Disk esterno)
// 3. Ollama Locale (se attivo) + Motore di Controllo Deterministico Paghe

import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { assureDbSchemaAligned } from '@/lib/db-align'
import { cercaNellaNormativaStudio } from '@/lib/ai/local-agent-hub'

interface RilievoBusta {
  esito: 'OK' | 'ATTENZIONE' | 'ERRORE'
  titolo: string
  dettaglio: string
}

async function estraiTestoCedolino(buffer: Buffer): Promise<string> {
  try {
    const { PDFParse } = require('pdf-parse')
    const parser = new PDFParse(new Uint8Array(buffer))
    const res = await parser.getText()
    return (typeof res === 'string' ? res : res?.text || '').trim()
  } catch {
    return buffer
      .toString('utf8')
      .replace(/[^\x20-\x7E\xA0-\xFF\n\r\t]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  }
}

export async function POST(
  request: Request,
  { params: _params }: { params: Promise<{ id: string }> }
) {
  const params = await _params
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Non autorizzato' }, { status: 401 })

  try {
    await assureDbSchemaAligned()

    const formData = await request.formData()
    const file = formData.get('file') as File | null
    const employeeId = (formData.get('employeeId') as string) || ''
    const quesitoDottore = ((formData.get('quesito') as string) || '').trim()

    if (!file) {
      return NextResponse.json({ error: 'Carica il file PDF della busta paga (cedolino) da verificare.' }, { status: 400 })
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    const testoCedolino = await estraiTestoCedolino(buffer)

    if (!testoCedolino || testoCedolino.length < 30) {
      return NextResponse.json(
        { error: 'Non è stato possibile estrarre testo leggibile dal PDF della busta paga (potrebbe essere una scansione immagine priva di OCR).' },
        { status: 400 }
      )
    }

    const [azienda, dipendente] = await Promise.all([
      prisma.company.findUnique({ where: { id: params.id } }),
      employeeId
        ? prisma.companyEmployee.findFirst({ where: { id: employeeId, companyId: params.id } })
        : Promise.resolve(null),
    ])

    const testoLower = testoCedolino.toLowerCase()
    const rilievi: RilievoBusta[] = []

    // 1. Controllo coerenza Anagrafica Dipendente (CF e Cognome)
    if (dipendente) {
      const cfTrovato = dipendente.codiceFiscale && testoLower.includes(dipendente.codiceFiscale.toLowerCase())
      const cognomeTrovato = dipendente.cognome && testoLower.includes(dipendente.cognome.toLowerCase())

      if (cfTrovato) {
        rilievi.push({
          esito: 'OK',
          titolo: 'Codice Fiscale dipendente coerente',
          dettaglio: `Il Codice Fiscale ${dipendente.codiceFiscale} (${dipendente.cognome} ${dipendente.nome}) corrisponde esattamente al cedolino.`,
        })
      } else if (cognomeTrovato) {
        rilievi.push({
          esito: 'ATTENZIONE',
          titolo: 'Cognome trovato ma Codice Fiscale non rilevato nel testo',
          dettaglio: `Trovato "${dipendente.cognome}" nel cedolino, verifica che il CF ${dipendente.codiceFiscale} sia stampato correttamente in testata.`,
        })
      } else {
        rilievi.push({
          esito: 'ERRORE',
          titolo: 'Possibile incongruenza Dipendente / Cedolino',
          dettaglio: `Nel cedolino non risultano né il Codice Fiscale (${dipendente.codiceFiscale}) né il cognome (${dipendente.cognome}). Verifica di aver selezionato il dipendente corretto.`,
        })
      }

      // Controllo CCNL / Livello
      if (dipendente.livelloInquadramento) {
        const livNorm = dipendente.livelloInquadramento.toLowerCase().replace(/[^a-z0-9]/g, '')
        if (livNorm && testoLower.replace(/[^a-z0-9]/g, '').includes(livNorm)) {
          rilievi.push({
            esito: 'OK',
            titolo: `Inquadramento / Livello (${dipendente.livelloInquadramento}) riscontrato`,
            dettaglio: `Il livello contrattuale in scheda risulta presente nel cedolino.`,
          })
        } else {
          rilievi.push({
            esito: 'ATTENZIONE',
            titolo: `Livello contrattuale (${dipendente.livelloInquadramento}) da verificare`,
            dettaglio: `Non è stato individuato chiaramente il livello "${dipendente.livelloInquadramento}" nel testo del cedolino: controlla l'inquadramento applicato.`,
          })
        }
      }
    }

    // 2. Rilevazione automatica eventi e istituti nel cedolino (Malattia, Infortunio, Maternità, Ferie, Straordinari, TFR)
    const eventiRilevati: string[] = []
    if (testoLower.includes('malatt') || testoLower.includes('carenz')) {
      eventiRilevati.push('malattia carenza integrazione indennità INPS')
      rilievi.push({
        esito: 'ATTENZIONE',
        titolo: 'Rilevata voce MALATTIA / CARENZA nel cedolino',
        dettaglio: 'Verificare: giorni di carenza (primi 3 giorni a carico azienda secondo CCNL), quota INPS dal 4° giorno (50% fino al 20°, 66,66% dal 21°), eventuale integrazione a carico ditta prevista dal CCNL e corretta lordizzazione.',
      })
    }
    if (testoLower.includes('infortun') || testoLower.includes('inail')) {
      eventiRilevati.push('infortunio INAIL integrazione')
      rilievi.push({
        esito: 'ATTENZIONE',
        titolo: 'Rilevata voce INFORTUNIO / INAIL nel cedolino',
        dettaglio: 'Verificare giorno dell\'evento (100% a carico ditta), 3 giorni successivi di carenza (60% minimo di legge o integrazione CCNL) e indennità INAIL dal 4° giorno.',
      })
    }
    if (testoLower.includes('maternit') || testoLower.includes('congedo parentale')) {
      eventiRilevati.push('maternità congedo parentale INPS')
      rilievi.push({
        esito: 'ATTENZIONE',
        titolo: 'Rilevata voce MATERNITÀ / CONGEDO PARENTALE',
        dettaglio: 'Verificare percentuale indennità INPS (80% obbligatoria; 30%/80% parentale) ed eventuale integrazione del CCNL.',
      })
    }
    if (testoLower.includes('straordinar')) {
      eventiRilevati.push('lavoro straordinario maggiorazione')
      rilievi.push({
        esito: 'OK',
        titolo: 'Presenza ore di Lavoro Straordinario',
        dettaglio: 'Verificare che la percentuale di maggiorazione oraria corrisponda alla fascia (diurno, notturno, festivo) del CCNL applicato.',
      })
    }
    if (testoLower.includes('tfr') || testoLower.includes('trattamento fine rapporto')) {
      rilievi.push({
        esito: 'OK',
        titolo: 'Quota TFR presente',
        dettaglio: 'Il cedolino espone l\'accantonamento / quota TFR mensile.',
      })
    }
    if (testoLower.includes('irpef') || testoLower.includes('ritenut')) {
      rilievi.push({
        esito: 'OK',
        titolo: 'Trattenute fiscali IRPEF rilevate',
        dettaglio: 'Presente calcolo ritenute IRPEF / detrazioni lavoro dipendente.',
      })
    }
    if (testoLower.includes('inps') || testoLower.includes('contribut')) {
      rilievi.push({
        esito: 'OK',
        titolo: 'Contributi previdenziali INPS rilevati',
        dettaglio: 'Presente trattenuta previdenziale a carico dipendente (es. 9,19% o 9,49% / apprendisti 5,84%).',
      })
    }

    // 3. Ricerca automatica nella Biblioteca Normativa & Hard Disk indicizzato del Dottore!
    const queryNormativa = [
      quesitoDottore,
      dipendente?.ccnl || '',
      ...eventiRilevati,
      'busta paga cedolino',
    ]
      .filter(Boolean)
      .join(' ')

    const riferimentiNormativi = await cercaNellaNormativaStudio(queryNormativa, 4)

    // 4. Analisi avanzata tramite Ollama Locale (se attivo sul PC del Dottore)
    let parereIa = ''
    let motore = 'MOTORE_VERIFICA_PAGHE_STUDIO'

    const endpointLocale = process.env.OLLAMA_API_URL || 'http://127.0.0.1:11434/api/generate'
    const modello = process.env.OLLAMA_MODEL || 'llama3'

    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 9000)

      const estrattiNorma = riferimentiNormativi
        .map((r) => `[FONTE STUDIO: "${r.titolo}"]\n${r.estratto}`)
        .join('\n\n')

      const resOllama = await fetch(endpointLocale, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: modello,
          prompt: `Sei l'Agente Consulente del Lavoro dello Studio Dott. Antonio Tuzio.
Analizza questa busta paga (cedolino) e verifica se ci sono errori, anomalie o aspetti da controllare, confrontandola con i dati del dipendente e con la normativa caricata dallo studio.
Sii concreto, chiaro e strutturato in punti elenco.

QUESITO SPECIFICO DEL DOTTORE: ${quesitoDottore || 'Controllo generale di correttezza della busta paga (inquadramento, contributi, IRPEF, eventuali assenze/malattia, TFR).'}

AZIENDA: ${azienda?.ragioneSociale || '—'}
DIPENDENTE IN SCHEDA: ${dipendente ? `${dipendente.cognome} ${dipendente.nome} | CF: ${dipendente.codiceFiscale} | Contratto: ${dipendente.tipoContratto} | CCNL: ${dipendente.ccnl || '—'} | Livello: ${dipendente.livelloInquadramento || '—'} | Ore: ${dipendente.oreSettimanali || 40} | Lordo scheda: ${dipendente.retribuzioneLordaMensile || '—'}` : 'Non selezionato'}

NORMATIVA E MANUALI TROVATI NELL'ARCHIVIO DEL DOTTORE:
${estrattiNorma || 'Nessun estratto specifico trovato nella biblioteca.'}

TESTO ESTRATTO DALLA BUSTA PAGA (${file.name}):
${testoCedolino.slice(0, 6000)}`,
          stream: false,
        }),
        signal: controller.signal,
      })
      clearTimeout(timeoutId)

      if (resOllama.ok) {
        const data = await resOllama.json()
        if (data?.response?.trim()) {
          parereIa = data.response.trim()
          motore = 'OLLAMA_LOCALE'
        }
      }
    } catch {
      // Fallback deterministico immediato
    }

    if (!parereIa) {
      const haErrori = rilievi.some((r) => r.esito === 'ERRORE')
      const haAttenzioni = rilievi.some((r) => r.esito === 'ATTENZIONE')
      parereIa = haErrori
        ? `Rilevate incongruenze critiche nella busta paga "${file.name}" rispetto alla scheda del dipendente. Verifica subito i rilievi segnalati in rosso prima di consegnare il cedolino.`
        : haAttenzioni
        ? `La busta paga "${file.name}" è stata analizzata e presenta voci particolari (es. malattia/assenze o inquadramento) che meritano un riscontro rapido rispetto al CCNL e agli estratti normativi recuperati qui sotto dall'archivio dello studio.`
        : `La busta paga "${file.name}" risulta formalmente coerente con i dati principali della scheda dipendente (anagrafica, contributi INPS, IRPEF e TFR rilevati).`
    }

    const statoGlobale = rilievi.some((r) => r.esito === 'ERRORE')
      ? 'ANOMALIE'
      : rilievi.some((r) => r.esito === 'ATTENZIONE')
      ? 'DA_VERIFICARE'
      : 'CONFORME'

    return NextResponse.json({
      successo: true,
      nomeFile: file.name,
      statoGlobale,
      parereIa,
      motore,
      rilievi,
      riferimentiNormativi,
      caratteriLetti: testoCedolino.length,
    })
  } catch (error: any) {
    console.error('Errore verifica busta paga IA:', error)
    return NextResponse.json({ error: error.message || 'Errore verifica busta paga' }, { status: 500 })
  }
}
