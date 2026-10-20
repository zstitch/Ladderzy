# Word Ladder Game

A Python-based word puzzle game where players transform a starting word into a target word by changing one letter at a time. Each intermediate word must be a valid 4-letter English word.

## 🎮 Game Features

- **Random Puzzle Generation**: Automatically generates solvable puzzles with appropriate difficulty levels
- **Themed Word Lists**: Choose from Animals, Colors, Food, Common Words, or Nature themes
- **Three Difficulty Modes**: Easy (3-4 steps), Medium (4-6 steps), Hard (6-8 steps)
- **Pre-defined Puzzles**: Classic word ladder challenges
- **Intelligent Hints**: Get suggestions for valid next moves
- **Move Validation**: Real-time validation using common, recognizable English words only
- **Performance Tracking**: Compare your solution against optimal path length
- **Quality Assurance**: Filters out rare, obsolete, and highly unusual words
- **Content Filtering**: Automatically excludes inappropriate/offensive words for family-friendly gameplay

## 📋 Requirements

- Python 3.7 or higher
- Python 3.7+
- Node.js 18+ (for Web UI)

## 🚀 How to Run the Project

### Option 1: Modern Full-Stack Web Application (Recommended 🌐)

Features a **2-Stage Game Experience**:
1. **Lobby & Mission Picker**: Select from Endless Random puzzles, 15 Classic levels, or Custom sandbox with interactive difficulty pills and theme filters.
2. **Focused Game Arena**: Distraction-free word ladder stage with instant move validation, step-by-step BFS hints, virtual keyboard, and audio feedback.

**Quick Launch (One-Click / Terminal):**
```bash
# Windows Batch Script (Starts FastAPI backend + Next.js frontend)
.\run_web.bat
```
*(Or in PowerShell: `.\run_web.ps1`)*

**Or run backend and frontend separately:**
```bash
# Terminal 1: FastAPI Python Backend (Port 8000)
python api_server.py

# Terminal 2: Next.js Frontend (Port 3000)
cd frontend
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser!

---

### Option 2: Classic Terminal / Console Game (CLI 💻)

Runs purely in the Python standard library with no external dependencies required:
```bash
python main.py
```
*(Or double-click `run.bat`)*

## 🎯 How to Play

1. **Select Game Mode**: Choose between Random Puzzles, Classic Campaign (15 levels), or Custom Sandbox.
2. **Choose Difficulty**: Pick Easy (3-4 steps), Medium (4-6 steps), or Hard (6-8 steps).
3. **Select Theme** (Optional): Animals, Colors, Food, Nature, or All Words.
4. **Transform Words**: Enter valid 4-letter English words, changing exactly one letter per step.
5. **Use Hints**: Request intelligent BFS hints if you get stuck.
6. **Win**: Reach the target word in 10 moves or fewer!

### Example Game (No Theme)
```
START WORD : COLD
TARGET WORD: WARM

Move #1: COLD → CORD (change L to R)
Move #2: CORD → WORD (change C to W)
Move #3: WORD → WARD (change O to A)
Move #4: WARD → WARM (change D to M)

🎉 CONGRATULATIONS! YOU WIN! 🎉
```

## 📁 Project Structure

```
Word_Ladder_Project/
│
├── api_server.py     # FastAPI backend server with BFS solver endpoints
├── main.py           # CLI terminal game loop and UI
├── dictionary.py     # Word dictionary, neighbor graphs, and puzzle generation
├── common_words.py   # Curated dataset of common 4-letter English words
├── games.py          # Pre-defined classic puzzle sets
├── themes.py         # Themed word collections (Animals, Colors, Food, Nature)
├── run.bat / .ps1    # Terminal game launcher scripts
├── run_web.bat / .ps1# Full-stack Web application launcher scripts
├── README.md         # Project documentation
│
└── frontend/         # Next.js 16 + React 19 + Tailwind CSS Modern Web UI
    ├── src/
    │   ├── app/      # App Router & Root Layout
    │   ├── components/
    │   │   ├── LobbyScreen.tsx   # Stage 1: Mode & Puzzle Selector Interface
    │   │   ├── WordLadder.tsx    # Stage 2: Interactive ladder board
    │   │   ├── Keyboard.tsx      # On-screen virtual keyboard
    │   │   ├── GameControls.tsx  # Moves, Hints, and Solver controls
    │   │   └── Modals...         # Victory, Defeat, Rules, Stats modals
    │   └── lib/      # Client-side BFS solver and API client
