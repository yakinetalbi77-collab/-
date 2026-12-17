import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckSquare,
  FileCheck2,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { AiChatMessage, AiSourcingDraft, UserRole } from '../types/marketplace';

interface SourcingAssistantModalProps {
  isOpen: boolean;
  selectedCountry: string;
  selectedCategory: string;
  activeRole: UserRole;
  onClose: () => void;
  onUseDraft: (draft: AiSourcingDraft) => void;
}

const STARTER_PROMPTS = [
  'أريد شراء 40 شاحن GaN بقوة 65W من سوق شينزين، ساعدني في كتابة المواصفات وفحص البطارية/الشهادات.',
  'أبحث عن عينات أقمشة كتان وقطن من غوانجو (سوق تشونغدا) بوزن 8 كجم، ما هي بنود الفحص المطلوبة؟',
  'أحتاج قطع غيار ومعدات قهوة مختصة من إيطاليا أو الصين، كيف أحدد المواصفات لمنع الأخطاء؟',
  'تأكد لي من شروط حمل المنتجات الإلكترونية والبطاريات في حقيبة المسافر الجوية.',
];

const WELCOME_MESSAGE: AiChatMessage = {
  id: 'welcome-msg',
  role: 'assistant',
  text: 'مرحباً بك في مساعد مسار الذكي لصياغة المواصفات والفحص.\nاكتب لي نوع البضاعة أو العينة التي تريد شراءها (والدولة أو السوق إن أمكن)، وسأساعدك في:\n• كتابة مواصفات فنية دقيقة تمنع اختلاف الموديل أو الجودة.\n• إعداد قائمة فحص ميداني بالفيديو ينفذها المسافر قبل الدفع.\n• التحقق من ملاءمة الوزن وقيود السفر الجوي، ثم تحويل المحادثة إلى مسودة طلب جاهزة للنشر.',
  createdAt: 'الآن',
};

