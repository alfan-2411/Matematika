let score = 0;
let lives = 3;
let correctAnswer = 0;
let currentExplanation = "";
let answerSuffix = "";
let isCurrencyQuestion = false;
let timeLeft = 15;
let totalTime = 15;
let timerInterval;
let currentLevel = "easy";
let isMuted = false;

const levelConfig = {
  easy: { maxNum: 15, time: 20, points: 10 },
  medium: { maxNum: 35, time: 15, points: 20 },
  hard: { maxNum: 75, time: 12, points: 30 }
};

let highScores = JSON.parse(localStorage.getItem("mathStoryHighScores")) || {
  easy: 0,
  medium: 0,
  hard: 0
};

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playSound(type) {
  if (isMuted) return;
  if (audioCtx.state === "suspended") audioCtx.resume();

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);

  const now = audioCtx.currentTime;

  if (type === "correct") {
    osc.type = "sine";
    osc.frequency.setValueAtTime(523.25, now);
    osc.frequency.setValueAtTime(659.25, now + 0.1);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
    osc.start(now);
    osc.stop(now + 0.25);
  } else if (type === "wrong") {
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.linearRampToValueAtTime(120, now + 0.3);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
    osc.start(now);
    osc.stop(now + 0.3);
  } else if (type === "tick") {
    osc.type = "triangle";
    osc.frequency.setValueAtTime(800, now);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.start(now);
    osc.stop(now + 0.05);
  }
}

const mainCardEl = document.getElementById("main-card");
const startScreenEl = document.getElementById("start-screen");
const gameScreenEl = document.getElementById("game-screen");
const gameOverEl = document.getElementById("game-over");
const livesEl = document.getElementById("lives");
const timerEl = document.getElementById("timer");
const timerBarEl = document.getElementById("timer-bar");
const scoreEl = document.getElementById("score");
const categoryBadgeEl = document.getElementById("category-badge");
const questionEl = document.getElementById("question");
const optionsEl = document.getElementById("options");
const feedbackBoxEl = document.getElementById("feedback-box");
const feedbackEl = document.getElementById("feedback");
const explanationEl = document.getElementById("explanation");
const nextBtn = document.getElementById("nextBtn");

function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function formatValue(val) {
  if (isCurrencyQuestion) return "Rp" + val.toLocaleString("id-ID");
  return answerSuffix ? val + " " + answerSuffix : String(val);
}

function triggerShake() {
  mainCardEl.classList.remove("shake");
  void mainCardEl.offsetWidth;
  mainCardEl.classList.add("shake");
}

function updateHighScoreUI() {
  document.getElementById("hs-easy").textContent = highScores.easy;
  document.getElementById("hs-medium").textContent = highScores.medium;
  document.getElementById("hs-hard").textContent = highScores.hard;
}

function updateLivesDisplay() {
  livesEl.textContent = lives > 0 ? "❤️".repeat(lives) : "💔";
}

function highlightOptions(selectedVal) {
  optionsEl.querySelectorAll("button").forEach((btn) => {
    btn.disabled = true;
    const btnVal = Number(btn.dataset.val);
    if (btnVal === correctAnswer) {
      btn.classList.add("opt-correct");
    } else if (btnVal === selectedVal) {
      btn.classList.add("opt-wrong");
    }
  });
}

function startGame(level) {
  currentLevel = level;
  score = 0;
  lives = 3;
  scoreEl.textContent = score;
  updateLivesDisplay();

  startScreenEl.classList.add("hidden");
  gameOverEl.classList.add("hidden");
  gameScreenEl.classList.remove("hidden");
  generateStoryQuestion();
}

function handleMistake(statusMessage, selectedVal = null) {
  playSound("wrong");
  triggerShake();
  lives--;
  updateLivesDisplay();
  highlightOptions(selectedVal);

  feedbackBoxEl.classList.remove("hidden");
  feedbackEl.textContent = statusMessage;
  explanationEl.textContent = "Cara hitung: " + currentExplanation;
  explanationEl.classList.remove("hidden");
  nextBtn.classList.remove("hidden");
  nextBtn.textContent = lives <= 0 ? "Lihat Hasil Akhir ➔" : "Soal Berikutnya ➔";
}