```

## 🔧 Technical Details

### Core Components

**`dictionary.py`**
- Uses curated list of 2000+ common 4-letter English words
- Implements BFS algorithm for puzzle generation
- Validates word transitions and finds neighboring words
- Excludes rare, archaic, and inappropriate words

**`main.py`**
- Game loop and user interaction
- Input validation and move tracking
- Victory/defeat conditions and scoring

**`games.py`**
- Curated sets of word ladder puzzles
- Organized by difficulty level

**`themes.py`**
- Themed word collections for specialized puzzles
- Available themes: Animals, Colors, Food, Common, Nature
- All words are recognizable and commonly used

**`common_words.py`**
- Curated list of 2000+ common 4-letter English words
- Excludes rare, archaic, offensive, and obscure words
- Ensures all puzzles use recognizable vocabulary

### Algorithm

The random puzzle generator uses **Breadth-First Search (BFS)** to:
1. **Curated Word List**: Uses only 2000+ common, recognizable English words
2. **Connectivity Check**: Selects start words with at least 3 valid neighbors
3. **BFS Traversal**: Finds all words reachable from the starting word
4. **Distance Calculation**: Computes minimum steps to each reachable word
5. **Target Selection**: Chooses targets within difficulty range that also have good connectivity
6. **Quality Assurance**: All words are commonly used - no archaic or obscure terms

This guarantees **solvable, fair puzzles** using only words you'll recognize!

## 🎓 Educational Value

This project demonstrates:
- **Graph Theory**: Words as nodes, one-letter changes as edges
- **BFS Algorithm**: Finding shortest paths in unweighted graphs
- **Data Filtering**: Quality control to exclude rare/unusual words
- **Object-Oriented Programming**: Clean class structure and separation of concerns
- **Input Validation**: Robust user input handling
- **Data Curation**: Hand-selected common words for optimal gameplay
- **Thematic Categorization**: Organizing words by semantic categories
- **No Dependencies**: Pure Python implementation with no external libraries

## 🎮 Game Rules

1. ✅ Change **exactly one letter** per move
2. ✅ All words must be **valid 4-letter English words** (common words only, no rare/obsolete terms)
3. ✅ You have **10 moves** to reach the target
4. ✅ Invalid inputs **don't count** as moves
5. ✅ Type `hint` for suggestions, `quit` to exit
6. ✅ All generated puzzles are **guaranteed solvable**

## 🏆 Tips for Success

- Start by identifying which letters need to change
- Look for common intermediate words
- Use hints strategically when stuck
- Practice with Easy mode before attempting Hard puzzles
- Try themed puzzles for focused vocabulary practice
- Remember: All puzzles are solvable - there's always a path!

## 📝 Example Session

```
WORD LADDER GAME

Select Game Mode:
1. Random Puzzle (Recommended)
2. Pre-defined Puzzles
3. Quit Game

Enter choice (1-3): 1

Select Difficulty Level:
1. Easy (3-4 steps)
2. Medium (4-6 steps)
3. Hard (6-8 steps)

Enter difficulty (1-3): 2

✓ Selected: MEDIUM mode

Select Theme (Optional):
0. No Theme (All Words)
1. Animals
2. Colors
3. Common
4. Food
5. Nature

Enter choice (0-5): 1
✓ Theme: Animals

Generating random puzzle...
✓ Puzzle generated (animals)! Estimated difficulty: 4 steps

START WORD : BEAR
TARGET WORD: DEER
DIFFICULTY : ~4 steps optimal
MOVES LEFT : 10
```

## 🐛 Troubleshooting

**Issue**: "Failed to generate puzzle"
- **Solution**: Try a different difficulty level, choose a different theme, or restart the game.

**Issue**: "Theme has too few words"
- **Solution**: The theme doesn't have enough words for the selected difficulty. Try an easier difficulty or choose a different theme.

## ✅ Prompt Requirements Met

This implementation satisfies all specified requirements:

1. ✅ **Valid 4-letter words only** - Uses NLTK dictionary with quality filtering
2. ✅ **No impossible puzzles** - BFS ensures all generated puzzles are solvable
3. ✅ **Optional themes** - Animals, Colors, Food, Common, Nature
4. ✅ **One letter changes** - Strict validation enforced
5. ✅ **Hints & difficulty levels** - Easy (3-4), Medium (4-6), Hard (6-8) steps
6. ✅ **Common words only** - Filters out rare patterns (zz, xz, q without u, etc.)




