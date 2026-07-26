import { useEffect, useState } from 'react'
import { EmptyState } from '../components/EmptyState'
import { LoadingState } from '../components/LoadingState'
import { StudioCard } from '../components/StudioCard'
import { studioService } from '../services/studioService'
import type { Studio } from '../types'

export function StudiosPage() {
  const [studios, setStudios] = useState<Studio[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    studioService.list().then(setStudios).finally(() => setLoading(false))
  }, [])

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-heading">
          <span className="eyebrow">Daftar studio</span>
          <h1>Pilih ruang sesuai format produksimu.</h1>
          <p>Harga dihitung per jam. Durasi minimum booking adalah satu jam.</p>
        </div>
        {loading ? <LoadingState /> : studios.length ? (
          <div className="studio-grid">
            {studios.filter((studio) => studio.status === 'active').map((studio) => (
              <StudioCard key={studio.id} studio={studio} />
            ))}
          </div>
        ) : <EmptyState title="Belum ada studio" description="Tambahkan studio melalui dashboard admin." />}
      </div>
    </section>
  )
}
