// src/app/api/comuni/route.ts
// Ricerca istantanea Comuni Italiani attivi (Archivio Ufficiale ANPR — 7.894 comuni)
// con Provincia, Codice Catastale (Belfiore), Regione e Codice Regione F24

import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import comuniAnpr from '@/data/comuni-anpr.json'
import regioniF24 from '@/data/regioni-f24.json'

interface ComuneCompact {
  n: string // DENOMINAZIONE_IT
  p: string // SIGLAPROVINCIA
  c: string // CODCATASTALE (Belfiore)
  i: string // CODISTAT
  r?: string // REGIONE
  f?: string // CODICE REGIONE F24
}

const COMUNI = comuniAnpr as ComuneCompact[]

export async function GET(request: Request) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Non autorizzato' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const cerca = (searchParams.get('cerca') || '').trim().toUpperCase()
  const includiRegioni = searchParams.get('regioni') === '1'

  let matches: ComuneCompact[] = []
  if (!cerca) {
    matches = COMUNI.slice(0, 25)
  } else {
    const starts: ComuneCompact[] = []
    const contains: ComuneCompact[] = []
    for (const c of COMUNI) {
      if (c.n.startsWith(cerca) || c.c === cerca) {
        starts.push(c)
        if (starts.length >= 25) break
      } else if (c.n.includes(cerca)) {
        if (contains.length < 25) contains.push(c)
      }
    }
    matches = [...starts, ...contains].slice(0, 25)
  }

  return NextResponse.json({
    successo: true,
    comuni: matches.map((c) => ({
      nome: c.n,
      provincia: c.p,
      codiceCatastale: c.c,
      codiceIstat: c.i,
      regione: c.r || '',
      codiceRegioneF24: c.f || '',
    })),
    totaleComuni: COMUNI.length,
    ...(includiRegioni ? { regioniF24 } : {}),
  })
}
