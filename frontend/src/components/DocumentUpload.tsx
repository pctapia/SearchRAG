import React, { useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { DocumentUploadStatus } from '../types'

interface Props {
  documents: DocumentUploadStatus[]
  onUpload: (file: File) => void
}

const STATUS_ICON: Record<string, string> = {
  processing: '⏳',
  indexed: '✅',
  failed: '❌',
}

export default function DocumentUpload({ documents, onUpload }: Props) {
  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      for (const file of acceptedFiles) {
        onUpload(file)
      }
    },
    [onUpload]
  )

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'text/plain': ['.txt'],
      'text/markdown': ['.md'],
    },
    multiple: true,
  })

  return (
    <aside className="w-80 flex-shrink-0 bg-white border-l border-gray-200 flex flex-col h-full">
      <div className="p-4 border-b border-gray-200">
        <h2 className="text-sm font-semibold text-gray-700">Documents</h2>
        <p className="text-xs text-gray-500 mt-0.5">Upload files to query</p>
      </div>

      <div className="p-4">
        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
            isDragActive
              ? 'border-indigo-400 bg-indigo-50'
              : 'border-gray-300 hover:border-indigo-300 hover:bg-gray-50'
          }`}
        >
          <input {...getInputProps()} />
          <svg className="w-8 h-8 mx-auto text-gray-400 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
          {isDragActive ? (
            <p className="text-sm text-indigo-600 font-medium">Drop files here...</p>
          ) : (
            <>
              <p className="text-sm text-gray-600">Drop files here</p>
              <p className="text-xs text-gray-400 mt-1">or click to browse</p>
              <p className="text-xs text-gray-400 mt-2">PDF, DOCX, TXT, MD</p>
            </>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-4">
        {documents.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-3">
              Uploaded Files
            </p>
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="flex items-start gap-2 p-2 rounded-lg bg-gray-50 border border-gray-100"
              >
                <span className="text-sm mt-0.5">{STATUS_ICON[doc.status] || '⏳'}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-gray-700 truncate" title={doc.filename}>
                    {doc.filename}
                  </p>
                  <p className="text-xs text-gray-400 capitalize">
                    {doc.status}
                    {doc.status === 'indexed' && doc.chunkCount ? ` · ${doc.chunkCount} chunks` : ''}
                    {doc.error ? ` · ${doc.error}` : ''}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
        {documents.length === 0 && (
          <p className="text-xs text-gray-400 text-center mt-4">No files uploaded yet.</p>
        )}
      </div>
    </aside>
  )
}
