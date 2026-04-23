import React, { useEffect, useRef, useState } from 'react'
import { useChatStore } from '../store/chatStore'
import { useChat } from '../hooks/useChat'
import MessageBubble from './MessageBubble'

export default function ChatWindow() {
  const { messages, streaming, currentSessionId } = useChatStore()
  const { sendMessage } = useChat()
  const [input, setInput] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const text = input.trim()
    if (!text || streaming || !currentSessionId) return
    setInput('')
    await sendMessage(text)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit(e as unknown as React.FormEvent)
    }
  }

  return (
    <div className="flex-1 flex flex-col bg-gray-50 min-w-0">
      {/* Messages area */}
      <div className="flex-1 overflow-y-auto px-6 py-6">
        {!currentSessionId ? (
          <div className="h-full flex items-center justify-center text-center">
            <div>
              <div className="text-4xl mb-4">💬</div>
              <h2 className="text-lg font-semibold text-gray-700">Start a conversation</h2>
              <p className="text-sm text-gray-500 mt-2">Create a new chat or select an existing session.</p>
            </div>
          </div>
        ) : messages.length === 0 ? (
          <div className="h-full flex items-center justify-center text-center">
            <div>
              <div className="text-4xl mb-4">🔍</div>
              <h2 className="text-lg font-semibold text-gray-700">Ask anything</h2>
              <p className="text-sm text-gray-500 mt-2">Upload documents and start asking questions.</p>
            </div>
          </div>
        ) : (
          <>
            {messages.map((msg, idx) => (
              <MessageBubble
                key={msg.id}
                message={msg}
                isStreaming={streaming && idx === messages.length - 1 && msg.role === 'assistant'}
              />
            ))}
          </>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input area */}
      <div className="border-t border-gray-200 bg-white px-6 py-4">
        <form onSubmit={handleSubmit} className="flex gap-3 items-end">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={currentSessionId ? 'Ask a question... (Enter to send, Shift+Enter for newline)' : 'Select or create a session first'}
            disabled={!currentSessionId || streaming}
            rows={1}
            className="flex-1 resize-none rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent disabled:bg-gray-50 disabled:text-gray-400"
            style={{ maxHeight: '160px', overflowY: 'auto' }}
            onInput={(e) => {
              const target = e.target as HTMLTextAreaElement
              target.style.height = 'auto'
              target.style.height = Math.min(target.scrollHeight, 160) + 'px'
            }}
          />
          <button
            type="submit"
            disabled={!input.trim() || streaming || !currentSessionId}
            className="flex-shrink-0 w-10 h-10 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-200 text-white flex items-center justify-center transition-colors"
          >
            {streaming ? (
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            ) : (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            )}
          </button>
        </form>
      </div>
    </div>
  )
}
