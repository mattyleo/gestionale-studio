// src/app/api/aziende/[id]/contabilita/riclassifica-fiscale/route.ts
// Endpoint di Riclassificazione Automatica Conto Economico -> Quadro RG / LM / RE / RF + Prospetto ISA
// integrato con il Notebook IA Locale dello Studio (lettura istruzioni Agenzia delle Entrate caricate)

import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { assureDbSchemaAligned } from '@/lib/db-align'
import { calcolaRiclassificaFiscale } from '@/lib/riclassifica-fiscale'

function estraiEstrattiIstruzioni(
  docs: Array<{ titolo: string; categoria: string; fonte: string | null; testoEstratto: string }>,
  termini: string[]
) {
  const risultati: Array<{ titolo: string; fonte: string; estratto: string; punteggio: number }> = []

  for (const d of docs) {
    const testo = d.testoEstratto || ''
    if (!testo || testo.startsWith('%PDF-')) continue
    const lower = testo.toLowerCase()
    let bestScore = 0
    let bestIdx = -1

    for (const term of termini) {
      const idx = lower.indexOf(term.toLowerCase())
      if (idx !== -1) {
        bestScore += 2
        if (bestIdx === -1) bestIdx = idx
      }
    }

    if (bestScore > 0 && bestIdx !== -1) {
      const start = Math.max(0, bestIdx - 120)
      const end = Math.min(testo.length, bestIdx + 360)
      const snippet = testo.slice(start, end).replace(/\s+/g, ' ').trim()
      risultati.push({
        titolo: d.titolo,
        fonte: d.fonte || d.categoria,
        estratto: snippet,
        punteggio: bestScore,
      })
    }
  }

  return risultati.sort((a, b) => b.punteggio - a.punteggio).slice(0, 4)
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
    const body = await request.json().catch(() => ({}))
    const anno = body.anno ? parseInt(String(body.anno), 10) : new Date().getFullYear()

    const [azienda, entries, docsKnowledge] = await Promise.all([
      prisma.company.findUnique({
        where: { id: params.id },
        include: {
          invoices: {
            where: { stato: 'EMESSA' },
            select: { numero: true, imponibile: true, dataDocumento: true },
          },
        },
      }),
      prisma.companyAccountingEntry.findMany({
        where: { companyId: params.id, anno },
        orderBy: [{ dataRegistrazione: 'asc' }, { protocollo: 'asc' }],
      }),
      prisma.studioKnowledgeDocument.findMany({
        where: { attivo: true },
        select: { titolo: true, categoria: true, fonte: true, testoEstratto: true },
      }),
    ])

    if (!azienda) {
      return NextResponse.json({ error: 'Azienda non trovata' }, { status: 404 })
    }

    // Eventuale coefficiente redditività esatto dalla tabella ISTAT ATECO dello Studio
    let coeffAteco: number | null = null
    if (azienda.codiceAteco) {
      const atecoRec = await prisma.studioAtecoCode.findUnique({
        where: { codice: azienda.codiceAteco.trim() },
        select: { coefficienteRedditivita: true },
      })
      if (atecoRec?.coefficienteRedditivita != null) {
        coeffAteco = Number(atecoRec.coefficienteRedditivita)
      }
    }

    const riclassifica = calcolaRiclassificaFiscale({
      azienda,
      anno,
      entries,
      invoices: azienda.invoices,
      coefficienteOverride: coeffAteco,
    })

    // Ricerca mirata nel Notebook IA dello Studio (istruzioni Agenzia delle Entrate caricate)
    const terminiRicerca =
      riclassifica.quadroPrincipale === 'LM'
        ? ['quadro lm', 'forfettario', 'lm22', 'lm35', 'coefficiente di redditività', 'rs371']
        : riclassifica.quadroPrincipale === 'RE'
        ? ['quadro re', 'lavoro autonomo', 'compensi', 'isa', 'quadro g', 'principio di cassa']
        : riclassifica.quadroPrincipale === 'RF'
        ? ['quadro rf', 'contabilità ordinaria', 'variazioni in aumento', 'isa', 'quadro f']
        : ['quadro rg', 'contabilità semplificata', 'rg2', 'rg13', 'isa', 'quadro f', 'art. 66']

    const riferimentiNotebook = estraiEstrattiIstruzioni(docsKnowledge, terminiRicerca)

    return NextResponse.json({
      successo: true,
      riclassifica,
      riferimentiNotebook,
      totaleDocumentiNotebook: docsKnowledge.length,
    })
  } catch (error: any) {
    console.error('Errore riclassifica fiscale:', error)
    return NextResponse.json(
      { error: error.message || 'Errore durante la riclassificazione fiscale' },
      { status: 500 }
    )
  }
}
