import { useState } from 'react'
import {
  TrendingUp, TrendingDown, Activity,
  ChevronsLeft, ChevronLeft, ChevronRight, ChevronsRight,
} from 'lucide-react'
import { useApp } from '../contexts/AppContext'

const severityStyle = {
  Critique: { color: '#C74634' },
  Élevée: { color: '#E8A735' },
  Moyenne: { color: '#0572CE' },
  Faible: { color: '#707070' },
}

const typeStyle = {
  Surconsommation: { color: '#C74634', icon: TrendingUp, label: 'Surconsommation' },
  'Sous-consommation': { color: '#E8A735', icon: TrendingDown, label: 'Sous-consommation' },
  Changement_brutal: { color: '#0572CE', icon: Activity, label: 'Changement Brutal' },
}

const MOIS_FR = [
  '', 'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
]

const Badge = ({ label, color }) => (
  <span
    className="apex-badge"
    style={{ color, backgroundColor: `${color}12`, border: `1px solid ${color}30` }}
  >
    {label}
  </span>
)

export default function AnomaliesDashboard() {
  const { state } = useApp()
  const anomalies = state.anomalies || []
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(10)

  const byType = {
    Surconsommation: anomalies.filter(a => a.anomaly_type === 'Surconsommation').length,
    'Sous-consommation': anomalies.filter(a => a.anomaly_type === 'Sous-consommation').length,
    Changement_brutal: anomalies.filter(a => a.anomaly_type === 'Changement_brutal').length,
  }

  const totalPages = Math.ceil(anomalies.length / rowsPerPage)
  const paginated = anomalies.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)

  return (
    <div>
      <div className="mb-5">
        <h1 className="text-lg font-bold text-oracle-text">Dashboard Anomalies</h1>
        <p className="text-xs text-oracle-muted mt-0.5">Détection & Surveillance</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        {Object.entries(typeStyle).map(([type, { color, icon: Icon, label }]) => (
          <div key={type} className="apex-card-stat">
            <div className="stat-accent" style={{ backgroundColor: color }} />
            <div className="flex items-center gap-3 pl-3">
              <div className="flex items-center justify-center w-9 h-9 shrink-0" style={{ backgroundColor: `${color}12` }}>
                <Icon size={18} style={{ color }} />
              </div>
              <div>
                <p className="text-[10px] text-oracle-muted uppercase tracking-wider font-semibold">{label}</p>
                <p className="text-xl font-bold text-oracle-text font-mono">{byType[type]}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="apex-region">
        <div className="apex-region-header">
          <h2 className="apex-region-title">Liste des Anomalies Détectées</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="apex-table">
            <thead>
              <tr>
                <th>Client</th>
                <th>Mois concerné</th>
                <th>Type</th>
                <th>Sévérité</th>
                <th>Score</th>
                <th>Description</th>
                <th>Détecté le</th>
              </tr>
            </thead>
            <tbody>
              {paginated.map((a, i) => (
                <tr key={i}>
                  <td className="font-semibold text-oracle-text blur-sm">
                    {a.client_nom || `Client #${a.client_id}`}
                  </td>
                  <td className="text-sm text-oracle-text">
                    {a.mois && a.annee ? `${MOIS_FR[a.mois] || a.mois} ${a.annee}` : '—'}
                  </td>
                  <td>
                    <Badge label={typeStyle[a.anomaly_type]?.label || a.anomaly_type} color={typeStyle[a.anomaly_type]?.color || '#707070'} />
                  </td>
                  <td>
                    <Badge label={a.severity} color={severityStyle[a.severity]?.color || '#707070'} />
                  </td>
                  <td className="font-mono text-oracle-text">
                    {(a.anomaly_score * 100).toFixed(0)}%
                  </td>
                  <td className="text-oracle-muted max-w-[200px] truncate">{a.description}</td>
                  <td className="text-oracle-muted">
                    {a.detected_at ? new Date(a.detected_at).toLocaleDateString('fr-FR') : '—'}
                  </td>
                </tr>
              ))}
              {paginated.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center">
                    <p className="text-sm text-oracle-muted">Aucune anomalie détectée</p>
                    <p className="text-xs text-oracle-muted mt-1">Tout semble fonctionner normalement.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2 border-t border-oracle-border bg-oracle-lightgray">
          <div className="flex items-center gap-2 text-xs text-oracle-muted">
            <span>Lignes par page</span>
            <select
              className="apex-select text-xs w-auto py-1"
              value={rowsPerPage}
              onChange={e => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0) }}
            >
              {[5, 10, 25].map(n => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center gap-0.5 text-xs">
              <button
                onClick={() => setPage(0)}
                disabled={page === 0}
                className="flex items-center justify-center w-7 h-7 border border-oracle-border text-oracle-muted disabled:opacity-40 disabled:cursor-not-allowed hover:bg-oracle-lightgray"
              >
                <ChevronsLeft size={13} />
              </button>
              <button
                onClick={() => setPage(p => Math.max(0, p - 1))}
                disabled={page === 0}
                className="flex items-center justify-center w-7 h-7 border border-oracle-border text-oracle-muted disabled:opacity-40 disabled:cursor-not-allowed hover:bg-oracle-lightgray"
              >
                <ChevronLeft size={13} />
              </button>
              {Array.from({ length: totalPages }, (_, i) => (
                <button
                  key={i}
                  onClick={() => setPage(i)}
                  className={`w-7 h-7 text-xs font-semibold transition-colors ${
                    page === i
                      ? 'bg-apex-600 text-white border border-apex-700'
                      : 'border border-oracle-border text-oracle-muted hover:bg-oracle-lightgray'
                  }`}
                >
                  {i + 1}
                </button>
              ))}
              <button
                onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                disabled={page >= totalPages - 1}
                className="flex items-center justify-center w-7 h-7 border border-oracle-border text-oracle-muted disabled:opacity-40 disabled:cursor-not-allowed hover:bg-oracle-lightgray"
              >
                <ChevronRight size={13} />
              </button>
              <button
                onClick={() => setPage(totalPages - 1)}
                disabled={page >= totalPages - 1}
                className="flex items-center justify-center w-7 h-7 border border-oracle-border text-oracle-muted disabled:opacity-40 disabled:cursor-not-allowed hover:bg-oracle-lightgray"
              >
                <ChevronsRight size={13} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
