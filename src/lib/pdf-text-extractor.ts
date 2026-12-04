// src/lib/pdf-text-extractor.ts
// Estrattore robusto di testo da PDF per Ubuntu Linux e Windows (Next.js production & dev)
// Usa in ordine:
// 1. pdftotext (poppler-utils, nativo e velocissimo su Ubuntu Linux)
// 2. pdf-parse v2 (con serverExternalPackages in next.config.ts)
// Non restituisce MAI binario grezzo "%PDF-..."

import { execFileSync } from 'child_process'
import fs from 'fs'
import os from 'os'
import path from 'path'

export function isTestoPdfCorrotto(testo?: string | null): boolean {
  if (!testo) return true
  const t = testo.trim()
  if (t.length < 15) return true
  if (t.startsWith('%PDF-') || t.includes('endobj') && t.includes('/FlateDecode')) return true
  return false
}

export async function estraiTestoPulitoDaPdf(
  buffer: Buffer
): Promise<{ testo: string; numPagine: number; metodo: string }> {
  // 1. Prova pdftotext (nativo su Ubuntu/Linux via poppler-utils — gestisce perfettamente PDF AdE 200+ pagine)
  try {
    const tmpFile = path.join(os.tmpdir(), `pdf_ext_${Date.now()}_${Math.random().toString(36).slice(2)}.pdf`)
    fs.writeFileSync(tmpFile, buffer)
    try {
      const out = execFileSync('pdftotext', ['-enc', 'UTF-8', tmpFile, '-'], {
        maxBuffer: 25 * 1024 * 1024,
        timeout: 20000,
        stdio: ['ignore', 'pipe', 'ignore'],
      }).toString('utf8')
      const pulito = out.replace(/\f/g, '\n\n').trim()
      if (pulito.length > 30 && !isTestoPdfCorrotto(pulito)) {
        const pages = Math.max(1, (out.match(/\f/g) || []).length)
        return { testo: pulito, numPagine: pages, metodo: 'pdftotext' }
      }
    } finally {
      try {
        fs.unlinkSync(tmpFile)
      } catch {
        // ignore
      }
    }
  } catch {
    // pdftotext non installato (es. Windows): passa a pdf-parse
  }

  // 2. Prova pdf-parse v2 (esterno al bundle webpack tramite serverExternalPackages)
  try {
    const mod = require('pdf-parse')
    const PDFParse = mod?.PDFParse || mod?.default?.PDFParse
    if (PDFParse) {
      const parser = new PDFParse(new Uint8Array(buffer))
      const res = await parser.getText()
      const testo = (typeof res === 'string' ? res : res?.text || '').trim()
      if (testo.length > 20 && !isTestoPdfCorrotto(testo)) {
        return {
          testo,
          numPagine: res?.numpages || res?.total || 1,
          metodo: 'pdf-parse',
        }
      }
    } else if (typeof mod === 'function') {
      const res = await mod(buffer)
      const testo = (res?.text || '').trim()
      if (testo.length > 20 && !isTestoPdfCorrotto(testo)) {
        return {
          testo,
          numPagine: res?.numpages || 1,
          metodo: 'pdf-parse-v1',
        }
      }
    }
  } catch (err: any) {
    console.warn('Avviso estrazione PDF con pdf-parse:', err?.message)
  }

  throw new Error(
    'Impossibile estrarre testo leggibile dal PDF (potrebbe essere una scansione immagine senza testo o mancare poppler-utils su Ubuntu: sudo apt install -y poppler-utils).'
  )
}
