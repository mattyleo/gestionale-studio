// src/app/api/aziende/[id]/dipendenti/importa-unilav/route.ts
// Importazione automatica anagrafica dipendente e dati contratto da file XML UNILAV (CO Ministero del Lavoro)

import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { assureDbSchemaAligned } from '@/lib/db-align'
import { parseXmlUnilav } from '@/lib/unilav-parser'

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
    let xmlContent = ''
    let nomeFile = 'unilav.xml'

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData()
      const file = formData.get('file') as File | null
      if (!file) {
        return NextResponse.json({ error: 'Nessun file XML UNILAV selezionato' }, { status: 400 })
      }
      nomeFile = file.name
      xmlContent = await file.text()
    } else {
      const body = await request.json()
      xmlContent = body.xml || ''
    }

    if (!xmlContent.trim() || !xmlContent.includes('<')) {
      return NextResponse.json({ error: 'Il file caricato non sembra un file XML valido.' }, { status: 400 })
    }

    const estratti = parseXmlUnilav(xmlContent)

    // Verifica se esiste già un dipendente con lo stesso Codice Fiscale in questa azienda
    let dipendenteEsistente: any = null
    if (estratti.codiceFiscale) {
      dipendenteEsistente = await prisma.companyEmployee.findFirst({
        where: {
          companyId: params.id,
          codiceFiscale: estratti.codiceFiscale,
        },
        select: {
          id: true,
          cognome: true,
          nome: true,
          tipoContratto: true,
          dataAssunzione: true,
          dataScadenzaContratto: true,
          numeroProroghe: true,
          stato: true,
        },
      })
    }

    return NextResponse.json({
      successo: true,
      nomeFile,
      estratti,
      xmlOriginale: xmlContent,
      dipendenteEsistente,
    })
  } catch (error: any) {
    console.error('Errore parsing XML UNILAV:', error)
    return NextResponse.json(
      { error: `Errore lettura file XML UNILAV: ${error.message}` },
      { status: 400 }
    )
  }
}
