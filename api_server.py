"""
FastAPI Backend Server for Word Ladder Game
Connects the existing game logic, BFS solver, dictionary, and themes to modern REST API endpoints.
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List, Dict
from collections import deque
import re

from dictionary import WordDictionary
from games import get_games_by_difficulty, EASY_GAMES, MEDIUM_GAMES, HARD_GAMES
from themes import get_available_themes, get_theme_words, THEMED_WORDS

app = FastAPI(title="Word Ladder Game API", version="1.0.0")

# Enable CORS for Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Instantiate the shared dictionary
word_dict = WordDictionary()


def find_shortest_path_bfs(start_word: str, target_word: str) -> Optional[List[str]]:
    """Find the shortest transformation path between two words using BFS."""
    start = start_word.lower().strip()
    target = target_word.lower().strip()

    if start == target:
        return [start]
    if not word_dict.is_valid_word(start) or not word_dict.is_valid_word(target):
        return None

    visited = {start}
    queue = deque([[start]])

    while queue:
        path = queue.popleft()
        current = path[-1]

        for neighbor in word_dict.get_neighbors(current):
            if neighbor == target:
                return path + [target]
            if neighbor not in visited:
                visited.add(neighbor)
                queue.append(path + [neighbor])

    return None


# Request / Response Schemas
class RandomPuzzleRequest(BaseModel):
    difficulty: Optional[str] = "medium"
    theme: Optional[str] = None


class ValidateMoveRequest(BaseModel):
    current_word: str
    next_word: str
    target_word: Optional[str] = None


class HintRequest(BaseModel):
    current_word: str
    target_word: str


class SolveRequest(BaseModel):
    start_word: str
    target_word: str


@app.get("/api/status")
def get_status():
    """Health check and dictionary overview"""
    return {
        "status": "online",
        "total_words": len(word_dict.get_word_list()),
        "available_themes": get_available_themes(),
        "difficulties": ["easy", "medium", "hard"],
    }


@app.get("/api/themes")
def get_themes():
    """Get metadata for all available themes"""
    theme_info = []
    icons = {
        "animals": "🐾",
        "colors": "🎨",
        "food": "🍕",
        "common": "📚",
        "nature": "🌿",
    }
    for theme in get_available_themes():
        words = get_theme_words(theme)
        theme_info.append({
            "id": theme,
            "name": theme.capitalize(),
            "icon": icons.get(theme, "✨"),
            "word_count": len(words),
            "sample_words": words[:6],
        })
    return {"themes": theme_info}


@app.get("/api/games")
def get_games():
    """Get pre-defined curated puzzles for all difficulties"""
    return {
        "easy": [{"start": g[0].upper(), "target": g[1].upper()} for g in EASY_GAMES],
        "medium": [{"start": g[0].upper(), "target": g[1].upper()} for g in MEDIUM_GAMES],
        "hard": [{"start": g[0].upper(), "target": g[1].upper()} for g in HARD_GAMES],
    }


@app.post("/api/puzzle/random")
def create_random_puzzle(req: RandomPuzzleRequest):
    """Generate a guaranteed solvable random puzzle"""
    diff = req.difficulty.lower() if req.difficulty else "medium"
    theme = req.theme.lower() if req.theme and req.theme != "all" else None

    start, target, est_steps = word_dict.generate_random_puzzle(difficulty=diff, theme=theme)

    if not start or not target:
        # Fallback if generation failed
        games = get_games_by_difficulty(diff)
        if games:
            import random
            start, target = random.choice(games)
            path = find_shortest_path_bfs(start, target)
            est_steps = (len(path) - 1) if path else 4
        else:
            raise HTTPException(status_code=500, detail="Could not generate puzzle")

    optimal_path = find_shortest_path_bfs(start, target)
    actual_steps = len(optimal_path) - 1 if optimal_path else est_steps

    return {
        "start_word": start.upper(),
        "target_word": target.upper(),
        "estimated_steps": actual_steps,
        "difficulty": diff,
        "theme": theme,
        "solvable": True,
    }


@app.post("/api/validate")
def validate_move(req: ValidateMoveRequest):
    """Validate a single word transition"""
    curr = req.current_word.lower().strip()
    nxt = req.next_word.lower().strip()

    if len(nxt) != 4:
        return {"is_valid": False, "error": "Word must be exactly 4 letters."}

    if not re.fullmatch(r"[a-z]+", nxt):
        return {"is_valid": False, "error": "Use letters A-Z only."}

    if not word_dict.is_valid_word(nxt):
        return {"is_valid": False, "error": f"'{nxt.upper()}' is not in the dictionary."}

    if not word_dict._one_letter_difference(curr, nxt):
        return {"is_valid": False, "error": "Must change exactly one letter."}

    # Identify which index was modified
    diff_index = -1
    for i in range(4):
        if curr[i] != nxt[i]:
            diff_index = i
            break

    is_target = False
    if req.target_word:
        is_target = (nxt == req.target_word.lower().strip())

    return {
        "is_valid": True,
        "error": None,
        "word": nxt.upper(),
        "diff_index": diff_index,
        "is_target": is_target,
    }


@app.post("/api/hint")
def get_hint(req: HintRequest):
    """Get smart hints for the current word towards the target"""
    curr = req.current_word.lower().strip()
    target = req.target_word.lower().strip()

    similar_words = [w.upper() for w in word_dict.find_similar_words(curr, max_results=12)]
    optimal_path = find_shortest_path_bfs(curr, target)

    next_best_word = None
    remaining_distance = None
    letter_change_hint = None

    if optimal_path and len(optimal_path) > 1:
        next_step = optimal_path[1]
        next_best_word = next_step.upper()
        remaining_distance = len(optimal_path) - 1

        # Calculate which position changes
        for i in range(4):
            if curr[i] != next_step[i]:
                letter_change_hint = f"Change letter #{i+1} ('{curr[i].upper()}' → '{next_step[i].upper()}')"
                break

    return {
        "similar_words": similar_words,
        "next_best_word": next_best_word,
        "remaining_steps": remaining_distance,
        "letter_hint": letter_change_hint,
    }


@app.post("/api/solve")
def solve_puzzle(req: SolveRequest):
    """Compute the optimal shortest path for any start and target word"""
    path = find_shortest_path_bfs(req.start_word, req.target_word)
    if not path:
        return {
            "solvable": False,
            "message": "No valid ladder found between these words.",
            "path": [],
            "steps": 0,
        }
    return {
        "solvable": True,
        "path": [w.upper() for w in path],
        "steps": len(path) - 1,
    }


@app.get("/api/words/all")
def get_all_words():
    """Return all valid words in the dictionary"""
    return {
        "words": [w.upper() for w in word_dict.get_word_list()],
        "count": len(word_dict.get_word_list()),
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("api_server:app", host="127.0.0.1", port=8000, reload=True)
