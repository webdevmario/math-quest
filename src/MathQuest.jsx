import { useState, useEffect, useCallback, useRef } from "react";

const PROFILES = {
  explorer: { label: "Seedling", emoji: "🌱", desc: "Ages 6-8", minNum: 1, maxNum: 12, ops: ["+", "-"], timeBonus: 15, basePoints: 10 },
  adventurer: { label: "Trailblazer", emoji: "🦊", desc: "Ages 9-11", minNum: 2, maxNum: 25, ops: ["+", "-", "×"], timeBonus: 10, basePoints: 15 },
  champion: { label: "Ranger", emoji: "🦉", desc: "Ages 12+", minNum: 2, maxNum: 50, ops: ["+", "-", "×", "÷"], timeBonus: 7, basePoints: 20 },
};

const BADGES = [
  { id: "first5", label: "Sprout", emoji: "🌿", desc: "Answer 5 correctly", check: s => s.correct >= 5 },
  { id: "streak5", label: "Blazing", emoji: "🍂", desc: "5 in a row", check: s => s.bestStreak >= 5 },
  { id: "streak10", label: "Mighty Oak", emoji: "🌳", desc: "10 in a row", check: s => s.bestStreak >= 10 },
  { id: "speed3", label: "Swift Fox", emoji: "🦊", desc: "3 fast answers", check: s => s.fastAnswers >= 3 },
  { id: "perfect10", label: "Golden Acorn", emoji: "🌰", desc: "10 correct, 0 wrong", check: s => s.correct >= 10 && s.wrong === 0 },
  { id: "fifty", label: "Deep Roots", emoji: "🏕️", desc: "50 total correct", check: s => s.correct >= 50 },
  { id: "hundred", label: "Forest Elder", emoji: "🦉", desc: "100 total correct", check: s => s.correct >= 100 },
  { id: "allops", label: "Pathfinder", emoji: "🧭", desc: "Use all 4 operations", check: s => s.opsUsed && s.opsUsed.size >= 4 },
];

const ENCOURAGEMENTS = ["Nice one!", "You got it!", "Brilliant!", "Keep going!", "Awesome!", "Superstar!", "Nailed it!", "Way to go!"];
const GENTLE_MISS = ["Almost!", "So close!", "Try the next one!", "You'll get it!", "Keep at it!"];

function generateProblem(profile) {
  const cfg = PROFILES[profile];
  const op = cfg.ops[Math.floor(Math.random() * cfg.ops.length)];
  let a, b, answer;
  switch (op) {
    case "+":
      a = Math.floor(Math.random() * (cfg.maxNum - cfg.minNum + 1)) + cfg.minNum;
      b = Math.floor(Math.random() * (cfg.maxNum - cfg.minNum + 1)) + cfg.minNum;
      answer = a + b;
      break;
    case "-":
      a = Math.floor(Math.random() * (cfg.maxNum - cfg.minNum + 1)) + cfg.minNum;
      b = Math.floor(Math.random() * (a - cfg.minNum + 1)) + cfg.minNum;
      if (b > a) [a, b] = [b, a];
      answer = a - b;
      break;
    case "×":
      a = Math.floor(Math.random() * (Math.min(cfg.maxNum, 12) - cfg.minNum + 1)) + cfg.minNum;
      b = Math.floor(Math.random() * (Math.min(cfg.maxNum, 12) - cfg.minNum + 1)) + cfg.minNum;
      answer = a * b;
      break;
    case "÷":
      b = Math.floor(Math.random() * (Math.min(cfg.maxNum, 12) - 2 + 1)) + 2;
      answer = Math.floor(Math.random() * (Math.min(cfg.maxNum, 12) - 1)) + 1;
      a = b * answer;
      break;
    default:
      a = 1; b = 1; answer = 2;
  }
  return { a, b, op, answer };
}

function generateChoices(answer) {
  const choices = new Set([answer]);
  while (choices.size < 4) {
    const offset = Math.floor(Math.random() * 10) - 5;
    const wrong = answer + (offset === 0 ? (Math.random() > 0.5 ? 1 : -1) : offset);
    if (wrong >= 0) choices.add(wrong);
  }
  return [...choices].sort(() => Math.random() - 0.5);
}

