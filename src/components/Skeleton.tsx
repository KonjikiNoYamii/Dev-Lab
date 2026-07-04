type SkeletonVariant = 'text' | 'title' | 'card' | 'circle' | 'line'

type SkeletonProps = {
  variant?: SkeletonVariant
  width?: string
  height?: string
  borderRadius?: string
  count?: number
  className?: string
  style?: React.CSSProperties
}

const defaultProps: Record<SkeletonVariant, { width: string; height: string; borderRadius: string }> = {
  text: { width: '100%', height: '0.75rem', borderRadius: 'var(--radius-sm, 6px)' },
  title: { width: '60%', height: '1rem', borderRadius: 'var(--radius-sm, 6px)' },
  card: { width: '100%', height: '120px', borderRadius: 'var(--radius-sm, 8px)' },
  circle: { width: '40px', height: '40px', borderRadius: '50%' },
  line: { width: '100%', height: '1px', borderRadius: '0' },
}

export function Skeleton({ variant = 'text', width, height, borderRadius, count = 1, className, style }: SkeletonProps) {
  const base = defaultProps[variant]
  const items = Array.from({ length: count })

  return (
    <>
      {items.map((_, i) => (
        <div
          key={i}
          className={`skeleton skeleton-${variant}${className ? ` ${className}` : ''}`}
          style={{
            width: width || base.width,
            height: height || base.height,
            borderRadius: borderRadius || base.borderRadius,
            ...style,
            ...(i < count - 1 ? { marginBottom: '0.5rem' } : {}),
          }}
        />
      ))}
    </>
  )
}

export function SkeletonCard({ count = 1 }: { count?: number }) {
  return (
    <>
      {Array.from({ length }, (_, i) => (
        <div key={i} className="skeleton-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
            <div style={{ flex: 1 }}>
              <div className="skeleton skeleton-title" style={{ width: '70%', marginBottom: '0.5rem' }} />
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <div className="skeleton skeleton-text" style={{ width: '30%' }} />
                <div className="skeleton skeleton-text" style={{ width: '20%' }} />
                <div className="skeleton skeleton-text" style={{ width: '15%' }} />
              </div>
              <div style={{ display: 'flex', gap: '0.375rem' }}>
                <div className="skeleton" style={{ width: '60px', height: '1.25rem', borderRadius: '999px' }} />
                <div className="skeleton" style={{ width: '80px', height: '1.25rem', borderRadius: '999px' }} />
              </div>
            </div>
          </div>
        </div>
      ))}
    </>
  )
}

export function SkeletonJobDetail() {
  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '2rem 1.5rem' }}>
      <div className="skeleton skeleton-text" style={{ width: '150px', marginBottom: '1.5rem' }} />

      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
        <div className="skeleton skeleton-circle" style={{ width: '56px', height: '56px' }} />
        <div style={{ flex: 1 }}>
          <div className="skeleton skeleton-title" style={{ width: '50%', marginBottom: '0.375rem' }} />
          <div className="skeleton skeleton-text" style={{ width: '35%' }} />
        </div>
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' }}>
        <div className="skeleton" style={{ width: '80px', height: '1.5rem', borderRadius: '999px' }} />
        <div className="skeleton" style={{ width: '100px', height: '1.5rem', borderRadius: '999px' }} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: '1.5rem' }}>
        <div>
          <div className="skeleton skeleton-title" style={{ width: '40%', marginBottom: '0.75rem' }} />
          <div className="skeleton skeleton-text" style={{ marginBottom: '0.5rem' }} />
          <div className="skeleton skeleton-text" style={{ width: '90%', marginBottom: '0.5rem' }} />
          <div className="skeleton skeleton-text" style={{ width: '75%', marginBottom: '1.5rem' }} />

          <div className="skeleton skeleton-title" style={{ width: '30%', marginBottom: '0.75rem' }} />
          <div className="skeleton skeleton-text" style={{ width: '85%', marginBottom: '0.375rem' }} />
          <div className="skeleton skeleton-text" style={{ width: '70%', marginBottom: '0.375rem' }} />
          <div className="skeleton skeleton-text" style={{ width: '60%' }} />
        </div>

        <div>
          <div className="skeleton" style={{ width: '100%', height: '240px', borderRadius: 'var(--radius-sm, 8px)' }} />
        </div>
      </div>
    </div>
  )
}

export function SkeletonProfile() {
  return (
    <div className="container narrow page-content">
      <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', marginBottom: '2rem' }}>
        <div className="skeleton skeleton-circle" style={{ width: '80px', height: '80px' }} />
        <div style={{ flex: 1 }}>
          <div className="skeleton skeleton-title" style={{ width: '40%', marginBottom: '0.5rem' }} />
          <div className="skeleton skeleton-text" style={{ width: '25%', marginBottom: '0.375rem' }} />
          <div className="skeleton skeleton-text" style={{ width: '60%' }} />
        </div>
      </div>

      <div className="profile-section">
        <h3>Credential</h3>
        <div className="track-grid">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="skeleton" style={{ width: '100%', height: '100px', borderRadius: 'var(--radius, 12px)' }} />
          ))}
        </div>
      </div>

      <div className="profile-section">
        <h3>Sertifikat</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '0.75rem' }}>
          {Array.from({ length: 2 }, (_, i) => (
            <div key={i} className="skeleton" style={{ width: '100%', height: '160px', borderRadius: 'var(--radius, 12px)' }} />
          ))}
        </div>
      </div>
    </div>
  )
}

export function SkeletonList({ count = 3 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="skeleton-card">
          <div className="skeleton skeleton-title" style={{ width: '55%', marginBottom: '0.5rem' }} />
          <div className="skeleton skeleton-text" style={{ width: '35%', marginBottom: '0.375rem' }} />
          <div className="skeleton skeleton-text" style={{ width: '25%' }} />
        </div>
      ))}
    </>
  )
}
