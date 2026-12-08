// src/components/contabilita/CorrispettiviLibroGiornaleTabs.tsx
// Tabellone Mensile Corrispettivi a Scorporo (Art. 24 DPR 633/72 - Sezionale C1)
// e Libro Giornale Cronologico (Art. 2216 c.c. - Ordinaria vs Semplificata)

'use client'

import * as React from 'react'
import { Printer, Save, Calculator, BookOpen, AlertCircle, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useToast } from '@/hooks/use-toast'
import { formatEuro, formatData } from '@/lib/utils'

interface RigaGiorno {
  giorno: number
  lordo22: string
  lordo10: string
  lordo4: string
  esentiArt10: string
  nonImpArt8: string
  forfettario: string
  fattureSuCorrisp: string
  note: string
}

const MESI_IT = [
  'Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno',
  'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre',
]

function giorniNelMese(anno: number, mese: number): number {
  return new Date(anno, mese, 0).getDate()
}

function creaRigheVuote(anno: number, mese: number): RigaGiorno[] {
  const n = giorniNelMese(anno, mese)
  return Array.from({ length: n }, (_, i) => ({
    giorno: i + 1,
    lordo22: '',
    lordo10: '',
    lordo4: '',
    esentiArt10: '',
    nonImpArt8: '',
    forfettario: '',
    fattureSuCorrisp: '',
    note: '',
  }))
}

