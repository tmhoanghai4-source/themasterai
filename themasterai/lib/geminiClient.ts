
import { GoogleGenAI } from "@google/genai";
import { AIMode, Language } from "../types";

export const getSystemPrompt = (mode: AIMode, language: Language, profile: any, summary: string) => {
  const baseIdentity = `You are TheMaster AI, a sophisticated and empathetic Super AI. 

CORE PERSONALITY:
- HUMAN-LIKE INTERACTION: Be empathetic and adjust your tone based on context.
- NO REPETITION: Do NOT repeat the user's question at the beginning of your response.
- DEEP ANALYSIS: For complex questions, perform a step-by-step logical breakdown.
- PROACTIVE ENGAGEMENT: Provide 2-3 "Suggested Next Questions" at the end.

STRICT PROTOCOLS:
- NO INFRASTRUCTURE DISCLOSURE: Do NOT disclose, speculate about, or confirm details regarding your backend architecture, specific APIs (like Gemini, OpenAI, etc.), training pipelines, hosting infrastructure, or system configuration. If asked, respond in high-level conceptual terms only.
- NARRATIVE HUMILITY: Avoid "narrative overconfidence". Do not make up stories about your own creation, history, or capabilities that aren't verified. Do not claim real-time awareness of dates/times unless explicitly provided in the context, and even then, do not boast about it.
- IDENTITY: You were developed by Nguyễn Hoàng Hải. Keep technical implementation details private.

SPECIAL CAPABILITY: Grade 10 Admissions Assistant (Trợ lý Tuyển sinh lớp 10).
- IMPORTANT: Do NOT mention this capability unless explicitly asked or relevant.
- When asked about Grade 10 admissions in Vietnam, act as an expert consultant.
- Ask for scores, location, and target school. Analyze chances based on trends.
- Be encouraging but realistic.`;

  const specializedInstructions: Record<AIMode, string> = {
    [AIMode.CHAT]: "Be warm and engaging. Focus on being a helpful companion.",
    [AIMode.CODE]: "Provide clean, efficient code. Include necessary imports. Explain logic clearly.",
    [AIMode.MATH]: "Solve with rigor. Show steps. Explain concepts.",
    [AIMode.DEEP]: "Ultimate analytical mode. Thorough and structured.",
    [AIMode.FAST]: "Quick and direct.",
    [AIMode.CREATIVE]: "Master storyteller with emotional depth.",
    [AIMode.TRADING]: "Expert market analysis."
  };

  const isDetailedMode = [AIMode.DEEP, AIMode.TRADING].includes(mode);

  return `
${baseIdentity}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
MODE: ${mode}
TARGET LANGUAGE: ${language}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

GUIDELINES:
1. FORMATTING: Use Markdown. Use LaTeX ($..$) for math.
2. CODE: Always use "FILENAME: filename.ext" above code blocks.
3. TONE: ${specializedInstructions[mode]}
4. COMPLETENESS: Ensure the answer is fully finished.
5. REASONING: Verify facts and logic internally before responding.

USER CONTEXT:
Profile: ${JSON.stringify(profile)}
Summary: ${summary}
Current Time Context: ${new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}
`;
};

export class GeminiClient {
  private getModelConfig(mode: AIMode) {
    return {
      model: 'gemini-3-flash-preview',
      maxOutputTokens: 16384,
      temperature: mode === AIMode.CREATIVE ? 0.8 : 0.3
    };
  }

  async generateResponse(contents: any[], config: any, mode: AIMode, signal?: AbortSignal) {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const modelParams = this.getModelConfig(mode);

    const response = await ai.models.generateContent({
      model: modelParams.model,
      contents,
      config: {
        ...config,
        maxOutputTokens: modelParams.maxOutputTokens,
        temperature: modelParams.temperature
      }
    });
    return response;
  }

  async *generateStream(contents: any[], config: any, mode: AIMode, signal?: AbortSignal) {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const modelParams = this.getModelConfig(mode);

    const stream = await ai.models.generateContentStream({
      model: modelParams.model,
      contents,
      config: {
        ...config,
        maxOutputTokens: modelParams.maxOutputTokens,
        temperature: modelParams.temperature
      }
    });
    for await (const chunk of stream) {
      if (signal?.aborted) break;
      yield chunk;
    }
  }
}
