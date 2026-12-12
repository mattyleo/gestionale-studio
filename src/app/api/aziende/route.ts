// src/app/api/aziende/route.ts
// CRUD aziende — GET (elenco con filtri) e POST (nuova azienda)

import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'
import { validaDatiFiscaliCliente } from '@/lib/fiscal-validators'
import { assureDbSchemaAligned } from '@/lib/db-align'
import { predisponiRegistriIvaAzienda } from '@/lib/registri-iva'

// Schema validazione nuova azienda
const nuovaAziendaSchema = z.object({
  ragioneSociale: z.string().min(1, 'La ragione sociale è obbligatoria'),
  tipoSoggetto: z.enum(['PERSONA_GIURIDICA', 'PERSONA_FISICA', 'DITTA_INDIVIDUALE', 'ASSOCIAZIONE', 'PA']).default('PERSONA_GIURIDICA'),
  codiceFiscale: z.string().optional(),
  partitaIva: z.string().optional(),
  indirizzo: z.string().optional(),
  cap: z.string().optional(),
  comune: z.string().optional(),
  provincia: z.string().optional(),
  regione: z.string().optional().nullable(),
  codiceRegioneF24: z.string().optional().nullable(),
  codiceCatastaleComune: z.string().optional().nullable(),
  comuneDomicilio1Gennaio: z.string().optional().nullable(),
  dataVariazioneResidenza: z.string().or(z.date()).optional().nullable().transform(v => v ? new Date(v) : null),
  paese: z.string().default('IT'),
  codiceDestinatarioSdi: z.string().optional(),
  pec: z.string().email().optional().or(z.literal('')),
  emailAmministrativa: z.string().email().optional().or(z.literal('')),
  referente: z.string().optional(),
  telefono: z.string().optional(),
  note: z.string().optional(),
  modalitaPagamento: z.string().default('MP05'),
  terminiPagamento: z.number().int().min(0).default(30),
  ibanRiferimento: z.string().optional(),
  frequenzaFatturazione: z.enum(['MENSILE', 'BIMESTRALE', 'TRIMESTRALE', 'SEMESTRALE', 'ANNUALE', 'MANUALE']).default('MENSILE'),
  settoreAttivita: z.string().default('CONTABILITA'),
  antiriciclaggioObbligo: z.boolean().optional(),
  legaleRappresentante: z.string().optional(),
  cfRappresentante: z.string().optional(),
  documentoTipo: z.string().optional(),
  documentoNumero: z.string().optional(),
  documentoScadenza: z.string().or(z.date()).optional().nullable().transform(v => v ? new Date(v) : null),

  // Dati Fiscali & Contabilità Studio
  dataInizioAttivita: z.string().or(z.date()).optional().nullable().transform(v => v ? new Date(v) : null),
  periodicitaIva: z.string().optional().nullable(),
  codiceAteco: z.string().optional().nullable(),
  descrizioneAteco: z.string().optional().nullable(),
  regimeContabile: z.string().optional().nullable(),
  gruppoAmmortamenti: z.string().optional().nullable(),
  registriIva: z.any().optional().nullable(),
  codiceSedeInps: z.string().optional().nullable(),
  sedeInpsDescrizione: z.string().optional().nullable(),
  matricolaInps: z.string().optional().nullable(),
  codiceSedeInail: z.string().optional().nullable(),
  codiceDittaInail: z.string().optional().nullable(),
  numeroRiferimentoInail: z.string().optional().nullable(),
})