function Leaves() {
  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 0, overflow: "hidden" }}>
      {[...Array(14)].map((_, i) => {
        const leafChars = ["🍃", "🍂", "🌿"];
        return (
          <span key={i} style={{
            position: "absolute",
            left: `${Math.random() * 100}%`,
            top: `${-10 + Math.random() * 20}%`,
            fontSize: `${14 + Math.random() * 14}px`,
            opacity: 0.15 + Math.random() * 0.15,
            animation: `leafFall ${8 + Math.random() * 10}s linear infinite`,
            animationDelay: `${Math.random() * 12}s`,
          }}>
            {leafChars[i % leafChars.length]}
          </span>
        );
      })}
    </div>
  );
}

export default function MathQuest() {
  const [screen, setScreen] = useState("home");
  const [profile, setProfile] = useState(null);
  const [problem, setProblem] = useState(null);
  const [choices, setChoices] = useState([]);
  const [stats, setStats] = useState({ correct: 0, wrong: 0, streak: 0, bestStreak: 0, points: 0, fastAnswers: 0, opsUsed: new Set() });
  const [feedback, setFeedback] = useState(null);
  const [earnedBadges, setEarnedBadges] = useState([]);
  const [newBadge, setNewBadge] = useState(null);
  const [timer, setTimer] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState(null);
  const [shakeWrong, setShakeWrong] = useState(false);
  const timerRef = useRef(null);
  const startTimeRef = useRef(null);
  const feedbackTimeoutRef = useRef(null);

  const nextProblem = useCallback((prof) => {
    const p = generateProblem(prof || profile);
    setProblem(p);
    setChoices(generateChoices(p.answer));
    setFeedback(null);
    setSelectedChoice(null);
    setShakeWrong(false);
    const cfg = PROFILES[prof || profile];
    setTimer(cfg.timeBonus);
    startTimeRef.current = Date.now();
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setTimer(t => {
        if (t <= 1) {
          clearInterval(timerRef.current);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
  }, [profile]);

  useEffect(() => {
    if (timer === 0 && problem && !feedback) {
      handleAnswer(null);
    }
  }, [timer]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (feedbackTimeoutRef.current) clearTimeout(feedbackTimeoutRef.current);
    };
  }, []);

  const handleAnswer = (choice) => {
    if (feedback) return;
    if (timerRef.current) clearInterval(timerRef.current);
    const elapsed = (Date.now() - startTimeRef.current) / 1000;
    const isCorrect = choice === problem.answer;
    const isFast = elapsed < 3;

    setSelectedChoice(choice);

    setStats(prev => {
      const next = {
        ...prev,
        correct: prev.correct + (isCorrect ? 1 : 0),
        wrong: prev.wrong + (isCorrect ? 0 : 1),
        streak: isCorrect ? prev.streak + 1 : 0,
        bestStreak: isCorrect ? Math.max(prev.bestStreak, prev.streak + 1) : prev.bestStreak,
        points: prev.points + (isCorrect ? PROFILES[profile].basePoints + (isFast ? 5 : 0) + (timer > 0 ? timer : 0) : 0),
        fastAnswers: prev.fastAnswers + (isCorrect && isFast ? 1 : 0),
        opsUsed: new Set([...prev.opsUsed, problem.op]),
      };

      const currentBadgeIds = earnedBadges.map(b => b.id);
      for (const badge of BADGES) {
        if (!currentBadgeIds.includes(badge.id) && badge.check(next)) {
          setEarnedBadges(eb => [...eb, badge]);
          setNewBadge(badge);
          setTimeout(() => setNewBadge(null), 2500);
          break;
        }
      }
      return next;
    });

    if (isCorrect) {
      setFeedback({ type: "correct", msg: ENCOURAGEMENTS[Math.floor(Math.random() * ENCOURAGEMENTS.length)] });
    } else {
      setShakeWrong(true);
      setFeedback({ type: "wrong", msg: GENTLE_MISS[Math.floor(Math.random() * GENTLE_MISS.length)], correctAnswer: problem.answer });
    }

    feedbackTimeoutRef.current = setTimeout(() => nextProblem(), isCorrect ? 1200 : 2200);
  };

  const startGame = (prof) => {
    setProfile(prof);
    setStats({ correct: 0, wrong: 0, streak: 0, bestStreak: 0, points: 0, fastAnswers: 0, opsUsed: new Set() });
    setEarnedBadges([]);
    setScreen("play");
    nextProblem(prof);
  };

  const timerPct = problem ? (timer / PROFILES[profile]?.timeBonus) * 100 : 100;
  const timerColor = timerPct > 50 ? "#6bbf59" : timerPct > 25 ? "#e2a832" : "#d9534f";

  if (screen === "home") {
    return (
      <div style={S.container}>
        <Leaves />
        <svg style={{ position: "absolute", bottom: 0, left: 0, width: "100%", height: 180, zIndex: 0 }} viewBox="0 0 800 180" preserveAspectRatio="none">
          <path d="M0,100 C150,40 300,140 500,80 C650,30 750,100 800,70 L800,180 L0,180Z" fill="rgba(46,90,39,0.25)" />
          <path d="M0,130 C200,90 350,160 550,110 C700,70 780,130 800,120 L800,180 L0,180Z" fill="rgba(46,90,39,0.15)" />
        </svg>
        <div style={S.homeContent}>
          <div style={S.logoWrap}>
            <span style={S.logoIcon}>🌲</span>
            <h1 style={S.title}>Math Quest</h1>
            <p style={S.subtitle}>Choose your trail and start solving!</p>
          </div>
          <div style={S.profileGrid}>
            {Object.entries(PROFILES).map(([key, p]) => (
              <button key={key} onClick={() => startGame(key)} style={S.profileCard}
                onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-6px) scale(1.03)"; e.currentTarget.style.boxShadow = "0 12px 32px rgba(0,0,0,0.2)"; }}
                onMouseLeave={e => { e.currentTarget.style.transform = ""; e.currentTarget.style.boxShadow = ""; }}
              >
                <span style={S.profileEmoji}>{p.emoji}</span>
                <span style={S.profileLabel}>{p.label}</span>
                <span style={S.profileDesc}>{p.desc}</span>
                <span style={S.profileOps}>{p.ops.join("  ")}</span>
              </button>
            ))}
          </div>
        </div>
        <style>{keyframes}</style>
      </div>
    );
  }

  if (screen === "summary") {
    const accuracy = stats.correct + stats.wrong > 0 ? Math.round((stats.correct / (stats.correct + stats.wrong)) * 100) : 0;
    return (
      <div style={S.container}>
        <Leaves />
        <div style={S.summaryWrap}>
          <span style={{ fontSize: 48, marginBottom: 8 }}>🏕️</span>
          <h2 style={S.summaryTitle}>Great Session!</h2>
          <div style={S.summaryGrid}>
            <div style={S.statBox}><span style={S.statNum}>{stats.points}</span><span style={S.statLabel}>Points</span></div>
            <div style={S.statBox}><span style={S.statNum}>{stats.correct}</span><span style={S.statLabel}>Correct</span></div>
            <div style={S.statBox}><span style={S.statNum}>{accuracy}%</span><span style={S.statLabel}>Accuracy</span></div>
            <div style={S.statBox}><span style={S.statNum}>{stats.bestStreak}</span><span style={S.statLabel}>Best Streak</span></div>
          </div>
          {earnedBadges.length > 0 && (
            <div style={S.badgeSection}>
              <h3 style={S.badgeSectionTitle}>Badges Earned</h3>
              <div style={S.badgeRow}>
                {earnedBadges.map(b => (
                  <div key={b.id} style={S.badgeItem}>
                    <span style={{ fontSize: 28 }}>{b.emoji}</span>
                    <span style={S.badgeName}>{b.label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          <div style={{ display: "flex", gap: 12, marginTop: 24 }}>
            <button onClick={() => startGame(profile)} style={S.btnPrimary}>Play Again</button>
            <button onClick={() => setScreen("home")} style={S.btnSecondary}>Change Trail</button>
          </div>
        </div>
        <style>{keyframes}</style>
      </div>
    );
  }

  return (
    <div style={S.container}>
      <Leaves />
      <div style={S.topBar}>
        <button onClick={() => { if (timerRef.current) clearInterval(timerRef.current); setScreen("summary"); }} style={S.endBtn}>End</button>
        <div style={S.topStats}>
          <span style={S.topStat}>🌰 {stats.points}</span>
          <span style={S.topStat}>{stats.streak > 0 ? `🔥 ${stats.streak}` : ""}</span>
        </div>
        <div style={S.scoreChips}>
          <span style={{ ...S.chip, background: "rgba(107,191,89,0.18)", color: "#6bbf59" }}>{stats.correct} ✓</span>
          <span style={{ ...S.chip, background: "rgba(217,83,79,0.15)", color: "#d9534f" }}>{stats.wrong} ✗</span>
        </div>
      </div>

      <div style={S.timerTrack}>
        <div style={{ ...S.timerFill, width: `${timerPct}%`, background: timerColor, transition: "width 1s linear, background 0.5s" }} />
      </div>

      <div style={S.problemArea}>
        <div style={{ ...S.problemCard, animation: feedback ? "" : "fadeSlideIn 0.35s ease" }}>
          <span style={S.problemText}>{problem?.a} {problem?.op} {problem?.b}</span>
          <span style={S.equalsSign}>=</span>
          <span style={S.questionMark}>?</span>
        </div>

        <div style={S.choicesGrid}>
          {choices.map((c, i) => {
            let bg = "rgba(255,255,255,0.55)";
            let border = "2px solid rgba(107,140,80,0.25)";
            let textColor = "#2e4a28";
            if (feedback && c === problem.answer) { bg = "rgba(107,191,89,0.25)"; border = "2px solid #6bbf59"; textColor = "#3d7a33"; }
            else if (feedback && c === selectedChoice && feedback.type === "wrong") { bg = "rgba(217,83,79,0.15)"; border = "2px solid #d9534f"; textColor = "#b33a37"; }
            return (
              <button
                key={i}
                onClick={() => !feedback && handleAnswer(c)}
                disabled={!!feedback}
                style={{
                  ...S.choiceBtn,
                  background: bg,
                  border,
                  color: textColor,
                  animation: (shakeWrong && c === selectedChoice && feedback?.type === "wrong") ? "shake 0.4s" : "",
                  cursor: feedback ? "default" : "pointer",
                }}
              >
                {c}
              </button>
            );
          })}
        </div>

        <div style={S.feedbackSlot}>
          {feedback && (
            <div style={{
              ...S.feedbackBanner,
              background: feedback.type === "correct" ? "rgba(107,191,89,0.18)" : "rgba(217,83,79,0.14)",
              color: feedback.type === "correct" ? "#3d7a33" : "#b33a37",
              animation: "popIn 0.3s ease",
            }}>
              <span style={{ fontSize: 20 }}>{feedback.msg}</span>
              {feedback.correctAnswer !== undefined && <span style={{ fontSize: 14, opacity: 0.7 }}>Answer: {feedback.correctAnswer}</span>}
            </div>
          )}
        </div>
      </div>

      {newBadge && (
        <div style={S.badgeToast}>
          <div style={{ animation: "popIn 0.4s ease", display: "flex", alignItems: "center", gap: 14 }}>
            <span style={{ fontSize: 32 }}>{newBadge.emoji}</span>
            <div>
              <div style={{ fontWeight: 700, fontSize: 14, color: "#2e4a28" }}>Badge Unlocked!</div>
              <div style={{ fontSize: 13, opacity: 0.7, color: "#3d5a30" }}>{newBadge.label}</div>
            </div>
          </div>
        </div>
      )}

      <style>{keyframes}</style>
    </div>
  );
}

const keyframes = `
  @import url('https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800&display=swap');
  @keyframes leafFall {
    0%   { transform: translateY(-40px) rotate(0deg); }
    100% { transform: translateY(110vh) rotate(360deg); }
  }
  @keyframes fadeSlideIn { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:translateY(0)} }
  @keyframes popIn { from{opacity:0;transform:scale(0.85)} to{opacity:1;transform:scale(1)} }
  @keyframes shake { 0%,100%{transform:translateX(0)} 20%{transform:translateX(-8px)} 40%{transform:translateX(8px)} 60%{transform:translateX(-6px)} 80%{transform:translateX(4px)} }
  @keyframes slideUp { from{opacity:0;transform:translateY(40px)} to{opacity:1;transform:translateY(0)} }
  @keyframes sway { 0%,100%{transform:rotate(-3deg)} 50%{transform:rotate(3deg)} }
`;

const S = {
  container: {
    fontFamily: "'Nunito', sans-serif",
    background: "linear-gradient(170deg, #e8f5e0 0%, #d4e8c2 30%, #c5ddb0 60%, #b8d4a0 100%)",
    minHeight: "100vh",
    color: "#2e4a28",
    position: "relative",
    overflow: "hidden",
    display: "flex",
    flexDirection: "column",
  },
  homeContent: {
    position: "relative", zIndex: 1, display: "flex", flexDirection: "column",
    alignItems: "center", justifyContent: "center", minHeight: "100vh",
    padding: "24px 16px", gap: 36,
  },
  logoWrap: { textAlign: "center", animation: "slideUp 0.6s ease" },
  logoIcon: { fontSize: 52, display: "block", marginBottom: 4, animation: "sway 4s ease-in-out infinite" },
  title: {
    fontSize: "clamp(32px, 7vw, 52px)", fontWeight: 800, margin: 0, letterSpacing: "-1px",
    color: "#2e5a22",
    textShadow: "0 2px 8px rgba(46,90,34,0.1)",
  },
  subtitle: { fontSize: 16, opacity: 0.6, margin: "8px 0 0", fontWeight: 600, color: "#4a7a3e" },
  profileGrid: { display: "flex", gap: 16, flexWrap: "wrap", justifyContent: "center", animation: "slideUp 0.7s ease" },
  profileCard: {
    background: "rgba(255,255,255,0.65)", border: "2px solid rgba(107,140,80,0.25)",
    borderRadius: 20, padding: "28px 24px", width: 170, display: "flex", flexDirection: "column",
    alignItems: "center", gap: 6, cursor: "pointer", transition: "all 0.3s ease",
    fontFamily: "'Nunito', sans-serif", color: "#2e4a28",
    backdropFilter: "blur(8px)", boxShadow: "0 4px 16px rgba(46,90,34,0.08)",
  },
  profileEmoji: { fontSize: 36 },
  profileLabel: { fontSize: 20, fontWeight: 700 },
  profileDesc: { fontSize: 13, opacity: 0.55, fontWeight: 600 },
  profileOps: { fontSize: 14, opacity: 0.35, marginTop: 4, letterSpacing: 2, fontWeight: 700 },

  topBar: {
    position: "relative", zIndex: 2, display: "flex", alignItems: "center",
    justifyContent: "space-between", padding: "14px 20px",
    background: "rgba(255,255,255,0.35)", backdropFilter: "blur(10px)",
    borderBottom: "1px solid rgba(107,140,80,0.15)",
  },
  endBtn: {
    fontFamily: "'Nunito', sans-serif", fontSize: 14, fontWeight: 700,
    background: "rgba(255,255,255,0.5)", border: "1.5px solid rgba(107,140,80,0.25)",
    color: "#4a7a3e", borderRadius: 10, padding: "6px 16px", cursor: "pointer",
  },
  topStats: { display: "flex", gap: 16, fontSize: 16, fontWeight: 700 },
  topStat: {},
  scoreChips: { display: "flex", gap: 8 },
  chip: { fontSize: 13, fontWeight: 700, padding: "4px 10px", borderRadius: 8 },

  timerTrack: { height: 5, background: "rgba(107,140,80,0.12)", position: "relative", zIndex: 2 },
  timerFill: { height: "100%", borderRadius: 2 },

  problemArea: {
    position: "relative", zIndex: 1, flex: 1, display: "flex", flexDirection: "column",
    alignItems: "center", justifyContent: "center", padding: "20px 16px", gap: 28,
  },
  problemCard: {
    display: "flex", alignItems: "center", gap: 16,
    background: "rgba(255,255,255,0.6)",
    borderRadius: 24, padding: "28px 40px",
    border: "2px solid rgba(107,140,80,0.2)",
    backdropFilter: "blur(12px)",
    boxShadow: "0 8px 32px rgba(46,90,34,0.08)",
  },
  problemText: { fontSize: "clamp(32px, 8vw, 56px)", fontWeight: 800, letterSpacing: 1, color: "#2e5a22" },
  equalsSign: { fontSize: "clamp(28px, 6vw, 44px)", opacity: 0.35, fontWeight: 600 },
  questionMark: { fontSize: "clamp(32px, 8vw, 56px)", fontWeight: 800, color: "#6bbf59", animation: "sway 3s ease-in-out infinite" },

  choicesGrid: {
    display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, width: "100%", maxWidth: 340,
  },
  choiceBtn: {
    fontFamily: "'Nunito', sans-serif", fontSize: 26, fontWeight: 700,
    padding: "18px 0", borderRadius: 16, transition: "all 0.2s",
    backdropFilter: "blur(6px)",
    boxShadow: "0 2px 8px rgba(46,90,34,0.06)",
  },

  feedbackSlot: {
    minHeight: 70, display: "flex", alignItems: "center", justifyContent: "center",
  },

  feedbackBanner: {
    padding: "12px 24px", borderRadius: 14, display: "flex", flexDirection: "column",
    alignItems: "center", gap: 4, fontWeight: 700,
    backdropFilter: "blur(8px)",
  },

  badgeToast: {
    position: "fixed", bottom: 24, left: "50%", transform: "translateX(-50%)",
    background: "rgba(255,255,255,0.85)", border: "2px solid rgba(107,191,89,0.35)",
    backdropFilter: "blur(16px)", borderRadius: 16, padding: "14px 24px",
    zIndex: 100, boxShadow: "0 8px 32px rgba(46,90,34,0.12)",
  },

  summaryWrap: {
    position: "relative", zIndex: 1, display: "flex", flexDirection: "column",
    alignItems: "center", justifyContent: "center", minHeight: "100vh",
    padding: 24, animation: "slideUp 0.5s ease",
  },
  summaryTitle: {
    fontSize: 36, fontWeight: 800, margin: "0 0 28px", color: "#2e5a22",
  },
  summaryGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, width: "100%", maxWidth: 320, marginBottom: 20 },
  statBox: {
    background: "rgba(255,255,255,0.6)", borderRadius: 16, padding: "18px 12px",
    display: "flex", flexDirection: "column", alignItems: "center", gap: 2,
    border: "1.5px solid rgba(107,140,80,0.2)",
    boxShadow: "0 2px 12px rgba(46,90,34,0.06)",
  },
  statNum: { fontSize: 28, fontWeight: 800, color: "#3d7a33" },
  statLabel: { fontSize: 12, opacity: 0.5, fontWeight: 700 },

  badgeSection: { marginTop: 8, textAlign: "center" },
  badgeSectionTitle: { fontSize: 14, opacity: 0.5, fontWeight: 700, margin: "0 0 12px" },
  badgeRow: { display: "flex", gap: 16, justifyContent: "center", flexWrap: "wrap" },
  badgeItem: { display: "flex", flexDirection: "column", alignItems: "center", gap: 4 },
  badgeName: { fontSize: 11, opacity: 0.6, fontWeight: 600 },

  btnPrimary: {
    fontFamily: "'Nunito', sans-serif", fontSize: 16, fontWeight: 700,
    background: "linear-gradient(135deg, #5aad4a, #4a9a3a)", color: "#fff",
    border: "none", borderRadius: 14, padding: "12px 28px", cursor: "pointer",
    boxShadow: "0 4px 16px rgba(74,154,58,0.25)",
  },
  btnSecondary: {
    fontFamily: "'Nunito', sans-serif", fontSize: 16, fontWeight: 700,
    background: "rgba(255,255,255,0.5)", color: "#4a7a3e",
    border: "1.5px solid rgba(107,140,80,0.25)", borderRadius: 14,
    padding: "12px 28px", cursor: "pointer",
  },
};
