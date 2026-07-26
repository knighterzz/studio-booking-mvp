export function LoadingState({ label = 'Memuat data...' }: { label?: string }) {
  return <div className="loading-state">{label}</div>
}
