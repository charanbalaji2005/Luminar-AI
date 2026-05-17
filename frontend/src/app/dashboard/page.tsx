'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { FlaskConical, FileText, Brain, TrendingUp, Clock, CheckCircle, Loader, AlertCircle } from 'lucide-react'
import { researchAPI } from '@/lib/api'
import { useAuthStore } from '@/lib/store'

const STATUS_CONFIG: Record<string, { color: string; icon: any; label: string }> = {
  pending: { color: '#f59e0b', icon: Clock, label: 'Pending' },
  processing: { color: '#00d4ff', icon: Loader, label: 'Processing' },
  completed: { color: '#00ff87', icon: CheckCircle, label: 'Completed' },
  failed: { color: '#ff4757', icon: AlertCircle, label: 'Failed' },
}

export default function DashboardPage() {
  const { user } = useAuthStore()
  const router = useRouter()
  const [projects, setProjects] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    researchAPI.list().then(r => {
      setProjects(r.data)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  const stats = {
    total: projects.length,
    completed: projects.filter(p => p.status === 'completed').length,
    processing: projects.filter(p => p.status === 'processing').length,
    reports: projects.filter(p => p.has_report).length,
  }

  const statCards = [
    { label: 'Total Projects', value: stats.total, icon: FileText, color: '#3b82f6', bg: 'rgba(59,130,246,0.1)' },
    { label: 'Completed', value: stats.completed, icon: CheckCircle, color: '#00ff87', bg: 'rgba(0,255,135,0.1)' },
    { label: 'Processing', value: stats.processing, icon: Loader, color: '#00d4ff', bg: 'rgba(0,212,255,0.1)' },
    { label: 'Reports Generated', value: stats.reports, icon: Brain, color: '#8b5cf6', bg: 'rgba(139,92,246,0.1)' },
  ]

  return (
    <div className="p-8">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <h1 className="font-display text-3xl font-bold text-white tracking-wider">
          MISSION CONTROL
        </h1>
        <p className="text-slate-500 mt-1">
          Welcome back, <span className="text-cyan">{user?.name}</span> — Luminar AI is ready.
        </p>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {statCards.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="glass rounded-2xl p-5"
            style={{ border: `1px solid ${stat.color}25` }}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: stat.bg }}>
                <stat.icon className="w-5 h-5" style={{ color: stat.color }} />
              </div>
              <TrendingUp className="w-4 h-4 text-slate-600" />
            </div>
            <div className="text-3xl font-bold text-white mb-1" style={{ color: stat.color }}>{stat.value}</div>
            <div className="text-xs text-slate-500 font-medium uppercase tracking-wider">{stat.label}</div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Projects */}
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-white">Recent Projects</h2>
            <button onClick={() => router.push('/dashboard/projects')} className="text-xs text-cyan hover:text-cyan/70 transition-colors">
              View all →
            </button>
          </div>
          <div className="space-y-3">
            {loading ? (
              [...Array(3)].map((_, i) => (
                <div key={i} className="glass rounded-xl h-16 shimmer" style={{ border: '1px solid #1a2535' }} />
              ))
            ) : projects.length === 0 ? (
              <div className="glass rounded-2xl p-10 text-center" style={{ border: '1px solid #1a2535' }}>
                <Brain className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                <p className="text-slate-500 text-sm">No research projects yet.</p>
                <motion.button
                  onClick={() => router.push('/dashboard/research')}
                  className="btn-cyber-primary px-6 py-2.5 text-sm mt-4"
                  whileHover={{ scale: 1.02 }}
                >
                  Start First Research
                </motion.button>
              </div>
            ) : (
              projects.slice(0, 5).map((project, i) => {
                const s = STATUS_CONFIG[project.status] || STATUS_CONFIG.pending
                const StatusIcon = s.icon
                return (
                  <motion.div
                    key={project.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.08 }}
                    onClick={() => router.push(`/dashboard/projects/${project.id}`)}
                    className="glass rounded-xl p-4 cursor-pointer glass-hover transition-all"
                    style={{ border: '1px solid #1a2535' }}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                          style={{ background: `${s.color}15`, border: `1px solid ${s.color}30` }}>
                          <StatusIcon className="w-4 h-4" style={{ color: s.color }} />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-white truncate">{project.topic}</div>
                          <div className="text-xs text-slate-500">{new Date(project.created_at).toLocaleDateString()}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 ml-3">
                        {project.has_report && <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(0,255,135,0.1)', color: '#00ff87', border: '1px solid rgba(0,255,135,0.2)' }}>Report</span>}
                        <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ background: `${s.color}15`, color: s.color, border: `1px solid ${s.color}30` }}>{s.label}</span>
                      </div>
                    </div>
                  </motion.div>
                )
              })
            )}
          </div>
        </div>

        {/* Quick Launch */}
        <div>
          <h2 className="font-semibold text-white mb-4">Quick Launch</h2>
          <motion.div
            className="glass rounded-2xl p-6"
            style={{ border: '1px solid rgba(0,212,255,0.15)' }}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <div className="text-center mb-5">
              <motion.div
                className="w-14 h-14 rounded-2xl mx-auto mb-3 flex items-center justify-center"
                style={{ background: 'linear-gradient(135deg, rgba(0,212,255,0.2), rgba(139,92,246,0.2))', border: '1px solid rgba(0,212,255,0.3)' }}
                animate={{ rotate: [0, 5, -5, 0] }}
                transition={{ duration: 4, repeat: Infinity }}
              >
                <FlaskConical className="w-7 h-7 text-cyan" />
              </motion.div>
              <h3 className="font-semibold text-white text-sm">Start Research</h3>
              <p className="text-xs text-slate-500 mt-1">Deploy 6 AI agents on any topic</p>
            </div>
            <motion.button
              onClick={() => router.push('/dashboard/research')}
              className="btn-cyber-primary w-full py-3 text-sm"
              whileHover={{ scale: 1.02 }}
            >
              🚀 LAUNCH AGENTS
            </motion.button>
          </motion.div>

          {/* Agent status overview */}
          <div className="glass rounded-2xl p-5 mt-4" style={{ border: '1px solid #1a2535' }}>
            <h3 className="text-sm font-semibold text-white mb-3">Agent Status</h3>
            {[
              { name: 'Coordinator', color: '#8b5cf6' },
              { name: 'Research', color: '#3b82f6' },
              { name: 'Summarizer', color: '#06b6d4' },
              { name: 'Diagram', color: '#f59e0b' },
              { name: 'Presenter', color: '#ec4899' },
              { name: 'Reporter', color: '#10b981' },
            ].map((agent) => (
              <div key={agent.name} className="flex items-center justify-between py-1.5">
                <span className="text-xs text-slate-400">{agent.name}</span>
                <div className="flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full" style={{ background: agent.color, boxShadow: `0 0 4px ${agent.color}` }} />
                  <span className="text-xs" style={{ color: agent.color }}>Ready</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
