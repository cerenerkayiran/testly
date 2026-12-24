import React from "react";
import { Document, Packer, Paragraph, TextRun } from "docx";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";

// both buttons look the same so neither of them reads as selected
const saveButtonStyle = "h-11 flex-1 cursor-pointer gap-[7px] rounded-xl bg-[#f5f5f2] px-2 text-[#1a1a17] shadow-none hover:bg-[#ebebe6] focus-visible:ring-2 focus-visible:ring-[#7f8a4a] sm:flex-none sm:px-4";

interface ExportButtonsProps {
  disabled?: boolean;
  examData: {
    subject: string;
    questions: Array<{
      type: string;
      question: string;
      answer: string;
      options?: string[];
    }>;
  };
  translations: {
    saveQuestions: string;
    saveAnswerKey: string;
    true: string;
    false: string;
    subjectLabel: string;
    answerKey: string;
    questionsFileName: string;
    answerKeyFileName: string;
  };
}

const ExportButtons: React.FC<ExportButtonsProps> = ({ examData, translations, disabled }) => {
  // Export only subject and questions (no answers, no difficulty)
  const handleSaveQuestions = async () => {
    const doc = new Document({
      sections: [
        {
          children: [
            new Paragraph({
              children: [
                new TextRun({
                  text: `${translations.subjectLabel}: ${examData.subject}`,
                  bold: true,
                  size: 28,
                }),
              ],
              spacing: { after: 400 },
            }),
            ...examData.questions.flatMap((q, idx) => {
              const paragraphs = [];
              
              // Question with bold number
              paragraphs.push(
                new Paragraph({
                  children: [
                    new TextRun({
                      text: `${idx + 1}. `,
                      bold: true,
                      size: 24,
                    }),
                    new TextRun({
                      text: q.question,
                      size: 24,
                    }),
                  ],
                  spacing: { after: 200 },
                })
              );

              // Add options for multiple choice
              if (q.type === 'multiple-choice' && q.options) {
                q.options.forEach((option, optIdx) => {
                  paragraphs.push(
                    new Paragraph({
                      children: [
                        new TextRun({
                          text: `${String.fromCharCode(65 + optIdx)}. ${option}`,
                          size: 22,
                        }),
                      ],
                      spacing: { after: 100 },
                    })
                  );
                });
              }

              // Add True/False options for true-false questions
              if (q.type === 'true-false') {
                paragraphs.push(
                  new Paragraph({
                    children: [
                      new TextRun({
                        text: `A. ${translations.true}`,
                        size: 22,
                      }),
                    ],
                    spacing: { after: 100 },
                  })
                );
                paragraphs.push(
                  new Paragraph({
                    children: [
                      new TextRun({
                        text: `B. ${translations.false}`,
                        size: 22,
                      }),
                    ],
                    spacing: { after: 100 },
                  })
                );
              }

              // Add extra spacing after each question
              paragraphs.push(
                new Paragraph({
                  children: [new TextRun({ text: "", size: 12 })],
                  spacing: { after: 300 },
                })
              );

              return paragraphs;
            }),
          ],
        },
      ],
    });

    const blob = await Packer.toBlob(doc);
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${examData.subject}-${translations.questionsFileName}.docx`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  // Export only answers as an answer key
  const handleSaveAnswerKey = async () => {
    const doc = new Document({
      sections: [
        {
          children: [
            new Paragraph({
              children: [
                new TextRun({
                  text: `${translations.answerKey}:`,
                  bold: true,
                  size: 28,
                }),
              ],
              spacing: { after: 400 },
            }),
            ...examData.questions.map((q, idx) =>
              new Paragraph({
                children: [
                  new TextRun({
                    text: `${idx + 1}. `,
                    bold: true,
                    size: 24,
                  }),
                  new TextRun({
                    text: q.answer,
                    size: 24,
                  }),
                ],
                spacing: { after: 200 },
              })
            ),
          ],
        },
      ],
    });

    const blob = await Packer.toBlob(doc);
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${examData.subject}-${translations.answerKeyFileName}.docx`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="flex w-full flex-wrap gap-2 sm:w-auto">
      <Button onClick={handleSaveQuestions} disabled={disabled} className={saveButtonStyle}>
        <Download aria-hidden="true" className="size-[15px]" strokeWidth={1.75} />
        {translations.saveQuestions}
      </Button>
      <Button onClick={handleSaveAnswerKey} disabled={disabled} className={saveButtonStyle}>
        <Download aria-hidden="true" className="size-[15px]" strokeWidth={1.75} />
        {translations.saveAnswerKey}
      </Button>
    </div>
  );
};

export default ExportButtons;
