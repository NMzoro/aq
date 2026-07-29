import { useQuery } from '@tanstack/react-query'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { Database, Users, Calendar, BarChart3, Loader2, AlertTriangle, Hash } from 'lucide-react'
import { dashboardAPI } from '../api/endpoints'

const StatCard = ({ icon: Icon, label, value, color, subtitle }) => (
  <div className="apex-card-stat">
    <div className="stat-accent" style={{ backgroundColor: color }} />
    <div className="flex items-start justify-between pl-3">
      <div>
        <p className="text-[11px] text-oracle-muted uppercase tracking-wider font-semibold">{label}</p>
        <h2 className="text-xl font-bold text-oracle-text font-mono mt-0.5">
          {value ?? '—'}
        </h2>
        {subtitle && <p className="text-[11px] text-oracle-muted mt-0.5">{subtitle}</p>}
      </div>
      <div className="flex items-center justify-center w-8 h-8 shrink-0" style={{ backgroundColor: `${color}15` }}>
        <Icon size={16} style={{ color }} />
      </div>
    </div>
  </div>
)

const ChartCard = ({ title, children, className = '' }) => (
  <div className={`apex-region ${className}`}>
    <div className="apex-region-header">
      <h2 className="apex-region-title">{title}</h2>
    </div>
    <div className="p-4">{children}</div>
  </div>
)

const BAR_COLORS = ['#0572CE', '#045da8', '#023764', '#012B5B', '#3a7cb8', '#5a94ca', '#8ab5dc', '#548235', '#3d6b24', '#C74634']

const tooltipStyle = { borderRadius: 3, border: '1px solid #D6D6D6', fontSize: 12, fontFamily: 'Source Sans 3, Arial, sans-serif' }

export default function DataExploration() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['dataExploration'],
    queryFn: () => dashboardAPI.dataExploration().then(r => r.data),
    staleTime: 60_000,
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={24} className="animate-spin text-apex-600" />
      </div>
    )
  }

  if (isError || !data) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-2">
        <AlertTriangle size={24} className="text-oracle-red" />
        <p className="text-sm text-oracle-muted">Erreur lors du chargement des données.</p>
      </div>
    )
  }

  const stats = data.consumption_stats || {}

  return (
    <div>
      <div className="mb-5">
        <h1 className="text-lg font-bold text-oracle-text">Analyse Exploratoire</h1>
        <p className="text-xs text-oracle-muted mt-0.5">Exploration de Données</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        <StatCard icon={Hash} label="Total relevés" value={data.total_rows?.toLocaleString()} color="#0572CE" />
        <StatCard icon={Users} label="Clients uniques" value={data.unique_clients} color="#548235" />
        <StatCard icon={Calendar} label="Date min" value={data.date_min || '—'} color="#012B5B" />
        <StatCard icon={Calendar} label="Date max" value={data.date_max} color="#012B5B" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-5">
        <ChartCard title="Statistiques de Consommation">
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Moyenne', value: stats.mean },
              { label: 'Médiane', value: stats.median },
              { label: 'Écart-type', value: stats.std },
              { label: 'Min', value: stats.min },
              { label: 'Max', value: stats.max },
              { label: 'Q25', value: stats.q25 },
              { label: 'Q75', value: stats.q75 },
              { label: 'Nombre', value: stats.count?.toLocaleString() },
            ].map(({ label, value }) => (
              <div key={label} className="bg-oracle-lightgray border border-oracle-border p-3">
                <p className="text-[10px] text-oracle-muted uppercase tracking-wider font-semibold mb-1">{label}</p>
                <p className="text-base font-bold text-oracle-text font-mono">
                  {value != null ? (typeof value === 'number' ? value.toLocaleString() : value) : '—'}
                </p>
                {label !== 'Nombre' && <p className="text-[9px] text-oracle-muted">kWh</p>}
              </div>
            ))}
          </div>
        </ChartCard>

        <ChartCard title="Valeurs Manquantes">
          <div className="space-y-2.5">
            {Object.entries(data.missing_values || {}).map(([col, count]) => {
              const pct = data.total_rows > 0 ? ((count / data.total_rows) * 100).toFixed(1) : 0
              return (
                <div key={col} className="flex items-center gap-2">
                  <span className="text-xs font-mono text-oracle-text w-[180px] truncate">{col}</span>
                  <div className="flex-1 h-2 bg-oracle-lightgray border border-oracle-border overflow-hidden">
                    <div
                      className="h-full transition-all"
                      style={{
                        width: `${Math.min(pct, 100)}%`,
                        backgroundColor: count > 0 ? '#C74634' : '#548235',
                      }}
                    />
                  </div>
                  <span className="text-[10px] text-oracle-muted w-14 text-right font-mono">
                    {count} ({pct}%)
                  </span>
                </div>
              )
            })}
          </div>
        </ChartCard>
      </div>

      <ChartCard title="Consommation Totale par Client">
        <ResponsiveContainer width="100%" height={Math.max(350, (data.client_distribution?.length || 0) * 22 + 50)}>
          <BarChart
            data={data.client_distribution || []}
            layout="vertical"
            margin={{ left: 20, right: 30, top: 5, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#E5E5E5" horizontal={false} />
            <XAxis type="number" tick={{ fontSize: 10, fill: '#707070' }} axisLine={{ stroke: '#D6D6D6' }} tickLine={false} />
            <YAxis dataKey="client_nom" type="category" width={160} tick={{ fontSize: 9, fill: '#333' }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={tooltipStyle}
              formatter={(value) => [`${value.toLocaleString()} kWh`, 'Consommation']}
            />
            <Bar dataKey="total_consumption" radius={[0, 2, 2, 0]} barSize={14}>
              {(data.client_distribution || []).map((_, index) => (
                <Cell key={index} fill={BAR_COLORS[index % BAR_COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <div className="mt-4 apex-region">
        <div className="apex-region-header">
          <div className="flex items-center gap-2">
            <Database size={14} className="text-apex-600" />
            <h2 className="apex-region-title">Colonnes du Dataset</h2>
          </div>
        </div>
        <div className="p-4">
          <div className="flex flex-wrap gap-1.5">
            {(data.columns || []).map((col) => (
              <span
                key={col}
                className="inline-flex items-center px-2.5 py-1 text-xs font-mono font-medium text-apex-600 bg-apex-600/8 border border-apex-600/15"
              >
                {col}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 apex-region">
        <div className="apex-region-header">
          <div className="flex items-center gap-2">
            <BarChart3 size={14} className="text-oracle-green" />
            <h2 className="apex-region-title">Détail par Client</h2>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="apex-table">
            <thead>
              <tr>
                <th>Client</th>
                <th className="text-right">ID</th>
                <th className="text-right">Consommation Totale (kWh)</th>
              </tr>
            </thead>
            <tbody>
              {(data.client_distribution || []).map((c, i) => (
                <tr key={i}>
                  <td className="text-oracle-text">{c.client_nom}</td>
                  <td className="text-right font-mono font-semibold text-oracle-text">{c.client_id}</td>
                  <td className="text-right font-mono font-semibold text-apex-600">{c.total_consumption.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
