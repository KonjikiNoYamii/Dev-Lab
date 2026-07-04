import { ReactNode } from 'react'

type EmptyStateProps = {
  icon: ReactNode
  title: string
  description?: string
  action?: ReactNode
  size?: 'default' | 'small'
  className?: string
}

export function EmptyState({ icon, title, description, action, size = 'default', className }: EmptyStateProps) {
  return (
    <div className={`empty-state${size === 'small' ? ' small' : ''}${className ? ` ${className}` : ''}`}>
      <div className="empty-icon">{icon}</div>
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {action && <div style={{ marginTop: '0.75rem' }}>{action}</div>}
    </div>
  )
}
