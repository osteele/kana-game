import { Send } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";

interface TypeAnswerProps {
  kana: string;
  disabled: boolean;
  onSubmit: (answer: string) => void;
}

export const TypeAnswer = ({ kana, disabled, onSubmit }: TypeAnswerProps) => {
  const [answer, setAnswer] = useState("");

  useEffect(() => setAnswer(""), [kana]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!answer.trim() || disabled) return;
    onSubmit(answer);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="absolute inset-x-4 bottom-5 z-20 rounded-2xl border border-[#d8cdbd] bg-[#fffdf8]/95 p-3 shadow-lg backdrop-blur"
    >
      <label htmlFor="romaji-answer" className="sr-only">
        Type the romaji for {kana}
      </label>
      <div className="flex gap-2">
        <input
          key={kana}
          id="romaji-answer"
          autoFocus
          autoComplete="off"
          spellCheck={false}
          disabled={disabled}
          value={answer}
          onChange={(event) => setAnswer(event.target.value)}
          placeholder="Type the romaji…"
          className="min-w-0 flex-1 rounded-xl border border-[#bbc5ca] bg-white px-4 py-3 text-lg text-[#182f46] placeholder:text-[#8b969c]"
        />
        <button
          type="submit"
          disabled={disabled || !answer.trim()}
          className="rounded-xl bg-[#294b63] px-4 text-white hover:bg-[#1e3b50] disabled:opacity-45"
          aria-label="Submit answer"
        >
          <Send className="h-5 w-5" />
        </button>
      </div>
    </form>
  );
};
