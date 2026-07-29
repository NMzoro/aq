import { useQuery } from '@tanstack/react-query'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, RadarChart, Radar, PolarGrid,
  PolarAngleAxis, PolarRadiusAxis, Legend,
} from 'recharts'
import {
  BarChart3, Loader2, AlertTriangle, Trophy, TrendingUp,
  Target, CheckCircle2, XCircle,
} from 'lucide-react'
import { forecastAPI, trainingAPI } from '../api/endpoints'

const tooltipStyle = { borderRadius: 3, border: '1px solid #D6D6D6', fontSize: 12, fontFamily: 'Source Sans 3, Arial, sans-serif' }

const ChartCard = ({ title, children, className = '' }) => (
  <div className={`apex-region ${className}`}>
    <div className="apex-region-header">
      <h2 className="apex-region-title">{title}</h2>
    </div>
    <div className="p-4">{children}</div>
  </div>
)

export default function ModelComparison() {
  const { data: modelsData, isLoading: loadingModels } = useQuery({
    queryKey: ['forecastModels'],
    queryFn: () => forecastAPI.models().then(r => r.data),
    staleTime: 60_000,
  })

  const { data: statusData, isLoading: loadingStatus } = useQuery({
    queryKey: ['trainingStatus'],
    queryFn: () => trainingAPI.status().then(r => r.data),
    staleTime: 60_000,
  })

  const { data: historyData, isLoading: loadingHistory } = useQuery({
    queryKey: ['trainingHistory'],
    queryFn: () => trainingAPI.history(10).then(r => r.data),
    staleTime: 60_000,
  })

  if (loadingModels || loadingStatus) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={24} className="animate-spin text-apex-600" />
      </div>
    )
  }

  const isTrained = modelsData?.trained || statusData?.trained
  const bestModel = modelsData?.best_model || statusData?.best_model
  const allPerformance = modelsData?.all_models_performance || statusData?.all_models_performance || {}
  const bestMetrics = modelsData?.best_metrics || statusData?.best_metrics || {}
  const history = historyData?.history || []

  if (!isTrained) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3">
        <BarChart3 size={32} className="text-oracle-muted" />
        <p className="text-sm text-oracle-muted">Aucun modèle entraîné.</p>
        <p className="text-xs text-oracle-muted">Lancez l'entraînement depuis la page Entraînement.</p>
      </div>
    )
  }

  const modelNames = Object.keys(allPerformance)
  const barChartData = modelNames.map(name => {
    const m = allPerformance[name] || {}
    return {
      modèle: name,
      MAE: m.MAE != null ? Number(m.MAE) : null,
      RMSE: m.RMSE != null ? Number(m.RMSE) : null,
      'R²': m.R2 != null ? Number(m.R2) : null,
    }
  }).filter(d => d.MAE != null || d.RMSE != null || d['R²'] != null)

  const radarData = (() => {
    if (barChartData.length === 0) return []
    const maxMAE = Math.max(...barChartData.map(d => d.MAE || 0), 1)
    const maxRMSE = Math.max(...barChartData.map(d => d.RMSE || 0), 1)
    return [
      { metric: 'MAE', ...Object.fromEntries(barChartData.map(d => [d.modèle, d.MAE != null ? 1 - (d.MAE / maxMAE) : 0])) },
      { metric: 'RMSE', ...Object.fromEntries(barChartData.map(d => [d.modèle, d.RMSE != null ? 1 - (d.RMSE / maxRMSE) : 0])) },
      { metric: 'R²', ...Object.fromEntries(barChartData.map(d => [d.modèle, Math.max(0, d['R²'] || 0)])) },
    ]
  })()

  const radarColors = ['#0572CE', '#548235', '#C74634', '#D4A843', '#7B61FF']

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-oracle-text">Comparaison des Modèles</h1>
          <p className="text-xs text-oracle-muted mt-0.5">Évaluation et sélection automatique</p>
        </div>
        {bestModel && (
          <div className="flex items-center gap-2 px-3 py-1.5 bg-oracle-green/10 border border-oracle-green/30">
            <Trophy size={14} className="text-oracle-green" />
            <span className="text-xs font-bold text-oracle-green">Meilleur : {bestModel}</span>
          </div>
        )}
      </div>

      {bestModel && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Object.entries(bestMetrics).map(([key, value]) => (
            <div key={key} className="apex-card-stat">
              <div className="stat-accent" style={{ backgroundColor: '#548235' }} />
              <div className="flex items-start justify-between pl-3">
                <div>
                  <p className="text-[11px] text-oracle-muted uppercase tracking-wider font-semibold">{key}</p>
                  <h2 className="text-xl font-bold text-oracle-text font-mono mt-0.5">
                    {typeof value === 'number' ? value.toFixed(4) : value ?? '—'}
                  </h2>
                </div>
                <div className="flex items-center justify-center w-8 h-8 shrink-0" style={{ backgroundColor: '#54823515' }}>
                  {key === 'R2' ? <TrendingUp size={16} style={{ color: '#548235' }} /> : <Target size={16} style={{ color: '#548235' }} />}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard title="Comparaison des Métriques">
          {barChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={barChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E5E5" vertical={false} />
                <XAxis dataKey="modèle" tick={{ fontSize: 11, fill: '#707070' }} axisLine={{ stroke: '#D6D6D6' }} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#707070' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="MAE" fill="#0572CE" barSize={20} />
                <Bar dataKey="RMSE" fill="#C74634" barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-sm text-oracle-muted text-center py-12">Aucune donnée de performance.</p>
          )}
        </ChartCard>

        <ChartCard title="Profil Radar des Modèles">
          {radarData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="#E5E5E5" />
                <PolarAngleAxis dataKey="metric" tick={{ fontSize: 11, fill: '#333' }} />
                <PolarRadiusAxis tick={false} axisLine={false} domain={[0, 1]} />
                {modelNames.map((name, i) => (
                  <Radar
                    key={name}
                    name={name}
                    dataKey={name}
                    stroke={radarColors[i % radarColors.length]}
                    fill={radarColors[i % radarColors.length]}
                    fillOpacity={0.1}
                    strokeWidth={2}
                  />
                ))}
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </RadarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-sm text-oracle-muted text-center py-12">Aucune donnée radar.</p>
          )}
        </ChartCard>
      </div>

      <ChartCard title="Classement Détaillé">
        <div className="overflow-x-auto">
          <table className="apex-table">
            <thead>
              <tr>
                <th>Modèle</th>
                <th className="text-right">MAE</th>
                <th className="text-right">RMSE</th>
                <th className="text-right">R²</th>
                <th className="text-center">Statut</th>
              </tr>
            </thead>
            <tbody>
              {modelNames.map((name, i) => {
                const m = allPerformance[name] || {}
                const isBest = name === bestModel
                return (
                  <tr key={name} className={isBest ? 'bg-oracle-green/5' : ''}>
                    <td className="flex items-center gap-2">
                      <span className={`w-5 h-5 flex items-center justify-center text-[10px] font-bold ${isBest ? 'bg-oracle-green text-white' : 'bg-oracle-lightgray text-oracle-muted border border-oracle-border'}`}>
                        {i + 1}
                      </span>
                      <span className={`font-semibold ${isBest ? 'text-oracle-green' : 'text-oracle-text'}`}>{name}</span>
                    </td>
                    <td className="text-right font-mono font-semibold text-oracle-text">
                      {m.MAE != null ? Number(m.MAE).toFixed(4) : '—'}
                    </td>
                    <td className="text-right font-mono font-semibold text-oracle-text">
                      {m.RMSE != null ? Number(m.RMSE).toFixed(4) : '—'}
                    </td>
                    <td className="text-right font-mono font-semibold text-oracle-text">
                      {m.R2 != null ? Number(m.R2).toFixed(4) : '—'}
                    </td>
                    <td className="text-center">
                      {isBest ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold text-oracle-green bg-oracle-green/10 border border-oracle-green/20">
                          <CheckCircle2 size={10} /> Retenu
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium text-oracle-muted bg-oracle-lightgray border border-oracle-border">
                          <XCircle size={10} /> Non retenu
                        </span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </ChartCard>

      {history.length > 0 && (
        <ChartCard title="Historique des Entraînements">
          <div className="overflow-x-auto">
            <table className="apex-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Meilleur Modèle</th>
                  <th className="text-right">MAE</th>
                  <th className="text-right">R²</th>
                  <th className="text-right">Durée (s)</th>
                </tr>
              </thead>
              <tbody>
                {history.map((h, i) => (
                  <tr key={i}>
                    <td className="text-oracle-text font-mono text-xs">
                      {h.training_date ? new Date(h.training_date).toLocaleDateString('fr-FR', {
                        day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
                      }) : '—'}
                    </td>
                    <td className="font-semibold text-oracle-text">{h.best_model || '—'}</td>
                    <td className="text-right font-mono text-oracle-text">
                      {h.best_metrics?.MAE != null ? Number(h.best_metrics.MAE).toFixed(4) : '—'}
                    </td>
                    <td className="text-right font-mono text-oracle-text">
                      {h.best_metrics?.R2 != null ? Number(h.best_metrics.R2).toFixed(4) : '—'}
                    </td>
                    <td className="text-right font-mono text-oracle-text">
                      {h.duration_seconds != null ? `${h.duration_seconds.toFixed(1)}s` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ChartCard>
      )}
    </div>
  )
}