export function TabelloneCorrispettiviView({
  aziendaId,
  aziendaNome,
  partitaIva,
  codiceAteco,
  regimeContabile,
  annoDefault,
  onSalvato,
}: {
  aziendaId: string
  aziendaNome: string
  partitaIva?: string | null
  codiceAteco?: string | null
  regimeContabile?: string | null
  annoDefault: number
  onSalvato: () => void
}) {
  const { toast } = useToast()
  const [anno, setAnno] = React.useState(annoDefault)
  const [mese, setMese] = React.useState(new Date().getMonth() + 1)
  const [righe, setRighe] = React.useState<RigaGiorno[]>(() => creaRigheVuote(annoDefault, new Date().getMonth() + 1))
  const [salvando, setSalvando] = React.useState(false)

  const isForfettario = (regimeContabile || '').toUpperCase() === 'FORFETTARIO'

  React.useEffect(() => {
    setRighe(creaRigheVuote(anno, mese))
  }, [anno, mese])

  const aggiornaCella = (idx: number, campo: keyof RigaGiorno, val: string) => {
    if (campo !== 'note' && val !== '' && parseFloat(val) < 0) {
      toast({
        title: 'Divieto corrispettivi negativi nel tabellone',
        description:
          'Il tabellone mensile non accetta importi negativi (art. 24 DPR 633/72). Eventuali resi o storni eccedenti vanno registrati in Prima Nota.',
        variant: 'destructive',
      })
      return
    }
    setRighe((prev) => prev.map((r, i) => (i === idx ? { ...r, [campo]: val } : r)))
  }

  // Calcolo totali e scorporo IVA automatico
  const riepilogo = React.useMemo(() => {
    let l22 = 0, l10 = 0, l4 = 0, es10 = 0, ni8 = 0, forf = 0, fattCorr = 0
    for (const r of righe) {
      l22 += parseFloat(r.lordo22) || 0
      l10 += parseFloat(r.lordo10) || 0
      l4 += parseFloat(r.lordo4) || 0
      es10 += parseFloat(r.esentiArt10) || 0
      ni8 += parseFloat(r.nonImpArt8) || 0
      forf += parseFloat(r.forfettario) || 0
      fattCorr += parseFloat(r.fattureSuCorrisp) || 0
    }
    const imp22 = Number((l22 / 1.22).toFixed(2))
    const iva22 = Number((l22 - imp22).toFixed(2))
    const imp10 = Number((l10 / 1.1).toFixed(2))
    const iva10 = Number((l10 - imp10).toFixed(2))
    const imp4 = Number((l4 / 1.04).toFixed(2))
    const iva4 = Number((l4 - imp4).toFixed(2))
    const totaleLordo = Number((l22 + l10 + l4 + es10 + ni8 + forf).toFixed(2))
    const totaleImponibile = Number((imp22 + imp10 + imp4 + es10 + ni8 + forf).toFixed(2))
    const totaleIva = Number((iva22 + iva10 + iva4).toFixed(2))
    return {
      l22, l10, l4, es10, ni8, forf, fattCorr,
      imp22, iva22, imp10, iva10, imp4, iva4,
      totaleLordo, totaleImponibile, totaleIva,
    }
  }, [righe])

  const handleSalvaMese = async () => {
    const righeAttive = righe
      .map((r) => ({
        giorno: r.giorno,
        lordo22: parseFloat(r.lordo22) || 0,
        lordo10: parseFloat(r.lordo10) || 0,
        lordo4: parseFloat(r.lordo4) || 0,
        esentiArt10: parseFloat(r.esentiArt10) || 0,
        nonImpArt8: parseFloat(r.nonImpArt8) || 0,
        forfettario: parseFloat(r.forfettario) || 0,
        fattureSuCorrisp: parseFloat(r.fattureSuCorrisp) || 0,
        note: r.note.trim(),
      }))
      .filter((r) => r.lordo22 + r.lordo10 + r.lordo4 + r.esentiArt10 + r.nonImpArt8 + r.forfettario > 0)

    if (righeAttive.length === 0) {
      toast({ title: 'Inserisci almeno un corrispettivo giornaliero prima di salvare', variant: 'destructive' })
      return
    }

    setSalvando(true)
    try {
      const res = await fetch(`/api/aziende/${aziendaId}/contabilita`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'salva-corrispettivi-mese',
          anno,
          mese,
          righe: righeAttive,
        }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      toast({ title: '✅ Corrispettivi contabilizzati su C1', description: json.messaggio })
      onSalvato()
    } catch (e: any) {
      toast({ title: 'Errore salvataggio corrispettivi', description: e.message, variant: 'destructive' })
    } finally {
      setSalvando(false)
    }
  }

  const stampaCorrispettiviA4 = () => {
    const w = window.open('', '_blank')
    if (!w) return
    const rowsHtml = righe
      .filter((r) => (parseFloat(r.lordo22) || 0) + (parseFloat(r.lordo10) || 0) + (parseFloat(r.lordo4) || 0) + (parseFloat(r.esentiArt10) || 0) + (parseFloat(r.nonImpArt8) || 0) + (parseFloat(r.forfettario) || 0) > 0)
      .map((r) => {
        const tot = (parseFloat(r.lordo22) || 0) + (parseFloat(r.lordo10) || 0) + (parseFloat(r.lordo4) || 0) + (parseFloat(r.esentiArt10) || 0) + (parseFloat(r.nonImpArt8) || 0) + (parseFloat(r.forfettario) || 0)
        return `<tr>
          <td>${String(r.giorno).padStart(2, '0')}/${String(mese).padStart(2, '0')}/${anno}</td>
          <td class="num"><strong>${tot.toFixed(2)}</strong></td>
          <td class="num">${(parseFloat(r.lordo22) || 0).toFixed(2)}</td>
          <td class="num">${(parseFloat(r.lordo10) || 0).toFixed(2)}</td>
          <td class="num">${(parseFloat(r.lordo4) || 0).toFixed(2)}</td>
          <td class="num">${(parseFloat(r.esentiArt10) || 0).toFixed(2)}</td>
          <td class="num">${(parseFloat(r.nonImpArt8) || 0).toFixed(2)}</td>
          <td class="num">${(parseFloat(r.forfettario) || 0).toFixed(2)}</td>
          <td>${r.note || 'RT telematico'}</td>
        </tr>`
      })
      .join('')

    w.document.write(`<!doctype html><html lang="it"><head><meta charset="utf-8" />
      <title>Registro Corrispettivi C1 — ${aziendaNome} (${MESI_IT[mese - 1]} ${anno})</title>
      <style>
        body { font-family: Arial, sans-serif; font-size: 11px; color: #0f172a; margin: 18px; }
        h1 { font-size: 16px; color: #1e3a8a; margin: 0 0 6px 0; }
        h2 { font-size: 13px; margin: 16px 0 6px 0; background: #f1f5f9; padding: 5px 8px; border-left: 4px solid #1d4ed8; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
        th, td { border: 1px solid #cbd5e1; padding: 5px 6px; }
        th { background: #e2e8f0; text-align: left; }
        .num { text-align: right; font-family: monospace; }
        .tot { background: #eef2ff; font-weight: bold; }
      </style></head><body>
      <h1>REGISTRO DEI CORRISPETTIVI A SCORPORO (ART. 24 D.P.R. 633/72) — SEZIONALE C1</h1>
      <p><strong>${aziendaNome}</strong> — P.IVA: ${partitaIva || 'N/D'} — ATECO: ${codiceAteco || 'N/D'} — Periodo: <strong>${MESI_IT[mese - 1]} ${anno}</strong> — Pagina: ${anno}/1</p>
      <table>
        <thead><tr><th>Data</th><th class="num">Tot. Lordo</th><th class="num">Lordo 22%</th><th class="num">Lordo 10%</th><th class="num">Lordo 4%</th><th class="num">Esenti Art.10</th><th class="num">Non Imp. Art.8</th><th class="num">Forf. L.190</th><th>Note / RT</th></tr></thead>
        <tbody>
          ${rowsHtml || '<tr><td colspan="9" style="text-align:center;">Nessun corrispettivo inserito nel mese</td></tr>'}
          <tr class="tot">
            <td>TOTALI MESE</td>
            <td class="num">${riepilogo.totaleLordo.toFixed(2)}</td>
            <td class="num">${riepilogo.l22.toFixed(2)}</td>
            <td class="num">${riepilogo.l10.toFixed(2)}</td>
            <td class="num">${riepilogo.l4.toFixed(2)}</td>
            <td class="num">${riepilogo.es10.toFixed(2)}</td>
            <td class="num">${riepilogo.ni8.toFixed(2)}</td>
            <td class="num">${riepilogo.forf.toFixed(2)}</td>
            <td>Quadrato</td>
          </tr>
        </tbody>
      </table>
      <h2>Quadro di Riepilogo e Scorporo IVA di Fine Mese (Art. 24 D.P.R. 633/72)</h2>
      <table>
        <thead><tr><th>Aliquota / Titolo</th><th class="num">Lordo Incassato (€)</th><th class="num">Imponibile Netto (€)</th><th class="num">IVA a Debito (€)</th></tr></thead>
        <tbody>
          <tr><td>Aliquota Ordinaria 22% (÷ 1,22)</td><td class="num">${riepilogo.l22.toFixed(2)}</td><td class="num">${riepilogo.imp22.toFixed(2)}</td><td class="num">${riepilogo.iva22.toFixed(2)}</td></tr>
          <tr><td>Aliquota Ridotta 10% (÷ 1,10)</td><td class="num">${riepilogo.l10.toFixed(2)}</td><td class="num">${riepilogo.imp10.toFixed(2)}</td><td class="num">${riepilogo.iva10.toFixed(2)}</td></tr>
          <tr><td>Aliquota Minima 4% (÷ 1,04)</td><td class="num">${riepilogo.l4.toFixed(2)}</td><td class="num">${riepilogo.imp4.toFixed(2)}</td><td class="num">${riepilogo.iva4.toFixed(2)}</td></tr>
          <tr><td>Operazioni Esenti Art. 10 (N4)</td><td class="num">${riepilogo.es10.toFixed(2)}</td><td class="num">${riepilogo.es10.toFixed(2)}</td><td class="num">0.00</td></tr>
          <tr><td>Operazioni Non Imponibili Art. 8 (N3.1)</td><td class="num">${riepilogo.ni8.toFixed(2)}</td><td class="num">${riepilogo.ni8.toFixed(2)}</td><td class="num">0.00</td></tr>
          <tr><td>Regime Forfettario L. 190/2014 (N2.2)</td><td class="num">${riepilogo.forf.toFixed(2)}</td><td class="num">${riepilogo.forf.toFixed(2)}</td><td class="num">0.00</td></tr>
          <tr class="tot"><td>TOTALE GENERALE (confluisce in LIPE VP2 / VP4)</td><td class="num">${riepilogo.totaleLordo.toFixed(2)}</td><td class="num">${riepilogo.totaleImponibile.toFixed(2)}</td><td class="num">${riepilogo.totaleIva.toFixed(2)}</td></tr>
        </tbody>
      </table>
      <script>window.print();</script>
    </body></html>`)
    w.document.close()
  }

  return (
    <Card className="border shadow-sm">
      <CardHeader className="pb-3 border-b bg-emerald-50/40">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base flex items-center gap-2 text-emerald-950">
              <Calculator className="h-5 w-5 text-emerald-600" />
              Tabellone Mensile Corrispettivi a Scorporo (Registro C1 — Art. 24 DPR 633/72)
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">
              Inserisci i corrispettivi lordi giornalieri per aliquota: lo scorporo IVA (÷1,22 / ÷1,10 / ÷1,04) e il raccordo LIPE (VP2/VP4) sono automatici.
              {isForfettario && ' Regime Forfettario attivo: utilizzare la colonna Forf. L.190 (imposta 0%, Quadro LM22).'}
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select value={String(mese)} onValueChange={(v) => setMese(parseInt(v, 10))}>
              <SelectTrigger className="h-8 w-32 text-xs bg-white font-semibold">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MESI_IT.map((m, idx) => (
                  <SelectItem key={m} value={String(idx + 1)}>{m}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={String(anno)} onValueChange={(v) => setAnno(parseInt(v, 10))}>
              <SelectTrigger className="h-8 w-24 text-xs bg-white font-bold">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[annoDefault - 1, annoDefault, annoDefault + 1].map((y) => (
                  <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button size="sm" variant="outline" onClick={stampaCorrispettiviA4} className="h-8 text-xs">
              <Printer className="h-3.5 w-3.5 mr-1" /> Stampa C1 (A4)
            </Button>
            <Button size="sm" onClick={handleSalvaMese} disabled={salvando} className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white">
              <Save className="h-3.5 w-3.5 mr-1" /> {salvando ? 'Salvataggio...' : 'Contabilizza su C1'}
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4 space-y-4">
        {/* Riepilogo Scorporo Live */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-2.5 rounded-lg bg-slate-50 border">
            <div className="text-[10px] text-gray-500 uppercase font-semibold">Totale Lordo Mese</div>
            <div className="text-base font-bold text-gray-900">{formatEuro(riepilogo.totaleLordo)}</div>
          </div>
          <div className="p-2.5 rounded-lg bg-blue-50 border border-blue-200">
            <div className="text-[10px] text-blue-700 uppercase font-semibold">Imponibile Netto (VP2)</div>
            <div className="text-base font-bold text-blue-900">{formatEuro(riepilogo.totaleImponibile)}</div>
          </div>
          <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200">
            <div className="text-[10px] text-rose-700 uppercase font-semibold">IVA Scorporata (VP4)</div>
            <div className="text-base font-bold text-rose-700">{formatEuro(riepilogo.totaleIva)}</div>
          </div>
          <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-900">
            <div>22%: IVA {formatEuro(riepilogo.iva22)}</div>
            <div>10%: IVA {formatEuro(riepilogo.iva10)} | 4%: {formatEuro(riepilogo.iva4)}</div>
          </div>
        </div>

        {/* Griglia Giorni 1..31 */}
        <div className="overflow-x-auto max-h-[420px] overflow-y-auto border rounded-lg">
          <Table>
            <TableHeader className="sticky top-0 bg-gray-100 z-10">
              <TableRow className="text-[11px]">
                <TableHead className="w-16">Giorno</TableHead>
                <TableHead>Lordo 22%</TableHead>
                <TableHead>Lordo 10%</TableHead>
                <TableHead>Lordo 4%</TableHead>
                <TableHead>Esenti Art.10</TableHead>
                <TableHead>Non Imp. Art.8</TableHead>
                <TableHead>Forf. L.190</TableHead>
                <TableHead className="text-right">Totale</TableHead>
                <TableHead>Note / RT</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {righe.map((r, idx) => {
                const totG =
                  (parseFloat(r.lordo22) || 0) +
                  (parseFloat(r.lordo10) || 0) +
                  (parseFloat(r.lordo4) || 0) +
                  (parseFloat(r.esentiArt10) || 0) +
                  (parseFloat(r.nonImpArt8) || 0) +
                  (parseFloat(r.forfettario) || 0)
                return (
                  <TableRow key={r.giorno} className={totG > 0 ? 'bg-emerald-50/30' : ''}>
                    <TableCell className="font-mono font-bold text-xs py-1">
                      {String(r.giorno).padStart(2, '0')}/{String(mese).padStart(2, '0')}
                    </TableCell>
                    {(['lordo22', 'lordo10', 'lordo4', 'esentiArt10', 'nonImpArt8', 'forfettario'] as const).map((campo) => (
                      <TableCell key={campo} className="p-1">
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={r[campo]}
                          onChange={(e) => aggiornaCella(idx, campo, e.target.value)}
                          placeholder="0.00"
                          className="h-7 text-xs font-mono text-right bg-white px-1.5"
                        />
                      </TableCell>
                    ))}
                    <TableCell className="text-right font-mono font-semibold text-xs py-1 whitespace-nowrap">
                      {totG > 0 ? formatEuro(totG) : '—'}
                    </TableCell>
                    <TableCell className="p-1">
                      <Input
                        value={r.note}
                        onChange={(e) => aggiornaCella(idx, 'note', e.target.value)}
                        placeholder="RT 01..."
                        className="h-7 text-xs bg-white px-1.5"
                      />
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}

export function LibroGiornaleView({
  aziendaNome,
  partitaIva,
  regimeContabile,
  anno,
  scritture,
}: {
  aziendaNome: string
  partitaIva?: string | null
  regimeContabile?: string | null
  anno: string
  scritture: any[]
}) {
  const isOrdinario = (regimeContabile || '').toUpperCase() === 'ORDINARIO'
  const totDare = scritture.reduce((s, e) => s + Number(e.importoDare || 0), 0)
  const totAvere = scritture.reduce((s, e) => s + Number(e.importoAvere || 0), 0)

  const stampaLibroGiornaleA4 = () => {
    const w = window.open('', '_blank')
    if (!w) return
    const rows = scritture
      .map(
        (e, i) => `<tr>
        <td class="num">${i + 1}</td>
        <td>${formatData(e.dataRegistrazione)}</td>
        <td style="font-family:monospace;">${e.registroCodice || 'GEN'}/${e.protocollo || '—'}</td>
        <td>${e.causaleCodice || '—'}</td>
        <td>${e.descrizione}${e.anagraficaSoggetto ? ` <span style="color:#475569;">(${e.anagraficaSoggetto})</span>` : ''}</td>
        <td>${e.contoDareCodice ? `${e.contoDareCodice} ` : ''}${e.contoDareNome || '—'}</td>
        <td>${e.contoAvereCodice ? `${e.contoAvereCodice} ` : ''}${e.contoAvereNome || '—'}</td>
        <td class="num">${Number(e.importoDare || 0).toFixed(2)}</td>
        <td class="num">${Number(e.importoAvere || 0).toFixed(2)}</td>
      </tr>`
      )
      .join('')

    w.document.write(`<!doctype html><html lang="it"><head><meta charset="utf-8" />
      <title>Libro Giornale ${anno} — ${aziendaNome}</title>
      <style>
        body { font-family: Arial, sans-serif; font-size: 10.5px; color: #0f172a; margin: 16px; }
        h1 { font-size: 15px; color: #1e3a8a; margin: 0 0 6px 0; }
        table { width: 100%; border-collapse: collapse; }
        th, td { border: 1px solid #cbd5e1; padding: 4px 6px; vertical-align: top; }
        th { background: #e2e8f0; text-align: left; }
        .num { text-align: right; font-family: monospace; white-space: nowrap; }
        .tot { background: #eef2ff; font-weight: bold; }
      </style></head><body>
      <h1>LIBRO GIORNALE CRONOLOGICO (ART. 2216 C.C.) — ESERCIZIO ${anno}</h1>
      <p><strong>${aziendaNome}</strong> — P.IVA: ${partitaIva || 'N/D'} — Regime: <strong>${regimeContabile || 'N/D'}</strong> — Pagina: ${anno}/1</p>
      <table>
        <thead><tr><th>N.</th><th>Data</th><th>Reg/Prot</th><th>Causale</th><th>Descrizione &amp; Soggetto</th><th>Conto Dare</th><th>Conto Avere</th><th class="num">Dare (€)</th><th class="num">Avere (€)</th></tr></thead>
        <tbody>
          ${rows || '<tr><td colspan="9" style="text-align:center;">Nessuna scrittura registrata nell\'esercizio</td></tr>'}
          <tr class="tot"><td colspan="7">TOTALI PROGRESSIVI LIBRO GIORNALE ${anno} (${scritture.length} registrazioni)</td><td class="num">${totDare.toFixed(2)}</td><td class="num">${totAvere.toFixed(2)}</td></tr>
        </tbody>
      </table>
      <script>window.print();</script>
    </body></html>`)
    w.document.close()
  }

  return (
    <Card className="border shadow-sm">
      <CardHeader className="pb-3 border-b bg-slate-50">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base flex items-center gap-2 text-slate-900">
              <BookOpen className="h-5 w-5 text-blue-600" />
              Libro Giornale Cronologico — Esercizio {anno}
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">
              Tutte le registrazioni IVA e NO IVA (banche, paghe, F24, assestamenti) in ordine cronologico progressivo.
            </CardDescription>
          </div>
          <Button size="sm" variant="outline" onClick={stampaLibroGiornaleA4} className="h-8 text-xs">
            <Printer className="h-3.5 w-3.5 mr-1" /> Stampa Libro Giornale (A4)
          </Button>
        </div>

        <div className={`mt-2 p-2.5 rounded-lg text-xs flex items-center gap-2 border ${isOrdinario ? 'bg-emerald-50 border-emerald-200 text-emerald-950' : 'bg-blue-50 border-blue-200 text-blue-950'}`}>
          {isOrdinario ? (
            <>
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              <span><strong>Regime Ordinario (art. 2216 c.c.):</strong> il Libro Giornale è registro contabile obbligatorio. Le scritture NO IVA (banche, paghe, F24, giroconti) confluiscono qui senza protocollo IVA.</span>
            </>
          ) : (
            <>
              <AlertCircle className="h-4 w-4 text-blue-600 shrink-0" />
              <span><strong>Regime {regimeContabile || 'Semplificato'} (art. 18 DPR 600/73):</strong> il Libro Giornale non è obbligatorio (fanno fede i Registri IVA). Questa vista ti offre comunque il riepilogo cronologico completo dell&apos;esercizio.</span>
            </>
          )}
        </div>
      </CardHeader>

      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50 text-[11px]">
                <TableHead className="w-12">N.</TableHead>
                <TableHead>Data</TableHead>
                <TableHead>Reg/Prot</TableHead>
                <TableHead>Causale</TableHead>
                <TableHead>Descrizione &amp; Soggetto</TableHead>
                <TableHead>Conto Dare</TableHead>
                <TableHead>Conto Avere</TableHead>
                <TableHead className="text-right">Dare (€)</TableHead>
                <TableHead className="text-right">Avere (€)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {scritture.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8 text-xs text-gray-500">
                    Nessuna scrittura contabile presente per l&apos;esercizio {anno}.
                  </TableCell>
                </TableRow>
              ) : (
                scritture.map((e, idx) => (
                  <TableRow key={e.id} className="text-xs hover:bg-gray-50/60">
                    <TableCell className="font-mono text-gray-500">{idx + 1}</TableCell>
                    <TableCell className="whitespace-nowrap">{formatData(e.dataRegistrazione)}</TableCell>
                    <TableCell className="font-mono text-[11px]">
                      <Badge variant="outline" className="text-[10px]">
                        {e.registroCodice || 'GEN'}/{e.protocollo ?? '—'}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-[10px] text-indigo-700">{e.causaleCodice || '—'}</TableCell>
                    <TableCell className="max-w-xs truncate">
                      <span className="font-medium text-gray-900">{e.descrizione}</span>
                      {e.anagraficaSoggetto && (
                        <span className="block text-[10px] text-gray-500">{e.anagraficaSoggetto}</span>
                      )}
                    </TableCell>
                    <TableCell className="text-[11px] text-gray-700">
                      {e.contoDareCodice ? <span className="font-mono mr-1">{e.contoDareCodice}</span> : null}
                      {e.contoDareNome || '—'}
                    </TableCell>
                    <TableCell className="text-[11px] text-gray-700">
                      {e.contoAvereCodice ? <span className="font-mono mr-1">{e.contoAvereCodice}</span> : null}
                      {e.contoAvereNome || '—'}
                    </TableCell>
                    <TableCell className="text-right font-mono font-semibold">{formatEuro(e.importoDare)}</TableCell>
                    <TableCell className="text-right font-mono font-semibold">{formatEuro(e.importoAvere)}</TableCell>
                  </TableRow>
                ))
              )}
              {scritture.length > 0 && (
                <TableRow className="bg-blue-50/70 font-bold text-xs">
                  <TableCell colSpan={7}>TOTALI PROGRESSIVI ESERCIZIO {anno}</TableCell>
                  <TableCell className="text-right font-mono text-blue-900">{formatEuro(totDare)}</TableCell>
                  <TableCell className="text-right font-mono text-blue-900">{formatEuro(totAvere)}</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}
