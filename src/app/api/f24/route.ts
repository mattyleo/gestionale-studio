// src/app/api/f24/route.ts
// Archivio Modelli F24: elenco deleghe salvate (GET) e creazione nuova delega (POST)

import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { assureDbSchemaAligned } from '@/lib/db-align'

export async function GET(request: Request) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 })

  try {
    await assureDbSchemaAligned()
    const { searchParams } = new URL(request.url)
    const companyId = searchParams.get('companyId') || ''
    const stato = searchParams.get('stato') || ''
    const anno = searchParams.get('anno') ? parseInt(searchParams.get('anno')!, 10) : null

    const where: any = {}
    if (companyId) where.companyId = companyId
    if (stato && stato !== 'TUTTI') where.stato = stato
    if (anno && !isNaN(anno)) where.periodoAnno = anno

    const deleghe = await prisma.f24Delega.findMany({
      where,
      orderBy: [{ dataVersamento: 'desc' }, { updatedAt: 'desc' }],
      take: 200,
      include: {
        company: {
          select: { id: true, ragioneSociale: true, codiceFiscale: true },
        },
      },
    })

    return NextResponse.json({ deleghe })
  } catch (error: any) {
    console.error('Errore elenco F24:', error)
    return NextResponse.json({ error: error.message || 'Errore interno' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 })

  try {
    await assureDbSchemaAligned()
    const body = await request.json()

    const codiceFiscale = String(body.codiceFiscale || body.datiContribuente?.codiceFiscale || '').trim().toUpperCase()
    const denominazione = String(body.denominazione || body.datiContribuente?.denominazione || '').trim()
    const dataVersStr = String(body.dataVersamento || body.datiContribuente?.dataVersamento || '').trim()

    if (!codiceFiscale || !denominazione || !dataVersStr) {
      return NextResponse.json(
        { error: 'Codice Fiscale, Denominazione e Data di Versamento sono obbligatori per salvare il modello F24.' },
        { status: 400 }
      )
    }

    const delega = await prisma.f24Delega.create({
      data: {
        companyId: body.companyId || null,
        titolo: body.titolo || null,
        periodoMese: body.periodoMese ? Number(body.periodoMese) : null,
        periodoAnno: body.periodoAnno ? Number(body.periodoAnno) : null,
        dataVersamento: new Date(dataVersStr),
        codiceFiscale,
        denominazione,
        iban: body.iban || body.datiContribuente?.iban || null,
        stato: body.stato || 'BOZZA',
        totaleDebiti: Number(body.totaleDebiti || 0),
        totaleCrediti: Number(body.totaleCrediti || 0),
        saldoFinale: Number(body.saldoFinale || 0),
        datiContribuente: body.datiContribuente || {},
        sezioneErario: Array.isArray(body.sezioneErario) ? body.sezioneErario : [],
        sezioneInps: Array.isArray(body.sezioneInps) ? body.sezioneInps : [],
        sezioneRegioni: Array.isArray(body.sezioneRegioni) ? body.sezioneRegioni : [],
        sezioneImu: Array.isArray(body.sezioneImu) ? body.sezioneImu : [],
        sezioneInail: Array.isArray(body.sezioneInail) ? body.sezioneInail : [],
        ultimoHashSha256: body.ultimoHashSha256 || null,
        contabilizzata: Boolean(body.contabilizzata),
        note: body.note || null,
      },
    })

    return NextResponse.json({ delega }, { status: 201 })
  } catch (error: any) {
    console.error('Errore salvataggio F24:', error)
    return NextResponse.json({ error: error.message || 'Errore salvataggio modello F24' }, { status: 500 })
  }
}
