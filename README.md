# 2048 Smart Play

## Project Overview
2048 Smart Play is an interactive number puzzle game developed using HTML, CSS, and JavaScript. The objective is to combine tiles with the same numbers until a tile reaches 2048. The project also includes intelligent gameplay features that help players understand and improve their strategies.

## Main Features
- **Welcome Introduction:** Displays instructions when the game is opened for the first time.
- **Main Menu:** Provides access to New Game, Continue, Settings, and the introduction.
- **Player Profile:** Allows players to enter and save their names.
- **Theme Settings:** Supports Light Mode, Dark Mode, and System Default.
- **Difficulty Levels:** Easy, Medium, and Hard.
- **Undo:** Allows players to reverse their previous move.
- **Smart Hint:** Suggests a useful move to the player.
- **Smart Play:** Uses an algorithm to evaluate possible moves and select a promising strategy.
- **Autoplay:** Allows the game to make moves automatically.
- **Pause and Resume:** Players can pause and continue their games.
- **Game Saving:** Saves game progress and settings using browser local storage.
- **Responsive Design:** Supports both desktop and mobile devices.
- **How to Play:** Provides instructions and explains the Smart Hint and Smart Play time limits.

## Data Structures and Algorithms (DSA) Implementation

1. **Two-Dimensional Arrays:** The game board is represented using a 4 × 4 array. Each position stores a tile value, making it easier to access and update tiles during gameplay.

2. **Stack:** The game uses a history structure to store the previous game state. This supports the Undo feature by allowing the player to return to the previous board arrangement.

3. **Searching:** Searching is used to identify empty cells on the board and check available moves. It also helps determine when no valid moves remain.

4. **Algorithms:** Directional movement algorithms handle tile movement, combination, and score updates. The Smart Play feature uses an Expectimax search algorithm to evaluate possible future moves.

5. **Heuristics:** Smart Play evaluates board conditions such as the number of empty cells, tile smoothness, monotonicity, and the highest tile to select a promising move.

## Technologies Used
- HTML – Page structure.
- CSS – Styling and responsive layout.
- JavaScript – Game logic, algorithms, and interactivity.
- Local Storage – Saving player preferences and game progress.

## How to Run
1. Download or clone the project.
2. Open the project folder.
3. Open `index.html` in a web browser.
4. Start playing. Have fun!

## Conclusion
2048 Smart Play demonstrates how data structures and algorithms can be applied in a practical software project. It combines an interactive puzzle game with intelligent decision-making features to provide a more engaging gaming experience.