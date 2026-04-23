import { useState, useCallback } from 'react'
import { DocumentUploadStatus } from '../types'

export function useDocuments() {
  const [documents, setDocuments] = useState<DocumentUploadStatus[]>([])

  const uploadDocument = useCallback(async (file: File) => {
    const formData = new FormData()
    formData.append('file', file)

    const tempId = `temp-${Date.now()}`
    const tempDoc: DocumentUploadStatus = {
      id: tempId,
      filename: file.name,
      status: 'processing',
    }
    setDocuments((prev) => [...prev, tempDoc])

    try {
      const res = await fetch('/api/documents/ingest', {
        method: 'POST',
        body: formData,
      })
      const data = await res.json()
      const docId: string = data.id

      setDocuments((prev) =>
        prev.map((d) => (d.id === tempId ? { ...d, id: docId } : d))
      )

      // Poll for status
      const poll = setInterval(async () => {
        const statusRes = await fetch(`/api/documents/${docId}/status`)
        const statusData: DocumentUploadStatus = await statusRes.json()
        setDocuments((prev) =>
          prev.map((d) => (d.id === docId ? { ...d, ...statusData } : d))
        )
        if (statusData.status === 'indexed' || statusData.status === 'failed') {
          clearInterval(poll)
        }
      }, 2000)
    } catch (err) {
      console.error('Upload error:', err)
      setDocuments((prev) =>
        prev.map((d) =>
          d.id === tempId ? { ...d, status: 'failed', error: 'Upload failed' } : d
        )
      )
    }
  }, [])

  return { documents, uploadDocument }
}
