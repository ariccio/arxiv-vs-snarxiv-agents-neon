(function () {
  "use strict";

  const STORAGE_KEYS = {
    theme: "snarxiv_agents_theme",
    bestStreak: "snarxiv_agents_best_streak",
    endlessScore: "snarxiv_agents_endless_score",
    endlessStreak: "snarxiv_agents_endless_streak"
  };

  const state = {
    mode: "10round", // "10round" | "endless"
    realPapers: [],
    realIndex: null,
    handFakes: [],
    realDeck: [],
    fakeDeck: [],
    usedGenFakes: new Set(),
    roundIndex: 0,
    totalRounds: 10,
    score: 0,
    streak: 0,
    bestStreak: Number(localStorage.getItem(STORAGE_KEYS.bestStreak) || 0),
    currentPair: null,
    answered: false,
    nextFakeGenerated: true
  };

  const els = {
    mode10: document.getElementById("mode-10"),
    modeEndless: document.getElementById("mode-endless"),
    themeToggle: document.getElementById("theme-toggle"),
    themeIcon: document.getElementById("theme-icon"),
    roundLabel: document.getElementById("round-label"),
    roundVal: document.getElementById("round-val"),
    scoreVal: document.getElementById("score-val"),
    streakVal: document.getElementById("streak-val"),
    bestStreakVal: document.getElementById("best-streak-val"),
    loadingPanel: document.getElementById("loading-panel"),
    errorPanel: document.getElementById("error-panel"),
    gameArea: document.getElementById("game-area"),
    cards: [document.getElementById("card-0"), document.getElementById("card-1")],
    titles: [document.getElementById("title-0"), document.getElementById("title-1")],
    tags: [document.getElementById("tag-0"), document.getElementById("tag-1")],
    revealPanel: document.getElementById("reveal-panel"),
    revealVerdict: document.getElementById("reveal-verdict"),
    revealFakeSource: document.getElementById("reveal-fake-source"),
    metaTitle: document.getElementById("meta-title"),
    metaAuthors: document.getElementById("meta-authors"),
    metaYear: document.getElementById("meta-year"),
    metaLink: document.getElementById("meta-link"),
    nextBtn: document.getElementById("next-btn"),
    summaryPanel: document.getElementById("summary-panel"),
    summaryScoreText: document.getElementById("summary-score-text"),
    summarySubText: document.getElementById("summary-sub-text"),
    shareBtn: document.getElementById("share-btn"),
    playAgainBtn: document.getElementById("play-again-btn"),
    shareFeedback: document.getElementById("share-feedback"),
    corpusFootnote: document.getElementById("corpus-footnote")
  };

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    els.themeIcon.textContent = theme === "dark" ? "☀" : "☾";
    localStorage.setItem(STORAGE_KEYS.theme, theme);
  }

  function initTheme() {
    const saved = localStorage.getItem(STORAGE_KEYS.theme);
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    applyTheme(saved || (prefersDark ? "dark" : "light"));
  }

  function drawRealPaper() {
    if (state.realDeck.length === 0) {
      state.realDeck = shuffle(state.realPapers);
    }
    return state.realDeck.pop();
  }

  function drawFakeTitle() {
    const useGenerated = state.nextFakeGenerated;
    state.nextFakeGenerated = !state.nextFakeGenerated;

    if (!useGenerated && state.handFakes.length > 0) {
      if (state.fakeDeck.length === 0) {
        state.fakeDeck = shuffle(state.handFakes);
      }
      return { title: state.fakeDeck.pop(), source: "Hand-crafted decoy" };
    }

    const title = window.SnarxivGrammar.generateFake(state.realIndex, {
      usedSet: state.usedGenFakes
    });
    return { title, source: "Grammar-generated (snarXiv CFG)" };
  }

  function updateScoreboard() {
    if (state.mode === "10round") {
      els.roundLabel.textContent = "Round";
      els.roundVal.textContent = `${Math.min(state.roundIndex + 1, state.totalRounds)} / ${state.totalRounds}`;
    } else {
      els.roundLabel.textContent = "Played";
      els.roundVal.textContent = String(state.roundIndex);
    }
    els.scoreVal.textContent = String(state.score);
    els.streakVal.textContent = String(state.streak);
    els.bestStreakVal.textContent = String(state.bestStreak);
  }

  function renderRound() {
    state.answered = false;
    els.revealPanel.classList.add("hidden");
    els.summaryPanel.classList.add("hidden");
    els.gameArea.classList.remove("hidden");

    const real = drawRealPaper();
    const fake = drawFakeTitle();
    const realSlot = Math.random() < 0.5 ? 0 : 1;

    const options = realSlot === 0
      ? [{ isReal: true, paper: real, title: real.title }, { isReal: false, title: fake.title, source: fake.source }]
      : [{ isReal: false, title: fake.title, source: fake.source }, { isReal: true, paper: real, title: real.title }];

    state.currentPair = { realSlot, real, fake, options };

    for (let i = 0; i < 2; i++) {
      const card = els.cards[i];
      card.disabled = false;
      card.className = "paper-card";
      els.titles[i].textContent = options[i].title;
      els.tags[i].textContent = "";
      els.tags[i].classList.add("hidden");
    }

    updateScoreboard();
  }

  function handleGuess(slotIndex) {
    if (state.answered || !state.currentPair) return;
    state.answered = true;

    const { realSlot, real, fake } = state.currentPair;
    const isCorrect = slotIndex === realSlot;

    if (isCorrect) {
      state.score += 1;
      state.streak += 1;
      if (state.streak > state.bestStreak) {
        state.bestStreak = state.streak;
        localStorage.setItem(STORAGE_KEYS.bestStreak, String(state.bestStreak));
      }
    } else {
      state.streak = 0;
    }

    if (state.mode === "endless") {
      state.roundIndex += 1;
      localStorage.setItem(STORAGE_KEYS.endlessScore, String(state.score));
      localStorage.setItem(STORAGE_KEYS.endlessStreak, String(state.streak));
    }

    for (let i = 0; i < 2; i++) {
      const card = els.cards[i];
      card.disabled = true;
      const isReal = i === realSlot;
      els.tags[i].textContent = isReal ? "✓ REAL — arXiv" : "✕ FAKE — snarXiv";
      els.tags[i].classList.remove("hidden");

      if (isReal) {
        card.classList.add("is-correct");
      } else if (i === slotIndex && !isCorrect) {
        card.classList.add("is-wrong");
      } else {
        card.classList.add("is-dimmed");
      }
    }

    els.revealVerdict.textContent = isCorrect ? "Correct!" : "Fooled by snarXiv!";
    els.revealVerdict.className = `verdict-pill ${isCorrect ? "ok" : "bad"}`;
    els.revealFakeSource.textContent = `Fake: ${fake.source}`;
    els.metaTitle.textContent = real.title;
    els.metaAuthors.textContent = real.authors.join(", ");
    els.metaYear.textContent = String(real.year);
    els.metaLink.href = real.url;

    const isLastRound = state.mode === "10round" && state.roundIndex + 1 >= state.totalRounds;
    els.nextBtn.innerHTML = isLastRound ? 'See Final Score <kbd>Enter</kbd>' : 'Next Round <kbd>Enter</kbd>';

    els.revealPanel.classList.remove("hidden");
    updateScoreboard();
  }

  function showSummary() {
    els.gameArea.classList.add("hidden");
    els.summaryPanel.classList.remove("hidden");
    els.shareFeedback.classList.add("hidden");
    els.summaryScoreText.textContent = `${state.score} / ${state.totalRounds}`;
    const msg = state.score >= 9
      ? "Peer-reviewer instincts. You barely blinked."
      : state.score >= 7
      ? "Solid radar — though a couple decoys slipped past."
      : state.score >= 5
      ? "Coin-flip territory. LLM paper titles really do sound like this."
      : "snarXiv owns your reading list today.";
    els.summarySubText.textContent = msg;
  }

  function advanceRound() {
    if (!state.answered) return;
    if (state.mode === "10round") {
      state.roundIndex += 1;
      if (state.roundIndex >= state.totalRounds) {
        showSummary();
        return;
      }
    }
    renderRound();
  }

  function startMode(mode) {
    state.mode = mode;
    els.mode10.classList.toggle("active", mode === "10round");
    els.modeEndless.classList.toggle("active", mode === "endless");

    if (mode === "10round") {
      state.roundIndex = 0;
      state.score = 0;
      state.streak = 0;
    } else {
      state.roundIndex = 0;
      state.score = Number(localStorage.getItem(STORAGE_KEYS.endlessScore) || 0);
      state.streak = Number(localStorage.getItem(STORAGE_KEYS.endlessStreak) || 0);
    }
    renderRound();
  }

  async function copyShareText() {
    const shareUrl = window.location.href.split("#")[0];
    const text = `arXiv vs snarXiv: Agents Edition — ${state.score}/${state.totalRounds} 🤖 ${shareUrl}`;
    try {
      await navigator.clipboard.writeText(text);
      els.shareFeedback.textContent = `Copied: "${text}"`;
    } catch {
      els.shareFeedback.textContent = text;
    }
    els.shareFeedback.classList.remove("hidden");
  }

  async function init() {
    initTheme();

    els.themeToggle.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme");
      applyTheme(current === "dark" ? "light" : "dark");
    });

    els.mode10.addEventListener("click", () => startMode("10round"));
    els.modeEndless.addEventListener("click", () => startMode("endless"));
    els.cards[0].addEventListener("click", () => handleGuess(0));
    els.cards[1].addEventListener("click", () => handleGuess(1));
    els.nextBtn.addEventListener("click", advanceRound);
    els.playAgainBtn.addEventListener("click", () => startMode("10round"));
    els.shareBtn.addEventListener("click", copyShareText);

    document.addEventListener("keydown", (e) => {
      if (e.target && ["INPUT", "TEXTAREA"].includes(e.target.tagName)) return;
      if (!els.summaryPanel.classList.contains("hidden")) {
        if (e.key === "Enter") startMode("10round");
        return;
      }
      if (!state.answered) {
        if (e.key === "ArrowLeft" || e.key === "1") {
          e.preventDefault();
          handleGuess(0);
        } else if (e.key === "ArrowRight" || e.key === "2") {
          e.preventDefault();
          handleGuess(1);
        }
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        advanceRound();
      }
    });

    try {
      const [realRes, fakeRes] = await Promise.all([
        fetch("data/real.json"),
        fetch("data/fakes.json")
      ]);
      if (!realRes.ok || !fakeRes.ok) {
        throw new Error(`HTTP error loading corpus (${realRes.status} / ${fakeRes.status})`);
      }

      const realData = await realRes.json();
      const rawFakes = await fakeRes.json();

      if (!Array.isArray(realData) || realData.length === 0) {
        throw new Error("data/real.json is empty. Run python3 scripts/fetch_real.py first.");
      }

      state.realPapers = realData;
      state.realIndex = window.SnarxivGrammar.buildRealIndex(realData);
      state.handFakes = rawFakes.filter((f) => !window.SnarxivGrammar.isTooCloseToReal(f, state.realIndex));

      els.corpusFootnote.textContent =
        `Loaded ${state.realPapers.length} real arXiv papers and ${state.handFakes.length} hand-crafted decoys + live CFG generator.`;
      els.loadingPanel.classList.add("hidden");
      startMode("10round");
    } catch (err) {
      els.loadingPanel.classList.add("hidden");
      els.errorPanel.textContent = `Could not start game: ${err.message}`;
      els.errorPanel.classList.remove("hidden");
    }
  }

  init();
})();

