// src/app/(dashboard)/f24/page.tsx
// Compilatore Modello F24 Ordinario (Web Nativo — Linux / Windows / Mac, zero Java)
// Tutte le 5 sezioni ufficiali AdE (Erario, INPS, Regioni, IMU/Enti Locali, INAIL) a piena larghezza,
// auto-compilazione da Anagrafica (CF, Regione F24, Catastale, IBAN, Cod. Sede INPS + Matricola INPS, Cod. Sede/Ditta INAIL),
// Stampa PDF A4, Export Tracciato Ministeriale 1.900 caratteri (A/M/V/Z) con SHA-256 e Contabilizzazione 1-clic in Prima Nota.

'use client'

import * as React from 'react'
import Link from 'next/link'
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
  ExternalLink,
  ShieldCheck,
  Info,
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
import sediInpsData from '@/data/sedi-inps.json'
import {
  generaTracciatoF24Ministeriale,
  validaDelegaF24,
  r2,
  type F24RigaErario,
  type F24RigaInps,
  type F24RigaRegioni,
  type F24RigaImu,
  type F24RigaInail,
} from '@/lib/f24-telematico'

const SEDI_INPS = sediInpsData as Array<{
  codice: string
  sede: string
  visiteMediche: boolean
  artigianiCommercianti: boolean
  altriContributi: boolean
}>

