// src/app/api/paghe/modelli/route.ts
// Gestione Modelli Documentali Paghe dello Studio:
// Lettera di Assunzione, Modello Decreto Trasparenza (D.Lgs. 104/2022), Informativa Privacy Dipendente (GDPR)

import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { assureDbSchemaAligned } from '@/lib/db-align'
import { MODELLI_PAGHE_DEFAULT } from '@/lib/paghe-templates'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Non autorizzato' }, { status: 401 })

  try {
    await assureDbSchemaAligned()

    const esistenti = await prisma.studioPayrollTemplate.findMany()
    const mappaEsistenti = new Set(esistenti.map((m) => m.codice))

    // Auto-seed dei 3 modelli predefiniti se mancanti
    for (const def of MODELLI_PAGHE_DEFAULT) {
      if (!mappaEsistenti.has(def.codice)) {
        await prisma.studioPayrollTemplate.create({
          data: {
            codice: def.codice,
            titolo: def.titolo,
            descrizione: def.descrizione,
            contenuto: def.contenuto,
            allegaAutomaticamente: def.allegaAutomaticamente,
          },
        })
      }
    }

    const modelli = await prisma.studioPayrollTemplate.findMany({
      orderBy: { codice: 'asc' },
    })

    return NextResponse.json({ successo: true, modelli })
  } catch (error: any) {
    console.error('Errore GET modelli paghe:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function PUT(request: Request) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Non autorizzato' }, { status: 401 })

  try {
    await assureDbSchemaAligned()
    const body = await request.json()
    const { codice, titolo, descrizione, contenuto, allegaAutomaticamente } = body

    if (!codice || !contenuto?.trim()) {
      return NextResponse.json({ error: 'Codice e contenuto del modello sono obbligatori.' }, { status: 400 })
    }

    const aggiornato = await prisma.studioPayrollTemplate.upsert({
      where: { codice },
      update: {
        titolo: titolo?.trim() || undefined,
        descrizione: descrizione !== undefined ? descrizione : undefined,
        contenuto: contenuto.trim(),
        allegaAutomaticamente: allegaAutomaticamente !== undefined ? Boolean(allegaAutomaticamente) : undefined,
      },
      create: {
        codice,
        titolo: titolo?.trim() || codice,
        descrizione: descrizione || null,
        contenuto: contenuto.trim(),
        allegaAutomaticamente: allegaAutomaticamente !== undefined ? Boolean(allegaAutomaticamente) : true,
      },
    })

    return NextResponse.json({
      successo: true,
      modello: aggiornato,
      messaggio: `Modello "${aggiornato.titolo}" salvato con successo.`,
    })
  } catch (error: any) {
    console.error('Errore PUT modelli paghe:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