function startTimer() {
  clearInterval(timerInterval);
  totalTime = levelConfig[currentLevel].time;
  timeLeft = totalTime;
  timerEl.textContent = timeLeft;

  timerBarEl.style.transition = "none";
  timerBarEl.style.width = "100%";
  timerBarEl.className = "timer-fill";
  void timerBarEl.offsetWidth;
  timerBarEl.style.transition = "width 1s linear, background-color 0.3s";

  timerInterval = setInterval(() => {
    timeLeft--;
    timerEl.textContent = timeLeft;

    const pct = (timeLeft / totalTime) * 100;
    timerBarEl.style.width = pct + "%";

    if (pct <= 30) {
      timerBarEl.className = "timer-fill danger";
      playSound("tick");
    } else if (pct <= 60) {
      timerBarEl.className = "timer-fill warning";
    }

    if (timeLeft <= 0) {
      clearInterval(timerInterval);
      handleMistake("Waktu habis! Jawaban benar: " + formatValue(correctAnswer) + ".");
    }
  }, 1000);
}

function generateStoryQuestion() {
  feedbackBoxEl.classList.add("hidden");
  explanationEl.classList.add("hidden");
  nextBtn.classList.add("hidden");

  isCurrencyQuestion = false;
  answerSuffix = "";

  const type = rand(1, 6);
  let text = "";

  if (type === 1) {
    categoryBadgeEl.textContent = "Uang & Kembalian";
    isCurrencyQuestion = true;
    const harga = rand(4, currentLevel === "easy" ? 15 : 40) * 1000;
    const bayar = harga + rand(1, currentLevel === "easy" ? 5 : 15) * 1000;
    correctAnswer = bayar - harga;
    text = "Rani membeli buku seharga " + formatValue(harga) + ". Ia membayar dengan uang " + formatValue(bayar) + ". Berapa uang kembalian Rani?";
    currentExplanation = formatValue(bayar) + " - " + formatValue(harga) + " = " + formatValue(correctAnswer);
  } else if (type === 2) {
    categoryBadgeEl.textContent = "Belanja Satuan";
    isCurrencyQuestion = true;
    const jumlah = rand(2, currentLevel === "easy" ? 5 : 9);
    const satuan = rand(2, currentLevel === "easy" ? 6 : 12) * 1000;
    correctAnswer = jumlah * satuan;
    text = "Dina membeli " + jumlah + " bungkus roti dengan harga " + formatValue(satuan) + " per bungkus. Berapa total yang harus dibayar Dina?";
    currentExplanation = jumlah + " × " + formatValue(satuan) + " = " + formatValue(correctAnswer);
  } else if (type === 3) {
    categoryBadgeEl.textContent = "Pembagian Rata";
    isCurrencyQuestion = true;
    const orang = rand(2, currentLevel === "easy" ? 5 : 8);
    const perOrang = rand(3, currentLevel === "easy" ? 10 : 20) * 1000;
    const total = orang * perOrang;
    correctAnswer = perOrang;
    text = "Sebanyak " + orang + " sahabat patungan sama rata untuk membeli kado seharga " + formatValue(total) + ". Berapa uang yang harus dibayar tiap orang?";
    currentExplanation = formatValue(total) + " ÷ " + orang + " orang = " + formatValue(correctAnswer);
  } else if (type === 4) {
    categoryBadgeEl.textContent = "Diskon Belanja";
    isCurrencyQuestion = true;
    const diskonPersen = currentLevel === "easy" ? 10 : [10, 20, 25, 50][rand(0, 3)];
    const hargaAwal = rand(2, 10) * 20000;
    const potongan = (diskonPersen / 100) * hargaAwal;
    correctAnswer = hargaAwal - potongan;
    text = "Sebuah tas berharga " + formatValue(hargaAwal) + " mendapat diskon " + diskonPersen + "%. Berapa harga tas setelah diskon?";
    currentExplanation = "Diskon = " + diskonPersen + "% × " + formatValue(hargaAwal) + " = " + formatValue(potongan) + ". Harga akhir = " + formatValue(hargaAwal) + " - " + formatValue(potongan) + " = " + formatValue(correctAnswer);
  } else if (type === 5) {
    categoryBadgeEl.textContent = "Satuan Waktu";
    answerSuffix = "menit";
    const jam = rand(1, currentLevel === "easy" ? 3 : 6);
    const menit = [15, 20, 30, 45][rand(0, 3)];
    correctAnswer = jam * 60 + menit;
    text = "Perjalanan kereta dari kota A ke kota B memakan waktu " + jam + " jam " + menit + " menit. Berapa menit total lama perjalanan tersebut?";
    currentExplanation = "(" + jam + " jam × 60 menit) + " + menit + " menit = " + (jam * 60) + " + " + menit + " = " + correctAnswer + " menit";
  } else {
    categoryBadgeEl.textContent = "Pecahan Sederhana";
    answerSuffix = "kue";
    const penyebut = [2, 4, 5][rand(0, 2)];
    const totalKue = penyebut * rand(3, currentLevel === "easy" ? 6 : 12);
    correctAnswer = totalKue / penyebut;
    text = "Ibu membuat " + totalKue + " potong kue. Sebanyak 1/" + penyebut + " bagian diberikan kepada nenek. Berapa potong kue yang diterima nenek?";
    currentExplanation = "1/" + penyebut + " × " + totalKue + " = " + totalKue + " ÷ " + penyebut + " = " + correctAnswer + " kue";
  }

  questionEl.textContent = text;
  renderOptions(correctAnswer);
  startTimer();
}

