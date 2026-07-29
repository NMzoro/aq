import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, BarChart, Bar, Cell } from 'recharts'
import { useApp } from '../contexts/AppContext'
import { dashboardAPI, forecastAPI } from '../api/endpoints'
import { ArrowLeft, Loader2, User, BarChart3, TrendingUp, TrendingDown, Download } from 'lucide-react'
import { generateFacturePDF, generatePredictionPDF } from '../utils/generateInvoice'

const tooltipStyle = { borderRadius: 3, border: '1px solid #D6D6D6', fontSize: 12, fontFamily: 'Source Sans 3, Arial, sans-serif' }
const IMPORTANCE_COLORS = ['#0572CE', '#012B5B', '#045da8', '#023764', '#3a7cb8', '#5a94ca', '#8ab5dc', '#0572CE', '#012B5B', '#045da8']

export default function ClientDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { state } = useApp()

  const client = (state.mapData?.clients || []).find(c => String(c.id) === String(id))

  const { data: history = [] } = useQuery({
    queryKey: ['clientHistory', id],
    queryFn: () => dashboardAPI.clientHistory(id).then(r => r.data || []),
    enabled: !!id,
    staleTime: 120_000,
  })

  const { data: predictions } = useQuery({
    queryKey: ['clientPredictions', id],
    queryFn: () => forecastAPI.client(id, 6).then(r => r.data),
    enabled: !!id,
    staleTime: 120_000,
  })

  const { data: featureImportance } = useQuery({
    queryKey: ['featureImportance', id],
    queryFn: () => forecastAPI.featureImportance(id).then(r => r.data),
    enabled: !!id,
    staleTime: 300_000,
  })

  const allSeries = predictions?.all_predictions_series || predictions?.client_predictions_series || []

  const chartData = (() => {
    const hist = history.map(h => {
      const refDate = h.date_releve_precedent || h.date_releve_courant || ''
      return {
        date: refDate ? refDate.slice(0, 7) : '',
        consommation: h.consommation,
      }
    })
    const pred = allSeries.map(p => ({
      date: p.date?.slice(0, 7) || '',
      prévision: p.valeur,
    }))
    const all = [...hist]
    if (pred.length > 0) {
      const lastDate = hist.length > 0 ? hist[hist.length - 1].date : ''
      const gap = lastDate ? pred.filter(p => p.date > lastDate) : pred
      all.push(...gap)
    }
    return all
  })()

  const importanceData = (featureImportance?.features || []).map(f => ({
    name: f.label || f.name,
    importance: f.percentage || 0,
    direction: f.direction || 'neutre',
    correlation: f.correlation,
    explanation: f.explanation || '',
  }))

  if (!client) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 size={24} className="animate-spin text-apex-600" />
      </div>
    )
  }

  return (
    <div>
      <button
        onClick={() => navigate('/clients')}
        className="inline-flex items-center gap-1 text-xs font-medium text-apex-600 hover:text-apex-700 hover:underline mb-4"
      >
        <ArrowLeft size={14} />
        Retour à la liste des clients
      </button>

      <div className="flex items-center gap-3 mb-5">
        <div className="flex items-center justify-center w-9 h-9 bg-apex-600/10 shrink-0">
          <User size={18} className="text-apex-600" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-oracle-text blur-sm">{client.nom}</h1>
          <p className="text-xs text-oracle-muted">
            Client <span className="font-mono">#{client.id}</span> · {client.neighborhood || 'Quartier non défini'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-2 space-y-4">
          <div className="apex-region">
            <div className="apex-region-header">
              <h2 className="apex-region-title">Historique et Prévisions</h2>
            </div>
            <div className="p-4">
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E5E5" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#707070' }} axisLine={{ stroke: '#D6D6D6' }} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#707070' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line type="monotone" dataKey="consommation" stroke="#548235" strokeWidth={2} dot={false} name="Historique" />
                  <Line type="monotone" dataKey="prévision" stroke="#0572CE" strokeWidth={2} strokeDasharray="5 5" dot={false} name="Prévision" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {predictions?.client_predictions_series?.length > 0 && (
            <div className="apex-region">
              <div className="apex-region-header">
                <h2 className="apex-region-title">Prévisions détaillées</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="apex-table">
                  <thead>
                    <tr>
                      <th>Mois</th>
                      <th className="text-right">Consommation prévue (kWh)</th>
                      <th className="text-center">PDF</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allSeries.map((p, i) => (
                      <tr key={i}>
                        <td className="font-medium text-oracle-text capitalize">
                          {new Date(p.date.slice(0, 10)).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}
                        </td>
                        <td className="text-right font-mono font-semibold text-oracle-text">
                          {p.valeur.toFixed(1)}
                        </td>
                        <td className="text-center">
                          <button
                            onClick={() => generatePredictionPDF(client, p)}
                            className="apex-btn-secondary apex-btn-sm"
                            title="Télécharger la prévision PDF"
                          >
                            <Download size={11} />
                            PDF
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {history.length > 0 && (
            <div className="apex-region">
              <div className="apex-region-header">
                <h2 className="apex-region-title">Historique de consommation & Factures</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="apex-table">
                  <thead>
                    <tr>
                      <th>Période</th>
                      <th className="text-right">Index préc.</th>
                      <th className="text-right">Index cour.</th>
                      <th className="text-right">Consommation (kWh)</th>
                      <th className="text-right">Jours</th>
                      <th className="text-center">Facture</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((h, i) => {
                      const moisLabel = h.mois && h.annee
                        ? `${String(h.mois).padStart(2, '0')}/${h.annee}`
                        : h.date_releve_courant?.slice(0, 7) || '-'
                      return (
                        <tr key={i}>
                          <td className="font-medium text-oracle-text">{moisLabel}</td>
                          <td className="text-right font-mono text-oracle-muted">
                            {h.index_precedent != null ? h.index_precedent : '-'}
                          </td>
                          <td className="text-right font-mono text-oracle-muted">
                            {h.index_courant != null ? h.index_courant : '-'}
                          </td>
                          <td className="text-right font-mono font-semibold text-oracle-text">
                            {h.consommation?.toFixed(1) ?? '-'}
                          </td>
                          <td className="text-right text-oracle-muted">{h.nb_jour || '-'}</td>
                          <td className="text-center">
                            <button
                              onClick={() => generateFacturePDF(client, h)}
                              className="apex-btn-secondary apex-btn-sm"
                              title="Télécharger la facture PDF"
                            >
                              <Download size={11} />
                              PDF
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {importanceData.length > 0 && (
            <div className="apex-region">
              <div className="apex-region-header">
                <div className="flex items-center gap-2">
                  <BarChart3 size={14} className="text-apex-600" />
                  <h2 className="apex-region-title">Facteurs influençant la consommation</h2>
                </div>
              </div>
              <div className="p-4">

                <ResponsiveContainer width="100%" height={Math.max(200, Math.min(importanceData.length, 15) * 24)}>
                  <BarChart data={importanceData.slice(0, 15)} layout="vertical" margin={{ left: 10, right: 30, top: 5, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E5E5" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 10, fill: '#707070' }} axisLine={{ stroke: '#D6D6D6' }} tickLine={false} unit="%" />
                    <YAxis type="category" dataKey="name" width={200} tick={{ fontSize: 10, fill: '#333' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(value, name, props) => {
                        const item = importanceData[props.index]
                        return [`${value}%${item?.correlation ? ` (r=${item.correlation})` : ''}`, 'Importance']
                      }}
                    />
                    <Bar dataKey="importance" radius={[0, 2, 2, 0]} barSize={14}>
                      {importanceData.slice(0, 15).map((entry, index) => (
                        <Cell
                          key={index}
                          fill={entry.direction === 'positive' ? '#548235'
                            : entry.direction === 'negative' ? '#C74634'
                            : IMPORTANCE_COLORS[index % IMPORTANCE_COLORS.length]}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>

                {featureImportance?.direction_summary && (
                  <div className="mt-4 space-y-3">
                    {featureImportance.direction_summary.augmentation?.length > 0 && (
                      <div className="p-3 border border-green-200 bg-green-50">
                        <div className="flex items-center gap-1.5 mb-2">
                          <TrendingUp size={12} className="text-oracle-green" />
                          <span className="text-[10px] font-bold text-oracle-green uppercase tracking-wider">Facteurs augmentant la consommation</span>
                        </div>
                        <div className="space-y-2">
                          {featureImportance.direction_summary.augmentation.map((f, i) => (
                            <div key={i} className="border-b border-green-200 last:border-0 pb-2 last:pb-0">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-semibold text-oracle-text">{f.label || f.name}</span>
                                <span className="font-medium text-oracle-green font-mono">
                                  +{f.percentage}% ·
                                </span>
                              </div>
                              {f.explanation && (
                                <p className="text-[11px] text-oracle-muted mt-0.5">{f.explanation}</p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {featureImportance.direction_summary.diminution?.length > 0 && (
                      <div className="p-3 border border-red-200 bg-red-50">
                        <div className="flex items-center gap-1.5 mb-2">
                          <TrendingDown size={12} className="text-oracle-red" />
                          <span className="text-[10px] font-bold text-oracle-red uppercase tracking-wider">Facteurs diminuant la consommation</span>
                        </div>
                        <div className="space-y-2">
                          {featureImportance.direction_summary.diminution.map((f, i) => (
                            <div key={i} className="border-b border-red-200 last:border-0 pb-2 last:pb-0">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-semibold text-oracle-text">{f.label || f.name}</span>
                                <span className="font-medium text-oracle-red font-mono">
                                  {f.percentage}% · 
                                </span>
                              </div>
                              {f.explanation && (
                                <p className="text-[11px] text-oracle-muted mt-0.5">{f.explanation}</p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="mt-4">
                  <h3 className="text-[10px] font-bold text-oracle-muted uppercase tracking-wider mb-2">
                    Tous les facteurs disponibles ({featureImportance.features.length})
                  </h3>
                  <div className="space-y-1.5 max-h-[500px] overflow-y-auto">
                    {featureImportance.features.map((f, i) => (
                      <div
                        key={i}
                        className="p-2.5 border border-oracle-border hover:border-apex-600/40 transition-colors"
                      >
                        <div className="flex items-center justify-between text-xs mb-0.5">
                          <div className="flex items-center gap-2">
                            <div
                              className="w-2 h-2 flex-shrink-0"
                              style={{ backgroundColor: f.direction === 'positive' ? '#548235' : f.direction === 'negative' ? '#C74634' : IMPORTANCE_COLORS[i % IMPORTANCE_COLORS.length] }}
                            />
                            <span className="font-semibold text-oracle-text">{f.label || f.name}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span
                              className="font-semibold font-mono"
                              style={{ color: f.direction === 'positive' ? '#548235' : f.direction === 'negative' ? '#C74634' : '#333' }}
                            >
                              {f.percentage}%
                            </span>
                          </div>
                        </div>
                        {f.explanation && (
                          <p className="text-[11px] text-oracle-muted mt-0.5 pl-4">{f.explanation}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="apex-region h-fit">
          <div className="apex-region-header">
            <h2 className="apex-region-title">Informations Client</h2>
          </div>
          <div className="p-4 space-y-3">
            <div>
              <p className="text-[10px] text-oracle-muted uppercase tracking-wider font-semibold">ID</p>
              <p className="text-sm font-mono font-semibold text-oracle-text">{client.id}</p>
            </div>
            <div>
              <p className="text-[10px] text-oracle-muted uppercase tracking-wider font-semibold">Nom</p>
              <p className="text-sm text-oracle-text blur-sm">{client.nom}</p>
            </div>
            <div>
              <p className="text-[10px] text-oracle-muted uppercase tracking-wider font-semibold">Adresse</p>
              <p className="text-sm text-oracle-text blur-sm">{client.adresse}</p>
            </div>
            <div>
              <p className="text-[10px] text-oracle-muted uppercase tracking-wider font-semibold">Quartier</p>
              <p className="text-sm text-oracle-text">{client.neighborhood || 'Non défini'}</p>
            </div>
            {client.police && (
              <div>
                <p className="text-[10px] text-oracle-muted uppercase tracking-wider font-semibold">Police</p>
                <p className="text-sm font-mono text-oracle-text">{client.police}</p>
              </div>
            )}
            {client.type_tarif && (
              <div>
                <p className="text-[10px] text-oracle-muted uppercase tracking-wider font-semibold">Type de Tarif</p>
                <span className="apex-badge-info">{client.type_tarif}</span>
              </div>
            )}


            {allSeries.length > 0 && (
              <div className="mt-2 p-3 bg-apex-600/5 border border-apex-600/20">
                <p className="text-[10px] text-oracle-muted uppercase tracking-wider font-semibold mb-1">Prochain mois</p>
                <p className="text-xl font-bold text-apex-600 font-mono">
                  {allSeries[0].valeur.toFixed(1)} kWh
                </p>
                <p className="text-xs text-oracle-muted mt-1 capitalize">
                  {new Date(allSeries[0].date.slice(0, 10) + 'T00:00:00').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