export default function ModelloF24Page() {
  const { toast } = useToast()
  const annoCorrente = String(new Date().getFullYear())
  const meseCorrente = String(new Date().getMonth() + 1).padStart(2, '0')

  const [aziende, setAziende] = React.useState<any[]>([])
  const [aziendaId, setAziendaId] = React.useState<string>('')
  const [cfStudioIntermediario, setCfStudioIntermediario] = React.useState<string>('')
  const [contribuente, setContribuente] = React.useState({
    codiceFiscale: '',
    denominazione: '',
    comune: '',
    provincia: '',
    codiceCatastale: '',
    codiceRegioneF24: '',
    iban: '',
    codiceSedeInps: '',
    sedeInpsDescrizione: '',
    matricolaInps: '',
    codiceSedeInail: '',
    codiceDittaInail: '',
    numeroRiferimentoInail: '',
    dataVersamento: new Date().toISOString().split('T')[0],
  })

  const [erario, setErario] = React.useState<F24RigaErario[]>([
    { id: 'e1', codiceTributo: '6001', rateazione: '0101', anno: annoCorrente, debito: '', credito: '' },
  ])
  const [inps, setInps] = React.useState<F24RigaInps[]>([])
  const [regioni, setRegioni] = React.useState<F24RigaRegioni[]>([])
  const [imu, setImu] = React.useState<F24RigaImu[]>([])
  const [inail, setInail] = React.useState<F24RigaInail[]>([])

  const [contabilizzando, setContabilizzando] = React.useState(false)
  const [ultimoExportInfo, setUltimoExportInfo] = React.useState<{
    nomeFile: string
    numeroRecord: number
    dimensioneByte: number
    sha256: string
  } | null>(null)
  const [erroriValidazione, setErroriValidazione] = React.useState<string[]>([])

  React.useEffect(() => {
    fetch('/api/aziende?perPagina=300')
      .then((r) => r.json())
      .then((d) => setAziende(d.aziende || []))
      .catch(() => {})

    // Carica C.F. dello Studio Emittente (se configurato) per il Record A (intermediario)
    fetch('/api/impostazioni')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const cf = d?.issuer?.codiceFiscale || d?.codiceFiscale || ''
        if (cf) setCfStudioIntermediario(String(cf).trim().toUpperCase())
      })
      .catch(() => {})
  }, [])

  const selezionaAzienda = (id: string) => {
    setAziendaId(id)
    setErroriValidazione([])
    const az = aziende.find((a) => a.id === id)
    if (!az) return

    const sedeInps = (az.codiceSedeInps || '').trim().padStart(az.codiceSedeInps ? 4 : 0, '0')
    const matrInps = (az.matricolaInps || '').trim().toUpperCase()
    const sedeInail = (az.codiceSedeInail || '').trim()
    const dittaInail = (az.codiceDittaInail || '').trim()
    const rifInail = (az.numeroRiferimentoInail || '').trim()

    setContribuente((prev) => ({
      ...prev,
      codiceFiscale: (az.codiceFiscale || az.partitaIva || '').toUpperCase(),
      denominazione: az.ragioneSociale || '',
      comune: az.comune || '',
      provincia: az.provincia || '',
      codiceCatastale: az.codiceCatastaleComune || '',
      codiceRegioneF24: az.codiceRegioneF24 || '',
      iban: (az.ibanRiferimento || '').toUpperCase().replace(/\s+/g, ''),
      codiceSedeInps: sedeInps,
      sedeInpsDescrizione: az.sedeInpsDescrizione || '',
      matricolaInps: matrInps,
      codiceSedeInail: sedeInail,
      codiceDittaInail: dittaInail,
      numeroRiferimentoInail: rifInail,
    }))

    // Automatismo: aggiorna automaticamente eventuali righe INPS/INAIL/Regioni/IMU già aperte con i codici anagrafici
    if (sedeInps || matrInps) {
      setInps((prev) =>
        prev.map((r) => ({
          ...r,
          codiceSede: r.codiceSede || sedeInps,
          matricola: r.matricola || matrInps,
        }))
      )
    }
    if (sedeInail || dittaInail) {
      setInail((prev) =>
        prev.map((r) => ({
          ...r,
          codiceSede: r.codiceSede || sedeInail,
          posizione: r.posizione || dittaInail,
          numeroRif: r.numeroRif || rifInail,
        }))
      )
    }
    if (az.codiceRegioneF24) {
      setRegioni((prev) => prev.map((r) => ({ ...r, codiceRegione: r.codiceRegione || az.codiceRegioneF24 })))
    }
    if (az.codiceCatastaleComune) {
      setImu((prev) => prev.map((r) => ({ ...r, codiceEnte: r.codiceEnte || az.codiceCatastaleComune })))
    }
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

  const aggiungiRigoInps = (causaleDefault = 'DM10') => {
    setInps((p) => [
      ...p,
      {
        id: `i-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        codiceSede: contribuente.codiceSedeInps || '',
        causale: causaleDefault,
        matricola: contribuente.matricolaInps || '',
        periodoDa: `${meseCorrente}/${annoCorrente}`,
        periodoA: `${meseCorrente}/${annoCorrente}`,
        debito: '',
        credito: '',
      },
    ])
  }

  const aggiungiRigoInail = () => {
    setInail((p) => [
      ...p,
      {
        id: `a-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        codiceSede: contribuente.codiceSedeInail || '',
        posizione: contribuente.codiceDittaInail || '',
        numeroRif: contribuente.numeroRiferimentoInail || '',
        causale: 'P',
        debito: '',
        credito: '',
      },
    ])
  }

  // Preset rapidi di studio
  const aggiungiPreset = (tipo: string) => {
    if (tipo === 'RIT_1040') {
      setErario((p) => [...p, { id: `e-${Date.now()}`, codiceTributo: '1040', rateazione: `00${meseCorrente}`, anno: annoCorrente, debito: '', credito: '' }])
    } else if (tipo === 'RIT_1001') {
      setErario((p) => [...p, { id: `e-${Date.now()}`, codiceTributo: '1001', rateazione: `00${meseCorrente}`, anno: annoCorrente, debito: '', credito: '' }])
    } else if (tipo === 'FORF_1792') {
      setErario((p) => [...p, { id: `e-${Date.now()}`, codiceTributo: '1792', rateazione: '0101', anno: annoCorrente, debito: '', credito: '' }])
    } else if (tipo === 'INPS_DM10') {
      aggiungiRigoInps('DM10')
    } else if (tipo === 'INPS_CXX') {
      aggiungiRigoInps('CXX')
    } else if (tipo === 'INPS_AF') {
      aggiungiRigoInps('AF')
    } else if (tipo === 'INAIL_P') {
      aggiungiRigoInail()
    } else if (tipo === 'ADD_REG') {
      setRegioni((p) => [...p, { id: `r-${Date.now()}`, codiceRegione: contribuente.codiceRegioneF24 || '06', codiceTributo: '3801', rateazione: '0101', anno: annoCorrente, debito: '', credito: '' }])
    } else if (tipo === 'IMU_3918') {
      setImu((p) => [...p, { id: `m-${Date.now()}`, codiceEnte: contribuente.codiceCatastale || '', codiceTributo: '3918', ravv: false, acc: false, saldo: true, numImmobili: '1', anno: annoCorrente, debito: '', credito: '' }])
    } else if (tipo === 'ADD_COM') {
      setImu((p) => [...p, { id: `m-${Date.now()}`, codiceEnte: contribuente.codiceCatastale || '', codiceTributo: '3844', ravv: false, acc: false, saldo: true, numImmobili: '', anno: annoCorrente, debito: '', credito: '' }])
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
        <div><strong>IBAN Addebito:</strong> <span class="mono">${contribuente.iban || 'Non indicato (o saldo zero)'}</span></div>
      </div>
      ${renderSez('SEZIONE ERARIO', ['Cod. Tributo', 'Rateaz./Mese', 'Anno Rif.', 'Importi a Debito (€)', 'Importi a Credito (€)'], eRows, totali.e)}
      ${renderSez('SEZIONE INPS', ['Cod. Sede', 'Causale', 'Matricola INPS', 'Periodo', 'Importi a Debito (€)', 'Importi a Credito (€)'], iRows, totali.i)}
      ${renderSez('SEZIONE REGIONI', ['Cod. Regione', 'Cod. Tributo', 'Rateaz./Mese', 'Anno Rif.', 'Importi a Debito (€)', 'Importi a Credito (€)'], rRows, totali.reg)}
      ${renderSez('SEZIONE IMU ED ALTRI TRIBUTI LOCALI', ['Cod. Ente', 'Cod. Tributo', 'Opzioni', 'Anno Rif.', 'Importi a Debito (€)', 'Importi a Credito (€)'], mRows, totali.im)}
      ${renderSez('SEZIONE ALTRI ENTI PREVIDENZIALI (INAIL)', ['Cod. Sede', 'Cod. Ditta / Pos.', 'N. Rif.', 'Causale', 'Importi a Debito (€)', 'Importi a Credito (€)'], aRows, totali.ina)}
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

  // Esportazione tracciato ministeriale F24 (Record A / M / V / Z a lunghezza fissa 1.900 byte ASCII)
  const scaricaFileTelematicoF24 = async () => {
    const payload = {
      contribuente: {
        ...contribuente,
        cfIntermediario: cfStudioIntermediario || undefined,
        tipoFornitore: cfStudioIntermediario ? '10' : '01',
      },
      erario,
      inps,
      regioni,
      imu,
      inail,
    }

    const check = validaDelegaF24(payload)
    setErroriValidazione(check.errori)

    if (!check.valido) {
      toast({
        title: `Trovati ${check.errori.length} errori formali F24`,
        description: check.errori[0],
        variant: 'destructive',
      })
      return
    }

    try {
      const res = generaTracciatoF24Ministeriale(payload)

      let hex = ''
      if (typeof window !== 'undefined' && window.crypto?.subtle) {
        const buf = new TextEncoder().encode(res.contenuto)
        const hashBuf = await window.crypto.subtle.digest('SHA-256', buf)
        hex = Array.from(new Uint8Array(hashBuf))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('')
      }

      setUltimoExportInfo({
        nomeFile: res.nomeFile,
        numeroRecord: res.numeroRecord,
        dimensioneByte: res.dimensioneByte,
        sha256: hex,
      })

      const blob = new Blob([res.contenuto], { type: 'text/plain;charset=iso-8859-1' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = res.nomeFile
      a.click()
      URL.revokeObjectURL(url)

      toast({
        title: '✅ File telematico .f24 generato (1.900 byte/record)',
        description: `${res.numeroRecord} record A/M/V/Z (${res.dimensioneByte.toLocaleString('it-IT')} byte). Pronto per Desktop Telematico → Controlla.`,
      })
    } catch (e: any) {
      toast({ title: 'Errore generazione file .f24', description: e.message, variant: 'destructive' })
    }
  }

  // Contabilizzazione diretta in Prima Nota (Causale FIN-F24)
  const contabilizzaInPrimaNota = async () => {
    if (!aziendaId) {
      toast({ title: "Seleziona prima un'azienda cliente dall'elenco", variant: 'destructive' })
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
        ...inail.filter((x) => parseFloat(x.debito) > 0).map((x) => `INAIL-${x.causale || 'P'}`),
      ].filter(Boolean)

      const res = await fetch(`/api/aziende/${aziendaId}/contabilita`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dataRegistrazione: contribuente.dataVersamento,
          dataDocumento: contribuente.dataVersamento,
          numeroDocumento: `F24-${contribuente.dataVersamento}`,
          descrizione: `Versamento Delega F24 (${codiciUsati.join(', ') || 'Tributi'})`,
          anagraficaSoggetto: 'Erario / INPS / INAIL / Enti Locali (F24)',
          registroCodice: 'GEN',
          tipoRegistro: 'GENERALE',
          causaleCodice: 'FIN-F24',
          isScritturaNoIva: true,
          segnoIva: 0,
          contoDareCodice: '2210',
          contoDareNome: 'Erario c/IVA, Ritenute e Contributi INPS/INAIL',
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
    <div className="space-y-5 max-w-6xl mx-auto pb-8">
      {/* Datalist nativo con tutte le 209 Sedi INPS ufficiali AdE */}
      <datalist id="sedi-inps-ade-list">
        {SEDI_INPS.map((s, idx) => (
          <option key={`${s.codice}-${idx}`} value={s.codice}>
            {s.codice} — {s.sede}
          </option>
        ))}
      </datalist>

      {/* Header & Azioni principali */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Landmark className="h-6 w-6 text-blue-600 shrink-0" />
            Compilatore Modello F24 Ordinario (Web Nativo)
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Pre-compilazione automatica da Anagrafica (INPS, INAIL, IBAN, Comune/Regione), stampa PDF A4 e file telematico ministeriale{' '}
            <strong className="text-gray-700">1.900 caratteri (A/M/V/Z)</strong> per Desktop Telematico.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={stampaF24A4} className="text-xs">
            <Printer className="h-4 w-4 mr-1.5" /> Stampa F24 (PDF A4)
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={scaricaFileTelematicoF24}
            className="text-xs border-blue-400 text-blue-900 bg-blue-50 hover:bg-blue-100 font-semibold"
          >
            <Download className="h-4 w-4 mr-1.5" /> Esporta .f24 (1.900 car. Entratel)
          </Button>
          <Button
            size="sm"
            onClick={contabilizzaInPrimaNota}
            disabled={contabilizzando || !aziendaId || totali.saldoFinale <= 0}
            className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            <BookOpen className="h-4 w-4 mr-1.5" /> {contabilizzando ? 'Salvataggio...' : 'Contabilizza in Prima Nota'}
          </Button>
        </div>
      </div>

      {/* Eventuali errori bloccanti rilevati in fase di export */}
      {erroriValidazione.length > 0 && (
        <div className="p-3.5 rounded-lg border-2 border-red-300 bg-red-50 text-red-900 text-xs space-y-1">
          <div className="font-bold flex items-center gap-1.5 text-sm">
            <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
            Controllo formale F24 — Correggi questi campi prima di esportare per Desktop Telematico:
          </div>
          <ul className="list-disc pl-5 space-y-0.5">
            {erroriValidazione.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {/* 1. Dati Contribuente & Auto-compilazione da Anagrafica */}
      <Card className="border shadow-sm">
        <CardHeader className="pb-3 bg-blue-50/60 border-b">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-sm font-bold text-blue-950">1. Dati Contribuente, Codici INPS/INAIL &amp; Addebito Bancario</CardTitle>
              <CardDescription className="text-xs">
                Seleziona un cliente per caricare automaticamente C.F., Domicilio, Regione F24, IBAN, Sede/Matricola INPS e Posizione INAIL.
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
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
              {aziendaId && (
                <Link href={`/aziende/${aziendaId}`} title="Apri Anagrafica Azienda per modificare codici INPS/INAIL/IBAN">
                  <Button type="button" variant="outline" size="sm" className="h-9 text-xs bg-white">
                    <ExternalLink className="h-3.5 w-3.5 mr-1" /> Anagrafica
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-4 space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Codice Fiscale *</Label>
              <Input
                value={contribuente.codiceFiscale}
                onChange={(e) => setContribuente({ ...contribuente, codiceFiscale: e.target.value.toUpperCase().replace(/\s+/g, '') })}
                maxLength={16}
                className="h-8 font-mono text-xs"
              />
            </div>
            <div className="space-y-1 lg:col-span-2">
              <Label className="text-xs font-semibold">Cognome e Nome / Ragione Sociale *</Label>
              <Input
                value={contribuente.denominazione}
                onChange={(e) => setContribuente({ ...contribuente, denominazione: e.target.value })}
                className="h-8 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Data Scadenza / Addebito *</Label>
              <Input
                type="date"
                value={contribuente.dataVersamento}
                onChange={(e) => setContribuente({ ...contribuente, dataVersamento: e.target.value })}
                className="h-8 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Comune &amp; Prov. (Catastale)</Label>
              <Input
                value={`${contribuente.comune}${contribuente.provincia ? ` (${contribuente.provincia})` : ''}${contribuente.codiceCatastale ? ` — ${contribuente.codiceCatastale}` : ''}`}
                readOnly
                className="h-8 text-xs bg-slate-50"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Cod. Regione F24</Label>
              <Input
                value={contribuente.codiceRegioneF24}
                onChange={(e) => setContribuente({ ...contribuente, codiceRegioneF24: e.target.value })}
                placeholder="es. 06 (Emilia-Romagna)"
                className="h-8 font-mono text-xs"
              />
            </div>
            <div className="space-y-1 lg:col-span-2">
              <Label className="text-xs font-semibold">
                IBAN Addebito (obbligatorio se saldo &gt; 0 — intestato allo stesso C.F.)
              </Label>
              <Input
                value={contribuente.iban}
                onChange={(e) => setContribuente({ ...contribuente, iban: e.target.value.toUpperCase().replace(/\s+/g, '') })}
                placeholder="IT00X0000000000000000000000"
                maxLength={27}
                className="h-8 font-mono text-xs"
              />
            </div>
          </div>

          {/* Barra codici previdenziali/assicurativi agganciati da Anagrafica */}
          <div className="p-2.5 rounded-lg bg-indigo-50/70 border border-indigo-200 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-indigo-950">
              <span className="font-bold">Automatismo Anagrafica:</span>
              <Badge variant="outline" className="bg-white font-mono text-[11px]">
                Sede INPS: {contribuente.codiceSedeInps ? `${contribuente.codiceSedeInps}${contribuente.sedeInpsDescrizione ? ` (${contribuente.sedeInpsDescrizione})` : ''}` : 'Non impostata'}
              </Badge>
              <Badge variant="outline" className="bg-white font-mono text-[11px]">
                Matricola INPS: {contribuente.matricolaInps || 'Non impostata'}
              </Badge>
              <Badge variant="outline" className="bg-white font-mono text-[11px]">
                INAIL: {contribuente.codiceSedeInail || contribuente.codiceDittaInail ? `${contribuente.codiceSedeInail || '—'} / ${contribuente.codiceDittaInail || '—'}` : 'Non impostato'}
              </Badge>
            </div>
            {aziendaId && (!contribuente.codiceSedeInps || !contribuente.matricolaInps) && (
              <Link href={`/aziende/${aziendaId}`} className="text-[11px] font-semibold text-indigo-700 hover:underline">
                + Completa Sede/Matricola INPS in Anagrafica →
              </Link>
            )}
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
          ['INPS_CXX', '+ INPS Gest. Separata (CXX)'],
          ['INPS_AF', '+ INPS Artigiani (AF)'],
          ['ADD_REG', '+ Add. Regionale (3801)'],
          ['ADD_COM', '+ Add. Comunale (3844)'],
          ['IMU_3918', '+ Saldo IMU (3918)'],
          ['INAIL_P', '+ Premio INAIL'],
        ].map(([k, lbl]) => (
          <Button key={k} type="button" variant="outline" size="sm" onClick={() => aggiungiPreset(k)} className="h-7 text-[11px] bg-white">
            {lbl}
          </Button>
        ))}
      </div>

      {/* SEZIONE 1: ERARIO */}
      <Card className="border shadow-sm overflow-hidden">
        <CardHeader className="py-2.5 px-4 bg-slate-800 text-white flex flex-row items-center justify-between">
          <CardTitle className="text-xs font-bold uppercase tracking-wider">
            Sezione Erario (IVA, IRPEF, Ritenute, Forfettario, IRES)
          </CardTitle>
          <Button
            size="sm"
            variant="secondary"
            className="h-7 text-[11px]"
            onClick={() =>
              setErario((p) => [
                ...p,
                { id: `e-${Date.now()}`, codiceTributo: '', rateazione: '0101', anno: annoCorrente, debito: '', credito: '' },
              ])
            }
          >
            <Plus className="h-3 w-3 mr-1" /> Rigo Erario
          </Button>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <Table className="min-w-[680px]">
            <TableHeader className="bg-slate-50">
              <TableRow className="text-[11px]">
                <TableHead className="w-32">Cod. Tributo</TableHead>
                <TableHead className="w-32">Rateaz. / Mese</TableHead>
                <TableHead className="w-28">Anno Rif.</TableHead>
                <TableHead className="text-right w-40">Importo a Debito (€)</TableHead>
                <TableHead className="text-right w-40">Importo a Credito (€)</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {erario.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="p-1.5">
                    <Input
                      value={r.codiceTributo}
                      onChange={(e) => setErario((p) => p.map((x) => (x.id === r.id ? { ...x, codiceTributo: e.target.value.toUpperCase() } : x)))}
                      placeholder="es. 6001"
                      maxLength={4}
                      className="h-8 text-xs font-mono"
                    />
                  </TableCell>
                  <TableCell className="p-1.5">
                    <Input
                      value={r.rateazione}
                      onChange={(e) => setErario((p) => p.map((x) => (x.id === r.id ? { ...x, rateazione: e.target.value } : x)))}
                      placeholder="0101"
                      maxLength={4}
                      className="h-8 text-xs font-mono"
                    />
                  </TableCell>
                  <TableCell className="p-1.5">
                    <Input
                      value={r.anno}
                      onChange={(e) => setErario((p) => p.map((x) => (x.id === r.id ? { ...x, anno: e.target.value } : x)))}
                      maxLength={4}
                      className="h-8 text-xs font-mono"
                    />
                  </TableCell>
                  <TableCell className="p-1.5">
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      value={r.debito}
                      onChange={(e) => setErario((p) => p.map((x) => (x.id === r.id ? { ...x, debito: e.target.value } : x)))}
                      placeholder="0.00"
                      className="h-8 text-xs font-mono text-right"
                    />
                  </TableCell>
                  <TableCell className="p-1.5">
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      value={r.credito}
                      onChange={(e) => setErario((p) => p.map((x) => (x.id === r.id ? { ...x, credito: e.target.value } : x)))}
                      placeholder="0.00"
                      className="h-8 text-xs font-mono text-right"
                    />
                  </TableCell>
                  <TableCell className="p-1.5 text-center">
                    <button type="button" onClick={() => setErario((p) => p.filter((x) => x.id !== r.id))} className="text-gray-400 hover:text-red-600 p-1">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </TableCell>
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

      {/* SEZIONE 2: INPS */}
      <Card className="border shadow-sm overflow-hidden">
        <CardHeader className="py-2.5 px-4 bg-blue-900 text-white flex flex-row items-center justify-between">
          <CardTitle className="text-xs font-bold uppercase tracking-wider">
            Sezione INPS (DM10 Dipendenti, Gestione Separata CXX, Artigiani/Commercianti)
          </CardTitle>
          <Button size="sm" variant="secondary" className="h-7 text-[11px]" onClick={() => aggiungiRigoInps('DM10')}>
            <Plus className="h-3 w-3 mr-1" /> Rigo INPS
          </Button>
        </CardHeader>
        {inps.length > 0 && (
          <CardContent className="p-0 overflow-x-auto">
            <Table className="min-w-[860px]">
              <TableHeader className="bg-slate-50">
                <TableRow className="text-[11px]">
                  <TableHead className="w-28">Cod. Sede (4)</TableHead>
                  <TableHead className="w-24">Causale</TableHead>
                  <TableHead className="min-w-[170px]">Matricola / Codice INPS</TableHead>
                  <TableHead className="w-28">Da (MM/AAAA)</TableHead>
                  <TableHead className="w-28">A (MM/AAAA)</TableHead>
                  <TableHead className="text-right w-36">Debito (€)</TableHead>
                  <TableHead className="text-right w-36">Credito (€)</TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {inps.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="p-1.5">
                      <Input
                        list="sedi-inps-ade-list"
                        value={r.codiceSede}
                        onChange={(e) => setInps((p) => p.map((x) => (x.id === r.id ? { ...x, codiceSede: e.target.value.replace(/\D/g, '').slice(0, 4) } : x)))}
                        placeholder="6800"
                        maxLength={4}
                        className="h-8 text-xs font-mono"
                      />
                    </TableCell>
                    <TableCell className="p-1.5">
                      <Input
                        value={r.causale}
                        onChange={(e) => setInps((p) => p.map((x) => (x.id === r.id ? { ...x, causale: e.target.value.toUpperCase() } : x)))}
                        placeholder="DM10"
                        maxLength={4}
                        className="h-8 text-xs font-mono"
                      />
                    </TableCell>
                    <TableCell className="p-1.5">
                      <Input
                        value={r.matricola}
                        onChange={(e) => setInps((p) => p.map((x) => (x.id === r.id ? { ...x, matricola: e.target.value.toUpperCase() } : x)))}
                        placeholder="es. 6801234567"
                        maxLength={17}
                        className="h-8 text-xs font-mono"
                      />
                    </TableCell>
                    <TableCell className="p-1.5">
                      <Input
                        value={r.periodoDa}
                        onChange={(e) => setInps((p) => p.map((x) => (x.id === r.id ? { ...x, periodoDa: e.target.value } : x)))}
                        placeholder="MM/AAAA"
                        maxLength={7}
                        className="h-8 text-xs font-mono"
                      />
                    </TableCell>
                    <TableCell className="p-1.5">
                      <Input
                        value={r.periodoA}
                        onChange={(e) => setInps((p) => p.map((x) => (x.id === r.id ? { ...x, periodoA: e.target.value } : x)))}
                        placeholder="MM/AAAA"
                        maxLength={7}
                        className="h-8 text-xs font-mono"
                      />
                    </TableCell>
                    <TableCell className="p-1.5">
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={r.debito}
                        onChange={(e) => setInps((p) => p.map((x) => (x.id === r.id ? { ...x, debito: e.target.value } : x)))}
                        placeholder="0.00"
                        className="h-8 text-xs font-mono text-right"
                      />
                    </TableCell>
                    <TableCell className="p-1.5">
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={r.credito}
                        onChange={(e) => setInps((p) => p.map((x) => (x.id === r.id ? { ...x, credito: e.target.value } : x)))}
                        placeholder="0.00"
                        className="h-8 text-xs font-mono text-right"
                      />
                    </TableCell>
                    <TableCell className="p-1.5 text-center">
                      <button type="button" onClick={() => setInps((p) => p.filter((x) => x.id !== r.id))} className="text-gray-400 hover:text-red-600 p-1">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </TableCell>
                  </TableRow>
                ))}
                <TableRow className="bg-blue-50/50 text-xs font-bold">
                  <TableCell colSpan={5}>Saldo Sezione INPS (C − D): {formatEuro(totali.i.saldo)}</TableCell>
                  <TableCell className="text-right font-mono">{formatEuro(totali.i.deb)}</TableCell>
                  <TableCell className="text-right font-mono">{formatEuro(totali.i.cred)}</TableCell>
                  <TableCell />
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        )}
      </Card>

      {/* SEZIONE 3: REGIONI (Full-width, mai più tagliata) */}
      <Card className="border shadow-sm overflow-hidden">
        <CardHeader className="py-2.5 px-4 bg-emerald-800 text-white flex flex-row items-center justify-between">
          <CardTitle className="text-xs font-bold uppercase tracking-wider">
            Sezione Regioni (IRAP, Addizionale Regionale IRPEF)
          </CardTitle>
          <Button
            size="sm"
            variant="secondary"
            className="h-7 text-[11px]"
            onClick={() =>
              setRegioni((p) => [
                ...p,
                {
                  id: `r-${Date.now()}`,
                  codiceRegione: contribuente.codiceRegioneF24 || '06',
                  codiceTributo: '3801',
                  rateazione: '0101',
                  anno: annoCorrente,
                  debito: '',
                  credito: '',
                },
              ])
            }
          >
            <Plus className="h-3 w-3 mr-1" /> Rigo Regioni
          </Button>
        </CardHeader>
        {regioni.length > 0 && (
          <CardContent className="p-0 overflow-x-auto">
            <Table className="min-w-[700px]">
              <TableHeader className="bg-slate-50">
                <TableRow className="text-[11px]">
                  <TableHead className="w-28">Cod. Regione</TableHead>
                  <TableHead className="w-32">Cod. Tributo</TableHead>
                  <TableHead className="w-32">Rateaz. / Mese</TableHead>
                  <TableHead className="w-28">Anno Rif.</TableHead>
                  <TableHead className="text-right w-40">Debito (€)</TableHead>
                  <TableHead className="text-right w-40">Credito (€)</TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {regioni.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="p-1.5">
                      <Input
                        value={r.codiceRegione}
                        onChange={(e) => setRegioni((p) => p.map((x) => (x.id === r.id ? { ...x, codiceRegione: e.target.value } : x)))}
                        maxLength={2}
                        className="h-8 text-xs font-mono"
                      />
                    </TableCell>
                    <TableCell className="p-1.5">
                      <Input
                        value={r.codiceTributo}
                        onChange={(e) => setRegioni((p) => p.map((x) => (x.id === r.id ? { ...x, codiceTributo: e.target.value.toUpperCase() } : x)))}
                        maxLength={4}
                        className="h-8 text-xs font-mono"
                      />
                    </TableCell>
                    <TableCell className="p-1.5">
                      <Input
                        value={r.rateazione}
                        onChange={(e) => setRegioni((p) => p.map((x) => (x.id === r.id ? { ...x, rateazione: e.target.value } : x)))}
                        maxLength={4}
                        className="h-8 text-xs font-mono"
                      />
                    </TableCell>
                    <TableCell className="p-1.5">
                      <Input
                        value={r.anno}
                        onChange={(e) => setRegioni((p) => p.map((x) => (x.id === r.id ? { ...x, anno: e.target.value } : x)))}
                        maxLength={4}
                        className="h-8 text-xs font-mono"
                      />
                    </TableCell>
                    <TableCell className="p-1.5">
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={r.debito}
                        onChange={(e) => setRegioni((p) => p.map((x) => (x.id === r.id ? { ...x, debito: e.target.value } : x)))}
                        placeholder="0.00"
                        className="h-8 text-xs font-mono text-right"
                      />
                    </TableCell>
                    <TableCell className="p-1.5">
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={r.credito}
                        onChange={(e) => setRegioni((p) => p.map((x) => (x.id === r.id ? { ...x, credito: e.target.value } : x)))}
                        placeholder="0.00"
                        className="h-8 text-xs font-mono text-right"
                      />
                    </TableCell>
                    <TableCell className="p-1.5 text-center">
                      <button type="button" onClick={() => setRegioni((p) => p.filter((x) => x.id !== r.id))} className="text-gray-400 hover:text-red-600 p-1">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </TableCell>
                  </TableRow>
                ))}
                <TableRow className="bg-emerald-50/50 text-xs font-bold">
                  <TableCell colSpan={4}>Saldo Sezione Regioni (E − F): {formatEuro(totali.reg.saldo)}</TableCell>
                  <TableCell className="text-right font-mono">{formatEuro(totali.reg.deb)}</TableCell>
                  <TableCell className="text-right font-mono">{formatEuro(totali.reg.cred)}</TableCell>
                  <TableCell />
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        )}
      </Card>

      {/* SEZIONE 4: IMU & TRIBUTI LOCALI (Full-width con Ravv/Acc/Saldo/N.Imm) */}
      <Card className="border shadow-sm overflow-hidden">
        <CardHeader className="py-2.5 px-4 bg-amber-800 text-white flex flex-row items-center justify-between">
          <CardTitle className="text-xs font-bold uppercase tracking-wider">
            Sezione IMU &amp; Altri Tributi Locali (Addizionale Comunale, IMU, TARI)
          </CardTitle>
          <Button
            size="sm"
            variant="secondary"
            className="h-7 text-[11px]"
            onClick={() =>
              setImu((p) => [
                ...p,
                {
                  id: `m-${Date.now()}`,
                  codiceEnte: contribuente.codiceCatastale || '',
                  codiceTributo: '3918',
                  ravv: false,
                  acc: false,
                  saldo: true,
                  numImmobili: '1',
                  anno: annoCorrente,
                  debito: '',
                  credito: '',
                },
              ])
            }
          >
            <Plus className="h-3 w-3 mr-1" /> Rigo IMU / Locali
          </Button>
        </CardHeader>
        {imu.length > 0 && (
          <CardContent className="p-0 overflow-x-auto">
            <Table className="min-w-[820px]">
              <TableHeader className="bg-slate-50">
                <TableRow className="text-[11px]">
                  <TableHead className="w-28">Cod. Ente</TableHead>
                  <TableHead className="w-28">Cod. Tributo</TableHead>
                  <TableHead className="w-40">Opzioni (R / A / S)</TableHead>
                  <TableHead className="w-20">N. Imm.</TableHead>
                  <TableHead className="w-24">Anno</TableHead>
                  <TableHead className="text-right w-36">Debito (€)</TableHead>
                  <TableHead className="text-right w-36">Credito (€)</TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {imu.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="p-1.5">
                      <Input
                        value={r.codiceEnte}
                        onChange={(e) => setImu((p) => p.map((x) => (x.id === r.id ? { ...x, codiceEnte: e.target.value.toUpperCase() } : x)))}
                        placeholder="es. H223"
                        maxLength={4}
                        className="h-8 text-xs font-mono"
                      />
                    </TableCell>
                    <TableCell className="p-1.5">
                      <Input
                        value={r.codiceTributo}
                        onChange={(e) => setImu((p) => p.map((x) => (x.id === r.id ? { ...x, codiceTributo: e.target.value.toUpperCase() } : x)))}
                        maxLength={4}
                        className="h-8 text-xs font-mono"
                      />
                    </TableCell>
                    <TableCell className="p-1.5">
                      <div className="flex items-center gap-2 text-[11px]">
                        <label className="flex items-center gap-1 cursor-pointer">
                          <input type="checkbox" checked={r.ravv} onChange={(e) => setImu((p) => p.map((x) => (x.id === r.id ? { ...x, ravv: e.target.checked } : x)))} />
                          Ravv
                        </label>
                        <label className="flex items-center gap-1 cursor-pointer">
                          <input type="checkbox" checked={r.acc} onChange={(e) => setImu((p) => p.map((x) => (x.id === r.id ? { ...x, acc: e.target.checked } : x)))} />
                          Acc
                        </label>
                        <label className="flex items-center gap-1 cursor-pointer">
                          <input type="checkbox" checked={r.saldo} onChange={(e) => setImu((p) => p.map((x) => (x.id === r.id ? { ...x, saldo: e.target.checked } : x)))} />
                          Sal
                        </label>
                      </div>
                    </TableCell>
                    <TableCell className="p-1.5">
                      <Input
                        value={r.numImmobili}
                        onChange={(e) => setImu((p) => p.map((x) => (x.id === r.id ? { ...x, numImmobili: e.target.value.replace(/\D/g, '') } : x)))}
                        maxLength={3}
                        className="h-8 text-xs font-mono text-center"
                      />
                    </TableCell>
                    <TableCell className="p-1.5">
                      <Input
                        value={r.anno}
                        onChange={(e) => setImu((p) => p.map((x) => (x.id === r.id ? { ...x, anno: e.target.value } : x)))}
                        maxLength={4}
                        className="h-8 text-xs font-mono"
                      />
                    </TableCell>
                    <TableCell className="p-1.5">
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={r.debito}
                        onChange={(e) => setImu((p) => p.map((x) => (x.id === r.id ? { ...x, debito: e.target.value } : x)))}
                        placeholder="0.00"
                        className="h-8 text-xs font-mono text-right"
                      />
                    </TableCell>
                    <TableCell className="p-1.5">
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={r.credito}
                        onChange={(e) => setImu((p) => p.map((x) => (x.id === r.id ? { ...x, credito: e.target.value } : x)))}
                        placeholder="0.00"
                        className="h-8 text-xs font-mono text-right"
                      />
                    </TableCell>
                    <TableCell className="p-1.5 text-center">
                      <button type="button" onClick={() => setImu((p) => p.filter((x) => x.id !== r.id))} className="text-gray-400 hover:text-red-600 p-1">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </TableCell>
                  </TableRow>
                ))}
                <TableRow className="bg-amber-50/50 text-xs font-bold">
                  <TableCell colSpan={5}>Saldo Sezione IMU &amp; Locali (G − H): {formatEuro(totali.im.saldo)}</TableCell>
                  <TableCell className="text-right font-mono">{formatEuro(totali.im.deb)}</TableCell>
                  <TableCell className="text-right font-mono">{formatEuro(totali.im.cred)}</TableCell>
                  <TableCell />
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        )}
      </Card>

      {/* SEZIONE 5: INAIL / ALTRI ENTI PREVIDENZIALI (ora visibile e collegata ad Anagrafica!) */}
      <Card className="border shadow-sm overflow-hidden">
        <CardHeader className="py-2.5 px-4 bg-purple-900 text-white flex flex-row items-center justify-between">
          <CardTitle className="text-xs font-bold uppercase tracking-wider">
            Sezione Altri Enti Previdenziali e Assicurativi (INAIL)
          </CardTitle>
          <Button size="sm" variant="secondary" className="h-7 text-[11px]" onClick={aggiungiRigoInail}>
            <Plus className="h-3 w-3 mr-1" /> Rigo INAIL
          </Button>
        </CardHeader>
        {inail.length > 0 && (
          <CardContent className="p-0 overflow-x-auto">
            <Table className="min-w-[760px]">
              <TableHeader className="bg-slate-50">
                <TableRow className="text-[11px]">
                  <TableHead className="w-32">Cod. Sede (5)</TableHead>
                  <TableHead className="w-40">Cod. Ditta / Posizione</TableHead>
                  <TableHead className="w-32">N. Riferimento</TableHead>
                  <TableHead className="w-24">Causale</TableHead>
                  <TableHead className="text-right w-36">Debito (€)</TableHead>
                  <TableHead className="text-right w-36">Credito (€)</TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {inail.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="p-1.5">
                      <Input
                        value={r.codiceSede}
                        onChange={(e) => setInail((p) => p.map((x) => (x.id === r.id ? { ...x, codiceSede: e.target.value.replace(/\D/g, '').slice(0, 5) } : x)))}
                        placeholder="12345"
                        maxLength={5}
                        className="h-8 text-xs font-mono"
                      />
                    </TableCell>
                    <TableCell className="p-1.5">
                      <Input
                        value={r.posizione}
                        onChange={(e) => setInail((p) => p.map((x) => (x.id === r.id ? { ...x, posizione: e.target.value.replace(/\D/g, '').slice(0, 9) } : x)))}
                        placeholder="12345678"
                        maxLength={9}
                        className="h-8 text-xs font-mono"
                      />
                    </TableCell>
                    <TableCell className="p-1.5">
                      <Input
                        value={r.numeroRif}
                        onChange={(e) => setInail((p) => p.map((x) => (x.id === r.id ? { ...x, numeroRif: e.target.value.slice(0, 6) } : x)))}
                        placeholder="902026"
                        maxLength={6}
                        className="h-8 text-xs font-mono"
                      />
                    </TableCell>
                    <TableCell className="p-1.5">
                      <Input
                        value={r.causale}
                        onChange={(e) => setInail((p) => p.map((x) => (x.id === r.id ? { ...x, causale: e.target.value.toUpperCase().slice(0, 2) } : x)))}
                        placeholder="P"
                        maxLength={2}
                        className="h-8 text-xs font-mono"
                      />
                    </TableCell>
                    <TableCell className="p-1.5">
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={r.debito}
                        onChange={(e) => setInail((p) => p.map((x) => (x.id === r.id ? { ...x, debito: e.target.value } : x)))}
                        placeholder="0.00"
                        className="h-8 text-xs font-mono text-right"
                      />
                    </TableCell>
                    <TableCell className="p-1.5">
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={r.credito}
                        onChange={(e) => setInail((p) => p.map((x) => (x.id === r.id ? { ...x, credito: e.target.value } : x)))}
                        placeholder="0.00"
                        className="h-8 text-xs font-mono text-right"
                      />
                    </TableCell>
                    <TableCell className="p-1.5 text-center">
                      <button type="button" onClick={() => setInail((p) => p.filter((x) => x.id !== r.id))} className="text-gray-400 hover:text-red-600 p-1">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </TableCell>
                  </TableRow>
                ))}
                <TableRow className="bg-purple-50/50 text-xs font-bold">
                  <TableCell colSpan={4}>Saldo Sezione INAIL (I − L): {formatEuro(totali.ina.saldo)}</TableCell>
                  <TableCell className="text-right font-mono">{formatEuro(totali.ina.deb)}</TableCell>
                  <TableCell className="text-right font-mono">{formatEuro(totali.ina.cred)}</TableCell>
                  <TableCell />
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        )}
      </Card>

      {/* SALDO FINALE F24 + ESITO EXPORT 1.900 CARATTERI */}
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
            {ultimoExportInfo && (
              <div className="mt-2 p-2 rounded bg-white border border-emerald-200 text-[11px] text-emerald-900 space-y-0.5">
                <div className="font-semibold flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  Ultimo file esportato: <span className="font-mono">{ultimoExportInfo.nomeFile}</span> — {ultimoExportInfo.numeroRecord} record × 1.900 byte ={' '}
                  {ultimoExportInfo.dimensioneByte.toLocaleString('it-IT')} byte (multiplo 1.900 ✓)
                </div>
                {ultimoExportInfo.sha256 && (
                  <div className="text-[10px] font-mono text-slate-500 break-all">
                    SHA-256: {ultimoExportInfo.sha256}
                  </div>
                )}
              </div>
            )}
          </div>
          <div className="text-2xl font-mono font-extrabold text-blue-900">
            {formatEuro(totali.saldoFinale)}
          </div>
        </CardContent>
      </Card>

      {/* Guida rapida invio Desktop Telematico (Entratel / Fisconline) */}
      <div className="p-3.5 rounded-lg border bg-slate-50 text-xs text-slate-700 space-y-1.5">
        <div className="font-bold text-slate-900 flex items-center gap-1.5">
          <Info className="h-4 w-4 text-blue-600" />
          Procedura invio telematico con Desktop Telematico (Entratel / FileInternet)
        </div>
        <ol className="list-decimal pl-5 space-y-0.5 text-[11px]">
          <li>
            <strong>Controlla:</strong> in Desktop Telematico → <em>Entratel / FileInternet → Documenti → Controlla</em>, seleziona il file <code className="font-mono">.f24</code> esportato (genera <code className="font-mono">.dcm</code> + <code className="font-mono">.dgn</code>).
          </li>
          <li>
            <strong>Autentica:</strong> <em>Documenti → Autentica</em> sul file <code className="font-mono">.dcm</code> con il PIN dell&apos;ambiente di sicurezza (genera il file firmato <code className="font-mono">.ccf</code> o <code className="font-mono">.inv</code>).
          </li>
          <li>
            <strong>Invia e Ricevute:</strong> trasmetti il file firmato sul portale AdE e scarica <em>Ricevuta di presentazione</em> + <em>Quietanza di addebito</em>.
          </li>
        </ol>
      </div>
    </div>
  )
}