function renderOptions(answer) {
  const choices = new Set([answer]);
  const step = isCurrencyQuestion ? 1000 : answerSuffix === "menit" ? 10 : 1;

  while (choices.size < 4) {
    const offset = rand(-5, 5) * step;
    const wrong = answer + offset;
    if (wrong > 0 && wrong !== answer) choices.add(wrong);
  }

  optionsEl.innerHTML = "";
  Array.from(choices)
    .sort(() => Math.random() - 0.5)
    .forEach((opt) => {
      const btn = document.createElement("button");
      btn.dataset.val = opt;
      btn.textContent = formatValue(opt);
      btn.addEventListener("click", () => checkAnswer(opt));
      optionsEl.appendChild(btn);
    });
}

function checkAnswer(selected) {
  clearInterval(timerInterval);
  const pts = levelConfig[currentLevel].points;

  if (selected === correctAnswer) {
    playSound("correct");

    highlightOptions(selected);
score += pts;
scoreEl.textContent = score;
feedbackBoxEl.classList.remove("hidden");
feedbackEl.textContent = "Benar! +" + pts + " poin";
setTimeout(generateStoryQuestion, 750);
} else {
handleMistake("Kurang tepat! Jawaban benar: " + formatValue(correctAnswer) + ".", selected);
}
}
nextBtn.addEventListener("click", () => {
if (lives <= 0) {
endGame();
} else {
generateStoryQuestion();
}
});
function endGame() {
clearInterval(timerInterval);
gameScreenEl.classList.add("hidden");
gameOverEl.classList.remove("hidden");
document.getElementById("final-score").textContent = score;
const badgeEl = document.getElementById("new-record-badge");
if (score > highScores[currentLevel]) {
highScores[currentLevel] = score;
localStorage.setItem("mathStoryHighScores", JSON.stringify(highScores));
badgeEl.classList.remove("hidden");
} else {
badgeEl.classList.add("hidden");
}
document.getElementById("level-high-score").textContent = highScores[currentLevel];
updateHighScoreUI();
}
document.getElementById("muteBtn").addEventListener("click", (e) => {
isMuted = !isMuted;
e.target.textContent = isMuted ? "🔇" : "🔊";
});
document.querySelectorAll(".lvl-btn").forEach((btn) => {
btn.addEventListener("click", () => startGame(btn.dataset.level));
});
document.getElementById("restartBtn").addEventListener("click", () => {
gameOverEl.classList.add("hidden");
startScreenEl.classList.remove("hidden");
});
updateHighScoreUI();
