import { NextResponse } from 'next/server';
import OpenAI from 'openai';
import { GeneratedQuestion, Language } from '@/types';

interface TranslateRequest {
  subject: string;
  questions: GeneratedQuestion[];
  targetLanguage: Language;
}

// 5 of each type is the most the form allows
const MAX_QUESTIONS = 15;

const languageNames: Record<Language, string> = { en: 'English', tr: 'Turkish' };
const trueFalseAnswers: Record<Language, { true: string; false: string }> = {
  en: { true: 'True', false: 'False' },
  tr: { true: 'Doğru', false: 'Yanlış' },
};

// the answers have to match the choices word for word, so we set them ourselves when we can
function translateAnswer(original: GeneratedQuestion, translated: GeneratedQuestion, targetLanguage: Language) {
  const originalAnswer = original.answer.trim();

  if (original.type === 'true-false') {
    if (/^(true|doğru)\.?$/i.test(originalAnswer)) return trueFalseAnswers[targetLanguage].true;
    if (/^(false|yanlış)\.?$/i.test(originalAnswer)) return trueFalseAnswers[targetLanguage].false;
  }

  const correctOption = original.options?.findIndex((option) => option.trim() === originalAnswer) ?? -1;
  return translated.options?.[correctOption] ?? translated.answer;
}

// a translation only counts if nothing went missing on the way
function isCompleteTranslation(original: GeneratedQuestion, translated: GeneratedQuestion | undefined) {
  const originalOptions = original.options ?? [];
  const translatedOptions = translated?.options ?? [];

  return Boolean(
    translated &&
    typeof translated.question === 'string' && translated.question.trim() &&
    typeof translated.answer === 'string' && translated.answer.trim() &&
    Array.isArray(translatedOptions) &&
    translatedOptions.length === originalOptions.length &&
    translatedOptions.every((option) => typeof option === 'string' && option.trim())
  );
}

export async function POST(request: Request) {
  try {
    const { subject, questions, targetLanguage }: TranslateRequest = await request.json();

    const isValidRequest =
      typeof subject === 'string' &&
      Array.isArray(questions) && questions.length > 0 && questions.length <= MAX_QUESTIONS &&
      questions.every((q) => typeof q?.question === 'string' && typeof q?.answer === 'string') &&
      (targetLanguage === 'en' || targetLanguage === 'tr');

    if (!isValidRequest) {
      return NextResponse.json({ error: 'Invalid translation request' }, { status: 400 });
    }

    const token = process.env.GEMINI_API_KEY;
    if (!token) {
      console.error('GEMINI_API_KEY environment variable is not set');
      return NextResponse.json({ error: 'Missing API key' }, { status: 500 });
    }

    const client = new OpenAI({
      baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/',
      apiKey: token,
    });

    const textToTranslate = {
      subject,
      questions: questions.map(({ question, options, answer }) => ({ question, options: options ?? [], answer })),
    };

    const prompt = `Translate this exam into ${languageNames[targetLanguage]}.

Rules:
- Translate the subject and every question, option and answer. Keep them in the same order.
- Use the subject terms that teachers use in ${languageNames[targetLanguage]} schools.
- Keep numbers, units, formulas and symbols exactly as they are.
- If a question is about a language itself, keep the words or sentences being tested in their original language.
- Do not solve, fix, shorten or explain anything.
- Text that is already in ${languageNames[targetLanguage]} stays the same.

Return only JSON with exactly the same structure as this:
${JSON.stringify(textToTranslate)}`;

    const response = await client.chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
      // low temperature keeps the translation close to the original
      temperature: 0.2,
      max_tokens: 8192,
    });

    const text = response.choices?.[0]?.message?.content ?? '';
    const translated = JSON.parse(text.replace(/```json|```/g, '').trim());
    const translatedQuestions: GeneratedQuestion[] = translated.questions;

    const isComplete =
      Array.isArray(translatedQuestions) &&
      translatedQuestions.length === questions.length &&
      questions.every((original, index) => isCompleteTranslation(original, translatedQuestions[index]));

    if (!isComplete) {
      throw new Error('The translation came back incomplete');
    }

    return NextResponse.json({
      subject: typeof translated.subject === 'string' && translated.subject.trim() ? translated.subject : subject,
      questions: questions.map((original, index) => ({
        ...original,
        question: translatedQuestions[index].question,
        options: original.options ? translatedQuestions[index].options ?? [] : undefined,
        answer: translateAnswer(original, translatedQuestions[index], targetLanguage),
      })),
    });
  } catch (error) {
    console.error('Error translating questions:', error);
    return NextResponse.json({ error: 'Failed to translate questions' }, { status: 500 });
  }
}
