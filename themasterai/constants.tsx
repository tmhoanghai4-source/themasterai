
import { Language, AIMode, Translations } from './types';

export const UI_TRANSLATIONS: Translations = {
  [Language.ENGLISH]: {
    placeholder: "Type a message...",
    send: "Send",
    thinking: "TheMaster is thinking...",
    newChat: "New Conversation",
    history: "Recents",
    settings: "Settings",
    attachmentAdded: "Attachment added",
    copy: "Copy",
    copied: "Copied!",
    modes: {
      [AIMode.CHAT]: "Chat",
      [AIMode.CODE]: "Code",
      [AIMode.DEEP]: "Deep",
      [AIMode.FAST]: "Fast",
      [AIMode.CREATIVE]: "Creative",
      [AIMode.MATH]: "Math",
      [AIMode.TRADING]: "Trading"
    },
    languages: {
      [Language.ENGLISH]: "English",
      [Language.SPANISH]: "Spanish",
      [Language.FRENCH]: "French",
      [Language.GERMAN]: "German",
      [Language.CHINESE]: "Chinese",
      [Language.JAPANESE]: "Japanese",
      [Language.VIETNAMESE]: "Vietnamese"
    }
  },
  [Language.VIETNAMESE]: {
    placeholder: "Nhập tin nhắn...",
    send: "Gửi",
    thinking: "TheMaster đang suy nghĩ...",
    newChat: "Cuộc trò chuyện mới",
    history: "Gần đây",
    settings: "Cài đặt",
    attachmentAdded: "Đã thêm tệp đính kèm",
    copy: "Sao chép",
    copied: "Đã sao chép!",
    modes: {
      [AIMode.CHAT]: "Trò chuyện",
      [AIMode.CODE]: "Lập trình",
      [AIMode.DEEP]: "Phân tích sâu",
      [AIMode.FAST]: "Nhanh",
      [AIMode.CREATIVE]: "Sáng tạo",
      [AIMode.MATH]: "Toán học",
      [AIMode.TRADING]: "Giao dịch"
    },
    languages: {
      [Language.ENGLISH]: "Tiếng Anh",
      [Language.SPANISH]: "Tiếng Tây Ban Nha",
      [Language.FRENCH]: "Tiếng Pháp",
      [Language.GERMAN]: "Tiếng Đức",
      [Language.CHINESE]: "Tiếng Trung",
      [Language.JAPANESE]: "Tiếng Nhật",
      [Language.VIETNAMESE]: "Tiếng Việt"
    }
  },
  // Default values for others
  [Language.SPANISH]: { placeholder: "Escribe...", send: "Enviar", thinking: "Pensando...", newChat: "Nueva", history: "Recientes", settings: "Ajustes", attachmentAdded: "Añadido", copy: "Copiar", copied: "Copiado", modes: { [AIMode.CHAT]: "Chat", [AIMode.CODE]: "Código", [AIMode.DEEP]: "Profundo", [AIMode.FAST]: "Rápido", [AIMode.CREATIVE]: "Creativo", [AIMode.MATH]: "Mate", [AIMode.TRADING]: "Trading" }, languages: { [Language.ENGLISH]: "Inglés", [Language.SPANISH]: "Español", [Language.FRENCH]: "Francés", [Language.GERMAN]: "Alemán", [Language.CHINESE]: "Chino", [Language.JAPANESE]: "Japonés", [Language.VIETNAMESE]: "Vietnamita" } },
  [Language.FRENCH]: { placeholder: "Écrire...", send: "Envoyer", thinking: "Réflexion...", newChat: "Nouvelle", history: "Récents", settings: "Paramètres", attachmentAdded: "Ajouté", copy: "Copier", copied: "Copié", modes: { [AIMode.CHAT]: "Chat", [AIMode.CODE]: "Code", [AIMode.DEEP]: "Profond", [AIMode.FAST]: "Rapide", [AIMode.CREATIVE]: "Créatif", [AIMode.MATH]: "Maths", [AIMode.TRADING]: "Trading" }, languages: { [Language.ENGLISH]: "Anglais", [Language.SPANISH]: "Espagnol", [Language.FRENCH]: "Français", [Language.GERMAN]: "Allemand", [Language.CHINESE]: "Chinois", [Language.JAPANESE]: "Japonais", [Language.VIETNAMESE]: "Vietnamien" } },
  [Language.GERMAN]: { placeholder: "Schreiben...", send: "Senden", thinking: "Denken...", newChat: "Neu", history: "Verlauf", settings: "Einstellungen", attachmentAdded: "Hinzugefügt", copy: "Kopieren", copied: "Kopiert", modes: { [AIMode.CHAT]: "Chat", [AIMode.CODE]: "Code", [AIMode.DEEP]: "Tief", [AIMode.FAST]: "Schnell", [AIMode.CREATIVE]: "Kreativ", [AIMode.MATH]: "Mathe", [AIMode.TRADING]: "Trading" }, languages: { [Language.ENGLISH]: "Englisch", [Language.SPANISH]: "Spanisch", [Language.FRENCH]: "Französisch", [Language.GERMAN]: "Deutsch", [Language.CHINESE]: "Chinesisch", [Language.JAPANESE]: "Japanisch", [Language.VIETNAMESE]: "Vietnamesisch" } },
  [Language.CHINESE]: { placeholder: "输入...", send: "发送", thinking: "思考中...", newChat: "新对话", history: "历史", settings: "设置", attachmentAdded: "已添加", copy: "复制", copied: "已复制", modes: { [AIMode.CHAT]: "聊天", [AIMode.CODE]: "代码", [AIMode.DEEP]: "深度", [AIMode.FAST]: "快速", [AIMode.CREATIVE]: "创意", [AIMode.MATH]: "数学", [AIMode.TRADING]: "交易" }, languages: { [Language.ENGLISH]: "英语", [Language.SPANISH]: "西班牙语", [Language.FRENCH]: "法语", [Language.GERMAN]: "德语", [Language.CHINESE]: "中文", [Language.JAPANESE]: "日语", [Language.VIETNAMESE]: "越南语" } },
  [Language.JAPANESE]: { placeholder: "入力...", send: "送信", thinking: "思考中...", newChat: "新規", history: "履歴", settings: "設定", attachmentAdded: "追加", copy: "コピー", copied: "完了", modes: { [AIMode.CHAT]: "チャット", [AIMode.CODE]: "コード", [AIMode.DEEP]: "深い", [AIMode.FAST]: "高速", [AIMode.CREATIVE]: "クリエイティブ", [AIMode.MATH]: "数学", [AIMode.TRADING]: "トレード" }, languages: { [Language.ENGLISH]: "英語", [Language.SPANISH]: "スペイン語", [Language.FRENCH]: "フランス語", [Language.GERMAN]: "ドイツ語", [Language.CHINESE]: "中国語", [Language.JAPANESE]: "日本語", [Language.VIETNAMESE]: "ベトナム語" } }
};
