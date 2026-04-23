export interface Source {
  filename: string;
  page: number;
  score: number;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: Source[];
  tokenCount?: number;
  latencyMs?: number;
  rawPrompt?: string;
}

export interface ChatSession {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: Message[];
}

export interface DocumentUploadStatus {
  id: string;
  filename: string;
  status: 'processing' | 'indexed' | 'failed';
  chunkCount?: number;
  error?: string;
  createdAt?: string;
}
