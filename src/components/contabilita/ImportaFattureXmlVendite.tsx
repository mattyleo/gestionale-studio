// src/components/contabilita/ImportaFattureXmlVendite.tsx
// Importazione Fatture Emesse da XML/P7M (Agenzia delle Entrate / Aruba) con vista Split-Screen:
// Sinistra = Elenco Fatture XML importate | Destra = Schermata anteprima leggibile + Tasto 1-clic "Registra e Contabilizza"
// Include vista "Anagrafica Clienti della Ditta" popolata automaticamente dagli XML.

'use client'

import * as React from 'react'
import {
  Upload,
  FileCode2,
  CheckCircle2,
  Clock,
  Users,
  Check,
  Trash2,
  RefreshCw,
  Building2,
  FileText,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useToast } from '@/hooks/use-toast'
import { formatEuro, formatData } from '@/lib/utils'

export function ImportaFattureXmlVendite({
  aziendaId,
  aziendaNome,
  onContabilizzato,
}: {
  aziendaId: string
  aziendaNome: string
  onContabilizzato: () => void
}) {
  const { toast } = useToast()
  const fileInputRef = React.useRef<HTMLInputElement | null>(null)

  const [vista, setVista] = React.useState<'FATTURE' | 'CLIENTI'>('FATTURE')
  const [filtroStato, setFiltroStato] = React.useState<'TUTTE' | 'DA_CONTABILIZZARE' | 'CONTABILIZZATA'>('TUTTE')
  const [loading, setLoading] = React.useState(false)
  const [caricandoFile, setCaricandoFile] = React.useState(false)
  const [contabilizzandoId, setContabilizzandoId] = React.useState<string | null>(null)
  const [contabilizzandoTutte, setContabilizzandoTutte] = React.useState(false)

  const [fatture, setFatture] = React.useState<any[]>([])
  const [clienti, setClienti] = React.useState<any[]>([])
  const [stats, setStats] = React.useState({ totale: 0, daContabilizzare: 0, contabilizzate: 0, totaleClientiAnagrafica: 0 })
  const [selezionataId, setSelezionataId] = React.useState<string | null>(null)

  const caricaDati = React.useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/aziende/${aziendaId}/contabilita/importa-xml?direzione=VENDITA&t=${Date.now()}`, {
        cache: 'no-store',
      })
      const json = await res.json()
      if (res.ok) {
        const list = json.fatture || []
        setFatture(list)
        setClienti(json.controparti || [])
        setStats(json.statistiche || { totale: 0, daContabilizzare: 0, contabilizzate: 0, totaleClientiAnagrafica: 0 })
        setSelezionataId((prev) => (prev && list.some((x: any) => x.id === prev) ? prev : list[0]?.id || null))
      }
    } finally {
      setLoading(false)
    }
  }, [aziendaId])

  React.useEffect(() => {
    caricaDati()
  }, [caricaDati])

  const handleUploadFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return
    setCaricandoFile(true)
    try {
      const fd = new FormData()
      fd.append('direzione', 'VENDITA')
      for (let i = 0; i < fileList.length; i++) {
        fd.append('files', fileList[i])
      }
      const res = await fetch(`/api/aziende/${aziendaId}/contabilita/importa-xml`, {
        method: 'POST',
        body: fd,
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)

      toast({
        title: `✅ Importazione XML completata (${json.importate} nuove)`,
        description: json.messaggio,
      })
      if (json.errori?.length > 0) {
        toast({
          title: `Alcuni file non sono stati importati (${json.errori.length})`,
          description: json.errori.slice(0, 2).join(' | '),
          variant: 'destructive',
        })
      }
      await caricaDati()
    } catch (e: any) {
      toast({ title: 'Errore importazione XML', description: e.message, variant: 'destructive' })
    } finally {
      setCaricandoFile(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleContabilizzaSingola = async (xmlId: string) => {
    setContabilizzandoId(xmlId)
    try {
      const res = await fetch(`/api/aziende/${aziendaId}/contabilita/importa-xml`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'contabilizza', direzione: 'VENDITA', xmlId }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      toast({ title: '✅ Fattura registrata in contabilità', description: json.messaggio })
      await caricaDati()
      onContabilizzato()
    } catch (e: any) {
      toast({ title: 'Errore contabilizzazione', description: e.message, variant: 'destructive' })
    } finally {
      setContabilizzandoId(null)
    }
  }

  const handleContabilizzaTutte = async () => {
    setContabilizzandoTutte(true)
    try {
      const res = await fetch(`/api/aziende/${aziendaId}/contabilita/importa-xml`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'contabilizza-tutte', direzione: 'VENDITA' }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      toast({ title: '✅ Contabilizzazione massiva completata', description: json.messaggio })
      await caricaDati()
      onContabilizzato()
    } catch (e: any) {
      toast({ title: 'Errore contabilizzazione massiva', description: e.message, variant: 'destructive' })
    } finally {
      setContabilizzandoTutte(false)
    }
  }

  const handleEliminaXml = async (xmlId: string) => {
    try {
      const res = await fetch(`/api/aziende/${aziendaId}/contabilita/importa-xml?xmlId=${xmlId}`, {
        method: 'DELETE',
      })
      if (res.ok) {
        toast({ title: 'Fattura XML rimossa dalla coda' })
        await caricaDati()
      }
    } catch {
      // ignore
    }
  }

  const fattureFiltrate = fatture.filter((f) => filtroStato === 'TUTTE' || f.stato === filtroStato)
  const selezionata = fatture.find((f) => f.id === selezionataId) || fattureFiltrate[0] || null

  return (
    <div className="space-y-4">
      {/* Barra Azioni Principali */}
      <Card className="border-2 border-blue-200 bg-blue-50/40 shadow-sm">
        <CardContent className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-blue-950 flex items-center gap-2">
              <FileCode2 className="h-5 w-5 text-blue-600" />
              Fatture Emesse da XML / P7M — {aziendaNome}
            </h3>
            <p className="text-xs text-blue-900/80 mt-0.5">
              Carica i file XML scaricati da Agenzia delle Entrate o Aruba: il gestionale crea automaticamente l&apos;<strong>Anagrafica Clienti della ditta</strong>, mostra l&apos;anteprima leggibile a destra e contabilizza con un clic.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".xml,.p7m"
              multiple
              className="hidden"
              onChange={(e) => handleUploadFiles(e.target.files)}
            />
            <Button
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={caricandoFile}
              className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm"
            >
              <Upload className="h-4 w-4 mr-1.5" />
              {caricandoFile ? 'Importazione XML...' : 'Carica Fatture XML / P7M'}
            </Button>

            {stats.daContabilizzare > 0 && (
              <Button
                size="sm"
                onClick={handleContabilizzaTutte}
                disabled={contabilizzandoTutte}
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm"
              >
                <Check className="h-4 w-4 mr-1" />
                {contabilizzandoTutte
                  ? 'Registrazione...'
                  : `Contabilizza Tutte (${stats.daContabilizzare})`}
              </Button>
            )}

            <Button size="sm" variant="outline" onClick={caricaDati} className="text-xs bg-white">
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Switcher Vista: Elenco Fatture XML vs Anagrafica Clienti della Ditta */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant={vista === 'FATTURE' ? 'default' : 'outline'}
            onClick={() => setVista('FATTURE')}
            className="text-xs h-8"
          >
            <FileText className="h-3.5 w-3.5 mr-1.5" />
            Elenco Fatture XML ({stats.totale})
          </Button>
          <Button
            size="sm"
            variant={vista === 'CLIENTI' ? 'default' : 'outline'}
            onClick={() => setVista('CLIENTI')}
            className="text-xs h-8"
          >
            <Users className="h-3.5 w-3.5 mr-1.5" />
            Anagrafica Clienti Ditta ({stats.totaleClientiAnagrafica})
          </Button>
        </div>

        {vista === 'FATTURE' && (
          <div className="flex items-center gap-1.5 text-xs">
            {(
              [
                ['TUTTE', `Tutte (${stats.totale})`],
                ['DA_CONTABILIZZARE', `Da registrare (${stats.daContabilizzare})`],
                ['CONTABILIZZATA', `Contabilizzate (${stats.contabilizzate})`],
              ] as const
            ).map(([st, lbl]) => (
              <button
                key={st}
                type="button"
                onClick={() => setFiltroStato(st)}
                className={`px-2.5 py-1 rounded-full border text-[11px] font-medium transition-colors ${
                  filtroStato === st
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ═══ VISTA 1: SPLIT-SCREEN ELENCO FATTURE (SX) + ANTEPRIMA SCHERMATA (DX) ═══ */}
      {vista === 'FATTURE' ? (
        fatture.length === 0 ? (
          <Card className="border-dashed border-2 border-slate-300 bg-slate-50/60">
            <CardContent className="py-14 text-center space-y-3">
              <FileCode2 className="h-12 w-12 text-blue-400 mx-auto" />
              <div className="font-semibold text-slate-800">Nessuna fattura XML emessa ancora caricata</div>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Clicca sul pulsante qui sotto per selezionare uno o più file <code>.xml</code> o <code>.xml.p7m</code> scaricati dall&apos;Agenzia delle Entrate o da Aruba.
              </p>
              <Button size="sm" onClick={() => fileInputRef.current?.click()} className="bg-blue-600 hover:bg-blue-700 text-white text-xs">
                <Upload className="h-4 w-4 mr-1.5" /> Carica i primi file XML / P7M
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* COLONNA SINISTRA: ELENCO FATTURE IMPORTATE */}
            <div className="lg:col-span-5 bg-white border rounded-xl shadow-sm overflow-hidden">
              <div className="px-3 py-2 bg-slate-100 border-b text-[11px] font-bold text-slate-700 uppercase flex items-center justify-between">
                <span>Fatture Emesse Importate ({fattureFiltrate.length})</span>
                <span>Clicca per aprire →</span>
              </div>
              <div className="divide-y max-h-[620px] overflow-y-auto">
                {fattureFiltrate.map((f) => {
                  const isSel = selezionata?.id === f.id
                  const isNC = f.tipoDocumento === 'TD04' || f.tipoDocumento === 'TD08'
                  const isBook = f.stato === 'CONTABILIZZATA'
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setSelezionataId(f.id)}
                      className={`w-full text-left p-3 transition-colors hover:bg-blue-50/60 ${
                        isSel ? 'bg-blue-50 border-l-4 border-l-blue-600' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-mono font-bold text-xs text-slate-900">
                              N. {f.numeroDocumento}
                            </span>
                            <span className="text-[11px] text-slate-500">del {formatData(f.dataDocumento)}</span>
                            {isNC && (
                              <Badge className="bg-rose-100 text-rose-800 text-[9px] px-1 py-0">
                                NC {f.tipoDocumento}
                              </Badge>
                            )}
                          </div>
                          <div className="text-xs font-semibold text-slate-800 truncate mt-0.5">
                            {f.controparteNome}
                          </div>
                          <div className="text-[10px] text-slate-500 font-mono">
                            {f.controparte?.contoContabileCodice ? `${f.controparte.contoContabileCodice} • ` : ''}
                            {f.contropartePiva ? `P.IVA ${f.contropartePiva}` : f.controparteCf || ''}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-mono font-bold text-xs text-slate-900">
                            {formatEuro(f.totaleDocumento)}
                          </div>
                          {isBook ? (
                            <Badge className="bg-emerald-100 text-emerald-800 border border-emerald-200 text-[9px] mt-1">
                              ✓ {f.registroAssegnato}/{f.protocolloAssegnato}
                            </Badge>
                          ) : (
                            <Badge className="bg-amber-100 text-amber-800 border border-amber-200 text-[9px] mt-1">
                              <Clock className="h-2.5 w-2.5 mr-0.5" /> Da registrare
                            </Badge>
                          )}
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* COLONNA DESTRA: SCHERMATA ANTEPRIMA LEGGIBILE FATTURA XML + BOTTONE REGISTRAZIONE */}
            <div className="lg:col-span-7 bg-white border-2 border-slate-200 rounded-xl shadow-sm overflow-hidden">
              {selezionata ? (
                <div className="divide-y">
                  {/* Intestazione Fattura + Azione 1-clic */}
                  <div className="p-4 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge className={selezionata.tipoDocumento === 'TD04' ? 'bg-rose-600 text-white' : 'bg-blue-700 text-white'}>
                          {selezionata.tipoDocumento} — {selezionata.tipoDocumento === 'TD04' ? 'Nota di Credito' : 'Fattura Emessa'}
                        </Badge>
                        <span className="font-mono font-bold text-base text-slate-900">
                          N. {selezionata.numeroDocumento}
                        </span>
                        <span className="text-xs text-slate-500">del {formatData(selezionata.dataDocumento)}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono mt-0.5">File: {selezionata.nomeFile}</div>
                    </div>

                    <div className="flex items-center gap-2">
                      {selezionata.stato === 'CONTABILIZZATA' ? (
                        <Badge className="bg-emerald-100 text-emerald-900 border border-emerald-300 px-3 py-1.5 text-xs font-bold">
                          <CheckCircle2 className="h-4 w-4 mr-1.5 text-emerald-600" />
                          Contabilizzata ({selezionata.registroAssegnato}/{selezionata.protocolloAssegnato})
                        </Badge>
                      ) : (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleEliminaXml(selezionata.id)}
                            className="h-9 text-xs text-red-600 border-red-200 hover:bg-red-50"
                            title="Rimuovi dalla coda"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => handleContabilizzaSingola(selezionata.id)}
                            disabled={contabilizzandoId === selezionata.id}
                            className="h-9 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm"
                          >
                            <Check className="h-4 w-4 mr-1.5" />
                            {contabilizzandoId === selezionata.id
                              ? 'Registrazione...'
                              : 'Registra e Contabilizza'}
                          </Button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Cedente & Cessionario (Anagrafica Cliente auto-creata) */}
                  <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-lg bg-slate-50 border">
                      <div className="text-[10px] font-bold text-slate-400 uppercase">Cedente / Emittente</div>
                      <div className="font-bold text-slate-900 mt-0.5">
                        {selezionata.datiCedente?.denominazione || aziendaNome}
                      </div>
                      <div className="font-mono text-[11px] text-slate-600 mt-0.5">
                        {selezionata.datiCedente?.partitaIva ? `P.IVA: ${selezionata.datiCedente.partitaIva}` : ''}
                        {selezionata.datiCedente?.codiceFiscale ? ` • CF: ${selezionata.datiCedente.codiceFiscale}` : ''}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {[selezionata.datiCedente?.indirizzo, selezionata.datiCedente?.cap, selezionata.datiCedente?.comune, selezionata.datiCedente?.provincia].filter(Boolean).join(' ')}
                      </div>
                    </div>

                    <div className="p-3 rounded-lg bg-blue-50/50 border border-blue-200">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-blue-700 uppercase">Cessionario / Cliente</span>
                        {selezionata.controparte?.contoContabileCodice && (
                          <Badge className="bg-blue-700 text-white text-[9px] font-mono">
                            Anagrafica {selezionata.controparte.contoContabileCodice}
                          </Badge>
                        )}
                      </div>
                      <div className="font-bold text-slate-900 mt-0.5">{selezionata.controparteNome}</div>
                      <div className="font-mono text-[11px] text-slate-700 mt-0.5">
                        {selezionata.contropartePiva ? `P.IVA: ${selezionata.contropartePiva}` : ''}
                        {selezionata.controparteCf ? ` • CF: ${selezionata.controparteCf}` : ''}
                      </div>
                      <div className="text-[11px] text-slate-600 mt-0.5">
                        {[selezionata.datiCessionario?.indirizzo, selezionata.datiCessionario?.cap, selezionata.datiCessionario?.comune, selezionata.datiCessionario?.provincia].filter(Boolean).join(' ')}
                      </div>
                      {(selezionata.datiCessionario?.codiceSdi || selezionata.datiCessionario?.pec) && (
                        <div className="text-[10px] font-mono text-blue-800 mt-1">
                          SDI: {selezionata.datiCessionario?.codiceSdi || '—'} {selezionata.datiCessionario?.pec ? `• PEC: ${selezionata.datiCessionario.pec}` : ''}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Dettaglio Righe Prestazioni / Beni */}
                  <div className="p-4 space-y-2">
                    <div className="text-[11px] font-bold text-slate-600 uppercase">Dettaglio Righe Documento</div>
                    <div className="border rounded-lg overflow-hidden">
                      <Table>
                        <TableHeader className="bg-slate-50">
                          <TableRow className="text-[10px] uppercase">
                            <TableHead className="w-10">#</TableHead>
                            <TableHead>Descrizione</TableHead>
                            <TableHead className="text-right">Q.tà</TableHead>
                            <TableHead className="text-right">Prezzo</TableHead>
                            <TableHead className="text-center">IVA</TableHead>
                            <TableHead className="text-right">Totale</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {(Array.isArray(selezionata.righeDettaglio) ? selezionata.righeDettaglio : []).map((r: any, i: number) => (
                            <TableRow key={i} className="text-xs">
                              <TableCell className="font-mono text-slate-400">{r.numeroLinea || i + 1}</TableCell>
                              <TableCell className="text-slate-800">{r.descrizione}</TableCell>
                              <TableCell className="text-right font-mono">{r.quantita}</TableCell>
                              <TableCell className="text-right font-mono">{formatEuro(r.prezzoUnitario)}</TableCell>
                              <TableCell className="text-center font-mono text-[11px]">
                                {r.aliquotaIva}%{r.natura ? ` (${r.natura})` : ''}
                              </TableCell>
                              <TableCell className="text-right font-mono font-semibold">{formatEuro(r.prezzoTotale)}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </div>

                  {/* Castelletto IVA & Totali */}
                  <div className="p-4 bg-slate-50/70 space-y-2">
                    <div className="text-[11px] font-bold text-slate-600 uppercase">Castelletto IVA &amp; Riepilogo</div>
                    <div className="border rounded-lg bg-white overflow-hidden">
                      <Table>
                        <TableHeader className="bg-slate-50">
                          <TableRow className="text-[10px] uppercase">
                            <TableHead>Aliquota</TableHead>
                            <TableHead>Natura / Esig.</TableHead>
                            <TableHead className="text-right">Imponibile</TableHead>
                            <TableHead className="text-right">Imposta IVA</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {(Array.isArray(selezionata.castellettoIva) ? selezionata.castellettoIva : []).map((c: any, i: number) => (
                            <TableRow key={i} className="text-xs">
                              <TableCell className="font-mono font-bold">{c.aliquota}%</TableCell>
                              <TableCell className="text-[11px] text-slate-600">
                                {c.natura || 'Imponibile'} {c.esigibilita ? `(Esig. ${c.esigibilita})` : ''}
                              </TableCell>
                              <TableCell className="text-right font-mono">{formatEuro(c.imponibile)}</TableCell>
                              <TableCell className="text-right font-mono text-blue-700 font-semibold">{formatEuro(c.imposta)}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs">
                      <div className="flex flex-wrap gap-3 text-slate-600">
                        <span>Imponibile: <strong>{formatEuro(selezionata.imponibile)}</strong></span>
                        <span>IVA: <strong>{formatEuro(selezionata.impostaIva)}</strong></span>
                        {Number(selezionata.ritenutaImporto || 0) > 0 && (
                          <span className="text-amber-800">Ritenuta: <strong>{formatEuro(selezionata.ritenutaImporto)}</strong></span>
                        )}
                        {Number(selezionata.bolloImporto || 0) > 0 && (
                          <span>Bollo: <strong>{formatEuro(selezionata.bolloImporto)}</strong></span>
                        )}
                      </div>
                      <div className="text-base font-mono font-extrabold text-blue-900">
                        TOTALE: {formatEuro(selezionata.totaleDocumento)}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-10 text-center text-xs text-slate-400">
                  Seleziona una fattura XML dall&apos;elenco a sinistra per visualizzarne l&apos;anteprima e contabilizzarla.
                </div>
              )}
            </div>
          </div>
        )
      ) : (
        /* ═══ VISTA 2: ANAGRAFICA CLIENTI DELLA DITTA (AUTO-CREATA DAGLI XML) ═══ */
        <Card className="border shadow-sm">
          <CardContent className="p-0">
            <div className="px-4 py-3 bg-blue-50/50 border-b flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-blue-700" />
                <span className="text-xs font-bold text-blue-950">
                  Anagrafica Clienti di {aziendaNome} (creata automaticamente dagli XML importati)
                </span>
              </div>
              <Badge variant="secondary" className="text-[11px]">{clienti.length} clienti in rubrica</Badge>
            </div>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-slate-50">
                  <TableRow className="text-[11px] uppercase">
                    <TableHead>Conto</TableHead>
                    <TableHead>Ragione Sociale / Nome</TableHead>
                    <TableHead>Partita IVA</TableHead>
                    <TableHead>Codice Fiscale</TableHead>
                    <TableHead>Sede / Comune</TableHead>
                    <TableHead>SDI / PEC</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {clienti.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-xs text-slate-400">
                        Nessun cliente ancora presente. Importa una o più fatture di vendita XML: l&apos;anagrafica clienti verrà popolata automaticamente.
                      </TableCell>
                    </TableRow>
                  ) : (
                    clienti.map((c: any) => (
                      <TableRow key={c.id} className="text-xs">
                        <TableCell className="font-mono font-bold text-blue-800">{c.contoContabileCodice || '—'}</TableCell>
                        <TableCell className="font-semibold text-slate-900">{c.denominazione}</TableCell>
                        <TableCell className="font-mono">{c.partitaIva || '—'}</TableCell>
                        <TableCell className="font-mono">{c.codiceFiscale || '—'}</TableCell>
                        <TableCell className="text-slate-600">
                          {[c.indirizzo, c.cap, c.comune, c.provincia ? `(${c.provincia})` : ''].filter(Boolean).join(' ') || '—'}
                        </TableCell>
                        <TableCell className="font-mono text-[11px] text-blue-700">
                          {c.codiceSdi || c.pec || '—'}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