export function SourcingAssistantModal({
  isOpen,
  selectedCountry,
  selectedCategory,
  activeRole,
  onClose,
  onUseDraft,
}: SourcingAssistantModalProps) {
  const [messages, setMessages] = useState<AiChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [draftLoading, setDraftLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [draft, setDraft] = useState<AiSourcingDraft | null>(null);

  const listEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, messages, draft, chatLoading]);

  if (!isOpen) return null;

  const hasUserMessages = messages.some((m) => m.role === 'user');

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || chatLoading || draftLoading) return;

    const userMsg: AiChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text,
      createdAt: new Date().toLocaleTimeString('ar-SA', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    if (!textOverride) setInput('');
    setErrorMsg(null);
    setChatLoading(true);

    try {
      const apiMessages = nextMessages
        .filter((m) => m.id !== 'welcome-msg')
        .map((m) => ({ role: m.role, text: m.text }));

      const response = await fetch('/api/ai/sourcing-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: apiMessages,
          context: {
            country: selectedCountry,
            category: selectedCategory,
            activeRole,
          },
        }),
      });

      const data = (await response.json()) as { reply?: string; error?: string };
      if (!response.ok || !data.reply) {
        throw new Error(data.error || 'تعذر الحصول على رد من مساعد Gemini.');
      }

      const assistantMsg: AiChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        text: data.reply,
        createdAt: new Date().toLocaleTimeString('ar-SA', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'حدث خطأ أثناء الاتصال بالخادم.',
      );
    } finally {
      setChatLoading(false);
    }
  };

  const handleGenerateDraft = async () => {
    if (draftLoading || chatLoading) return;

    const userConversation = messages
      .filter((m) => m.id !== 'welcome-msg')
      .map((m) => `${m.role === 'user' ? 'التاجر' : 'المساعد'}: ${m.text}`)
      .join('\n\n');

    const latestPrompt =
      input.trim() ||
      messages.filter((m) => m.role === 'user').slice(-1)[0]?.text ||
      '';

    if (!latestPrompt && !userConversation) {
      setErrorMsg('اكتب وصفاً مبدئياً للبضاعة أولاً لتوليد مسودة الطلب.');
      return;
    }

    setErrorMsg(null);
    setDraftLoading(true);

    try {
      const response = await fetch('/api/ai/sourcing-draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: latestPrompt,
          conversationSummary: userConversation,
        }),
      });

      const data = (await response.json()) as {
        draft?: AiSourcingDraft;
        error?: string;
      };
      if (!response.ok || !data.draft) {
        throw new Error(data.error || 'تعذر توليد مسودة الطلب المنظمة.');
      }

      setDraft(data.draft);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'تعذر توليد مسودة الطلب حالياً.',
      );
    } finally {
      setDraftLoading(false);
    }
  };

  const handleReset = () => {
    setMessages([WELCOME_MESSAGE]);
    setDraft(null);
    setErrorMsg(null);
    setInput('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D3B43]/60 backdrop-blur-[2px] p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sourcing-assistant-title"
    >
      <div className="w-full max-w-3xl h-[88vh] max-h-[760px] bg-white border border-[#E6DFD1] rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 bg-[#114B55] text-white flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#0D3B43] border border-[#C7A163]/40 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-[#E5C891]" />
            </div>
            <div className="min-w-0">
              <h2
                id="sourcing-assistant-title"
                className="text-base font-bold truncate"
              >
                مساعد المواصفات والفحص الذكي
              </h2>
              <p className="text-xs text-[#E5C891] truncate">
                مدعوم بـ Gemini لصياغة طلبات التوريد وفحص قيود الشحن والحقيبة
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleReset}
              title="محادثة جديدة"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#FAF8F3] bg-[#0D3B43] hover:bg-[#092C32] rounded-lg transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">جديد</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق مساعد المواصفات"
              className="p-2 text-[#FAF8F3] hover:bg-[#0D3B43] rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Starter Prompts Bar */}
        {!hasUserMessages && (
          <div className="px-5 py-3 bg-[#FAF8F3] border-b border-[#E6DFD1] space-y-2 shrink-0">
            <div className="text-xs font-semibold text-[#8F6B30]">
              أمثلة سريعة للبدء:
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {STARTER_PROMPTS.map((promptText) => (
                <button
                  key={promptText}
                  type="button"
                  onClick={() => void sendMessage(promptText)}
                  className="text-right px-3 py-2 text-xs text-[#102A30] bg-white hover:bg-[#FAF5EB] border border-[#E6DFD1] hover:border-[#C7A163] rounded-lg transition-colors line-clamp-2"
                >
                  {promptText}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Messages & Draft Preview Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#FAF8F3]">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex ${isUser ? 'justify-start' : 'justify-end'}`}
              >
                <div
                  className={`max-w-[88%] sm:max-w-[80%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                    isUser
                      ? 'bg-[#114B55] text-white'
                      : 'bg-white text-[#102A30] border border-[#E6DFD1]'
                  }`}
                >
                  {!isUser && (
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#8F6B30] mb-1.5">
                      <Bot className="w-3.5 h-3.5" />
                      <span>مستشار مسار</span>
                    </div>
                  )}
                  <div>{msg.text}</div>
                  <div
                    className={`text-[10px] mt-1.5 ${
                      isUser ? 'text-[#E5C891]' : 'text-[#4A6066]'
                    }`}
                  >
                    {msg.createdAt}
                  </div>
                </div>
              </div>
            );
          })}

          {chatLoading && (
            <div className="flex justify-end">
              <div className="bg-white border border-[#E6DFD1] rounded-xl px-4 py-3 text-sm text-[#4A6066] inline-flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#114B55]" />
                <span>جاري تحليل المواصفات وإعداد الرد...</span>
              </div>
            </div>
          )}

          {draft && (
            <div className="bg-white border-2 border-[#C7A163] rounded-xl p-4 sm:p-5 space-y-4 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#F0EAE0]">
                <div className="flex items-center gap-2">
                  <FileCheck2 className="w-5 h-5 text-[#114B55]" />
                  <div>
                    <div className="text-xs font-semibold text-[#8F6B30]">
                      مسودة طلب توريد جاهزة
                    </div>
                    <h3 className="text-base font-bold text-[#102A30]">
                      {draft.title}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onUseDraft(draft)}
                  className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#114B55] hover:bg-[#0D3B43] rounded-lg transition-colors whitespace-nowrap"
                >
                  تعبئة الطلب في نموذج النشر
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-[#FAF8F3] p-3 rounded-lg border border-[#E6DFD1]">
                <div>
                  <span className="text-[#4A6066] block">الوجهة</span>
                  <span className="font-semibold text-[#102A30]">
                    {draft.country} · {draft.targetCity}
                  </span>
                </div>
                <div>
                  <span className="text-[#4A6066] block">التصنيف</span>
                  <span className="font-semibold text-[#102A30]">
                    {draft.category}
                  </span>
                </div>
                <div>
                  <span className="text-[#4A6066] block">الكمية والوزن</span>
                  <span className="font-semibold text-[#102A30] font-mono tabular-nums">
                    {draft.quantityText} ({draft.estimatedWeightKg} كجم)
                  </span>
                </div>
                <div>
                  <span className="text-[#4A6066] block">الميزانية / العمولة</span>
                  <span className="font-semibold text-[#8F6B30] font-mono tabular-nums">
                    ${draft.suggestedBudgetUsd} / ${draft.suggestedCommissionUsd}
                  </span>
                </div>
              </div>

              <div className="text-xs text-[#4A6066]">
                <span className="font-semibold text-[#102A30]">السوق المقترح: </span>
                {draft.marketHint}
              </div>

              <div className="text-sm text-[#102A30] leading-relaxed whitespace-pre-line bg-[#FAF8F3] p-3 rounded-lg border border-[#F0EAE0]">
                {draft.description}
              </div>

              {draft.inspectionChecklist.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-[#114B55] flex items-center gap-1.5">
                    <CheckSquare className="w-4 h-4" />
                    <span>قائمة الفحص الميداني للمسافر:</span>
                  </div>
                  <ul className="space-y-1 text-xs text-[#102A30] pr-1">
                    {draft.inspectionChecklist.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-[#8F6B30] font-bold">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {draft.airTravelWarning && (
                <div className="flex items-start gap-2 p-3 bg-[#FAF5EB] border border-[#E5C891] rounded-lg text-xs text-[#102A30]">
                  <AlertTriangle className="w-4 h-4 text-[#8F6B30] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">فحص النقل الجوي والجمارك: </span>
                    {draft.airTravelWarning}
                  </div>
                </div>
              )}
            </div>
          )}

          <div ref={listEndRef} />
        </div>

        {/* Error Banner */}
        {errorMsg && (
          <div className="px-5 py-2.5 bg-red-50 border-t border-red-200 text-xs text-red-700 flex items-center justify-between gap-3 shrink-0">
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="text-red-700 hover:underline font-semibold shrink-0"
            >
              إخفاء
            </button>
          </div>
        )}

        {/* Composer & Draft Generator Footer */}
        <div className="p-4 bg-white border-t border-[#E6DFD1] space-y-2.5 shrink-0">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] text-[#4A6066]">
              ناقش المواصفات ثم حوّل النتيجة إلى مسودة طلب جاهزة بنقرة واحدة
            </span>
            <button
              type="button"
              disabled={(!hasUserMessages && !input.trim()) || draftLoading || chatLoading}
              onClick={() => void handleGenerateDraft()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#114B55] bg-[#FAF5EB] hover:bg-[#F5EFE3] border border-[#C7A163] rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
            >
              {draftLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileCheck2 className="w-3.5 h-3.5 text-[#8F6B30]" />
              )}
              <span>توليد مسودة طلب جاهزة للنشر</span>
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="اكتب اسم المنتج، الكمية، المواصفات المبدئية أو سؤالك عن الفحص..."
              className="flex-1 px-3.5 py-2.5 text-sm border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
            />
            <button
              type="submit"
              disabled={!input.trim() || chatLoading || draftLoading}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-[#114B55] hover:bg-[#0D3B43] rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
            >
              <Send className="w-4 h-4" />
              <span>إرسال</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
