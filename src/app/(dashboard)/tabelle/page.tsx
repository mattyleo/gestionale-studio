// src/app/(dashboard)/tabelle/page.tsx
// Archivio Centralizzato Tabelle di Studio:
// Comuni ANPR, Province, Regioni F24, Stati Esteri, Codici ATECO 2025/2022,
// Causali Contabili IVA/NO IVA e Piani dei Conti per tutti i regimi.

'use client'

import * as React from 'react'
import {
  Database,
  Search,
  MapPin,
  Globe,
  Building2,
  BookOpen,
  FileSpreadsheet,
  ListChecks,
  Flag,
} from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

type TabTipo = 'comuni' | 'province' | 'regioni' | 'stati' | 'ateco' | 'causali' | 'piani-conti' | 'codici-iva' | 'tributi-f24' | 'sedi-inps'

export default function ArchivioTabellePage() {
  const [tab, setTab] = React.useState<TabTipo>('piani-conti')
  const [cerca, setCerca] = React.useState('')
  const [regimePdc, setRegimePdc] = React.useState('ORDINARIO')
  const [loading, setLoading] = React.useState(false)
  const [righe, setRighe] = React.useState<any[]>([])
  const [conteggi, setConteggi] = React.useState<any>({})
  const [regimiDisponibili, setRegimiDisponibili] = React.useState<any[]>([])

  const carica = React.useCallback(async () => {
    setLoading(true)
    try {
      const qs = new URLSearchParams({ tipo: tab, cerca, regime: regimePdc })
      const res = await fetch(`/api/tabelle?${qs.toString()}`)
      const json = await res.json()
      if (res.ok) {
        setRighe(json.righe || [])
        setConteggi(json.conteggi || {})
        if (json.regimiDisponibili) setRegimiDisponibili(json.regimiDisponibili)
      }
    } finally {
      setLoading(false)
    }
  }, [tab, cerca, regimePdc])

  React.useEffect(() => {
    const t = setTimeout(() => carica(), 180)
    return () => clearTimeout(t)
  }, [carica])

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Database className="h-6 w-6 text-blue-600" />
            Archivio Tabelle Ufficiali dello Studio
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Archivio centralizzato di tutti i codici ufficiali integrati nel gestionale: Piani dei Conti per ogni regime, Causali Contabili, Comuni ANPR, Province, Regioni F24, Stati Esteri e Codici ATECO 2025/2022.
          </p>
        </div>
      </div>

      {/* KPI Riepilogo Tabelle Caricate */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
        {[
          { k: 'piani-conti' as TabTipo, label: 'Piani dei Conti', val: conteggi.pianiConti || 127, icon: BookOpen, col: 'text-indigo-700' },
          { k: 'causali' as TabTipo, label: 'Causali IVA/NO IVA', val: conteggi.causali || 70, icon: ListChecks, col: 'text-purple-700' },
          { k: 'ateco' as TabTipo, label: 'ATECO 2025/22', val: conteggi.ateco || 3364, icon: FileSpreadsheet, col: 'text-emerald-700' },
          { k: 'comuni' as TabTipo, label: 'Comuni ANPR', val: conteggi.comuni || 7894, icon: MapPin, col: 'text-blue-700' },
          { k: 'province' as TabTipo, label: 'Province IT', val: conteggi.province || 107, icon: Building2, col: 'text-sky-700' },
          { k: 'regioni' as TabTipo, label: 'Regioni F24', val: conteggi.regioni || 21, icon: Flag, col: 'text-amber-700' },
          { k: 'stati' as TabTipo, label: 'Stati Esteri', val: conteggi.statiEsteri || 238, icon: Globe, col: 'text-teal-700' },
        ].map((item) => {
          const Icon = item.icon
          const attivo = tab === item.k
          return (
            <button
              key={item.k}
              type="button"
              onClick={() => {
                setTab(item.k)
                setCerca('')
              }}
              className={`p-3 rounded-lg border text-left transition-all ${
                attivo ? 'bg-blue-50 border-blue-500 shadow-sm' : 'bg-white hover:bg-gray-50 border-gray-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <Icon className={`h-4 w-4 ${item.col}`} />
                <span className={`text-lg font-bold font-mono ${item.col}`}>{item.val.toLocaleString('it-IT')}</span>
              </div>
              <div className="text-[11px] font-semibold text-gray-700 mt-1">{item.label}</div>
            </button>
          )
        })}
      </div>

      <Card className="border shadow-sm">
        <CardHeader className="pb-3 border-b bg-gray-50/70">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <Tabs value={tab} onValueChange={(v) => { setTab(v as TabTipo); setCerca('') }}>
              <TabsList className="flex flex-wrap h-auto gap-1 bg-white border p-1">
                <TabsTrigger value="piani-conti" className="text-xs">Piani dei Conti</TabsTrigger>
                <TabsTrigger value="causali" className="text-xs">Causali</TabsTrigger>
                <TabsTrigger value="codici-iva" className="text-xs">Codici IVA</TabsTrigger>
                <TabsTrigger value="tributi-f24" className="text-xs">Tributi F24</TabsTrigger>
                <TabsTrigger value="sedi-inps" className="text-xs">Sedi INPS</TabsTrigger>
                <TabsTrigger value="ateco" className="text-xs">ATECO 2025/22</TabsTrigger>
                <TabsTrigger value="comuni" className="text-xs">Comuni ANPR</TabsTrigger>
                <TabsTrigger value="province" className="text-xs">Province</TabsTrigger>
                <TabsTrigger value="regioni" className="text-xs">Regioni F24</TabsTrigger>
                <TabsTrigger value="stati" className="text-xs">Stati Esteri</TabsTrigger>
              </TabsList>
            </Tabs>

            <div className="flex flex-wrap items-center gap-2">
              {tab === 'piani-conti' && (
                <Select value={regimePdc} onValueChange={setRegimePdc}>
                  <SelectTrigger className="h-9 w-64 text-xs bg-white font-semibold">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(regimiDisponibili.length > 0
                      ? regimiDisponibili
                      : [
                          { codice: 'ORDINARIO', nome: 'Contabilità Ordinaria PMI (CEE)', totale: 75 },
                          { codice: 'SRLS_MICRO', nome: 'SRLS Microimprese (Art. 2435-ter)', totale: 22 },
                          { codice: 'SEMPLIFICATO', nome: 'Contabilità Semplificata (Cassa / Presunzione)', totale: 19 },
                          { codice: 'FORFETTARIO', nome: 'Regime Forfetario (Civilistico)', totale: 11 },
                        ]
                    ).map((r: any) => (
                      <SelectItem key={r.codice} value={r.codice} className="text-xs">
                        {r.nome} ({r.totale})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}

              <div className="relative w-64">
                <Search className="h-4 w-4 text-gray-400 absolute left-2.5 top-2.5" />
                <Input
                  value={cerca}
                  onChange={(e) => setCerca(e.target.value)}
                  placeholder="Cerca codice o descrizione..."
                  className="pl-8 h-9 text-xs bg-white"
                />
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
            {loading ? (
              <div className="py-12 text-center text-xs text-gray-500">Caricamento tabella in corso...</div>
            ) : tab === 'piani-conti' ? (
              <Table>
                <TableHeader className="sticky top-0 bg-gray-100">
                  <TableRow className="text-xs">
                    <TableHead>Mastro</TableHead>
                    <TableHead>Codice Sottoconto</TableHead>
                    <TableHead>Descrizione Sottoconto</TableHead>
                    <TableHead>Natura / Sez.</TableHead>
                    <TableHead>Rif. CEE / Fiscale</TableHead>
                    <TableHead>Note Operative</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {righe.map((r: any, i: number) => (
                    <TableRow key={`${r.codice}-${i}`} className="text-xs">
                      <TableCell className="text-gray-600">
                        <span className="font-mono font-bold">{r.mastroCodice}</span> {r.mastroNome}
                      </TableCell>
                      <TableCell className="font-mono font-bold text-indigo-800">{r.codice}</TableCell>
                      <TableCell className="font-medium text-gray-900">{r.nome}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-[10px]">
                          {r.natura} • {r.sezione}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-[11px] text-blue-700">{r.riferimentoFiscale || '—'}</TableCell>
                      <TableCell className="text-gray-600 max-w-xs">{r.note || '—'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : tab === 'causali' ? (
              <Table>
                <TableHeader className="sticky top-0 bg-gray-100">
                  <TableRow className="text-xs">
                    <TableHead>Codice</TableHead>
                    <TableHead>Descrizione Causale</TableHead>
                    <TableHead>Registro</TableHead>
                    <TableHead>Gemella</TableHead>
                    <TableHead>Segno IVA</TableHead>
                    <TableHead>Note Operative</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {righe.map((r: any) => (
                    <TableRow key={r.codice} className="text-xs">
                      <TableCell className="font-mono font-bold text-indigo-800">{r.codice}</TableCell>
                      <TableCell className="font-medium">{r.descrizione}</TableCell>
                      <TableCell><Badge variant="secondary" className="font-mono text-[10px]">{r.registroDefault}</Badge></TableCell>
                      <TableCell>
                        {r.registroGemello ? (
                          <Badge className="bg-purple-100 text-purple-800 text-[10px]">⇄ {r.registroGemello}</Badge>
                        ) : '—'}
                      </TableCell>
                      <TableCell>
                        {r.segnoIva === -1 ? (
                          <Badge className="bg-rose-100 text-rose-800 text-[10px]">Storno (−)</Badge>
                        ) : r.segnoIva === 0 ? (
                          <Badge variant="outline" className="text-[10px]">NO IVA / Cassa</Badge>
                        ) : (
                          <Badge className="bg-emerald-100 text-emerald-800 text-[10px]">Normale (+)</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-gray-600 max-w-sm">{r.noteOperative}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : tab === 'ateco' ? (
              <Table>
                <TableHeader className="sticky top-0 bg-gray-100">
                  <TableRow className="text-xs">
                    <TableHead>Codice ATECO</TableHead>
                    <TableHead>Descrizione Attività</TableHead>
                    <TableHead>Coeff. Forfettario</TableHead>
                    <TableHead>Fonte</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {righe.map((r: any) => (
                    <TableRow key={r.codice} className="text-xs">
                      <TableCell className="font-mono font-bold text-blue-800">{r.codice}</TableCell>
                      <TableCell>{r.descrizione}</TableCell>
                      <TableCell>
                        <Badge className="bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px]">
                          {r.coefficienteRedditivita}%
                        </Badge>
                      </TableCell>
                      <TableCell className="text-gray-500 text-[11px]">{r.fonte}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : tab === 'comuni' ? (
              <Table>
                <TableHeader className="sticky top-0 bg-gray-100">
                  <TableRow className="text-xs">
                    <TableHead>Comune (ANPR)</TableHead>
                    <TableHead>Provincia</TableHead>
                    <TableHead>Codice Catastale (Belfiore)</TableHead>
                    <TableHead>Codice ISTAT</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {righe.map((r: any, i: number) => (
                    <TableRow key={`${r.codiceCatastale}-${i}`} className="text-xs">
                      <TableCell className="font-medium">{r.nome}</TableCell>
                      <TableCell><Badge variant="secondary" className="font-mono text-[10px]">{r.provincia}</Badge></TableCell>
                      <TableCell className="font-mono font-bold text-blue-800">{r.codiceCatastale}</TableCell>
                      <TableCell className="font-mono text-gray-600">{r.codiceIstat}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : tab === 'province' ? (
              <Table>
                <TableHeader className="sticky top-0 bg-gray-100">
                  <TableRow className="text-xs">
                    <TableHead>Sigla Provincia</TableHead>
                    <TableHead>Numero Comuni Attivi (ANPR)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {righe.map((r: any) => (
                    <TableRow key={r.sigla} className="text-xs">
                      <TableCell className="font-mono font-bold text-blue-800">{r.sigla}</TableCell>
                      <TableCell>{r.numeroComuni} comuni</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : tab === 'regioni' ? (
              <Table>
                <TableHeader className="sticky top-0 bg-gray-100">
                  <TableRow className="text-xs">
                    <TableHead>Codice Regione F24</TableHead>
                    <TableHead>Denominazione Regione</TableHead>
                    <TableHead>Codice ISTAT</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {righe.map((r: any) => (
                    <TableRow key={r.codiceF24} className="text-xs">
                      <TableCell className="font-mono font-bold text-amber-800">{r.codiceF24}</TableCell>
                      <TableCell className="font-medium">{r.denominazione}</TableCell>
                      <TableCell className="font-mono text-gray-600">{r.codiceIstat}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : tab === 'codici-iva' ? (
              <Table>
                <TableHeader className="sticky top-0 bg-gray-100">
                  <TableRow className="text-xs">
                    <TableHead>Codice IVA</TableHead>
                    <TableHead>Descrizione</TableHead>
                    <TableHead>Aliquota</TableHead>
                    <TableHead>Natura SdI</TableHead>
                    <TableHead>Riferimento Normativo</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {righe.map((r: any) => (
                    <TableRow key={r.codice} className="text-xs">
                      <TableCell className="font-mono font-bold text-indigo-800">{r.codice}</TableCell>
                      <TableCell className="font-medium">{r.descrizione}</TableCell>
                      <TableCell className="font-mono">{r.aliquota}%</TableCell>
                      <TableCell><Badge variant="outline" className="font-mono text-[10px]">{r.naturaSdi}</Badge></TableCell>
                      <TableCell className="text-gray-600">{r.norma}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : tab === 'tributi-f24' ? (
              <Table>
                <TableHeader className="sticky top-0 bg-gray-100">
                  <TableRow className="text-xs">
                    <TableHead>Codice Tributo F24</TableHead>
                    <TableHead>Sezione F24</TableHead>
                    <TableHead>Descrizione Tributo / Versamento</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {righe.map((r: any) => (
                    <TableRow key={r.codice} className="text-xs">
                      <TableCell className="font-mono font-bold text-amber-800">{r.codice}</TableCell>
                      <TableCell><Badge variant="secondary" className="text-[10px]">{r.sezione}</Badge></TableCell>
                      <TableCell className="font-medium">{r.descrizione}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : tab === 'sedi-inps' ? (
              <Table>
                <TableHeader className="sticky top-0 bg-gray-100">
                  <TableRow className="text-xs">
                    <TableHead>Codice Sede INPS</TableHead>
                    <TableHead>Dizione Sede</TableHead>
                    <TableHead className="text-center">Visite Mediche</TableHead>
                    <TableHead className="text-center">Artigiani / Commercianti</TableHead>
                    <TableHead className="text-center">Altri Contributi (DM10/CXX)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {righe.map((r: any, i: number) => (
                    <TableRow key={`${r.codice}-${r.sede}-${i}`} className="text-xs">
                      <TableCell className="font-mono font-bold text-blue-800">{r.codice}</TableCell>
                      <TableCell className="font-medium">{r.sede}</TableCell>
                      <TableCell className="text-center">
                        <Badge variant={r.visiteMediche ? 'default' : 'outline'} className="text-[10px]">
                          {r.visiteMediche ? 'SI' : 'NO'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant={r.artigianiCommercianti ? 'default' : 'outline'} className="text-[10px]">
                          {r.artigianiCommercianti ? 'SI' : 'NO'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant={r.altriContributi ? 'default' : 'outline'} className="text-[10px]">
                          {r.altriContributi ? 'SI' : 'NO'}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <Table>
                <TableHeader className="sticky top-0 bg-gray-100">
                  <TableRow className="text-xs">
                    <TableHead>Stato / Territorio Estero</TableHead>
                    <TableHead>ISO3</TableHead>
                    <TableHead>Codice Belfiore (CF)</TableHead>
                    <TableHead>Codice ISTAT</TableHead>
                    <TableHead>Tipo</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {righe.map((r: any, i: number) => (
                    <TableRow key={`${r.nome}-${i}`} className="text-xs">
                      <TableCell className="font-medium">{r.nome}</TableCell>
                      <TableCell className="font-mono">{r.iso3 || '—'}</TableCell>
                      <TableCell className="font-mono font-bold text-teal-800">{r.codiceBelfiore || '—'}</TableCell>
                      <TableCell className="font-mono text-gray-600">{r.codiceIstat || '—'}</TableCell>
                      <TableCell><Badge variant="outline" className="text-[10px]">{r.tipo || 'STATO'}</Badge></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
