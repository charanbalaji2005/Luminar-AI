'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { FileText, Trash2, Clock, CheckCircle, Loader, AlertCircle, ExternalLink, Search } from 'lucide-react'
import toast from 'react-hot-toast'
import { researchAPI } from '@/lib/api'

const STATUS_CONFIG: Record<string, any> = {
  pending: { color: '#f59e0b', icon: Clock, label: 'Pending' },
  processing: { color: '#00d4ff', icon: Loader, label: 'Processing' },
  completed: { color: '#00ff87', icon: CheckCircle, label: 'Completed' },
  failed: { color: '#ff4757', icon: AlertCircle, label: 'Failed' },
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const router = useRouter()

  const fetchProjects = async () => {
    try {
      const r = await researchAPI.list()
      setProjects(r.data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchProjects() }, [])

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!confirm('Delete this project?')) return
    try {
      await researchAPI.delete(id)
      setProjects(prev => prev.filter(p => p.id !== id))
      toast.success('Project deleted')
    } catch {
      toast.error('Failed to delete')
    }
  }

  const filtered = projects.filter(p =>
    p.topic.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="p-8">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
        <h1 className="font-display text-3xl font-bold text-white tracking-wider">HISTORY</h1>
        <p className="text-slate-500 mt-1">Past AI research generations and projects</p>
      </motion.div>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search history..."
          className="input-cyber w-full max-w-md pl-11 pr-4 py-2.5 text-sm"
        />
      </div>

      {loading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="glass rounded-xl h-20 shimmer" style={{ border: '1px solid #1a2535' }} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass rounded-2xl p-16 text-center" style={{ border: '1px solid #1a2535' }}>
          <FileText className="w-16 h-16 text-slate-700 mx-auto mb-4" />
          <p className="text-slate-400 text-lg font-medium">No history found</p>
          <p className="text-slate-600 text-sm mt-1 mb-6">Start your first AI research session</p>
          <motion.button
            onClick={() => router.push('/dashboard/research')}
            className="btn-cyber-primary px-8 py-3 text-sm"
            whileHover={{ scale: 1.02 }}
          >
            🚀 New Research
          </motion.button>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((project, i) => {
            const s = STATUS_CONFIG[project.status] || STATUS_CONFIG.pending
            const StatusIcon = s.icon
            return (
              <motion.div
                key={project.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.06 }}
                onClick={() => router.push(`/dashboard/projects/${project.id}`)}
                className="glass rounded-xl p-5 cursor-pointer glass-hover transition-all group"
                style={{ border: '1px solid #1a2535' }}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                      style={{ background: `${s.color}15`, border: `1px solid ${s.color}30` }}>
                      <StatusIcon className="w-5 h-5" style={{ color: s.color }} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white group-hover:text-cyan transition-colors truncate">
                        {project.topic}
                      </div>
                      <div className="flex items-center gap-3 mt-1">
                        <span className="text-xs text-slate-500">
                          {new Date(project.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded-full font-medium"
                          style={{ background: `${s.color}15`, color: s.color, border: `1px solid ${s.color}30` }}>
                          {s.label}
                        </span>
                        <div className="flex gap-1">
                          {project.has_report && <span className="text-xs px-1.5 py-0.5 rounded" style={{ background: 'rgba(0,255,135,0.1)', color: '#00ff87' }}>Report</span>}
                          {project.has_slides && <span className="text-xs px-1.5 py-0.5 rounded" style={{ background: 'rgba(236,72,153,0.1)', color: '#ec4899' }}>Slides</span>}
                          {project.has_diagram && <span className="text-xs px-1.5 py-0.5 rounded" style={{ background: 'rgba(245,158,11,0.1)', color: '#f59e0b' }}>Diagram</span>}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 sm:ml-4 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity justify-end">
                    <button
                      onClick={(e) => { e.stopPropagation(); router.push(`/dashboard/projects/${project.id}`) }}
                      className="p-2 rounded-lg hover:bg-cyan/10 text-slate-500 hover:text-cyan transition-all"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </button>
                    <button
                      onClick={(e) => handleDelete(project.id, e)}
                      className="p-2 rounded-lg hover:bg-red-400/10 text-slate-500 hover:text-red-400 transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>
      )}
    </div>
  )
}