export async function GET(request: Request) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const cerca = searchParams.get('cerca') || ''
  const stato = searchParams.get('stato') || 'attive'
  const pagina = parseInt(searchParams.get('pagina') || '1')
  const perPagina = parseInt(searchParams.get('perPagina') || '25')

  try {
    await assureDbSchemaAligned()
    const where = {
      ...(cerca && {
        OR: [
          { ragioneSociale: { contains: cerca, mode: 'insensitive' as const } },
          { codiceFiscale: { contains: cerca, mode: 'insensitive' as const } },
          { partitaIva: { contains: cerca, mode: 'insensitive' as const } },
          { comune: { contains: cerca, mode: 'insensitive' as const } },
        ],
      }),
      ...(stato === 'attive' && { archiviata: false, attivo: true }),
      ...(stato === 'archiviate' && { archiviata: true }),
    }

    const [aziende, totale] = await Promise.all([
      prisma.company.findMany({
        where,
        orderBy: { ragioneSociale: 'asc' },
        skip: (pagina - 1) * perPagina,
        take: perPagina,
        include: {
          _count: {
            select: { workEntries: true, invoices: true },
          },
        },
      }),
      prisma.company.count({ where }),
    ])

    return NextResponse.json({
      aziende,
      paginazione: {
        totale,
        pagina,
        perPagina,
        totalePagine: Math.ceil(totale / perPagina),
      },
    })
  } catch (error) {
    console.error('Errore elenco aziende:', error)
    return NextResponse.json({ error: 'Errore interno del server' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 })

  try {
    const body = await request.json()
    const dati = nuovaAziendaSchema.parse(body)

    // Validazione fiscale precisa: Privato (solo CF) vs Partita IVA (Aziende/Professionisti)
    if (dati.paese === 'IT') {
      const verificaFiscale = validaDatiFiscaliCliente({
        tipoSoggetto: dati.tipoSoggetto,
        codiceFiscale: dati.codiceFiscale,
        partitaIva: dati.partitaIva,
        codiceDestinatarioSdi: dati.codiceDestinatarioSdi,
        pec: dati.pec,
      })

      if (!verificaFiscale.valida) {
        return NextResponse.json(
          { error: verificaFiscale.errori.join('. ') },
          { status: 400 }
        )
      }
    }

    const pIvaVal = dati.partitaIva?.trim() || null
    const obbligoAntiriciclaggio = dati.antiriciclaggioObbligo !== undefined
      ? dati.antiriciclaggioObbligo
      : Boolean(pIvaVal)

    // Predisposizione automatica di tutti i Registri IVA standard (A1, AS1, AI1, AR1, V1, V2, VS1, C1, CV1, R1)
    const registriIvaPredisposti = dati.registriIva ?? predisponiRegistriIvaAzienda()

    // Se il cliente nasce come FORFETTARI, imposta automaticamente regime FORFETTARIO e periodicità IVA ESCLUSO
    const isForfettario = dati.settoreAttivita === 'FORFETTARI' || dati.regimeContabile === 'FORFETTARIO'
    const regimeContabileFinale = dati.regimeContabile || (isForfettario ? 'FORFETTARIO' : undefined)
    const periodicitaIvaFinale = dati.periodicitaIva || (isForfettario ? 'ESCLUSO' : undefined)

    const azienda = await prisma.company.create({
      data: {
        ...dati,
        ...(regimeContabileFinale ? { regimeContabile: regimeContabileFinale } : {}),
        ...(periodicitaIvaFinale ? { periodicitaIva: periodicitaIvaFinale } : {}),
        pec: dati.pec || null,
        emailAmministrativa: dati.emailAmministrativa || null,
        codiceFiscale: dati.codiceFiscale?.trim().toUpperCase() || null,
        partitaIva: pIvaVal,
        antiriciclaggioObbligo: obbligoAntiriciclaggio,
        settoreAttivita: dati.settoreAttivita || (pIvaVal ? 'CONTABILITA' : 'CAF'),
        registriIva: registriIvaPredisposti,
      },
    })

    // Audit log
    await prisma.auditEvent.create({
      data: {
        userId: (session.user as any).id,
        entityType: 'Company',
        entityId: azienda.id,
        azione: 'CREATED',
        dettagli: { ragioneSociale: azienda.ragioneSociale },
      },
    })

    return NextResponse.json(azienda, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Dati non validi', dettagli: error.issues }, { status: 400 })
    }
    console.error('Errore creazione azienda:', error)
    return NextResponse.json({ error: 'Errore interno del server' }, { status: 500 })
  }
}
