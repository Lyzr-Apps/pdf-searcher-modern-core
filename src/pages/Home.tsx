import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { KnowledgeBaseUpload } from '@/components/KnowledgeBaseUpload'
import { callAIAgent, type NormalizedAgentResponse } from '@/utils/aiAgent'
import {
  Send,
  Loader2,
  FileText,
  Plus,
  Settings,
  ChevronDown,
  ChevronUp,
  Brain
} from 'lucide-react'
import { cn } from '@/lib/utils'

// Agent Configuration
const AGENT_ID = "69652e1cee6d749fb303ccb2"
const RAG_ID = "69652e08ee1898691306184a"

// TypeScript interfaces based on REAL test response data
interface Citation {
  source?: string
  page?: number
  excerpt?: string
  fileName?: string
  pageNumber?: number
  text?: string
}

interface AgentResult {
  answer: string
  citations: Citation[]
  error_message?: string
}

interface KnowledgeSearchResponse {
  status: 'success' | 'error'
  result: AgentResult
  message?: string
  metadata?: {
    agent_name?: string
    timestamp?: string
  }
}

interface Message {
  id: string
  type: 'user' | 'agent'
  content: string
  response?: KnowledgeSearchResponse
  timestamp: Date
  isLoading?: boolean
}

// Citation Badge Component
function CitationBadge({ index, citation }: { index: number; citation: Citation }) {
  const [isExpanded, setIsExpanded] = useState(false)

  const source = citation.source || citation.fileName || 'Unknown'
  const page = citation.page || citation.pageNumber
  const excerpt = citation.excerpt || citation.text || ''

  return (
    <div className="inline-block">
      <Badge
        variant="outline"
        className="cursor-pointer hover:bg-blue-500/10 border-blue-500/50 text-blue-400 text-xs ml-0.5"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        [{index + 1}]
      </Badge>
      {isExpanded && excerpt && (
        <div className="mt-2 p-3 bg-gray-800/50 border border-blue-500/30 rounded-md text-xs">
          <div className="flex items-center justify-between mb-1">
            <span className="text-blue-400 font-medium">{source}</span>
            {page && <span className="text-gray-400">Page {page}</span>}
          </div>
          <p className="text-gray-300 leading-relaxed">{excerpt}</p>
        </div>
      )}
    </div>
  )
}

