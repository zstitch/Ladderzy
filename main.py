"""
Word Ladder Game - Main File
"""

import re
from dictionary import WordDictionary
from games import get_games_by_difficulty

MAX_MOVES = 10

class WordLadderGame:
    def __init__(self):
        """Initialize the game with dictionary"""
        self.dictionary = WordDictionary()
    
    def show_main_menu(self):
        """Display main menu"""
        print("\n" + "="*50)
        print("WORD LADDER GAME")
        print("="*50)
        print("\nSelect Game Mode:")
        print("1. Random Puzzle (Recommended)")
        print("2. Pre-defined Puzzles")
        print("3. Quit Game")
        
        while True:
            choice = input("\nEnter choice (1-3): ").strip()
            if choice in ["1", "2", "3"]:
                return choice
            print("Please enter 1, 2, or 3.")
    
    def show_difficulty_menu(self):
        """Display difficulty selection menu"""
        print("\n" + "-"*50)
        print("Select Difficulty Level:")
        print("1. Easy (3-4 steps)")
        print("2. Medium (4-6 steps)")
        print("3. Hard (6-8 steps)")
        
        while True:
            choice = input("\nEnter difficulty (1-3): ").strip()
            if choice in ["1", "2", "3"]:
                difficulties = {"1": "easy", "2": "medium", "3": "hard"}
                return difficulties[choice]
            print("Please enter 1, 2, or 3.")
    
    def show_theme_menu(self):
        """Display theme selection menu"""
        themes = self.dictionary.get_available_themes()
        
        print("\n" + "-"*50)
        print("Select Theme (Optional):")
        print("0. No Theme (All Words)")
        
        for i, theme in enumerate(themes, 1):
            print(f"{i}. {theme.capitalize()}")
        
        while True:
            try:
                choice = int(input(f"\nEnter choice (0-{len(themes)}): ").strip())
                if choice == 0:
                    return None
                elif 1 <= choice <= len(themes):
                    return themes[choice - 1]
            except ValueError:
                pass
            print(f"Please enter a number between 0 and {len(themes)}.")
    
    def select_game(self, difficulty):
        """Let player select a game from the list"""
        games = get_games_by_difficulty(difficulty)
        
        print(f"\n{difficulty.upper()} MODE - Available Games:")
        print("-"*40)
        
        for i, (start, target) in enumerate(games, 1):
            print(f"{i:2}. {start} -> {target}")
        
        while True:
            try:
                choice = int(input(f"\nSelect game (1-{len(games)}): "))
                if 1 <= choice <= len(games):
                    return games[choice - 1]
            except ValueError:
                pass
            print(f"Please enter a number between 1 and {len(games)}.")
    
    def play_round(self, start_word, target_word, estimated_steps=None):
        """Play a single game round"""
        current_word = start_word
        moves_left = MAX_MOVES
        path = [start_word]
        move_number = 0
        
        print("\n" + "="*50)
        print(f"START WORD : {start_word.upper()}")
        print(f"TARGET WORD: {target_word.upper()}")
        if estimated_steps:
            print(f"DIFFICULTY : ~{estimated_steps} steps optimal")
        print(f"MOVES LEFT : {moves_left}")
        print("="*50)
        
        while moves_left > 0:
            move_number += 1
            print(f"\n--- Move #{move_number} ---")
            print(f"Current: {current_word}")
            print(f"Target: {target_word}")
            print(f"Moves remaining: {moves_left}")
            
            if len(path) > 1:
                print(f"Your path: {' -> '.join(path)}")
            
            user_input = input("\nEnter next word (or 'hint'/'quit'): ").lower().strip()
            
            if user_input == "quit":
                print("Game quit by player.")
                return False, path
            
            if user_input == "hint":
                self.show_hint(current_word, target_word)
                move_number -= 1  # Hint doesn't count as a move
                continue
            
            # Validate the input
            is_valid, error_msg = self.validate_input(user_input, current_word)
            if not is_valid:
                print(f"Invalid: {error_msg}")
                print(f"Moves remain: {moves_left} (no change)")
                move_number -= 1  # Invalid input doesn't count as a move
                continue
            
            # Valid move - count it
            current_word = user_input
            path.append(current_word)
            moves_left -= 1
            
            print(f"Valid move: {current_word}")
            print(f"Moves left: {moves_left}")
            
            if current_word == target_word:
                return True, path
            
            # Warn when few moves left
            if moves_left == 1:
                print("Warning: Last move left!")
            elif moves_left <= 3:
                print(f"Warning: Only {moves_left} moves left!")
        
        return False, path
    
    def validate_input(self, user_word, current_word):
        """Validate player's word input
        Returns: (is_valid, error_message)
        """
        if len(user_word) != 4:
            return False, "Word must be 4 letters."
        
        if not re.fullmatch(r'[a-z]+', user_word):
            return False, "Use only English letters (a-z)."
        
        if not self.dictionary.is_valid_word(user_word):
            return False, f"'{user_word}' is not in English dictionary."
        
        if not self.one_letter_difference(current_word, user_word):
            return False, "Change exactly one letter."
        
        return True, ""
    
    def one_letter_difference(self, word1, word2):
        """Check if two words differ by one letter"""
        if len(word1) != len(word2):
            return False
        diff_count = 0
        for i in range(len(word1)):
            if word1[i] != word2[i]:
                diff_count += 1
        return diff_count == 1
    
    def show_hint(self, current_word, target_word):
        """Show hints to player"""
        print(f"\nHint: Try to change one letter to get closer to '{target_word}'")
        
        similar_words = self.dictionary.find_similar_words(current_word, 8)
        if similar_words:
            print(f"Possible moves from '{current_word}': {', '.join(similar_words)}")
        else:
            print(f"No valid moves found from '{current_word}'")
    
    def show_victory(self, path, estimated_steps=None):
        """Display victory message"""
        moves_used = len(path) - 1
        print("\n" + "="*50)
        print("🎉 CONGRATULATIONS! YOU WIN! 🎉")
        print("="*50)
        print(f"You reached the target in {moves_used} moves.")
        if estimated_steps:
            if moves_used <= estimated_steps:
                print(f"⭐ Excellent! Optimal or better than {estimated_steps} steps!")
            else:
                print(f"Good job! (Optimal: ~{estimated_steps} steps)")
        print(f"Your path: {' -> '.join(path)}")
        print("="*50)
    
    def show_defeat(self, target_word, path):
        """Display defeat message"""
        print("\n" + "="*50)
        print("GAME OVER - NO MOVES LEFT")
        print("="*50)
        print(f"The target was: {target_word}")
        print(f"Your progress: {' -> '.join(path)}")
        print("="*50)
    
    def run(self):
        """Main game loop"""
        print("\n" + "="*50)
        print("   WELCOME TO WORD LADDER GAME")
        print("="*50)
        print("\nRules:")
        print("• Change exactly one letter per move")
        print("• All words must be valid 4-letter English words")
        print("• You have 10 moves to reach the target")
        print("• Invalid inputs don't count as moves")
        print("• Type 'hint' for suggestions, 'quit' to exit")
        
        while True:
            choice = self.show_main_menu()
            
            if choice == "3":
                print("\n" + "="*50)
                print("Thanks for playing Word Ladder!")
                print("="*50)
                break
            
            difficulty = self.show_difficulty_menu()
            print(f"\n✓ Selected: {difficulty.upper()} mode")
            
            if choice == "1":
                theme = self.show_theme_menu()
                if theme:
                    print(f"✓ Theme: {theme.capitalize()}")
                
                print("\nGenerating random puzzle...")
                start_word, target_word, estimated_steps = self.dictionary.generate_random_puzzle(difficulty, theme)
                
                if not start_word:
                    print("Failed to generate puzzle. Please try again.")
                    continue
                
                theme_info = f" ({theme})" if theme else ""
                print(f"✓ Puzzle generated{theme_info}! Estimated difficulty: {estimated_steps} steps")
                won, path = self.play_round(start_word, target_word, estimated_steps)
                
                if won:
                    self.show_victory(path, estimated_steps)
                else:
                    self.show_defeat(target_word, path)
            
            else:
                start_word, target_word = self.select_game(difficulty)
                won, path = self.play_round(start_word, target_word)
                
                if won:
                    self.show_victory(path)
                else:
                    self.show_defeat(target_word, path)
            
            # Only ask to play again if game wasn't quit
            if won or not won:
                again = input("\nPlay again? (yes/no): ").lower().strip()
                if again not in ["yes", "y"]:
                    print("\n" + "="*50)
                    print("Thanks for playing Word Ladder!")
                    print("="*50)
                    break

if __name__ == "__main__":
    game = WordLadderGame()
    game.run()