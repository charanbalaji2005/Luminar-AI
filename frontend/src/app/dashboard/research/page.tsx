'use client'
import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { FlaskConical, Upload, Link, FileText, X, Zap, Brain, Search, FileBarChart, Image, Presentation, ArrowLeft } from 'lucide-react'
import toast from 'react-hot-toast'
import { researchAPI } from '@/lib/api'

const AGENTS = [
  { icon: '🎯', name: 'Coordinator', desc: 'Orchestrates the workflow', color: '#8b5cf6' },
  { icon: '🔍', name: 'Research', desc: 'Searches & gathers data', color: '#3b82f6' },
  { icon: '📝', name: 'Summarizer', desc: 'Extracts key insights', color: '#06b6d4' },
  { icon: '🗺️', name: 'Diagram', desc: 'Creates visual maps', color: '#f59e0b' },
  { icon: '🎨', name: 'Presentation', desc: 'Builds slides', color: '#ec4899' },
  { icon: '📊', name: 'Report', desc: 'Writes full report', color: '#10b981' },
]

export default function ResearchPage() {
  const [topic, setTopic] = useState('')
  const [description, setDescription] = useState('')
  const [url, setUrl] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [inputMode, setInputMode] = useState<'text' | 'url' | 'file'>('text')
  const fileRef = useRef<HTMLInputElement>(null)
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!topic.trim()) {
      toast.error('Please enter a research topic')
      return
    }
    setLoading(true)
    try {
      const fd = new FormData()
      fd.append('topic', topic)
      if (description) fd.append('description', description)
      if (url && inputMode === 'url') fd.append('url', url)
      if (file && inputMode === 'file') fd.append('file', file)

      const res = await researchAPI.create(fd)
      toast.success('Research started! Agents are working...')
      router.push(`/dashboard/projects/${res.data.id}`)
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to start research')
      setLoading(false)
    }
  }

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
        <button 
          onClick={() => router.back()} 
          className="flex items-center gap-2 text-sm text-slate-500 hover:text-cyan transition-colors mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
        <h1 className="font-display text-3xl font-bold text-white tracking-wider mb-2">NEW RESEARCH</h1>
        <p className="text-slate-500">Deploy 6 AI agents to research any topic autonomously.</p>
      </motion.div>

      {/* Agents preview */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2 my-6"
      >
        {AGENTS.map((agent, i) => (
          <motion.div
            key={agent.name}
            className="glass rounded-xl p-3 text-center"
            style={{ border: `1px solid ${agent.color}25` }}
            animate={{ y: [0, -4, 0] }}
            transition={{ duration: 2.5 + i * 0.3, repeat: Infinity, delay: i * 0.2 }}
          >
            <div className="text-xl mb-1">{agent.icon}</div>
            <div className="text-xs font-semibold text-white">{agent.name}</div>
            <div className="text-xs text-slate-500 mt-0.5 leading-tight">{agent.desc}</div>
          </motion.div>
        ))}
      </motion.div>

      {/* Form */}
      <motion.form
        onSubmit={handleSubmit}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="glass rounded-2xl p-6"
        style={{ border: '1px solid rgba(0,212,255,0.15)' }}
      >
        {/* Topic */}
        <div className="mb-5">
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
            Research Topic *
          </label>
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g. The impact of quantum computing on cryptography"
            className="input-cyber w-full px-4 py-3.5 text-sm"
            required
          />
        </div>

        {/* Description */}
        <div className="mb-5">
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
            Additional Context (optional)
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add specific angles, questions, or requirements..."
            className="input-cyber w-full px-4 py-3 text-sm resize-none"
            rows={3}
          />
        </div>

        {/* Input mode selector */}
        <div className="mb-4">
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
            Additional Source (optional)
          </label>
          <div className="flex gap-2 mb-3">
            {[
              { mode: 'text', icon: Search, label: 'Web Search' },
              { mode: 'url', icon: Link, label: 'URL' },
              { mode: 'file', icon: Upload, label: 'Upload File' },
            ].map(({ mode, icon: Icon, label }) => (
              <button
                key={mode}
                type="button"
                onClick={() => setInputMode(mode as any)}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-all"
                style={inputMode === mode ? {
                  background: 'rgba(0,212,255,0.15)',
                  border: '1px solid rgba(0,212,255,0.4)',
                  color: '#00d4ff',
                } : {
                  background: 'rgba(8,13,20,0.8)',
                  border: '1px solid #1a2535',
                  color: '#64748b',
                }}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            {inputMode === 'url' && (
              <motion.div
                key="url"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
              >
                <input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://example.com/research-paper"
                  className="input-cyber w-full px-4 py-3 text-sm"
                />
              </motion.div>
            )}

            {inputMode === 'file' && (
              <motion.div
                key="file"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
              >
                <div
                  onClick={() => fileRef.current?.click()}
                  className="border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all"
                  style={{ borderColor: file ? '#00ff87' : '#1a2535' }}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault()
                    const f = e.dataTransfer.files[0]
                    if (f) setFile(f)
                  }}
                >
                  {file ? (
                    <div className="flex items-center justify-center gap-3">
                      <FileText className="w-5 h-5 text-emerald-400" />
                      <span className="text-sm text-emerald-400 font-medium">{file.name}</span>
                      <button type="button" onClick={(e) => { e.stopPropagation(); setFile(null) }}>
                        <X className="w-4 h-4 text-slate-500 hover:text-red-400" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <Upload className="w-6 h-6 text-slate-600 mx-auto mb-2" />
                      <p className="text-sm text-slate-500">Drop PDF, DOCX, or TXT here</p>
                      <p className="text-xs text-slate-600 mt-1">Max 50MB</p>
                    </>
                  )}
                </div>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".pdf,.docx,.txt"
                  className="hidden"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Expected outputs */}
        <div className="mb-6 p-4 rounded-xl" style={{ background: 'rgba(0,212,255,0.05)', border: '1px solid rgba(0,212,255,0.1)' }}>
          <p className="text-xs font-semibold text-cyan/70 uppercase tracking-wider mb-2">Expected Outputs</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {[
              { icon: FileBarChart, label: 'Research Report' },
              { icon: Presentation, label: 'Presentation Slides' },
              { icon: Image, label: 'Diagrams & Mind Maps' },
              { icon: Brain, label: 'Key Insights Summary' },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-2 text-xs text-slate-400">
                <Icon className="w-3.5 h-3.5 text-cyan/50" />
                {label}
              </div>
            ))}
          </div>
        </div>

        {/* Submit */}
        <motion.button
          type="submit"
          disabled={loading || !topic.trim()}
          className="btn-cyber-primary w-full py-4 text-sm flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
          whileHover={{ scale: loading ? 1 : 1.01 }}
          whileTap={{ scale: loading ? 1 : 0.99 }}
        >
          {loading ? (
            <>
              <div className="w-5 h-5 border-2 border-void/40 border-t-void rounded-full animate-spin" />
              <span>DEPLOYING AGENTS...</span>
            </>
          ) : (
            <>
              <Zap className="w-5 h-5" />
              <span>LAUNCH AI RESEARCH TEAM</span>
            </>
          )}
        </motion.button>
      </motion.form>
    </div>
  )
}
