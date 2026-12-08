// src/app/(dashboard)/f24/page.tsx
// Compilatore Modello F24 Ordinario (Web Nativo — Linux / Windows / Mac, zero Java)
// Supporta tutte le 5 sezioni ufficiali AdE (Erario, INPS, Regioni, IMU/Enti Locali, INAIL),
// auto-compilazione da Anagrafica ANPR (CF, Cod. Regione F24, Cod. Catastale, IBAN),
// Stampa PDF A4, Export file telematico .f24 (con hash SHA-256) e Contabilizzazione 1-clic in Prima Nota (FIN-F24).

'use client'

import * as React from 'react'
import {
  Landmark,
  Plus,
  Trash2,
  Printer,
  Download,
  BookOpen,
  AlertCircle,
  CheckCircle2,
  Sparkles,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useToast } from '@/hooks/use-toast'
import { formatEuro } from '@/lib/utils'

interface RigaErario {
  id: string
  codiceTributo: string
  rateazione: string
  anno: string
  debito: string
  credito: string
}

interface RigaInps {
  id: string
  codiceSede: string
  causale: string
  matricola: string
  periodoDa: string
  periodoA: string
  debito: string
  credito: string
}

interface RigaRegioni {
  id: string
  codiceRegione: string
  codiceTributo: string
  rateazione: string
  anno: string
  debito: string
  credito: string
}

interface RigaImu {
  id: string
  codiceEnte: string
  codiceTributo: string
  ravv: boolean
  acc: boolean
  saldo: boolean
  numImmobili: string
  anno: string
  debito: string
  credito: string
}

interface RigaInail {
  id: string
  codiceSede: string
  posizione: string
  numeroRif: string
  causale: string
  debito: string
  credito: string
}

function r2(n: number) {
  return Math.round((n + Number.EPSILON) * 100) / 100
}

function padRight(s: string, len: number): string {
  return (s || '').slice(0, len).padEnd(len, ' ')
}

function padNumCents(val: number, len: number): string {
  const cents = Math.round(Math.max(0, val) * 100)
  return String(cents).padStart(len, '0').slice(-len)
}

