// src/components/paghe/AziendaPagheTab.tsx
// Modulo Paghe & Dipendenti Azienda:
// - Elenco e Scheda completa Dipendenti (Anagrafica, Contratto, CCNL, Livello, Orario, Retribuzione)
// - Alert Automatici Scadenze Contratti (Tempo Determinato, Apprendistato, Tirocinio)
// - Importazione Automatica da File XML UNILAV (CO Ministero del Lavoro)
// - Generatore Lettera di Assunzione con Allegati Automatici (Modello Trasparenza D.Lgs. 104/2022 + Privacy Dipendente GDPR)

'use client'

import * as React from 'react'
import {
  Users,
  Plus,
  Upload,
  FileText,
  AlertTriangle,
  CheckCircle2,
  Pencil,
  Trash2,
  Printer,
  Settings2,
  RefreshCw,
  Calendar,
  Briefcase,
  ShieldCheck,
  FileCheck2,
  Sparkles,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useToast } from '@/hooks/use-toast'
import { formatData, formatEuro } from '@/lib/utils'
import { formatTipoContrattoLabel, compilaTemplatePaghe } from '@/lib/paghe-templates'
import {
  SCHEDE_CCNL_TRASPARENZA,
  trovaSchedaCcnlTrasparenza,
  generaHtmlTrattamentoIntegrativo,
  generaHtmlModuloTfr2,
} from '@/lib/ccnl-trasparenza'

interface AziendaPagheTabProps {
  aziendaId: string
  aziendaNome: string
}

const EMPTY_FORM = {
  id: '',
  cognome: '',
  nome: '',
  codiceFiscale: '',
  sesso: 'M',
  dataNascita: '',
  luogoNascita: '',
  provinciaNascita: '',
  cittadinanza: 'ITALIANA',
  indirizzo: '',
  cap: '',
  comune: '',
  provincia: '',
  email: '',
  telefono: '',
  iban: '',
  stato: 'ATTIVO',
  tipoContratto: 'TEMPO_INDETERMINATO',
  dataAssunzione: new Date().toISOString().split('T')[0],
  dataScadenzaContratto: '',
  numeroProroghe: '0',
  dataCessazione: '',
  orarioTipo: 'TEMPO_PIENO',
  oreSettimanali: '40',
  percentualePartTime: '',
  ccnl: '',
  livelloInquadramento: '',
  qualificaMansione: '',
  codiceQualificaIstat: '',
  sedeLavoro: '',
  retribuzioneLordaMensile: '',
  ralAnnua: '',
  periodoProva: '',
  noteRetribuzione: '',
  codiceUnilav: '',
  tipoComunicazioneUnilav: 'ASSUNZIONE',
  dataInvioUnilav: '',
  xmlUnilavOriginale: '',
  note: '',
}

function toInputDate(val?: string | Date | null): string {
  if (!val) return ''
  const d = new Date(val)
  if (isNaN(d.getTime())) return ''
  return d.toISOString().split('T')[0]
}