// Sources Section Component
function SourcesSection({ citations }: { citations: Citation[] }) {
  const [isExpanded, setIsExpanded] = useState(false)

  if (!citations || citations.length === 0) return null

  return (
    <div className="mt-4 border-t border-gray-700 pt-4">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center gap-2 text-sm text-gray-400 hover:text-gray-300 transition-colors"
      >
        {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        <span className="font-medium">
          {citations.length} {citations.length === 1 ? 'Source' : 'Sources'}
        </span>
      </button>

      {isExpanded && (
        <div className="mt-3 space-y-3">
          {citations.map((citation, idx) => {
            const source = citation.source || citation.fileName || `Source ${idx + 1}`
            const page = citation.page || citation.pageNumber
            const excerpt = citation.excerpt || citation.text || ''

            return (
              <div
                key={idx}
                className="p-3 bg-gray-800/40 border border-gray-700 rounded-lg"
              >
                <div className="flex items-center gap-2 mb-2">
                  <Badge variant="outline" className="text-blue-400 border-blue-500/50">
                    {idx + 1}
                  </Badge>
                  <span className="text-sm font-medium text-gray-200">{source}</span>
                  {page && (
                    <span className="text-xs text-gray-400 ml-auto">Page {page}</span>
                  )}
                </div>
                {excerpt && (
                  <p className="text-sm text-gray-300 leading-relaxed font-mono">{excerpt}</p>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// Agent Message Component
function AgentMessage({ message }: { message: Message }) {
  const response = message.response

  if (message.isLoading) {
    return (
      <div className="flex gap-3 animate-in fade-in slide-in-from-left-2 duration-300">
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center flex-shrink-0">
          <Brain size={18} className="text-white" />
        </div>
        <div className="flex-1 bg-gray-800/40 border border-gray-700 rounded-lg p-4">
          <div className="flex items-center gap-2 text-gray-400">
            <Loader2 size={16} className="animate-spin" />
            <span className="text-sm">Searching knowledge base...</span>
          </div>
        </div>
      </div>
    )
  }

  if (!response) return null

  const isError = response.status === 'error'
  const answer = response.result?.answer || ''
  const errorMessage = response.result?.error_message || ''
  const citations = response.result?.citations || []

  return (
    <div className="flex gap-3 animate-in fade-in slide-in-from-left-2 duration-300">
      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center flex-shrink-0">
        <Brain size={18} className="text-white" />
      </div>
      <div className="flex-1">
        <div className="bg-gray-800/40 border border-gray-700 rounded-lg p-4">
          {isError ? (
            <div className="text-red-400 text-sm">
              {errorMessage || response.message || 'An error occurred'}
            </div>
          ) : (
            <>
              <div className="text-gray-100 leading-relaxed text-base">
                {answer.split(/(\[\d+\])/).map((part, idx) => {
                  const match = part.match(/\[(\d+)\]/)
                  if (match) {
                    const citationIndex = parseInt(match[1]) - 1
                    if (citations[citationIndex]) {
                      return (
                        <CitationBadge
                          key={idx}
                          index={citationIndex}
                          citation={citations[citationIndex]}
                        />
                      )
                    }
                  }
                  return <span key={idx}>{part}</span>
                })}
              </div>
              <SourcesSection citations={citations} />
            </>
          )}
        </div>
        <div className="text-xs text-gray-500 mt-1 ml-1">
          {message.timestamp.toLocaleTimeString()}
        </div>
      </div>
    </div>
  )
}

// User Message Component
function UserMessage({ message }: { message: Message }) {
  return (
    <div className="flex justify-end animate-in fade-in slide-in-from-right-2 duration-300">
      <div className="max-w-[80%]">
        <div className="bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg p-4">
          <p className="text-white text-base leading-relaxed">{message.content}</p>
        </div>
        <div className="text-xs text-gray-500 mt-1 mr-1 text-right">
          {message.timestamp.toLocaleTimeString()}
        </div>
      </div>
    </div>
  )
}

// Empty State Component
function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center px-4">
      <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center mb-4">
        <FileText size={32} className="text-white" />
      </div>
      <h2 className="text-2xl font-bold text-gray-200 mb-2">
        Upload documents to get started
      </h2>
      <p className="text-gray-400 max-w-md">
        Add PDF, DOCX, or TXT files to your knowledge base, then ask questions to receive comprehensive answers with source citations.
      </p>
    </div>
  )
}

// Main Home Component
export default function Home() {
  const [messages, setMessages] = useState<Message[]>([])
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [sessionId] = useState(`session-${Date.now()}`)
  const [documentCount, setDocumentCount] = useState(0)
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollElement = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]')
      if (scrollElement) {
        scrollElement.scrollTop = scrollElement.scrollHeight
      }
    }
  }, [messages])

  // Handle new chat
  const handleNewChat = () => {
    setMessages([])
    inputRef.current?.focus()
  }

  // Handle message send
  const handleSend = async () => {
    const query = inputValue.trim()
    if (!query || isLoading) return

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      type: 'user',
      content: query,
      timestamp: new Date()
    }

    const loadingMessage: Message = {
      id: `loading-${Date.now()}`,
      type: 'agent',
      content: '',
      timestamp: new Date(),
      isLoading: true
    }

    setMessages(prev => [...prev, userMessage, loadingMessage])
    setInputValue('')
    setIsLoading(true)

    try {
      const result = await callAIAgent(query, AGENT_ID, { session_id: sessionId })

      const agentMessage: Message = {
        id: `agent-${Date.now()}`,
        type: 'agent',
        content: '',
        response: result.response as KnowledgeSearchResponse,
        timestamp: new Date()
      }

      setMessages(prev => prev.filter(m => !m.isLoading).concat(agentMessage))
    } catch (error) {
      const errorMessage: Message = {
        id: `error-${Date.now()}`,
        type: 'agent',
        content: '',
        response: {
          status: 'error',
          result: {
            answer: '',
            citations: [],
            error_message: 'Failed to connect to the knowledge base. Please try again.'
          }
        },
        timestamp: new Date()
      }

      setMessages(prev => prev.filter(m => !m.isLoading).concat(errorMessage))
    } finally {
      setIsLoading(false)
    }
  }

  // Handle Enter key
  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="h-screen bg-gradient-to-br from-gray-900 via-gray-900 to-gray-800 flex overflow-hidden">
      {/* Left Sidebar - Document Management */}
      <aside className="w-80 bg-gray-900/50 border-r border-gray-800 flex flex-col">
        <div className="p-4 border-b border-gray-800">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-lg font-semibold text-gray-100">Knowledge Base</h2>
            {documentCount > 0 && (
              <Badge variant="outline" className="text-blue-400 border-blue-500/50">
                {documentCount} {documentCount === 1 ? 'doc' : 'docs'}
              </Badge>
            )}
          </div>
          <p className="text-xs text-gray-400">Upload and manage your documents</p>
        </div>

        <ScrollArea className="flex-1 p-4">
          <KnowledgeBaseUpload
            ragId={RAG_ID}
            onUploadSuccess={(doc) => {
              if (doc.documentCount) {
                setDocumentCount(doc.documentCount)
              }
            }}
            onDeleteSuccess={() => {
              // Refresh is handled by the component
            }}
          />
        </ScrollArea>
      </aside>

      {/* Main Chat Area */}
      <main className="flex-1 flex flex-col">
        {/* Header */}
        <header className="bg-gray-900/50 border-b border-gray-800 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                <Brain size={24} className="text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-100">Knowledge Search</h1>
                <p className="text-xs text-gray-400">AI-powered document research assistant</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleNewChat}
                className="border-gray-700 text-gray-300 hover:bg-gray-800 hover:text-gray-100"
              >
                <Plus size={16} className="mr-2" />
                New Chat
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="text-gray-400 hover:text-gray-300 hover:bg-gray-800"
              >
                <Settings size={18} />
              </Button>
            </div>
          </div>
        </header>

        {/* Chat Messages */}
        <ScrollArea ref={scrollAreaRef} className="flex-1 px-6">
          {messages.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="max-w-4xl mx-auto py-8 space-y-6">
              {messages.map((message) => (
                message.type === 'user' ? (
                  <UserMessage key={message.id} message={message} />
                ) : (
                  <AgentMessage key={message.id} message={message} />
                )
              ))}
            </div>
          )}
        </ScrollArea>

        {/* Input Section */}
        <div className="border-t border-gray-800 bg-gray-900/50 p-6">
          <div className="max-w-4xl mx-auto">
            <div className="flex gap-3 items-end">
              <div className="flex-1 relative">
                <Input
                  ref={inputRef}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Ask anything about your documents..."
                  disabled={isLoading}
                  className="bg-gray-800 border-gray-700 text-gray-100 placeholder:text-gray-500 pr-16 py-6 text-base focus-visible:ring-blue-500/50"
                />
                <div className="absolute right-3 bottom-2 text-xs text-gray-500">
                  {inputValue.length} / 2000
                </div>
              </div>
              <Button
                onClick={handleSend}
                disabled={!inputValue.trim() || isLoading}
                className={cn(
                  "h-12 px-6 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-medium",
                  "disabled:opacity-50 disabled:cursor-not-allowed"
                )}
              >
                {isLoading ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <>
                    <Send size={18} className="mr-2" />
                    Ask
                  </>
                )}
              </Button>
            </div>
            <p className="text-xs text-gray-500 mt-2 text-center">
              Answers are generated from your uploaded documents with source citations
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}
