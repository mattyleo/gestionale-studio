// src/app/api/ateco/route.ts
// Gestione Tabella Codici ATECO dello Studio (ISTAT ATECO 2025 + 2022 + PDF/CSV personalizzati):
// - GET: ricerca istantanea (autocomplete) per codice o descrizione tra i 3.364+ codici ufficiali ISTAT
// - POST: caricamento foglio PDF/CSV/TXT codici ATECO con estrazione automatica di codici, descrizioni e coefficienti redditività

import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { assureDbSchemaAligned } from '@/lib/db-align'
import { estraiTestoPulitoDaPdf } from '@/lib/pdf-text-extractor'
import ateco2025Catalog from '@/data/ateco-2025.json'
import { Decimal } from 'decimal.js'

interface AtecoParsed {
  codice: string
  descrizione: string
  coefficienteRedditivita: number | null
  fonte?: string
}

const CATALOGO_UFFICIALE_ATECO = ateco2025Catalog as AtecoParsed[]

let seedPromise: Promise<void> | null = null

async function assicuraCatalogoAtecoCaricato() {
  const count = await prisma.studioAtecoCode.count()
  if (count >= 100 || CATALOGO_UFFICIALE_ATECO.length === 0) return

  if (!seedPromise) {
    seedPromise = (async () => {
      const BATCH_SIZE = 500
      for (let i = 0; i < CATALOGO_UFFICIALE_ATECO.length; i += BATCH_SIZE) {
        const chunk = CATALOGO_UFFICIALE_ATECO.slice(i, i + BATCH_SIZE)
        await prisma.studioAtecoCode.createMany({
          data: chunk.map((a) => ({
            codice: a.codice,
            descrizione: a.descrizione.slice(0, 280),
            coefficienteRedditivita:
              a.coefficienteRedditivita != null ? new Decimal(a.coefficienteRedditivita) : null,
            fonte: a.fonte || 'ISTAT ATECO 2025',
          })),
          skipDuplicates: true,
        })
      }
    })().finally(() => {
      seedPromise = null
    })
  }
  await seedPromise
}

/**
 * Estrae codici ATECO (formato XX.XX.XX o XX.XX.X o XX.XX) e relative descrizioni
 * da un testo estratto da PDF, CSV o TXT.
 */
