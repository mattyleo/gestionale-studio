// src/app/api/agenti-ia/documenti/route.ts
// Gestione Documenti Normativi e Manuali dello Studio per RAG / Agenti IA

import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import path from 'path'
import fs from 'fs'
import { estraiTestoPulitoDaPdf, isTestoPdfCorrotto } from '@/lib/pdf-text-extractor'

// Helper per estrazione testo da PDF (usa pdftotext nativo su Ubuntu + pdf-parse esterno a webpack)
async function estraiTestoDaPdf(buffer: Buffer): Promise<{ testo: string; numPagine: number }> {
  const res = await estraiTestoPulitoDaPdf(buffer)
  return { testo: res.testo, numPagine: res.numPagine }
}

export async function GET(request: Request) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Non autorizzato' }, { status: 401 })

  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    const categoria = searchParams.get('categoria')
    const cerca = searchParams.get('cerca')?.trim()

    // Se richiesto singolo documento per visualizzazione testo completo
    if (id) {
      const doc = await prisma.studioKnowledgeDocument.findUnique({
        where: { id },
      })
      if (!doc) return NextResponse.json({ error: 'Documento non trovato' }, { status: 404 })
      return NextResponse.json({ successo: true, documento: doc })
    }

    // Auto-seed: indicizza automaticamente tutti i manuali CGN presenti nella cartella uploads/manuali-ia se non ancora in DB
    const manualiPredefiniti = [
      {
        nomeFile: 'guida-schematica-codici-natura-iva-cgn.pdf',
        titolo: 'Guida Schematica Codici IVA e Natura SDI (CGN)',
        descrizione: 'Tavola di raccordo codifiche software CGN, Natura IVA AdE N1-N7, Reverse Charge, Split Payment e Scritture NO IVA (Causale 899)',
        categoria: 'IVA & Fatturazione',
        pagine: 5,
        anno: '2026',
        fonte: 'CGN / Agenzia delle Entrate',
      },
      {
        nomeFile: 'guida-operativa-registro-iva-vendite-cgn.pdf',
        titolo: 'Guida Operativa: Registro IVA Vendite a Norma DPR 633/1972',
        descrizione: 'Art. 23 DPR 633/72, fatture immediate e differite, sezionali V1/V2/VS1, controllo bloccante protocolli e checklist di conformità',
        categoria: 'IVA & Fatturazione',
        pagine: 3,
        anno: '2026',
        fonte: 'CGN / DPR 633/1972',
      },
      {
        nomeFile: 'guida-operativa-registro-iva-acquisti-cgn.pdf',
        titolo: 'Guida Operativa: Registro IVA Acquisti a Norma DPR 633/1972',
        descrizione: 'Artt. 19, 25, 39 DPR 633/72, Data SdI, regola dei 15 giorni, cavallo d\'anno, sezionali A1/AR1/AI1/AS1/AD1, Reverse Charge e Scritture NO IVA (899)',
        categoria: 'IVA & Fatturazione',
        pagine: 3,
        anno: '2026',
        fonte: 'CGN / DPR 633/1972',
      },
      {
        nomeFile: 'guida-operativa-principio-di-cassa-presunzione-cgn.pdf',
        titolo: 'Guida Operativa: Principio di Cassa & Regime di Presunzione (Art. 18 c. 5 DPR 600/73)',
        descrizione: 'Incassi e pagamenti veloci (820INC/810PAF/840POS), Cassa Reale vs Presunzione (Art. 18 c. 5), costi senza IVA (899/850SSC) e quadro regimi LM/RE/RG',
        categoria: 'Bilancio & Contabilità',
        pagine: 3,
        anno: '2026',
        fonte: 'CGN / TUIR & DPR 600/73',
      },
      {
        nomeFile: 'guida-operativa-liquidazioni-iva-acconto-cgn.pdf',
        titolo: 'Guida Operativa: Liquidazioni Periodiche, Annuale e Calcolo Acconto IVA',
        descrizione: 'Periodicità IVA e tributi F24 (6001-6012, 6031-6033), flusso Simula/Chiudi/Riapri, Acconto 27/12 (Storico/Previsionale/Effettivo, 6013/6035), Riepilogo Annuale (6099) e LIPE',
        categoria: 'Deleghe F24 & Tributi',
        pagine: 3,
        anno: '2026',
        fonte: 'CGN / DPR 633/72 & L. 405/1990',
      },
      {
        nomeFile: 'guida-operativa-regime-forfetario-cgn.pdf',
        titolo: 'Guida Operativa: Gestione Contabile Regime Forfetario (L. 190/2014)',
        descrizione: 'Parametrizzazione CGN, causali 300/300RIT, bollo 2€ N2.2, acquisti Quadro RS (RS371-RS382), raccordo Quadro LM (LM22-LM41) e chiusura annuale forfettari',
        categoria: 'Imposte Dirette & Redditi',
        pagine: 3,
        anno: '2026',
        fonte: 'CGN / L. 190/2014',
      },
    ]

    const esistenti = await prisma.studioKnowledgeDocument.findMany({
      select: { id: true, nomeFile: true, testoEstratto: true },
    })
    const nomiEsistenti = new Set(esistenti.map((d) => d.nomeFile))

    // Auto-riparazione: se qualche documento in DB ha testo binario "%PDF-..." corrotto, ri-estrailo pulito dal file su disco!
    const uploadsDir = path.join(process.cwd(), 'uploads', 'manuali-ia')
    const filesInUploads = fs.existsSync(uploadsDir) ? fs.readdirSync(uploadsDir) : []
    for (const doc of esistenti) {
      if (isTestoPdfCorrotto(doc.testoEstratto) && doc.nomeFile.toLowerCase().endsWith('.pdf')) {
        const matchFile =
          filesInUploads.find((f) => f === doc.nomeFile) ||
          filesInUploads.find((f) => f.endsWith(`_${doc.nomeFile.replace(/[^a-zA-Z0-9._-]/g, '_')}`)) ||
          filesInUploads.find((f) => f.toLowerCase().endsWith(doc.nomeFile.toLowerCase()))
        if (matchFile) {
          try {
            const buf = fs.readFileSync(path.join(uploadsDir, matchFile))
            const estr = await estraiTestoPulitoDaPdf(buf)
            await prisma.studioKnowledgeDocument.update({
              where: { id: doc.id },
              data: { testoEstratto: estr.testo, pagineConteggio: estr.numPagine },
            })
          } catch (repErr: any) {
            console.warn(`Auto-riparazione ${doc.nomeFile} saltata:`, repErr?.message)
          }
        }
      }
    }

    for (const m of manualiPredefiniti) {
      if (nomiEsistenti.has(m.nomeFile)) continue
      const filePath = path.join(process.cwd(), 'uploads', 'manuali-ia', m.nomeFile)
      if (!fs.existsSync(filePath)) continue
      try {
        const buffer = fs.readFileSync(filePath)
        const estrazione = await estraiTestoDaPdf(buffer)
        await prisma.studioKnowledgeDocument.create({
          data: {
            titolo: m.titolo,
            descrizione: m.descrizione,
            categoria: m.categoria,
            nomeFile: m.nomeFile,
            dimensioneBytes: buffer.length,
            testoEstratto: estrazione.testo,
            pagineConteggio: m.pagine || estrazione.numPagine || 1,
            annoRiferimento: m.anno,
            fonte: m.fonte,
            attivo: true,
          },
        })
      } catch (seedErr: any) {
        console.warn(`Auto-seed ${m.nomeFile} saltato:`, seedErr.message)
      }
    }

    const where: any = { attivo: true }
    if (categoria && categoria !== 'TUTTI') {
      where.categoria = categoria
    }
    if (cerca) {
      where.OR = [
        { titolo: { contains: cerca, mode: 'insensitive' } },
        { descrizione: { contains: cerca, mode: 'insensitive' } },
        { testoEstratto: { contains: cerca, mode: 'insensitive' } },
      ]
    }

    const documenti = await prisma.studioKnowledgeDocument.findMany({
      where,
      select: {
        id: true,
        titolo: true,
        descrizione: true,
        categoria: true,
        nomeFile: true,
        dimensioneBytes: true,
        pagineConteggio: true,
        annoRiferimento: true,
        fonte: true,
        createdAt: true,
        updatedAt: true,
        testoEstratto: false,
      },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({ successo: true, documenti })
  } catch (err: any) {
    console.error('Errore lettura biblioteca normativa:', err)
    return NextResponse.json({ error: 'Errore lettura documenti' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Non autorizzato' }, { status: 401 })

  try {
    const contentType = request.headers.get('content-type') || ''

    // ── 1. Upload file (FormData) ──
    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData()
      const file = formData.get('file') as File | null
      const titolo = (formData.get('titolo') as string)?.trim()
      const descrizione = (formData.get('descrizione') as string)?.trim() || null
      const categoria = (formData.get('categoria') as string) || 'IVA & Fatturazione'
      const annoRiferimento = (formData.get('annoRiferimento') as string) || '2025'
      const fonte = (formData.get('fonte') as string) || 'Studio Tuzio'

      if (!file) {
        return NextResponse.json({ error: 'Nessun file selezionato' }, { status: 400 })
      }

      const nomeFile = file.name
      const buffer = Buffer.from(await file.arrayBuffer())
      const dimensioneBytes = buffer.length

      // Salva fisicamente il file nella cartella uploads/manuali-ia
      const uploadsDir = path.join(process.cwd(), 'uploads', 'manuali-ia')
      if (!fs.existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir, { recursive: true })
      }
      const safeFileName = `${Date.now()}_${nomeFile.replace(/[^a-zA-Z0-9._-]/g, '_')}`
      const targetPath = path.join(uploadsDir, safeFileName)
      fs.writeFileSync(targetPath, buffer)

      // Estrazione del testo dal PDF o file di testo
      let testoEstratto = ''
      let numPagine = 1

      if (nomeFile.toLowerCase().endsWith('.pdf')) {
        const estrazione = await estraiTestoDaPdf(buffer)
        testoEstratto = estrazione.testo
        numPagine = estrazione.numPagine
      } else {
        testoEstratto = buffer.toString('utf8').trim()
      }

      const doc = await prisma.studioKnowledgeDocument.create({
        data: {
          titolo: titolo || nomeFile.replace(/\.[^/.]+$/, ''),
          descrizione: descrizione || `Manuale caricato da ${session.user?.name || 'Dottore'} per l'assistente IA`,
          categoria,
          nomeFile: safeFileName,
          dimensioneBytes,
          testoEstratto: testoEstratto || 'Nessun testo estratto.',
          pagineConteggio: numPagine,
          annoRiferimento,
          fonte,
          attivo: true,
        },
      })

      return NextResponse.json({
        successo: true,
        messaggio: `Manuale "${doc.titolo}" indicizzato con successo nella memoria normativa dell'IA (${doc.pagineConteggio} pagine, ${Math.round(dimensioneBytes / 1024)} KB)!`,
        documento: {
          id: doc.id,
          titolo: doc.titolo,
          categoria: doc.categoria,
          pagineConteggio: doc.pagineConteggio,
          dimensioneBytes: doc.dimensioneBytes,
        },
      })
    }

    // ── 2. Inserimento manuale di testo / note ──
    const body = await request.json()
    const { titolo, descrizione, categoria, testo, annoRiferimento, fonte } = body

    if (!titolo?.trim() || !testo?.trim()) {
      return NextResponse.json({ error: 'Titolo e testo sono obbligatori' }, { status: 400 })
    }

    const doc = await prisma.studioKnowledgeDocument.create({
      data: {
        titolo: titolo.trim(),
        descrizione: descrizione?.trim() || 'Nota normativa inserita manualmente',
        categoria: categoria || 'Normativa Generale',
        nomeFile: 'inserimento_manuale.txt',
        dimensioneBytes: Buffer.byteLength(testo, 'utf8'),
        testoEstratto: testo.trim(),
        pagineConteggio: Math.max(1, Math.ceil(testo.length / 2500)),
        annoRiferimento: annoRiferimento || '2025',
        fonte: fonte || 'Studio Tuzio',
        attivo: true,
      },
    })

    return NextResponse.json({
      successo: true,
      messaggio: `Nota normativa "${doc.titolo}" registrata con successo nella base di conoscenza!`,
      documento: doc,
    })
  } catch (err: any) {
    console.error('Errore salvataggio manuale:', err)
    return NextResponse.json({ error: err.message || 'Errore durante il caricamento del documento' }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Non autorizzato' }, { status: 401 })

  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'ID mancante' }, { status: 400 })

    await prisma.studioKnowledgeDocument.delete({ where: { id } })
    return NextResponse.json({ successo: true, messaggio: 'Documento eliminato dalla base di conoscenza' })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
