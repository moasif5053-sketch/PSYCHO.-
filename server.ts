import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

app.use(express.json({ limit: '15mb' }));

// Shared Gemini client for structured extraction & Q&A
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

// Dedicated v1beta client for gemini-3.5-transcribe audio transcription
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

interface IncomingNoteSummary {
  id: string;
  title: string;
  description: string;
  category: string;
  status: string;
  pinned: boolean;
  reminderAt: string;
  createdAt: string;
  updatedAt: string;
  photoCount: number;
}

function getApiErrorPayload(error: unknown, language: string): { status: number; message: string } {
  const errObj = error as { status?: number; message?: string; error?: { code?: number; message?: string } };
  const rawMessage = errObj?.message || errObj?.error?.message || 'Unknown error';
  const statusCode = Number(errObj?.status || errObj?.error?.code) || 500;

  if (!process.env.GEMINI_API_KEY) {
    if (language === 'hi') {
      return { status: 503, message: 'AI seva abhi uplabdh nahi hai. Kripya Settings > Secrets me API key check karein.' };
    }
    return {
      status: 503,
      message: 'AI service is not configured. Please check the API key in Settings > Secrets.',
    };
  }

  if (statusCode === 403 || rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('PERMISSION_DENIED')) {
    return {
      status: statusCode === 403 ? 403 : 400,
      message:
        language === 'en'
          ? 'API key issue detected. Please verify the API key in Settings > Secrets.'
          : 'API key me samasya hai. Kripya Settings > Secrets me key check karein.',
    };
  }

  if (statusCode === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message:
        language === 'en'
          ? 'AI usage limit reached right now. Please try again in a moment.'
          : 'AI ki limit abhi poori ho gayi hai. Thodi der baad dubara koshish karein.',
    };
  }

  return {
    status: 502,
    message:
      language === 'en'
        ? `Could not reach AI assistant: ${rawMessage.slice(0, 140)}`
        : `AI se sampark nahi ho paya. Kripya dubara koshish karein. (${rawMessage.slice(0, 100)})`,
  };
}

function normalizeLanguage(value: unknown): 'hi' | 'hinglish' | 'en' {
  if (value === 'hi' || value === 'en' || value === 'hinglish') {
    return value;
  }
  return 'hinglish';
}

