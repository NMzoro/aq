import { useQuery } from '@tanstack/react-query'
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import {
  Activity, Loader2, AlertTriangle, TrendingUp, TrendingDown,
  Clock, BarChart3, Info,
} from 'lucide-react'
import { forecastAPI } from '../api/endpoints'

function pad2(n) { return String(n).padStart(2, '0') }

const tooltipStyle = { borderRadius: 3, border: '1px solid #D6D6D6', fontSize: 12, fontFamily: 'Source Sans 3, Arial, sans-serif' }

const ChartCard = ({ title, children, className = '' }) => (
  <div className={`apex-region ${className}`}>
    <div className="apex-region-header">
      <h2 className="apex-region-title">{title}</h2>
    </div>
    <div className="p-4">{children}</div>
  </div>
)

const MetricBadge = ({ label, value, good }) => (
  <div className="bg-oracle-lightgray border border-oracle-border p-3">
    <p className="text-[10px] text-oracle-muted uppercase tracking-wider font-semibold mb-1">{label}</p>
    <p className={`text-base font-bold font-mono ${good ? 'text-oracle-green' : good === false ? 'text-oracle-red' : 'text-oracle-text'}`}>
      {value ?? '—'}
    </p>
  </div>
)

export default function TimeseriesAnalysis() {
  const { data: tsData, isLoading: loadingTs, isError: errorTs } = useQuery({
    queryKey: ['timeseriesAnalysis'],
    queryFn: () => forecastAPI.timeseriesAnalysis().then(r => r.data),
    staleTime: 300_000,
  })

  const { data: tsForecast, isLoading: loadingFc, isError: errorFc } = useQuery({
    queryKey: ['timeseriesForecast'],
    queryFn: () => forecastAPI.tsForecast(12).then(r => r.data),
    staleTime: 300_000,
  })

  if (loadingTs || loadingFc) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={24} className="animate-spin text-apex-600" />
      </div>
    )
  }

  if (errorTs && errorFc) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-2">
        <AlertTriangle size={24} className="text-oracle-red" />
        <p className="text-sm text-oracle-muted">Erreur lors du chargement de l'analyse.</p>
        <p className="text-xs text-oracle-muted">Lancez le pipeline pour générer les résultats.</p>
      </div>
    )
  }

  const monthlyData = tsData?.monthly_series || []
  const adf = tsData?.adf_test || {}
  const acfValues = tsData?.acf || []
  const pacfValues = tsData?.pacf || []
  const suggestedOrder = tsData?.suggested_order || {}

  const monthlyChartData = monthlyData.map(m => ({
    période: new Date(m.date).toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' }),
    consommation: m.consommation_totale,
  }))

  const acfChartData = acfValues.map((v, i) => ({
    lag: i,
    ACF: v,
  }))

  const pacfChartData = pacfValues.map((v, i) => ({
    lag: i,
    PACF: v,
  }))

  const sarimaForecast = tsForecast?.sarimax_forecast || []
  const etsForecast = tsForecast?.ets_forecast || []
  const historicalSeries = tsForecast?.historical_monthly || []

  const forecastChartData = (() => {
    if (!historicalSeries.length && !sarimaForecast.length) return []
    const all = []
    historicalSeries.forEach(h => {
      all.push({
        date: h.date,
        historique: h.value,
        SARIMAX: null,
        ETS: null,
      })
    })
    sarimaForecast.forEach((v, i) => {
      const ref = historicalSeries.length > 0
        ? new Date(historicalSeries[historicalSeries.length - 1].date)
        : new Date()
      const d = new Date(ref)
      d.setMonth(d.getMonth() + i + 1)
      const ds = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-01`
      const existing = all.find(a => a.date === ds)
      if (existing) {
        existing.SARIMAX = v
      } else {
        all.push({ date: ds, historique: null, SARIMAX: v, ETS: etsForecast[i] ?? null })
      }
    })
    etsForecast.forEach((v, i) => {
      const ref = historicalSeries.length > 0
        ? new Date(historicalSeries[historicalSeries.length - 1].date)
        : new Date()
      const d = new Date(ref)
      d.setMonth(d.getMonth() + i + 1)
      const ds = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-01`
      const existing = all.find(a => a.date === ds)
      if (existing) {
        existing.ETS = v
      } else {
        all.push({ date: ds, historique: null, SARIMAX: null, ETS: v })
      }
    })
    return all.slice(-24).map(p => ({
      période: new Date(p.date).toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' }),
      historique: p.historique,
      SARIMAX: p.SARIMAX,
      ETS: p.ETS,
    }))
  })()

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-bold text-oracle-text">Analyse Séries Temporelles</h1>
        <p className="text-xs text-oracle-muted mt-0.5">ADF · ACF · PACF · SARIMAX · Exponential Smoothing</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricBadge
          label="Test ADF (p-value)"
          value={adf.p_value != null ? Number(adf.p_value).toFixed(6) : '—'}
          good={adf.is_stationary != null ? (adf.is_stationary ? true : false) : null}
        />
        <MetricBadge label="Statistique ADF" value={adf.statistic != null ? Number(adf.statistic).toFixed(4) : '—'} />
        <MetricBadge label="d (différences)" value={suggestedOrder.d ?? '—'} />
        <MetricBadge
          label="Stationnaire"
          value={adf.is_stationary != null ? (adf.is_stationary ? 'Oui' : 'Non') : '—'}
          good={adf.is_stationary != null ? adf.is_stationary : null}
        />
      </div>

      {adf.is_stationary === false && (
        <div className="bg-amber-50 border border-amber-200 p-3 flex items-start gap-2">
          <Info size={14} className="text-amber-600 mt-0.5 shrink-0" />
          <div className="text-xs text-amber-800">
            <span className="font-semibold">Série non stationnaire</span> — Les modèles SARIMAX utiliseront des différences (d={suggestedOrder.d || 1}).
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard title="Série Mensuelle Agrégée">
          {monthlyChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={monthlyChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E5E5" vertical={false} />
                <XAxis dataKey="période" tick={{ fontSize: 10, fill: '#707070' }} axisLine={{ stroke: '#D6D6D6' }} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#707070' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Line type="monotone" dataKey="consommation" stroke="#0572CE" strokeWidth={2} dot={false} name="kWh" />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-sm text-oracle-muted text-center py-12">Aucune donnée mensuelle.</p>
          )}
        </ChartCard>

        <ChartCard title="Prévisions SARIMAX vs ETS (12 mois)">
          {forecastChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={forecastChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E5E5" vertical={false} />
                <XAxis dataKey="période" tick={{ fontSize: 10, fill: '#707070' }} axisLine={{ stroke: '#D6D6D6' }} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#707070' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Line type="monotone" dataKey="historique" stroke="#0572CE" strokeWidth={2} dot={false} name="Historique" connectNulls={false} />
                <Line type="monotone" dataKey="SARIMAX" stroke="#C74634" strokeWidth={2} strokeDasharray="5 5" dot={false} name="SARIMAX" connectNulls={false} />
                <Line type="monotone" dataKey="ETS" stroke="#548235" strokeWidth={2} strokeDasharray="3 3" dot={false} name="ETS" connectNulls={false} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-sm text-oracle-muted text-center py-12">Aucune prévision disponible.</p>
          )}
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard title="ACF (Auto-Corrélation)">
          {acfChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={acfChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E5E5" vertical={false} />
                <XAxis dataKey="lag" tick={{ fontSize: 10, fill: '#707070' }} axisLine={{ stroke: '#D6D6D6' }} tickLine={false} />
                <YAxis domain={[-1, 1]} tick={{ fontSize: 10, fill: '#707070' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="ACF" fill="#0572CE" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-sm text-oracle-muted text-center py-12">Aucune donnée ACF.</p>
          )}
        </ChartCard>

        <ChartCard title="PACF (Auto-Corrélation Partielle)">
          {pacfChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={pacfChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E5E5" vertical={false} />
                <XAxis dataKey="lag" tick={{ fontSize: 10, fill: '#707070' }} axisLine={{ stroke: '#D6D6D6' }} tickLine={false} />
                <YAxis domain={[-1, 1]} tick={{ fontSize: 10, fill: '#707070' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="PACF" fill="#548235" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-sm text-oracle-muted text-center py-12">Aucune donnée PACF.</p>
          )}
        </ChartCard>
      </div>

      {(suggestedOrder.p != null || sarimaForecast.length > 0 || etsForecast.length > 0) && (
        <ChartCard title="Ordre SARIMAX Suggéré et Résultats">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-oracle-lightgray border border-oracle-border p-3 text-center">
              <p className="text-[10px] text-oracle-muted uppercase tracking-wider font-semibold mb-1">Ordre (p, d, q)</p>
              <p className="text-lg font-bold font-mono text-oracle-text">
                ({suggestedOrder.p ?? '?'}, {suggestedOrder.d ?? '?'}, {suggestedOrder.q ?? '?'})
              </p>
            </div>
            <div className="bg-oracle-lightgray border border-oracle-border p-3 text-center">
              <p className="text-[10px] text-oracle-muted uppercase tracking-wider font-semibold mb-1">Saisonnier (P,D,Q,s)</p>
              <p className="text-lg font-bold font-mono text-oracle-text">
                ({suggestedOrder.P ?? '?'}, {suggestedOrder.D ?? '?'}, {suggestedOrder.Q ?? '?'}, {suggestedOrder.s ?? 12})
              </p>
            </div>
            <div className="bg-oracle-lightgray border border-oracle-border p-3 text-center">
              <p className="text-[10px] text-oracle-muted uppercase tracking-wider font-semibold mb-1">Prévisions SARIMAX</p>
              <p className="text-lg font-bold font-mono text-apex-600">
                {sarimaForecast.length > 0 ? `${sarimaForecast.length} mois` : '—'}
              </p>
            </div>
          </div>

          {sarimaForecast.length > 0 && (
            <div className="mt-4 overflow-x-auto">
              <table className="apex-table">
                <thead>
                  <tr>
                    <th>Période</th>
                    <th className="text-right">SARIMAX (kWh)</th>
                    <th className="text-right">ETS (kWh)</th>
                  </tr>
                </thead>
                <tbody>
                  {sarimaForecast.map((v, i) => {
                    const ref = historicalSeries.length > 0
                      ? new Date(historicalSeries[historicalSeries.length - 1].date)
                      : new Date()
                    const d = new Date(ref)
                    d.setMonth(d.getMonth() + i + 1)
                    const dateStr = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-01`
                    return (
                      <tr key={i}>
                        <td className="font-medium text-oracle-text capitalize">
                          {new Date(dateStr).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}
                        </td>
                        <td className="text-right font-mono font-semibold text-apex-600">
                          {Number(v).toLocaleString()} kWh
                        </td>
                        <td className="text-right font-mono font-semibold text-oracle-green">
                          {etsForecast[i] != null ? `${Number(etsForecast[i]).toLocaleString()} kWh` : '—'}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </ChartCard>
      )}
    </div>
  )
}
