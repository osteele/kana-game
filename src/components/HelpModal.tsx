import { AccessibleDialog } from "./AccessibleDialog";

interface HelpModalProps {
  onClose: () => void;
}

export const HelpModal = ({ onClose }: HelpModalProps) => (
  <AccessibleDialog labelledBy="help-dialog-title" onClose={onClose}>
    <div className="w-full max-w-lg rounded-3xl border border-[#ded1bd] bg-[#fffdf7] p-6 shadow-2xl">
      <h2 id="help-dialog-title" className="font-display mb-4 text-2xl text-[#182f46]">
        How to Play
      </h2>
      <div className="space-y-3">
        <p>
          Match the falling kana character with its correct romaji
          pronunciation.
        </p>

        <div className="mt-2 font-bold text-[#182f46]">Controls</div>
        <ul className="list-disc pl-5">
          <li>
            Use <span className="font-mono">←</span> and{" "}
            <span className="font-mono">→</span> arrow keys to move left and
            right
          </li>
          <li>
            Use number keys <span className="font-mono">1-5</span> to move to
            specific columns
          </li>
          <li>
            Press letter keys to jump to matching answers (e.g. press 'k' to
            cycle through columns starting with 'k')
          </li>
          <li>Click or tap on a column to move there</li>
          <li>Click or tap on the current column to drop instantly</li>
          <li>
            Press <span className="font-mono">Space</span> to drop the character
            or start the next round
          </li>
          <li>
            Press <span className="font-mono">?</span> to show this help
          </li>
          <li>
            Press <span className="font-mono">Esc</span> to close this help
          </li>
        </ul>

        <div className="mt-2 font-bold text-[#182f46]">Practice modes</div>
        <ul className="list-disc pl-5">
          <li>Learn introduces developing characters at a gentler speed</li>
          <li>Flow adapts its pace to your streak and accuracy</li>
          <li>Sprint is a sixty-second challenge</li>
          <li>Review and Confusion Lab target weak areas</li>
          <li>Type removes the multiple-choice clues</li>
        </ul>
        <p className="rounded-xl bg-[#f2ede4] p-3 text-sm text-[#59676f]">
          Missed kana return after a few questions. Complete ten answers to see
          your accuracy, response time, streak, and newly mastered characters.
        </p>
      </div>
      <button
        autoFocus
        onClick={onClose}
        className="mt-4 w-full rounded-xl bg-[#b54735] px-4 py-3 font-bold text-white hover:bg-[#9f392b]"
      >
        Got it!
      </button>
    </div>
  </AccessibleDialog>
);
