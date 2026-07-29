import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../contexts/AppContext'
import {
  Eye, Search, ArrowUpDown, ArrowUp, ArrowDown, Users,
  ChevronsLeft, ChevronLeft, ChevronRight, ChevronsRight,
} from 'lucide-react'

export default function ClientDashboard() {
  const navigate = useNavigate()
  const { state } = useApp()
  const clients = state.mapData?.clients || []
  const [search, setSearch] = useState('')
  const [neighborhoodFilter, setNeighborhoodFilter] = useState('')
  const [tarifFilter, setTarifFilter] = useState('')
  const [sortField, setSortField] = useState('id')
  const [sortDir, setSortDir] = useState('asc')
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(10)

  const neighborhoodOptions = useMemo(() => {
    const set = new Set(clients.map(c => c.neighborhood).filter(Boolean))
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [clients])

  const tarifOptions = useMemo(() => {
    const set = new Set(clients.map(c => c.type_tarif).filter(Boolean))
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [clients])

  const filtered = useMemo(() => {
    return clients
      .filter(c =>
        !search || `${c.id} ${c.nom} ${c.neighborhood || ''} ${c.adresse || ''} ${c.type_tarif || ''} ${c.numero_facture || ''}`.toLowerCase().includes(search.toLowerCase())
      )
      .filter(c => !neighborhoodFilter || c.neighborhood === neighborhoodFilter)
      .filter(c => !tarifFilter || c.type_tarif === tarifFilter)
      .sort((a, b) => {
        const rawA = a[sortField]
        const rawB = b[sortField]
        const numA = parseFloat(rawA)
        const numB = parseFloat(rawB)
        const bothNumeric = rawA !== undefined && rawA !== null && rawA !== '' &&
                             rawB !== undefined && rawB !== null && rawB !== '' &&
                             !isNaN(numA) && !isNaN(numB)
        if (bothNumeric) {
          return sortDir === 'asc' ? numA - numB : numB - numA
        }
        const va = (rawA || '').toString().toLowerCase()
        const vb = (rawB || '').toString().toLowerCase()
        return sortDir === 'asc' ? va.localeCompare(vb) : vb.localeCompare(va)
      })
  }, [clients, search, neighborhoodFilter, tarifFilter, sortField, sortDir])

  const totalPages = Math.ceil(filtered.length / rowsPerPage)
  const paginated = filtered.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)

  const getPageNumbers = (current, total) => {
    const delta = 1
    const pages = []
    const rangeStart = Math.max(1, current - delta)
    const rangeEnd = Math.min(total - 2, current + delta)
    pages.push(0)
    if (rangeStart > 1) pages.push('ellipsis-start')
    for (let i = rangeStart; i <= rangeEnd; i++) pages.push(i)
    if (rangeEnd < total - 2) pages.push('ellipsis-end')
    if (total > 1) pages.push(total - 1)
    return pages
  }

  const toggleSort = (field) => {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortField(field); setSortDir('asc') }
    setPage(0)
  }

  const SortIcon = ({ field }) => {
    if (sortField !== field) return <ArrowUpDown size={10} className="text-oracle-muted" />
    return sortDir === 'asc'
      ? <ArrowUp size={10} className="text-apex-600" />
      : <ArrowDown size={10} className="text-apex-600" />
  }

  const columns = [
    { field: 'id', label: 'ID' },
    { field: 'nom', label: 'Nom' },
    { field: 'adresse', label: 'Adresse', className: 'hidden md:table-cell' },
    { field: 'neighborhood', label: 'Quartier', className: 'hidden sm:table-cell' },
    { field: 'type_tarif', label: 'Tarif', className: 'hidden lg:table-cell' },
  ]

  if (!clients.length) {
    return (
      <div>
        <div className="mb-5">
          <h1 className="text-lg font-bold text-oracle-text">Dashboard Clients IA</h1>
          <p className="text-xs text-oracle-muted mt-0.5">Portefeuille Clients</p>
        </div>
        <div className="apex-region p-10 text-center">
          <Users size={28} className="mx-auto text-oracle-muted mb-2" />
          <p className="text-sm text-oracle-muted">Chargement des clients...</p>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="flex flex-col gap-3 mb-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold text-oracle-text">Dashboard Clients IA</h1>
            <p className="text-xs text-oracle-muted mt-0.5">Portefeuille Clients — {filtered.length} résultat{filtered.length !== 1 ? 's' : ''}</p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-oracle-muted pointer-events-none" />
            <input
              type="text"
              className="apex-input pl-8 text-xs"
              placeholder="Rechercher un client..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(0) }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            className="apex-select text-xs w-auto"
            value={neighborhoodFilter}
            onChange={(e) => { setNeighborhoodFilter(e.target.value); setPage(0) }}
          >
            <option value="">Tous les quartiers</option>
            {neighborhoodOptions.map(n => <option key={n} value={n}>{n}</option>)}
          </select>

          <select
            className="apex-select text-xs w-auto"
            value={tarifFilter}
            onChange={(e) => { setTarifFilter(e.target.value); setPage(0) }}
          >
            <option value="">Tous les tarifs</option>
            {tarifOptions.map(t => <option key={t} value={t}>{t}</option>)}
          </select>

          {(search || neighborhoodFilter || tarifFilter) && (
            <button
              onClick={() => { setSearch(''); setNeighborhoodFilter(''); setTarifFilter(''); setPage(0) }}
              className="text-xs font-medium text-apex-600 hover:text-apex-700 hover:underline"
            >
              Effacer les filtres
            </button>
          )}
        </div>
      </div>

      <div className="apex-region overflow-hidden">
        <div className="overflow-x-auto">
          <table className="apex-table">
            <thead>
              <tr>
                {columns.map(({ field, label, className = '' }) => (
                  <th
                    key={field}
                    onClick={() => toggleSort(field)}
                    className={`cursor-pointer select-none hover:text-oracle-text ${className}`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {label}
                      <SortIcon field={field} />
                    </span>
                  </th>
                ))}
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginated.map((c) => (
                <tr key={c.id}>
                  <td className="font-mono font-semibold text-oracle-text">
                    {c.id}
                  </td>
                  <td className="text-oracle-text font-medium blur-sm">{c.nom}</td>
                  <td className="text-oracle-muted blur-sm hidden md:table-cell max-w-[220px] truncate">
                    {c.adresse}
                  </td>
                  <td className="hidden sm:table-cell">
                    <span className="apex-badge-info ">
                      {c.neighborhood || 'Non défini'}
                    </span>
                  </td>
                  <td className="hidden lg:table-cell">
                    <span className="apex-badge-neutral">
                      {c.type_tarif || 'N/A'}
                    </span>
                  </td>
                  <td className="text-right">
                    <button
                      onClick={() => navigate(`/clients/${c.id}`)}
                      className="apex-btn-secondary apex-btn-sm"
                    >
                      <Eye size={12} />
                      Détails
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center">
                    <Users size={24} className="mx-auto text-oracle-border mb-2" />
                    <p className="text-sm text-oracle-muted">Aucun client trouvé</p>
                    <p className="text-xs text-oracle-muted mt-1">Essayez un autre nom, quartier ou identifiant.</p>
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
              {[5, 10, 25, 50].map(n => <option key={n} value={n}>{n}</option>)}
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
              {getPageNumbers(page, totalPages).map((p, idx) =>
                p === 'ellipsis-start' || p === 'ellipsis-end' ? (
                  <span key={p + idx} className="w-7 h-7 flex items-center justify-center text-oracle-muted select-none">…</span>
                ) : (
                  <button
                    key={p}
                    onClick={() => setPage(p)}
                    className={`w-7 h-7 text-xs font-semibold transition-colors ${
                      page === p
                        ? 'bg-apex-600 text-white border border-apex-700'
                        : 'border border-oracle-border text-oracle-muted hover:bg-oracle-lightgray'
                    }`}
                  >
                    {p + 1}
                  </button>
                )
              )}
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
