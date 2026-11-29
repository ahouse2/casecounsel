import { Outlet, NavLink } from 'react-router-dom'
import { 
  FileText, 
  FolderOpen, 
  Stamp, 
  Monitor, 
  Settings,
  Scale,
  CreditCard,
  Brain
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'

interface NavItem {
  path: string
  label: string
  icon: React.ComponentType<{ className?: string }>
}

export default function Layout() {
  const { user } = useAuth()
  
  const navItems: NavItem[] = [
    { path: '/case/1', label: 'Timeline', icon: FileText },
    { path: '/case/1/documents', label: 'Documents', icon: FolderOpen },
    { path: '/case/1/exhibits', label: 'Exhibits', icon: Stamp },
    { path: '/case/1/courtroom', label: 'Courtroom', icon: Monitor },
  ]

  const renderNavItem = (item: NavItem) => {
    const Icon = item.icon
    return (
      <NavLink
        key={item.path}
        to={item.path}
        className={({ isActive }: { isActive: boolean }) => 
          `flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
            isActive 
              ? 'bg-yellow-500/20 text-yellow-400' 
              : 'text-casecounsel-muted hover:text-white hover:bg-white/5'
          }`
        }
      >
        <Icon className="w-5 h-5" />
        {item.label}
      </NavLink>
    )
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
          <div className="px-2 py-1 text-xs font-medium text-casecounsel-muted uppercase tracking-wider">
            Current Case
          </div>
          {navItems.map(renderNavItem)}
        </nav>
        
        <div className="p-4 border-t border-white/10">
          <NavLink
            to="/pricing"
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-casecounsel-muted hover:text-white hover:bg-white/5 transition-colors"
          >
            <CreditCard className="w-5 h-5" />
            Plans
          </NavLink>
          <NavLink
            to="/settings"
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-casecounsel-muted hover:text-white hover:bg-white/5 transition-colors"
          >
            <Settings className="w-5 h-5" />
            Settings
          </NavLink>
        </div>
      </aside>
      
      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 bg-casecounsel-slate/50 backdrop-blur-sm border-b border-white/10 flex items-center justify-between px-6">
          <h1 className="text-lg font-semibold">CaseCounsel</h1>
          <div className="flex items-center gap-4">
            <Brain className="w-5 h-5 text-yellow-400" aria-label="Co-Counsel AI Active" />
            <div className="w-8 h-8 rounded-full bg-yellow-500/20 flex items-center justify-center text-sm font-medium">
              {user?.email?.[0]?.toUpperCase() || 'U'}
            </div>
          </div>
        </header>
        <Outlet />
      </main>
    </div>
  )
}