import { Link } from 'react-router-dom'
import { formatCurrency } from '../lib/format'
import type { Studio } from '../types'

export function StudioCard({ studio }: { studio: Studio }) {
  return (
    <article className={`studio-card accent-${studio.accent}`}>
      <div className="studio-visual">
        <span>{studio.name}</span>
      </div>
      <div className="studio-content">
        <div className="row-between">
          <h3>{studio.name}</h3>
          <span className="capacity">Maks. {studio.capacity} orang</span>
        </div>
        <p>{studio.description}</p>
        <ul className="facility-list">
          {studio.facilities.slice(0, 4).map((facility) => (
            <li key={facility}>{facility}</li>
          ))}
        </ul>
        <div className="row-between card-footer">
          <div>
            <small>Mulai dari</small>
            <strong>{formatCurrency(studio.pricePerHour)}/jam</strong>
          </div>
          <Link className="button button-secondary" to={`/booking?studio=${studio.id}`}>
            Pilih studio
          </Link>
        </div>
      </div>
    </article>
  )
}
