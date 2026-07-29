import { createContext, useContext, useReducer, useCallback } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { dashboardAPI, adminAPI } from '../api/endpoints'

const AppContext = createContext()

const initialState = {
  stats: null,
  neighborhoods: [],
  anomalies: [],
  mapData: null,
  pipelineRunning: false,
  lastPipelineId: null,
  dataStatus: null,
}

function reducer(state, action) {
  switch (action.type) {
    case 'SET_STATS': return { ...state, stats: action.payload }
    case 'SET_NEIGHBORHOODS': return { ...state, neighborhoods: action.payload }
    case 'SET_ANOMALIES': return { ...state, anomalies: action.payload }
    case 'SET_MAP_DATA': return { ...state, mapData: action.payload }
    case 'SET_PIPELINE_RUNNING': return { ...state, pipelineRunning: action.payload }
    case 'SET_LAST_PIPELINE_ID': return { ...state, lastPipelineId: action.payload }
    case 'SET_DATA_STATUS': return { ...state, dataStatus: action.payload }
    default: return state
  }
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState)
  const queryClient = useQueryClient()

  const fetchDashboard = useCallback(async (force = false) => {
    if (force) {
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    }
    const results = await Promise.allSettled([
      dashboardAPI.stats(),
      dashboardAPI.neighborhoods(),
      dashboardAPI.anomalies(),
      dashboardAPI.map(),
      adminAPI.dataStatus(),
    ])
    const [statsRes, hoodsRes, anomaliesRes, mapRes, dataStatusRes] = results
    if (statsRes.status === 'fulfilled') dispatch({ type: 'SET_STATS', payload: statsRes.value.data })
    if (hoodsRes.status === 'fulfilled') dispatch({ type: 'SET_NEIGHBORHOODS', payload: hoodsRes.value.data })
    if (anomaliesRes.status === 'fulfilled') dispatch({ type: 'SET_ANOMALIES', payload: anomaliesRes.value.data })
    if (mapRes.status === 'fulfilled') dispatch({ type: 'SET_MAP_DATA', payload: mapRes.value.data })
    if (dataStatusRes.status === 'fulfilled') dispatch({ type: 'SET_DATA_STATUS', payload: dataStatusRes.value.data })
  }, [queryClient])

  return (
    <AppContext.Provider value={{ state, dispatch, fetchDashboard }}>
      {children}
    </AppContext.Provider>
  )
}

export const useApp = () => useContext(AppContext)
