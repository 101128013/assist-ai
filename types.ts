
export type AiProvider = 'gemini' | 'groq';

export interface Message {
  role: 'user' | 'model';
  content: string;
}

export interface ChatTopic {
  title: string;
  summary: string;
}

export interface ChatSession extends ChatTopic {
  history: Message[];
}

export interface CodeFile {
    name: string;
    content: string;
    language: string;
}
