import React, { useCallback } from 'react'
import SessionSidebar from './components/SessionSidebar'
import ChatWindow from './components/ChatWindow'
import DocumentUpload from './components/DocumentUpload'
import { useChatStore } from './store/chatStore'
import { useDocuments } from './hooks/useDocuments'
import { ChatSession } from './types'

export default function App() {
  const { setCurrentSessionId, setSessions, sessions, setMessages } = useChatStore()
  const { documents, uploadDocument } = useDocuments()

  const handleNewChat = useCallback(async () => {
    try {
      const res = await fetch('/api/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'New Chat' }),
      })
      const session: ChatSession = await res.json()
      setSessions([session, ...sessions])
      setCurrentSessionId(session.id)
      setMessages([])
    } catch (err) {
      console.error('Failed to create session:', err)
    }
  }, [sessions, setSessions, setCurrentSessionId, setMessages])

  const handleSelectSession = useCallback(
    async (id: string) => {
      setCurrentSessionId(id)
      try {
        const res = await fetch(`/api/sessions/${id}/history`)
        const history = await res.json()
        setMessages(
          history.map((msg: { id: string; role: 'user' | 'assistant'; content: string; sources?: { filename: string; page: number; score: number }[] }) => ({
            id: msg.id,
            role: msg.role,
            content: msg.content,
            sources: msg.sources,
          }))
        )
      } catch (err) {
        console.error('Failed to load session history:', err)
      }
    },
    [setCurrentSessionId, setMessages]
  )

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <SessionSidebar onNewChat={handleNewChat} onSelectSession={handleSelectSession} />
      <ChatWindow />
      <DocumentUpload documents={documents} onUpload={uploadDocument} />
    </div>
  )
}
