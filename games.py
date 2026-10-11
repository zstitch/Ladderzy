"""
Pre-defined game sets for Word Ladder
Each set contains (start_word, target_word) pairs
"""

EASY_GAMES = [
    ("cold", "warm"),
    ("gold", "lead"),
    ("moon", "lean"),
    ("clip", "slam"),
    ("dope", "hope"),
    ("like", "lake"),
    ("seat", "heat"),
    ("love", "dove"),
    ("dark", "bark"),
    ("task", "mask"),
]

MEDIUM_GAMES = [
    ("cold", "warm"),
    ("gold", "mind"),
    ("moon", "bean"),
    ("clip", "flap"),
    ("dope", "pipe"),
    ("like", "wine"),
    ("seat", "neat"),
    ("love", "hate"),
    ("dark", "hand"),
    ("task", "clap"),
]

HARD_GAMES = [
    ("cold", "sand"),
    ("gold", "wind"),
    ("moon", "fail"),
    ("clip", "chat"),
    ("dope", "game"),
    ("like", "mate"),
    ("seat", "deed"),
    ("love", "hate"),
    ("dark", "hand"),
    ("task", "clap"),
]

def get_games_by_difficulty(level):
    """Get game list based on difficulty level"""
    if level == "easy":
        return EASY_GAMES
    elif level == "medium":
        return MEDIUM_GAMES
    elif level == "hard":
        return HARD_GAMES
    else:
        return EASY_GAMES  # default