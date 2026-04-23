import { v4 as uuid } from 'uuid'
import { useChatStore } from '../store/chatStore'

export function useChat() {
  const { currentSessionId, addMessage, updateLastMessage, setStreaming } = useChatStore()

  const sendMessage = async (question: string) => {
    if (!currentSessionId) return

    addMessage({ id: uuid(), role: 'user', content: question })
    setStreaming(true)
    addMessage({ id: uuid(), role: 'assistant', content: '' })

    try {
      const response = await fetch(
        `/api/chat?question=${encodeURIComponent(question)}&sessionId=${currentSessionId}`,
        { headers: { Accept: 'text/event-stream' } }
      )

      if (!response.body) throw new Error('No response body')

      const reader = response.body.getReader()
      const decoder = new TextDecoder()

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const text = decoder.decode(value, { stream: true })
        // Parse SSE format: "data: <content>\n\n"
        const lines = text.split('\n')
        for (const line of lines) {
          if (line.startsWith('data:')) {
            const content = line.slice(5).trim()
            if (content && content !== '[DONE]') {
              updateLastMessage(content)
            }
          }
        }
      }
    } catch (err) {
      console.error('Streaming error:', err)
      updateLastMessage('\n\n*Error: Failed to get response.*')
    } finally {
      setStreaming(false)
    }
  }

  return { sendMessage }
}
