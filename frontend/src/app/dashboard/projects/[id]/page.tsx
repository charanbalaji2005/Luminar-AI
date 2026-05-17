'use client'
import { useEffect, useState, useRef } from 'react'
import { useParams } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Brain, FileText, LayoutGrid, Image, ChevronDown, ChevronUp,
  CheckCircle, Loader, AlertCircle, Clock, ArrowRight, Download, MessageSquare, Send, Bot, User, ArrowLeft
} from 'lucide-react'
import { researchAPI, createWS } from '@/lib/api'
import toast from 'react-hot-toast'
import dynamic from 'next/dynamic'

const MermaidDiagram = dynamic(() => import('@/components/agents/MermaidDiagram'), { ssr: false })

const AGENTS = [
  { key: 'coordinator', icon: '🎯', name: 'Coordinator', color: '#8b5cf6' },
  { key: 'research', icon: '🔍', name: 'Research', color: '#3b82f6' },
  { key: 'summarizer', icon: '📝', name: 'Summarizer', color: '#06b6d4' },
  { key: 'diagram', icon: '🗺️', name: 'Diagram', color: '#f59e0b' },
  { key: 'presentation', icon: '🎨', name: 'Presentation', color: '#ec4899' },
  { key: 'report', icon: '📊', name: 'Report', color: '#10b981' },
]

type Tab = 'workflow' | 'report' | 'slides' | 'diagram' | 'qa'

