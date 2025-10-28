const questionEl = document.getElementById('question');
const optionsEl = document.getElementById('options');
const scoreEl = document.getElementById('score');
const quizContainer = document.getElementById('quiz-container');
const difficultyButtons = document.getElementById('difficulty-buttons');
const timerEl = document.getElementById('timer');
const levelNameEl = document.getElementById('level-name');

let questions = [];
let currentQuestionIndex = 0;
let score = 0;
let timeLeft = 15;
let timerInterval;
let levels = ['easy', 'medium', 'hard'];
let currentLevelIndex = 0;
const QUESTIONS_PER_LEVEL = 10;

// Start quiz at selected level
function startQuiz(level) {
  currentLevelIndex = levels.indexOf(level);
  currentQuestionIndex = 0;
  score = 0;
  scoreEl.textContent = `Score: ${score}`;
  difficultyButtons.style.display = 'none';
  quizContainer.style.display = 'block';
  fetchQuestions(levels[currentLevelIndex]);
}

// Fetch questions from backend
async function fetchQuestions(difficulty) {
  try {
    const res = await fetch('http://localhost:5000/api/questions');
    if (!res.ok) throw new Error(`Server error: ${res.status}`);
    const data = await res.json();

    // Filter by difficulty and pick random QUESTIONS_PER_LEVEL
    const filtered = data.filter(q => q.difficulty?.toLowerCase() === difficulty);
    questions = shuffleArray(filtered).slice(0, QUESTIONS_PER_LEVEL);

    if (questions.length === 0) {
      questionEl.textContent = `No ${difficulty} questions found in database.`;
      optionsEl.innerHTML = '';
      return;
    }

    showQuestion();
  } catch (err) {
    questionEl.textContent = '⚠️ Failed to load questions. Check your backend connection.';
    console.error('❌ Fetch error:', err);
  }
}

// Shuffle helper
function shuffleArray(array) {
  return array.sort(() => Math.random() - 0.5);
}

// Show question + timer
function showQuestion() {
  if (currentQuestionIndex >= questions.length) {
    if (currentLevelIndex >= levels.length - 1) {
      clearInterval(timerInterval);
      saveScore();
      return;
    } else {
      showLevelCompleteMessage();
      return;
    }
  }

  const current = questions[currentQuestionIndex];
  questionEl.textContent = current.questionText;
  optionsEl.innerHTML = '';
  timeLeft = 15;
  timerEl.textContent = `Time left: ${timeLeft}s`;
  levelNameEl.textContent = `Level: ${levels[currentLevelIndex].toUpperCase()}`;

  clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    timeLeft--;
    timerEl.textContent = `Time left: ${timeLeft}s`;
    if (timeLeft <= 0) {
      clearInterval(timerInterval);
      currentQuestionIndex++;
      showQuestion();
    }
  }, 1000);

  current.options.forEach(option => {
    const btn = document.createElement('button');
    btn.textContent = option;
    btn.classList.add('option-btn');
    btn.addEventListener('click', () => checkAnswer(option));
    optionsEl.appendChild(btn);
  });
}

// Level completed message + progress bar
function showLevelCompleteMessage() {
  quizContainer.innerHTML = `
    <h2>Level ${levels[currentLevelIndex].toUpperCase()} Completed!</h2>
    <p>Your current score: ${score}</p>
    <div class="progress-container">
      <div class="progress-bar" style="width: 0%;"></div>
    </div>
    <p>Next level will start shortly...</p>
  `;

  const progressBar = document.querySelector('.progress-bar');
  let width = 0;
  const interval = setInterval(() => {
    width += 1;
    progressBar.style.width = width + '%';
    if (width >= 100) clearInterval(interval);
  }, 30);

  setTimeout(() => {
    currentLevelIndex++; // increment after delay
    currentQuestionIndex = 0;
    fetchQuestions(levels[currentLevelIndex]);
  }, 3000);
}

// Check answer
function checkAnswer(selected) {
  const current = questions[currentQuestionIndex];
  if (selected === current.correctAnswer) {
    score++;
    scoreEl.textContent = `Score: ${score}`;
    saveScoreTemp();
  }
  currentQuestionIndex++;
  showQuestion();
}

// Save temporary leaderboard
function saveScoreTemp() {
  let leaderboard = JSON.parse(localStorage.getItem('leaderboard')) || [];
  leaderboard.push({ score, date: new Date().toLocaleString() });
  leaderboard.sort((a, b) => b.score - a.score);
  leaderboard = leaderboard.slice(0, 5);
  localStorage.setItem('leaderboard', JSON.stringify(leaderboard));
  updateLeaderboard();
}

// Save final score
function saveScore() {
  let leaderboard = JSON.parse(localStorage.getItem('leaderboard')) || [];
  leaderboard.push({ score, date: new Date().toLocaleString() });
  leaderboard.sort((a, b) => b.score - a.score);
  leaderboard = leaderboard.slice(0, 5);
  localStorage.setItem('leaderboard', JSON.stringify(leaderboard));
  showLeaderboard();
}

// Show leaderboard
function showLeaderboard() {
  const lb = JSON.parse(localStorage.getItem('leaderboard')) || [];
  let html = '<h2>Leaderboard</h2><ol>';
  lb.forEach(entry => {
    html += `<li>${entry.score} - ${entry.date}</li>`;
  });
  html += '</ol>';
  quizContainer.innerHTML = html;

  const restartBtn = document.createElement('button');
  restartBtn.textContent = 'Restart Quiz';
  restartBtn.addEventListener('click', () => {
    difficultyButtons.style.display = 'block';
    quizContainer.style.display = 'none';
  });
  quizContainer.appendChild(restartBtn);
}

// Update leaderboard
function updateLeaderboard() {
  const lbList = document.getElementById('leaderboard-list');
  if (!lbList) return;
  const lb = JSON.parse(localStorage.getItem('leaderboard')) || [];
  lbList.innerHTML = '';
  lb.forEach(entry => {
    const li = document.createElement('li');
    li.textContent = `${entry.score} - ${entry.date}`;
    lbList.appendChild(li);
  });
}

window.onload = () => {
  updateLeaderboard();
};