function safeParseJson<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  const cleaned = trimmed
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    return fallback;
  }
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// Transcribe recorded voice audio (Hindi, Hinglish, English)
app.post('/api/ai/transcribe', async (req, res) => {
  const language = normalizeLanguage(req.body?.language);
  const audioBase64 = typeof req.body?.audioBase64 === 'string' ? req.body.audioBase64.trim() : '';
  const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType.trim() : 'audio/webm';

  if (!audioBase64) {
    res.status(400).json({ error: language === 'en' ? 'Audio data is missing.' : 'Audio nahi mila.' });
    return;
  }

  if (audioBase64.length > 14_000_000) {
    res.status(413).json({
      error: language === 'en' ? 'Recording is too long. Please keep it under 2 minutes.' : 'Recording bahut lambi hai. Kripya chhota voice note bolein.',
    });
    return;
  }

  const allowedMime = ['audio/webm', 'audio/mp4', 'audio/ogg', 'audio/wav', 'audio/mp3', 'audio/mpeg', 'audio/aac'];
  const cleanMime = allowedMime.find((m) => mimeType.toLowerCase().startsWith(m)) || 'audio/webm';

  try {
    const langHint =
      language === 'hi'
        ? 'The speaker is likely speaking Hindi (or Hindi mixed with English). Transcribe clearly.'
        : language === 'en'
          ? 'The speaker is likely speaking English (possibly Indian English with Hindi words). Transcribe clearly.'
          : 'The speaker may speak Hindi, Hinglish (Hindi written in Roman script or mixed with English), or English. Transcribe accurately keeping original meaning.';

    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.5-transcribe',
      input: [
        {
          type: 'audio',
          data: audioBase64,
          mime_type: cleanMime,
        },
        {
          type: 'text',
          text: `${langHint} Return only the spoken words cleanly with natural punctuation.`,
        },
      ],
      store: false,
    });

    const text = (interaction.output_text || '').trim();
    if (!text) {
      res.status(422).json({
        error: language === 'en' ? 'Could not hear clear words. Please try speaking again.' : 'Awaaz saaf sunai nahi di. Kripya dubara bolein.',
      });
      return;
    }

    res.json({ text });
  } catch (error) {
    const mapped = getApiErrorPayload(error, language);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// Parse spoken or typed note text into structured editable draft
app.post('/api/ai/parse-note', async (req, res) => {
  const language = normalizeLanguage(req.body?.language);
  const transcript = typeof req.body?.transcript === 'string' ? req.body.transcript.trim().slice(0, 4000) : '';
  const nowIso = typeof req.body?.nowIso === 'string' ? req.body.nowIso.trim().slice(0, 64) : new Date().toISOString();
  const localNow = typeof req.body?.localNow === 'string' ? req.body.localNow.trim().slice(0, 64) : nowIso;
  const timezone = typeof req.body?.timezone === 'string' ? req.body.timezone.trim().slice(0, 64) : 'Asia/Kolkata';

  if (!transcript) {
    res.status(400).json({ error: language === 'en' ? 'Please speak or type something first.' : 'Pehle kuch bolein ya likhein.' });
    return;
  }

  const languageReplyRule =
    language === 'hi'
      ? 'Write title, description, and clarificationQuestion in clear simple Hindi (Devanagari script).'
      : language === 'en'
        ? 'Write title, description, and clarificationQuestion in clear simple English.'
        : 'Write title, description, and clarificationQuestion in friendly everyday Hinglish (Roman script, easy to read).';

  const systemInstruction = `You are Yaad Saathi, a warm, simple memory assistant for everyday people in India who sometimes forget tasks, medicines, items, or appointments.
Your job is to convert the user's spoken or typed sentence into a structured note draft that they can review and edit before saving.

Current local date & time: ${localNow} (ISO UTC: ${nowIso}, timezone: ${timezone}).

Rules:
1. ${languageReplyRule}
2. Title: Short and clear (3 to 7 words), e.g., "Dawai leni hai" or "Chabi almari mein hai".
3. Description: Helpful concise note detail preserving every fact (locations, names, quantities, phone numbers, instructions). Never invent details the user did not say.
4. Category MUST be one of:
   - "ghar" (home, chores, bills, keys, family, medicines at home, repairs)
   - "kaam" (work, office, meetings, calls, documents, deadlines)
   - "khareedari" (shopping, groceries, market, pharmacy buy list, vegetables, milk)
   - "zaroori" (urgent, doctor, passport, medicine schedule, important deadlines, money/bank)
5. Date and time extraction:
   - Understand Hindi/Hinglish/English relative dates & times carefully: "aaj" = today, "kal" = tomorrow, "parso" = day after tomorrow, "subah" = 09:00 ONLY if paired with a number (e.g., "subah 7 baje" = 07:00). "shaam 5 baje" = 17:00, "dopahar 2 baje" = 14:00, "raat 9 baje" = 21:00.
   - If user says ambiguous "5 baje" without subah/shaam/raat/AM/PM, pick the sensible upcoming hour (e.g., for medicine/evening errands 17:00) OR if genuinely unclear (e.g., "kal dawai leni hai", "shaam ko call karna hai", "bazar jana hai" with NO exact clock time), set hasTime=false, reminderIso="", and needsTimeClarification=true!
   - If user specifies a date like "kal" or "Monday" WITHOUT a clock time, set hasDate=true, hasTime=false, reminderDate="YYYY-MM-DD", reminderIso="", needsTimeClarification=true, and ask a short friendly clarificationQuestion (e.g. "Kal kitne baje yaad dilaun?").
   - If user is just saving a memory/fact (e.g. "Chabi neeli almari ke upar rakhi hai", "WiFi password 1234 hai") with NO task/date/reminder intent, set hasDate=false, hasTime=false, reminderIso="", needsTimeClarification=false, clarificationQuestion="".
   - If user implies an action/task to remember (e.g. "dawai leni hai", "paise bhejne hain", "doctor ko call karna hai", "bill bharna hai", "remind me") with NO exact time, set needsTimeClarification=true and ask what time to set the reminder.
   - When both date and exact time are clear, return reminderIso strictly in local "YYYY-MM-DDTHH:mm" format (24-hour clock).
6. Set isPinned=true ONLY if user uses urgency words like "zaroori", "important", "urgent", "pakka", "bhoolna mat".`;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `User said/typed: "${transcript}"`,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            description: { type: 'string' },
            category: { type: 'string', enum: ['ghar', 'kaam', 'khareedari', 'zaroori'] },
            hasDate: { type: 'boolean' },
            hasTime: { type: 'boolean' },
            reminderDate: { type: 'string' },
            reminderIso: { type: 'string' },
            needsTimeClarification: { type: 'boolean' },
            clarificationQuestion: { type: 'string' },
            isPinned: { type: 'boolean' },
          },
          required: [
            'title',
            'description',
            'category',
            'hasDate',
            'hasTime',
            'reminderDate',
            'reminderIso',
            'needsTimeClarification',
            'clarificationQuestion',
            'isPinned',
          ],
        },
      },
    });

    const parsed = safeParseJson(interaction.output_text, null as null | Record<string, unknown>);
    if (!parsed || typeof parsed.title !== 'string') {
      res.status(502).json({
        error: language === 'en' ? 'Could not structure the note. Please try again.' : 'Note samajhne me dikkat hui. Dubara koshish karein.',
      });
      return;
    }

    const validCategories = ['ghar', 'kaam', 'khareedari', 'zaroori'];
    const category = validCategories.includes(String(parsed.category)) ? String(parsed.category) : 'ghar';
    const rawReminderIso = typeof parsed.reminderIso === 'string' ? parsed.reminderIso.trim() : '';
    const validReminderIso = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(rawReminderIso) ? rawReminderIso : '';
    const rawReminderDate = typeof parsed.reminderDate === 'string' ? parsed.reminderDate.trim() : '';
    const validReminderDate = /^\d{4}-\d{2}-\d{2}$/.test(rawReminderDate) ? rawReminderDate : '';

    res.json({
      title: parsed.title.trim().slice(0, 120),
      description: typeof parsed.description === 'string' ? parsed.description.trim().slice(0, 3000) : transcript,
      category,
      hasDate: Boolean(parsed.hasDate),
      hasTime: Boolean(parsed.hasTime && validReminderIso),
      reminderDate: validReminderDate,
      reminderIso: validReminderIso,
      needsTimeClarification: Boolean(parsed.needsTimeClarification),
      clarificationQuestion:
        typeof parsed.clarificationQuestion === 'string' ? parsed.clarificationQuestion.trim().slice(0, 240) : '',
      isPinned: Boolean(parsed.isPinned),
    });
  } catch (error) {
    const mapped = getApiErrorPayload(error, language);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// Strict note-grounded Q&A (never hallucinate / never guess)
app.post('/api/ai/ask', async (req, res) => {
  const language = normalizeLanguage(req.body?.language);
  const question = typeof req.body?.question === 'string' ? req.body.question.trim().slice(0, 1000) : '';
  const localNow = typeof req.body?.localNow === 'string' ? req.body.localNow.trim().slice(0, 64) : new Date().toISOString();
  const rawNotes = Array.isArray(req.body?.notes) ? req.body.notes : [];

  if (!question) {
    res.status(400).json({ error: language === 'en' ? 'Please ask a question.' : 'Kripya apna sawal poochhein.' });
    return;
  }

  const notes: IncomingNoteSummary[] = rawNotes.slice(0, 150).map((n: Record<string, unknown>) => ({
    id: String(n.id || '').slice(0, 80),
    title: String(n.title || '').slice(0, 160),
    description: String(n.description || '').slice(0, 1200),
    category: String(n.category || '').slice(0, 30),
    status: String(n.status || '').slice(0, 20),
    pinned: Boolean(n.pinned),
    reminderAt: String(n.reminderAt || '').slice(0, 40),
    createdAt: String(n.createdAt || '').slice(0, 40),
    updatedAt: String(n.updatedAt || '').slice(0, 40),
    photoCount: Number(n.photoCount) || 0,
  }));

  const languageRule =
    language === 'hi'
      ? 'Reply strictly in clear, warm, simple Hindi (Devanagari script).'
      : language === 'en'
        ? 'Reply strictly in clear, warm, simple English.'
        : 'Reply strictly in clear, warm, simple Hinglish (Roman script).';

  const notFoundLine =
    language === 'hi'
      ? 'मुझे आपके सेव किए गए नोट्स में इसके बारे में कोई जानकारी नहीं मिली। अगर आप चाहें तो इसे नया नोट बनाकर सेव कर लें।'
      : language === 'en'
        ? 'I could not find any note about this in your saved notes. You can add it as a new note so you remember next time.'
        : 'Mujhe aapke saved notes me iske baare me koi jaankari nahi mili. Aap chahein to ise naya note banakar save kar sakte hain.';

  if (notes.length === 0) {
    res.json({
      answer: notFoundLine,
      found: false,
      matchedNoteIds: [],
    });
    return;
  }

  const notesContext = notes
    .map((n, idx) => {
      const parts = [
        `[${idx + 1}] id="${n.id}"`,
        `title="${n.title}"`,
        n.description ? `details="${n.description}"` : '',
        `category="${n.category}"`,
        `status="${n.status}"`,
        n.pinned ? 'pinned=true' : '',
        n.reminderAt ? `reminder="${n.reminderAt}"` : '',
        n.photoCount > 0 ? `photos=${n.photoCount}` : '',
        `savedAt="${n.updatedAt || n.createdAt}"`,
      ].filter(Boolean);
      return parts.join(' | ');
    })
    .join('\n');

  const systemInstruction = `You are Yaad Saathi, answering questions STRICTLY from the user's saved notes listed below.
Current local date and time: ${localNow}.

ABSOLUTE RULES:
1. ${languageRule}
2. NEVER guess, assume, extrapolate, or use outside knowledge about the user's personal life, keys, medicines, money, plans, or schedule.
3. Every single fact in your answer MUST come verbatim/directly from the saved notes below.
4. If the answer is NOT present in the saved notes, set "found": false, "matchedNoteIds": [], and write a polite, clear refusal telling the user no matching note was found (like: "${notFoundLine}").
5. If asking "Aaj mujhe kya karna hai?" / "What do I have today?" / "Aaj ke kaam", look ONLY at notes whose reminder falls on today's date (matching YYYY-MM-DD of ${localNow}) OR pending/overdue tasks whose reminder is before today. Mention clearly whether any tasks are overdue ("chhoot gaya") or due today, and list their times if present. If no notes match today or overdue, set found=true if other notes exist or found=false? Actually set found=true and clearly state there are no tasks scheduled for today (and only mention overdue if they actually exist in notes).
6. List every note "id" you used in "matchedNoteIds" (exact id strings only).
7. Keep answers concise, warm, and easy to read on a phone screen.`;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `SAVED NOTES:\n${notesContext}\n\nUSER QUESTION: ${question}`,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            answer: { type: 'string' },
            found: { type: 'boolean' },
            matchedNoteIds: {
              type: 'array',
              items: { type: 'string' },
            },
          },
          required: ['answer', 'found', 'matchedNoteIds'],
        },
      },
    });

    const parsed = safeParseJson(interaction.output_text, null as null | { answer?: string; found?: boolean; matchedNoteIds?: string[] });
    if (!parsed || typeof parsed.answer !== 'string') {
      res.status(502).json({
        error: language === 'en' ? 'Could not answer right now. Please try again.' : 'Abhi jawab nahi mil paya. Dubara koshish karein.',
      });
      return;
    }

    const validIds = new Set(notes.map((n) => n.id));
    const matchedNoteIds = Array.isArray(parsed.matchedNoteIds)
      ? parsed.matchedNoteIds.filter((id): id is string => typeof id === 'string' && validIds.has(id))
      : [];

    res.json({
      answer: parsed.answer.trim(),
      found: Boolean(parsed.found),
      matchedNoteIds,
    });
  } catch (error) {
    const mapped = getApiErrorPayload(error, language);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

async function startServer() {
  if (!isProd) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Yaad Saathi server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
