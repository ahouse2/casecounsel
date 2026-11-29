import { Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  FileText,
  FolderOpen,
  Stamp,
  Monitor,
  Settings,
  Scale,
  Brain,
  CreditCard,
  Briefcase,
  LogOut,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'

interface NavItem {
  path: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  end?: boolean
}

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
    isActive
      ? 'bg-yellow-500/20 text-yellow-400'
      : 'text-casecounsel-muted hover:text-white hover:bg-white/5'
  }`

function renderNavItem(item: NavItem) {
  const Icon = item.icon
  return (
    <NavLink key={item.path} to={item.path} end={item.end} className={linkClass}>
      <Icon className="w-5 h-5" />
      {item.label}
    </NavLink>
  )
}

export default function Layout() {
  const { user, signOut } = useAuth()
  const { pathname } = useLocation()
  const navigate = useNavigate()

  // The sidebar sits above the :caseId route segment, so read the current
  // case from the path rather than from route params.
  const caseId = pathname.startsWith('/case/') ? pathname.split('/')[2] || null : null

  const caseNav: NavItem[] = caseId
    ? [
        { path: `/case/${caseId}`, label: 'Timeline', icon: FileText, end: true },
        { path: `/case/${caseId}/documents`, label: 'Documents', icon: FolderOpen },
        { path: `/case/${caseId}/exhibits`, label: 'Exhibits', icon: Stamp },
        { path: `/case/${caseId}/courtroom`, label: 'Courtroom', icon: Monitor },
      ]
    : []

  const handleSignOut = async () => {
    await signOut()
    navigate('/auth', { replace: true })
  }

  return (
    <div className="min-h-screen bg-casecounsel-navy text-white flex">
      <aside className="w-64 bg-casecounsel-slate border-r border-white/10 flex flex-col">
        <div className="p-4 border-b border-white/10">
          <NavLink to="/" className="flex items-center gap-2">
            <Scale className="w-8 h-8 text-yellow-400" />
            <span className="font-bold text-xl">CaseCounsel</span>
          </NavLink>
          <p className="text-xs text-casecounsel-muted mt-1">AI Co-Counsel</p>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {renderNavItem({ path: '/', label: 'Cases', icon: Briefcase, end: true })}

          {caseNav.length > 0 && (
            <>
              <div className="px-2 pt-4 pb-1 text-xs font-medium text-casecounsel-muted uppercase tracking-wider">
                Current Case
              </div>
              {caseNav.map(renderNavItem)}
            </>
          )}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-1">
          {renderNavItem({ path: '/pricing', label: 'Plans', icon: CreditCard })}
          {renderNavItem({ path: '/settings', label: 'Settings', icon: Settings })}
        </div>
      </aside>

      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 bg-casecounsel-slate/50 backdrop-blur-sm border-b border-white/10 flex items-center justify-between px-6">
          <h1 className="text-lg font-semibold">CaseCounsel</h1>
          <div className="flex items-center gap-4">
            <Brain className="w-5 h-5 text-yellow-400" aria-label="Co-Counsel AI Active" />
            <div
              className="w-8 h-8 rounded-full bg-yellow-500/20 flex items-center justify-center text-sm font-medium"
              title={user?.email ?? undefined}
            >
              {user?.email?.[0]?.toUpperCase() || 'U'}
            </div>
            <button
              onClick={handleSignOut}
              className="text-casecounsel-muted hover:text-white transition-colors"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </header>
        <Outlet />
      </main>
    </div>
  )
}
