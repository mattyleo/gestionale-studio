// src/app/api/ateco/route.ts
// Gestione Tabella Codici ATECO dello Studio:
// - GET: ricerca istantanea (autocomplete) per codice o descrizione tra i codici importati dal PDF del Dottore
// - POST: caricamento foglio PDF codici ATECO con estrazione automatica di codici, descrizioni e coefficienti redditività

import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { assureDbSchemaAligned } from '@/lib/db-align'
import { estraiTestoPulitoDaPdf } from '@/lib/pdf-text-extractor'
import { LISTA_ATECO_COMUNI } from '@/lib/fiscal-intelligence'
import { Decimal } from 'decimal.js'

interface AtecoParsed {
  codice: string
  descrizione: string
  coefficienteRedditivita: number | null
}

/**
 * Estrae codici ATECO (formato XX.XX.XX o XX.XX.X o XX.XX) e relative descrizioni
 * da un testo estratto da PDF (es. tabella ATECO 2025 / ISTAT / tabella coefficienti forfettari).
 */
function estraiCodiciAtecoDaTesto(testo: string): AtecoParsed[] {
  const mappa = new Map<string, AtecoParsed>()
  const righe = testo.split(/\r?\n/)

  // Pattern: inizio riga (o dopo spazi) con codice ATECO tipo 43.21.01 oppure 69.20.11 oppure 43.21
  const rxRiga = /^\s*(\d{2}\.\d{2}(?:\.\d{1,2})?)\s*[-–:|]?\s*(.+)$/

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
          // Aggiungi solo se la riga corrente sembra incompleta o molto corta
          if (resto.length < 45 && !resto.endsWith('.')) {
            resto = `${resto} ${nextLine}`.trim()
          }
        }
      }

      const descrizione = resto.replace(/\s+/g, ' ').replace(/[-–:|]+$/, '').trim()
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

    // Auto-seed iniziale dei codici comuni se la tabella è ancora vuota
    const count = await prisma.studioAtecoCode.count()
    if (count === 0 && LISTA_ATECO_COMUNI.length > 0) {
      await prisma.studioAtecoCode.createMany({
        data: LISTA_ATECO_COMUNI.map((a) => ({
          codice: a.codice,
          descrizione: a.descrizione,
          fonte: 'Predefinito Studio',
        })),
        skipDuplicates: true,
      })
    }

    const { searchParams } = new URL(request.url)
    const cerca = (searchParams.get('cerca') || '').trim()

    const where = cerca
      ? {
          OR: [
            { codice: { contains: cerca, mode: 'insensitive' as const } },
            { descrizione: { contains: cerca, mode: 'insensitive' as const } },
          ],
        }
      : {}

    const [codici, totale] = await Promise.all([
      prisma.studioAtecoCode.findMany({
        where,
        orderBy: { codice: 'asc' },
        take: 40,
      }),
      prisma.studioAtecoCode.count(),
    ])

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
      return NextResponse.json({ error: 'Seleziona un file PDF contenente i codici ATECO.' }, { status: 400 })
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
            'Nessun codice ATECO riconosciuto nel PDF (formato atteso es. 43.21.01 seguito dalla descrizione). Verifica che il PDF contenga testo selezionabile.',
        },
        { status: 400 }
      )
    }

    // Inserimento/aggiornamento rapido a blocchi
    const fonte = `PDF: ${file.name}`
    let salvati = 0

    // Prima crea in blocco tutti i nuovi codici
    await prisma.studioAtecoCode.createMany({
      data: codiciEstratti.map((c) => ({
        codice: c.codice,
        descrizione: c.descrizione,
        coefficienteRedditivita: c.coefficienteRedditivita != null ? new Decimal(c.coefficienteRedditivita) : null,
        fonte,
      })),
      skipDuplicates: true,
    })
    salvati = codiciEstratti.length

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
      importati: salvati,
      totaleInArchivio,
      anteprima: codiciEstratti.slice(0, 10),
      messaggio: `Importati ${salvati} codici ATECO da "${file.name}"! Ora sono tutti selezionabili automaticamente nel campo Codice ATECO.`,
    })
  } catch (error: any) {
    console.error('Errore POST ateco PDF:', error)
    return NextResponse.json({ error: error.message || 'Errore importazione PDF ATECO' }, { status: 500 })
  }
}
