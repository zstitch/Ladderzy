"""
English word dictionary for Word Ladder game
Uses curated list of common English words (no external dependencies)
"""

from collections import deque
import random
from themes import get_theme_words, get_available_themes
from common_words import COMMON_FOUR_LETTER_WORDS

class WordDictionary:
    def __init__(self):
        """Initialize the dictionary with English words"""
        self.word_list = sorted(list(COMMON_FOUR_LETTER_WORDS))
        print(f"Dictionary loaded: {len(self.word_list)} common four-letter words")
    
    
    def is_valid_word(self, word):
        """Check if a word exists in the dictionary"""
        return word.lower() in self.word_list
    
    def get_word_list(self):
        """Get the complete word list"""
        return self.word_list
    
    def find_similar_words(self, word, max_results=10):
        """Find words that differ by one letter from given word"""
        similar = []
        for w in self.word_list:
            if self._one_letter_difference(word, w):
                similar.append(w)
                if len(similar) >= max_results:
                    break
        return similar
    
    def _one_letter_difference(self, word1, word2):
        """Check if two words differ by exactly one letter"""
        if len(word1) != len(word2):
            return False
        diff_count = 0
        for i in range(len(word1)):
            if word1[i] != word2[i]:
                diff_count += 1
        return diff_count == 1
    
    def get_neighbors(self, word):
        """Get all valid words that differ by one letter"""
        neighbors = []
        for w in self.word_list:
            if self._one_letter_difference(word, w):
                neighbors.append(w)
        return neighbors
    
    def find_reachable_words(self, start_word, min_distance=3, max_distance=8):
        """Find words reachable from start_word within distance range using BFS"""
        if start_word not in self.word_list:
            return {}
        
        visited = {start_word: 0}
        queue = deque([start_word])
        reachable = {}
        
        while queue:
            current = queue.popleft()
            current_dist = visited[current]
            
            if current_dist >= max_distance:
                continue
            
            for neighbor in self.get_neighbors(current):
                if neighbor not in visited:
                    visited[neighbor] = current_dist + 1
                    queue.append(neighbor)
                    
                    if min_distance <= current_dist + 1 <= max_distance:
                        reachable[neighbor] = current_dist + 1
        
        return reachable
    
    def get_random_start_word(self):
        """Get a random word with good connectivity"""
        # Try to find a word with at least 3 neighbors for better puzzles
        max_attempts = 20
        for _ in range(max_attempts):
            word = random.choice(self.word_list)
            if len(self.get_neighbors(word)) >= 3:
                return word
        # Fallback to any random word
        return random.choice(self.word_list)
    
    def generate_random_puzzle(self, difficulty='medium', theme=None):
        """Generate a random word ladder puzzle
        Returns: (start_word, target_word, estimated_steps)
        """
        difficulty_ranges = {
            'easy': (3, 4),
            'medium': (4, 6),
            'hard': (6, 8)
        }
        
        min_dist, max_dist = difficulty_ranges.get(difficulty, (4, 6))
        
        # Get word pool based on theme
        if theme:
            theme_words = get_theme_words(theme)
            # Filter to only words in our dictionary
            word_pool = [w for w in theme_words if w in self.word_list]
            if len(word_pool) < 10:
                print(f"Warning: Theme '{theme}' has too few words. Using all words.")
                word_pool = self.word_list
        else:
            word_pool = self.word_list
        
        max_attempts = 50
        for _ in range(max_attempts):
            # Select start word from pool
            if theme:
                start_word = random.choice(word_pool)
            else:
                start_word = self.get_random_start_word()
            
            # Ensure start word is in pool
            if start_word not in word_pool:
                continue
            
            reachable = self.find_reachable_words(start_word, min_dist, max_dist)
            
            if reachable:
                # Filter targets to ensure they have good connectivity
                good_targets = [
                    word for word in reachable.keys()
                    if len(self.get_neighbors(word)) >= 2
                ]
                
                # If theme is specified, prefer themed targets
                if theme and word_pool:
                    themed_targets = [w for w in good_targets if w in word_pool]
                    if themed_targets:
                        good_targets = themed_targets
                
                if good_targets:
                    target_word = random.choice(good_targets)
                    estimated_steps = reachable[target_word]
                    return start_word, target_word, estimated_steps
        
        return None, None, 0
    
    def get_available_themes(self):
        """Get list of available themes"""
        return get_available_themes()