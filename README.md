# Fall for Kana

An interactive game for learning Japanese kana characters. The game presents falling kana characters that players must guide to the correct romanization at the bottom of the screen.

## Features

- Interactive falling kana characters
- Touch and keyboard controls
- Progress tracking and local save system
- Adaptive practice that prioritizes unseen and frequently missed characters
- Six practice modes: Learn, Flow, Sprint, Review, Confusion Lab, and Type
- Ten-answer rounds with accuracy, response-time, streak, and mastery summaries
- Delayed mistake retries and confusion-pair tracking
- Multiple difficulty levels
- Hiragana, katakana, and mixed practice modes
- Adjustable fall speed, speech, sound, and visual feedback
- Session timer and score tracking
- Responsive design for both desktop and mobile
- Keyboard-accessible dialogs and reduced-motion support
- The game includes visually similar characters as distractors to help you learn
  to distinguish between them

## Prerequisites

- [Bun](https://bun.sh/) installed on your system
- Basic familiarity with terminal/command line

## Installation

1. Clone or download this repository:
```bash
git clone <repository-url>
cd kana-game
```

2. Install dependencies:
```bash
bun install
```

3. Start the development server:
```bash
bun run dev
```

4. Open your browser and navigate to `http://localhost:5173` (or the URL shown in your terminal)

## How to Play

- **Desktop Controls:**
  - Use left and right arrow keys to move the falling kana
  - Space bar to start new character after feedback (optional)
  - Tap the pause button to pause the game

- **Mobile Controls:**
  - Tap the romaji columns at the bottom to guide the kana
  - Tap a romaji column a second time to drop the kana to the bottom
  - Tap the pause button to pause the game

- **Gameplay:**
  - A kana character falls from the top of the screen
  - Guide it to the column with the matching romaji (romanized) pronunciation
  - Correct matches increase your score
  - The game saves your progress locally
  - Access settings via the gear icon to change difficulty level

## Controls

- **Arrow Keys**: Move left/right
- **Number Keys (1-5)**: Jump to specific columns
- **Letter Keys**: Jump to answers starting with that letter (e.g. press 'k' to cycle through columns starting with 'k')
- **Space/Enter/Down Arrow**: Drop character or start next round
- **Type mode**: Enter the romaji directly and press Enter
- **Click/Tap**: Move to column or drop if already in column
- **?**: Show help
- **Esc**: Close help/settings

## Project Structure

```text
kana-game/
├── index.html
├── bunfig.toml
├── package.json
├── tailwind.config.js
├── vite.config.js
└── src/
    ├── App.tsx
    ├── main.tsx
    ├── index.css
    ├── components/
    ├── effects/
    ├── game/
    ├── hooks/
    ├── kana/
    └── store/
```

## Technology Stack

- [React](https://reactjs.org/) - UI framework
- [Vite](https://vitejs.dev/) - Build tool and development server
- [Tailwind CSS](https://tailwindcss.com/) - Utility-first CSS framework
- [Zustand](https://zustand.docs.pmnd.rs/) - Game state management
- [Lucide React](https://lucide.dev/) - Icon components

## Development

The project uses Vite for fast development with HMR (Hot Module Replacement). All changes to the source files will be immediately reflected in the browser.

To build for production:
```bash
bun run build
```

## Future Enhancements

Planned features and improvements:

- Statistics tracking and performance graphs
- Challenge modes
- Multi-language support

## Contributing

Feel free to submit issues and enhancement requests!

## License

This project is open source and available under the [MIT License](LICENSE).

## Acknowledgements

Written with [Claude](https://www.anthropic.com/claude) 🤖 and [Cursor](https://www.cursor.com) ✨
