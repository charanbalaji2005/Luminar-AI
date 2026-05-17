'use client'
import { usePathname, useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import {
  Brain, LayoutDashboard, FlaskConical, FileText,
  Settings, LogOut, ChevronRight, Zap, X
} from 'lucide-react'
import { useAuthStore } from '@/lib/store'
import toast from 'react-hot-toast'

const navItems = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', exact: true },
  { href: '/dashboard/research', icon: FlaskConical, label: 'New Research' },
  { href: '/dashboard/projects', icon: FileText, label: 'History' },
]

const agentItems = [
  { color: '#8b5cf6', icon: '🎯', label: 'Coordinator' },
  { color: '#3b82f6', icon: '🔍', label: 'Researcher' },
  { color: '#06b6d4', icon: '📝', label: 'Summarizer' },
  { color: '#f59e0b', icon: '🗺️', label: 'Diagram' },
  { color: '#ec4899', icon: '🎨', label: 'Presenter' },
  { color: '#10b981', icon: '📊', label: 'Reporter' },
]

interface SidebarProps {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
}

export default function Sidebar({ isOpen, setIsOpen }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const { user, logout } = useAuthStore()

  const handleLogout = () => {
    logout()
    toast.success('Logged out')
    router.push('/auth')
  }

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname.startsWith(href)

  return (
    <motion.aside
      initial={false}
      animate={{ x: isOpen ? 0 : (window.innerWidth < 768 ? -264 : 0) }}
      className={`fixed left-0 top-0 h-screen w-64 z-50 flex flex-col transition-transform duration-300 md:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}
      style={{
        background: 'rgba(8, 13, 20, 0.95)',
        borderRight: '1px solid #1a2535',
        backdropFilter: 'blur(20px)',
      }}
    >
      {/* Logo */}
      <div className="px-6 py-5 border-b border-border flex justify-between items-center">
        <div className="flex items-center gap-3">
          <motion.div
            className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, rgba(0,212,255,0.3), rgba(139,92,246,0.3))', border: '1px solid rgba(0,212,255,0.3)' }}
            animate={{ boxShadow: ['0 0 10px rgba(0,212,255,0.2)', '0 0 25px rgba(0,212,255,0.5)', '0 0 10px rgba(0,212,255,0.2)'] }}
            transition={{ duration: 2.5, repeat: Infinity }}
          >
            <Brain className="w-5 h-5 text-cyan" />
          </motion.div>
          <div>
            <div className="font-display text-xs font-bold text-white tracking-widest">LUMINAR AI</div>
            <div className="text-xs text-cyan/50 font-mono">v1.0</div>
          </div>
        </div>
        <button onClick={() => setIsOpen(false)} className="md:hidden text-slate-500 hover:text-cyan">
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="px-3 py-4 flex-1 overflow-y-auto">
        <div className="mb-6">
          <p className="text-xs font-semibold text-slate-600 uppercase tracking-widest px-3 mb-2">Navigation</p>
          {navItems.map((item) => {
            const active = isActive(item.href, item.exact)
            return (
              <motion.button
                key={item.href}
                onClick={() => {
                  router.push(item.href)
                  setIsOpen(false)
                }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl mb-1 text-left transition-all"
                style={active ? {
                  background: 'linear-gradient(135deg, rgba(0,212,255,0.15), rgba(0,212,255,0.05))',
                  border: '1px solid rgba(0,212,255,0.25)',
                  color: '#00d4ff',
                } : {
                  color: '#64748b',
                  border: '1px solid transparent',
                }}
                whileHover={{ x: 2 }}
              >
                <item.icon className="w-4 h-4 flex-shrink-0" />
                <span className="text-sm font-medium">{item.label}</span>
                {active && <ChevronRight className="w-3 h-3 ml-auto opacity-60" />}
              </motion.button>
            )
          })}
        </div>

        {/* Agents panel */}
        <div>
          <p className="text-xs font-semibold text-slate-600 uppercase tracking-widest px-3 mb-2">AI Agents</p>
          <div className="rounded-xl overflow-hidden" style={{ border: '1px solid #1a2535', background: 'rgba(13,21,32,0.5)' }}>
            {agentItems.map((agent, i) => (
              <div key={agent.label} className="flex items-center gap-2.5 px-3 py-2 border-b border-border/50 last:border-0">
                <div className="text-sm">{agent.icon}</div>
                <span className="text-xs text-slate-500">{agent.label}</span>
                <div className="ml-auto w-1.5 h-1.5 rounded-full" style={{ background: agent.color, boxShadow: `0 0 6px ${agent.color}` }} />
              </div>
            ))}
          </div>
        </div>

        {/* Quick action */}
        <motion.button
          onClick={() => {
            router.push('/dashboard/research')
            setIsOpen(false)
          }}
          className="w-full mt-4 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2"
          style={{
            background: 'linear-gradient(135deg, #00d4ff, #0099cc)',
            color: '#020408',
          }}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          <Zap className="w-4 h-4" />
          NEW RESEARCH
        </motion.button>
      </nav>

      {/* User */}
      <div className="px-4 py-4 border-t border-border">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-void"
            style={{ background: 'linear-gradient(135deg, #00d4ff, #0099cc)' }}>
            {user?.name?.[0]?.toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-semibold text-white truncate">{user?.name}</div>
            <div className="text-xs text-slate-500 truncate">{user?.projects_count || 0} projects</div>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-slate-500 hover:text-red-400 hover:bg-red-400/10 transition-all"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign out
        </button>
      </div>
    </motion.aside>
  )
}
