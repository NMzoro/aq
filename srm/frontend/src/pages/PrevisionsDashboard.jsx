import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { Target, Loader2, Search, Users, MapPin, Globe } from 'lucide-react'
import { forecastAPI } from '../api/endpoints'
import { useApp } from '../contexts/AppContext'

const periodsList = [
  { value: 6, label: '6 mois' },
  { value: 12, label: '1 an' },
]

const tooltipStyle = { borderRadius: 3, border: '1px solid #D6D6D6', fontSize: 12, fontFamily: 'Source Sans 3, Arial, sans-serif' }

const tabs = [
  { id: 'global', label: 'Global SRM', icon: Globe },
  { id: 'neighborhood', label: 'Quartier', icon: MapPin },
  { id: 'client', label: 'Client', icon: Users },
]

export default function PrevisionsDashboard() {
  const [activeTab, setActiveTab] = useState('global')
  const [selectedHood, setSelectedHood] = useState('')
  const [selectedClientId, setSelectedClientId] = useState(null)
  const [clientSearch, setClientSearch] = useState('')
  const [periods, setPeriods] = useState(12)
  const { state } = useApp()
  const neighborhoods = state.neighborhoods || []
  const clients = state.mapData?.clients || []

  const filteredClients = useMemo(() => {
    if (!clientSearch) return clients.slice(0, 50)
    const q = clientSearch.toLowerCase()
    return clients
      .filter(c => `${c.id} ${c.nom} ${c.neighborhood || ''} ${c.adresse || ''}`.toLowerCase().includes(q))
      .slice(0, 50)
  }, [clients, clientSearch])

  const { data: globalPredictions, isLoading: loadingGlobal, isError: errorGlobal } = useQuery({
    queryKey: ['forecast', 'global', periods],
    queryFn: () => forecastAPI.global(periods).then(r => r.data),
    staleTime: 60_000,
    enabled: activeTab === 'global',
  })

  const { data: hoodPredictions, isLoading: loadingHood, isError: errorHood } = useQuery({
    queryKey: ['forecast', 'neighborhood', selectedHood, periods],
    queryFn: () => forecastAPI.neighborhood(selectedHood, periods).then(r => {
      const data = r.data
      return {
        global_predictions: data.predictions?.map(p => p.value) || [],
        all_predictions: data.all_predictions?.map(p => p.value) || [],
        all_dated_predictions: (data.all_predictions || data.predictions || []).map(p => ({ date: p.date, value: p.value })),
        best_model: data.model_used,
        best_metrics: data.metrics,
        dated_predictions: (data.predictions || []).map(p => ({ date: p.date, value: p.value })),
      }
    }),
    staleTime: 60_000,
    enabled: activeTab === 'neighborhood' && !!selectedHood,
  })

  const { data: clientPredData, isLoading: loadingClient, isError: errorClient } = useQuery({
    queryKey: ['forecast', 'client', selectedClientId, periods],
    queryFn: () => forecastAPI.client(selectedClientId, periods).then(r => r.data),
    staleTime: 60_000,
    enabled: activeTab === 'client' && !!selectedClientId,
  })

  const predictions = activeTab === 'global' ? globalPredictions : activeTab === 'neighborhood' ? hoodPredictions : clientPredData
  const loading = activeTab === 'global' ? loadingGlobal : activeTab === 'neighborhood' ? loadingHood : loadingClient
  const hasError = activeTab === 'global' ? errorGlobal : activeTab === 'neighborhood' ? errorHood : errorClient

  const chartData = (() => {
    if (!predictions) return []
    if (activeTab === 'client' && clientPredData?.all_predictions_series) {
      return clientPredData.all_predictions_series.slice(0, periods).map(p => ({
        période: new Date(p.date).toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' }),
        prévision: p.valeur,
      }))
    }
    const gp = predictions.global_predictions
    if (!gp || gp.length === 0) return []
    const allDated = predictions.all_dated_predictions?.length
      ? predictions.all_dated_predictions
      : predictions.dated_predictions?.length
        ? predictions.dated_predictions
        : null
    if (allDated) {
      return allDated.slice(0, periods).map(p => ({
        période: new Date(p.date).toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' }),
        prévision: p.value,
      }))
    }
    return gp.slice(0, periods).map((v, i) => {
      const d = new Date(2026, 3 + i + 1, 1)
      return { période: d.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' }), prévision: v }
    })
  })()

  const selectedClientObj = clients.find(c => String(c.id) === String(selectedClientId))

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-oracle-text">Dashboard Prévisions</h1>
          <p className="text-xs text-oracle-muted mt-0.5">Modélisation Prédictive</p>
        </div>

        <div className="inline-flex items-center border border-oracle-border">
          {periodsList.map(p => (
            <button
              key={p.value}
              onClick={() => setPeriods(p.value)}
              className={`px-3 py-1.5 text-xs font-semibold transition-colors ${
                periods === p.value
                  ? 'bg-apex-600 text-white'
                  : 'text-oracle-muted hover:text-oracle-text hover:bg-oracle-lightgray'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="inline-flex items-center border border-oracle-border">
        {tabs.map(tab => {
          const Icon = tab.icon
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === tab.id
                  ? 'bg-apex-600 text-white'
                  : 'text-oracle-muted hover:text-oracle-text hover:bg-oracle-lightgray'
              }`}
            >
              <Icon size={13} />
              {tab.label}
            </button>
          )
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 apex-region">
          <div className="apex-region-header">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="apex-region-title">
                {activeTab === 'global' && 'Prévisions Globales SRM'}
                {activeTab === 'neighborhood' && selectedHood && `Prévisions — ${selectedHood}`}
                {activeTab === 'neighborhood' && !selectedHood && 'Sélectionnez un quartier'}
            {activeTab === "client" && selectedClientObj && (
              <span>
                Prévisions — <span className="blur-sm">{selectedClientObj.nom}</span>
              </span>
            )}          
                  {activeTab === 'client' && !selectedClientId && 'Sélectionnez un client'}
              </h2>
            </div>
          </div>
          <div className="p-4">
            {loading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 size={24} className="animate-spin text-apex-600" />
              </div>
            ) : hasError ? (
              <div className="flex flex-col items-center justify-center py-16 gap-2">
                <p className="text-sm text-oracle-muted">Les prévisions ne sont pas encore disponibles.</p>
                <p className="text-xs text-oracle-muted">Lancez l'entraînement puis le pipeline pour générer les prévisions.</p>
              </div>
            ) : chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={320}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E5E5" vertical={false} />
                  <XAxis dataKey="période" tick={{ fontSize: 11, fill: '#707070' }} axisLine={{ stroke: '#D6D6D6' }} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#707070' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line type="monotone" dataKey="prévision" stroke="#0572CE" strokeWidth={2} dot={{ r: 3, fill: '#0572CE' }} name="Prévision (kWh)" />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex flex-col items-center justify-center py-16 gap-2">
                <p className="text-sm text-oracle-muted">
                  {activeTab === 'global' && 'Aucune donnée de prédiction globale.'}
                  {activeTab === 'neighborhood' && 'Sélectionnez un quartier pour voir les prévisions.'}
                  {activeTab === 'client' && 'Sélectionnez un client pour voir ses prévisions.'}
                </p>
                <p className="text-xs text-oracle-muted">Lancez l'entraînement puis le pipeline pour générer les prévisions.</p>
              </div>
            )}
          </div>
        </div>

        <div className="apex-region h-full">
          <div className="apex-region-header">
            <h2 className="apex-region-title">Détails</h2>
          </div>
          <div className="p-4">
            {activeTab === 'global' && (
              <>
                <p className="text-xs text-oracle-muted mb-3">
                  Consommation totale prédite pour toutes les branches.
                </p>
                {globalPredictions?.global_predictions && (
                  <div className="space-y-1.5">
                    {globalPredictions.global_predictions.slice(0, periods).map((val, i) => {
                      const d = new Date(2026, 3 + i + 1, 1)
                      return (
                        <div key={i} className="flex items-center justify-between py-1.5 border-b border-oracle-border last:border-0">
                          <span className="text-xs text-oracle-muted capitalize">
                            {d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}
                          </span>
                          <span className="text-xs font-semibold font-mono text-oracle-text">
                            {val.toLocaleString()} kWh
                          </span>
                        </div>
                      )
                    })}
                  </div>
                )}
              </>
            )}

            {activeTab === 'neighborhood' && (
              <>
                <p className="text-xs font-semibold text-oracle-muted uppercase tracking-wider mb-2">
                  Sélectionner un Quartier
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {neighborhoods.map(h => (
                    <button
                      key={h.name}
                      onClick={() => setSelectedHood(h.name)}
                      className={`px-2 py-1 text-xs font-medium transition-colors border ${
                        selectedHood === h.name
                          ? 'bg-apex-600 text-white border-apex-700'
                          : 'bg-white text-apex-600 border-apex-600/30 hover:bg-apex-600/10'
                      }`}
                    >
                      {h.name}
                    </button>
                  ))}
                </div>
              </>
            )}

            {activeTab === 'client' && (
              <>
                <p className="text-xs font-semibold text-oracle-muted uppercase tracking-wider mb-2">
                  Sélectionner un Client
                </p>
                <div className="relative mb-2">
                  <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-oracle-muted pointer-events-none" />
                  <input
                    type="text"
                    className="apex-input pl-8 text-xs py-1.5"
                    placeholder="Rechercher par nom, ID, quartier..."
                    value={clientSearch}
                    onChange={(e) => setClientSearch(e.target.value)}
                  />
                </div>
                <div className="max-h-[350px] overflow-y-auto space-y-0.5">
                  {filteredClients.map(c => (
                    <button
                      key={c.id}
                      onClick={() => setSelectedClientId(c.id)}
                      className={`w-full text-left px-2.5 py-1.5 text-xs transition-colors ${
                        String(selectedClientId) === String(c.id)
                          ? 'bg-apex-600 text-white font-semibold'
                          : 'hover:bg-oracle-lightgray text-oracle-text'
                      }`}
                    >
                      <div className="font-medium truncate blur-sm">{c.nom}</div>
                      <div className="opacity-70 truncate text-[10px]">#{c.id} · {c.neighborhood || '—'}</div>
                    </button>
                  ))}
                </div>
              </>
            )}

          </div>
        </div>
      </div>

      <div className="apex-region">
        <div className="apex-region-header">
          <div className="flex items-center gap-2">
            <Target size={14} className="text-oracle-green" />
            <h2 className="apex-region-title">Détail des Prévisions</h2>
          </div>
        </div>
        <div className="p-4">
          {chartData.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="apex-table">
                <thead>
                  <tr>
                    <th>Période</th>
                    <th className="text-right">Prévision (kWh)</th>
                  </tr>
                </thead>
                <tbody>
                  {chartData.map((p, i) => (
                    <tr key={i}>
                      <td className="font-medium text-oracle-text capitalize">{p.période}</td>
                      <td className="text-right font-mono font-semibold text-apex-600">
                        {p.prévision?.toLocaleString() ?? '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-oracle-muted text-center py-8">Aucune donnée de prédiction disponible.</p>
          )}
        </div>
      </div>
    </div>
  )
}
