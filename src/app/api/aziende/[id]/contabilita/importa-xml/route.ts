// src/app/api/aziende/[id]/contabilita/importa-xml/route.ts
// Importazione massiva Fatture Elettroniche XML/P7M (Fatture Emesse / Ricevute),
// auto-creazione Anagrafica Clienti/Fornitori della singola ditta e contabilizzazione in 1 clic.

import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import crypto from 'crypto'
import { Decimal } from 'decimal.js'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { assureDbSchemaAligned } from '@/lib/db-align'
import { parseFatturaPaXml, SoggettoFatturaPa } from '@/lib/xml/fattura-pa-parser'

async function upsertControparteAzienda(
  companyId: string,
  tipo: 'CLIENTE' | 'FORNITORE',
  soggetto: SoggettoFatturaPa
): Promise<{ id: string; creata: boolean; contoCodice: string }> {
  const piva = soggetto.partitaIva?.trim().toUpperCase() || null
  const cf = soggetto.codiceFiscale?.trim().toUpperCase() || null
  const denom = soggetto.denominazione.trim()

  // Cerca per P.IVA, poi per CF, poi per denominazione esatta nella stessa azienda
  let esistente = null
  if (piva) {
    esistente = await prisma.companyCounterparty.findFirst({
      where: { companyId, tipo, partitaIva: piva },
    })
  }
  if (!esistente && cf) {
    esistente = await prisma.companyCounterparty.findFirst({
      where: { companyId, tipo, codiceFiscale: cf },
    })
  }
  if (!esistente) {
    esistente = await prisma.companyCounterparty.findFirst({
      where: { companyId, tipo, denominazione: { equals: denom, mode: 'insensitive' } },
    })
  }

  if (esistente) {
    // Arricchisce eventuali campi mancanti senza sovrascrivere dati già completi
    await prisma.companyCounterparty.update({
      where: { id: esistente.id },
      data: {
        partitaIva: esistente.partitaIva || piva,
        codiceFiscale: esistente.codiceFiscale || cf,
        indirizzo: esistente.indirizzo || soggetto.indirizzo,
        cap: esistente.cap || soggetto.cap,
        comune: esistente.comune || soggetto.comune,
        provincia: esistente.provincia || soggetto.provincia,
        codiceSdi: esistente.codiceSdi || soggetto.codiceSdi || null,
        pec: esistente.pec || soggetto.pec || null,
      },
    })
    return {
      id: esistente.id,
      creata: false,
      contoCodice: esistente.contoContabileCodice || (tipo === 'CLIENTE' ? 'C-0001' : 'F-0001'),
    }
  }

  // Genera codice sottoconto progressivo (es. C-0001, C-0002... oppure F-0001...)
  const count = await prisma.companyCounterparty.count({ where: { companyId, tipo } })
  const pref = tipo === 'CLIENTE' ? 'C' : 'F'
  const contoCodice = `${pref}-${String(count + 1).padStart(4, '0')}`

  const nuova = await prisma.companyCounterparty.create({
    data: {
      companyId,
      tipo,
      contoContabileCodice: contoCodice,
      denominazione: denom,
      partitaIva: piva,
      codiceFiscale: cf,
      indirizzo: soggetto.indirizzo,
      cap: soggetto.cap,
      comune: soggetto.comune,
      provincia: soggetto.provincia,
      nazione: soggetto.nazione || 'IT',
      codiceSdi: soggetto.codiceSdi || null,
      pec: soggetto.pec || null,
    },
  })

  return { id: nuova.id, creata: true, contoCodice }
}

