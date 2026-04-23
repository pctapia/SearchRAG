import React, { useEffect } from 'react'
import { useChatStore } from '../store/chatStore'
import { ChatSession } from '../types'

interface Props {
  onNewChat: () => void
  onSelectSession: (id: string) => void
}

function groupByDate(sessions: ChatSession[]) {
  const groups: Record<string, ChatSession[]> = {}
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const yesterday = new Date(today.getTime() - 86400000)

  for (const session of sessions) {
    const date = new Date(session.createdAt)
    const sessionDate = new Date(date.getFullYear(), date.getMonth(), date.getDate())
    let key: string
    if (sessionDate.getTime() === today.getTime()) {
      key = 'Today'
    } else if (sessionDate.getTime() === yesterday.getTime()) {
      key = 'Yesterday'
    } else {
      key = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    }
    if (!groups[key]) groups[key] = []
    groups[key].push(session)
  }
  return groups
}

export default function SessionSidebar({ onNewChat, onSelectSession }: Props) {
  const { sessions, currentSessionId, setSessions } = useChatStore()

  useEffect(() => {
    fetch('/api/sessions')
      .then((r) => r.json())
      .then(setSessions)
      .catch(console.error)
  }, [setSessions])

  const groups = groupByDate(sessions)

  return (
    <aside className="w-60 flex-shrink-0 bg-gray-900 text-white flex flex-col h-full">
      <div className="p-4 border-b border-gray-700">
        <h1 className="text-lg font-semibold text-indigo-400">SearchRAG</h1>
        <p className="text-xs text-gray-400 mt-0.5">Document Q&A</p>
      </div>

      <div className="p-3">
        <button
          onClick={onNewChat}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          New Chat
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-2 pb-4">
        {Object.entries(groups).map(([date, dateSessions]) => (
          <div key={date} className="mb-4">
            <p className="px-2 py-1 text-xs font-medium text-gray-400 uppercase tracking-wider">
              {date}
            </p>
            {dateSessions.map((session) => (
              <button
                key={session.id}
                onClick={() => onSelectSession(session.id)}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm truncate mb-0.5 transition-colors ${
                  currentSessionId === session.id
                    ? 'bg-gray-700 text-white'
                    : 'text-gray-300 hover:bg-gray-800'
                }`}
                title={session.title || 'Untitled'}
              >
                {session.title || 'Untitled'}
              </button>
            ))}
          </div>
        ))}
        {sessions.length === 0 && (
          <p className="px-2 text-xs text-gray-500 mt-4">No conversations yet.</p>
        )}
      </nav>
    </aside>
  )
}
