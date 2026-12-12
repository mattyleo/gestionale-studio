// src/app/api/aziende/[id]/route.ts
// GET, PUT, DELETE (soft) per singola azienda

import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'
import { validaDatiFiscaliCliente } from '@/lib/fiscal-validators'
import { assureDbSchemaAligned } from '@/lib/db-align'

const aggiornaAziendaSchema = z.object({
  ragioneSociale: z.string().min(1).optional(),
  tipoSoggetto: z.enum(['PERSONA_GIURIDICA', 'PERSONA_FISICA', 'DITTA_INDIVIDUALE', 'ASSOCIAZIONE', 'PA']).optional(),
  codiceFiscale: z.string().optional().nullable(),
  partitaIva: z.string().optional().nullable(),
  indirizzo: z.string().optional().nullable(),
  cap: z.string().optional().nullable(),
  comune: z.string().optional().nullable(),
  provincia: z.string().optional().nullable(),
  regione: z.string().optional().nullable(),
  codiceRegioneF24: z.string().optional().nullable(),
  codiceCatastaleComune: z.string().optional().nullable(),
  comuneDomicilio1Gennaio: z.string().optional().nullable(),
  dataVariazioneResidenza: z.string().or(z.date()).optional().nullable().transform(v => v ? new Date(v) : null),
  storicoResidenze: z.any().optional().nullable(),
  paese: z.string().optional(),
  codiceDestinatarioSdi: z.string().optional().nullable(),
  pec: z.string().optional().nullable(),
  emailAmministrativa: z.string().optional().nullable(),
  referente: z.string().optional().nullable(),
  telefono: z.string().optional().nullable(),
  note: z.string().optional().nullable(),
  modalitaPagamento: z.string().optional(),
  terminiPagamento: z.number().int().min(0).optional(),
  ibanRiferimento: z.string().optional().nullable(),
  frequenzaFatturazione: z.enum(['MENSILE', 'BIMESTRALE', 'TRIMESTRALE', 'SEMESTRALE', 'ANNUALE', 'MANUALE']).optional(),
  attivo: z.boolean().optional(),
  motivo: z.string().optional(), // Motivo della modifica per storico

  // Dati Fiscali & Contabilità Studio
  dataInizioAttivita: z.string().or(z.date()).optional().nullable().transform(v => v ? new Date(v) : null),
  periodicitaIva: z.string().optional().nullable(),
  codiceAteco: z.string().optional().nullable(),
  descrizioneAteco: z.string().optional().nullable(),
  regimeContabile: z.string().optional().nullable(),
  gruppoAmmortamenti: z.string().optional().nullable(),
  registriIva: z.any().optional().nullable(),

  // Codici Previdenziali & Assicurativi (INPS / INAIL per F24)
  codiceSedeInps: z.string().optional().nullable(),
  sedeInpsDescrizione: z.string().optional().nullable(),
  matricolaInps: z.string().optional().nullable(),
  codiceSedeInail: z.string().optional().nullable(),
  codiceDittaInail: z.string().optional().nullable(),
  numeroRiferimentoInail: z.string().optional().nullable(),

  // Settore di attività studio
  settoreAttivita: z.string().optional().nullable(),

  // Legale Rappresentante
  legaleRappresentante: z.string().optional().nullable(),
  cfRappresentante: z.string().optional().nullable(),
  dataNascitaRappr: z.string().or(z.date()).optional().nullable().transform(v => v ? new Date(v) : null),
  luogoNascitaRappr: z.string().optional().nullable(),

  // Documento d'Identità
  documentoTipo: z.string().optional().nullable(),
  documentoNumero: z.string().optional().nullable(),
  documentoRilasciatoDa: z.string().optional().nullable(),
  documentoDataRilascio: z.string().or(z.date()).optional().nullable().transform(v => v ? new Date(v) : null),
  documentoScadenza: z.string().or(z.date()).optional().nullable().transform(v => v ? new Date(v) : null),
  documentoFileUrl: z.string().optional().nullable(),

  // Antiriciclaggio
  antiriciclaggioObbligo: z.boolean().optional(),
  antiriciclaggioFascicolo: z.string().optional().nullable(),
  antiriciclaggioDataVerifica: z.string().or(z.date()).optional().nullable().transform(v => v ? new Date(v) : null),
  antiriciclaggioDataScadenza: z.string().or(z.date()).optional().nullable().transform(v => v ? new Date(v) : null),
  antiriciclaggioRischio: z.string().optional().nullable(),
  antiriciclaggioPunteggio: z.number().int().optional().nullable(),
  antiriciclaggioTitolareEffettivo: z.string().optional().nullable(),
  antiriciclaggioCfTitolareEffettivo: z.string().optional().nullable(),
  antiriciclaggioPep: z.boolean().optional(),
  antiriciclaggioPrestazione: z.string().optional().nullable(),
  antiriciclaggioStato: z.string().optional(),
  antiriciclaggioNote: z.string().optional().nullable(),

  // Privacy
  privacyFirmata: z.boolean().optional(),
  privacyData: z.string().or(z.date()).optional().nullable().transform(v => v ? new Date(v) : null),
  privacyNote: z.string().optional().nullable(),
})

