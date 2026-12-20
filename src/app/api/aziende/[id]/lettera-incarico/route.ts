// src/app/api/aziende/[id]/lettera-incarico/route.ts
// Genera la Lettera di Incarico Ufficiale dello Studio (Format a 6 Schede con Preventivo Automatizzato)
// leggendo automaticamente Anagrafica Cliente, Tariffe Personalizzate (company.priceRules), Dipendenti e Profilo Studio.

import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import {
  generaHtmlLetteraIncarico,
  suggerisciTipoLettera,
  type TipoLetteraIncarico,
} from '@/lib/lettere-incarico-studio'

export async function GET(
  request: Request,
  { params: _params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 })

  const { id } = await _params
  const { searchParams } = new URL(request.url)
  const tipoParam = searchParams.get('tipo') as TipoLetteraIncarico | null
  const formato = (searchParams.get('formato') || 'html').toLowerCase() // 'html' | 'doc'
  const compensoCustom = searchParams.get('compenso') || undefined
  const dataLettera = searchParams.get('data') || undefined

  try {
    const [azienda, emittente] = await Promise.all([
      prisma.company.findUnique({
        where: { id },
        include: {
          priceRules: {
            where: { attiva: true },
            include: { service: true },
            orderBy: { validaDal: 'desc' },
          },
          _count: { select: { employees: true } },
        },
      }),
      prisma.issuerProfile.findFirst(),
    ])

    if (!azienda) {
      return NextResponse.json({ error: 'Azienda non trovata' }, { status: 404 })
    }

    const tipo: TipoLetteraIncarico =
      tipoParam && ['ORDINARIA', 'SEMPLIFICATA', 'FORFETARIO', 'PAGHE_LAVORO'].includes(tipoParam)
        ? tipoParam
        : suggerisciTipoLettera(azienda)

    // Estrae le Tariffe Personalizzate attive del cliente (deduplicate per servizio prendendo la più recente)
    const visteServizi = new Set<string>()
    const tariffePersonalizzate = (azienda.priceRules || [])
      .filter((pr) => {
        if (!pr.serviceId || visteServizi.has(pr.serviceId)) return false
        visteServizi.add(pr.serviceId)
        return true
      })
      .map((pr) => {
        const unitaUp = String(pr.service?.unita || 'PRATICA').toUpperCase()
        return {
          codice: pr.service?.codice || null,
          descrizione: pr.service?.descrizione || 'Prestazione professionale',
          unita: unitaUp.toLowerCase(),
          prezzoUnitario: Number(pr.prezzoUnitario || 0),
          cadenza: unitaUp === 'MESE' ? 'Mensile / Forfait' : unitaUp === 'CEDOLINO' ? 'Mensile / Cedolino' : 'A prestazione',
          note: pr.note || null,
        }
      })

    const html = generaHtmlLetteraIncarico({
      tipo,
      azienda: {
        ...azienda,
        dataNascitaRappr: azienda.dataNascitaRappr ? azienda.dataNascitaRappr.toISOString() : null,
        documentoScadenza: azienda.documentoScadenza ? azienda.documentoScadenza.toISOString() : null,
        antiriciclaggioDataVerifica: azienda.antiriciclaggioDataVerifica
          ? azienda.antiriciclaggioDataVerifica.toISOString()
          : null,
        numeroDipendenti: azienda._count?.employees ?? null,
      },
      tariffePersonalizzate,
      compensoPersonalizzato: compensoCustom,
      dataLettera,
      emittente: emittente
        ? {
            denominazione: emittente.denominazione,
            codiceFiscale: emittente.codiceFiscale,
            partitaIva: emittente.partitaIva || undefined,
            indirizzo: emittente.indirizzo,
            cap: emittente.cap,
            comune: emittente.comune,
            provincia: emittente.provincia,
            telefono: emittente.telefono || undefined,
            pec: emittente.pec || undefined,
            email: emittente.email || undefined,
            iban: emittente.iban || undefined,
          }
        : undefined,
    })

    const safeName = (azienda.ragioneSociale || 'Cliente').replace(/[^a-zA-Z0-9]+/g, '_')
    if (formato === 'doc') {
      return new Response('\ufeff' + html, {
        headers: {
          'Content-Type': 'application/msword; charset=utf-8',
          'Content-Disposition': `attachment; filename="Lettera_Incarico_${tipo}_${safeName}.doc"`,
        },
      })
    }

    const htmlWithAutoPrint = html.replace('</body>', '<script>window.print();</script></body>')
    return new Response(htmlWithAutoPrint, {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
      },
    })
  } catch (error: any) {
    console.error('Errore generazione lettera incarico:', error)
    return NextResponse.json({ error: error.message || 'Errore interno' }, { status: 500 })
  }
}
