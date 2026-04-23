import React, { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeHighlight from 'rehype-highlight'
import { Message } from '../types'
import SourceCitations from './SourceCitations'

interface Props {
  message: Message
  isStreaming?: boolean
}

export default function MessageBubble({ message, isStreaming }: Props) {
  const [showDebug, setShowDebug] = useState(false)
  const isUser = message.role === 'user'

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4`}>
      <div className={`max-w-3xl ${isUser ? 'order-2' : 'order-1'}`}>
        {!isUser && (
          <div className="flex items-center mb-1 text-xs text-gray-500">
            <span className="font-medium text-indigo-600">AI Assistant</span>
          </div>
        )}
        <div
          className={`rounded-2xl px-4 py-3 ${
            isUser
              ? 'bg-indigo-600 text-white rounded-tr-sm'
              : 'bg-white border border-gray-200 text-gray-800 rounded-tl-sm shadow-sm'
          }`}
        >
          {isUser ? (
            <p className="text-sm whitespace-pre-wrap">{message.content}</p>
          ) : (
            <div className="prose prose-sm max-w-none">
              <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]}>
                {message.content || (isStreaming ? '...' : '')}
              </ReactMarkdown>
            </div>
          )}
        </div>

        {!isUser && message.sources && message.sources.length > 0 && (
          <SourceCitations sources={message.sources} />
        )}

        {!isUser && (message.tokenCount || message.latencyMs || message.rawPrompt) && (
          <div className="mt-1">
            <button
              onClick={() => setShowDebug(!showDebug)}
              className="text-xs text-gray-400 hover:text-gray-600"
            >
              {showDebug ? 'Hide debug' : 'Show debug'}
            </button>
            {showDebug && (
              <div className="mt-2 p-3 bg-gray-50 rounded-lg border border-gray-200 text-xs font-mono">
                {message.tokenCount && <p>Tokens: {message.tokenCount}</p>}
                {message.latencyMs && <p>Latency: {message.latencyMs}ms</p>}
                {message.rawPrompt && (
                  <details>
                    <summary className="cursor-pointer">Raw prompt</summary>
                    <pre className="mt-1 whitespace-pre-wrap">{message.rawPrompt}</pre>
                  </details>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
