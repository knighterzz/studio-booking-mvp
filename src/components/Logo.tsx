import { Link } from 'react-router-dom'

export function Logo() {
  return (
    <Link className="brand" to="/" aria-label="Ruang Reka Studio">
      <span className="brand-mark">RR</span>
      <span>
        <strong>Ruang Reka</strong>
        <small>Creative Studio</small>
      </span>
    </Link>
  )
}