export async function GET(request: Request, { params: _params }: { params: Promise<{ id: string }> }) {
  const params = await _params
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 })

  try {
    await assureDbSchemaAligned()
    const azienda = await prisma.company.findUnique({
      where: { id: params.id },
      include: {
        contacts: true,
        priceRules: {
          include: { service: true },
          orderBy: { validaDal: 'desc' },
        },
        _count: {
          select: { workEntries: true, invoices: true },
        },
        historySnapshots: {
          orderBy: { changedAt: 'desc' },
          take: 10,
        },
      },
    })

    if (!azienda) {
      return NextResponse.json({ error: 'Azienda non trovata' }, { status: 404 })
    }

    return NextResponse.json(azienda)
  } catch (error) {
    console.error('Errore dettaglio azienda:', error)
    return NextResponse.json({ error: 'Errore interno del server' }, { status: 500 })
  }
}

export async function PUT(request: Request, { params: _params }: { params: Promise<{ id: string }> }) {
  const params = await _params
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 })

  try {
    await assureDbSchemaAligned()
    const body = await request.json()
    const { motivo, ...dati } = aggiornaAziendaSchema.parse(body)

    // Salva snapshot prima di modificare
    const aziendaCorrente = await prisma.company.findUnique({ where: { id: params.id } })
    if (!aziendaCorrente) {
      return NextResponse.json({ error: 'Azienda non trovata' }, { status: 404 })
    }

    // Validazione fiscale non bloccante per contatti: verifica il formato solo se P.IVA/CF sono effettivamente compilati
    const paese = dati.paese ?? aziendaCorrente.paese ?? 'IT'
    if (paese === 'IT') {
      const cfPulito = dati.codiceFiscale !== undefined ? dati.codiceFiscale?.trim() : null
      const pivaPulita = dati.partitaIva !== undefined ? dati.partitaIva?.trim() : null
      if (cfPulito || pivaPulita) {
        const verifica = validaDatiFiscaliCliente({
          tipoSoggetto: dati.tipoSoggetto ?? aziendaCorrente.tipoSoggetto,
          codiceFiscale: cfPulito || aziendaCorrente.codiceFiscale,
          partitaIva: pivaPulita || aziendaCorrente.partitaIva,
          codiceDestinatarioSdi: dati.codiceDestinatarioSdi !== undefined ? dati.codiceDestinatarioSdi?.trim() : aziendaCorrente.codiceDestinatarioSdi,
          pec: dati.pec !== undefined ? dati.pec?.trim() : aziendaCorrente.pec,
        })
        // Blocca solo se l'utente ha effettivamente modificato CF/P.IVA inserendo un valore malformato
        const haModificatoCfOPiva =
          (dati.codiceFiscale !== undefined && dati.codiceFiscale !== aziendaCorrente.codiceFiscale) ||
          (dati.partitaIva !== undefined && dati.partitaIva !== aziendaCorrente.partitaIva)
        if (!verifica.valida && haModificatoCfOPiva) {
          return NextResponse.json({ error: verifica.errori.join('. ') }, { status: 400 })
        }
      }
    }

    // Pulizia stringhe contatti prima del salvataggio
    if (dati.emailAmministrativa !== undefined) dati.emailAmministrativa = dati.emailAmministrativa?.trim() || null
    if (dati.pec !== undefined) dati.pec = dati.pec?.trim() || null
    if (dati.telefono !== undefined) dati.telefono = dati.telefono?.trim() || null
    if (dati.referente !== undefined) dati.referente = dati.referente?.trim() || null
    if (dati.codiceDestinatarioSdi !== undefined) dati.codiceDestinatarioSdi = dati.codiceDestinatarioSdi?.trim().toUpperCase() || null

    // Verifica se i dati anagrafici principali sono cambiati (richiede snapshot)
    const campiAnagrafici = ['ragioneSociale', 'codiceFiscale', 'partitaIva', 'indirizzo', 'cap', 'comune']
    const cambiato = campiAnagrafici.some(campo => {
      const vecchio = (aziendaCorrente as any)[campo]
      const nuovo = (dati as any)[campo]
      return nuovo !== undefined && nuovo !== vecchio
    })

    if (cambiato) {
      await prisma.companyHistorySnapshot.create({
        data: {
          companyId: params.id,
          changedBy: (session.user as any).id,
          motivo: motivo || 'Modifica anagrafica',
          snapshot: aziendaCorrente as any,
        },
      })
    }

    // Storicizzazione automatica Residenza / Domicilio Fiscale se cambia Comune o Regione (per IMU e Addizionali IRPEF)
    const vecchioComune = (aziendaCorrente.comune || '').trim().toUpperCase()
    const nuovoComune = (dati.comune !== undefined ? dati.comune || '' : aziendaCorrente.comune || '').trim().toUpperCase()
    const vecchiaRegione = (aziendaCorrente.regione || '').trim().toUpperCase()
    const nuovaRegione = (dati.regione !== undefined ? dati.regione || '' : aziendaCorrente.regione || '').trim().toUpperCase()

    const cambiatoComuneORegione =
      Boolean(vecchioComune) &&
      ((nuovoComune && nuovoComune !== vecchioComune) ||
        (vecchiaRegione && nuovaRegione && nuovaRegione !== vecchiaRegione))

    if (cambiatoComuneORegione) {
      const storicoAttuale: any[] = Array.isArray(dati.storicoResidenze)
        ? [...dati.storicoResidenze]
        : Array.isArray((aziendaCorrente as any).storicoResidenze)
        ? [...((aziendaCorrente as any).storicoResidenze as any[])]
        : []

      const dataVar = dati.dataVariazioneResidenza ? new Date(dati.dataVariazioneResidenza) : new Date()
      const giornoPrima = new Date(dataVar.getTime() - 24 * 60 * 60 * 1000)
      const alStr = giornoPrima.toISOString().split('T')[0]
      const dalPrev = aziendaCorrente.dataVariazioneResidenza
        ? new Date(aziendaCorrente.dataVariazioneResidenza).toISOString().split('T')[0]
        : aziendaCorrente.dataInizioAttivita
        ? new Date(aziendaCorrente.dataInizioAttivita).toISOString().split('T')[0]
        : `${dataVar.getFullYear()}-01-01`

      storicoAttuale.unshift({
        dal: dalPrev,
        al: alStr,
        comune: aziendaCorrente.comune || '',
        provincia: aziendaCorrente.provincia || '',
        regione: (aziendaCorrente as any).regione || '',
        codiceRegioneF24: (aziendaCorrente as any).codiceRegioneF24 || '',
        codiceCatastaleComune: (aziendaCorrente as any).codiceCatastaleComune || '',
        indirizzo: aziendaCorrente.indirizzo || '',
        cap: aziendaCorrente.cap || '',
        registratoIl: new Date().toISOString(),
      })

      dati.storicoResidenze = storicoAttuale
      if (!dati.comuneDomicilio1Gennaio && !(aziendaCorrente as any).comuneDomicilio1Gennaio) {
        dati.comuneDomicilio1Gennaio = aziendaCorrente.comune || null
      }
      if (!dati.dataVariazioneResidenza) {
        dati.dataVariazioneResidenza = dataVar
      }
    }

    const aziendaAggiornata = await prisma.company.update({
      where: { id: params.id },
      data: dati,
    })

    // Audit log
    await prisma.auditEvent.create({
      data: {
        userId: (session.user as any).id,
        entityType: 'Company',
        entityId: params.id,
        azione: 'UPDATED',
        dettagli: { campiModificati: Object.keys(dati) },
      },
    })

    return NextResponse.json(aziendaAggiornata)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Dati non validi', dettagli: error.issues }, { status: 400 })
    }
    console.error('Errore aggiornamento azienda:', error)
    return NextResponse.json({ error: 'Errore interno del server' }, { status: 500 })
  }
}

