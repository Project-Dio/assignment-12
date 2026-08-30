export default class Quiz {
  constructor(
    category,
    difficulty = "easy",
    numberOfQuestions,
    playerName = "Player",
  ) {
    this.category = category;
    this.difficulty = difficulty;
    this.numberOfQuestions = numberOfQuestions;
    this.playerName = playerName;
    this.score = 0;
    this.questions = [];
    this.currentQuestionIndex = 0;
  }

  async getQuestions() {
    try {
      const response = await fetch(this.buildApiUrl());

      if (!response.ok) {
        throw new Error(`HTTP Error: ${response.status}`);
      }

      const data = await response.json();

      if (data.response_code !== 0) {
        throw new Error("Failed to get questions from the API");
      }

      this.questions = data.results;

      return this.questions;
    } catch (error) {
      console.error("Error fetching questions:", error);
      throw error;
    }
  }

  buildApiUrl() {
    const params = new URLSearchParams();

    params.append("amount", this.numberOfQuestions);

    if (this.category) {
      params.append("category", this.category);
    }

    if (this.difficulty) {
      params.append("difficulty", this.difficulty);
    }

    return `https://opentdb.com/api.php?${params.toString()}`;
  }

  incrementScore() {
    this.score++;
  }

  getCurrentQuestion() {
    if (this.currentQuestionIndex >= this.questions.length) {
      return null;
    }

    return this.questions[this.currentQuestionIndex];
  }

  nextQuestion() {
    this.currentQuestionIndex++;

    return this.getCurrentQuestion() !== null;
  }

  isComplete() {
    return this.currentQuestionIndex >= this.questions.length;
  }

  getScorePercentage() {
    if (this.numberOfQuestions === 0) {
      return 0;
    }

    return Math.round((this.score / this.numberOfQuestions) * 100);
  }

  saveHighScore() {
    const highScores = this.getHighScores();

    const newScore = {
      name: this.playerName,
      score: this.score,
      total: this.numberOfQuestions,
      percentage: this.getScorePercentage(),
      difficulty: this.difficulty,
      date: new Date().toISOString(),
    };

    highScores.push(newScore);

    // Highest percentage first
    highScores.sort((a, b) => b.percentage - a.percentage);

    // Keep only top 10
    const topScores = highScores.slice(0, 10);

    localStorage.setItem("quizHighScores", JSON.stringify(topScores));
  }

  getHighScores() {
    try {
      const savedScores = localStorage.getItem("quizHighScores");

      if (!savedScores) {
        return [];
      }

      const parsedScores = JSON.parse(savedScores);

      // Make sure we always return an array
      return Array.isArray(parsedScores) ? parsedScores : [];
    } catch (error) {
      console.error("Error loading high scores:", error);
      return [];
    }
  }

  isHighScore() {
    const highScores = this.getHighScores();
    const currentPercentage = this.getScorePercentage();

    // If there are fewer than 10 scores,
    // the current score automatically qualifies.
    if (highScores.length < 10) {
      return true;
    }

    // Make sure scores are sorted before checking
    highScores.sort((a, b) => b.percentage - a.percentage);

    const lowestScore = highScores[highScores.length - 1];

    return currentPercentage > lowestScore.percentage;
  }

  endQuiz() {
    const percentage = this.getScorePercentage();

    // Check BEFORE saving
    const isHigh = this.isHighScore();

    // Save only if it's a high score
    if (isHigh) {
      this.saveHighScore();
    }

    // Get updated leaderboard AFTER saving
    const highScoreArr = this.getHighScores();

    const leaderboardHTML = highScoreArr
      .map((score, index) => {
        return `
                    <li class="leaderboard-item">
                        <span class="leaderboard-rank">
                            #${index + 1}
                        </span>

                        <span class="leaderboard-name">
                            ${score.name}
                        </span>

                        <span class="leaderboard-score">
                            ${score.percentage}%
                        </span>
                    </li>
                `;
      })
      .join("");

    return `
            <div class="game-card results-card">

                <h2 class="results-title">
                    Quiz Complete!
                </h2>

                <p class="results-score-display">
                    ${this.score}/${this.numberOfQuestions}
                </p>

                <p class="results-percentage">
                    ${percentage}% Accuracy
                </p>

                ${
                  isHigh
                    ? `
                            <div class="new-record-badge">
                                <i class="fa-solid fa-star"></i>
                                New High Score!
                            </div>
                        `
                    : ""
                }

                <div class="leaderboard">

                    <h4 class="leaderboard-title">
                        <i class="fa-solid fa-trophy"></i>
                        Leaderboard
                    </h4>

                    <ul class="leaderboard-list">
                        ${leaderboardHTML}
                    </ul>

                </div>

                <div class="action-buttons">

                    <button class="btn-restart">
                        <i class="fa-solid fa-rotate-right"></i>
                        Play Again
                    </button>

                </div>

            </div>
        `;
  }
}
