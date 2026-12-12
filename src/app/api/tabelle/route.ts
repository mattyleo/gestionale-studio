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
import sediInps from '@/data/sedi-inps.json'
import { CAUSALI_CONTABILI, CATEGORIE_CAUSALI_LABEL } from '@/lib/causali-contabili'

const CODICI_IVA_STUDIO = [
  { codice: 'IVA22', descrizione: 'Aliquota ordinaria 22%', aliquota: 22, naturaSdi: '—', norma: 'Art. 16 DPR 633/72' },
  { codice: 'IVA10', descrizione: 'Aliquota ridotta 10%', aliquota: 10, naturaSdi: '—', norma: 'Tabella A Parte III DPR 633/72' },
  { codice: 'IVA05', descrizione: 'Aliquota ridotta 5%', aliquota: 5, naturaSdi: '—', norma: 'Tabella A Parte II-bis DPR 633/72' },
  { codice: 'IVA04', descrizione: 'Aliquota minima 4%', aliquota: 4, naturaSdi: '—', norma: 'Tabella A Parte II DPR 633/72' },
  { codice: 'ESCL15', descrizione: 'Escluso art. 15 (spese anticipate nome/conto)', aliquota: 0, naturaSdi: 'N1', norma: 'Art. 15 DPR 633/72' },
  { codice: 'NOIVA_EXT', descrizione: 'Non soggetto per carenza territorialità (Art. 7-ter)', aliquota: 0, naturaSdi: 'N2.1', norma: 'Artt. 7–7-septies DPR 633/72' },
  { codice: 'FORF', descrizione: 'Regime Forfettario (Operazione senza addebito IVA)', aliquota: 0, naturaSdi: 'N2.2', norma: 'Art. 1 cc. 54-89 L. 190/2014' },
  { codice: 'NO_IVA', descrizione: 'Annotazione fuori campo IVA (Paghe, INPS, INAIL)', aliquota: 0, naturaSdi: 'N2.2', norma: 'Art. 2 / Art. 18 DPR 600/73' },
  { codice: 'EXP8', descrizione: 'Non imponibile esportazioni Extra-UE', aliquota: 0, naturaSdi: 'N3.1', norma: 'Art. 8 c. 1 DPR 633/72' },
  { codice: 'INTRA41', descrizione: 'Non imponibile cessioni intracomunitarie UE', aliquota: 0, naturaSdi: 'N3.2', norma: 'Art. 41 DL 331/93' },
  { codice: 'RSM71', descrizione: 'Non imponibile cessioni verso San Marino', aliquota: 0, naturaSdi: 'N3.3', norma: 'Art. 71 DPR 633/72' },
  { codice: 'ES10', descrizione: 'Operazioni esenti (Sanitarie, assicurazioni, finanziarie)', aliquota: 0, naturaSdi: 'N4', norma: 'Art. 10 DPR 633/72' },
  { codice: 'RC_EDIL', descrizione: 'Reverse Charge subappalto edilizia', aliquota: 0, naturaSdi: 'N6.3', norma: 'Art. 17 c. 6 lett. a) DPR 633/72' },
  { codice: 'RC_PUL', descrizione: 'Reverse Charge pulizie, demolizioni, impianti edifici', aliquota: 0, naturaSdi: 'N6.7', norma: 'Art. 17 c. 6 lett. a-ter) DPR 633/72' },
  { codice: 'RC_ALT', descrizione: 'Reverse Charge altri casi / integrazione Intra-UE', aliquota: 0, naturaSdi: 'N6.9', norma: 'Art. 17 c. 2 / Art. 46 DL 331/93' },
  { codice: 'SPLIT22', descrizione: 'Split Payment PA / Società quotate (22%)', aliquota: 22, naturaSdi: 'S', norma: 'Art. 17-ter DPR 633/72' },
]

