
import { ShadowBrain } from "./lib/shadowBrain";
import { GeminiClient, getSystemPrompt } from "./lib/geminiClient";
import { AIMode, Language, Message, Attachment, GroundingSource } from "./types";
import { GenerateContentResponse } from "@google/genai";

const brain = new ShadowBrain();
const client = new GeminiClient();

export function clearChatMemory() {
  brain.clear();
}

export async function* sendMessageStream(
  message: string,
  history: Message[],
  mode: AIMode,
  language: Language,
  attachments: Attachment[] = [],
  signal?: AbortSignal
) {
  brain.addMessage("user", message);
  const context = brain.getContext();

  const systemInstruction = getSystemPrompt(mode, language, context.profile, context.summary);

  const userParts: any[] = [{ text: message }];
  attachments.forEach(att => {
    if (att.type === 'image') {
      userParts.push({ inlineData: { mimeType: att.mimeType, data: att.data } });
    } else {
      userParts[0].text += `\n\n[File Attachment: ${att.name}]`;
    }
  });

  const contents = context.recent.map(msg => ({
    role: msg.role === 'user' ? 'user' : 'model',
    parts: [{ text: msg.content }]
  }));

  contents.push({
    role: 'user',
    parts: userParts
  });

  let fullAssistantResponse = "";
  try {
    const stream = client.generateStream(contents, { systemInstruction }, mode, signal);

    for await (const chunk of stream) {
      if (signal?.aborted) break;
      const c = chunk as GenerateContentResponse;
      let textChunk = "";
      let thoughtChunk = "";

      // Extract parts manually to catch "thought" parts
      const parts = c.candidates?.[0]?.content?.parts || [];
      for (const part of parts) {
        if (part.thought) {
          thoughtChunk += part.text || "";
        } else if (part.text) {
          textChunk += part.text;
        }
      }

      fullAssistantResponse += textChunk;

      let sources: GroundingSource[] = [];
      const chunks = c.candidates?.[0]?.groundingMetadata?.groundingChunks;
      if (chunks) {
        sources = chunks.filter(ch => ch.web).map(ch => ({ 
          title: ch.web?.title || 'Source', 
          uri: ch.web?.uri || '' 
        }));
      }

      yield { text: textChunk, thought: thoughtChunk, sources };
    }

    brain.addMessage("assistant", fullAssistantResponse);

  } catch (error: any) {
    console.error("TheMaster Core Fatal Error:", error);
    
    let errorMessage = "Core Node Error: " + (error.message || "Unknown hardware failure.");
    
    if (error.message?.includes("429")) {
      errorMessage = "Hệ thống đang bận (Rate Limit: 15 RPM). Vui lòng đợi 1 phút rồi thử lại nhé!";
    } else if (error.message?.includes("404")) {
      errorMessage = "Core Node 404: Model alias unavailable. Please contact Nguyễn Hoàng Hải.";
    } else if (error.message?.includes("API key not found")) {
      errorMessage = "Lỗi kết nối: Không tìm thấy API Key. Vui lòng kiểm tra lại cấu hình.";
    }
    
    yield { text: `⚠️ ${errorMessage}`, sources: [] };
  }
}

export async function translateMessage(content: string, targetLanguage: Language): Promise<string> {
  const systemInstruction = "TheMaster Translation Core. Precise. Professional.";
  const contents = [{
    role: 'user',
    parts: [{ text: `Translate following content to ${targetLanguage}. Maintain technical formatting:\n\n${content}` }]
  }];

  try {
    const response = await client.generateResponse(contents, { systemInstruction }, AIMode.FAST);
    return response.text || content;
  } catch {
    return content;
  }
}
