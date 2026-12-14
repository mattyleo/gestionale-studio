// src/app/api/f24/[id]/route.ts
// Singolo Modello F24 salvato: lettura (GET), aggiornamento (PUT) ed eliminazione (DELETE)

import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { assureDbSchemaAligned } from '@/lib/db-align'

export async function GET(request: Request, { params: _params }: { params: Promise<{ id: string }> }) {
  const params = await _params
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 })

  try {
    await assureDbSchemaAligned()
    const delega = await prisma.f24Delega.findUnique({ where: { id: params.id } })
    if (!delega) return NextResponse.json({ error: 'Modello F24 non trovato' }, { status: 404 })
    return NextResponse.json({ delega })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Errore interno' }, { status: 500 })
  }
}

export async function PUT(request: Request, { params: _params }: { params: Promise<{ id: string }> }) {
  const params = await _params
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 })

  try {
    await assureDbSchemaAligned()
    const body = await request.json()

    const dataUpdate: any = {}
    if (body.companyId !== undefined) dataUpdate.companyId = body.companyId || null
    if (body.titolo !== undefined) dataUpdate.titolo = body.titolo || null
    if (body.periodoMese !== undefined) dataUpdate.periodoMese = body.periodoMese ? Number(body.periodoMese) : null
    if (body.periodoAnno !== undefined) dataUpdate.periodoAnno = body.periodoAnno ? Number(body.periodoAnno) : null
    if (body.dataVersamento) dataUpdate.dataVersamento = new Date(body.dataVersamento)
    if (body.codiceFiscale !== undefined) dataUpdate.codiceFiscale = String(body.codiceFiscale).trim().toUpperCase()
    if (body.denominazione !== undefined) dataUpdate.denominazione = String(body.denominazione).trim()
    if (body.iban !== undefined) dataUpdate.iban = body.iban || null
    if (body.stato !== undefined) dataUpdate.stato = body.stato
    if (body.totaleDebiti !== undefined) dataUpdate.totaleDebiti = Number(body.totaleDebiti)
    if (body.totaleCrediti !== undefined) dataUpdate.totaleCrediti = Number(body.totaleCrediti)
    if (body.saldoFinale !== undefined) dataUpdate.saldoFinale = Number(body.saldoFinale)
    if (body.datiContribuente !== undefined) dataUpdate.datiContribuente = body.datiContribuente
    if (body.sezioneErario !== undefined) dataUpdate.sezioneErario = body.sezioneErario
    if (body.sezioneInps !== undefined) dataUpdate.sezioneInps = body.sezioneInps
    if (body.sezioneRegioni !== undefined) dataUpdate.sezioneRegioni = body.sezioneRegioni
    if (body.sezioneImu !== undefined) dataUpdate.sezioneImu = body.sezioneImu
    if (body.sezioneInail !== undefined) dataUpdate.sezioneInail = body.sezioneInail
    if (body.ultimoHashSha256 !== undefined) dataUpdate.ultimoHashSha256 = body.ultimoHashSha256 || null
    if (body.contabilizzata !== undefined) dataUpdate.contabilizzata = Boolean(body.contabilizzata)
    if (body.note !== undefined) dataUpdate.note = body.note || null

    const delega = await prisma.f24Delega.update({
      where: { id: params.id },
      data: dataUpdate,
    })

    return NextResponse.json({ delega })
  } catch (error: any) {
    console.error('Errore aggiornamento F24:', error)
    return NextResponse.json({ error: error.message || 'Errore aggiornamento modello F24' }, { status: 500 })
  }
}

export async function DELETE(request: Request, { params: _params }: { params: Promise<{ id: string }> }) {
  const params = await _params
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 })

  try {
    await assureDbSchemaAligned()
    await prisma.f24Delega.delete({ where: { id: params.id } })
    return NextResponse.json({ ok: true })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Errore eliminazione modello F24' }, { status: 500 })
  }
}