const TRIBUTI_F24_STUDIO = [
  { codice: '1001', sezione: 'Erario', descrizione: 'Ritenute su retribuzioni lavoro dipendente e assimilati' },
  { codice: '1040', sezione: 'Erario', descrizione: 'Ritenute su redditi di lavoro autonomo e provvigioni' },
  { codice: '1712', sezione: 'Erario', descrizione: 'Acconto imposta sostitutiva rivalutazione TFR' },
  { codice: '1790', sezione: 'Erario', descrizione: 'Imposta sostitutiva Regime Forfettario — Acconto 1ª rata' },
  { codice: '1791', sezione: 'Erario', descrizione: 'Imposta sostitutiva Regime Forfettario — Acconto 2ª rata / unica' },
  { codice: '1792', sezione: 'Erario', descrizione: 'Imposta sostitutiva Regime Forfettario — Saldo' },
  { codice: '2003', sezione: 'Erario', descrizione: 'IRES — Saldo' },
  { codice: '3800', sezione: 'Regioni', descrizione: 'IRAP — Saldo (con codice Regione F24)' },
  { codice: '3801', sezione: 'Regioni', descrizione: 'Addizionale Regionale IRPEF (con codice Regione F24)' },
  { codice: '3843', sezione: 'IMU / Enti Locali', descrizione: 'Addizionale Comunale IRPEF — Acconto (con codice Catastale)' },
  { codice: '3844', sezione: 'IMU / Enti Locali', descrizione: 'Addizionale Comunale IRPEF — Saldo (con codice Catastale)' },
  { codice: '3912', sezione: 'IMU / Enti Locali', descrizione: 'IMU abitazione principale A/1, A/8, A/9 (con codice Catastale)' },
  { codice: '3918', sezione: 'IMU / Enti Locali', descrizione: 'IMU altri fabbricati — Quota Comune (con codice Catastale)' },
  { codice: '4001', sezione: 'Erario', descrizione: 'IRPEF — Saldo' },
  { codice: '6001-6012', sezione: 'Erario', descrizione: 'Versamento IVA mensile (da Gennaio 6001 a Dicembre 6012)' },
  { codice: '6013', sezione: 'Erario', descrizione: 'Acconto IVA mensile (scadenza 27/28 dicembre)' },
  { codice: '6031-6033', sezione: 'Erario', descrizione: 'Versamento IVA trimestrale (1°, 2°, 3° trimestre)' },
  { codice: '6035', sezione: 'Erario', descrizione: 'Acconto IVA trimestrale (scadenza 27/28 dicembre)' },
  { codice: '6099', sezione: 'Erario', descrizione: 'Versamento IVA annuale a saldo' },
  { codice: '8911', sezione: 'Erario', descrizione: 'Sanzioni pecuniarie per ravvedimento / dichiarazione tardiva' },
  { codice: 'DM10 / CXX', sezione: 'INPS', descrizione: 'Contributi INPS dipendenti (DM10) e Gestione Separata (CXX)' },
]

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
    codiciIva: CODICI_IVA_STUDIO.length,
    tributiF24: TRIBUTI_F24_STUDIO.length,
    sediInps: (sediInps as any[]).length,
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

  if (tipo === 'codici-iva') {
    const list = CODICI_IVA_STUDIO.filter(
      (x) =>
        !cerca ||
        x.codice.toLowerCase().includes(cerca) ||
        x.descrizione.toLowerCase().includes(cerca) ||
        x.naturaSdi.toLowerCase().includes(cerca)
    )
    return NextResponse.json({ conteggi, righe: list })
  }

  if (tipo === 'tributi-f24') {
    const list = TRIBUTI_F24_STUDIO.filter(
      (x) =>
        !cerca ||
        x.codice.toLowerCase().includes(cerca) ||
        x.descrizione.toLowerCase().includes(cerca) ||
        x.sezione.toLowerCase().includes(cerca)
    )
    return NextResponse.json({ conteggi, righe: list })
  }

  if (tipo === 'sedi-inps') {
    const list = (sediInps as Array<{ codice: string; sede: string; visiteMediche: boolean; artigianiCommercianti: boolean; altriContributi: boolean }>).filter(
      (x) =>
        !cerca ||
        x.codice.toLowerCase().includes(cerca) ||
        x.sede.toLowerCase().includes(cerca)
    )
    return NextResponse.json({ conteggi, righe: list })
  }

  return NextResponse.json({ conteggi })
}
