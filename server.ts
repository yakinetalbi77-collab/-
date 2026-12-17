import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const GEMINI_MODEL = 'gemini-4-hydrogen';

const ALLOWED_COUNTRIES = [
  'الصين',
  'تركيا',
  'الإمارات',
  'إيطاليا',
  'ألمانيا',
] as const;

const ALLOWED_CATEGORIES = [
  'إلكترونيات',
  'ملابس ومنسوجات',
  'أجهزة ومقاهي',
  'قطع غيار ومعدات',
  'تغليف وعينات',
  'عطور ومستحضرات تجميل',
  'ساعات وإكسسوارات',
  'مستلزمات المنزل والديكور',
  'مستلزمات طبية وتقنية',
  'منتجات رياضية وألعاب',
] as const;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    const err = new Error(
      'مفتاح Gemini API غير مهيأ على الخادم. يرجى التأكد من إضافته في إعدادات الأسرار.',
    ) as Error & { status?: number };
    err.status = 500;
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function getErrorStatus(err: unknown): number {
  if (err && typeof err === 'object') {
    const record = err as Record<string, unknown>;
    if (typeof record.status === 'number') return record.status;
    if (typeof record.code === 'number') return record.code;
  }
  return 500;
}

function getErrorMessage(err: unknown): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === 'string' && err) return err;
  return 'تعذر الاتصال بخدمة Gemini حالياً.';
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const status = getErrorStatus(err);
      const isTransient = status === 429 || status === 503 || status === 504;
      if (!isTransient || attempt === maxRetries) {
        throw err;
      }
      const delayMs = 600 * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastErr;
}

const CHAT_SYSTEM_INSTRUCTION = `أنت مستشار التوريد والفحص التجاري الذكي لمنصة "مسار" (Masar)، التي تصل التجار بالمسافرين الموثقين لشراء وفحص البضائع والعينات من أسواق الجملة والمصانع في الصين (غوانجو، شينزين، إيوو) وتركيا (إسطنبول، مرتر) والإمارات وأوروبا (إيطاليا، ألمانيا).

مهمتك مساعدة التاجر بدقة واحترافية على:
1. صياغة وصف طلب توريد دقيق وواضح للمسافر: أرقام الموديلات، المادة الخام، الأبعاد/السماكة/القدرة الكهربائية (Watt/Voltage/Plug type)، الكمية، التغليف، والشهادات المطلوبة (CE/RoHS).
2. تحديد قائمة فحص ميداني (Inspection Checklist) ينفذها المسافر أثناء وجوده في السوق أو المصنع عبر الفيديو المباشر قبل اعتماد الشراء.
3. فحص القيود الجمركية وشروط السفر الجوي في حقائب المسافرين (بطاريات الليثيوم ومحدودية الـ Wh، السوائل، البودرة، الأوزان والأبعاد العملية للحقيبة 1-23 كجم).
4. اقتراح الأسواق الدقيقة (مثل سوق هواكيانغبي للإلكترونيات في شينزين، سوق تشونغدا للأقمشة في غوانجو، سوق الفوتيان في إيوو، مرتر وعثمان بيه في إسطنبول) وتقدير منطقي للوزن والعمولة.

أسلوب الرد:
- باللغة العربية الفصحى المهنية الواضحة والمختصرة.
- نظّم الإجابة في نقاط عملية قابلة للتنفيذ فوراً.
- نبه التاجر إذا كان الطلب يحتوي على مواد محظورة أو خطرة جوياً أو مواصفات ناقصة قد تسبب خطأ في الشراء.`;

const DRAFT_SYSTEM_INSTRUCTION = `أنت محرر طلبات توريد محترف لمنصة "مسار". حوّل وصف التاجر أو ملخص محادثته إلى طلب توريد منظم وجاهز للنشر بصيغة JSON دقيقة باللغة العربية.
اختر القيمة الأنسب للدولة من القائمة المحددة فقط، والتصنيف من القائمة المحددة فقط، واكتب وصفاً عملياً مفصلاً يشمل المواصفات الفنية وتعليمات الفحص في السوق، مع قائمة فحص ميداني من 3 إلى 5 بنود وملاحظة حول ملاءمة الشحنة لحقيبة المسافر الجوية.`;

