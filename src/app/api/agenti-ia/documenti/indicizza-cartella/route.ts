// src/app/api/agenti-ia/documenti/indicizza-cartella/route.ts
// Scansione e indicizzazione massiva di una cartella locale o Hard Disk Esterno (PDF e TXT)
// nella Biblioteca Normativa Locale dell'Agente IA (PostgreSQL)

import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { assureDbSchemaAligned } from '@/lib/db-align'
import fs from 'fs'
import path from 'path'

async function estraiTestoPdf(buffer: Buffer): Promise<{ testo: string; numPagine: number }> {
  try {
    const { PDFParse } = require('pdf-parse')
    const parser = new PDFParse(new Uint8Array(buffer))
    const res = await parser.getText()
    const testo = typeof res === 'string' ? res : (res?.text || '')
    return {
      testo: testo.trim(),
      numPagine: res?.numpages || 1,
    }
  } catch (err: any) {
    const raw = buffer.toString('utf8')
    const clean = raw.replace(/[^\x20-\x7E\xA0-\xFF\n\r\t]/g, ' ').replace(/\s+/g, ' ').trim()
    return { testo: clean.slice(0, 40000), numPagine: 1 }
  }
}

function raccogliFileRicorsivo(dir: string, risultati: string[], maxFiles: number, depth = 0) {
  if (depth > 5 || risultati.length >= maxFiles) return
  let entries: fs.Dirent[]
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true })
  } catch {
    return
  }

  for (const entry of entries) {
    if (risultati.length >= maxFiles) break
    if (entry.name.startsWith('.') || entry.name === 'node_modules') continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      raccogliFileRicorsivo(full, risultati, maxFiles, depth + 1)
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase()
      if (ext === '.pdf' || ext === '.txt' || ext === '.md') {
        risultati.push(full)
      }
    }
  }
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Non autorizzato' }, { status: 401 })

  try {
    await assureDbSchemaAligned()
    const body = await request.json()
    const percorsoCartella = (body.percorsoCartella || '').trim()
    const categoria = (body.categoria || 'Lavoro & Previdenza').trim()
    const fonte = (body.fonte || 'Archivio Hard Disk Studio').trim()
    const maxFiles = Math.min(Math.max(parseInt(body.maxFiles || '100') || 100, 1), 300)

    if (!percorsoCartella) {
      return NextResponse.json(
        { error: 'Inserisci il percorso della cartella locale o dell\'hard disk esterno (es. /media/antonio/DISCO/Normativa o E:\\Normativa).' },
        { status: 400 }
      )
    }

    if (!fs.existsSync(percorsoCartella) || !fs.statSync(percorsoCartella).isDirectory()) {
      return NextResponse.json(
        { error: `La cartella "${percorsoCartella}" non esiste o non è accessibile da questo PC. Verifica che l'hard disk esterno sia collegato e montato.` },
        { status: 400 }
      )
    }

    const fileTrovati: string[] = []
    raccogliFileRicorsivo(percorsoCartella, fileTrovati, maxFiles)

    if (fileTrovati.length === 0) {
      return NextResponse.json({
        successo: true,
        trovati: 0,
        indicizzati: 0,
        saltati: 0,
        errori: 0,
        messaggio: `Nessun file PDF o TXT trovato nella cartella "${percorsoCartella}".`,
      })
    }

    // Recupera nomi file già indicizzati per evitare duplicati
    const esistenti = await prisma.studioKnowledgeDocument.findMany({
      select: { nomeFile: true },
    })
    const giaPresenti = new Set(esistenti.map((d) => d.nomeFile.toLowerCase()))

    let indicizzati = 0
    let saltati = 0
    let errori = 0
    const dettagli: Array<{ file: string; stato: string }> = []

    for (const fullPath of fileTrovati) {
      const baseName = path.basename(fullPath)
      if (giaPresenti.has(baseName.toLowerCase())) {
        saltati++
        continue
      }

      try {
        const stats = fs.statSync(fullPath)
        // Salta file > 30 MB per evitare saturazione memoria
        if (stats.size > 30 * 1024 * 1024) {
          saltati++
          dettagli.push({ file: baseName, stato: 'Saltato (> 30 MB)' })
          continue
        }

        const buffer = fs.readFileSync(fullPath)
        let testo = ''
        let numPagine = 1

        if (baseName.toLowerCase().endsWith('.pdf')) {
          const estr = await estraiTestoPdf(buffer)
          testo = estr.testo
          numPagine = estr.numPagine
        } else {
          testo = buffer.toString('utf8').trim()
        }

        if (!testo || testo.length < 20) {
          saltati++
          dettagli.push({ file: baseName, stato: 'Saltato (PDF scansionato senza testo estraibile)' })
          continue
        }

        const titoloPulito = baseName
          .replace(/\.[^/.]+$/, '')
          .replace(/[_-]+/g, ' ')
          .trim()

        const sottocartella = path.relative(percorsoCartella, path.dirname(fullPath))

        await prisma.studioKnowledgeDocument.create({
          data: {
            titolo: titoloPulito,
            descrizione: sottocartella
              ? `Indicizzato da cartella: ${sottocartella} (${fullPath})`
              : `Indicizzato da disco locale: ${fullPath}`,
            categoria,
            nomeFile: baseName,
            dimensioneBytes: stats.size,
            testoEstratto: testo.slice(0, 300000), // fino a 300k caratteri per documento
            pagineConteggio: numPagine,
            annoRiferimento: String(new Date().getFullYear()),
            fonte,
            attivo: true,
          },
        })

        giaPresenti.add(baseName.toLowerCase())
        indicizzati++
        dettagli.push({ file: baseName, stato: 'Indicizzato' })
      } catch (err: any) {
        errori++
        dettagli.push({ file: baseName, stato: `Errore: ${err.message?.slice(0, 80)}` })
      }
    }

    return NextResponse.json({
      successo: true,
      trovati: fileTrovati.length,
      indicizzati,
      saltati,
      errori,
      dettagli: dettagli.slice(0, 50),
      messaggio: `Scansione completata: trovati ${fileTrovati.length} file, indicizzati ${indicizzati} nuovi documenti, ${saltati} già presenti o saltati${errori > 0 ? `, ${errori} errori` : ''}.`,
    })
  } catch (error: any) {
    console.error('Errore indicizzazione cartella:', error)
    return NextResponse.json({ error: error.message || 'Errore scansione cartella' }, { status: 500 })
  }
}
