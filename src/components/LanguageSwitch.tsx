import { Language } from '@/types';
import { cn } from '@/lib/utils';

interface LanguageSwitchProps {
  language: Language;
  onChange: (language: Language) => void;
  label: string;
  disabled?: boolean;
}

// flags are drawn as svg because Windows shows flag emojis as plain letters
const AmericanFlag = () => (
  <svg aria-hidden="true" width="24" height="16" viewBox="0 0 21 14" className="shrink-0 rounded-[3px]">
    <rect width="21" height="14" fill="#ffffff" />
    <path d="M0 1h21M0 5h21M0 9h21M0 13h21" stroke="#b22234" strokeWidth="2" />
    <rect width="10" height="8" fill="#3c3b6e" />
    <path
      d="M2 2h.01M5 2h.01M8 2h.01M3.5 4h.01M6.5 4h.01M2 6h.01M5 6h.01M8 6h.01"
      stroke="#ffffff"
      strokeWidth="1.1"
      strokeLinecap="round"
    />
  </svg>
);

const TurkishFlag = () => (
  <svg aria-hidden="true" width="24" height="16" viewBox="0 0 21 14" className="shrink-0 rounded-[3px]">
    <rect width="21" height="14" fill="#e30a17" />
    <circle cx="7.6" cy="7" r="3.6" fill="#ffffff" />
    <circle cx="8.5" cy="7" r="2.9" fill="#e30a17" />
    <polygon
      points="11.50,7.00 12.81,6.57 12.81,5.19 13.63,6.31 14.94,5.88 14.13,7.00 14.94,8.12 13.63,7.69 12.81,8.81 12.81,7.43"
      fill="#ffffff"
    />
  </svg>
);

const languageOptions = [
  { code: 'en' as Language, name: 'English', Flag: AmericanFlag },
  { code: 'tr' as Language, name: 'Türkçe', Flag: TurkishFlag },
];

export default function LanguageSwitch({ language, onChange, label, disabled }: LanguageSwitchProps) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex gap-0.5 rounded-xl bg-white p-[3px] shadow-[0_0_0_1px_rgba(26,26,23,0.08)]"
    >
      {languageOptions.map(({ code, name, Flag }) => {
        const isSelected = language === code;

        return (
          <button
            key={code}
            type="button"
            disabled={disabled}
            lang={code}
            aria-pressed={isSelected}
            onClick={() => onChange(code)}
            className={cn(
              "flex h-11 cursor-pointer items-center gap-2 rounded-[9px] px-3.5 text-sm font-medium transition-colors disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7f8a4a]",
              isSelected ? "bg-[#eef0e2] text-[#1a1a17]" : "text-[#5c5c56] hover:text-[#1a1a17]"
            )}
          >
            <Flag />
            {name}
          </button>
        );
      })}
    </div>
  );
}
