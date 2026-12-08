// src/app/api/aziende/[id]/dipendenti/route.ts
// CRUD Dipendenti azienda + calcolo automatico Alert Scadenze Contratti (Tempo Determinato, Apprendistato, Tirocinio)

import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { assureDbSchemaAligned } from '@/lib/db-align'
import { calcolaAlertScadenza, calcolaAlertApprendista, calcolaAlertProroghe } from '@/lib/paghe-templates'
import { Decimal } from 'decimal.js'

function parseDateOrNull(val?: string | null): Date | null {
  if (!val || !String(val).trim()) return null
  const d = new Date(val)
  return isNaN(d.getTime()) ? null : d
}

function parseDecimalOrNull(val?: string | number | null): Decimal | null {
  if (val === undefined || val === null || String(val).trim() === '') return null
  const n = Number(String(val).replace(',', '.'))
  return isNaN(n) ? null : new Decimal(n)
}

export async function GET(
  request: Request,
  { params: _params }: { params: Promise<{ id: string }> }
) {
  const params = await _params
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Non autorizzato' }, { status: 401 })

  try {
    await assureDbSchemaAligned()

    const [azienda, dipendenti] = await Promise.all([
      prisma.company.findUnique({
        where: { id: params.id },
        select: {
          id: true,
          ragioneSociale: true,
          partitaIva: true,
          codiceFiscale: true,
          indirizzo: true,
          cap: true,
          comune: true,
          provincia: true,
          legaleRappresentante: true,
          referente: true,
          pec: true,
          emailAmministrativa: true,
        },
      }),
      prisma.companyEmployee.findMany({
        where: { companyId: params.id },
        orderBy: [{ stato: 'asc' }, { cognome: 'asc' }, { nome: 'asc' }],
      }),
    ])

    if (!azienda) {
      return NextResponse.json({ error: 'Azienda non trovata' }, { status: 404 })
    }

    const totaleAttivi = dipendenti.filter((d) => d.stato === 'ATTIVO').length

    const dipendentiConAlert = dipendenti.map((d) => ({
      ...d,
      alertScadenza: calcolaAlertScadenza(d.dataScadenzaContratto, d.stato),
      alertApprendista: calcolaAlertApprendista(d, totaleAttivi),
      alertProroghe: calcolaAlertProroghe(d),
    }))

    const scadenzeInEvidenza = dipendentiConAlert
      .filter(
        (d) =>
          d.alertScadenza.livello !== 'NESSUNO' ||
          d.alertApprendista.livello === 'CRITICO' ||
          d.alertProroghe.livello === 'CRITICO' ||
          d.alertProroghe.livello === 'ATTENZIONE'
      )
      .sort((a, b) => (a.alertScadenza.giorniRimanenti ?? 999) - (b.alertScadenza.giorniRimanenti ?? 999))

    return NextResponse.json({
      successo: true,
      azienda,
      dipendenti: dipendentiConAlert,
      scadenzeInEvidenza,
      statistiche: {
        totale: dipendenti.length,
        attivi: totaleAttivi,
        sottoSoglia9Dipendenti: totaleAttivi <= 9,
        apprendisti: dipendenti.filter((d) => d.stato === 'ATTIVO' && d.tipoContratto === 'APPRENDISTATO').length,
        tempoDeterminato: dipendenti.filter((d) => d.stato === 'ATTIVO' && d.tipoContratto === 'TEMPO_DETERMINATO').length,
        inScadenza: scadenzeInEvidenza.length,
      },
    })
  } catch (error: any) {
    console.error('Errore GET dipendenti:', error)
    return NextResponse.json({ error: error.message || 'Errore recupero dipendenti' }, { status: 500 })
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
    const body = await request.json()

    if (!body.cognome?.trim() || !body.nome?.trim() || !body.codiceFiscale?.trim()) {
      return NextResponse.json(
        { error: 'Cognome, Nome e Codice Fiscale sono obbligatori.' },
        { status: 400 }
      )
    }

    const dataAssunzione = parseDateOrNull(body.dataAssunzione) || new Date()

    const dipendente = await prisma.companyEmployee.create({
      data: {
        companyId: params.id,
        cognome: body.cognome.trim().toUpperCase(),
        nome: body.nome.trim().toUpperCase(),
        codiceFiscale: body.codiceFiscale.trim().toUpperCase(),
        sesso: body.sesso?.trim().toUpperCase() || null,
        dataNascita: parseDateOrNull(body.dataNascita),
        luogoNascita: body.luogoNascita?.trim() || null,
        provinciaNascita: body.provinciaNascita?.trim().toUpperCase() || null,
        cittadinanza: body.cittadinanza?.trim() || 'ITALIANA',
        indirizzo: body.indirizzo?.trim() || null,
        cap: body.cap?.trim() || null,
        comune: body.comune?.trim() || null,
        provincia: body.provincia?.trim().toUpperCase() || null,
        email: body.email?.trim() || null,
        telefono: body.telefono?.trim() || null,
        iban: body.iban?.trim().toUpperCase() || null,
        stato: body.stato || 'ATTIVO',
        tipoContratto: body.tipoContratto || 'TEMPO_INDETERMINATO',
        dataAssunzione,
        dataScadenzaContratto: parseDateOrNull(body.dataScadenzaContratto),
        numeroProroghe: Math.max(0, Math.min(10, parseInt(String(body.numeroProroghe ?? 0), 10) || 0)),
        dataCessazione: parseDateOrNull(body.dataCessazione),
        orarioTipo: body.orarioTipo || 'TEMPO_PIENO',
        oreSettimanali: parseDecimalOrNull(body.oreSettimanali),
        percentualePartTime: parseDecimalOrNull(body.percentualePartTime),
        ccnl: body.ccnl?.trim() || null,
        livelloInquadramento: body.livelloInquadramento?.trim() || null,
        qualificaMansione: body.qualificaMansione?.trim() || null,
        codiceQualificaIstat: body.codiceQualificaIstat?.trim() || null,
        sedeLavoro: body.sedeLavoro?.trim() || null,
        retribuzioneLordaMensile: parseDecimalOrNull(body.retribuzioneLordaMensile),
        ralAnnua: parseDecimalOrNull(body.ralAnnua),
        periodoProva: body.periodoProva?.trim() || null,
        noteRetribuzione: body.noteRetribuzione?.trim() || null,
        codiceUnilav: body.codiceUnilav?.trim() || null,
        tipoComunicazioneUnilav: body.tipoComunicazioneUnilav?.trim() || null,
        dataInvioUnilav: parseDateOrNull(body.dataInvioUnilav),
        xmlUnilavOriginale: body.xmlUnilavOriginale || null,
        note: body.note?.trim() || null,
      },
    })

    return NextResponse.json({
      successo: true,
      dipendente,
      messaggio: `Scheda dipendente ${dipendente.cognome} ${dipendente.nome} salvata con successo.`,
    })
  } catch (error: any) {
    console.error('Errore POST dipendente:', error)
    return NextResponse.json({ error: error.message || 'Errore salvataggio dipendente' }, { status: 500 })
  }
}