function estraiCodiciAtecoDaTesto(testo: string): AtecoParsed[] {
  const mappa = new Map<string, AtecoParsed>()
  const righe = testo.split(/\r?\n/)

  // Pattern: inizio riga (o dopo separatore CSV) con codice ATECO tipo 43.21.01 oppure 69.20.11 oppure 43.21
  const rxRiga = /^\s*["']?(\d{2}\.\d{2}(?:\.\d{1,2})?)["']?\s*[-–:|;,\t]?\s*["']?(.+?)["']?$/

  for (let i = 0; i < righe.length; i++) {
    const line = righe[i].trim()
    if (!line) continue

    const m = line.match(rxRiga)
    if (m) {
      const codice = m[1].trim()
      let resto = m[2].trim()

      // Cerca eventuale percentuale coefficiente redditività nella riga (es. 86%, 78%, 67%, 40%, 54%, 62%)
      let coeff: number | null = null
      const mCoeff = resto.match(/\b(40|54|62|67|78|86)(?:[,.]00?)?\s*%/)
      if (mCoeff) {
        coeff = parseFloat(mCoeff[1])
        resto = resto.replace(mCoeff[0], '').trim()
      }

      // Se la descrizione continua sulla riga successiva (che non inizia con un altro codice ATECO)
      if (i + 1 < righe.length) {
        const nextLine = righe[i + 1].trim()
        if (
          nextLine.length > 2 &&
          nextLine.length < 120 &&
          !rxRiga.test(nextLine) &&
          !/^(sezione|divisione|gruppo|classe|categoria|codice|pagina|\d+\s*$)/i.test(nextLine)
        ) {
          if (resto.length < 45 && !resto.endsWith('.')) {
            resto = `${resto} ${nextLine}`.trim()
          }
        }
      }

      const descrizione = resto.replace(/\s+/g, ' ').replace(/[-–:|;]+$/, '').trim()
      if (descrizione.length >= 3) {
        mappa.set(codice, {
          codice,
          descrizione: descrizione.slice(0, 280),
          coefficienteRedditivita: coeff,
        })
      }
    }
  }

  return Array.from(mappa.values())
}

export async function GET(request: Request) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Non autorizzato' }, { status: 401 })

  try {
    await assureDbSchemaAligned()
    await assicuraCatalogoAtecoCaricato()

    const { searchParams } = new URL(request.url)
    const cerca = (searchParams.get('cerca') || '').trim()

    let codici: any[] = []
    if (!cerca) {
      codici = await prisma.studioAtecoCode.findMany({
        orderBy: { codice: 'asc' },
        take: 50,
      })
    } else {
      // Prima i codici che iniziano esattamente con quanto digitato (es. "69.20")
      const prefisso = await prisma.studioAtecoCode.findMany({
        where: {
          codice: { startsWith: cerca, mode: 'insensitive' },
        },
        orderBy: { codice: 'asc' },
        take: 30,
      })

      const seen = new Set(prefisso.map((c) => c.codice))
      const mancanti = Math.max(0, 50 - prefisso.length)

      let altri: any[] = []
      if (mancanti > 0) {
        altri = await prisma.studioAtecoCode.findMany({
          where: {
            OR: [
              { codice: { contains: cerca, mode: 'insensitive' } },
              { descrizione: { contains: cerca, mode: 'insensitive' } },
            ],
            ...(seen.size > 0 ? { codice: { notIn: Array.from(seen) } } : {}),
          },
          orderBy: { codice: 'asc' },
          take: mancanti,
        })
      }

      codici = [...prefisso, ...altri]
    }

    const totale = await prisma.studioAtecoCode.count()

    return NextResponse.json({
      successo: true,
      codici,
      totaleInArchivio: totale,
    })
  } catch (error: any) {
    console.error('Errore GET ateco:', error)
    return NextResponse.json({ error: error.message || 'Errore ricerca ATECO' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Non autorizzato' }, { status: 401 })

  try {
    await assureDbSchemaAligned()

    const formData = await request.formData()
    const file = formData.get('file') as File | null
    if (!file) {
      return NextResponse.json({ error: 'Seleziona un file PDF o CSV contenente i codici ATECO.' }, { status: 400 })
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    let testo = ''
    if (file.name.toLowerCase().endsWith('.pdf')) {
      const estr = await estraiTestoPulitoDaPdf(buffer)
      testo = estr.testo
    } else {
      testo = buffer.toString('utf8')
    }

    const codiciEstratti = estraiCodiciAtecoDaTesto(testo)
    if (codiciEstratti.length === 0) {
      return NextResponse.json(
        {
          error:
            'Nessun codice ATECO riconosciuto nel file (formato atteso es. 43.21.01 seguito dalla descrizione). Verifica che il file contenga testo selezionabile.',
        },
        { status: 400 }
      )
    }

    const fonte = `File: ${file.name}`
    const BATCH_SIZE = 500
    for (let i = 0; i < codiciEstratti.length; i += BATCH_SIZE) {
      const chunk = codiciEstratti.slice(i, i + BATCH_SIZE)
      await prisma.studioAtecoCode.createMany({
        data: chunk.map((c) => ({
          codice: c.codice,
          descrizione: c.descrizione,
          coefficienteRedditivita: c.coefficienteRedditivita != null ? new Decimal(c.coefficienteRedditivita) : null,
          fonte,
        })),
        skipDuplicates: true,
      })
    }

    // Aggiorna eventuali codici già esistenti che hanno nuova descrizione o coefficiente (max 300 in update rapido)
    for (const c of codiciEstratti.slice(0, 300)) {
      await prisma.studioAtecoCode.updateMany({
        where: { codice: c.codice },
        data: {
          descrizione: c.descrizione,
          ...(c.coefficienteRedditivita != null
            ? { coefficienteRedditivita: new Decimal(c.coefficienteRedditivita) }
            : {}),
          fonte,
        },
      })
    }

    const totaleInArchivio = await prisma.studioAtecoCode.count()

    return NextResponse.json({
      successo: true,
      importati: codiciEstratti.length,
      totaleInArchivio,
      anteprima: codiciEstratti.slice(0, 10),
      messaggio: `Importati ${codiciEstratti.length} codici ATECO da "${file.name}"! Ora sono tutti selezionabili automaticamente nel campo Codice ATECO.`,
    })
  } catch (error: any) {
    console.error('Errore POST ateco:', error)
    return NextResponse.json({ error: error.message || 'Errore importazione ATECO' }, { status: 500 })
  }
}