async function contabilizzaSingoloXml(companyId: string, xmlRecord: any) {
  const isVendita = xmlRecord.direzione === 'VENDITA'
  const isNC = xmlRecord.tipoDocumento === 'TD04' || xmlRecord.tipoDocumento === 'TD08'
  const castelletto: any[] = Array.isArray(xmlRecord.castellettoIva) ? xmlRecord.castellettoIva : []
  const primaAliq = castelletto[0]?.aliquota ?? 22
  const primaNatura = castelletto[0]?.natura || null
  const isSplit = castelletto.some((r) => (r.esigibilita || '').toUpperCase() === 'S')
  const isIntra = castelletto.some((r) => r.natura === 'N3.2')
  const haRitenuta = Number(xmlRecord.ritenutaImporto || 0) > 0

  let registroCodice = 'V1'
  let causaleCodice = 'VEN-ORD'
  let tipoRegistro = 'VENDITE'
  let segnoIva = 1

  if (isVendita) {
    tipoRegistro = 'VENDITE'
    if (isNC) {
      registroCodice = 'NCV1'
      causaleCodice = haRitenuta ? 'NC-VEN-RIT' : 'NC-VEN'
      segnoIva = -1
    } else if (isIntra) {
      registroCodice = 'V2'
      causaleCodice = 'VEN-INTRA'
    } else if (haRitenuta) {
      registroCodice = 'V1'
      causaleCodice = 'VEN-RIT'
    } else {
      registroCodice = 'V1'
      causaleCodice = 'VEN-ORD'
    }
  } else {
    tipoRegistro = 'ACQUISTI'
    if (isNC) {
      registroCodice = 'NCA1'
      causaleCodice = 'NC-ACQ'
      segnoIva = -1
    } else {
      registroCodice = 'A1'
      causaleCodice = haRitenuta ? 'ACQ-RIT' : 'ACQ-ORD'
    }
  }

  const dataDoc = new Date(xmlRecord.dataDocumento)
  const anno = dataDoc.getFullYear()
  const imp = Math.abs(Number(xmlRecord.imponibile || 0))
  const iva = Math.abs(Number(xmlRecord.impostaIva || 0))
  const contoControparte = xmlRecord.controparte?.contoContabileCodice || (isVendita ? '11.01.001' : '20.01.001')

  return prisma.$transaction(async (tx) => {
    const ultimo = await tx.companyAccountingEntry.findFirst({
      where: { companyId, registroCodice, anno },
      orderBy: { protocollo: 'desc' },
    })
    const protocollo = (ultimo?.protocollo ?? 0) + 1

    const entry = await tx.companyAccountingEntry.create({
      data: {
        companyId,
        dataRegistrazione: dataDoc,
        dataCompetenza: dataDoc,
        dataDocumento: dataDoc,
        numeroDocumento: xmlRecord.numeroDocumento,
        descrizione: `${isNC ? 'Nota di Credito' : 'Fattura'} ${xmlRecord.tipoDocumento} n. ${xmlRecord.numeroDocumento} — ${xmlRecord.controparteNome}`,
        anagraficaSoggetto: xmlRecord.controparteNome,
        contoDareCodice: isVendita ? (isNC ? '40.09.001' : contoControparte) : (isNC ? contoControparte : '30.01.001'),
        contoDareNome: isVendita
          ? isNC
            ? 'Resi e abbuoni su vendite'
            : xmlRecord.controparteNome
          : isNC
          ? xmlRecord.controparteNome
          : 'Acquisti merci e servizi',
        contoAvereCodice: isVendita ? (isNC ? contoControparte : '40.01.001') : (isNC ? '30.09.001' : contoControparte),
        contoAvereNome: isVendita
          ? isNC
            ? xmlRecord.controparteNome
            : 'Ricavi vendite e prestazioni'
          : isNC
          ? 'Resi su acquisti'
          : xmlRecord.controparteNome,
        importoDare: new Decimal(imp),
        importoAvere: new Decimal(imp),
        tipoRegistro,
        registroCodice,
        protocollo,
        anno,
        aliquotaIva: new Decimal(primaAliq),
        impostaIva: new Decimal(iva),
        naturaSdi: primaNatura,
        splitPayment: isSplit,
        causaleCodice,
        segnoIva,
        note: `Importata da XML: ${xmlRecord.nomeFile} | Totale Doc. € ${Number(xmlRecord.totaleDocumento || 0).toFixed(2)}`,
      },
    })

    const updatedXml = await tx.companyImportedXmlInvoice.update({
      where: { id: xmlRecord.id },
      data: {
        stato: 'CONTABILIZZATA',
        accountingEntryId: entry.id,
        registroAssegnato: registroCodice,
        protocolloAssegnato: protocollo,
      },
    })

    return { entry, updatedXml, registroCodice, protocollo }
  })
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
    const { searchParams } = new URL(request.url)
    const direzione = (searchParams.get('direzione') || 'VENDITA').toUpperCase()
    const tipoControparte = direzione === 'ACQUISTO' ? 'FORNITORE' : 'CLIENTE'

    const [fatture, controparti] = await Promise.all([
      prisma.companyImportedXmlInvoice.findMany({
        where: { companyId: params.id, direzione },
        include: { controparte: true },
        orderBy: [{ dataDocumento: 'desc' }, { createdAt: 'desc' }],
        take: 300,
      }),
      prisma.companyCounterparty.findMany({
        where: { companyId: params.id, tipo: tipoControparte },
        orderBy: { denominazione: 'asc' },
      }),
    ])

    const daContabilizzare = fatture.filter((f) => f.stato === 'DA_CONTABILIZZARE').length
    const contabilizzate = fatture.filter((f) => f.stato === 'CONTABILIZZATA').length

    return NextResponse.json({
      successo: true,
      fatture,
      controparti,
      statistiche: {
        totale: fatture.length,
        daContabilizzare,
        contabilizzate,
        totaleClientiAnagrafica: controparti.length,
      },
    })
  } catch (error: any) {
    console.error('Errore GET importa-xml:', error)
    return NextResponse.json({ error: error.message || 'Errore lettura fatture XML' }, { status: 500 })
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
    const contentType = request.headers.get('content-type') || ''

    // ── A. CONTABILIZZAZIONE IN 1 CLIC (singola o massiva) ──
    if (contentType.includes('application/json')) {
      const body = await request.json()
      const direzione = (body.direzione || 'VENDITA').toUpperCase()

      if (body.action === 'contabilizza' && body.xmlId) {
        const xmlRec = await prisma.companyImportedXmlInvoice.findFirst({
          where: { id: body.xmlId, companyId: params.id },
          include: { controparte: true },
        })
        if (!xmlRec) return NextResponse.json({ error: 'Fattura XML non trovata' }, { status: 404 })
        if (xmlRec.stato === 'CONTABILIZZATA') {
          return NextResponse.json({
            successo: true,
            messaggio: `Fattura già contabilizzata (${xmlRec.registroAssegnato}/${xmlRec.protocolloAssegnato}).`,
          })
        }
        const res = await contabilizzaSingoloXml(params.id, xmlRec)
        return NextResponse.json({
          successo: true,
          messaggio: `Fattura n. ${xmlRec.numeroDocumento} contabilizzata automaticamente con protocollo ${res.registroCodice}/${res.protocollo}!`,
          ...res,
        })
      }

      if (body.action === 'contabilizza-tutte') {
        const pendenti = await prisma.companyImportedXmlInvoice.findMany({
          where: { companyId: params.id, direzione, stato: 'DA_CONTABILIZZARE' },
          include: { controparte: true },
          orderBy: [{ dataDocumento: 'asc' }, { numeroDocumento: 'asc' }],
        })
        let conteggio = 0
        for (const rec of pendenti) {
          await contabilizzaSingoloXml(params.id, rec)
          conteggio++
        }
        return NextResponse.json({
          successo: true,
          contabilizzate: conteggio,
          messaggio:
            conteggio > 0
              ? `Contabilizzate ${conteggio} fatture XML in ordine cronologico con protocolli progressivi automatici!`
              : 'Nessuna fattura da contabilizzare.',
        })
      }

      return NextResponse.json({ error: 'Azione non riconosciuta' }, { status: 400 })
    }

    // ── B. CARICAMENTO MULTIPLO FILE XML / P7M + AUTO-CREAZIONE ANAGRAFICA CLIENTI ──
    const formData = await request.formData()
    const direzione = String(formData.get('direzione') || 'VENDITA').toUpperCase() as 'VENDITA' | 'ACQUISTO'
    const files = formData.getAll('files') as File[]
    const singleFile = formData.get('file') as File | null
    const allFiles = files.length > 0 ? files : singleFile ? [singleFile] : []

    if (allFiles.length === 0) {
      return NextResponse.json({ error: 'Seleziona uno o più file .xml o .xml.p7m' }, { status: 400 })
    }

    let importate = 0
    let duplicati = 0
    let nuoviSoggettiCreati = 0
    const errori: string[] = []

    for (const file of allFiles) {
      try {
        const buf = Buffer.from(await file.arrayBuffer())
        const xmlHash = crypto.createHash('sha256').update(buf).digest('hex')

        // Idempotenza: se questo identico XML è già stato importato per l'azienda, salta senza errori
        const giaPresente = await prisma.companyImportedXmlInvoice.findUnique({
          where: { companyId_xmlHash: { companyId: params.id, xmlHash } },
          select: { id: true },
        })
        if (giaPresente) {
          duplicati++
          continue
        }

        const parsed = parseFatturaPaXml(buf)
        const soggettoControparte = direzione === 'VENDITA' ? parsed.cessionario : parsed.cedente
        const tipoControparte = direzione === 'VENDITA' ? 'CLIENTE' : 'FORNITORE'

        const cp = await upsertControparteAzienda(params.id, tipoControparte, soggettoControparte)
        if (cp.creata) nuoviSoggettiCreati++

        await prisma.companyImportedXmlInvoice.create({
          data: {
            companyId: params.id,
            direzione,
            nomeFile: file.name,
            xmlHash,
            tipoDocumento: parsed.tipoDocumento,
            numeroDocumento: parsed.numeroDocumento,
            dataDocumento: new Date(parsed.dataDocumento),
            controparteId: cp.id,
            controparteNome: soggettoControparte.denominazione,
            contropartePiva: soggettoControparte.partitaIva,
            controparteCf: soggettoControparte.codiceFiscale,
            imponibile: new Decimal(parsed.imponibile),
            impostaIva: new Decimal(parsed.impostaIva),
            totaleDocumento: new Decimal(parsed.totaleDocumento),
            ritenutaImporto: parsed.ritenutaImporto != null ? new Decimal(parsed.ritenutaImporto) : null,
            bolloImporto: parsed.bolloImporto != null ? new Decimal(parsed.bolloImporto) : null,
            castellettoIva: parsed.castellettoIva as any,
            righeDettaglio: parsed.righeDettaglio as any,
            datiCedente: parsed.cedente as any,
            datiCessionario: parsed.cessionario as any,
            stato: 'DA_CONTABILIZZARE',
          },
        })
        importate++
      } catch (err: any) {
        errori.push(`${file.name}: ${err.message || 'Errore parsing XML'}`)
      }
    }

    return NextResponse.json({
      successo: true,
      importate,
      duplicati,
      nuoviSoggettiCreati,
      errori,
      messaggio: `Importate ${importate} fatture XML (${nuoviSoggettiCreati} nuove anagrafiche ${direzione === 'VENDITA' ? 'clienti' : 'fornitori'} create automaticamente${duplicati > 0 ? `, ${duplicati} già presenti ignorate` : ''}).`,
    })
  } catch (error: any) {
    console.error('Errore POST importa-xml:', error)
    return NextResponse.json({ error: error.message || 'Errore importazione XML' }, { status: 500 })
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
    const xmlId = searchParams.get('xmlId')
    if (!xmlId) return NextResponse.json({ error: 'xmlId mancante' }, { status: 400 })

    await prisma.companyImportedXmlInvoice.deleteMany({
      where: { id: xmlId, companyId: params.id, stato: { not: 'CONTABILIZZATA' } },
    })
    return NextResponse.json({ successo: true })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
