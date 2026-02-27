
type Role = "user" | "assistant";

interface MemoryItem {
  role: Role;
  content: string;
  timestamp: number;
  tokens: number;
}

interface TopicScore {
  [topic: string]: number;
}

interface UserProfile {
  preferredLanguage?: string;
  tone?: "short" | "technical" | "detailed";
  frequentTopics: TopicScore;
  lastActive: number;
  sentiment: number; // -1 to 1
  mood?: string;
}

interface BrainState {
  shortTerm: MemoryItem[];
  longTermSummary: string;
  profile: UserProfile;
}

const MAX_SHORT_TERM = 12; // Increased for better context
const MAX_TOKEN_WINDOW = 2000; // Increased for deeper analysis

/**
 * SHADOW BRAIN ADVANCED v2.1
 * Provides local memory management, auto-summarization, and sentiment-aware user preference learning.
 */
export class ShadowBrain {
  private state: BrainState;

  constructor() {
    this.state = {
      shortTerm: [],
      longTermSummary: "",
      profile: {
        frequentTopics: {},
        lastActive: Date.now(),
        sentiment: 0,
      },
    };
  }

  /* ================================
     PUBLIC API
  ================================= */

  addMessage(role: Role, content: string) {
    const tokens = this.estimateTokens(content);

    const item: MemoryItem = {
      role,
      content,
      timestamp: Date.now(),
      tokens,
    };

    this.state.shortTerm.push(item);
    if (role === "user") {
      this.learnFromContent(content);
    }
    this.trimMemory();
  }

  clear() {
    this.state = {
      shortTerm: [],
      longTermSummary: "",
      profile: {
        frequentTopics: {},
        lastActive: Date.now(),
        sentiment: 0,
      },
    };
  }

  getContext() {
    return {
      summary: this.state.longTermSummary,
      recent: this.state.shortTerm.map(m => ({
        role: m.role,
        content: this.compress(m.content),
      })),
      profile: this.state.profile,
    };
  }

  /* ================================
     MEMORY CONTROL
  ================================= */

  private trimMemory() {
    let totalTokens = this.state.shortTerm.reduce(
      (acc, m) => acc + m.tokens,
      0
    );

    if (totalTokens > MAX_TOKEN_WINDOW || this.state.shortTerm.length > MAX_SHORT_TERM) {
      this.summarizeOldestHalf();
    }
  }

  private summarizeOldestHalf() {
    const half = Math.floor(this.state.shortTerm.length / 2);
    const toSummarize = this.state.shortTerm.slice(0, half);

    const combined = toSummarize
      .map(m => `${m.role}: ${m.content}`)
      .join(" ");

    const compressed = this.fastLocalSummary(combined);

    this.state.longTermSummary += (this.state.longTermSummary ? "\n" : "") + compressed;
    this.state.shortTerm = this.state.shortTerm.slice(half);
  }

  /* ================================
     LEARNING ENGINE
  ================================= */

  private learnFromContent(content: string) {
    const lower = content.toLowerCase();

    // Sentiment Analysis (Simplified)
    const positiveWords = ["hay", "tốt", "giỏi", "cảm ơn", "thanks", "vui", "hài lòng", "great", "awesome"];
    const negativeWords = ["dở", "tệ", "lỗi", "sai", "kém", "buồn", "thất vọng", "bad", "error", "wrong"];
    
    let score = 0;
    positiveWords.forEach(w => { if (lower.includes(w)) score += 0.2; });
    negativeWords.forEach(w => { if (lower.includes(w)) score -= 0.2; });
    
    this.state.profile.sentiment = Math.max(-1, Math.min(1, this.state.profile.sentiment + score));
    
    if (this.state.profile.sentiment > 0.5) this.state.profile.mood = "Happy";
    else if (this.state.profile.sentiment < -0.5) this.state.profile.mood = "Frustrated";
    else this.state.profile.mood = "Neutral";

    // Language detection (Simplified)
    if (/[àáạảãâầấậẩẫăằắặẳẵ]/i.test(content)) {
      this.state.profile.preferredLanguage = "vi";
    }

    // Tone detection
    if (content.length < 50) {
      this.state.profile.tone = "short";
    } else if (content.length > 300) {
      this.state.profile.tone = "detailed";
    }

    // Topic detection
    const topicKeywords: Record<string, string[]> = {
      trading: ["trade", "forex", "crypto", "stock", "giao dịch", "nến"],
      coding: ["code", "api", "backend", "typescript", "lập trình", "web"],
      ai: ["ai", "model", "prompt", "token", "trí tuệ nhân tạo"],
      admissions: ["tuyển sinh", "lớp 10", "điểm chuẩn", "nguyện vọng", "trường"],
    };

    for (const topic in topicKeywords) {
      for (const word of topicKeywords[topic]) {
        if (lower.includes(word)) {
          this.incrementTopic(topic);
          break;
        }
      }
    }

    this.state.profile.lastActive = Date.now();
  }

  private incrementTopic(topic: string) {
    if (!this.state.profile.frequentTopics[topic]) {
      this.state.profile.frequentTopics[topic] = 0;
    }
    this.state.profile.frequentTopics[topic] += 1;
  }

  /* ================================
     LIGHTWEIGHT SUMMARY (LOCAL)
  ================================= */

  private fastLocalSummary(text: string): string {
    const sentences = text.split(/[.?!]/);
    const important = sentences
      .filter(s => s.trim().length > 20)
      .slice(0, 3)
      .join(". ");
    return important.slice(0, 500);
  }

  private compress(text: string): string {
    if (text.length > 500) {
      return text.slice(0, 500) + "...";
    }
    return text;
  }

  private estimateTokens(text: string): number {
    return Math.ceil(text.length / 4);
  }
}