interface ChatMessageInput {
  role: 'user' | 'assistant';
  text: string;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/ai/sourcing-chat', async (req, res) => {
    try {
      const body = req.body as {
        messages?: ChatMessageInput[];
        context?: {
          country?: string;
          city?: string;
          category?: string;
          activeRole?: string;
        };
      };

      const rawMessages = Array.isArray(body?.messages) ? body.messages : [];
      const cleaned = rawMessages
        .filter(
          (m): m is ChatMessageInput =>
            Boolean(m) &&
            (m.role === 'user' || m.role === 'assistant') &&
            typeof m.text === 'string' &&
            m.text.trim().length > 0,
        )
        .slice(-16);

      if (cleaned.length === 0) {
        return res.status(400).json({
          error: 'يرجى كتابة استفسار أو وصف للبضاعة أولاً.',
        });
      }

      const contextLines: string[] = [];
      if (body?.context?.country && body.context.country !== 'الكل') {
        contextLines.push(`الدولة المختارة حالياً: ${body.context.country}`);
      }
      if (body?.context?.city) {
        contextLines.push(`المدينة: ${body.context.city}`);
      }
      if (body?.context?.category && body.context.category !== 'الكل') {
        contextLines.push(`التصنيف: ${body.context.category}`);
      }

      const transcript = cleaned
        .map((m) => `${m.role === 'user' ? 'التاجر' : 'مساعد مسار'}: ${m.text.trim()}`)
        .join('\n\n');

      const promptInput =
        contextLines.length > 0
          ? `سياق التصفية الحالي في السوق:\n${contextLines.join(' | ')}\n\n${transcript}`
          : transcript;

      const ai = getGeminiClient();
      const interaction = await withRetry(() =>
        ai.interactions.create({
          model: GEMINI_MODEL,
          system_instruction: CHAT_SYSTEM_INSTRUCTION,
          input: promptInput,
          generation_config: { thinking_level: 'low' },
          store: false,
        }),
      );

      const reply = interaction.output_text?.trim();
      if (!reply) {
        return res.status(502).json({
          error: 'لم يرد نموذج Gemini بنص صالح. يرجى المحاولة مرة أخرى.',
        });
      }

      return res.json({ reply });
    } catch (err) {
      const status = getErrorStatus(err);
      const httpStatus = status >= 400 && status < 600 ? status : 500;
      return res.status(httpStatus).json({
        error: getErrorMessage(err),
      });
    }
  });

  app.post('/api/ai/sourcing-draft', async (req, res) => {
    try {
      const body = req.body as {
        prompt?: string;
        conversationSummary?: string;
      };

      const prompt = typeof body?.prompt === 'string' ? body.prompt.trim() : '';
      const summary =
        typeof body?.conversationSummary === 'string'
          ? body.conversationSummary.trim()
          : '';

      if (!prompt && !summary) {
        return res.status(400).json({
          error: 'يرجى تزويد وصف البضاعة أو تفاصيل المحادثة لتوليد المسودة.',
        });
      }

      const combinedInput = [
        prompt ? `طلب التاجر الأساسي:\n${prompt}` : '',
        summary ? `تفاصيل المحادثة والنقاش:\n${summary}` : '',
        `تنبيه: يجب أن تكون قيمة country إحدى القيم التالية بالضبط: ${ALLOWED_COUNTRIES.join('، ')}.`,
        `تنبيه: يجب أن تكون قيمة category إحدى القيم التالية بالضبط: ${ALLOWED_CATEGORIES.join('، ')}.`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const ai = getGeminiClient();
      const interaction = await withRetry(() =>
        ai.interactions.create({
          model: GEMINI_MODEL,
          system_instruction: DRAFT_SYSTEM_INSTRUCTION,
          input: combinedInput,
          generation_config: { thinking_level: 'low' },
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                title: {
                  type: 'string',
                  description: 'عنوان موجز واحترافي لطلب التوريد باللغة العربية.',
                },
                country: {
                  type: 'string',
                  enum: [...ALLOWED_COUNTRIES],
                  description: 'دولة الشراء المستهدفة.',
                },
                targetCity: {
                  type: 'string',
                  description: 'المدينة المستهدفة للشراء (مثل شينزين، غوانجو، إيوو، إسطنبول).',
                },
                marketHint: {
                  type: 'string',
                  description: 'اسم السوق التجاري أو المنطقة الصناعية المقترحة.',
                },
                category: {
                  type: 'string',
                  enum: [...ALLOWED_CATEGORIES],
                  description: 'تصنيف البضاعة.',
                },
                quantityText: {
                  type: 'string',
                  description: 'وصف الكمية المطلوبة (مثال: 30 قطعة / 6 عينات).',
                },
                estimatedWeightKg: {
                  type: 'number',
                  description: 'الوزن التقديري بالكيلوجرام بين 0.5 و 25.',
                },
                suggestedBudgetUsd: {
                  type: 'number',
                  description: 'الميزانية التقديرية للبضاعة بالدولار الأمريكي.',
                },
                suggestedCommissionUsd: {
                  type: 'number',
                  description: 'العمولة المقترحة للمسافر بالدولار الأمريكي.',
                },
                requiresVideoInspection: {
                  type: 'boolean',
                  description: 'هل يوصى بفحص فيديو مباشر قبل الدفع.',
                },
                requiresFactoryInvoice: {
                  type: 'boolean',
                  description: 'هل يوصى بطلب فاتورة شراء أصلية.',
                },
                description: {
                  type: 'string',
                  description: 'الوصف الفني الدقيق للمنتج وتعليمات الشراء والتغليف.',
                },
                inspectionChecklist: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'قائمة من 3 إلى 5 نقاط فحص ميداني ينفذها المسافر.',
                },
                airTravelWarning: {
                  type: 'string',
                  description: 'ملاحظة حول ملاءمة الشحنة للحمل الجوي والقيود الجمركية.',
                },
              },
              required: [
                'title',
                'country',
                'targetCity',
                'marketHint',
                'category',
                'quantityText',
                'estimatedWeightKg',
                'suggestedBudgetUsd',
                'suggestedCommissionUsd',
                'requiresVideoInspection',
                'requiresFactoryInvoice',
                'description',
                'inspectionChecklist',
                'airTravelWarning',
              ],
            },
          },
        }),
      );

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        return res.status(502).json({
          error: 'تعذر استلام مسودة منظمة من Gemini. يرجى المحاولة مرة أخرى.',
        });
      }

      const parsed = JSON.parse(rawJson) as Record<string, unknown>;
      return res.json({ draft: parsed });
    } catch (err) {
      const status = getErrorStatus(err);
      const httpStatus = status >= 400 && status < 600 ? status : 500;
      return res.status(httpStatus).json({
        error: getErrorMessage(err),
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Masar server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Masar server:', err);
  process.exit(1);
});
