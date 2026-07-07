import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { ThemeProvider } from '../../hooks/useTheme'
import { AuthProvider } from '../../api/auth'
import { type ReactNode } from 'react'

interface WrapperOptions {
  path?: string
  initialEntries?: string[]
}

export function TestWrapper({ children, initialEntries }: { children: ReactNode; initialEntries?: string[] }) {
  return (
    <MemoryRouter initialEntries={initialEntries || ['/']}>
      <ThemeProvider>
        <AuthProvider>
          {children}
        </AuthProvider>
      </ThemeProvider>
    </MemoryRouter>
  )
}

/** Wraps children in a <Route> so useParams() returns values from the path */
export function RouteWrapper({ path, children }: { path: string; children: ReactNode }) {
  const entries = [path]
  return (
    <MemoryRouter initialEntries={entries}>
      <ThemeProvider>
        <AuthProvider>
          <Routes>
            <Route path={path} element={children} />
          </Routes>
        </AuthProvider>
      </ThemeProvider>
    </MemoryRouter>
  )
}