export async function DELETE(request: Request, { params: _params }: { params: Promise<{ id: string }> }) {
  const params = await _params
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 })

  try {
    // Verifica se ha attività, fatture o pagamenti — in quel caso solo archivio
    const [countAttivita, countFatture] = await Promise.all([
      prisma.workEntry.count({ where: { companyId: params.id } }),
      prisma.invoice.count({ where: { companyId: params.id } }),
    ])

    if (countAttivita > 0 || countFatture > 0) {
      // Non si può cancellare — solo archiviare
      const azienda = await prisma.company.update({
        where: { id: params.id },
        data: {
          archiviata: true,
          attivo: false,
          dataArchiviazione: new Date(),
        },
      })

      await prisma.auditEvent.create({
        data: {
          userId: (session.user as any).id,
          entityType: 'Company',
          entityId: params.id,
          azione: 'ARCHIVED',
          dettagli: { motivo: 'Archiviata — ha dati collegati' },
        },
      })

      return NextResponse.json({
        messaggio: 'Azienda archiviata (ha attività o fatture collegate, non può essere eliminata)',
        azienda,
      })
    }

    // Nessun dato collegato — cancellazione fisica
    await prisma.company.delete({ where: { id: params.id } })

    await prisma.auditEvent.create({
      data: {
        userId: (session.user as any).id,
        entityType: 'Company',
        entityId: params.id,
        azione: 'DELETED',
      },
    })

    return NextResponse.json({ messaggio: 'Azienda eliminata' })
  } catch (error) {
    console.error('Errore eliminazione azienda:', error)
    return NextResponse.json({ error: 'Errore interno del server' }, { status: 500 })
  }
}