export async function PUT(
  request: Request,
  { params: _params }: { params: Promise<{ id: string }> }
) {
  const params = await _params
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Non autorizzato' }, { status: 401 })

  try {
    await assureDbSchemaAligned()
    const body = await request.json()

    if (!body.id) {
      return NextResponse.json({ error: 'ID dipendente mancante' }, { status: 400 })
    }

    const esistente = await prisma.companyEmployee.findFirst({
      where: { id: body.id, companyId: params.id },
    })
    if (!esistente) {
      return NextResponse.json({ error: 'Dipendente non trovato' }, { status: 404 })
    }

    const aggiornato = await prisma.companyEmployee.update({
      where: { id: body.id },
      data: {
        cognome: body.cognome?.trim().toUpperCase() ?? esistente.cognome,
        nome: body.nome?.trim().toUpperCase() ?? esistente.nome,
        codiceFiscale: body.codiceFiscale?.trim().toUpperCase() ?? esistente.codiceFiscale,
        sesso: body.sesso !== undefined ? (body.sesso?.trim().toUpperCase() || null) : esistente.sesso,
        dataNascita: body.dataNascita !== undefined ? parseDateOrNull(body.dataNascita) : esistente.dataNascita,
        luogoNascita: body.luogoNascita !== undefined ? (body.luogoNascita?.trim() || null) : esistente.luogoNascita,
        provinciaNascita: body.provinciaNascita !== undefined ? (body.provinciaNascita?.trim().toUpperCase() || null) : esistente.provinciaNascita,
        cittadinanza: body.cittadinanza !== undefined ? (body.cittadinanza?.trim() || 'ITALIANA') : esistente.cittadinanza,
        indirizzo: body.indirizzo !== undefined ? (body.indirizzo?.trim() || null) : esistente.indirizzo,
        cap: body.cap !== undefined ? (body.cap?.trim() || null) : esistente.cap,
        comune: body.comune !== undefined ? (body.comune?.trim() || null) : esistente.comune,
        provincia: body.provincia !== undefined ? (body.provincia?.trim().toUpperCase() || null) : esistente.provincia,
        email: body.email !== undefined ? (body.email?.trim() || null) : esistente.email,
        telefono: body.telefono !== undefined ? (body.telefono?.trim() || null) : esistente.telefono,
        iban: body.iban !== undefined ? (body.iban?.trim().toUpperCase() || null) : esistente.iban,
        stato: body.stato ?? esistente.stato,
        tipoContratto: body.tipoContratto ?? esistente.tipoContratto,
        dataAssunzione: body.dataAssunzione ? (parseDateOrNull(body.dataAssunzione) || esistente.dataAssunzione) : esistente.dataAssunzione,
        dataScadenzaContratto: body.dataScadenzaContratto !== undefined ? parseDateOrNull(body.dataScadenzaContratto) : esistente.dataScadenzaContratto,
        numeroProroghe:
          body.numeroProroghe !== undefined
            ? Math.max(0, Math.min(10, parseInt(String(body.numeroProroghe), 10) || 0))
            : esistente.numeroProroghe,
        dataCessazione: body.dataCessazione !== undefined ? parseDateOrNull(body.dataCessazione) : esistente.dataCessazione,
        orarioTipo: body.orarioTipo ?? esistente.orarioTipo,
        oreSettimanali: body.oreSettimanali !== undefined ? parseDecimalOrNull(body.oreSettimanali) : esistente.oreSettimanali,
        percentualePartTime: body.percentualePartTime !== undefined ? parseDecimalOrNull(body.percentualePartTime) : esistente.percentualePartTime,
        ccnl: body.ccnl !== undefined ? (body.ccnl?.trim() || null) : esistente.ccnl,
        livelloInquadramento: body.livelloInquadramento !== undefined ? (body.livelloInquadramento?.trim() || null) : esistente.livelloInquadramento,
        qualificaMansione: body.qualificaMansione !== undefined ? (body.qualificaMansione?.trim() || null) : esistente.qualificaMansione,
        codiceQualificaIstat: body.codiceQualificaIstat !== undefined ? (body.codiceQualificaIstat?.trim() || null) : esistente.codiceQualificaIstat,
        sedeLavoro: body.sedeLavoro !== undefined ? (body.sedeLavoro?.trim() || null) : esistente.sedeLavoro,
        retribuzioneLordaMensile: body.retribuzioneLordaMensile !== undefined ? parseDecimalOrNull(body.retribuzioneLordaMensile) : esistente.retribuzioneLordaMensile,
        ralAnnua: body.ralAnnua !== undefined ? parseDecimalOrNull(body.ralAnnua) : esistente.ralAnnua,
        periodoProva: body.periodoProva !== undefined ? (body.periodoProva?.trim() || null) : esistente.periodoProva,
        noteRetribuzione: body.noteRetribuzione !== undefined ? (body.noteRetribuzione?.trim() || null) : esistente.noteRetribuzione,
        codiceUnilav: body.codiceUnilav !== undefined ? (body.codiceUnilav?.trim() || null) : esistente.codiceUnilav,
        tipoComunicazioneUnilav: body.tipoComunicazioneUnilav !== undefined ? (body.tipoComunicazioneUnilav?.trim() || null) : esistente.tipoComunicazioneUnilav,
        dataInvioUnilav: body.dataInvioUnilav !== undefined ? parseDateOrNull(body.dataInvioUnilav) : esistente.dataInvioUnilav,
        note: body.note !== undefined ? (body.note?.trim() || null) : esistente.note,
      },
    })

    return NextResponse.json({
      successo: true,
      dipendente: aggiornato,
      messaggio: `Scheda di ${aggiornato.cognome} ${aggiornato.nome} aggiornata.`,
    })
  } catch (error: any) {
    console.error('Errore PUT dipendente:', error)
    return NextResponse.json({ error: error.message || 'Errore aggiornamento dipendente' }, { status: 500 })
  }
}

export async function DELETE(
  request: Request,
  { params: _params }: { params: Promise<{ id: string }> }
) {
  const params = await _params
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Non autorizzato' }, { status: 401 })

  try {
    const { searchParams } = new URL(request.url)
    const employeeId = searchParams.get('employeeId')
    if (!employeeId) {
      return NextResponse.json({ error: 'ID dipendente mancante' }, { status: 400 })
    }

    await prisma.companyEmployee.delete({
      where: { id: employeeId, companyId: params.id },
    })

    return NextResponse.json({ successo: true, messaggio: 'Scheda dipendente eliminata' })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
