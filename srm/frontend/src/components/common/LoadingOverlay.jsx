import { Loader2 } from 'lucide-react'

export default function LoadingOverlay({ message = 'Chargement...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 min-h-[180px]">
      <Loader2 size={28} className="text-apex-600 animate-spin" />
      <p className="text-xs text-oracle-muted">{message}</p>
    </div>
  )
}
