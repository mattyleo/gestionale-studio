// src/app/api/aziende/[id]/contabilita/route.ts
// Gestione Contabilità, Prima Nota, Registri IVA con Protocolli e Scritture NO IVA dello studio
// Specifiche Dott. Antonio Tuzio

import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { assureDbSchemaAligned } from '@/lib/db-align'
import { analizzaFiscaleCliente } from '@/lib/fiscal-intelligence'
import { REGISTRI_IVA_STANDARD, TIPI_SCRITTURE_NO_IVA, trovaRegistroIva, predisponiRegistriIvaAzienda } from '@/lib/registri-iva'
import { CAUSALI_CONTABILI, trovaCausaleContabile } from '@/lib/causali-contabili'
import pianiDeiContiStudio from '@/data/piani-dei-conti.json'
import { Decimal } from 'decimal.js'

interface DiagnosticaProtocolli {
  registroCodice: string
  anno: number
  totaleScritture: number
  regolare: boolean
  salti: number[]
  duplicati: number[]
  inversioniCronologiche: number
  senzaProtocollo: number
  messaggi: string[]
}

function calcolaDiagnosticaProtocolli(
  scritture: Array<{ id: string; protocollo: number | null; dataRegistrazione: Date }>,
  registroCodice: string,
  anno: number
): DiagnosticaProtocolli {
  const messaggi: string[] = []
  const salti: number[] = []
  const duplicati: number[] = []
  let senzaProtocollo = 0
  let inversioniCronologiche = 0

  if (scritture.length === 0) {
    return {
      registroCodice,
      anno,
      totaleScritture: 0,
      regolare: true,
      salti,
      duplicati,
      inversioniCronologiche,
      senzaProtocollo,
      messaggi: ['Nessuna registrazione presente nel registro selezionato.'],
    }
  }

  const conProt = scritture.filter((s) => {
    if (s.protocollo == null || s.protocollo <= 0) {
      senzaProtocollo++
      return false
    }
    return true
  })

  if (senzaProtocollo > 0) {
    messaggi.push(`${senzaProtocollo} registrazioni prive di numero di protocollo obbligatorio.`)
  }

  const ordinatiPerProt = [...conProt].sort((a, b) => (a.protocollo! - b.protocollo!))
  const visti = new Set<number>()
  let atteso = 1

  for (let i = 0; i < ordinatiPerProt.length; i++) {
    const curr = ordinatiPerProt[i].protocollo!
    if (visti.has(curr)) {
      if (!duplicati.includes(curr)) duplicati.push(curr)
    } else {
      visti.add(curr)
      if (curr > atteso) {
        for (let m = atteso; m < curr; m++) {
          salti.push(m)
        }
      }
      atteso = curr + 1
    }

    if (i > 0) {
      const prevData = ordinatiPerProt[i - 1].dataRegistrazione.getTime()
      const currData = ordinatiPerProt[i].dataRegistrazione.getTime()
      if (currData < prevData) {
        inversioniCronologiche++
      }
    }
  }

  if (duplicati.length > 0) {
    messaggi.push(`Protocolli duplicati rilevati: #${duplicati.join(', #')}.`)
  }
  if (salti.length > 0) {
    const preview = salti.length > 10 ? `${salti.slice(0, 10).join(', #')}... (+${salti.length - 10})` : salti.join(', #')
    messaggi.push(`Salti / buchi di numerazione rilevati: mancano i protocolli #${preview}.`)
  }
  if (inversioniCronologiche > 0) {
    messaggi.push(`${inversioniCronologiche} registrazioni hanno data non coerente con l'ordine progressivo del protocollo.`)
  }

  const regolare = senzaProtocollo === 0 && duplicati.length === 0 && salti.length === 0 && inversioniCronologiche === 0
  if (regolare) {
    messaggi.push(`Sequenza protocolli regolare (da 1 a ${ordinatiPerProt.length}) e allineata cronologicamente.`)
  }

  return {
    registroCodice,
    anno,
    totaleScritture: scritture.length,
    regolare,
    salti,
    duplicati,
    inversioniCronologiche,
    senzaProtocollo,
    messaggi,
  }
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
    const filtroRegistro = searchParams.get('registroCodice') // es. 'A1', 'V1', 'C1', 'AR1'
    const filtroAnno = searchParams.get('anno') ? parseInt(searchParams.get('anno')!) : null

    // Costruisci clausola where per le registrazioni contabili
    const whereEntries: any = { companyId: params.id }
    if (filtroRegistro && filtroRegistro !== 'TUTTI') {
      whereEntries.registroCodice = filtroRegistro
    }
    if (filtroAnno) {
      whereEntries.anno = filtroAnno
    }

    const annoAttivo = filtroAnno || new Date().getFullYear()

    const [azienda, entries, tutteEntriesAnno] = await Promise.all([
      prisma.company.findUnique({
        where: { id: params.id },
        include: {
          invoices: {
            where: { stato: 'EMESSA' },
            select: {
              id: true,
              numero: true,
              sezionale: true,
              dataDocumento: true,
              totaleDocumento: true,
              imponibile: true,
              totaleIva: true,
            },
            orderBy: { dataDocumento: 'desc' },
            take: 50,
          },
        },
      }),
      prisma.companyAccountingEntry.findMany({
        where: whereEntries,
        orderBy: [
          { protocollo: 'desc' },
          { dataRegistrazione: 'desc' },
        ],
        take: 300,
      }),
      prisma.companyAccountingEntry.findMany({
        where: {
          companyId: params.id,
          anno: annoAttivo,
        },
        select: {
          id: true,
          registroCodice: true,
          tipoRegistro: true,
          protocollo: true,
          dataRegistrazione: true,
          numeroDocumento: true,
          descrizione: true,
          anagraficaSoggetto: true,
          contoDareCodice: true,
          contoDareNome: true,
          contoAvereCodice: true,
          contoAvereNome: true,
          importoDare: true,
          importoAvere: true,
          aliquotaIva: true,
          impostaIva: true,
          percentualeDetraibilita: true,
          ivaIndetraibile: true,
          causaleCodice: true,
          segnoIva: true,
          reverseCharge: true,
          splitPayment: true,
          isScritturaNoIva: true,
          scritturaGemellaId: true,
          createdAt: true,
        },
        orderBy: [
          { dataRegistrazione: 'asc' },
          { createdAt: 'asc' },
        ],
      }),
    ])

    if (!azienda) {
      return NextResponse.json({ error: 'Azienda non trovata' }, { status: 404 })
    }

    // Auto-suggerimento fiscale assistente studio
    const suggerimento = analizzaFiscaleCliente(azienda)

    // Calcolo riassuntivo Liquidazione IVA sull'intero anno fiscale (con storni Note di Credito NCA1/NCV1,
    // Reverse Charge semplificato/doppia annotazione, Intra-UE e Split Payment)
    let totaleIvaDebito = 0
    let totaleImponibileVendite = 0
    for (const inv of azienda.invoices) {
      const annoInv = inv.dataDocumento ? new Date(inv.dataDocumento).getFullYear() : annoAttivo
      if (annoInv === annoAttivo) {
        totaleIvaDebito += Number(inv.totaleIva || 0)
        totaleImponibileVendite += Number(inv.imponibile || 0)
      }
    }

    let totaleIvaCredito = 0
    let totaleIvaIndetraibile = 0
    let totaleImponibileAcquisti = 0
    let stornoImponibileAcquisti = 0
    let stornoIvaAcquisti = 0
    let stornoImponibileVendite = 0
    let stornoIvaVendite = 0
    let ivaReverseChargeDebito = 0
    let ivaSplitPaymentErario = 0

    for (const entry of tutteEntriesAnno) {
      if (entry.isScritturaNoIva) continue
      const regCod = (entry.registroCodice || '').toUpperCase()
      const causaleDef = trovaCausaleContabile(entry.causaleCodice)
      // Determina segno IVA: -1 per registri Note di Credito (NCA1/NCV1) o causali di storno
      const segno =
        entry.segnoIva === 0
          ? 0
          : entry.segnoIva === -1 || regCod === 'NCA1' || regCod === 'NCV1' || causaleDef?.segnoIva === -1
          ? -1
          : 1

      if (segno === 0) continue

      const ivaVal = Math.abs(Number(entry.impostaIva || 0))
      const percDetr = Math.max(0, Math.min(100, Number(entry.percentualeDetraibilita ?? 100)))
      const ivaIndetrVal =
        entry.ivaIndetraibile != null
          ? Math.abs(Number(entry.ivaIndetraibile))
          : Number(((ivaVal * (100 - percDetr)) / 100).toFixed(2))
      const ivaDetrVal = Math.max(0, Number((ivaVal - ivaIndetrVal).toFixed(2)))

      const impAcq = Math.abs(Number(entry.importoDare || entry.importoAvere || 0))
      const impVen = Math.abs(Number(entry.importoAvere || entry.importoDare || 0))

      const isAcquisto =
        regCod === 'NCA1' || entry.tipoRegistro === 'ACQUISTI' || regCod.startsWith('A')
      const isVendita =
        regCod === 'NCV1' ||
        entry.tipoRegistro === 'VENDITE' ||
        entry.tipoRegistro === 'CORRISPETTIVI' ||
        regCod.startsWith('V') ||
        regCod.startsWith('C')

      if (isAcquisto) {
        if (segno === -1) {
          // Nota di credito ricevuta (NCA1): riduce imponibile acquisti e IVA a credito
          totaleIvaCredito -= ivaDetrVal
          totaleImponibileAcquisti -= impAcq
          stornoIvaAcquisti += ivaDetrVal
          stornoImponibileAcquisti += impAcq
        } else {
          totaleIvaCredito += ivaDetrVal
          totaleIvaIndetraibile += ivaIndetrVal
          totaleImponibileAcquisti += impAcq

          // Reverse Charge / Intra-UE in modalità SEMPLIFICATA (senza scrittura gemella su V2):
          // computa automaticamente anche l'IVA a debito in liquidazione per mantenere la neutralità
          const isSemplificato =
            (causaleDef?.meccanismo === 'REVERSE_CHARGE_SEMPL' ||
              causaleDef?.meccanismo === 'INTRA_UE_SEMPL') &&
            !entry.scritturaGemellaId
          if (isSemplificato && ivaVal > 0) {
            totaleIvaDebito += ivaVal
            ivaReverseChargeDebito += ivaVal
          }
        }
      } else if (isVendita) {
        if (segno === -1) {
          // Nota di credito emessa (NCV1): riduce imponibile vendite e IVA a debito
          totaleIvaDebito -= ivaVal
          totaleImponibileVendite -= impVen
          stornoIvaVendite += ivaVal
          stornoImponibileVendite += impVen
        } else {
          totaleIvaDebito += ivaVal
          totaleImponibileVendite += impVen
          if (entry.reverseCharge && entry.scritturaGemellaId) {
            ivaReverseChargeDebito += ivaVal
          }
          if (entry.splitPayment) {
            ivaSplitPaymentErario += ivaVal
          }
        }
      }
    }

    const saldoIva = totaleIvaDebito - totaleIvaCredito

    // Struttura Piano dei Conti in base al regime
    const regime = azienda.regimeContabile || suggerimento.regimeContabile || 'SEMPLIFICATO'
    const pianoConti = getPianoContiPerRegime(regime)

    // Conteggio e prossimo protocollo progressivo per OGNI registro dell'anno
    const conteggiPerRegistro: Record<string, number> = {}
    const maxProtocolloPerRegistro: Record<string, number> = {}
    for (const r of REGISTRI_IVA_STANDARD) {
      conteggiPerRegistro[r.codice] = 0
      maxProtocolloPerRegistro[r.codice] = 0
    }
    for (const e of tutteEntriesAnno) {
      const reg = (e.registroCodice || 'A1').toUpperCase()
      conteggiPerRegistro[reg] = (conteggiPerRegistro[reg] || 0) + 1
      if (e.protocollo != null && e.protocollo > (maxProtocolloPerRegistro[reg] || 0)) {
        maxProtocolloPerRegistro[reg] = e.protocollo
      }
    }

    const prossimiProtocolliPerRegistro: Record<string, number> = {}
    for (const r of REGISTRI_IVA_STANDARD) {
      prossimiProtocolliPerRegistro[r.codice] = (maxProtocolloPerRegistro[r.codice] || 0) + 1
    }

    // Diagnostica automatica protocolli per il registro selezionato (o A1 se TUTTI)
    const regDiagnostica = filtroRegistro && filtroRegistro !== 'TUTTI' ? filtroRegistro.toUpperCase() : 'A1'
    const entriesRegDiagnostica = tutteEntriesAnno.filter(
      (e) => (e.registroCodice || 'A1').toUpperCase() === regDiagnostica
    )
    const diagnosticaProtocolli = calcolaDiagnosticaProtocolli(entriesRegDiagnostica, regDiagnostica, annoAttivo)

    return NextResponse.json({
      azienda: {
        id: azienda.id,
        ragioneSociale: azienda.ragioneSociale,
        partitaIva: azienda.partitaIva,
        codiceFiscale: azienda.codiceFiscale,
        tipoSoggetto: azienda.tipoSoggetto,
        dataInizioAttivita: azienda.dataInizioAttivita,
        periodicitaIva: azienda.periodicitaIva,
        codiceAteco: azienda.codiceAteco,
        descrizioneAteco: azienda.descrizioneAteco,
        regimeContabile: azienda.regimeContabile,
        gruppoAmmortamenti: azienda.gruppoAmmortamenti,
        ibanRiferimento: azienda.ibanRiferimento,
        registriIva: azienda.registriIva || predisponiRegistriIvaAzienda(),
      },
      registriDisponibili: REGISTRI_IVA_STANDARD,
      causaliDisponibili: CAUSALI_CONTABILI,
      tipiScrittureNoIva: TIPI_SCRITTURE_NO_IVA,
      conteggiPerRegistro,
      prossimiProtocolliPerRegistro,
      prossimoProtocollo: prossimiProtocolliPerRegistro[regDiagnostica] || 1,
      diagnosticaProtocolli,
      primaNota: entries,
      libroGiornale: tutteEntriesAnno,
      quadraturaIva: {
        periodicitaIva: azienda.periodicitaIva || 'TRIMESTRALE',
        totaleImponibileVendite,
        totaleIvaDebito,
        totaleImponibileAcquisti,
        totaleIvaCredito,
        totaleIvaIndetraibile,
        stornoImponibileAcquisti,
        stornoIvaAcquisti,
        stornoImponibileVendite,
        stornoIvaVendite,
        ivaReverseChargeDebito,
        ivaSplitPaymentErario,
        saldoIva,
        esito: saldoIva > 0 ? 'A_DEBITO' : saldoIva < 0 ? 'A_CREDITO' : 'A_PAREGGIO',
        fattureEmesseConteggio: azienda.invoices.length,
        registrazioniTotali: tutteEntriesAnno.length,
      },
      monitoraggioForfettario:
        regime === 'FORFETTARIO'
          ? (() => {
              const ricaviAnno = Math.max(0, Number(totaleImponibileVendite.toFixed(2)))
              const sogliaOrdinaria = 85000
              const sogliaImmediata = 100000
              const percentualeSu85k = Number(((ricaviAnno / sogliaOrdinaria) * 100).toFixed(1))
              const residuo85k = Number(Math.max(0, sogliaOrdinaria - ricaviAnno).toFixed(2))
              const residuo100k = Number(Math.max(0, sogliaImmediata - ricaviAnno).toFixed(2))
              let livello: 'OK' | 'ATTENZIONE' | 'SUPERATA_85K' | 'SUPERATA_100K' = 'OK'
              let messaggio = `Ricavi dell'anno ${annoAttivo} entro la soglia forfettaria (€ ${residuo85k.toLocaleString('it-IT', { minimumFractionDigits: 2 })} residui prima di € 85.000).`
              if (ricaviAnno > sogliaImmediata) {
                livello = 'SUPERATA_100K'
                messaggio = `ALERT CRITICO: Superata la soglia di € 100.000! Decadenza IMMEDIATA dal Regime Forfettario in corso d'anno ${annoAttivo} con obbligo di addebito IVA dalla fattura che ha determinato il superamento (art. 1 c. 71 L. 190/2014).`
              } else if (ricaviAnno > sogliaOrdinaria) {
                livello = 'SUPERATA_85K'
                messaggio = `ALERT SOGLIA € 85.000 SUPERATA: il contribuente resta forfettario fino al 31/12/${annoAttivo} (salvo superamento di € 100.000), ma uscirà dal regime dal 1° gennaio ${annoAttivo + 1}.`
              } else if (ricaviAnno >= 68000) {
                livello = 'ATTENZIONE'
                messaggio = `ATTENZIONE (${percentualeSu85k}% della soglia): avvicinamento al limite di € 85.000 (residuo € ${residuo85k.toLocaleString('it-IT', { minimumFractionDigits: 2 })}). Monitorare attentamente gli incassi prima di fine anno.`
              }
              return {
                ricaviAnno,
                sogliaOrdinaria,
                sogliaImmediata,
                percentualeSu85k,
                residuo85k,
                residuo100k,
                livello,
                messaggio,
              }
            })()
          : null,
      pianoConti,
      suggerimentoStudio: suggerimento,
    })
  } catch (error: any) {
    console.error('Errore get contabilità:', error)
    return NextResponse.json({ error: error.message || 'Errore recupero dati contabili' }, { status: 500 })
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

    // ── 1. AZIONE SPECIALE: RINUMERAZIONE / MODIFICA PROTOCOLLI ──
    if (body.action === 'rinumera-protocolli') {
      const registroCodice = (body.registroCodice || 'A1').toUpperCase()
      const anno = body.anno ? parseInt(body.anno) : new Date().getFullYear()
      const numeroPartenza = Math.max(1, parseInt(body.numeroPartenza || '1') || 1)

      // Recupera tutte le scritture del registro ordinate per data registrazione, protocollo e creazione
      const scritture = await prisma.companyAccountingEntry.findMany({
        where: {
          companyId: params.id,
          registroCodice,
          anno,
        },
        orderBy: [
          { dataRegistrazione: 'asc' },
          { protocollo: 'asc' },
          { createdAt: 'asc' },
        ],
      })

      if (scritture.length === 0) {
        return NextResponse.json({
          successo: true,
          conteggioRinumerati: 0,
          messaggio: `Nessuna registrazione trovata per il registro ${registroCodice} nell'anno ${anno}.`,
        })
      }

      // Rinumerazione sequenziale atomica senza buchi
      await prisma.$transaction(
        scritture.map((sc, idx) =>
          prisma.companyAccountingEntry.update({
            where: { id: sc.id },
            data: { protocollo: numeroPartenza + idx },
          })
        )
      )

      return NextResponse.json({
        successo: true,
        conteggioRinumerati: scritture.length,
        registroCodice,
        anno,
        messaggio: `Rinumerazione completata: corretti e riordinati ${scritture.length} protocolli (da ${numeroPartenza} a ${numeroPartenza + scritture.length - 1}) sul registro ${registroCodice}/${anno}.`,
      })
    }

    // ── 1b. AZIONE SPECIALE: MODIFICA SINGOLO PROTOCOLLO ──
    if (body.action === 'modifica-protocollo') {
      const { entryId, nuovoProtocollo, nuovoRegistroCodice } = body
      const protNum = parseInt(nuovoProtocollo)
      if (!entryId || isNaN(protNum) || protNum < 1) {
        return NextResponse.json(
          { error: 'Il numero di protocollo è obbligatorio e deve essere un intero positivo (>= 1).' },
          { status: 400 }
        )
      }

      const esistente = await prisma.companyAccountingEntry.findFirst({
        where: { id: entryId, companyId: params.id },
      })
      if (!esistente) {
        return NextResponse.json({ error: 'Registrazione non trovata' }, { status: 404 })
      }

      const regTarget = (nuovoRegistroCodice || esistente.registroCodice || 'A1').toUpperCase()
      const regDef = trovaRegistroIva(regTarget)

      const aggiornata = await prisma.companyAccountingEntry.update({
        where: { id: entryId },
        data: {
          protocollo: protNum,
          registroCodice: regTarget,
          tipoRegistro: regDef.tipo,
        },
      })

      return NextResponse.json({
        successo: true,
        registrazione: aggiornata,
        messaggio: `Protocollo aggiornato a ${regTarget}/${protNum}.`,
      })
    }

    // ── 1c. AZIONE SPECIALE: SALVATAGGIO TABELLONE MENSILE CORRISPETTIVI (C1) ──
    if (body.action === 'salva-corrispettivi-mese') {
      const annoCorr = parseInt(String(body.anno || new Date().getFullYear()), 10)
      const meseCorr = parseInt(String(body.mese || new Date().getMonth() + 1), 10) // 1..12
      const righeGiorni: Array<{
        giorno: number
        lordo22?: number
        lordo10?: number
        lordo4?: number
        esentiArt10?: number
        nonImpArt8?: number
        forfettario?: number
        fattureSuCorrisp?: number
        note?: string
      }> = Array.isArray(body.righe) ? body.righe : []

      // Divieto corrispettivi negativi nel tabellone (art. 24 DPR 633/72)
      for (const r of righeGiorni) {
        const vals = [r.lordo22, r.lordo10, r.lordo4, r.esentiArt10, r.nonImpArt8, r.forfettario, r.fattureSuCorrisp]
        if (vals.some((v) => Number(v || 0) < 0)) {
          return NextResponse.json(
            {
              error: `Giorno ${r.giorno}: il tabellone corrispettivi non accetta importi negativi. Eventuali resi o storni eccedenti vanno registrati in Prima Nota.`,
            },
            { status: 400 }
          )
        }
      }

      const meseTag = `CORR-${annoCorr}-${String(meseCorr).padStart(2, '0')}`
      const daCreare: any[] = []

      for (const r of righeGiorni) {
        const dataGiorno = new Date(Date.UTC(annoCorr, meseCorr - 1, r.giorno))
        const quote = [
          { lordo: Number(r.lordo22 || 0), aliq: 22, label: 'Corrispettivi 22%', natura: null },
          { lordo: Number(r.lordo10 || 0), aliq: 10, label: 'Corrispettivi 10%', natura: null },
          { lordo: Number(r.lordo4 || 0), aliq: 4, label: 'Corrispettivi 4%', natura: null },
          { lordo: Number(r.esentiArt10 || 0), aliq: 0, label: 'Corrispettivi Esenti Art. 10', natura: 'N4' },
          { lordo: Number(r.nonImpArt8 || 0), aliq: 0, label: 'Corrispettivi Non Imp. Art. 8', natura: 'N3.1' },
          { lordo: Number(r.forfettario || 0), aliq: 0, label: 'Corrispettivi Forfettario L. 190/2014', natura: 'N2.2' },
        ]
        for (const q of quote) {
          if (q.lordo <= 0) continue
          const imponibile = q.aliq > 0 ? Number((q.lordo / (1 + q.aliq / 100)).toFixed(2)) : q.lordo
          const iva = Number((q.lordo - imponibile).toFixed(2))
          daCreare.push({
            companyId: params.id,
            dataRegistrazione: dataGiorno,
            dataCompetenza: dataGiorno,
            numeroDocumento: `${meseTag}-G${String(r.giorno).padStart(2, '0')}`,
            dataDocumento: dataGiorno,
            descrizione: `${q.label} del ${String(r.giorno).padStart(2, '0')}/${String(meseCorr).padStart(2, '0')}/${annoCorr}${r.note ? ` — ${r.note}` : ''}`,
            contoDareCodice: '1010',
            contoDareNome: 'Cassa / Incassi Corrispettivi RT',
            contoAvereCodice: '3020',
            contoAvereNome: 'Corrispettivi vendite al minuto',
            importoDare: new Decimal(imponibile),
            importoAvere: new Decimal(imponibile),
            tipoRegistro: 'CORRISPETTIVI',
            registroCodice: 'C1',
            anno: annoCorr,
            aliquotaIva: new Decimal(q.aliq),
            impostaIva: new Decimal(iva),
            naturaSdi: q.natura,
            anagraficaSoggetto: 'Corrispettivi Giornalieri RT',
            causaleCodice: 'COR-SCO',
            segnoIva: 1,
            note: meseTag,
          })
        }
      }

      await prisma.$transaction(async (tx) => {
        // Sostituzione idempotente delle righe già salvate dal tabellone per lo stesso mese/anno
        await tx.companyAccountingEntry.deleteMany({
          where: {
            companyId: params.id,
            registroCodice: 'C1',
            anno: annoCorr,
            note: meseTag,
          },
        })

        const ultimo = await tx.companyAccountingEntry.findFirst({
          where: { companyId: params.id, registroCodice: 'C1', anno: annoCorr },
          orderBy: { protocollo: 'desc' },
        })
        let prot = (ultimo?.protocollo ?? 0) + 1

        for (const item of daCreare) {
          await tx.companyAccountingEntry.create({
            data: { ...item, protocollo: prot++ },
          })
        }
      })

      return NextResponse.json({
        successo: true,
        salvate: daCreare.length,
        messaggio: `Tabellone Corrispettivi ${String(meseCorr).padStart(2, '0')}/${annoCorr} contabilizzato sul registro C1 (${daCreare.length} righe con scorporo IVA automatico).`,
      })
    }

    // ── 2. INSERIMENTO REGISTRAZIONE PRIMA NOTA / IVA CON MOTORE CAUSALI ──
    const {
      dataRegistrazione,
      dataCompetenza,
      numeroDocumento,
      dataDocumento,
      descrizione,
      contoDareCodice,
      contoDareNome,
      contoAvereCodice,
      contoAvereNome,
      importoDare,
      importoAvere,
      tipoRegistro,
      registroCodice,
      protocollo,
      anno,
      codiceIvaCgn,
      naturaSdi,
      anagraficaSoggetto,
      isScritturaNoIva,
      aliquotaIva,
      impostaIva,
      percentualeDetraibilita,
      reverseCharge,
      splitPayment,
      causaleCodice,
      segnoIva,
      note,
    } = body

    const causaleDef = trovaCausaleContabile(causaleCodice)
    const descrizioneFinale = (descrizione || causaleDef?.descrizione || '').trim()

    if (!descrizioneFinale) {
      return NextResponse.json({ error: 'La causale / descrizione operazione è obbligatoria' }, { status: 400 })
    }

    const dataReg = dataRegistrazione ? new Date(dataRegistrazione) : new Date()
    const annoFiscale = anno ? parseInt(anno) : dataReg.getFullYear()
    const codReg = (
      registroCodice ||
      causaleDef?.registroDefault ||
      (tipoRegistro === 'VENDITE' ? 'V1' : tipoRegistro === 'CORRISPETTIVI' ? 'C1' : 'A1')
    ).toUpperCase()

    // Calcolo Protocollo Automatico Progressivo (campo sempre obbligatorio per ordinamento stampa registri IVA)
    let protocolloAssegnato = protocollo ? parseInt(protocollo) : null
    if (!protocolloAssegnato || isNaN(protocolloAssegnato) || protocolloAssegnato < 1) {
      const ultimo = await prisma.companyAccountingEntry.findFirst({
        where: {
          companyId: params.id,
          registroCodice: codReg,
          anno: annoFiscale,
        },
        orderBy: { protocollo: 'desc' },
      })
      protocolloAssegnato = (ultimo?.protocollo ?? 0) + 1
    } else {
      // Controllo automatico: avvisa se il protocollo inserito manualmente è già occupato nello stesso registro/anno
      const duplicato = await prisma.companyAccountingEntry.findFirst({
        where: {
          companyId: params.id,
          registroCodice: codReg,
          anno: annoFiscale,
          protocollo: protocolloAssegnato,
        },
        select: { id: true, descrizione: true },
      })
      if (duplicato && !body.consentiDuplicato) {
        return NextResponse.json(
          {
            error: `Il protocollo ${codReg}/${protocolloAssegnato} (${annoFiscale}) è già assegnato alla registrazione "${duplicato.descrizione}". Lascia il campo automatico oppure usa "Modifica Protocolli" per riordinare.`,
          },
          { status: 409 }
        )
      }
    }

    // Determina tipo registro macro, segno IVA (-1 per Note di Credito su NCA1/NCV1) e flag speciali
    const regDef = trovaRegistroIva(codReg)
    const macroTipo = regDef.tipo || tipoRegistro || 'GENERALE'
    const segnoFinale: number =
      typeof segnoIva === 'number'
        ? segnoIva
        : causaleDef
        ? causaleDef.segnoIva
        : codReg === 'NCA1' || codReg === 'NCV1'
        ? -1
        : 1

    const isReverse =
      Boolean(reverseCharge) ||
      causaleDef?.meccanismo === 'REVERSE_CHARGE_SEMPL' ||
      causaleDef?.meccanismo === 'REVERSE_CHARGE_DOPPIA' ||
      causaleDef?.meccanismo === 'INTRA_UE_SEMPL' ||
      causaleDef?.meccanismo === 'INTRA_UE_DOPPIA' ||
      causaleDef?.meccanismo === 'NOTA_CREDITO_RC_DOPPIA'

    const isSplit =
      Boolean(splitPayment) ||
      causaleDef?.meccanismo === 'SPLIT_PAYMENT_ACQ' ||
      causaleDef?.meccanismo === 'NOTA_CREDITO_SP_DOPPIA'

    const isNoIva = Boolean(isScritturaNoIva) || Boolean(causaleDef?.isScritturaNoIva)

    const generaGemella = Boolean(
      causaleDef?.registroGemello &&
        (causaleDef.meccanismo === 'REVERSE_CHARGE_DOPPIA' ||
          causaleDef.meccanismo === 'INTRA_UE_DOPPIA' ||
          causaleDef.meccanismo === 'SPLIT_PAYMENT_ACQ' ||
          causaleDef.meccanismo === 'NOTA_CREDITO_RC_DOPPIA' ||
          causaleDef.meccanismo === 'NOTA_CREDITO_SP_DOPPIA')
    )

    const importoDareNum = Math.abs(Number(importoDare) || 0)
    const importoAvereNum = Math.abs(Number(importoAvere) || 0)
    const impostaIvaNum = impostaIva != null && impostaIva !== '' ? Math.abs(Number(impostaIva) || 0) : null
    const percDetrNum = Math.max(0, Math.min(100, parseInt(String(percentualeDetraibilita ?? 100), 10) || 100))
    const ivaIndetrNum =
      impostaIvaNum != null && macroTipo === 'ACQUISTI'
        ? Number(((impostaIvaNum * (100 - percDetrNum)) / 100).toFixed(2))
        : 0

    const risultato = await prisma.$transaction(async (tx) => {
      const principale = await tx.companyAccountingEntry.create({
        data: {
          companyId: params.id,
          dataRegistrazione: dataReg,
          dataCompetenza: dataCompetenza ? new Date(dataCompetenza) : dataReg,
          numeroDocumento: numeroDocumento?.trim() || null,
          dataDocumento: dataDocumento ? new Date(dataDocumento) : null,
          descrizione: descrizioneFinale,
          contoDareCodice: contoDareCodice?.trim() || causaleDef?.contoDareDefault?.codice || null,
          contoDareNome: contoDareNome?.trim() || causaleDef?.contoDareDefault?.nome || null,
          contoAvereCodice: contoAvereCodice?.trim() || causaleDef?.contoAvereDefault?.codice || null,
          contoAvereNome: contoAvereNome?.trim() || causaleDef?.contoAvereDefault?.nome || null,
          importoDare: new Decimal(importoDareNum),
          importoAvere: new Decimal(importoAvereNum),
          tipoRegistro: macroTipo,
          registroCodice: codReg,
          protocollo: protocolloAssegnato,
          anno: annoFiscale,
          codiceIvaCgn: codiceIvaCgn?.trim() || null,
          naturaSdi: naturaSdi?.trim() || null,
          anagraficaSoggetto: anagraficaSoggetto?.trim() || null,
          isScritturaNoIva: isNoIva,
          aliquotaIva: aliquotaIva != null && aliquotaIva !== '' ? new Decimal(Number(aliquotaIva)) : null,
          impostaIva: impostaIvaNum != null ? new Decimal(impostaIvaNum) : null,
          percentualeDetraibilita: percDetrNum,
          ivaIndetraibile: ivaIndetrNum > 0 ? new Decimal(ivaIndetrNum) : null,
          reverseCharge: isReverse,
          splitPayment: isSplit,
          causaleCodice: causaleDef?.codice || (causaleCodice?.trim() || null),
          segnoIva: segnoFinale,
          note: note?.trim() || null,
        },
      })

      let gemella: any = null
      if (generaGemella && causaleDef?.registroGemello) {
        const regGem = causaleDef.registroGemello.toUpperCase()
        const regGemDef = trovaRegistroIva(regGem)
        const ultimoGem = await tx.companyAccountingEntry.findFirst({
          where: {
            companyId: params.id,
            registroCodice: regGem,
            anno: annoFiscale,
          },
          orderBy: { protocollo: 'desc' },
        })
        const protGem = (ultimoGem?.protocollo ?? 0) + 1
        const imponibileGem = importoDareNum || importoAvereNum
        const prefissoGem =
          causaleDef.meccanismo === 'SPLIT_PAYMENT_ACQ'
            ? '[Integrazione Split Payment]'
            : causaleDef.meccanismo === 'INTRA_UE_DOPPIA'
            ? '[Integrazione Intra-UE]'
            : causaleDef.meccanismo === 'NOTA_CREDITO_RC_DOPPIA'
            ? '[Storno Gemello RC/Intra]'
            : causaleDef.meccanismo === 'NOTA_CREDITO_SP_DOPPIA'
            ? '[Storno Gemello Split Payment]'
            : '[Integrazione Reverse Charge]'

        gemella = await tx.companyAccountingEntry.create({
          data: {
            companyId: params.id,
            dataRegistrazione: dataReg,
            dataCompetenza: dataCompetenza ? new Date(dataCompetenza) : dataReg,
            numeroDocumento: numeroDocumento?.trim() || null,
            dataDocumento: dataDocumento ? new Date(dataDocumento) : null,
            descrizione: `${prefissoGem} ${descrizioneFinale}`,
            contoDareCodice: causaleDef.contoTransitorioCodice || '8010',
            contoDareNome: causaleDef.contoTransitorioNome || 'Conto transitorio integrazione IVA',
            contoAvereCodice: isSplit ? '2215' : '2212',
            contoAvereNome: isSplit ? 'Erario c/IVA Split Payment (art. 17-ter)' : 'IVA c/Vendite da Integrazione',
            importoDare: new Decimal(imponibileGem),
            importoAvere: new Decimal(imponibileGem),
            tipoRegistro: regGemDef.tipo || 'VENDITE',
            registroCodice: regGem,
            protocollo: protGem,
            anno: annoFiscale,
            codiceIvaCgn: codiceIvaCgn?.trim() || null,
            naturaSdi: naturaSdi?.trim() || null,
            anagraficaSoggetto: anagraficaSoggetto?.trim() || null,
            isScritturaNoIva: false,
            aliquotaIva: aliquotaIva != null && aliquotaIva !== '' ? new Decimal(Number(aliquotaIva)) : null,
            impostaIva: impostaIvaNum != null ? new Decimal(impostaIvaNum) : null,
            reverseCharge: isReverse,
            splitPayment: isSplit,
            causaleCodice: causaleDef.codice,
            segnoIva: segnoFinale,
            scritturaGemellaId: principale.id,
            note: `Scrittura gemella automatica collegata a ${codReg}/${protocolloAssegnato} (${annoFiscale})`,
          },
        })

        // Collega bidirezionalmente principale -> gemella
        await tx.companyAccountingEntry.update({
          where: { id: principale.id },
          data: { scritturaGemellaId: gemella.id },
        })
      }

      return { principale, gemella }
    })

    const msgGemella = risultato.gemella
      ? ` + scrittura gemella automatica ${risultato.gemella.registroCodice}/${risultato.gemella.protocollo}`
      : ''

    return NextResponse.json({
      successo: true,
      registrazione: risultato.principale,
      scritturaGemella: risultato.gemella,
      messaggio: `Scrittura contabile salvata con Protocollo ${codReg}/${protocolloAssegnato}${msgGemella} (anno ${annoFiscale})`,
    })
  } catch (error: any) {
    console.error('Errore salvataggio prima nota:', error)
    return NextResponse.json({ error: error.message || 'Errore salvataggio registrazione' }, { status: 500 })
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
    const entryId = searchParams.get('entryId')

    if (!entryId) {
      return NextResponse.json({ error: 'ID registrazione mancante' }, { status: 400 })
    }

    const esistente = await prisma.companyAccountingEntry.findFirst({
      where: { id: entryId, companyId: params.id },
      select: { id: true, scritturaGemellaId: true },
    })

    if (!esistente) {
      return NextResponse.json({ error: 'Registrazione non trovata' }, { status: 404 })
    }

    // Se la registrazione è collegata ad una scrittura gemella (Reverse Charge / Intra / Split), elimina entrambe atomicamente
    const idsDaEliminare = [esistente.id]
    if (esistente.scritturaGemellaId) {
      idsDaEliminare.push(esistente.scritturaGemellaId)
    }

    await prisma.companyAccountingEntry.deleteMany({
      where: {
        companyId: params.id,
        OR: [
          { id: { in: idsDaEliminare } },
          { scritturaGemellaId: esistente.id },
        ],
      },
    })

    return NextResponse.json({
      successo: true,
      messaggio: esistente.scritturaGemellaId
        ? 'Registrazione principale e scrittura gemella collegate eliminate.'
        : 'Registrazione eliminata',
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

function buildPianoDaCatalogoStudio(chiave: 'ORDINARIO' | 'SEMPLIFICATO' | 'SRLS_MICRO' | 'FORFETTARIO') {
  const catalog = (pianiDeiContiStudio as Record<string, any>)[chiave]
  if (!catalog || !Array.isArray(catalog.conti)) return null

  const sezioniMap = new Map<string, { codice: string; nome: string; conti: any[] }>()
  for (const row of catalog.conti) {
    const key = `${row.mastroCodice}::${row.mastroNome}`
    if (!sezioniMap.has(key)) {
      sezioniMap.set(key, {
        codice: row.mastroCodice,
        nome: row.mastroNome,
        conti: [],
      })
    }
    sezioniMap.get(key)!.conti.push({
      codice: row.codice,
      nome: row.nome,
      contoCodice: row.contoCodice,
      contoNome: row.contoNome,
      natura: row.natura,
      sezione: row.sezione,
      riferimentoFiscale: row.riferimentoFiscale,
      note: row.note,
    })
  }

  return {
    tipo: chiave,
    nome: catalog.nome,
    totaleConti: catalog.conti.length,
    sezioni: Array.from(sezioniMap.values()),
  }
}

function getPianoContiPerRegime(regime: string) {
  const regNorm = (regime || 'SEMPLIFICATO').toUpperCase()
  if (regNorm === 'FORFETTARIO') {
    return buildPianoDaCatalogoStudio('FORFETTARIO')
  }
  if (regNorm === 'SRLS_MICRO') {
    return buildPianoDaCatalogoStudio('SRLS_MICRO')
  }
  if (regNorm === 'ORDINARIO') {
    return buildPianoDaCatalogoStudio('ORDINARIO')
  }
  if (regNorm === 'SEMPLIFICATO') {
    return buildPianoDaCatalogoStudio('SEMPLIFICATO')
  }

  if (regNorm === 'PROFESSIONISTI') {
    return {
      tipo: 'PROFESSIONISTI',
      nome: 'Piano dei Conti Professionisti (Principio di Cassa — Quadro RE)',
      totaleConti: 10,
      sezioni: [
        {
          codice: '10',
          nome: 'Attività Finanziarie e Disponibilità',
          conti: [
            { codice: '10.01.001', nome: 'Cassa contanti', natura: 'Patrimoniale', sezione: 'Dare', riferimentoFiscale: 'Cassa' },
            { codice: '10.02.001', nome: 'Banca c/c professionale', natura: 'Patrimoniale', sezione: 'Dare', riferimentoFiscale: 'Banca' },
            { codice: '10.03.001', nome: 'Crediti verso clienti', natura: 'Patrimoniale', sezione: 'Dare', riferimentoFiscale: 'Partite' },
          ],
        },
        {
          codice: '40',
          nome: 'Compensi Professionali (Quadro RE)',
          conti: [
            { codice: '40.01.001', nome: 'Compensi da clienti ordinari', natura: 'Economico', sezione: 'Avere', riferimentoFiscale: 'RE2' },
            { codice: '40.01.002', nome: 'Compensi con Ritenuta d\'Acconto (20%)', natura: 'Economico', sezione: 'Avere', riferimentoFiscale: 'RE2' },
            { codice: '40.01.003', nome: 'Rivalsa Cassa Previdenziale (4%)', natura: 'Economico', sezione: 'Avere', riferimentoFiscale: 'RE2' },
          ],
        },
        {
          codice: '50',
          nome: 'Spese di Lavoro Autonomo Deducibili (Quadro RE)',
          conti: [
            { codice: '50.01.001', nome: 'Canoni di locazione studio', natura: 'Economico', sezione: 'Dare', riferimentoFiscale: 'RE10' },
            { codice: '50.02.001', nome: 'Spese di telefonia ed energia', natura: 'Economico', sezione: 'Dare', riferimentoFiscale: 'RE15' },
            { codice: '50.03.001', nome: 'Cancelleria e software professionale', natura: 'Economico', sezione: 'Dare', riferimentoFiscale: 'RE19' },
            { codice: '50.04.001', nome: 'Spese di rappresentanza e convegni', natura: 'Economico', sezione: 'Dare', riferimentoFiscale: 'RE16/RE17' },
          ],
        },
      ],
    }
  }

  return buildPianoDaCatalogoStudio('SEMPLIFICATO')
}