export function AziendaPagheTab({ aziendaId, aziendaNome }: AziendaPagheTabProps) {
  const { toast } = useToast()
  const [loading, setLoading] = React.useState(true)
  const [dati, setDati] = React.useState<any>(null)
  const [modelli, setModelli] = React.useState<any[]>([])

  // Modale Scheda Dipendente (Nuovo / Modifica)
  const [openScheda, setOpenScheda] = React.useState(false)
  const [salvando, setSalvando] = React.useState(false)
  const [form, setForm] = React.useState({ ...EMPTY_FORM })

  // Modale Importazione XML UNILAV
  const [openUnilav, setOpenUnilav] = React.useState(false)
  const [parsingUnilav, setParsingUnilav] = React.useState(false)
  const [unilavResult, setUnilavResult] = React.useState<any>(null)

  // Modale Generatore Lettera di Assunzione + Allegati Automatici (Trasparenza + Privacy)
  const [openLettera, setOpenLettera] = React.useState(false)
  const [dipendenteLettera, setDipendenteLettera] = React.useState<any>(null)
  const [allegaTrasparenza, setAllegaTrasparenza] = React.useState(true)
  const [allegaPrivacy, setAllegaPrivacy] = React.useState(true)
  const [allegaTrattamentoIntegrativo, setAllegaTrattamentoIntegrativo] = React.useState(true)
  const [allegaTfr2, setAllegaTfr2] = React.useState(true)
  const [schedaCcnlScelta, setSchedaCcnlScelta] = React.useState<string>('AUTO')
  const [testoLetteraModificabile, setTestoLetteraModificabile] = React.useState<string>('')
  const [overrideLettera, setOverrideLettera] = React.useState({
    retribuzioneLordaMensile: '',
    periodoProva: '',
    noteRetribuzione: '',
    sedeLavoro: '',
  })

  // Modale Editor Modelli Studio (Lettera, Trasparenza, Privacy)
  const [openEditorModelli, setOpenEditorModelli] = React.useState(false)
  const [modelloAttivoCodice, setModelloAttivoCodice] = React.useState<string>('MODELLO_TRASPARENZA')
  const [editorContenuto, setEditorContenuto] = React.useState('')
  const [editorTitolo, setEditorTitolo] = React.useState('')
  const [editorAllegaAuto, setEditorAllegaAuto] = React.useState(true)
  const [salvandoModello, setSalvandoModello] = React.useState(false)

  // Modale Autocompilazione da Formulario IA (Biblioteca Studio)
  const [openFormularioIa, setOpenFormularioIa] = React.useState(false)
  const [formulariDisponibili, setFormulariDisponibili] = React.useState<any[]>([])
  const [formAutoIa, setFormAutoIa] = React.useState({
    employeeId: '',
    documentId: 'AUTO',
    richiesta: 'Lettera di proroga contratto a tempo determinato',
    istruzioniExtra: '',
  })
  const [compilandoIa, setCompilandoIa] = React.useState(false)
  const [risultatoAutoIa, setRisultatoAutoIa] = React.useState<{
    titolo: string
    testo: string
    fonte: string
    motore: string
  } | null>(null)

  // Modale Verifica Busta Paga (Cedolino PDF) con IA + Normativa/Hard Disk
  const [openVerificaBusta, setOpenVerificaBusta] = React.useState(false)
  const [bustaEmployeeId, setBustaEmployeeId] = React.useState('')
  const [bustaFile, setBustaFile] = React.useState<File | null>(null)
  const [bustaQuesito, setBustaQuesito] = React.useState('')
  const [verificandoBusta, setVerificandoBusta] = React.useState(false)
  const [risultatoBusta, setRisultatoBusta] = React.useState<any>(null)

  const caricaDati = React.useCallback(async () => {
    setLoading(true)
    try {
      const [resDip, resMod] = await Promise.all([
        fetch(`/api/aziende/${aziendaId}/dipendenti?t=${Date.now()}`),
        fetch(`/api/paghe/modelli?t=${Date.now()}`),
      ])
      const jsonDip = await resDip.json()
      const jsonMod = await resMod.json()
      if (!resDip.ok) throw new Error(jsonDip.error)
      setDati(jsonDip)
      if (resMod.ok && jsonMod.modelli) {
        setModelli(jsonMod.modelli)
      }
    } catch (e: any) {
      toast({ title: 'Errore modulo Paghe', description: e.message, variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }, [aziendaId, toast])

  React.useEffect(() => {
    caricaDati()
  }, [caricaDati])

  const apriNuovoDipendente = () => {
    setForm({
      ...EMPTY_FORM,
      sedeLavoro: [dati?.azienda?.indirizzo, dati?.azienda?.comune].filter(Boolean).join(', '),
    })
    setOpenScheda(true)
  }

  const apriModificaDipendente = (d: any) => {
    setForm({
      id: d.id,
      cognome: d.cognome || '',
      nome: d.nome || '',
      codiceFiscale: d.codiceFiscale || '',
      sesso: d.sesso || 'M',
      dataNascita: toInputDate(d.dataNascita),
      luogoNascita: d.luogoNascita || '',
      provinciaNascita: d.provinciaNascita || '',
      cittadinanza: d.cittadinanza || 'ITALIANA',
      indirizzo: d.indirizzo || '',
      cap: d.cap || '',
      comune: d.comune || '',
      provincia: d.provincia || '',
      email: d.email || '',
      telefono: d.telefono || '',
      iban: d.iban || '',
      stato: d.stato || 'ATTIVO',
      tipoContratto: d.tipoContratto || 'TEMPO_INDETERMINATO',
      dataAssunzione: toInputDate(d.dataAssunzione),
      dataScadenzaContratto: toInputDate(d.dataScadenzaContratto),
      numeroProroghe: String(d.numeroProroghe ?? 0),
      dataCessazione: toInputDate(d.dataCessazione),
      orarioTipo: d.orarioTipo || 'TEMPO_PIENO',
      oreSettimanali: d.oreSettimanali != null ? String(d.oreSettimanali) : '',
      percentualePartTime: d.percentualePartTime != null ? String(d.percentualePartTime) : '',
      ccnl: d.ccnl || '',
      livelloInquadramento: d.livelloInquadramento || '',
      qualificaMansione: d.qualificaMansione || '',
      codiceQualificaIstat: d.codiceQualificaIstat || '',
      sedeLavoro: d.sedeLavoro || '',
      retribuzioneLordaMensile: d.retribuzioneLordaMensile != null ? String(d.retribuzioneLordaMensile) : '',
      ralAnnua: d.ralAnnua != null ? String(d.ralAnnua) : '',
      periodoProva: d.periodoProva || '',
      noteRetribuzione: d.noteRetribuzione || '',
      codiceUnilav: d.codiceUnilav || '',
      tipoComunicazioneUnilav: d.tipoComunicazioneUnilav || 'ASSUNZIONE',
      dataInvioUnilav: toInputDate(d.dataInvioUnilav),
      xmlUnilavOriginale: d.xmlUnilavOriginale || '',
      note: d.note || '',
    })
    setOpenScheda(true)
  }

  const handleSalvaDipendente = async () => {
    if (!form.cognome.trim() || !form.nome.trim() || !form.codiceFiscale.trim()) {
      toast({ title: 'Campi obbligatori mancanti', description: 'Inserisci Cognome, Nome e Codice Fiscale.', variant: 'destructive' })
      return
    }
    setSalvando(true)
    try {
      const isEdit = Boolean(form.id)
      const res = await fetch(`/api/aziende/${aziendaId}/dipendenti`, {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      toast({ title: isEdit ? '✅ Scheda dipendente aggiornata' : '✅ Dipendente registrato', description: json.messaggio })
      setOpenScheda(false)
      caricaDati()
    } catch (e: any) {
      toast({ title: 'Errore salvataggio dipendente', description: e.message, variant: 'destructive' })
    } finally {
      setSalvando(false)
    }
  }

  const handleEliminaDipendente = async (id: string, nomeCompleto: string) => {
    if (!confirm(`Eliminare definitivamente la scheda di ${nomeCompleto}?`)) return
    try {
      const res = await fetch(`/api/aziende/${aziendaId}/dipendenti?employeeId=${id}`, { method: 'DELETE' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      toast({ title: 'Scheda dipendente eliminata' })
      caricaDati()
    } catch (e: any) {
      toast({ title: 'Errore eliminazione', description: e.message, variant: 'destructive' })
    }
  }

  // Upload e Parsing file XML UNILAV
  const handleFileUnilavChange = async (file: File | null) => {
    if (!file) return
    setParsingUnilav(true)
    setUnilavResult(null)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch(`/api/aziende/${aziendaId}/dipendenti/importa-unilav`, {
        method: 'POST',
        body: fd,
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      setUnilavResult(json)
      toast({ title: '✅ XML UNILAV letto con successo', description: 'Verifica i dati estratti e conferma per compilare la scheda.' })
    } catch (e: any) {
      toast({ title: 'Errore lettura XML UNILAV', description: e.message, variant: 'destructive' })
    } finally {
      setParsingUnilav(false)
    }
  }

  // Trasferisce i dati UNILAV estratti nella scheda dipendente (nuova o aggiornamento esistente)
  const applicaDatiUnilav = () => {
    if (!unilavResult?.estratti) return
    const ex = unilavResult.estratti
    const existingId = unilavResult.dipendenteEsistente?.id || ''
    const existingProroghe = Number(unilavResult.dipendenteEsistente?.numeroProroghe ?? 0)
    const isProrogaUnilav = String(ex.tipoComunicazione || '').toUpperCase().includes('PROROG')
    const prorogheCalcolate = isProrogaUnilav ? existingProroghe + 1 : existingProroghe

    setForm({
      ...EMPTY_FORM,
      id: existingId,
      cognome: ex.cognome || '',
      nome: ex.nome || '',
      codiceFiscale: ex.codiceFiscale || '',
      sesso: ex.sesso || 'M',
      dataNascita: ex.dataNascita || '',
      luogoNascita: ex.luogoNascita || '',
      provinciaNascita: ex.provinciaNascita || '',
      cittadinanza: ex.cittadinanza || 'ITALIANA',
      indirizzo: ex.indirizzo || '',
      cap: ex.cap || '',
      comune: ex.comune || '',
      provincia: ex.provincia || '',
      email: ex.email || '',
      telefono: ex.telefono || '',
      stato: ex.tipoComunicazione === 'CESSAZIONE' ? 'CESSATO' : 'ATTIVO',
      tipoContratto: ex.tipoContratto || 'TEMPO_INDETERMINATO',
      dataAssunzione: ex.dataAssunzione || new Date().toISOString().split('T')[0],
      dataScadenzaContratto: ex.dataScadenzaContratto || '',
      numeroProroghe: String(prorogheCalcolate),
      dataCessazione: ex.dataCessazione || '',
      orarioTipo: ex.orarioTipo || 'TEMPO_PIENO',
      oreSettimanali: ex.oreSettimanali != null ? String(ex.oreSettimanali) : '40',
      percentualePartTime: ex.percentualePartTime != null ? String(ex.percentualePartTime) : '',
      ccnl: ex.ccnl || '',
      livelloInquadramento: ex.livelloInquadramento || '',
      qualificaMansione: ex.qualificaMansione || '',
      codiceQualificaIstat: ex.codiceQualificaIstat || '',
      sedeLavoro: ex.sedeLavoro || [dati?.azienda?.indirizzo, dati?.azienda?.comune].filter(Boolean).join(', '),
      retribuzioneLordaMensile: ex.retribuzioneLordaMensile != null ? String(ex.retribuzioneLordaMensile) : '',
      ralAnnua: ex.ralAnnua != null ? String(ex.ralAnnua) : '',
      codiceUnilav: ex.codiceUnilav || '',
      tipoComunicazioneUnilav: ex.tipoComunicazione || 'ASSUNZIONE',
      dataInvioUnilav: ex.dataInvioUnilav || '',
      xmlUnilavOriginale: unilavResult.xmlOriginale || '',
    })

    setOpenUnilav(false)
    setOpenScheda(true)

    // Avvisi immediati da UNILAV: Apprendistato <= 9 dip. e Proroghe Tempo Determinato
    const attivi = dati?.statistiche?.attivi ?? 0
    if ((ex.tipoContratto || '').toUpperCase() === 'APPRENDISTATO' && attivi <= 9) {
      toast({
        title: '⚠️ Apprendista rilevato (Azienda ≤ 9 dipendenti)',
        description:
          'Aliquota INPS agevolata: 1° anno 1,5% → 2° anno 3% → dal 3° anno aliquota ordinaria apprendisti (10%). Il gestionale attiverà automaticamente gli alert in rosso prima di ogni cambio aliquota!',
      })
    }
    if (isProrogaUnilav && prorogheCalcolate >= 4) {
      toast({
        title: `🚨 ATTENZIONE: Proroga ${prorogheCalcolate}/4 — Limite massimo raggiunto!`,
        description:
          'Ai sensi dell\'art. 21 D.Lgs. 81/2015 non sono ammesse ulteriori proroghe su questo contratto a tempo determinato.',
        variant: 'destructive',
      })
    }
  }

  const handleIncrementaProroga = async (d: any) => {
    const attuale = Number(d.numeroProroghe ?? 0)
    const nuovo = Math.min(4, attuale + 1)
    try {
      const res = await fetch(`/api/aziende/${aziendaId}/dipendenti`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: d.id, numeroProroghe: nuovo }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      toast({
        title: nuovo >= 4 ? '🚨 Proroghe esaurite (4/4)!' : `Proroga registrata (${nuovo}/4)`,
        description:
          nuovo >= 4
            ? `${d.cognome} ${d.nome} ha raggiunto il limite massimo legale di 4 proroghe!`
            : `Contatore proroghe aggiornato a ${nuovo}/4 per ${d.cognome} ${d.nome}.`,
        variant: nuovo >= 4 ? 'destructive' : 'default',
      })
      await caricaDati()
    } catch (e: any) {
      toast({ title: 'Errore aggiornamento proroghe', description: e.message, variant: 'destructive' })
    }
  }

  // Apertura generatore Lettera di Assunzione + Allegati automatici
  const apriGeneratoreLettera = (dip: any) => {
    const modTrasp = modelli.find((m) => m.codice === 'MODELLO_TRASPARENZA')
    const modPriv = modelli.find((m) => m.codice === 'PRIVACY_DIPENDENTE')
    setDipendenteLettera(dip)
    setAllegaTrasparenza(modTrasp ? Boolean(modTrasp.allegaAutomaticamente) : true)
    setAllegaPrivacy(modPriv ? Boolean(modPriv.allegaAutomaticamente) : true)
    setOverrideLettera({
      retribuzioneLordaMensile: dip.retribuzioneLordaMensile != null ? `€ ${Number(dip.retribuzioneLordaMensile).toLocaleString('it-IT', { minimumFractionDigits: 2 })}` : '',
      periodoProva: dip.periodoProva || '',
      noteRetribuzione: dip.noteRetribuzione || '',
      sedeLavoro: dip.sedeLavoro || '',
    })
    setOpenLettera(true)
  }

  // Pre-compila automaticamente il testo modificabile della lettera da UNILAV
  React.useEffect(() => {
    if (!openLettera || !dipendenteLettera) return
    const modLettera = modelli.find((m) => m.codice === 'LETTERA_ASSUNZIONE')
    setTestoLetteraModificabile(
      compilaTemplatePaghe(modLettera?.contenuto || '', dati?.azienda, dipendenteLettera, overrideLettera)
    )
  }, [openLettera, dipendenteLettera, modelli, dati?.azienda, overrideLettera])

  // Costruttore HTML Fascicolo Completo (usato sia per Stampa PDF sia per Download Word/LibreOffice .doc)
  const costruisciHtmlFascicolo = (perWord = false) => {
    if (!dipendenteLettera) return ''
    const modLettera = modelli.find((m) => m.codice === 'LETTERA_ASSUNZIONE')
    const modTrasp = modelli.find((m) => m.codice === 'MODELLO_TRASPARENZA')
    const modPriv = modelli.find((m) => m.codice === 'PRIVACY_DIPENDENTE')

    const testoLettera =
      testoLetteraModificabile.trim() ||
      compilaTemplatePaghe(modLettera?.contenuto || '', dati?.azienda, dipendenteLettera, overrideLettera)
    const testoTrasp = allegaTrasparenza && modTrasp
      ? compilaTemplatePaghe(modTrasp.contenuto, dati?.azienda, dipendenteLettera, overrideLettera)
      : null
    const testoPriv = allegaPrivacy && modPriv
      ? compilaTemplatePaghe(modPriv.contenuto, dati?.azienda, dipendenteLettera, overrideLettera)
      : null

    const escapeHtml = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br/>')

    const firmaBlock = `
      <div class="firme">
        <div class="firma-box">
          <div class="firma-label">Il Datore di Lavoro</div>
          <div class="firma-sub">${dati?.azienda?.ragioneSociale || aziendaNome}</div>
          <div class="firma-line"></div>
        </div>
        <div class="firma-box">
          <div class="firma-label">Per integrale accettazione e ricevuta — Il Lavoratore</div>
          <div class="firma-sub">${dipendenteLettera.cognome} ${dipendenteLettera.nome}</div>
          <div class="firma-line"></div>
        </div>
      </div>
    `

    return `
      <!DOCTYPE html>
      <html lang="it">
      <head>
        <meta charset="utf-8" />
        <title>Fascicolo Assunzione — ${dipendenteLettera.cognome} ${dipendenteLettera.nome}</title>
        <style>
          @page { size: A4; margin: 18mm 18mm; }
          body { font-family: "Segoe UI", Arial, sans-serif; font-size: 11pt; line-height: 1.5; color: #111827; margin: 0; padding: 20px; }
          .page { max-width: 780px; margin: 0 auto 30px auto; }
          .page-break { page-break-before: always; padding-top: 10px; }
          .intestazione { border-bottom: 2px solid #1e3a8a; padding-bottom: 10px; margin-bottom: 18px; display: flex; justify-content: space-between; align-items: flex-end; }
          .intestazione h2 { margin: 0; font-size: 14pt; color: #1e3a8a; }
          .intestazione p { margin: 2px 0 0 0; font-size: 9pt; color: #4b5563; }
          .badge-all { display: inline-block; background: #eff6ff; border: 1px solid #bfdbfe; color: #1e40af; font-size: 9pt; font-weight: 700; padding: 3px 8px; border-radius: 4px; margin-bottom: 10px; }
          .corpo { white-space: normal; text-align: justify; }
          .firme { display: flex; justify-content: space-between; gap: 40px; margin-top: 36px; page-break-inside: avoid; }
          .firma-box { flex: 1; }
          .firma-label { font-weight: 700; font-size: 10pt; }
          .firma-sub { font-size: 9pt; color: #4b5563; margin-bottom: 36px; }
          .firma-line { border-top: 1px solid #374151; }
          @media print { .no-print { display: none !important; } body { padding: 0; } }
        </style>
      </head>
      <body>
        ${!perWord ? `<div class="no-print" style="background:#eff6ff;border:1px solid #93c5fd;padding:10px 14px;border-radius:8px;margin-bottom:20px;display:flex;justify-content:space-between;align-items:center;">
          <span style="font-size:12px;color:#1e3a8a;font-weight:600;">
            Fascicolo pronto: Lettera di Assunzione${testoTrasp ? ' + Decreto Trasparenza (D.Lgs. 104/2022)' : ''}${testoPriv ? ' + Privacy GDPR' : ''}${allegaTrattamentoIntegrativo ? ' + Trattamento Integrativo (D.L. 3/2020)' : ''}${allegaTfr2 ? ' + Modello TFR2' : ''}
          </span>
          <button onclick="window.print()" style="background:#1d4ed8;color:#fff;border:none;padding:7px 14px;border-radius:6px;cursor:pointer;font-weight:600;font-size:12px;">
            Stampa / Salva come PDF
          </button>
        </div>` : ''}

        <div class="page">
          <div class="intestazione">
            <div>
              <h2>${dati?.azienda?.ragioneSociale || aziendaNome}</h2>
              <p>P.IVA: ${dati?.azienda?.partitaIva || '—'} · C.F.: ${dati?.azienda?.codiceFiscale || '—'} · ${dati?.azienda?.comune || ''}</p>
            </div>
            <div style="text-align:right;font-size:9pt;color:#6b7280;">
              Fascicolo Assunzione Dipendente
            </div>
          </div>
          <div class="corpo">${escapeHtml(testoLettera)}</div>
          ${firmaBlock}
        </div>

        ${(() => {
          if (!testoTrasp) return ''
          const schedaCcnl =
            schedaCcnlScelta === 'GENERICO'
              ? null
              : schedaCcnlScelta === 'AUTO'
              ? trovaSchedaCcnlTrasparenza(dipendenteLettera?.ccnl)
              : SCHEDE_CCNL_TRASPARENZA.find((s) => s.codiceCnel === schedaCcnlScelta) || null
          if (schedaCcnl) {
            return `
        <div class="page page-break">
          ${schedaCcnl.contenutoHtml}
        </div>`
          }
          return `
        <div class="page page-break">
          <span class="badge-all">ALLEGATO 1 — MODELLO DECRETO TRASPARENZA (D.LGS. 104/2022)</span>
          <div class="corpo">${escapeHtml(testoTrasp)}</div>
          ${firmaBlock}
        </div>`
        })()}

        ${testoPriv ? `
        <div class="page page-break">
          <span class="badge-all">ALLEGATO ${testoTrasp ? '2' : '1'} — INFORMATIVA PRIVACY DIPENDENTE (REG. UE 2016/679 - GDPR)</span>
          <div class="corpo">${escapeHtml(testoPriv)}</div>
          ${firmaBlock}
        </div>` : ''}

        ${allegaTrattamentoIntegrativo ? `
        <div class="page page-break">
          <span class="badge-all">ALLEGATO ${(testoTrasp ? 1 : 0) + (testoPriv ? 1 : 0) + 1} — INFORMATIVA E MODULO TRATTAMENTO INTEGRATIVO (ART. 1 D.L. 3/2020)</span>
          ${generaHtmlTrattamentoIntegrativo({
            aziendaNome: dati?.azienda?.ragioneSociale || aziendaNome,
            aziendaIndirizzo: dati?.azienda?.indirizzo,
            aziendaComune: dati?.azienda?.comune,
            aziendaCap: dati?.azienda?.cap,
            aziendaCf: dati?.azienda?.codiceFiscale || dati?.azienda?.partitaIva,
            dipendenteNomeCompleto: dipendenteLettera ? `${dipendenteLettera.cognome} ${dipendenteLettera.nome}` : 'Dipendente',
            dipendenteCf: dipendenteLettera?.codiceFiscale,
          })}
        </div>` : ''}

        ${allegaTfr2 ? `
        <div class="page page-break">
          <span class="badge-all">ALLEGATO ${(testoTrasp ? 1 : 0) + (testoPriv ? 1 : 0) + (allegaTrattamentoIntegrativo ? 1 : 0) + 1} — MODELLO TFR2 SCELTA DESTINAZIONE TFR (D.LGS. 252/2005)</span>
          ${generaHtmlModuloTfr2({
            aziendaNome: dati?.azienda?.ragioneSociale || aziendaNome,
            aziendaIndirizzo: dati?.azienda?.indirizzo,
            aziendaComune: dati?.azienda?.comune,
            aziendaCap: dati?.azienda?.cap,
            aziendaCf: dati?.azienda?.codiceFiscale || dati?.azienda?.partitaIva,
            dipendenteNomeCompleto: dipendenteLettera ? `${dipendenteLettera.cognome} ${dipendenteLettera.nome}` : 'Dipendente',
            dipendenteCf: dipendenteLettera?.codiceFiscale,
            dataAssunzione: dipendenteLettera?.dataAssunzione,
          })}
        </div>` : ''}
      </body>
      </html>
    `
  }

  const handleStampaFascicoloAssunzione = () => {
    const html = costruisciHtmlFascicolo(false)
    if (!html) return
    const win = window.open('', '_blank')
    if (!win) return
    win.document.write(html)
    win.document.close()
  }

  const handleScaricaWordFascicolo = () => {
    const html = costruisciHtmlFascicolo(true)
    if (!html || !dipendenteLettera) return
    const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `Fascicolo_Assunzione_${dipendenteLettera.cognome}_${dipendenteLettera.nome}.doc`
    a.click()
    URL.revokeObjectURL(url)
    toast({
      title: '✅ Fascicolo scaricato in formato modificabile (.doc)',
      description: 'Puoi aprirlo e modificarlo liberamente con LibreOffice Writer (Ubuntu) o Microsoft Word.',
    })
  }

  // Editor Modelli Studio
  const apriEditorModelli = (codice = 'MODELLO_TRASPARENZA') => {
    const found = modelli.find((m) => m.codice === codice) || modelli[0]
    if (found) {
      setModelloAttivoCodice(found.codice)
      setEditorTitolo(found.titolo)
      setEditorContenuto(found.contenuto)
      setEditorAllegaAuto(Boolean(found.allegaAutomaticamente))
    }
    setOpenEditorModelli(true)
  }

  const cambiaModelloInEditor = (codice: string) => {
    const found = modelli.find((m) => m.codice === codice)
    setModelloAttivoCodice(codice)
    if (found) {
      setEditorTitolo(found.titolo)
      setEditorContenuto(found.contenuto)
      setEditorAllegaAuto(Boolean(found.allegaAutomaticamente))
    }
  }

  const handleSalvaModello = async () => {
    setSalvandoModello(true)
    try {
      const res = await fetch('/api/paghe/modelli', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          codice: modelloAttivoCodice,
          titolo: editorTitolo,
          contenuto: editorContenuto,
          allegaAutomaticamente: editorAllegaAuto,
        }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      toast({ title: '✅ Modello salvato', description: json.messaggio })
      caricaDati()
    } catch (e: any) {
      toast({ title: 'Errore salvataggio modello', description: e.message, variant: 'destructive' })
    } finally {
      setSalvandoModello(false)
    }
  }

  // Apertura Autocompilazione da Formulario IA
  const apriFormularioIa = async (empId?: string) => {
    setRisultatoAutoIa(null)
    setFormAutoIa((prev) => ({
      ...prev,
      employeeId: empId || dipendenti[0]?.id || '',
    }))
    setOpenFormularioIa(true)
    try {
      const res = await fetch('/api/agenti-ia/documenti')
      const json = await res.json()
      if (res.ok && json.documenti) {
        setFormulariDisponibili(json.documenti)
      }
    } catch {
      // ignora
    }
  }

  const handleCompilaDaFormularioIa = async () => {
    if (!formAutoIa.employeeId) {
      toast({ title: 'Seleziona un dipendente', variant: 'destructive' })
      return
    }
    setCompilandoIa(true)
    try {
      const res = await fetch('/api/agenti-ia/autocompila', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyId: aziendaId,
          employeeId: formAutoIa.employeeId,
          documentId: formAutoIa.documentId,
          richiesta: formAutoIa.richiesta,
          istruzioniExtra: formAutoIa.istruzioniExtra,
        }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      setRisultatoAutoIa({
        titolo: json.titoloDocumento,
        testo: json.testoCompilato,
        fonte: json.fonteFormulario,
        motore: json.motore,
      })
      toast({ title: '✨ Lettera autocompilata dal formulario!', description: `Fonte: ${json.fonteFormulario}` })
    } catch (e: any) {
      toast({ title: 'Errore autocompilazione IA', description: e.message, variant: 'destructive' })
    } finally {
      setCompilandoIa(false)
    }
  }

  const handleStampaLetteraIa = () => {
    if (!risultatoAutoIa?.testo) return
    const dip = dipendenti.find((d: any) => d.id === formAutoIa.employeeId)
    const escapeHtml = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br/>')

    const win = window.open('', '_blank')
    if (!win) return
    win.document.write(`
      <!DOCTYPE html>
      <html lang="it">
      <head>
        <meta charset="utf-8" />
        <title>${risultatoAutoIa.titolo} — ${dip ? `${dip.cognome} ${dip.nome}` : aziendaNome}</title>
        <style>
          @page { size: A4; margin: 18mm 18mm; }
          body { font-family: "Segoe UI", Arial, sans-serif; font-size: 11pt; line-height: 1.55; color: #111827; padding: 20px; }
          .page { max-width: 780px; margin: 0 auto; }
          .header { border-bottom: 2px solid #1e3a8a; padding-bottom: 10px; margin-bottom: 18px; }
          .header h2 { margin: 0; font-size: 14pt; color: #1e3a8a; }
          .header p { margin: 2px 0 0 0; font-size: 9pt; color: #4b5563; }
          .firme { display: flex; justify-content: space-between; gap: 40px; margin-top: 40px; page-break-inside: avoid; }
          .firma-box { flex: 1; }
          .firma-line { border-top: 1px solid #374151; margin-top: 40px; }
          @media print { .no-print { display: none !important; } body { padding: 0; } }
        </style>
      </head>
      <body>
        <div class="no-print" style="background:#eef2ff;border:1px solid #c7d2fe;padding:10px 14px;border-radius:8px;margin-bottom:20px;display:flex;justify-content:space-between;align-items:center;">
          <span style="font-size:12px;color:#312e81;font-weight:600;">Documento autocompilato da: ${risultatoAutoIa.fonte}</span>
          <button onclick="window.print()" style="background:#4338ca;color:#fff;border:none;padding:7px 14px;border-radius:6px;cursor:pointer;font-weight:600;font-size:12px;">Stampa / Salva PDF</button>
        </div>
        <div class="page">
          <div class="header">
            <h2>${dati?.azienda?.ragioneSociale || aziendaNome}</h2>
            <p>P.IVA: ${dati?.azienda?.partitaIva || '—'} · C.F.: ${dati?.azienda?.codiceFiscale || '—'} · ${dati?.azienda?.comune || ''}</p>
          </div>
          <div>${escapeHtml(risultatoAutoIa.testo)}</div>
          <div class="firme">
            <div class="firma-box"><strong>Il Datore di Lavoro</strong><div class="firma-line"></div></div>
            <div class="firma-box"><strong>Per ricevuta e accettazione — Il Lavoratore</strong><div class="firma-line"></div></div>
          </div>
        </div>
      </body>
      </html>
    `)
    win.document.close()
  }

  const handleVerificaBustaPaga = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!bustaFile) {
      toast({ title: 'Seleziona il PDF della busta paga', variant: 'destructive' })
      return
    }
    setVerificandoBusta(true)
    setRisultatoBusta(null)
    try {
      const fd = new FormData()
      fd.append('file', bustaFile)
      if (bustaEmployeeId) fd.append('employeeId', bustaEmployeeId)
      if (bustaQuesito.trim()) fd.append('quesito', bustaQuesito.trim())

      const res = await fetch(`/api/aziende/${aziendaId}/dipendenti/verifica-busta`, {
        method: 'POST',
        body: fd,
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      setRisultatoBusta(json)
      toast({ title: '✅ Analisi busta paga completata' })
    } catch (err: any) {
      toast({ title: 'Errore verifica busta paga', description: err.message, variant: 'destructive' })
    } finally {
      setVerificandoBusta(false)
    }
  }

  const dipendenti = dati?.dipendenti || []
  const scadenzeInEvidenza = dati?.scadenzeInEvidenza || []

  return (
    <div className="space-y-4">
      {/* 1. ALERT AUTOMATICO SCADENZE CONTRATTI (Tempo Determinato / Apprendistato / Tirocinio) */}
      {scadenzeInEvidenza.length > 0 && (
        <Card className="border-l-4 border-l-red-600 bg-red-50/60 shadow-sm">
          <CardContent className="p-4 space-y-2">
            <div className="flex items-center gap-2 text-red-900 font-bold text-sm">
              <AlertTriangle className="h-5 w-5 text-red-600 shrink-0" />
              ATTENZIONE PAGHE — {scadenzeInEvidenza.length} {scadenzeInEvidenza.length === 1 ? 'Segnalazione Critica (Scadenze / Apprendisti / Proroghe)' : 'Segnalazioni Critiche (Scadenze / Apprendisti / Proroghe)'}
            </div>
            <div className="space-y-1.5">
              {scadenzeInEvidenza.map((d: any) => (
                <div
                  key={d.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 bg-white rounded-lg border border-red-200 text-xs"
                >
                  <div className="space-y-1">
                    <div>
                      <span className="font-bold text-gray-900">
                        {d.cognome} {d.nome}
                      </span>{' '}
                      <Badge variant="outline" className="text-[10px] mx-1">
                        {formatTipoContrattoLabel(d.tipoContratto)}
                      </Badge>
                    </div>
                    {d.alertScadenza?.messaggio && (
                      <div className={d.alertScadenza.livello === 'SCADUTO' || d.alertScadenza.livello === 'URGENTE' ? 'text-red-700 font-semibold' : 'text-amber-800 font-medium'}>
                        • {d.alertScadenza.messaggio}
                      </div>
                    )}
                    {d.alertApprendista?.livello === 'CRITICO' && d.alertApprendista?.messaggio && (
                      <div className="text-red-700 font-bold">
                        • 🚨 {d.alertApprendista.messaggio}
                      </div>
                    )}
                    {(d.alertProroghe?.livello === 'CRITICO' || d.alertProroghe?.livello === 'ATTENZIONE') && d.alertProroghe?.messaggio && (
                      <div className={d.alertProroghe.livello === 'CRITICO' ? 'text-red-700 font-bold' : 'text-amber-800 font-semibold'}>
                        • {d.alertProroghe.livello === 'CRITICO' ? '🚨 ' : '⚠️ '}{d.alertProroghe.messaggio}
                      </div>
                    )}
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => apriModificaDipendente(d)}
                    className="h-7 text-[11px] border-red-300 text-red-800 hover:bg-red-50 shrink-0"
                  >
                    Apri Scheda / Gestisci
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 2. TESTATA PAGHE & DIPENDENTI */}
      <Card className="border shadow-sm">
        <CardHeader className="pb-3 border-b bg-gray-50/50">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base flex items-center gap-2 text-gray-900">
                <Users className="h-5 w-5 text-emerald-600" />
                Paghe &amp; Dipendenti — {aziendaNome}
              </CardTitle>
              <CardDescription className="text-xs mt-0.5">
                Gestione anagrafiche dipendenti, importazione automatica da XML UNILAV, alert scadenze tempo determinato e lettere di assunzione con Modello Trasparenza e Privacy allegati automaticamente.
              </CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={caricaDati}
                className="h-8 text-xs"
              >
                <RefreshCw className="h-3.5 w-3.5 mr-1" /> Aggiorna
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setRisultatoBusta(null)
                  setBustaFile(null)
                  setBustaEmployeeId(dipendenti[0]?.id || '')
                  setOpenVerificaBusta(true)
                }}
                className="h-8 text-xs font-semibold border-amber-300 text-amber-900 bg-amber-50 hover:bg-amber-100"
                title="Carica una busta paga PDF per verificarne la correttezza rispetto alla scheda dipendente e alla normativa/CCNL dello studio"
              >
                <ShieldCheck className="h-3.5 w-3.5 mr-1.5 text-amber-600" />
                Verifica Busta Paga IA
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => apriFormularioIa()}
                disabled={dipendenti.length === 0}
                className="h-8 text-xs font-semibold border-purple-300 text-purple-800 bg-purple-50 hover:bg-purple-100"
                title="Usa un formulario caricato nella Biblioteca IA dello studio per autocompilare una lettera con i dati del dipendente"
              >
                <Sparkles className="h-3.5 w-3.5 mr-1.5 text-purple-600" />
                Compila da Formulario IA
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => apriEditorModelli('MODELLO_TRASPARENZA')}
                className="h-8 text-xs border-indigo-300 text-indigo-800 bg-indigo-50 hover:bg-indigo-100"
              >
                <Settings2 className="h-3.5 w-3.5 mr-1.5 text-indigo-600" />
                Modelli Trasparenza &amp; Privacy
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  setUnilavResult(null)
                  setOpenUnilav(true)
                }}
                className="h-8 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
              >
                <Upload className="h-3.5 w-3.5 mr-1.5" />
                Importa XML UNILAV
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={apriNuovoDipendente}
                className="h-8 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white"
              >
                <Plus className="h-3.5 w-3.5 mr-1" />
                Nuovo Dipendente
              </Button>
            </div>
          </div>

          {/* Mini-KPI */}
          <div className="flex flex-wrap items-center gap-3 pt-3 text-xs">
            <Badge variant="outline" className="bg-white">
              Dipendenti Attivi: <strong className="ml-1">{dati?.statistiche?.attivi ?? 0}</strong>
            </Badge>
            <Badge variant="outline" className="bg-white">
              Tempo Determinato: <strong className="ml-1">{dati?.statistiche?.tempoDeterminato ?? 0}</strong>
            </Badge>
            <Badge variant="outline" className={scadenzeInEvidenza.length > 0 ? 'bg-red-50 text-red-800 border-red-300' : 'bg-emerald-50 text-emerald-800 border-emerald-200'}>
              Scadenze Alert: <strong className="ml-1">{scadenzeInEvidenza.length}</strong>
            </Badge>
          </div>
        </CardHeader>

        {/* 3. ELENCO DIPENDENTI */}
        <CardContent className="p-0">
          {loading ? (
            <div className="py-12 text-center text-xs text-gray-500">Caricamento schede dipendenti...</div>
          ) : dipendenti.length === 0 ? (
            <div className="py-12 text-center space-y-3 px-4">
              <div className="h-12 w-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <Users className="h-6 w-6" />
              </div>
              <h4 className="font-semibold text-gray-800 text-sm">Nessun dipendente registrato per {aziendaNome}</h4>
              <p className="text-xs text-gray-500 max-w-md mx-auto">
                Carica un file <strong>XML UNILAV</strong> per compilare automaticamente tutta la scheda del dipendente, oppure inserisci un dipendente manualmente.
              </p>
              <div className="flex items-center justify-center gap-2 pt-1">
                <Button
                  size="sm"
                  onClick={() => {
                    setUnilavResult(null)
                    setOpenUnilav(true)
                  }}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs"
                >
                  <Upload className="h-3.5 w-3.5 mr-1.5" /> Importa XML UNILAV
                </Button>
                <Button size="sm" variant="outline" onClick={apriNuovoDipendente} className="text-xs">
                  <Plus className="h-3.5 w-3.5 mr-1" /> Inserisci Manualmente
                </Button>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50/75 text-xs">
                    <TableHead className="font-semibold">Dipendente</TableHead>
                    <TableHead className="font-semibold">Contratto &amp; Orario</TableHead>
                    <TableHead className="font-semibold">Assunzione / Scadenza</TableHead>
                    <TableHead className="font-semibold">CCNL &amp; Inquadramento</TableHead>
                    <TableHead className="font-semibold">UNILAV</TableHead>
                    <TableHead className="font-semibold text-right">Azioni</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dipendenti.map((d: any) => (
                    <TableRow key={d.id} className="hover:bg-gray-50/60 text-xs">
                      <TableCell>
                        <div className="font-bold text-gray-900">
                          {d.cognome} {d.nome}
                        </div>
                        <div className="text-[11px] text-gray-500 font-mono">{d.codiceFiscale}</div>
                        <Badge
                          className={
                            d.stato === 'ATTIVO'
                              ? 'bg-emerald-100 text-emerald-800 text-[10px] mt-1'
                              : 'bg-gray-100 text-gray-600 text-[10px] mt-1'
                          }
                        >
                          {d.stato}
                        </Badge>
                      </TableCell>

                      <TableCell>
                        <div className="font-semibold text-gray-800">{formatTipoContrattoLabel(d.tipoContratto)}</div>
                        <div className="text-[11px] text-gray-500">
                          {d.orarioTipo === 'PART_TIME' ? 'Part-Time' : 'Tempo Pieno'}
                          {d.oreSettimanali ? ` · ${d.oreSettimanali} ore/sett.` : ''}
                        </div>
                        {d.retribuzioneLordaMensile && (
                          <div className="text-[11px] text-indigo-700 font-medium">
                            Lordo: {formatEuro(d.retribuzioneLordaMensile)}/mese
                          </div>
                        )}
                      </TableCell>

                      <TableCell>
                        <div className="text-gray-700">
                          Dal <strong>{formatData(d.dataAssunzione)}</strong>
                        </div>
                        {d.dataScadenzaContratto ? (
                          <div className="mt-1">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold border ${
                                d.alertScadenza?.livello === 'SCADUTO' || d.alertScadenza?.livello === 'URGENTE'
                                  ? 'bg-red-100 text-red-800 border-red-300'
                                  : d.alertScadenza?.livello === 'IN_SCADENZA'
                                  ? 'bg-amber-100 text-amber-900 border-amber-300'
                                  : 'bg-blue-50 text-blue-800 border-blue-200'
                              }`}
                            >
                              <Calendar className="h-3 w-3" />
                              Scad. {formatData(d.dataScadenzaContratto)}
                              {d.alertScadenza?.giorniRimanenti !== null && d.alertScadenza?.giorniRimanenti <= 60
                                ? ` (${d.alertScadenza.giorniRimanenti < 0 ? 'SCADUTO' : `${d.alertScadenza.giorniRimanenti} gg`})`
                                : ''}
                            </span>
                          </div>
                        ) : (
                          <span className="text-[11px] text-gray-400">Nessuna scadenza</span>
                        )}

                        {/* Badge Proroghe Tempo Determinato (max 4) + tasto rapido +1 */}
                        {d.alertProroghe?.applicabile && (
                          <div className="mt-1 flex items-center gap-1 flex-wrap">
                            <span
                              className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                                d.alertProroghe.livello === 'CRITICO'
                                  ? 'bg-red-100 text-red-800 border-red-300'
                                  : d.alertProroghe.livello === 'ATTENZIONE'
                                  ? 'bg-amber-100 text-amber-900 border-amber-300'
                                  : 'bg-slate-100 text-slate-700 border-slate-200'
                              }`}
                            >
                              Proroghe: {d.alertProroghe.usate}/{d.alertProroghe.massimo}
                              {d.alertProroghe.livello === 'CRITICO' ? ' (ESAURITE!)' : ''}
                            </span>
                            {d.alertProroghe.usate < 4 && (
                              <button
                                type="button"
                                onClick={() => handleIncrementaProroga(d)}
                                className="text-[10px] px-1.5 py-0.5 rounded bg-white border border-blue-200 text-blue-700 hover:bg-blue-50 font-semibold"
                                title="Registra +1 proroga sul contratto a tempo determinato"
                              >
                                +1
                              </button>
                            )}
                          </div>
                        )}

                        {/* Badge Aliquota INPS Apprendista (Aziende <= 9 dip.) */}
                        {d.alertApprendista?.attivo && (
                          <div className="mt-1">
                            <span
                              className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                                d.alertApprendista.livello === 'CRITICO'
                                  ? 'bg-red-100 text-red-800 border-red-300'
                                  : 'bg-indigo-50 text-indigo-800 border-indigo-200'
                              }`}
                              title={d.alertApprendista.messaggio || ''}
                            >
                              INPS {d.alertApprendista.aliquotaAttuale}
                              {d.alertApprendista.dataProssimoScatto
                                ? ` → ${d.alertApprendista.dataProssimoScatto}`
                                : ''}
                            </span>
                          </div>
                        )}
                      </TableCell>

                      <TableCell>
                        <div className="font-medium text-gray-800">{d.ccnl || '—'}</div>
                        <div className="text-[11px] text-gray-500">
                          {[d.livelloInquadramento ? `Liv. ${d.livelloInquadramento}` : '', d.qualificaMansione || '']
                            .filter(Boolean)
                            .join(' · ') || '—'}
                        </div>
                      </TableCell>

                      <TableCell className="font-mono text-[11px] text-gray-600">
                        {d.codiceUnilav ? (
                          <div>
                            <span className="font-semibold text-emerald-800">{d.codiceUnilav}</span>
                            {d.tipoComunicazioneUnilav && (
                              <span className="block text-[10px] text-gray-400">{d.tipoComunicazioneUnilav}</span>
                            )}
                          </div>
                        ) : (
                          '—'
                        )}
                      </TableCell>

                      <TableCell className="text-right whitespace-nowrap space-x-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => apriGeneratoreLettera(d)}
                          className="h-7 text-[11px] text-blue-700 border-blue-200 bg-blue-50/50 hover:bg-blue-100"
                          title="Genera Lettera di Assunzione con Modello Trasparenza e Privacy allegati automaticamente"
                        >
                          <FileText className="h-3 w-3 mr-1" /> Lettera + Allegati
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => apriModificaDipendente(d)}
                          className="h-7 text-[11px]"
                        >
                          <Pencil className="h-3 w-3 mr-1" /> Scheda
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEliminaDipendente(d.id, `${d.cognome} ${d.nome}`)}
                          className="h-7 text-[11px] text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ─────────────────────────────────────────────────────────────
          MODAL 1: IMPORTA FILE XML UNILAV
         ───────────────────────────────────────────────────────────── */}
      <Dialog open={openUnilav} onOpenChange={setOpenUnilav}>
        <DialogContent className="max-w-2xl max-h-[88vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-emerald-900">
              <Upload className="h-5 w-5 text-emerald-600" />
              Importa Comunicazione Obbligatoria XML UNILAV
            </DialogTitle>
            <DialogDescription className="text-xs">
              Carica il file XML UNILAV (Assunzione, Proroga, Trasformazione o Cessazione). Il sistema estrae automaticamente anagrafica, contratto, CCNL, livello, orario e data di scadenza.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 text-xs">
            <div className="p-4 rounded-xl border-2 border-dashed border-emerald-300 bg-emerald-50/40 text-center space-y-2">
              <Label className="text-emerald-950 font-bold block text-sm">Seleziona File XML UNILAV</Label>
              <input
                type="file"
                accept=".xml"
                disabled={parsingUnilav}
                onChange={(e) => handleFileUnilavChange(e.target.files?.[0] || null)}
                className="text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-emerald-600 file:text-white hover:file:bg-emerald-700 cursor-pointer"
              />
              {parsingUnilav && <p className="text-emerald-700 font-medium">Lettura e decodifica XML UNILAV in corso...</p>}
            </div>

            {unilavResult?.estratti && (
              <div className="space-y-3">
                {unilavResult.dipendenteEsistente && (
                  <div className="p-3 rounded-lg bg-amber-50 border border-amber-300 text-amber-950">
                    <strong>Dipendente già presente in archivio:</strong> {unilavResult.dipendenteEsistente.cognome}{' '}
                    {unilavResult.dipendenteEsistente.nome}. Confermando verrà <strong>aggiornata</strong> la sua scheda esistente (utile per proroghe, trasformazioni o cessazioni).
                  </div>
                )}

                {unilavResult.estratti.avvisi?.length > 0 && (
                  <div className="p-2.5 rounded-lg bg-yellow-50 border border-yellow-200 text-yellow-900 space-y-0.5">
                    {unilavResult.estratti.avvisi.map((a: string, i: number) => (
                      <div key={i}>• {a}</div>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-lg bg-gray-50 border">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-gray-400">Lavoratore</span>
                    <p className="font-bold text-gray-900 text-sm">
                      {unilavResult.estratti.cognome} {unilavResult.estratti.nome}
                    </p>
                    <p className="font-mono text-gray-600">CF: {unilavResult.estratti.codiceFiscale || '—'}</p>
                    <p className="text-gray-600">
                      Nato/a: {unilavResult.estratti.luogoNascita || '—'} {unilavResult.estratti.dataNascita ? `il ${formatData(unilavResult.estratti.dataNascita)}` : ''}
                    </p>
                    <p className="text-gray-600">
                      Residenza: {[unilavResult.estratti.indirizzo, unilavResult.estratti.cap, unilavResult.estratti.comune].filter(Boolean).join(' ') || '—'}
                    </p>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase text-gray-400">Rapporto di Lavoro</span>
                    <p className="font-bold text-indigo-900">
                      {formatTipoContrattoLabel(unilavResult.estratti.tipoContratto)} ({unilavResult.estratti.tipoComunicazione})
                    </p>
                    <p className="text-gray-700">
                      Inizio: <strong>{unilavResult.estratti.dataAssunzione ? formatData(unilavResult.estratti.dataAssunzione) : '—'}</strong>
                      {unilavResult.estratti.dataScadenzaContratto && (
                        <> · Scadenza: <strong className="text-red-700">{formatData(unilavResult.estratti.dataScadenzaContratto)}</strong></>
                      )}
                    </p>
                    <p className="text-gray-600">
                      CCNL: {unilavResult.estratti.ccnl || '—'} · Livello: {unilavResult.estratti.livelloInquadramento || '—'}
                    </p>
                    <p className="text-gray-600">
                      Mansione: {unilavResult.estratti.qualificaMansione || '—'} · Ore: {unilavResult.estratti.oreSettimanali || '40'}/sett.
                    </p>
                    <p className="font-mono text-[11px] text-emerald-700">
                      Cod. UNILAV: {unilavResult.estratti.codiceUnilav || '—'}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setOpenUnilav(false)}>
              Annulla
            </Button>
            <Button
              size="sm"
              disabled={!unilavResult?.estratti}
              onClick={applicaDatiUnilav}
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
            >
              <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />
              Compila Scheda Dipendente
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─────────────────────────────────────────────────────────────
          MODAL 2: SCHEDA COMPLETA DIPENDENTE (Nuovo / Modifica)
         ───────────────────────────────────────────────────────────── */}
      <Dialog open={openScheda} onOpenChange={setOpenScheda}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <Briefcase className="h-5 w-5 text-blue-600" />
              {form.id ? `Scheda Dipendente: ${form.cognome} ${form.nome}` : `Nuova Scheda Dipendente — ${aziendaNome}`}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Dati anagrafici, inquadramento contrattuale, scadenza tempo determinato (con alert automatico) e dati UNILAV.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 text-xs">
            {/* Sezione 1: Anagrafica */}
            <div className="p-3 bg-gray-50 rounded-lg border space-y-3">
              <h4 className="font-bold text-gray-800 uppercase text-[11px] tracking-wider">1. Dati Anagrafici Lavoratore</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <Label>Cognome *</Label>
                  <Input value={form.cognome} onChange={(e) => setForm({ ...form, cognome: e.target.value })} className="bg-white text-xs" />
                </div>
                <div className="space-y-1">
                  <Label>Nome *</Label>
                  <Input value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} className="bg-white text-xs" />
                </div>
                <div className="space-y-1">
                  <Label>Codice Fiscale *</Label>
                  <Input value={form.codiceFiscale} onChange={(e) => setForm({ ...form, codiceFiscale: e.target.value.toUpperCase() })} className="bg-white text-xs font-mono" />
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="space-y-1">
                  <Label>Data Nascita</Label>
                  <Input type="date" value={form.dataNascita} onChange={(e) => setForm({ ...form, dataNascita: e.target.value })} className="bg-white text-xs" />
                </div>
                <div className="space-y-1">
                  <Label>Luogo Nascita</Label>
                  <Input value={form.luogoNascita} onChange={(e) => setForm({ ...form, luogoNascita: e.target.value })} className="bg-white text-xs" />
                </div>
                <div className="space-y-1">
                  <Label>Telefono</Label>
                  <Input value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value })} className="bg-white text-xs" />
                </div>
                <div className="space-y-1">
                  <Label>Email</Label>
                  <Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="bg-white text-xs" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="space-y-1 sm:col-span-2">
                  <Label>Indirizzo Residenza</Label>
                  <Input value={form.indirizzo} onChange={(e) => setForm({ ...form, indirizzo: e.target.value })} className="bg-white text-xs" />
                </div>
                <div className="space-y-1">
                  <Label>Comune</Label>
                  <Input value={form.comune} onChange={(e) => setForm({ ...form, comune: e.target.value })} className="bg-white text-xs" />
                </div>
                <div className="space-y-1">
                  <Label>IBAN Dipendente</Label>
                  <Input value={form.iban} onChange={(e) => setForm({ ...form, iban: e.target.value.toUpperCase() })} className="bg-white text-xs font-mono" />
                </div>
              </div>
            </div>

            {/* Sezione 2: Contratto & Scadenza */}
            <div className="p-3 bg-blue-50/40 rounded-lg border border-blue-100 space-y-3">
              <h4 className="font-bold text-blue-900 uppercase text-[11px] tracking-wider">2. Rapporto di Lavoro &amp; Scadenze</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <Label>Tipologia Contratto</Label>
                  <Select value={form.tipoContratto} onValueChange={(v) => setForm({ ...form, tipoContratto: v })}>
                    <SelectTrigger className="bg-white text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="TEMPO_INDETERMINATO">Tempo Indeterminato</SelectItem>
                      <SelectItem value="TEMPO_DETERMINATO">Tempo Determinato</SelectItem>
                      <SelectItem value="APPRENDISTATO">Apprendistato</SelectItem>
                      <SelectItem value="INTERMITTENTE">Intermittente / A chiamata</SelectItem>
                      <SelectItem value="TIROCINIO">Tirocinio / Stage</SelectItem>
                      <SelectItem value="COLLABORAZIONE">Collaborazione (Co.Co.Co.)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Data Assunzione *</Label>
                  <Input type="date" value={form.dataAssunzione} onChange={(e) => setForm({ ...form, dataAssunzione: e.target.value })} className="bg-white text-xs" />
                </div>
                <div className="space-y-1">
                  <Label className="text-red-700 font-semibold">Scadenza Contratto (Alert)</Label>
                  <Input type="date" value={form.dataScadenzaContratto} onChange={(e) => setForm({ ...form, dataScadenzaContratto: e.target.value })} className="bg-white text-xs border-red-200" />
                </div>
              </div>

              {form.tipoContratto === 'TEMPO_DETERMINATO' && (
                <div className={`p-2.5 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                  Number(form.numeroProroghe || 0) >= 4
                    ? 'bg-red-50 border-red-300 text-red-900'
                    : Number(form.numeroProroghe || 0) === 3
                    ? 'bg-amber-50 border-amber-300 text-amber-900'
                    : 'bg-white border-blue-200 text-gray-800'
                }`}>
                  <div className="text-[11px]">
                    <span className="font-bold">Contatore Proroghe Tempo Determinato (max 4 — Art. 21 D.Lgs. 81/2015)</span>
                    <p className="text-[10px] opacity-80">
                      {Number(form.numeroProroghe || 0) >= 4
                        ? "ATTENZIONE: 4/4 proroghe esaurite! Nessun'altra proroga consentita (rischio trasformazione a Tempo Indeterminato)."
                        : Number(form.numeroProroghe || 0) === 3
                        ? 'Ultima proroga disponibile (3/4 già effettuate).'
                        : 'Si incrementa automaticamente caricando un XML UNILAV di Proroga o dal tasto +1 in elenco.'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Label className="text-[11px] font-semibold whitespace-nowrap">N. Proroghe:</Label>
                    <Input
                      type="number"
                      min={0}
                      max={10}
                      value={form.numeroProroghe}
                      onChange={(e) => setForm({ ...form, numeroProroghe: e.target.value })}
                      className="w-20 bg-white text-xs font-bold text-center"
                    />
                    <span className="text-xs font-semibold">/ 4</span>
                  </div>
                </div>
              )}

              {form.tipoContratto === 'APPRENDISTATO' && (() => {
                const nAttivi = dipendenti.filter((d: any) => d.stato === 'ATTIVO').length;
                return (
                  <div className="p-2.5 rounded-lg border bg-amber-50 border-amber-300 text-amber-950 text-[11px]">
                    <span className="font-bold">
                      Apprendistato — Monitoraggio Aliquota INPS carico ditta (L. 183/2011, aziende ≤ 9 dip.)
                    </span>
                    <p className="text-[10px] mt-0.5 text-amber-900">
                      Organico attivo attuale: <strong>{nAttivi}</strong> dipendenti.{' '}
                      {nAttivi <= 9
                        ? "Sotto la soglia dei 9 dipendenti: 1° anno 1,5% → fine 1° anno alert rosso per passaggio al 3% → fine 2° anno alert rosso per passaggio all'aliquota ordinaria apprendisti (10%)."
                        : "Sopra i 9 dipendenti: si applica direttamente l'aliquota apprendisti ordinaria (10%)."}
                    </p>
                  </div>
                );
              })()}

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="space-y-1">
                  <Label>Orario</Label>
                  <Select value={form.orarioTipo} onValueChange={(v) => setForm({ ...form, orarioTipo: v })}>
                    <SelectTrigger className="bg-white text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="TEMPO_PIENO">Tempo Pieno</SelectItem>
                      <SelectItem value="PART_TIME">Part-Time</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Ore Settimanali</Label>
                  <Input type="number" step="0.5" value={form.oreSettimanali} onChange={(e) => setForm({ ...form, oreSettimanali: e.target.value })} className="bg-white text-xs" />
                </div>
                <div className="space-y-1">
                  <Label>Stato Rapporto</Label>
                  <Select value={form.stato} onValueChange={(v) => setForm({ ...form, stato: v })}>
                    <SelectTrigger className="bg-white text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ATTIVO">Attivo</SelectItem>
                      <SelectItem value="SOSPESO">Sospeso</SelectItem>
                      <SelectItem value="CESSATO">Cessato</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Codice UNILAV</Label>
                  <Input value={form.codiceUnilav} onChange={(e) => setForm({ ...form, codiceUnilav: e.target.value })} placeholder="es. 0303026..." className="bg-white text-xs font-mono" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <Label>CCNL Applicato</Label>
                  <Input value={form.ccnl} onChange={(e) => setForm({ ...form, ccnl: e.target.value })} placeholder="es. Metalmeccanico Artigianato" className="bg-white text-xs" />
                </div>
                <div className="space-y-1">
                  <Label>Livello / Inquadramento</Label>
                  <Input value={form.livelloInquadramento} onChange={(e) => setForm({ ...form, livelloInquadramento: e.target.value })} placeholder="es. 4° Livello" className="bg-white text-xs" />
                </div>
                <div className="space-y-1">
                  <Label>Qualifica / Mansione</Label>
                  <Input value={form.qualificaMansione} onChange={(e) => setForm({ ...form, qualificaMansione: e.target.value })} placeholder="es. Elettricista impiantista" className="bg-white text-xs" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <Label>Retribuzione Lorda Mensile (€)</Label>
                  <Input type="number" step="0.01" value={form.retribuzioneLordaMensile} onChange={(e) => setForm({ ...form, retribuzioneLordaMensile: e.target.value })} placeholder="es. 1850.00" className="bg-white text-xs" />
                </div>
                <div className="space-y-1">
                  <Label>Periodo di Prova</Label>
                  <Input value={form.periodoProva} onChange={(e) => setForm({ ...form, periodoProva: e.target.value })} placeholder="es. 30 giorni di effettivo lavoro" className="bg-white text-xs" />
                </div>
                <div className="space-y-1">
                  <Label>Sede di Lavoro</Label>
                  <Input value={form.sedeLavoro} onChange={(e) => setForm({ ...form, sedeLavoro: e.target.value })} className="bg-white text-xs" />
                </div>
              </div>

              <div className="space-y-1">
                <Label>Note Retributive / Superminimo / Condizioni Particolari</Label>
                <Input value={form.noteRetribuzione} onChange={(e) => setForm({ ...form, noteRetribuzione: e.target.value })} placeholder="es. Superminimo assorbibile € 150,00 mensili; buoni pasto..." className="bg-white text-xs" />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setOpenScheda(false)}>
              Annulla
            </Button>
            <Button size="sm" onClick={handleSalvaDipendente} disabled={salvando} className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold">
              {salvando ? 'Salvataggio...' : 'Salva Scheda Dipendente'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─────────────────────────────────────────────────────────────
          MODAL 3: GENERATORE LETTERA DI ASSUNZIONE + ALLEGATI AUTOMATICI
         ───────────────────────────────────────────────────────────── */}
      <Dialog open={openLettera} onOpenChange={setOpenLettera}>
        <DialogContent className="max-w-3xl max-h-[88vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-blue-900">
              <FileCheck2 className="h-5 w-5 text-blue-600" />
              Genera Lettera di Assunzione — {dipendenteLettera?.cognome} {dipendenteLettera?.nome}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Personalizza eventuali condizioni retributive per questo dipendente. Il Modello Trasparenza (D.Lgs. 104/2022) e l&apos;Informativa Privacy vengono allegati automaticamente nel fascicolo pronto da firmare.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Retribuzione Lorda Mensile (personalizzabile)</Label>
                <Input
                  value={overrideLettera.retribuzioneLordaMensile}
                  onChange={(e) => setOverrideLettera({ ...overrideLettera, retribuzioneLordaMensile: e.target.value })}
                  placeholder="es. € 1.850,00 lordi mensili"
                  className="text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label>Periodo di Prova</Label>
                <Input
                  value={overrideLettera.periodoProva}
                  onChange={(e) => setOverrideLettera({ ...overrideLettera, periodoProva: e.target.value })}
                  placeholder="es. 30 giorni lavorativi"
                  className="text-xs"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label>Dettagli Retributivi Aggiuntivi (Superminimo, Indennità, Premio...)</Label>
              <Input
                value={overrideLettera.noteRetribuzione}
                onChange={(e) => setOverrideLettera({ ...overrideLettera, noteRetribuzione: e.target.value })}
                placeholder="es. Oltre superminimo individuale di € 200,00..."
                className="text-xs"
              />
            </div>

            {/* Editor Modificabile Lettera di Assunzione (lavorabile direttamente prima della stampa o export .doc) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="font-bold text-blue-950">
                  Testo Lettera di Assunzione (Lavorabile e modificabile liberamente)
                </Label>
                <span className="text-[10px] text-gray-500">
                  Puoi aggiungere clausole particolari, turni, patti o differenziazioni qui sotto
                </span>
              </div>
              <textarea
                rows={9}
                value={testoLetteraModificabile}
                onChange={(e) => setTestoLetteraModificabile(e.target.value)}
                className="w-full rounded-md border border-blue-200 bg-white p-2.5 text-xs font-sans leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Allegati Automatici */}
            <div className="p-3.5 rounded-lg bg-emerald-50/70 border border-emerald-200 space-y-2.5">
              <div className="font-bold text-emerald-950 flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Allegati Automatici alla Lettera di Assunzione
              </div>

              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allegaTrasparenza}
                  onChange={(e) => setAllegaTrasparenza(e.target.checked)}
                  className="mt-0.5 rounded text-emerald-600 h-4 w-4"
                />
                <div className="flex-1 space-y-1">
                  <span className="font-semibold text-gray-900 block">
                    Allega automaticamente Modello Decreto Trasparenza (D.Lgs. 104/2022)
                  </span>
                  <span className="text-[11px] text-gray-600 block">
                    Include le schede ufficiali Rausei con tabelle retributive, prova, orari, ferie/ROL, preavviso e fondi bilaterali.
                  </span>
                  {allegaTrasparenza && (
                    <Select value={schedaCcnlScelta} onValueChange={setSchedaCcnlScelta}>
                      <SelectTrigger className="h-8 text-xs bg-white mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="AUTO">Automatico da CCNL del dipendente (UNILAV)</SelectItem>
                        {SCHEDE_CCNL_TRASPARENZA.map((s) => (
                          <SelectItem key={s.codiceCnel} value={s.codiceCnel}>
                            {s.codiceCnel} — {s.titolo.split('(')[0].trim()}
                          </SelectItem>
                        ))}
                        <SelectItem value="GENERICO">Modello Trasparenza Generico dello Studio</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                </div>
              </label>

              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allegaPrivacy}
                  onChange={(e) => setAllegaPrivacy(e.target.checked)}
                  className="mt-0.5 rounded text-emerald-600 h-4 w-4"
                />
                <div>
                  <span className="font-semibold text-gray-900 block">
                    Allega automaticamente Informativa Privacy Dipendente (GDPR Art. 13)
                  </span>
                  <span className="text-[11px] text-gray-600">
                    Pre-compilata con i dati del Titolare ({aziendaNome}) e dichiarazione di presa visione per la firma.
                  </span>
                </div>
              </label>

              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allegaTrattamentoIntegrativo}
                  onChange={(e) => setAllegaTrattamentoIntegrativo(e.target.checked)}
                  className="mt-0.5 rounded text-emerald-600 h-4 w-4"
                />
                <div>
                  <span className="font-semibold text-gray-900 block">
                    Allega Informativa + Modulo Scelta Trattamento Integrativo (Art. 1 D.L. 3/2020)
                  </span>
                  <span className="text-[11px] text-gray-600">
                    Pre-compilato con i dati aziendali e del dipendente (scelta erogazione mensile / conguaglio / rinuncia).
                  </span>
                </div>
              </label>

              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allegaTfr2}
                  onChange={(e) => setAllegaTfr2(e.target.checked)}
                  className="mt-0.5 rounded text-emerald-600 h-4 w-4"
                />
                <div>
                  <span className="font-semibold text-gray-900 block">
                    Allega Modulo Scelta Destinazione TFR (Modello TFR2 — D.Lgs. 252/2005)
                  </span>
                  <span className="text-[11px] text-gray-600">
                    Pre-compilato con Datore di Lavoro, Dipendente, C.F. e Data Assunzione (scelta TFR in azienda o Fondo Pensione).
                  </span>
                </div>
              </label>

              <div className="pt-1 flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 text-[11px]"
                  onClick={() => {
                    setAllegaTrasparenza(false)
                    setAllegaPrivacy(false)
                    setAllegaTrattamentoIntegrativo(false)
                    setAllegaTfr2(false)
                  }}
                >
                  Solo Lettera di Assunzione (togli allegati)
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 text-[11px]"
                  onClick={() => {
                    setAllegaTrasparenza(true)
                    setAllegaPrivacy(true)
                    setAllegaTrattamentoIntegrativo(true)
                    setAllegaTfr2(true)
                  }}
                >
                  Seleziona tutto il Kit Assunzione
                </Button>
              </div>
            </div>
          </div>

          <DialogFooter className="flex justify-between sm:justify-between gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setOpenLettera(false)
                apriEditorModelli('MODELLO_TRASPARENZA')
              }}
              className="text-xs text-indigo-700"
            >
              Modifica Testi Standard
            </Button>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => setOpenLettera(false)}>
                Chiudi
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleScaricaWordFascicolo}
                className="border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-semibold"
              >
                <FileText className="h-3.5 w-3.5 mr-1.5" />
                Scarica Word / LibreOffice (.doc)
              </Button>
              <Button
                size="sm"
                onClick={handleStampaFascicoloAssunzione}
                className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
              >
                <Printer className="h-3.5 w-3.5 mr-1.5" />
                Stampa Fascicolo PDF
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─────────────────────────────────────────────────────────────
          MODAL 4: EDITOR MODELLI STUDIO (Trasparenza, Privacy, Lettera)
         ───────────────────────────────────────────────────────────── */}
      <Dialog open={openEditorModelli} onOpenChange={setOpenEditorModelli}>
        <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-indigo-900">
              <Settings2 className="h-5 w-5 text-indigo-600" />
              Modelli Documentali Paghe dello Studio (Allegati Automatici)
            </DialogTitle>
            <DialogDescription className="text-xs">
              Personalizza il testo del Modello Trasparenza (D.Lgs. 104/2022), della Privacy Dipendente e della Lettera di Assunzione. I segnaposto come {'{{DIPENDENTE_NOME_COMPLETO}}'}, {'{{RETRIBUZIONE_MENSILE}}'}, {'{{CCNL}}'} vengono compilati in automatico.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs flex-1 overflow-y-auto">
            <div className="flex flex-wrap gap-2">
              {[
                { codice: 'LETTERA_ASSUNZIONE', label: 'Lettera di Assunzione' },
                { codice: 'MODELLO_TRASPARENZA', label: 'Modello Trasparenza (D.Lgs. 104/2022)' },
                { codice: 'PRIVACY_DIPENDENTE', label: 'Privacy Dipendente (GDPR)' },
              ].map((t) => (
                <Button
                  key={t.codice}
                  type="button"
                  size="sm"
                  variant={modelloAttivoCodice === t.codice ? 'default' : 'outline'}
                  onClick={() => cambiaModelloInEditor(t.codice)}
                  className="text-xs h-8"
                >
                  {t.label}
                </Button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="flex-1 space-y-1">
                <Label>Titolo Modello</Label>
                <Input value={editorTitolo} onChange={(e) => setEditorTitolo(e.target.value)} className="text-xs bg-white" />
              </div>
              {modelloAttivoCodice !== 'LETTERA_ASSUNZIONE' && (
                <label className="flex items-center gap-2 cursor-pointer pt-5 font-semibold text-emerald-800">
                  <input
                    type="checkbox"
                    checked={editorAllegaAuto}
                    onChange={(e) => setEditorAllegaAuto(e.target.checked)}
                    className="rounded text-emerald-600 h-4 w-4"
                  />
                  Allega automaticamente alle lettere
                </label>
              )}
            </div>

            <div className="space-y-1">
              <Label>Contenuto del Modello</Label>
              <textarea
                rows={14}
                value={editorContenuto}
                onChange={(e) => setEditorContenuto(e.target.value)}
                className="w-full rounded-md border border-gray-300 p-3 font-mono text-[11px] leading-relaxed bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setOpenEditorModelli(false)}>
              Chiudi
            </Button>
            <Button
              size="sm"
              onClick={handleSalvaModello}
              disabled={salvandoModello}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
            >
              {salvandoModello ? 'Salvataggio...' : 'Salva Modello Studio'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─────────────────────────────────────────────────────────────
          MODAL 5: AUTOCOMPILAZIONE LETTERE DA FORMULARIO IA DELLO STUDIO
         ───────────────────────────────────────────────────────────── */}
      <Dialog open={openFormularioIa} onOpenChange={setOpenFormularioIa}>
        <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-purple-900">
              <Sparkles className="h-5 w-5 text-purple-600" />
              Autocompilazione Lettere da Formulario dello Studio (IA Locale)
            </DialogTitle>
            <DialogDescription className="text-xs">
              Compila automaticamente lettere e atti paghe (Proroga, Distacco, Trasformazione, Smart Working, Contestazione, Variazione Orario) prendendo tutti i dati di {aziendaNome} e del dipendente scelto: cerca prima nei tuoi Formulari caricati in Biblioteca IA e, se non presenti, usa i Modelli Giuslavoristici Standard dello Studio.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs flex-1 overflow-y-auto">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-purple-50/50 rounded-lg border border-purple-200">
              <div className="space-y-1">
                <Label>Dipendente di Riferimento *</Label>
                <Select value={formAutoIa.employeeId} onValueChange={(v) => setFormAutoIa({ ...formAutoIa, employeeId: v })}>
                  <SelectTrigger className="bg-white text-xs h-8"><SelectValue placeholder="Seleziona dipendente..." /></SelectTrigger>
                  <SelectContent>
                    {dipendenti.map((d: any) => (
                      <SelectItem key={d.id} value={d.id}>
                        {d.cognome} {d.nome} ({d.codiceFiscale})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label>Formulario / Documento nella Biblioteca IA</Label>
                <Select value={formAutoIa.documentId} onValueChange={(v) => setFormAutoIa({ ...formAutoIa, documentId: v })}>
                  <SelectTrigger className="bg-white text-xs h-8"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="AUTO">Ricerca Automatica in tutti i Formulari</SelectItem>
                    {formulariDisponibili.map((doc: any) => (
                      <SelectItem key={doc.id} value={doc.id}>
                        {doc.titolo} ({doc.categoria})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Che lettera / atto vuoi estrarre e autocompilare dal formulario?</Label>
              <Input
                value={formAutoIa.richiesta}
                onChange={(e) => setFormAutoIa({ ...formAutoIa, richiesta: e.target.value })}
                placeholder="es. Lettera di proroga tempo determinato, Trasformazione a tempo indeterminato, Contestazione disciplinare..."
                className="text-xs bg-white"
              />
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {[
                  'Lettera di proroga contratto a tempo determinato',
                  'Lettera di distacco temporaneo lavoratore (Art. 30 D.Lgs. 276/2003)',
                  'Trasformazione da tempo determinato a indeterminato',
                  'Lettera di assunzione con patto di prova',
                  'Variazione orario (Part-Time / Full-Time)',
                  'Accordo di lavoro agile / smart working',
                  'Contestazione disciplinare',
                ].map((sug) => (
                  <button
                    key={sug}
                    type="button"
                    onClick={() => setFormAutoIa({ ...formAutoIa, richiesta: sug })}
                    className="text-[11px] px-2 py-0.5 rounded-full bg-gray-100 hover:bg-purple-100 text-gray-700 border border-gray-200"
                  >
                    {sug}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <Label>Istruzioni / Dati Variabili Aggiuntivi (opzionale — es. nuova scadenza, superminimo)</Label>
              <Input
                value={formAutoIa.istruzioniExtra}
                onChange={(e) => setFormAutoIa({ ...formAutoIa, istruzioniExtra: e.target.value })}
                placeholder="es. Proroga fino al 31/12/2027 alle medesime condizioni retributive..."
                className="text-xs bg-white"
              />
            </div>

            <div className="flex justify-end">
              <Button
                type="button"
                size="sm"
                onClick={handleCompilaDaFormularioIa}
                disabled={compilandoIa || !formAutoIa.employeeId}
                className="bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold"
              >
                <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                {compilandoIa ? 'Autocompilazione in corso...' : 'Compila Lettera Automaticamente'}
              </Button>
            </div>

            {risultatoAutoIa && (
              <div className="space-y-1.5 pt-2 border-t">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-purple-900">
                    Anteprima Lettera Autocompilata (modificabile prima della stampa)
                  </span>
                  <span className="text-gray-400">
                    Fonte: {risultatoAutoIa.fonte} · {risultatoAutoIa.motore}
                  </span>
                </div>
                <textarea
                  rows={12}
                  value={risultatoAutoIa.testo}
                  onChange={(e) => setRisultatoAutoIa({ ...risultatoAutoIa, testo: e.target.value })}
                  className="w-full rounded-md border border-purple-200 p-3 font-mono text-[11px] leading-relaxed bg-white focus:outline-none focus:ring-1 focus:ring-purple-500"
                />
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setOpenFormularioIa(false)}>
              Chiudi
            </Button>
            {risultatoAutoIa && (
              <Button
                size="sm"
                onClick={handleStampaLetteraIa}
                className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
              >
                <Printer className="h-3.5 w-3.5 mr-1.5" />
                Stampa / Salva PDF
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─────────────────────────────────────────────────────────────
          MODAL 6: VERIFICA BUSTA PAGA PDF CON IA + NORMATIVA / HARD DISK
         ───────────────────────────────────────────────────────────── */}
      <Dialog open={openVerificaBusta} onOpenChange={setOpenVerificaBusta}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-amber-950">
              <ShieldCheck className="h-5 w-5 text-amber-600" />
              Verifica Busta Paga (Cedolino PDF) con Agente IA &amp; Normativa Studio
            </DialogTitle>
            <DialogDescription className="text-xs">
              Carica la busta paga in PDF. L&apos;Agente controlla la coerenza con la scheda dipendente, rileva malattia/assenze/straordinari/contributi e consulta automaticamente i CCNL e la normativa indicizzata dal tuo archivio.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleVerificaBustaPaga} className="space-y-4 py-2 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-amber-50/50 rounded-lg border border-amber-200">
              <div className="space-y-1">
                <Label>Dipendente (opzionale per controllo incrociato)</Label>
                <Select value={bustaEmployeeId} onValueChange={setBustaEmployeeId}>
                  <SelectTrigger className="bg-white text-xs h-8"><SelectValue placeholder="Seleziona dipendente..." /></SelectTrigger>
                  <SelectContent>
                    {dipendenti.map((d: any) => (
                      <SelectItem key={d.id} value={d.id}>
                        {d.cognome} {d.nome} ({d.ccnl || d.codiceFiscale})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>File PDF Busta Paga (Cedolino) *</Label>
                <input
                  type="file"
                  accept=".pdf"
                  onChange={(e) => setBustaFile(e.target.files?.[0] || null)}
                  className="text-xs file:mr-2 file:py-1 file:px-2.5 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-amber-600 file:text-white hover:file:bg-amber-700 cursor-pointer"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label>Controllo Specifico (opzionale — es. malattia, carenza, straordinari, TFR)</Label>
              <Input
                value={bustaQuesito}
                onChange={(e) => setBustaQuesito(e.target.value)}
                placeholder="es. Verifica se l'indennità di malattia e i giorni di carenza rispettano il CCNL..."
                className="text-xs bg-white"
              />
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                size="sm"
                disabled={verificandoBusta || !bustaFile}
                className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold"
              >
                <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                {verificandoBusta ? 'Analisi cedolino e normativa in corso...' : 'Avvia Verifica Busta Paga'}
              </Button>
            </div>

            {risultatoBusta && (
              <div className="space-y-3 pt-2 border-t">
                <div
                  className={`p-3.5 rounded-lg border ${
                    risultatoBusta.statoGlobale === 'CONFORME'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                      : risultatoBusta.statoGlobale === 'ANOMALIE'
                      ? 'bg-red-50 border-red-200 text-red-950'
                      : 'bg-amber-50 border-amber-200 text-amber-950'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-sm">
                      Esito Verifica: {risultatoBusta.statoGlobale}
                    </span>
                    <span className="text-[10px] opacity-75">Motore: {risultatoBusta.motore}</span>
                  </div>
                  <p className="whitespace-pre-line leading-relaxed">{risultatoBusta.parereIa}</p>
                </div>

                {risultatoBusta.rilievi?.length > 0 && (
                  <div className="space-y-1.5">
                    <h5 className="font-bold text-gray-700 uppercase text-[11px]">Controlli Eseguiti sul Cedolino</h5>
                    {risultatoBusta.rilievi.map((r: any, idx: number) => (
                      <div key={idx} className="p-2.5 rounded border bg-white flex items-start gap-2">
                        <Badge
                          className={
                            r.esito === 'OK'
                              ? 'bg-emerald-100 text-emerald-800 text-[10px]'
                              : r.esito === 'ERRORE'
                              ? 'bg-red-600 text-white text-[10px]'
                              : 'bg-amber-100 text-amber-900 text-[10px]'
                          }
                        >
                          {r.esito}
                        </Badge>
                        <div>
                          <span className="font-bold text-gray-900 block">{r.titolo}</span>
                          <span className="text-gray-600">{r.dettaglio}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {risultatoBusta.riferimentiNormativi?.length > 0 && (
                  <div className="space-y-1.5">
                    <h5 className="font-bold text-emerald-900 uppercase text-[11px]">
                      📚 Estratti Trovati nella Normativa / Hard Disk dello Studio
                    </h5>
                    {risultatoBusta.riferimentiNormativi.map((n: any, idx: number) => (
                      <div key={idx} className="p-2.5 rounded border border-emerald-200 bg-emerald-50/40 space-y-1">
                        <div className="font-bold text-emerald-950">
                          {n.titolo} <span className="font-normal text-emerald-700">({n.fonte})</span>
                        </div>
                        <p className="text-[11px] text-gray-700 italic">«...{n.estratto}...»</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" size="sm" onClick={() => setOpenVerificaBusta(false)}>
                Chiudi
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