export default function ProjectPage() {
  const { id } = useParams() as { id: string }
  const [project, setProject] = useState<any>(null)
  const [logs, setLogs] = useState<any[]>([])
  const [report, setReport] = useState<any>(null)
  const [slides, setSlides] = useState<any>(null)
  const [diagram, setDiagram] = useState<any>(null)
  const [progress, setProgress] = useState(0)
  const [activeTab, setActiveTab] = useState<Tab>('workflow')
  const [expandedSlide, setExpandedSlide] = useState<number | null>(0)
  const logsRef = useRef<HTMLDivElement>(null)
  const wsRef = useRef<WebSocket | null>(null)

  // Chat state
  const [chatMessages, setChatMessages] = useState<{role: 'user'|'assistant', text: string}[]>([
    { role: 'assistant', text: 'Hi! I am ready to answer any questions you have about this research report.' }
  ])
  const [chatInput, setChatInput] = useState('')
  const [chatLoading, setChatLoading] = useState(false)
  const chatEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [chatMessages])

  const handleAskQuestion = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!chatInput.trim() || chatLoading) return
    const userMsg = chatInput.trim()
    setChatInput('')
    setChatMessages(prev => [...prev, { role: 'user', text: userMsg }])
    setChatLoading(true)

    try {
      const res = await researchAPI.askQuestion(id as string, userMsg)
      setChatMessages(prev => [...prev, { role: 'assistant', text: res.data.answer }])
    } catch (err) {
      toast.error('Failed to get answer')
      setChatMessages(prev => [...prev, { role: 'assistant', text: 'Sorry, I encountered an error while trying to answer.' }])
    } finally {
      setChatLoading(false)
    }
  }

  const fetchAll = async () => {
    try {
      const [proj, logsRes] = await Promise.all([
        researchAPI.get(id),
        researchAPI.getLogs(id),
      ])
      setProject(proj.data)
      setLogs(logsRes.data)

      if (proj.data.status === 'completed') {
        setProgress(100)
        const [rep, sli, dia] = await Promise.all([
          researchAPI.getReport(id).catch(() => null),
          researchAPI.getSlides(id).catch(() => null),
          researchAPI.getDiagram(id).catch(() => null),
        ])
        if (rep) setReport(rep.data)
        if (sli) setSlides(sli.data)
        if (dia) setDiagram(dia.data)
      }
    } catch (err) {
      toast.error('Failed to load project')
    }
  }

  useEffect(() => {
    fetchAll()

    // WebSocket for real-time updates
    const ws = createWS(id)
    wsRef.current = ws

    ws.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data)
        if (msg.type === 'agent_update') {
          setLogs(prev => [...prev, {
            id: Date.now(),
            agent_name: msg.agent,
            status: msg.status,
            message: msg.message,
            timestamp: msg.timestamp,
          }])
          // Update agents status in project
          setProject((prev: any) => prev ? {
            ...prev,
            agents_status: { ...prev.agents_status, [msg.agent]: msg.status }
          } : prev)
        } else if (msg.type === 'progress') {
          setProgress(msg.progress)
        } else if (msg.type === 'complete') {
          setTimeout(fetchAll, 1500)
        }
      } catch {}
    }

    ws.onopen = () => ws.send('ping')

    const ping = setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) ws.send('ping')
    }, 25000)

    return () => {
      clearInterval(ping)
      ws.close()
    }
  }, [id])

  // Auto-scroll logs
  useEffect(() => {
    if (logsRef.current) {
      logsRef.current.scrollTop = logsRef.current.scrollHeight
    }
  }, [logs])

  if (!project) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="w-10 h-10 border-2 border-cyan border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  const agentStatus = project.agents_status || {}
  const isCompleted = project.status === 'completed'
  const isProcessing = project.status === 'processing'

  return (
    <div className="p-8">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
        <button 
          onClick={() => router.back()} 
          className="flex items-center gap-2 text-sm text-slate-500 hover:text-cyan transition-colors mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className={`w-2 h-2 rounded-full ${isProcessing ? 'bg-cyan animate-pulse' : isCompleted ? 'bg-emerald' : 'bg-slate-500'}`}
                style={isProcessing ? { boxShadow: '0 0 8px #00d4ff' } : isCompleted ? { boxShadow: '0 0 8px #00ff87' } : {}} />
              <span className="text-xs font-mono text-slate-500 uppercase tracking-widest">
                {isProcessing ? 'Processing' : isCompleted ? 'Completed' : project.status}
              </span>
            </div>
            <h1 className="font-display text-2xl font-bold text-white tracking-wide">{project.topic}</h1>
          </div>
        </div>

        {/* Progress bar */}
        {(isProcessing || progress > 0) && (
          <div className="mt-4">
            <div className="flex justify-between text-xs text-slate-500 mb-1.5">
              <span className="font-mono">OVERALL PROGRESS</span>
              <span className="font-mono text-cyan">{progress}%</span>
            </div>
            <div className="h-1.5 rounded-full overflow-hidden" style={{ background: '#1a2535' }}>
              <motion.div
                className="h-full rounded-full progress-bar"
                style={{ background: 'linear-gradient(90deg, #00d4ff, #00ff87)' }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>
          </div>
        )}
      </motion.div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2 scrollbar-hide">
        {[
          { key: 'workflow', icon: Brain, label: 'Workflow' },
          { key: 'report', icon: FileText, label: 'Report', disabled: !report },
          { key: 'slides', icon: LayoutGrid, label: 'Slides', disabled: !slides },
          { key: 'diagram', icon: Image, label: 'Diagram', disabled: !diagram },
          { key: 'qa', icon: MessageSquare, label: 'Ask Doubt', disabled: !report },
        ].map(({ key, icon: Icon, label, disabled }) => (
          <button
            key={key}
            onClick={() => !disabled && setActiveTab(key as Tab)}
            disabled={disabled}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all"
            style={activeTab === key ? {
              background: 'rgba(0,212,255,0.15)',
              border: '1px solid rgba(0,212,255,0.4)',
              color: '#00d4ff',
            } : {
              background: 'rgba(8,13,20,0.6)',
              border: '1px solid #1a2535',
              color: disabled ? '#2d3748' : '#64748b',
              cursor: disabled ? 'not-allowed' : 'pointer',
            }}
          >
            <Icon className="w-4 h-4" />
            {label}
            {!disabled && key !== 'workflow' && (
              <span className="w-1.5 h-1.5 rounded-full bg-emerald" style={{ boxShadow: '0 0 4px #00ff87' }} />
            )}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {/* Workflow Tab */}
        {activeTab === 'workflow' && (
          <motion.div key="workflow" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="grid grid-cols-1 lg:grid-cols-3 gap-6">

            {/* Agents grid */}
            <div className="lg:col-span-2">
              <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3">Agent Status</h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-6">
                {AGENTS.map((agent) => {
                  const status = agentStatus[agent.key] || 'idle'
                  const isRunning = status === 'running'
                  const isDone = status === 'completed'
                  const isFailed = status === 'failed'
                  return (
                    <motion.div
                      key={agent.key}
                      className="glass rounded-xl p-4"
                      style={{
                        border: `1px solid ${isRunning ? agent.color : isDone ? '#00ff87' : isFailed ? '#ff4757' : '#1a2535'}30`,
                        boxShadow: isRunning ? `0 0 20px ${agent.color}20` : '',
                      }}
                      animate={isRunning ? { boxShadow: [`0 0 10px ${agent.color}20`, `0 0 30px ${agent.color}40`, `0 0 10px ${agent.color}20`] } : {}}
                      transition={{ duration: 1.5, repeat: Infinity }}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xl">{agent.icon}</span>
                        <div className={`status-dot ${status}`} />
                      </div>
                      <div className="text-xs font-semibold text-white">{agent.name}</div>
                      <div className="text-xs mt-1 font-mono"
                        style={{ color: isRunning ? agent.color : isDone ? '#00ff87' : isFailed ? '#ff4757' : '#475569' }}>
                        {isRunning ? '● RUNNING' : isDone ? '✓ DONE' : isFailed ? '✗ FAILED' : '○ IDLE'}
                      </div>
                    </motion.div>
                  )
                })}
              </div>

              {/* Flow arrows */}
              {isCompleted && (
                <div className="flex items-center justify-center gap-1 text-xs text-slate-600 font-mono mb-4">
                  {AGENTS.map((a, i) => (
                    <span key={a.key}>
                      <span style={{ color: a.color }}>{a.name.slice(0, 3)}</span>
                      {i < AGENTS.length - 1 && <span className="mx-1">→</span>}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Logs panel */}
            <div>
              <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3">
                Live Activity
              </h2>
              <div
                ref={logsRef}
                className="glass rounded-xl p-4 h-96 overflow-y-auto space-y-2"
                style={{ border: '1px solid #1a2535' }}
              >
                {logs.length === 0 ? (
                  <div className="flex items-center justify-center h-full text-slate-600 text-xs">
                    Waiting for agents...
                  </div>
                ) : (
                  logs.map((log, i) => {
                    const agent = AGENTS.find(a => a.key === log.agent_name)
                    return (
                      <motion.div
                        key={log.id || i}
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="text-xs p-2 rounded-lg"
                        style={{ background: 'rgba(8,13,20,0.8)', border: '1px solid #1a2535' }}
                      >
                        <div className="flex items-center gap-2 mb-0.5">
                          <span>{agent?.icon || '🤖'}</span>
                          <span className="font-semibold" style={{ color: agent?.color || '#00d4ff' }}>
                            {log.agent_name}
                          </span>
                          <span className="text-slate-600 ml-auto">
                            {new Date(log.timestamp).toLocaleTimeString()}
                          </span>
                        </div>
                        <p className="text-slate-400 leading-relaxed">{log.message}</p>
                      </motion.div>
                    )
                  })
                )}
              </div>
            </div>
          </motion.div>
        )}

        {/* Report Tab */}
        {activeTab === 'report' && report && (
          <motion.div key="report" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {/* Export Actions */}
            <div className="flex justify-end mb-6 gap-3">
              <button 
                onClick={() => window.print()} 
                className="flex items-center gap-2 px-4 py-2 bg-slate-800 text-white rounded-lg hover:bg-slate-700 text-sm font-medium transition-colors"
              >
                <Download className="w-4 h-4" /> Export PDF
              </button>
              <button 
                onClick={() => window.location.href = `/api/research/${project.id}/export/docx`} 
                className="flex items-center gap-2 px-4 py-2 bg-slate-800 text-white rounded-lg hover:bg-slate-700 text-sm font-medium transition-colors"
              >
                <Download className="w-4 h-4" /> Export DOCX
              </button>
            </div>

            {/* White Paper UI */}
            <div className="bg-white text-slate-900 rounded-lg shadow-2xl p-8 md:p-16 max-w-4xl mx-auto min-h-[1056px] font-sans printable-report">
              <h1 className="text-3xl font-bold text-slate-900 mb-6 text-center">{report.title}</h1>
              <div className="h-px bg-slate-200 mb-8" />

              <div className="mb-8">
                <h3 className="text-lg font-bold text-slate-800 uppercase tracking-wider mb-3">Executive Summary</h3>
                <p className="text-slate-700 leading-relaxed">{report.executive_summary}</p>
              </div>

              {report.findings?.length > 0 && (
                <div className="mb-8">
                  <h3 className="text-lg font-bold text-slate-800 uppercase tracking-wider mb-4 border-b border-slate-200 pb-2">Key Findings</h3>
                  <div className="space-y-4">
                    {report.findings.map((f: any, i: number) => (
                      <div key={i} className="mb-4">
                        <div className="text-md font-bold text-slate-800 mb-1">{f.section}</div>
                        <p className="text-slate-700 leading-relaxed">{f.content}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {report.key_insights?.length > 0 && (
                <div className="mb-8">
                  <h3 className="text-lg font-bold text-slate-800 uppercase tracking-wider mb-4 border-b border-slate-200 pb-2">Key Insights</h3>
                  <ul className="space-y-3 list-disc pl-5">
                    {report.key_insights.map((insight: string, i: number) => (
                      <li key={i} className="text-slate-700 leading-relaxed">
                        {insight}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {report.recommendations?.length > 0 && (
                <div className="mb-8">
                  <h3 className="text-lg font-bold text-slate-800 uppercase tracking-wider mb-4 border-b border-slate-200 pb-2">Recommendations</h3>
                  <ol className="space-y-3 list-decimal pl-5">
                    {report.recommendations.map((rec: string, i: number) => (
                      <li key={i} className="text-slate-700 leading-relaxed">
                        <span className="font-semibold text-slate-800">Action:</span> {rec}
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {report.references?.length > 0 && (
                <div className="mt-12">
                  <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4 border-b border-slate-200 pb-2">References & Sources</h3>
                  <ul className="space-y-2">
                    {report.references.map((ref: string, i: number) => (
                      <li key={i} className="text-xs text-slate-600 font-mono break-all">
                        [{i + 1}] {ref}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* Slides Tab */}
        {activeTab === 'slides' && slides && (
          <motion.div key="slides" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <h2 className="font-semibold text-white mb-4">{slides.title}</h2>
            <div className="space-y-3">
              {slides.slides?.map((slide: any, i: number) => (
                <motion.div
                  key={i}
                  className="glass rounded-xl overflow-hidden"
                  style={{ border: '1px solid #1a2535' }}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <button
                    onClick={() => setExpandedSlide(expandedSlide === i ? null : i)}
                    className="w-full flex items-center justify-between p-4 text-left"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-6 h-6 rounded flex items-center justify-center text-xs font-bold text-void"
                        style={{ background: 'linear-gradient(135deg, #00d4ff, #0099cc)' }}>
                        {i + 1}
                      </div>
                      <span className="text-sm font-semibold text-white">{slide.title}</span>
                    </div>
                    {expandedSlide === i ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
                  </button>
                  <AnimatePresence>
                    {expandedSlide === i && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="px-4 pb-4 overflow-hidden"
                      >
                        <ul className="space-y-2">
                          {slide.bullet_points?.map((bp: string, j: number) => (
                            <li key={j} className="flex items-start gap-2 text-sm text-slate-300">
                              <span className="text-cyan mt-0.5">▸</span>
                              {bp}
                            </li>
                          ))}
                        </ul>
                        {slide.notes && (
                          <div className="mt-3 p-2 rounded text-xs text-slate-500 italic" style={{ background: 'rgba(0,0,0,0.3)' }}>
                            Speaker notes: {slide.notes}
                          </div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Diagram Tab */}
        {activeTab === 'diagram' && diagram && (
          <motion.div key="diagram" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <h2 className="font-semibold text-white mb-4">{diagram.title}</h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {diagram.mermaid_code && (
                <div className="glass rounded-xl p-6" style={{ border: '1px solid rgba(245,158,11,0.2)' }}>
                  <h3 className="text-xs font-semibold text-amber-400 uppercase tracking-wider mb-4">Mind Map</h3>
                  <MermaidDiagram code={diagram.mermaid_code} />
                </div>
              )}
              {diagram.flowchart_code && (
                <div className="glass rounded-xl p-6" style={{ border: '1px solid rgba(0,212,255,0.2)' }}>
                  <h3 className="text-xs font-semibold text-cyan uppercase tracking-wider mb-4">Flow Diagram</h3>
                  <MermaidDiagram code={diagram.flowchart_code} />
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* Q&A Tab */}
        {activeTab === 'qa' && report && (
          <motion.div key="qa" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="glass rounded-2xl flex flex-col h-[600px] max-h-[70vh] overflow-hidden" style={{ border: '1px solid rgba(0,212,255,0.2)' }}>
              {/* Header */}
              <div className="p-4 border-b border-border/50 bg-black/20 flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-cyan/10 border border-cyan/20 text-cyan">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-semibold text-white text-sm">Research Assistant</h3>
                  <p className="text-xs text-slate-400">Ask questions about your generated report</p>
                </div>
              </div>

              {/* Chat History */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {chatMessages.map((msg, i) => (
                  <div key={i} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${msg.role === 'user' ? 'bg-indigo-500/20 text-indigo-400' : 'bg-cyan/20 text-cyan'}`}>
                      {msg.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                    </div>
                    <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap leading-relaxed ${msg.role === 'user' ? 'bg-indigo-500/10 text-slate-300 border border-indigo-500/20' : 'bg-black/30 text-slate-300 border border-slate-800'}`}>
                      {msg.text}
                    </div>
                  </div>
                ))}
                {chatLoading && (
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-cyan/20 text-cyan">
                      <Bot className="w-4 h-4" />
                    </div>
                    <div className="bg-black/30 text-slate-400 border border-slate-800 rounded-2xl px-4 py-3 text-sm flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-cyan animate-bounce" />
                      <div className="w-1.5 h-1.5 rounded-full bg-cyan animate-bounce" style={{ animationDelay: '0.2s' }} />
                      <div className="w-1.5 h-1.5 rounded-full bg-cyan animate-bounce" style={{ animationDelay: '0.4s' }} />
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Input Area */}
              <div className="p-4 border-t border-border/50 bg-black/20 flex flex-col gap-3">
                {chatMessages.length === 1 && (
                  <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
                    {["Summarize the key findings", "What are the limitations?", "Explain the methodology", "Give me a TL;DR"].map((suggestion, idx) => (
                      <button
                        key={idx}
                        onClick={(e) => {
                          setChatInput(suggestion);
                          // We wait for state update to trigger form submission
                          setTimeout(() => {
                            const form = document.getElementById('chat-form') as HTMLFormElement;
                            if (form) form.requestSubmit();
                          }, 50);
                        }}
                        className="whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-medium bg-slate-800/50 text-slate-300 border border-slate-700 hover:bg-cyan/10 hover:text-cyan hover:border-cyan/30 transition-all"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                )}
                <form id="chat-form" onSubmit={handleAskQuestion} className="relative">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Ask a question about the findings..."
                    disabled={chatLoading}
                    className="w-full bg-black/40 border border-slate-700 rounded-xl pl-4 pr-12 py-3 text-sm text-white focus:outline-none focus:border-cyan/50 transition-colors disabled:opacity-50"
                  />
                  <button
                    type="submit"
                    disabled={!chatInput.trim() || chatLoading}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-lg bg-cyan text-black hover:bg-cyan/90 disabled:opacity-50 disabled:hover:bg-cyan transition-colors"
                  >
                    <Send className="w-4 h-4 ml-0.5" />
                  </button>
                </form>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