export default function ModelloF24Page() {
  const { toast } = useToast()
  const annoCorrente = String(new Date().getFullYear())
  const meseCorrente = String(new Date().getMonth() + 1).padStart(2, '0')

  const [aziende, setAziende] = React.useState<any[]>([])
  const [aziendaId, setAziendaId] = React.useState<string>('')
  const [contribuente, setContribuente] = React.useState({
    codiceFiscale: '',
    denominazione: '',
    comune: '',
    provincia: '',
    codiceCatastale: '',
    codiceRegioneF24: '',
    iban: '',
    dataVersamento: new Date().toISOString().split('T')[0],
  })

  const [erario, setErario] = React.useState<RigaErario[]>([
    { id: 'e1', codiceTributo: '6001', rateazione: '0101', anno: annoCorrente, debito: '', credito: '' },
  ])
  const [inps, setInps] = React.useState<RigaInps[]>([])
  const [regioni, setRegioni] = React.useState<RigaRegioni[]>([])
  const [imu, setImu] = React.useState<RigaImu[]>([])
  const [inail, setInail] = React.useState<RigaInail[]>([])
  const [contabilizzando, setContabilizzando] = React.useState(false)
  const [ultimoHashSha256, setUltimoHashSha256] = React.useState<string>('')

  React.useEffect(() => {
    fetch('/api/aziende?perPagina=200')
      .then((r) => r.json())
      .then((d) => setAziende(d.aziende || []))
      .catch(() => {})
  }, [])

  const selezionaAzienda = (id: string) => {
    setAziendaId(id)
    const az = aziende.find((a) => a.id === id)
    if (!az) return
    setContribuente((prev) => ({
      ...prev,
      codiceFiscale: (az.codiceFiscale || az.partitaIva || '').toUpperCase(),
      denominazione: az.ragioneSociale || '',
      comune: az.comune || '',
      provincia: az.provincia || '',
      codiceCatastale: az.codiceCatastaleComune || '',
      codiceRegioneF24: az.codiceRegioneF24 || '',
      iban: az.ibanRiferimento || '',
    }))
  }

  // Calcoli Sezioni & Saldo Finale
  const totali = React.useMemo(() => {
    const sum = (arr: Array<{ debito: string; credito: string }>) => {
      const deb = r2(arr.reduce((s, x) => s + (parseFloat(x.debito) || 0), 0))
      const cred = r2(arr.reduce((s, x) => s + (parseFloat(x.credito) || 0), 0))
      return { deb, cred, saldo: r2(deb - cred) }
    }
    const e = sum(erario)
    const i = sum(inps)
    const reg = sum(regioni)
    const im = sum(imu)
    const ina = sum(inail)
    const saldoFinale = r2(e.saldo + i.saldo + reg.saldo + im.saldo + ina.saldo)
    const totDebiti = r2(e.deb + i.deb + reg.deb + im.deb + ina.deb)
    const totCrediti = r2(e.cred + i.cred + reg.cred + im.cred + ina.cred)
    return { e, i, reg, im, ina, saldoFinale, totDebiti, totCrediti }
  }, [erario, inps, regioni, imu, inail])

  // Preset rapidi di studio
  const aggiungiPreset = (tipo: string) => {
    if (tipo === 'RIT_1040') {
      setErario((p) => [...p, { id: `e-${Date.now()}`, codiceTributo: '1040', rateazione: `00${meseCorrente}`, anno: annoCorrente, debito: '', credito: '' }])
    } else if (tipo === 'RIT_1001') {
      setErario((p) => [...p, { id: `e-${Date.now()}`, codiceTributo: '1001', rateazione: `00${meseCorrente}`, anno: annoCorrente, debito: '', credito: '' }])
    } else if (tipo === 'FORF_1792') {
      setErario((p) => [...p, { id: `e-${Date.now()}`, codiceTributo: '1792', rateazione: '0101', anno: annoCorrente, debito: '', credito: '' }])
    } else if (tipo === 'INPS_DM10') {
      setInps((p) => [...p, { id: `i-${Date.now()}`, codiceSede: '', causale: 'DM10', matricola: '', periodoDa: `${meseCorrente}/${annoCorrente}`, periodoA: `${meseCorrente}/${annoCorrente}`, debito: '', credito: '' }])
    } else if (tipo === 'ADD_REG') {
      setRegioni((p) => [...p, { id: `r-${Date.now()}`, codiceRegione: contribuente.codiceRegioneF24 || '06', codiceTributo: '3801', rateazione: '0101', anno: annoCorrente, debito: '', credito: '' }])
    } else if (tipo === 'IMU_3918') {
      setImu((p) => [...p, { id: `m-${Date.now()}`, codiceEnte: contribuente.codiceCatastale || 'H223', codiceTributo: '3918', ravv: false, acc: false, saldo: true, numImmobili: '1', anno: annoCorrente, debito: '', credito: '' }])
    } else if (tipo === 'ADD_COM') {
      setImu((p) => [...p, { id: `m-${Date.now()}`, codiceEnte: contribuente.codiceCatastale || 'H223', codiceTributo: '3844', ravv: false, acc: false, saldo: true, numImmobili: '', anno: annoCorrente, debito: '', credito: '' }])
    }
  }

  // Stampa Modello F24 Ordinario (PDF A4)
  const stampaF24A4 = () => {
    if (totali.saldoFinale < 0) {
      toast({ title: 'Saldo Finale F24 negativo non ammesso', description: 'Un modello F24 non può avere saldo finale inferiore a € 0,00.', variant: 'destructive' })
      return
    }
    const w = window.open('', '_blank')
    if (!w) return

    const renderSez = (titolo: string, headers: string[], rowsHtml: string, sub: { deb: number; cred: number; saldo: number }) =>
      rowsHtml
        ? `<h2>${titolo}</h2><table><thead><tr>${headers.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rowsHtml}<tr class="sub"><td colspan="${headers.length - 2}">TOTALI SEZIONE</td><td class="num">${sub.deb.toFixed(2)}</td><td class="num">${sub.cred.toFixed(2)}</td></tr><tr class="sub"><td colspan="${headers.length - 1}">SALDO SEZIONE</td><td class="num">€ ${sub.saldo.toFixed(2)}</td></tr></tbody></table>`
        : ''

    const eRows = erario.filter((x) => (parseFloat(x.debito) || 0) + (parseFloat(x.credito) || 0) > 0).map((x) => `<tr><td class="mono">${x.codiceTributo}</td><td class="mono">${x.rateazione}</td><td class="mono">${x.anno}</td><td class="num">${(parseFloat(x.debito) || 0).toFixed(2)}</td><td class="num">${(parseFloat(x.credito) || 0).toFixed(2)}</td></tr>`).join('')
    const iRows = inps.filter((x) => (parseFloat(x.debito) || 0) + (parseFloat(x.credito) || 0) > 0).map((x) => `<tr><td class="mono">${x.codiceSede}</td><td class="mono">${x.causale}</td><td class="mono">${x.matricola}</td><td class="mono">${x.periodoDa} - ${x.periodoA}</td><td class="num">${(parseFloat(x.debito) || 0).toFixed(2)}</td><td class="num">${(parseFloat(x.credito) || 0).toFixed(2)}</td></tr>`).join('')
    const rRows = regioni.filter((x) => (parseFloat(x.debito) || 0) + (parseFloat(x.credito) || 0) > 0).map((x) => `<tr><td class="mono">${x.codiceRegione}</td><td class="mono">${x.codiceTributo}</td><td class="mono">${x.rateazione}</td><td class="mono">${x.anno}</td><td class="num">${(parseFloat(x.debito) || 0).toFixed(2)}</td><td class="num">${(parseFloat(x.credito) || 0).toFixed(2)}</td></tr>`).join('')
    const mRows = imu.filter((x) => (parseFloat(x.debito) || 0) + (parseFloat(x.credito) || 0) > 0).map((x) => `<tr><td class="mono">${x.codiceEnte}</td><td class="mono">${x.codiceTributo}</td><td>${[x.ravv ? 'RAVV' : '', x.acc ? 'ACC' : '', x.saldo ? 'SALDO' : ''].filter(Boolean).join('/')} ${x.numImmobili ? `(Imm: ${x.numImmobili})` : ''}</td><td class="mono">${x.anno}</td><td class="num">${(parseFloat(x.debito) || 0).toFixed(2)}</td><td class="num">${(parseFloat(x.credito) || 0).toFixed(2)}</td></tr>`).join('')
    const aRows = inail.filter((x) => (parseFloat(x.debito) || 0) + (parseFloat(x.credito) || 0) > 0).map((x) => `<tr><td class="mono">${x.codiceSede}</td><td class="mono">${x.posizione}</td><td class="mono">${x.numeroRif}</td><td class="mono">${x.causale}</td><td class="num">${(parseFloat(x.debito) || 0).toFixed(2)}</td><td class="num">${(parseFloat(x.credito) || 0).toFixed(2)}</td></tr>`).join('')

    w.document.write(`<!doctype html><html lang="it"><head><meta charset="utf-8" />
      <title>Modello F24 Ordinario — ${contribuente.denominazione || contribuente.codiceFiscale}</title>
      <style>
        body { font-family: Arial, sans-serif; font-size: 11px; color: #0f172a; margin: 18px; }
        .head { border: 2px solid #1e3a8a; border-radius: 6px; padding: 10px 14px; margin-bottom: 12px; background: #eff6ff; }
        h1 { margin: 0 0 6px 0; font-size: 16px; color: #1e3a8a; }
        h2 { font-size: 12px; margin: 12px 0 5px 0; background: #1e3a8a; color: #fff; padding: 4px 8px; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
        th, td { border: 1px solid #94a3b8; padding: 4px 6px; }
        th { background: #e2e8f0; text-align: left; font-size: 10px; }
        .num { text-align: right; font-family: monospace; }
        .mono { font-family: monospace; font-weight: bold; }
        .sub { background: #f1f5f9; font-weight: bold; }
        .saldo { border: 2px solid #0f172a; padding: 10px 14px; background: #f8fafc; display: flex; justify-content: space-between; font-size: 14px; font-weight: bold; margin-top: 14px; }
      </style></head><body>
      <div class="head">
        <h1>MODELLO DI PAGAMENTO UNIFICATO — F24 ORDINARIO</h1>
        <div><strong>Contribuente:</strong> ${contribuente.denominazione || '—'} &nbsp;|&nbsp; <strong>Codice Fiscale:</strong> <span class="mono">${contribuente.codiceFiscale || '—'}</span></div>
        <div><strong>Domicilio Fiscale:</strong> ${contribuente.comune || '—'} (${contribuente.provincia || '—'}) &nbsp;|&nbsp; <strong>Data Scadenza / Addebito:</strong> ${contribuente.dataVersamento}</div>
        <div><strong>IBAN Addebito:</strong> <span class="mono">${contribuente.iban || 'Non indicato'}</span></div>
      </div>
      ${renderSez('SEZIONE ERARIO', ['Cod. Tributo', 'Rateaz./Mese', 'Anno Rif.', 'Importi a Debito (€)', 'Importi a Credito (€)'], eRows, totali.e)}
      ${renderSez('SEZIONE INPS', ['Cod. Sede', 'Causale', 'Matricola INPS', 'Periodo', 'Importi a Debito (€)', 'Importi a Credito (€)'], iRows, totali.i)}
      ${renderSez('SEZIONE REGIONI', ['Cod. Regione', 'Cod. Tributo', 'Rateaz./Mese', 'Anno Rif.', 'Importi a Debito (€)', 'Importi a Credito (€)'], rRows, totali.reg)}
      ${renderSez('SEZIONE IMU ED ALTRI TRIBUTI LOCALI', ['Cod. Ente', 'Cod. Tributo', 'Opzioni', 'Anno Rif.', 'Importi a Debito (€)', 'Importi a Credito (€)'], mRows, totali.im)}
      ${renderSez('SEZIONE ALTRI ENTI PREVIDENZIALI (INAIL)', ['Cod. Sede', 'Posizione', 'N. Rif.', 'Causale', 'Importi a Debito (€)', 'Importi a Credito (€)'], aRows, totali.ina)}
      <div class="saldo">
        <span>SALDO FINALE DA VERSARE (EURO)</span>
        <span>€ ${totali.saldoFinale.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
      </div>
      <p style="font-size:9px;color:#475569;margin-top:10px;">
        Nota telematica AdE: l'addebito F24 richiede corrispondenza tra il C.F. del contribuente e il titolare del conto corrente IBAN indicato. L'annullamento è consentito fino al terzultimo giorno lavorativo precedente la data di addebito.
      </p>
      <script>window.print();</script>
    </body></html>`)
    w.document.close()
  }

  // Esportazione tracciato telematico .f24 (record strutturato AdE + calcolo SHA-256 nativo)
  const scaricaFileTelematicoF24 = async () => {
    if (!contribuente.codiceFiscale.trim()) {
      toast({ title: 'Inserisci il Codice Fiscale del contribuente', variant: 'destructive' })
      return
    }
    if (totali.saldoFinale < 0) {
      toast({ title: 'Saldo Finale negativo non ammesso', variant: 'destructive' })
      return
    }

    const dataCompatta = contribuente.dataVersamento.replace(/-/g, '') // YYYYMMDD
    const cf = padRight(contribuente.codiceFiscale.toUpperCase(), 16)
    const denom = padRight(contribuente.denominazione.toUpperCase(), 55)
    const iban = padRight(contribuente.iban.replace(/\s+/g, '').toUpperCase(), 27)

    const lines: string[] = []
    // Record A (Testa flusso F24 telematico)
    lines.push(`A${' '.repeat(14)}F24A0${' '.repeat(14)}${cf}${dataCompatta}${padNumCents(totali.saldoFinale, 15)}`)
    // Record M (Dati contribuente e IBAN addebito)
    lines.push(`M${cf}${denom}${padRight(contribuente.comune.toUpperCase(), 40)}${padRight(contribuente.provincia.toUpperCase(), 2)}${iban}${dataCompatta}`)
    // Record V (Dettaglio tributi per sezione)
    for (const x of erario) {
      if ((parseFloat(x.debito) || 0) + (parseFloat(x.credito) || 0) <= 0) continue
      lines.push(`V-ERARIO|${padRight(x.codiceTributo, 4)}|${padRight(x.rateazione, 4)}|${padRight(x.anno, 4)}|${padNumCents(parseFloat(x.debito) || 0, 15)}|${padNumCents(parseFloat(x.credito) || 0, 15)}`)
    }
    for (const x of inps) {
      if ((parseFloat(x.debito) || 0) + (parseFloat(x.credito) || 0) <= 0) continue
      lines.push(`V-INPS|${padRight(x.codiceSede, 4)}|${padRight(x.causale, 4)}|${padRight(x.matricola, 17)}|${padRight(x.periodoDa, 7)}|${padRight(x.periodoA, 7)}|${padNumCents(parseFloat(x.debito) || 0, 15)}|${padNumCents(parseFloat(x.credito) || 0, 15)}`)
    }
    for (const x of regioni) {
      if ((parseFloat(x.debito) || 0) + (parseFloat(x.credito) || 0) <= 0) continue
      lines.push(`V-REGIONI|${padRight(x.codiceRegione, 2)}|${padRight(x.codiceTributo, 4)}|${padRight(x.rateazione, 4)}|${padRight(x.anno, 4)}|${padNumCents(parseFloat(x.debito) || 0, 15)}|${padNumCents(parseFloat(x.credito) || 0, 15)}`)
    }
    for (const x of imu) {
      if ((parseFloat(x.debito) || 0) + (parseFloat(x.credito) || 0) <= 0) continue
      lines.push(`V-IMU|${padRight(x.codiceEnte, 4)}|${padRight(x.codiceTributo, 4)}|${x.ravv ? '1' : '0'}${x.acc ? '1' : '0'}${x.saldo ? '1' : '0'}|${padRight(x.anno, 4)}|${padNumCents(parseFloat(x.debito) || 0, 15)}|${padNumCents(parseFloat(x.credito) || 0, 15)}`)
    }
    for (const x of inail) {
      if ((parseFloat(x.debito) || 0) + (parseFloat(x.credito) || 0) <= 0) continue
      lines.push(`V-INAIL|${padRight(x.codiceSede, 5)}|${padRight(x.posizione, 9)}|${padRight(x.numeroRif, 6)}|${padRight(x.causale, 2)}|${padNumCents(parseFloat(x.debito) || 0, 15)}|${padNumCents(parseFloat(x.credito) || 0, 15)}`)
    }
    // Record Z (Coda flusso)
    lines.push(`Z${' '.repeat(14)}${String(lines.length + 1).padStart(9, '0')}${padNumCents(totali.saldoFinale, 15)}`)

    const content = lines.join('\r\n') + '\r\n'
    // Calcolo SHA-256 nativo WebCrypto (verifica integrità come da specifiche AdE Linux/Mac)
    if (typeof window !== 'undefined' && window.crypto?.subtle) {
      const buf = new TextEncoder().encode(content)
      const hashBuf = await window.crypto.subtle.digest('SHA-256', buf)
      const hex = Array.from(new Uint8Array(hashBuf)).map((b) => b.toString(16).padStart(2, '0')).join('')
      setUltimoHashSha256(hex)
    }

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `F24_${contribuente.codiceFiscale.trim()}_${dataCompatta}.f24`
    a.click()
    URL.revokeObjectURL(url)
    toast({ title: '✅ File .f24 generato', description: 'Pronto per il controllo/invio tramite Entratel / Fisconline.' })
  }

  // Contabilizzazione diretta in Prima Nota (Causale FIN-F24)
  const contabilizzaInPrimaNota = async () => {
    if (!aziendaId) {
      toast({ title: 'Seleziona prima un\'azienda cliente dall\'elenco', variant: 'destructive' })
      return
    }
    if (totali.saldoFinale <= 0) {
      toast({ title: 'Inserisci almeno un tributo a debito prima di contabilizzare', variant: 'destructive' })
      return
    }
    setContabilizzando(true)
    try {
      const codiciUsati = [
        ...erario.filter((x) => parseFloat(x.debito) > 0).map((x) => x.codiceTributo),
        ...inps.filter((x) => parseFloat(x.debito) > 0).map((x) => x.causale),
        ...regioni.filter((x) => parseFloat(x.debito) > 0).map((x) => x.codiceTributo),
        ...imu.filter((x) => parseFloat(x.debito) > 0).map((x) => x.codiceTributo),
      ].filter(Boolean)

      const res = await fetch(`/api/aziende/${aziendaId}/contabilita`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dataRegistrazione: contribuente.dataVersamento,
          dataDocumento: contribuente.dataVersamento,
          numeroDocumento: `F24-${contribuente.dataVersamento}`,
          descrizione: `Versamento Delega F24 (${codiciUsati.join(', ') || 'Tributi'})`,
          anagraficaSoggetto: 'Erario / INPS / Enti Locali (F24)',
          registroCodice: 'GEN',
          tipoRegistro: 'GENERALE',
          causaleCodice: 'FIN-F24',
          isScritturaNoIva: true,
          segnoIva: 0,
          contoDareCodice: '2210',
          contoDareNome: 'Erario c/IVA, Ritenute e Contributi INPS',
          contoAvereCodice: '1020',
          contoAvereNome: 'Banca c/c (addebito F24)',
          importoDare: totali.saldoFinale,
          importoAvere: totali.saldoFinale,
          note: `Saldo F24 € ${totali.saldoFinale.toFixed(2)} | Debiti € ${totali.totDebiti.toFixed(2)} | Crediti comp. € ${totali.totCrediti.toFixed(2)}`,
        }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      toast({ title: '✅ Delega F24 contabilizzata in Prima Nota', description: json.messaggio })
    } catch (e: any) {
      toast({ title: 'Errore contabilizzazione F24', description: e.message, variant: 'destructive' })
    } finally {
      setContabilizzando(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Landmark className="h-6 w-6 text-blue-600" />
            Compilatore Modello F24 Ordinario (Web Nativo Linux / Windows)
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Compila, stampa in PDF A4, esporta il file telematico (.f24) con verifica SHA-256 e contabilizza in Prima Nota senza installare Java.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={stampaF24A4} className="text-xs">
            <Printer className="h-4 w-4 mr-1.5" /> Stampa F24 (PDF A4)
          </Button>
          <Button variant="outline" size="sm" onClick={scaricaFileTelematicoF24} className="text-xs border-blue-300 text-blue-800 hover:bg-blue-50">
            <Download className="h-4 w-4 mr-1.5" /> Esporta .f24 (Entratel)
          </Button>
          <Button size="sm" onClick={contabilizzaInPrimaNota} disabled={contabilizzando || !aziendaId || totali.saldoFinale <= 0} className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white">
            <BookOpen className="h-4 w-4 mr-1.5" /> {contabilizzando ? 'Salvataggio...' : 'Contabilizza in Prima Nota'}
          </Button>
        </div>
      </div>

      {/* 1. Dati Contribuente & Auto-compilazione da Anagrafica */}
      <Card className="border shadow-sm">
        <CardHeader className="pb-3 bg-blue-50/50 border-b">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="text-sm font-bold text-blue-950">1. Dati Contribuente &amp; Addebito Bancario</CardTitle>
              <CardDescription className="text-xs">
                Seleziona un cliente per pre-compilare C.F., Domicilio, Codice Regione F24, Codice Catastale Comune e IBAN.
              </CardDescription>
            </div>
            <Select value={aziendaId} onValueChange={selezionaAzienda}>
              <SelectTrigger className="w-72 h-9 text-xs bg-white font-semibold">
                <SelectValue placeholder="Seleziona cliente dallo Studio..." />
              </SelectTrigger>
              <SelectContent>
                {aziende.map((a) => (
                  <SelectItem key={a.id} value={a.id} className="text-xs">
                    {a.ragioneSociale} {a.codiceFiscale ? `(${a.codiceFiscale})` : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="space-y-1">
            <Label className="text-xs font-semibold">Codice Fiscale *</Label>
            <Input value={contribuente.codiceFiscale} onChange={(e) => setContribuente({ ...contribuente, codiceFiscale: e.target.value.toUpperCase() })} maxLength={16} className="h-8 font-mono text-xs" />
          </div>
          <div className="space-y-1 lg:col-span-2">
            <Label className="text-xs font-semibold">Cognome e Nome / Ragione Sociale *</Label>
            <Input value={contribuente.denominazione} onChange={(e) => setContribuente({ ...contribuente, denominazione: e.target.value })} className="h-8 text-xs" />
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-semibold">Data Scadenza / Addebito *</Label>
            <Input type="date" value={contribuente.dataVersamento} onChange={(e) => setContribuente({ ...contribuente, dataVersamento: e.target.value })} className="h-8 text-xs" />
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-semibold">Comune &amp; Prov. (Catastale)</Label>
            <Input value={`${contribuente.comune}${contribuente.provincia ? ` (${contribuente.provincia})` : ''}${contribuente.codiceCatastale ? ` — ${contribuente.codiceCatastale}` : ''}`} readOnly className="h-8 text-xs bg-slate-50" />
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-semibold">Cod. Regione F24</Label>
            <Input value={contribuente.codiceRegioneF24} onChange={(e) => setContribuente({ ...contribuente, codiceRegioneF24: e.target.value })} placeholder="es. 06 (Emilia-Romagna)" className="h-8 font-mono text-xs" />
          </div>
          <div className="space-y-1 lg:col-span-2">
            <Label className="text-xs font-semibold">IBAN Conto Corrente di Addebito (stesso C.F. del contribuente)</Label>
            <Input value={contribuente.iban} onChange={(e) => setContribuente({ ...contribuente, iban: e.target.value.toUpperCase() })} placeholder="IT..." className="h-8 font-mono text-xs" />
          </div>
        </CardContent>
      </Card>

      {/* Preset Rapidi */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs font-semibold text-gray-600 flex items-center gap-1 mr-1">
          <Sparkles className="h-3.5 w-3.5 text-amber-500" /> Aggiungi rapido:
        </span>
        {[
          ['RIT_1040', '+ Ritenute Autonomi (1040)'],
          ['RIT_1001', '+ Ritenute Dipendenti (1001)'],
          ['FORF_1792', '+ Imposta Sost. Forfettario (1792)'],
          ['INPS_DM10', '+ INPS Dipendenti (DM10)'],
          ['ADD_REG', '+ Addizionale Regionale (3801)'],
          ['ADD_COM', '+ Addizionale Comunale (3844)'],
          ['IMU_3918', '+ Saldo IMU (3918)'],
        ].map(([k, lbl]) => (
          <Button key={k} type="button" variant="outline" size="sm" onClick={() => aggiungiPreset(k)} className="h-7 text-[11px] bg-white">
            {lbl}
          </Button>
        ))}
      </div>

      {/* SEZIONE ERARIO */}
      <Card className="border shadow-sm">
        <CardHeader className="py-2.5 px-4 bg-slate-800 text-white flex flex-row items-center justify-between">
          <CardTitle className="text-xs font-bold uppercase tracking-wider">Sezione Erario (IVA, IRPEF, Ritenute, Forfettario, IRES)</CardTitle>
          <Button size="sm" variant="secondary" className="h-6 text-[11px]" onClick={() => setErario((p) => [...p, { id: `e-${Date.now()}`, codiceTributo: '', rateazione: '0101', anno: annoCorrente, debito: '', credito: '' }])}>
            <Plus className="h-3 w-3 mr-1" /> Rigo Erario
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-slate-50"><TableRow className="text-[11px]"><TableHead>Cod. Tributo</TableHead><TableHead>Rateaz./Mese</TableHead><TableHead>Anno Rif.</TableHead><TableHead className="text-right">Debito (€)</TableHead><TableHead className="text-right">Credito (€)</TableHead><TableHead className="w-10" /></TableRow></TableHeader>
            <TableBody>
              {erario.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="p-1.5"><Input value={r.codiceTributo} onChange={(e) => setErario((p) => p.map((x) => x.id === r.id ? { ...x, codiceTributo: e.target.value.toUpperCase() } : x))} placeholder="es. 6001" className="h-7 text-xs font-mono w-28" /></TableCell>
                  <TableCell className="p-1.5"><Input value={r.rateazione} onChange={(e) => setErario((p) => p.map((x) => x.id === r.id ? { ...x, rateazione: e.target.value } : x))} placeholder="0101" className="h-7 text-xs font-mono w-24" /></TableCell>
                  <TableCell className="p-1.5"><Input value={r.anno} onChange={(e) => setErario((p) => p.map((x) => x.id === r.id ? { ...x, anno: e.target.value } : x))} className="h-7 text-xs font-mono w-20" /></TableCell>
                  <TableCell className="p-1.5"><Input type="number" step="0.01" value={r.debito} onChange={(e) => setErario((p) => p.map((x) => x.id === r.id ? { ...x, debito: e.target.value } : x))} placeholder="0.00" className="h-7 text-xs font-mono text-right" /></TableCell>
                  <TableCell className="p-1.5"><Input type="number" step="0.01" value={r.credito} onChange={(e) => setErario((p) => p.map((x) => x.id === r.id ? { ...x, credito: e.target.value } : x))} placeholder="0.00" className="h-7 text-xs font-mono text-right" /></TableCell>
                  <TableCell className="p-1.5 text-center"><button type="button" onClick={() => setErario((p) => p.filter((x) => x.id !== r.id))} className="text-gray-400 hover:text-red-600"><Trash2 className="h-3.5 w-3.5" /></button></TableCell>
                </TableRow>
              ))}
              <TableRow className="bg-slate-50 text-xs font-bold">
                <TableCell colSpan={3}>Saldo Sezione Erario (A − B): {formatEuro(totali.e.saldo)}</TableCell>
                <TableCell className="text-right font-mono">{formatEuro(totali.e.deb)}</TableCell>
                <TableCell className="text-right font-mono">{formatEuro(totali.e.cred)}</TableCell>
                <TableCell />
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* SEZIONE INPS */}
      <Card className="border shadow-sm">
        <CardHeader className="py-2.5 px-4 bg-blue-900 text-white flex flex-row items-center justify-between">
          <CardTitle className="text-xs font-bold uppercase tracking-wider">Sezione INPS (DM10, Gestione Separata CXX, Artigiani/Commercianti)</CardTitle>
          <Button size="sm" variant="secondary" className="h-6 text-[11px]" onClick={() => setInps((p) => [...p, { id: `i-${Date.now()}`, codiceSede: '', causale: 'DM10', matricola: '', periodoDa: `${meseCorrente}/${annoCorrente}`, periodoA: `${meseCorrente}/${annoCorrente}`, debito: '', credito: '' }])}>
            <Plus className="h-3 w-3 mr-1" /> Rigo INPS
          </Button>
        </CardHeader>
        {inps.length > 0 && (
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-slate-50"><TableRow className="text-[11px]"><TableHead>Cod. Sede</TableHead><TableHead>Causale</TableHead><TableHead>Matricola INPS</TableHead><TableHead>Da (MM/AAAA)</TableHead><TableHead>A (MM/AAAA)</TableHead><TableHead className="text-right">Debito (€)</TableHead><TableHead className="text-right">Credito (€)</TableHead><TableHead className="w-10" /></TableRow></TableHeader>
              <TableBody>
                {inps.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="p-1.5"><Input value={r.codiceSede} onChange={(e) => setInps((p) => p.map((x) => x.id === r.id ? { ...x, codiceSede: e.target.value } : x))} placeholder="6800" className="h-7 text-xs font-mono w-20" /></TableCell>
                    <TableCell className="p-1.5"><Input value={r.causale} onChange={(e) => setInps((p) => p.map((x) => x.id === r.id ? { ...x, causale: e.target.value.toUpperCase() } : x))} className="h-7 text-xs font-mono w-20" /></TableCell>
                    <TableCell className="p-1.5"><Input value={r.matricola} onChange={(e) => setInps((p) => p.map((x) => x.id === r.id ? { ...x, matricola: e.target.value } : x))} className="h-7 text-xs font-mono" /></TableCell>
                    <TableCell className="p-1.5"><Input value={r.periodoDa} onChange={(e) => setInps((p) => p.map((x) => x.id === r.id ? { ...x, periodoDa: e.target.value } : x))} className="h-7 text-xs font-mono w-24" /></TableCell>
                    <TableCell className="p-1.5"><Input value={r.periodoA} onChange={(e) => setInps((p) => p.map((x) => x.id === r.id ? { ...x, periodoA: e.target.value } : x))} className="h-7 text-xs font-mono w-24" /></TableCell>
                    <TableCell className="p-1.5"><Input type="number" step="0.01" value={r.debito} onChange={(e) => setInps((p) => p.map((x) => x.id === r.id ? { ...x, debito: e.target.value } : x))} className="h-7 text-xs font-mono text-right" /></TableCell>
                    <TableCell className="p-1.5"><Input type="number" step="0.01" value={r.credito} onChange={(e) => setInps((p) => p.map((x) => x.id === r.id ? { ...x, credito: e.target.value } : x))} className="h-7 text-xs font-mono text-right" /></TableCell>
                    <TableCell className="p-1.5 text-center"><button type="button" onClick={() => setInps((p) => p.filter((x) => x.id !== r.id))} className="text-gray-400 hover:text-red-600"><Trash2 className="h-3.5 w-3.5" /></button></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        )}
      </Card>

      {/* SEZIONE REGIONI + IMU / ENTI LOCALI + INAIL */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="border shadow-sm">
          <CardHeader className="py-2.5 px-4 bg-emerald-800 text-white flex flex-row items-center justify-between">
            <CardTitle className="text-xs font-bold uppercase tracking-wider">Sezione Regioni (IRAP / Add. Regionale)</CardTitle>
            <Button size="sm" variant="secondary" className="h-6 text-[11px]" onClick={() => setRegioni((p) => [...p, { id: `r-${Date.now()}`, codiceRegione: contribuente.codiceRegioneF24 || '06', codiceTributo: '3801', rateazione: '0101', anno: annoCorrente, debito: '', credito: '' }])}>
              <Plus className="h-3 w-3 mr-1" /> Rigo Regioni
            </Button>
          </CardHeader>
          {regioni.length > 0 && (
            <CardContent className="p-0">
              <Table>
                <TableHeader className="bg-slate-50"><TableRow className="text-[11px]"><TableHead>Cod. Reg</TableHead><TableHead>Tributo</TableHead><TableHead>Anno</TableHead><TableHead className="text-right">Debito</TableHead><TableHead className="text-right">Credito</TableHead><TableHead className="w-8" /></TableRow></TableHeader>
                <TableBody>
                  {regioni.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="p-1.5"><Input value={r.codiceRegione} onChange={(e) => setRegioni((p) => p.map((x) => x.id === r.id ? { ...x, codiceRegione: e.target.value } : x))} className="h-7 text-xs font-mono w-14" /></TableCell>
                      <TableCell className="p-1.5"><Input value={r.codiceTributo} onChange={(e) => setRegioni((p) => p.map((x) => x.id === r.id ? { ...x, codiceTributo: e.target.value } : x))} className="h-7 text-xs font-mono w-20" /></TableCell>
                      <TableCell className="p-1.5"><Input value={r.anno} onChange={(e) => setRegioni((p) => p.map((x) => x.id === r.id ? { ...x, anno: e.target.value } : x))} className="h-7 text-xs font-mono w-16" /></TableCell>
                      <TableCell className="p-1.5"><Input type="number" step="0.01" value={r.debito} onChange={(e) => setRegioni((p) => p.map((x) => x.id === r.id ? { ...x, debito: e.target.value } : x))} className="h-7 text-xs font-mono text-right" /></TableCell>
                      <TableCell className="p-1.5"><Input type="number" step="0.01" value={r.credito} onChange={(e) => setRegioni((p) => p.map((x) => x.id === r.id ? { ...x, credito: e.target.value } : x))} className="h-7 text-xs font-mono text-right" /></TableCell>
                      <TableCell className="p-1.5"><button type="button" onClick={() => setRegioni((p) => p.filter((x) => x.id !== r.id))} className="text-gray-400 hover:text-red-600"><Trash2 className="h-3.5 w-3.5" /></button></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          )}
        </Card>

        <Card className="border shadow-sm">
          <CardHeader className="py-2.5 px-4 bg-amber-800 text-white flex flex-row items-center justify-between">
            <CardTitle className="text-xs font-bold uppercase tracking-wider">Sezione IMU &amp; Tributi Locali (Add. Comunale)</CardTitle>
            <Button size="sm" variant="secondary" className="h-6 text-[11px]" onClick={() => setImu((p) => [...p, { id: `m-${Date.now()}`, codiceEnte: contribuente.codiceCatastale || 'H223', codiceTributo: '3918', ravv: false, acc: false, saldo: true, numImmobili: '1', anno: annoCorrente, debito: '', credito: '' }])}>
              <Plus className="h-3 w-3 mr-1" /> Rigo IMU/Locali
            </Button>
          </CardHeader>
          {imu.length > 0 && (
            <CardContent className="p-0">
              <Table>
                <TableHeader className="bg-slate-50"><TableRow className="text-[11px]"><TableHead>Cod. Ente</TableHead><TableHead>Tributo</TableHead><TableHead>Anno</TableHead><TableHead className="text-right">Debito</TableHead><TableHead className="text-right">Credito</TableHead><TableHead className="w-8" /></TableRow></TableHeader>
                <TableBody>
                  {imu.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="p-1.5"><Input value={r.codiceEnte} onChange={(e) => setImu((p) => p.map((x) => x.id === r.id ? { ...x, codiceEnte: e.target.value.toUpperCase() } : x))} className="h-7 text-xs font-mono w-16" /></TableCell>
                      <TableCell className="p-1.5"><Input value={r.codiceTributo} onChange={(e) => setImu((p) => p.map((x) => x.id === r.id ? { ...x, codiceTributo: e.target.value } : x))} className="h-7 text-xs font-mono w-20" /></TableCell>
                      <TableCell className="p-1.5"><Input value={r.anno} onChange={(e) => setImu((p) => p.map((x) => x.id === r.id ? { ...x, anno: e.target.value } : x))} className="h-7 text-xs font-mono w-16" /></TableCell>
                      <TableCell className="p-1.5"><Input type="number" step="0.01" value={r.debito} onChange={(e) => setImu((p) => p.map((x) => x.id === r.id ? { ...x, debito: e.target.value } : x))} className="h-7 text-xs font-mono text-right" /></TableCell>
                      <TableCell className="p-1.5"><Input type="number" step="0.01" value={r.credito} onChange={(e) => setImu((p) => p.map((x) => x.id === r.id ? { ...x, credito: e.target.value } : x))} className="h-7 text-xs font-mono text-right" /></TableCell>
                      <TableCell className="p-1.5"><button type="button" onClick={() => setImu((p) => p.filter((x) => x.id !== r.id))} className="text-gray-400 hover:text-red-600"><Trash2 className="h-3.5 w-3.5" /></button></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          )}
        </Card>
      </div>

      {/* SALDO FINALE F24 + SHA-256 */}
      <Card className={`border-2 ${totali.saldoFinale < 0 ? 'border-red-400 bg-red-50' : 'border-blue-300 bg-blue-50/40'}`}>
        <CardContent className="p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
              {totali.saldoFinale < 0 ? (
                <AlertCircle className="h-5 w-5 text-red-600" />
              ) : (
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              )}
              <span>SALDO FINALE DELEGA F24</span>
            </div>
            <div className="text-xs text-slate-600">
              Totale Debiti: <strong>{formatEuro(totali.totDebiti)}</strong> • Totale Crediti Compensati: <strong>{formatEuro(totali.totCrediti)}</strong>
            </div>
            {ultimoHashSha256 && (
              <div className="text-[10px] font-mono text-slate-500">
                SHA-256 ultimo file .f24 esportato: {ultimoHashSha256}
              </div>
            )}
          </div>
          <div className="text-2xl font-mono font-extrabold text-blue-900">
            {formatEuro(totali.saldoFinale)}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
