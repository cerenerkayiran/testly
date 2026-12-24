'use client';

import { useState } from 'react';
import { QuestionFormData, GeneratedQuestion, Language, QuestionType } from '@/types';
import { translations } from '@/translations';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import ExportButtons from '@/components/ExportButtons';
import LanguageSwitch from '@/components/LanguageSwitch';
import { RotateCw } from 'lucide-react';

const cardStyle = "w-full rounded-[20px] bg-white shadow-[0_0_0_1px_rgba(26,26,23,0.06),0_12px_32px_-12px_rgba(26,26,23,0.12)]";
const labelStyle = "block text-sm font-medium leading-[1.4] text-[#1a1a17]";
// text stays at 16px on phones, otherwise iPhones zoom in when a field is tapped
const fieldStyle = "rounded-[10px] border-0 bg-[#f5f5f2] px-3.5 text-base text-[#1a1a17] shadow-none placeholder:text-[#6f6f69] focus-visible:ring-2 focus-visible:ring-[#7f8a4a] focus-visible:ring-offset-0 sm:text-[15px] md:text-[15px]";

const difficultyLevels: QuestionFormData['difficulty'][] = ['easy', 'medium', 'hard'];
const questionCountOptions = ['0', '1', '2', '3', '4', '5'];

// each question remembers every language it exists in, so switching back is instant
type QuestionInLanguages = Partial<Record<Language, GeneratedQuestion>>;

