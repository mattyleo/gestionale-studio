// src/app/api/tabelle/route.ts
// API Centralizzata Archivio Tabelle di Studio:
// Comuni ANPR (7.894), Province (107), Regioni F24 (21), Stati Esteri (238),
// Codici ATECO 2025/2022 (3.364), Causali Contabili IVA/NO IVA e Piani dei Conti per tutti i regimi.

import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import comuniAnpr from '@/data/comuni-anpr.json'
import provinceAnpr from '@/data/province-anpr.json'
import regioniF24 from '@/data/regioni-f24.json'
import statiEsteri from '@/data/stati-esteri.json'
import ateco2025 from '@/data/ateco-2025.json'
import pianiDeiConti from '@/data/piani-dei-conti.json'
import { CAUSALI_CONTABILI, CATEGORIE_CAUSALI_LABEL } from '@/lib/causali-contabili'

export async function GET(request: Request) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Non autorizzato' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const tipo = (searchParams.get('tipo') || 'riepilogo').toLowerCase()
  const cerca = (searchParams.get('cerca') || '').trim().toLowerCase()
  const regime = (searchParams.get('regime') || 'ORDINARIO').toUpperCase()

  const conteggi = {
    comuni: (comuniAnpr as any[]).length,
    province: (provinceAnpr as any[]).length,
    regioni: (regioniF24 as any[]).length,
    statiEsteri: (statiEsteri as any[]).length,
    ateco: (ateco2025 as any[]).length,
    causali: CAUSALI_CONTABILI.length,
    pianiConti: Object.values(pianiDeiConti as Record<string, any>).reduce(
      (s, p) => s + (p?.conti?.length || 0),
      0
    ),
  }

  if (tipo === 'comuni') {
    const list = (comuniAnpr as Array<{ n: string; p: string; c: string; i: string }>)
      .filter((x) => !cerca || x.n.toLowerCase().includes(cerca) || x.p.toLowerCase() === cerca || x.c.toLowerCase().includes(cerca))
      .slice(0, 100)
      .map((x) => ({ nome: x.n, provincia: x.p, codiceCatastale: x.c, codiceIstat: x.i }))
    return NextResponse.json({ conteggi, righe: list })
  }

  if (tipo === 'province') {
    const list = (provinceAnpr as Array<{ sigla: string; numeroComuni: number }>).filter(
      (x) => !cerca || x.sigla.toLowerCase().includes(cerca)
    )
    return NextResponse.json({ conteggi, righe: list })
  }

  if (tipo === 'regioni') {
    const list = (regioniF24 as Array<{ codiceF24: string; denominazione: string; codiceIstat: string }>).filter(
      (x) => !cerca || x.denominazione.toLowerCase().includes(cerca) || x.codiceF24.includes(cerca)
    )
    return NextResponse.json({ conteggi, righe: list })
  }

  if (tipo === 'stati') {
    const list = (statiEsteri as any[])
      .filter(
        (x) =>
          !cerca ||
          x.nome.toLowerCase().includes(cerca) ||
          (x.iso3 || '').toLowerCase().includes(cerca) ||
          (x.codiceBelfiore || '').toLowerCase().includes(cerca)
      )
      .slice(0, 120)
    return NextResponse.json({ conteggi, righe: list })
  }

  if (tipo === 'ateco') {
    const list = (ateco2025 as any[])
      .filter(
        (x) =>
          !cerca ||
          x.codice.toLowerCase().includes(cerca) ||
          x.descrizione.toLowerCase().includes(cerca)
      )
      .slice(0, 100)
    return NextResponse.json({ conteggi, righe: list })
  }

  if (tipo === 'causali') {
    const list = CAUSALI_CONTABILI.filter(
      (x) =>
        !cerca ||
        x.codice.toLowerCase().includes(cerca) ||
        x.descrizione.toLowerCase().includes(cerca) ||
        x.registroDefault.toLowerCase().includes(cerca)
    )
    return NextResponse.json({ conteggi, righe: list, categorieLabel: CATEGORIE_CAUSALI_LABEL })
  }

  if (tipo === 'piani-conti') {
    const p = (pianiDeiConti as Record<string, any>)[regime] || (pianiDeiConti as Record<string, any>).ORDINARIO
    const list = (p?.conti || []).filter(
      (x: any) =>
        !cerca ||
        x.codice.toLowerCase().includes(cerca) ||
        x.nome.toLowerCase().includes(cerca) ||
        x.mastroNome.toLowerCase().includes(cerca) ||
        (x.riferimentoFiscale || '').toLowerCase().includes(cerca)
    )
    return NextResponse.json({
      conteggi,
      regimeAttivo: p?.nome || regime,
      regimiDisponibili: Object.values(pianiDeiConti as Record<string, any>).map((v: any) => ({
        codice: v.codice,
        nome: v.nome,
        totale: v.conti?.length || 0,
      })),
      righe: list,
    })
  }

  return NextResponse.json({ conteggi })
}
