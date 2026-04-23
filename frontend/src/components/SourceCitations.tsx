import React, { useState } from 'react'
import { Source } from '../types'

interface Props {
  sources: Source[]
}

export default function SourceCitations({ sources }: Props) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div className="mt-2">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-1 text-xs text-indigo-500 hover:text-indigo-700"
      >
        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        {sources.length} source{sources.length !== 1 ? 's' : ''}
        <svg className={`w-3 h-3 transition-transform ${expanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {expanded && (
        <div className="mt-2 flex flex-wrap gap-2">
          {sources.map((source, idx) => (
            <div
              key={idx}
              className="flex items-center gap-1 px-2 py-1 bg-indigo-50 border border-indigo-200 rounded-full text-xs text-indigo-700"
            >
              <span className="font-medium truncate max-w-[150px]" title={source.filename}>
                {source.filename}
              </span>
              {source.page > 0 && <span className="text-indigo-400">p.{source.page}</span>}
              <span className="text-indigo-400">({Math.round(source.score * 100)}%)</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
