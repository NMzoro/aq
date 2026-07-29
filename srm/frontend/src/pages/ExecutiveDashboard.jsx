import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Zap, Users, AlertTriangle, TrendingUp, Play, RefreshCw, Brain, Loader2, BookOpen, CheckCircle, XCircle, TrendingDown } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts'
import { useApp } from '../contexts/AppContext'
import { useNotifications } from '../contexts/NotificationContext'
import { pipelineAPI, trainingAPI } from '../api/endpoints'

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

export default function ExecutiveDashboard() {
  const { state, fetchDashboard } = useApp()
  const { notify } = useNotifications()
  const queryClient = useQueryClient()
  const [pipelineLoading, setPipelineLoading] = useState(false)
  const [trainingLoading, setTrainingLoading] = useState(false)
  const [toggleLoading, setToggleLoading] = useState(false)
  const stats = state.stats

  const { data: trainingInfo } = useQuery({
    queryKey: ['trainingStatus'],
    queryFn: () => trainingAPI.status().then(r => r.data),
    staleTime: 60_000,
  })

  const { data: learningStatus, isLoading: learningLoading } = useQuery({
    queryKey: ['learningStatus'],
    queryFn: () => trainingAPI.continuousLearningStatus().then(r => r.data),
    staleTime: 60_000,
  })

  const pollPipeline = async (pipelineId) => {
    for (let i = 0; i < 180; i++) {
      await new Promise(r => setTimeout(r, 3000))
      try {
        const res = await pipelineAPI.status(pipelineId)
        const data = res.data
        if (data.status === 'completed') {
          const dur = data.duration_seconds ? `${data.duration_seconds}s` : 'quelques secondes'
          notify({
            title: 'Pipeline terminé avec succès',
            description: `Pipeline #${pipelineId} terminé (${dur})${data.best_model ? `. Meilleur modèle: ${data.best_model}` : ''}`,
            type: 'success',
            important: true,
          })
          fetchDashboard(true)
          queryClient.invalidateQueries({ queryKey: ['trainingStatus'] })
          return
        } else if (data.status === 'failed') {
          notify({
            title: 'Pipeline échoué',
            description: `Pipeline #${pipelineId} a échoué. Consultez les logs pour plus de détails.`,
            type: 'error',
            important: true,
          })
          return
        }
      } catch {
        /* réessayer */
      }
    }
    notify({ title: 'Pipeline expiré', description: 'Délai d\'attente dépassé pour le pipeline', type: 'warning', important: true })
  }

  const handleLaunchPipeline = async () => {
    setPipelineLoading(true)
    try {
      const res = await pipelineAPI.launch()
      const pipelineId = res.data.pipeline_id
      await pollPipeline(pipelineId)
    } catch (err) {
      const detail = err.response?.data?.detail || err.message || 'Erreur inconnue'
      notify({ title: 'Erreur pipeline', description: detail, type: 'error', important: true })
    } finally {
      setPipelineLoading(false)
    }
  }

  const handleTrainModels = async () => {
    setTrainingLoading(true)
    try {
      const res = await trainingAPI.train()
      const d = res.data
      const mae = d.best_metrics?.MAE ?? '—'
      const r2 = d.best_metrics?.R2 ?? '—'
      notify({
        title: 'Entraînement terminé',
        description: `Meilleur modèle: ${d.best_model} (MAE=${mae}, R²=${r2})`,
        type: 'success',
        important: true,
      })
      queryClient.setQueryData(['trainingStatus'], d)
    } catch (err) {
      const detail = err.response?.data?.detail || err.message || 'Erreur inconnue'
      notify({ title: 'Erreur entraînement', description: detail, type: 'error', important: true })
    } finally {
      setTrainingLoading(false)
    }
  }

  const handleCheckAutoRetrain = async () => {
    try {
      const res = await trainingAPI.checkAutoRetrain()
      const d = res.data
      notify({
        title: 'Vérification auto-entrainement',
        description: d.should_retrain
          ? `Réentraînement recommandé. ${d.reason || ''}`
          : `Pas de réentraînement nécessaire. ${d.reason || ''}`,
        type: d.should_retrain ? 'warning' : 'success',
        important: true,
      })
      if (d.status) queryClient.setQueryData(['learningStatus'], d.status)
    } catch (err) {
      const detail = err.response?.data?.detail || err.message || 'Erreur inconnue'
      notify({ title: 'Erreur vérification', description: detail, type: 'error', important: true })
    }
  }

  const handleToggleAutoRetrain = async () => {
    setToggleLoading(true)
    try {
      const newState = !learningStatus?.auto_retrain_enabled
      await trainingAPI.configureLearning({ auto_retrain_enabled: newState })
      queryClient.setQueryData(['learningStatus'], prev => ({ ...prev, auto_retrain_enabled: newState }))
      notify({
        title: newState ? 'Auto-entrainement activé' : 'Auto-entrainement désactivé',
        description: newState ? 'Le modèle sera réentraîné automatiquement.' : 'Le réentraînement automatique est désactivé.',
        type: 'success',
        important: true,
      })
    } catch (err) {
      const detail = err.response?.data?.detail || err.message || 'Erreur inconnue'
      notify({ title: 'Erreur configuration', description: detail, type: 'error', important: true })
    } finally {
      setToggleLoading(false)
    }
  }

  return (
    <div>
      <div className="flex flex-wrap justify-between items-start gap-4 mb-5">
        <div>
          <h1 className="text-lg font-bold text-oracle-text">
            Dashboard Exécutif
          </h1>
          <p className="text-xs text-oracle-muted mt-0.5">Vue d'ensemble du système SRM-RSK</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => fetchDashboard(true)}
            className="apex-btn-secondary apex-btn-sm"
          >
            <RefreshCw size={14} />
            Actualiser
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        <StatCard
          icon={Zap}
          label="Consommation Totale"
          value={(stats?.total_consumption_kwh ?? stats?.total_consumption)?.toLocaleString()}
          color="#0572CE"
          subtitle="kWh"
        />
        <StatCard
          icon={Users}
          label="Nombre de Clients"
          value={stats?.unique_clients ?? stats?.total_clients}
          color="#548235"
        />
        <StatCard
          icon={AlertTriangle}
          label="Anomalies"
          value={stats?.total_anomalies}
          color="#C74634"
        />
        <StatCard
          icon={TrendingUp}
          label="Moyenne/client"
          value={(stats?.avg_consumption_kwh ?? stats?.avg_consumption)?.toFixed(1)}
          color="#012B5B"
          subtitle="kWh/mois"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <ChartCard title="Tendance Mensuelle" className="lg:col-span-2">
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={stats?.monthly_trend || stats?.monthlyTrend || []}>
              <defs>
                <linearGradient id="colorConsumption" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0572CE" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#0572CE" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E5E5" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#707070' }} axisLine={{ stroke: '#D6D6D6' }} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#707070' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ borderRadius: 3, border: '1px solid #D6D6D6', fontSize: 12, fontFamily: 'Source Sans 3, Arial, sans-serif' }}
              />
              <Area type="monotone" dataKey="consumption" stroke="#0572CE" fill="url(#colorConsumption)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Top Quartiers">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={stats?.top_consuming_neighborhoods || stats?.top_quartiers || []} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E5E5" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11, fill: '#707070' }} axisLine={{ stroke: '#D6D6D6' }} tickLine={false} />
              <YAxis dataKey="name" type="category" width={110} tick={{ fontSize: 10, fill: '#707070' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ borderRadius: 3, border: '1px solid #D6D6D6', fontSize: 12, fontFamily: 'Source Sans 3, Arial, sans-serif' }}
              />
              <Bar dataKey="consumption" fill="#0572CE" radius={[0, 2, 2, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

    </div>
  )
}
