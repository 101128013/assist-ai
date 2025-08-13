
import { GoogleGenAI, Type } from "@google/genai";
import type { AiProvider, ChatTopic, Message, CodeFile } from '../types';

// --- Gemini Configuration ---
const GEMINI_API_KEY = process.env.API_KEY;
if (!GEMINI_API_KEY) {
  throw new Error("API_KEY environment variable not set for Gemini.");
}
const geminiAi = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
const geminiModel = 'gemini-2.5-flash';

// --- Groq Configuration ---
// WARNING: Storing API keys directly in the code is insecure. Use environment variables.
const GROQ_API_KEY = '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';
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const groqModel = 'llama3-8b-8192';

const callGroqApi = async (messages: { role: string; content: string }[], isJsonMode: boolean = false): Promise<string> => {
  if (!GROQ_API_KEY) throw new Error("Groq API key is not configured.");
  
  const body: any = {
    messages,
    model: groqModel,
    temperature: 0.3,
  };

  if (isJsonMode) {
    body.response_format = { type: 'json_object' };
  }

  const response = await fetch(GROQ_API_URL, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${GROQ_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(`Groq API Error: ${response.status} - ${errorBody.error?.message || 'Unknown error'}`);
  }

  const data = await response.json();
  return data.choices[0]?.message?.content || '';
};

const getTopicPrompt = (files: CodeFile[], links: string[], customPrompt: string) => {
    const fileContents = files.length > 0 
        ? files.map(file => `
--- FILE: ${file.name} ---
\`\`\`${file.language}
${file.content}
\`\`\`
`).join('\n')
        : "No files were provided.";

    const linkContents = links.length > 0
        ? `
**Referenced Links:**
These links are provided for additional context. Use your knowledge and reasoning to incorporate them into your analysis.
${links.map(link => `- ${link}`).join('\n')}
`
        : "";

    return `
You are an expert senior software engineer and AI code reviewer. Your task is to analyze the following context, which may include code files and web links, and generate a list of 3-5 distinct, actionable topics for a code review discussion. For each topic, provide a concise title and a one-sentence summary to spark a conversation.

Analyze for bugs, security vulnerabilities, performance issues, readability, and adherence to best practices, considering all provided materials holistically.

**User's Goal/Prompt:**
${customPrompt || 'Perform a general code review and identify key areas for improvement.'}

**Files for Review:**
${fileContents}
${linkContents}
**Instructions:**
Respond with ONLY a valid JSON object. Do not include any explanatory text, markdown formatting, or anything else before or after the JSON object. The JSON object must conform to this exact structure:
{
  "sessions": [
    {
      "title": "Topic Title",
      "summary": "A brief one-sentence summary of the discussion point."
    }
  ]
}
`;
};

const geminiTopicSchema = {
  type: Type.OBJECT,
  properties: {
    sessions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          summary: { type: Type.STRING },
        },
        required: ['title', 'summary'],
      },
    },
  },
  required: ['sessions'],
};

export const reviewCode = async (files: CodeFile[], links: string[], customPrompt: string, provider: AiProvider): Promise<ChatTopic[]> => {
  const prompt = getTopicPrompt(files, links, customPrompt);

  try {
    if (provider === 'groq') {
      const responseText = await callGroqApi([{ role: 'user', content: prompt }], true);
      const result = JSON.parse(responseText);
      return result.sessions;
    }

    // Default to Gemini
    const response = await geminiAi.models.generateContent({
      model: geminiModel,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: geminiTopicSchema,
      },
    });
    const result = JSON.parse(response.text);
    return result.sessions;
  } catch (error) {
    console.error(`Error generating review topics with ${provider}:`, error);
    const message = error instanceof Error ? error.message : "An unknown AI error occurred.";
    throw new Error(`Failed to generate review topics: ${message}`);
  }
};

export const continueChat = async (history: Message[], provider: AiProvider): Promise<string> => {
    const systemPrompt = "You are a helpful and concise expert code reviewer. Continue the conversation, providing clear explanations and code examples where appropriate. Keep your responses focused on the topic at hand.";
    
    const messages = [
        { role: 'system', content: systemPrompt },
        ...history.map(msg => ({ role: msg.role === 'model' ? 'assistant' : 'user', content: msg.content }))
    ];

    try {
        if (provider === 'groq') {
            return await callGroqApi(messages);
        }

        // Default to Gemini
        const geminiHistory = history.map(msg => ({
            role: msg.role,
            parts: [{ text: msg.content }]
        }));
        const response = await geminiAi.chats.create({ model: geminiModel, history: geminiHistory }).sendMessage({ message: "" });
        
        const geminiMessages = history.map(msg => ({
            role: msg.role,
            parts: [{text: msg.content}]
        }))
        // Gemini doesn't have a simple "continue" API, so we send the whole history.
        // The last message is from the user, so we need a prompt to get a model response.
        const lastUserMessage = history[history.length-1];
        if (lastUserMessage.role !== 'user') throw new Error("Last message must be from user to continue chat.");

        const chat = geminiAi.chats.create({
            model: geminiModel,
            history: history.slice(0, -1).map(m => ({role: m.role, parts: [{text: m.content}]})),
            config: {systemInstruction: systemPrompt}
        });
        const result = await chat.sendMessage({message: lastUserMessage.content});
        return result.text;

    } catch (error) {
        console.error(`Error continuing chat with ${provider}:`, error);
        const message = error instanceof Error ? error.message : "An unknown AI error occurred.";
        throw new Error(`Failed to continue chat: ${message}`);
    }
}