export default function Home() {
  const [language, setLanguage] = useState<Language>('en');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [translating, setTranslating] = useState(false);
  const [questionsInLanguages, setQuestionsInLanguages] = useState<QuestionInLanguages[]>([]);
  // the subject as it was typed for the current questions, and its translations for the saved files
  const [examSubject, setExamSubject] = useState<{ typed: string; inLanguages: Partial<Record<Language, string>> }>({
    typed: '',
    inLanguages: {},
  });
  const [formData, setFormData] = useState<QuestionFormData>({
    subject: '',
    topics: [],
    difficulty: 'medium',
    questionCounts: {
      'open-ended': 2,
      'multiple-choice': 2,
      'true-false': 2,
    },
    language: 'en',
  });
  const [topicsInput, setTopicsInput] = useState('');

  const t = translations[language];
  const otherLanguage: Language = language === 'en' ? 'tr' : 'en';

  // if a translation is missing we keep showing the original question
  const questions = questionsInLanguages.flatMap((question) => question[language] ?? question[otherLanguage] ?? []);

  const subjectForExport = formData.subject === examSubject.typed
    ? examSubject.inLanguages[language] ?? formData.subject
    : formData.subject;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // Validation
    if (!formData.subject.trim()) {
      setError(t.subjectRequired);
      setLoading(false);
      return;
    }

    if (formData.topics.length === 0) {
      setError(t.topicsRequired);
      setLoading(false);
      return;
    }

    const totalQuestions = formData.questionCounts['open-ended'] + 
                          formData.questionCounts['multiple-choice'] + 
                          formData.questionCounts['true-false'];
    
    if (totalQuestions === 0) {
      setError(t.questionsRequired);
      setLoading(false);
      return;
    }

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, language }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to generate questions');
      }

      const data = await response.json();
      setQuestionsInLanguages(data.questions.map((question: GeneratedQuestion) => ({ [language]: question })));
      setExamSubject({ typed: formData.subject, inLanguages: { [language]: formData.subject } });
    } catch (error) {
      setError(error instanceof Error ? error.message : t.error);
    } finally {
      setLoading(false);
    }
  };

  const handleRegenerate = async (index: number) => {
    setLoading(true);
    setError('');

    try {
      const currentQuestion = questions[index];
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          language,
          regenerateIndex: index,
          regenerateQuestionType: currentQuestion.type,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to regenerate question');
      }

      const data = await response.json();
      const newQuestions = [...questionsInLanguages];
      newQuestions[index] = { [language]: data.questions[0] };
      setQuestionsInLanguages(newQuestions);
    } catch (error) {
      setError(error instanceof Error ? error.message : t.error);
    } finally {
      setLoading(false);
    }
  };

  const handleLanguageChange = async (newLanguage: Language) => {
    setLanguage(newLanguage);
    setError('');

    // only ask for the questions we don't have in this language yet
    const missingIndexes = questionsInLanguages.flatMap((question, index) => question[newLanguage] ? [] : [index]);
    if (missingIndexes.length === 0) return;

    const sourceLanguage: Language = newLanguage === 'en' ? 'tr' : 'en';
    setTranslating(true);

    try {
      const response = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: examSubject.inLanguages[sourceLanguage] ?? examSubject.typed,
          questions: missingIndexes.map((index) => questionsInLanguages[index][sourceLanguage]),
          targetLanguage: newLanguage,
        }),
      });

      if (!response.ok) throw new Error('Failed to translate questions');

      const data = await response.json();
      const newQuestions = [...questionsInLanguages];
      missingIndexes.forEach((questionIndex, i) => {
        newQuestions[questionIndex] = { ...newQuestions[questionIndex], [newLanguage]: data.questions[i] };
      });
      setQuestionsInLanguages(newQuestions);
      // a subject we already have in this language is kept as it is
      setExamSubject({ ...examSubject, inLanguages: { [newLanguage]: data.subject, ...examSubject.inLanguages } });
    } catch {
      setError(translations[newLanguage].translationError);
    } finally {
      setTranslating(false);
    }
  };

  const questionTypes: { type: QuestionType; name: string }[] = [
    { type: 'open-ended', name: t.openEnded },
    { type: 'multiple-choice', name: t.multipleChoice },
    { type: 'true-false', name: t.trueFalse },
  ];

  // the button tells teachers how many questions they are about to get
  const selectedQuestionCount = questionTypes.reduce((sum, { type }) => sum + formData.questionCounts[type], 0);
  let generateLabel = t.generate;
  if (selectedQuestionCount === 1) generateLabel = t.generateOne;
  if (selectedQuestionCount > 1) generateLabel = t.generateCount.replace('{count}', selectedQuestionCount.toString());

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#fcfcfa] px-4 pt-3 pb-12 text-[15px] leading-[1.4] text-[#1a1a17] antialiased sm:pt-5">
      {/* green dots behind the title, phones get their own image so the dots stay visible */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-[30px] h-[460px] bg-[url('/dots-mobile.png')] bg-[length:100%_auto] bg-top bg-no-repeat sm:top-[34px] sm:bg-[url('/dots.png')] sm:bg-[length:1100px_auto] lg:bg-[length:1500px_auto]"
      />

      <div className="relative flex justify-end sm:px-4">
        <LanguageSwitch language={language} onChange={handleLanguageChange} label={t.language} disabled={loading || translating} />
      </div>

      <main className="relative flex flex-col items-center gap-[22px] pt-[30px] sm:gap-8 sm:pt-[68px]">
        <h1 className="text-center text-[27px] font-medium leading-[1.2] tracking-[-0.03em] sm:text-[34px]">{t.title}</h1>

        <div className={`${cardStyle} flex max-w-[520px] flex-col gap-[18px] p-5 sm:gap-5 sm:p-7`}>
          {/* Subject */}
          <div className="space-y-2">
            <Label htmlFor="subject" className={labelStyle}>{t.subject}</Label>
            <Input
              id="subject"
              value={formData.subject}
              onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
              className={`${fieldStyle} h-12 sm:h-[46px]`}
              placeholder={language === 'en' ? "Enter subject name" : "Konu adını girin"}
            />
          </div>

          {/* Topics */}
          <div className="space-y-2">
            <Label htmlFor="topics" className={labelStyle}>{t.topics}</Label>
            <Textarea
              id="topics"
              value={topicsInput}
              onChange={(e) => {
                setTopicsInput(e.target.value);
                const topics = e.target.value
                  .split(',')
                  .map(topic => topic.trim())
                  .filter(topic => topic.length > 0);
                setFormData(prev => ({
                  ...prev,
                  topics
                }));
              }}
              className={`${fieldStyle} block min-h-[76px] resize-none py-3 sm:min-h-[72px]`}
              placeholder={language === 'en' ? "Enter topics separated by commas" : "Konuları virgülle ayırarak girin"}
            />
          </div>

          {/* Difficulty */}
          <div className="space-y-2">
            <span className={labelStyle}>{t.difficulty}</span>
            <div role="group" aria-label={t.difficulty} className="flex rounded-[10px] bg-[#f5f5f2] p-[3px]">
              {difficultyLevels.map((level) => {
                const isSelected = formData.difficulty === level;

                return (
                  <button
                    key={level}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setFormData({ ...formData, difficulty: level })}
                    className={cn(
                      "h-11 flex-1 cursor-pointer rounded-lg font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#7f8a4a]",
                      isSelected
                        ? "bg-white text-[#1a1a17] shadow-[0_0_0_1px_rgba(26,26,23,0.06),0_1px_3px_rgba(26,26,23,0.12)]"
                        : "text-[#5c5c56] hover:text-[#1a1a17]"
                    )}
                  >
                    {t[level]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Question Types */}
          <div role="group" aria-label={t.questionTypes} className="grid grid-cols-3 gap-2 sm:gap-2.5">
            {questionTypes.map(({ type, name }) => (
              <div key={type} className="min-w-0 space-y-2">
                <span className={`${labelStyle} whitespace-nowrap max-[374px]:text-[11px]`}>{name}</span>
                <Select
                  value={formData.questionCounts[type].toString()}
                  onValueChange={(value) => setFormData({
                    ...formData,
                    questionCounts: {
                      ...formData.questionCounts,
                      [type]: parseInt(value)
                    }
                  })}
                >
                  <SelectTrigger
                    aria-label={name}
                    className="h-12 cursor-pointer rounded-[10px] border-0 bg-[#f5f5f2] px-3 text-base font-medium shadow-none focus:ring-2 focus:ring-[#7f8a4a] sm:h-[46px] sm:text-[15px] [&>span]:flex-1 [&>span]:pl-4 [&>span]:text-center"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="min-w-0 rounded-xl border-0 bg-white text-[#1a1a17] shadow-[0_0_0_1px_rgba(26,26,23,0.08),0_12px_32px_-12px_rgba(26,26,23,0.25)]">
                    {questionCountOptions.map((count) => (
                      <SelectItem key={count} value={count} className="cursor-pointer rounded-lg py-2 pl-3 focus:bg-[#eef0e2]">
                        {count}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ))}
          </div>

          {/* Generate Button */}
          <Button
            onClick={handleSubmit}
            disabled={loading || translating}
            className="mt-1 h-[52px] w-full cursor-pointer rounded-xl bg-[#1a1a17] text-base text-white shadow-none hover:bg-[#33332e] focus-visible:ring-2 focus-visible:ring-[#7f8a4a] focus-visible:ring-offset-2 sm:h-[50px] sm:text-[15px]"
          >
            {loading ? t.loading : generateLabel}
          </Button>
        </div>

        {error && (
          <div role="alert" className="w-full max-w-[520px] rounded-xl bg-[#fdf0ee] px-4 py-3 text-sm text-[#9b2c1f]">
            {error}
          </div>
        )}

        {questions.length > 0 && (
          <section className={`${cardStyle} max-w-[720px] px-5 pt-5 pb-2 sm:px-9 sm:pt-8 sm:pb-3`}>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-3.5">
              <h2 className="w-full text-[21px] font-medium leading-[1.4] tracking-[-0.02em] sm:w-auto sm:text-[23px]" aria-live="polite">
                {translating ? t.translating : t.questions}
              </h2>
              <ExportButtons
                examData={{ subject: subjectForExport, questions }}
                disabled={translating}
                translations={{
                  saveQuestions: t.saveQuestions,
                  saveAnswerKey: t.saveAnswerKey,
                  true: t.true,
                  false: t.false,
                  subjectLabel: t.subjectLabel,
                  answerKey: t.answerKey,
                  questionsFileName: t.questionsFileName,
                  answerKeyFileName: t.answerKeyFileName
                }}
              />
            </div>

            <ol aria-busy={translating} className={cn("transition-opacity", translating && "opacity-50")}>
              {questions.map((q, index) => {
                // true/false questions have no options of their own, so we show the two choices
                const choices = q.type === 'true-false' ? [t.true, t.false] : q.options ?? [];

                return (
                  <li
                    key={index}
                    className="flex flex-wrap gap-x-2.5 border-t border-[#ecece7] py-5 first:border-t-0 sm:flex-nowrap sm:gap-x-3.5 sm:py-[26px]"
                  >
                    <span className="min-w-4 shrink-0 font-medium leading-normal text-[#66703a] tabular-nums text-base sm:min-w-5 sm:text-[17px]">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-base font-medium leading-normal break-words sm:text-[17px]">{q.question}</p>
                      {choices.length > 0 && (
                        <div className="mt-3 space-y-1.5 text-[#3b3b36]">
                          {choices.map((choice, i) => (
                            <div key={i} className="flex gap-2.5">
                              <span className="text-[#6b6b65]">{String.fromCharCode(65 + i)})</span>
                              <span className="min-w-0 break-words">{choice}</span>
                            </div>
                          ))}
                        </div>
                      )}
                      <p className="mt-3.5 rounded-[10px] bg-[#eef0e2] px-3.5 py-[11px] leading-normal break-words text-[#2f3318]">
                        <span className="font-medium">{t.answer}:</span> {q.answer}
                      </p>
                    </div>
                    <div className="mt-1 -mb-2.5 w-full pl-[26px] sm:-mt-2.5 sm:-mr-2.5 sm:mb-0 sm:w-auto sm:pl-0">
                      <Button
                        onClick={() => handleRegenerate(index)}
                        disabled={translating}
                        variant="ghost"
                        className="h-11 cursor-pointer gap-[7px] rounded-[10px] px-0 text-[#5c5c56] hover:text-[#1a1a17] focus-visible:ring-2 focus-visible:ring-[#7f8a4a] sm:px-2.5 sm:hover:bg-[#f5f5f2]"
                      >
                        <RotateCw aria-hidden="true" className="size-[15px]" strokeWidth={1.75} />
                        {t.regenerate}
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        )}
      </main>
    </div>
  );
}
