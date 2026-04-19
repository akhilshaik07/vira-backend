/**
 * Blog Data Service
 * ─────────────────
 * Async data layer for the VIRA Hub blog.
 * Currently returns local JSON data. When ready to migrate
 * to a Headless CMS (Sanity / Contentful), swap the internals
 * of each function for an API fetch — no consumer code changes needed.
 */

/* ── helpers ── */
const slugify = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')

/* ── synonym / related-word map for fuzzy matching ── */
const synonyms = {
  nervous: ['anxiety', 'anxious', 'scared', 'fear', 'nervous', 'stress', 'worried', 'awkward'],
  confident: ['confidence', 'confident', 'bold', 'assertive', 'poise'],
  resume: ['resume', 'cv', 'curriculum'],
  job: ['job', 'career', 'work', 'employment', 'position', 'role', 'hiring'],
  interview: ['interview', 'interviewing', 'interviewer'],
  ai: ['ai', 'artificial intelligence', 'machine learning', 'ml', 'bot'],
  tips: ['tips', 'advice', 'tricks', 'hacks', 'guide', 'how to', 'tutorial'],
  salary: ['salary', 'pay', 'compensation', 'money', 'negotiate'],
  body: ['body', 'gesture', 'posture', 'language', 'nonverbal'],
  voice: ['voice', 'tone', 'modulation', 'speaking', 'speech', 'sound'],
  coding: ['coding', 'programming', 'software', 'engineering', 'developer', 'code'],
  anxiety: ['anxiety', 'nervous', 'stress', 'fear', 'panic', 'worried', 'scared'],
  remote: ['remote', 'wfh', 'work from home', 'virtual', 'online'],
  linkedin: ['linkedin', 'networking', 'network', 'connection'],
  star: ['star', 'behavioral', 'behaviour', 'situation', 'task', 'action', 'result'],
  google: ['google', 'faang', 'big tech', 'meta', 'amazon', 'microsoft', 'apple'],
  brand: ['brand', 'branding', 'personal brand', 'image', 'reputation'],
  filler: ['filler', 'um', 'uh', 'like', 'you know', 'words'],
  introvert: ['introvert', 'shy', 'quiet', 'reserved', 'introverted'],
  design: ['design', 'ux', 'ui', 'portfolio', 'creative'],
  data: ['data', 'analytics', 'data science', 'statistics'],
  finance: ['finance', 'financial', 'banking', 'accounting', 'investment'],
  consulting: ['consulting', 'consultant', 'case study', 'framework'],
  marketing: ['marketing', 'market', 'advertising', 'digital marketing'],
  product: ['product', 'pm', 'product management', 'product manager'],
  skills: ['skills', 'skill', 'ability', 'abilities', 'competency'],
  success: ['success', 'win', 'achieve', 'offer', 'landed', 'accepted'],
  practice: ['practice', 'practicing', 'rehearse', 'prepare', 'preparation'],
  video: ['video', 'webcam', 'camera', 'zoom', 'call'],
  feedback: ['feedback', 'review', 'report', 'score', 'evaluation', 'assessment'],
  question: ['question', 'questions', 'asked', 'behavioral', 'technical'],
  mistake: ['mistake', 'mistakes', 'error', 'wrong', 'fail', 'failure'],
}

/** Get all related words for a given search term */
function getRelatedWords(word) {
  const w = word.toLowerCase()
  const related = new Set([w])
  for (const [, group] of Object.entries(synonyms)) {
    if (group.some((s) => s.includes(w) || w.includes(s))) {
      group.forEach((s) => related.add(s))
    }
  }
  return related
}

/**
 * Fuzzy-score an article against a search query.
 * Returns 0 (no match) or a positive score (higher = better match).
 */
function scoreArticle(article, query) {
  const q = query.toLowerCase().trim()
  if (!q) return 1

  const titleLower = article.title.toLowerCase()
  const categoryName = (resolvePillar(article.category)?.name || '').toLowerCase()
  const excerptLower = (article.excerpt || '').toLowerCase()
  const searchable = `${titleLower} ${categoryName} ${excerptLower}`

  if (titleLower.includes(q)) return 100

  const queryWords = q.split(/\s+/).filter(Boolean)
  let totalScore = 0

  for (const word of queryWords) {
    if (searchable.includes(word)) { totalScore += 10; continue }

    const searchableWords = searchable.split(/\s+/)
    let partialFound = false
    for (const sw of searchableWords) {
      if (sw.startsWith(word) || word.startsWith(sw)) { totalScore += 7; partialFound = true; break }
    }
    if (partialFound) continue

    const related = getRelatedWords(word)
    let relatedFound = false
    for (const rw of related) {
      if (rw !== word && searchable.includes(rw)) { totalScore += 5; relatedFound = true; break }
    }
    if (relatedFound) continue

    for (const sw of searchableWords) {
      if (sw.length > 2 && word.length > 2) {
        const dist = levenshtein(word, sw)
        if (dist <= 2) { totalScore += 3; break }
      }
    }
  }

  return totalScore
}

/** Simple Levenshtein distance */
function levenshtein(a, b) {
  const m = a.length, n = b.length
  if (m === 0) return n
  if (n === 0) return m
  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0))
  for (let i = 0; i <= m; i++) dp[i][0] = i
  for (let j = 0; j <= n; j++) dp[0][j] = j
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1]
        : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1])
    }
  }
  return dp[m][n]
}

/* ── content pillar definitions ── */
const pillars = [
  { id: 'ai', icon: '\u{1F916}', name: 'AI Interview Masterclass', tagline: 'Learn to ace AI-powered interviews', color: '#06b6d4', count: 6 },
  { id: 'industry', icon: '\u{1F3E2}', name: 'Cracking the Industry', tagline: 'Role-specific guides & questions', color: '#8b5cf6', count: 7 },
  { id: 'soft', icon: '\u{1F3AF}', name: 'Soft Skills Toolkit', tagline: 'Master your communication', color: '#10b981', count: 7 },
  { id: 'stories', icon: '\u2B50', name: 'Success Stories', tagline: 'Real students, real results', color: '#f59e0b', count: 6 },
  { id: 'trends', icon: '\u{1F680}', name: 'Career Trends & AI', tagline: 'Stay ahead of the curve', color: '#ec4899', count: 7 },
]

/* ══════════════════════════════════════════════════════════════
   ARTICLE DATA — each article has full excerpt + body content
   ══════════════════════════════════════════════════════════════ */

/* ── featured article ── */
const featuredArticle = {
  slug: 'complete-guide-practicing-with-vira',
  title: 'The Complete Guide to Practicing with VIRA: From Nervous to Natural',
  coverImage: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&q=80',
  excerpt: 'A step-by-step walkthrough for students who have never practiced with AI before. Learn how to get the most out of every session and build unshakeable confidence.',
  content: `Starting your first AI-powered interview practice session can feel intimidating — but it does not have to be. VIRA is designed to meet you where you are, whether you have never done a mock interview or you have done dozens. This guide walks you through every stage: from setting up your profile and choosing the right practice mode, to interpreting your feedback dashboard and tracking improvement over time.

The first step is your environment. Find a quiet space, use headphones if possible, and position your camera at eye level. VIRA analyzes your facial expressions, voice tone, and word choice, so good lighting and clear audio help the AI give you more accurate feedback. Once your setup is ready, choose a role and difficulty level — beginner sessions use softer follow-ups while advanced mode introduces curveball questions and time pressure.

During the session, speak naturally. Many students try to perform like a robot because they know an AI is listening, but VIRA is trained on thousands of real human conversations. The more naturally you speak, the better the feedback. Aim for 60–90 second answers, use the STAR method for behavioral questions, and do not be afraid to pause. Silence is data too — VIRA tracks your pacing and will tell you if your pauses are too long or if you are rushing.

After each session, spend five minutes reviewing your feedback report. Focus on one metric at a time: if your filler-word count is high, make that your goal for the next session. If your answer structure scored low, revisit the STAR framework guide before trying again. Improvement is not about fixing everything at once — it is about compounding small wins across sessions.

Finally, set a practice cadence. Students who complete three sessions per week for four weeks report a 40 percent increase in confidence and a 25 percent drop in filler words. Track your streaks in the VIRA dashboard, revisit older sessions to see how far you have come, and remember: every professional you admire was once exactly where you are right now.`,
  category: 'ai',
  publishedAt: '2026-01-15',
  readTime: 8,
}

/* ── raw article seed data with full content ── */
const rawArticles = [
  /* ╔══════════════════════════════════════════╗
     ║  AI INTERVIEW MASTERCLASS (5 articles)   ║
     ╚══════════════════════════════════════════╝ */
  {
    title: 'How to Talk to an AI Interviewer Without Feeling Awkward',
    category: 'ai',
    publishedAt: '2026-02-05',
    readTime: 6,
    coverImage: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=400&q=80',
    excerpt: 'AI interviewers are becoming standard at top companies. Here is how to speak naturally, avoid robotic answers, and let your personality shine through the screen.',
    content: `If your next interview is with an AI, you are not alone — over 60 percent of Fortune 500 companies now use some form of AI screening in their hiring pipeline. The technology evaluates your word choice, tone, facial expressions, and even your ability to stay composed when the question catches you off guard. But here is the secret: the best strategy is to simply be yourself.

Start by reframing the situation. You are not talking to a machine — you are talking to a system designed to surface the same qualities a great human interviewer would notice: clarity, confidence, authenticity, and structured thinking. Treat the camera like a friend who asked a really good question at coffee. Lean forward slightly, maintain a relaxed but engaged expression, and vary your vocal tone the way you would in a natural conversation.

One common mistake is over-rehearsing scripted answers. AI models are trained to distinguish between genuine and memorized responses. Instead of memorizing paragraphs, prepare bullet-point outlines for common questions and practice expanding on them conversationally. Use the STAR method (Situation, Task, Action, Result) as a skeleton, but fill it in differently each time you rehearse.

Another tip: do not rush to fill silence. When you hear a question, take a breath and collect your thoughts for two to three seconds before answering. This pause signals composure, not confusion, and it gives your brain time to organize a coherent response. AI systems actually look favorably on thoughtful pauses compared to filler-packed rambling.

Finally, practice with tools like VIRA that simulate real AI interview environments. The more sessions you complete, the more natural the format feels. Within a few rounds, you will stop thinking about the camera entirely and focus on what matters — telling your story with clarity and confidence.`,
  },
  {
    title: 'Mastering Eye Contact on a Video Call',
    category: 'ai',
    publishedAt: '2026-01-30',
    readTime: 5,
    coverImage: 'https://images.unsplash.com/photo-1588196749597-9ff075ee6b5b?w=400&q=80',
    excerpt: 'Eye contact in virtual interviews is trickier than it sounds. Learn where to look, how to position your camera, and why your gaze pattern matters more than you think.',
    content: `In a face-to-face interview, eye contact happens naturally. On video, it is a skill you have to engineer. Most people instinctively look at the interviewer's face on the screen, but this creates a downward gaze for the person on the other end. To simulate genuine eye contact, you need to look at your camera lens — not the screen.

Position your webcam at eye level, ideally at the top of your monitor. If you are on a laptop, stack a few books underneath so the camera is aligned with your eyes. Then place a small sticky note or sticker right next to the lens as a visual anchor. Glancing at that spot while you speak creates the illusion of direct, attentive eye contact for the viewer — or the AI system analyzing your engagement.

You do not need to stare at the camera 100 percent of the time. In natural conversation, people break eye contact every few seconds to think. The ideal pattern is roughly 70 percent looking at the camera and 30 percent briefly glancing away — typically when you are recalling a detail or transitioning between thoughts. This mimics natural human behavior and avoids the "unblinking stare" that can feel robotic.

Lighting plays a supporting role too. Position a light source in front of you (behind the camera) to illuminate your face evenly. Side lighting or backlighting creates shadows that make your eye movements harder to read. A well-lit face with clear, visible eyes communicates openness and trustworthiness — two traits every interviewer, human or AI, evaluates subconsciously.

Practice this setup in a two-minute recording before every interview. Watch the playback and ask: "Would I feel connected to this person?" If the answer is yes, you are ready.`,
  },
  {
    title: 'Understanding Your AI Feedback Report',
    category: 'ai',
    publishedAt: '2026-01-22',
    readTime: 7,
    coverImage: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=400&q=80',
    excerpt: 'After every VIRA practice session you get a detailed feedback dashboard. This guide explains every metric, what the scores mean, and how to turn data into actionable improvement.',
    content: `Your AI feedback report is more than a score — it is a roadmap for targeted improvement. After each VIRA session, you receive metrics across five dimensions: Content Quality, Communication Style, Emotional Intelligence, Answer Structure, and Overall Confidence. Understanding what each measures is the first step to using the data effectively.

Content Quality evaluates the substance of your answers. Are you providing specific examples? Do your stories have concrete outcomes with numbers or measurable impact? A score below 70 here usually means your answers are too vague. Fix this by preparing two to three stories with quantified results before your next session — for example, "increased user engagement by 35 percent" rather than "improved the product."

Communication Style tracks your vocal delivery: pace (words per minute), filler-word frequency, volume consistency, and vocal variety. The ideal speaking pace for interviews is 130 to 160 words per minute. If your pace is above 180, you are rushing and your listener struggles to absorb your points. If it is below 110, you may sound disengaged. Filler words — "um," "like," "you know" — are flagged individually so you can see exactly when they spike, often at the start of answers or during transitions.

Answer Structure scores how well your responses follow a logical arc. VIRA checks for a clear opening statement, supporting details in the middle, and a concise conclusion. Think of each answer as a mini-essay: topic sentence, evidence, closing insight. If this score is low, try the "headline first" approach — state your main point in one sentence, then expand with the story.

Emotional Intelligence captures your facial expressiveness, empathy signals, and ability to connect your experiences to the role. A flat expression or monotone voice pulls this score down. Practice varying your expression — smile when discussing something you are proud of, show genuine thought during challenging questions. Small changes in expressiveness make a disproportionate impact on how engaging your interview feels.`,
  },
  {
    title: '5 Mistakes Students Make When Practicing with AI',
    category: 'ai',
    publishedAt: '2026-01-14',
    readTime: 5,
    coverImage: 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=400&q=80',
    excerpt: 'AI practice is powerful — but only if you avoid these five common traps that keep students stuck at the same skill level session after session.',
    content: `Mistake number one: treating AI practice like a test instead of training. Many students obsess over their score after each session, aiming for perfection on every metric. But the point of practice is to experiment. Try a different opening, test a bolder tone, attempt a shorter answer. Growth happens when you get uncomfortable, not when you play it safe for a high score.

Mistake number two: skipping the feedback review. Over 40 percent of students close the session the moment it ends without looking at their report. Your feedback dashboard is where the real learning happens. Spend at least five minutes after every session reviewing the transcript, watching the highlighted moments, and picking one specific area to improve next time.

Mistake number three: practicing without a clear goal. "I will do another interview" is not a goal. "I will reduce my filler words from 14 to under 8" is a goal. Before each session, write down one measurable objective. This focus transforms random repetition into deliberate practice — the kind that actually rewires neural pathways and builds lasting skills.

Mistake number four: only practicing behavioral questions. Technical screens, case studies, and situational prompts are equally important depending on your target role. Mix up the question types to build versatility. If you only practice "Tell me about a time when…" questions, you will freeze the first time someone asks you to walk through a system design or resolve a stakeholder conflict in real time.

Mistake number five: practicing alone without ever doing a live mock. AI feedback is incredible for self-improvement, but real interviews involve human chemistry — unpredictable follow-ups, awkward silences, and social nuance that machines cannot fully replicate yet. Use VIRA as your daily training ground, but schedule at least one live mock interview per week with a friend, mentor, or career counselor to round out your preparation.`,
  },
  {
    title: "How VIRA's Feedback is Different from Human Feedback",
    category: 'ai',
    publishedAt: '2026-01-08',
    readTime: 6,
    coverImage: 'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=400&q=80',
    excerpt: 'Human coaches give great advice, but they miss things. VIRA catches patterns invisible to the naked eye — here is what makes AI feedback uniquely powerful.',
    content: `When a friend reviews your mock interview, they give you impressions: "That sounded good" or "You seemed nervous." These observations are valuable but subjective and inconsistent. VIRA provides a different kind of feedback — one rooted in data, pattern recognition, and granular behavioral analysis that no human observer can match in real time.

Consider filler words. A human listener might notice you say "um" a lot, but they cannot tell you that you averaged 4.2 filler words per minute in the first half and 7.8 in the second half. VIRA tracks this exact trajectory, revealing that your composure degrades as the interview progresses — likely because of mental fatigue or increasing question difficulty. That insight lets you build targeted stamina drills.

Facial expression analysis is another area where AI excels. VIRA reads micro-expressions — fleeting changes in your face lasting less than a quarter of a second — that signal stress, confusion, or disengagement. You might feel like you maintained a poker face, but the data shows a subtle brow furrow at the 3:42 mark right when the interviewer asked about your biggest weakness. Knowing this lets you prepare a more comfortable answer for that specific question.

Consistency tracking is perhaps the most powerful advantage. A human coach sees you once or twice. VIRA has your entire practice history and can surface trends: "Your answer structure improved 18 percent this month but your vocal pace has gradually increased, suggesting growing anxiety." These longitudinal insights help you catch regressions before they become habits.

The ideal preparation strategy combines both. Use VIRA for daily reps where you get immediate, objective, data-backed feedback. Then bring what you learn to periodic sessions with a human coach who can provide the strategic, empathetic, context-rich guidance that AI cannot fully replicate. Together, the two approaches cover every angle.`,
  },

  /* ╔══════════════════════════════════════════╗
     ║  CRACKING THE INDUSTRY (7 articles)      ║
     ╚══════════════════════════════════════════╝ */
  {
    title: 'Top 10 Software Engineering Questions for 2026',
    category: 'industry',
    publishedAt: '2026-02-01',
    readTime: 8,
    coverImage: 'https://images.unsplash.com/photo-1504639725590-34d0984388bd?w=400&q=80',
    excerpt: 'From system design to behavioral deep-dives, these are the questions top tech companies are actually asking this year — with frameworks for answering each one.',
    content: `The software engineering interview landscape has shifted dramatically. While LeetCode-style algorithm puzzles are not going away, companies in 2026 increasingly value system thinking, collaboration skills, and the ability to reason about trade-offs under ambiguity. Here are ten questions you should be prepared for, grouped by type.

Behavioral: "Tell me about a time you had to make a technical decision with incomplete information." This tests your comfort with ambiguity. Use the STAR Method and emphasize your decision-making process — what data you gathered, who you consulted, what risks you identified, and how the outcome validated (or taught you to adjust) your approach. Interviewers want to see structured thinking, not a perfect outcome.

System Design: "Design a real-time notification system that handles 10 million users." Start by clarifying requirements — what types of notifications, latency expectations, delivery guarantees. Sketch the high-level architecture: message queue (Kafka or SQS), consumer workers, a WebSocket gateway for real-time delivery, and a fallback push-notification service. Discuss trade-offs between consistency and availability, and how you would handle failure modes.

Coding: "Given a stream of events, find the top K most frequent in a sliding window." This is a modern twist on the classic top-K problem. Discuss using a hash map combined with a min-heap, and explain how you would handle the sliding window — either with a deque of timestamps or a time-bucketed approach. Walk through the time and space complexity clearly.

Culture Fit: "How do you give feedback to a teammate whose code quality is slipping?" The best answers show empathy, directness, and a bias toward action. Describe a real scenario: you noticed the pattern, you scheduled a private one-on-one, you led with curiosity ("I noticed X — is everything okay?"), you offered to pair-program, and you followed up. This demonstrates emotional intelligence alongside technical leadership.

Prepare two to three polished stories that you can adapt across behavioral questions, and practice at least two system-design problems end-to-end on a whiteboard or in VIRA's system-design mode. The candidates who stand out are not the ones with perfect solutions — they are the ones who think clearly, communicate well, and show genuine curiosity.`,
  },
  {
    title: 'How to Ace a Marketing Case Study Interview',
    category: 'industry',
    publishedAt: '2026-01-27',
    readTime: 7,
    coverImage: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=400&q=80',
    excerpt: 'Marketing interviews at agencies and brand teams often involve live case studies. Learn the framework top candidates use to structure brilliant answers under pressure.',
    content: `Marketing case study interviews test your ability to think strategically, analyze data, and present a persuasive recommendation — all in 20 to 30 minutes. The pressure is real, but with the right framework, you can approach any case with confidence.

Start with the "Clarify-Analyze-Recommend" framework. When the interviewer presents the case — for example, "Our client's organic traffic dropped 30 percent after a rebrand. What would you do?" — resist the urge to jump to solutions. Instead, spend the first two minutes asking clarifying questions: What channels were affected? What was the timeline? Were there simultaneous changes to the product, pricing, or competitive landscape? These questions show strategic maturity and prevent you from solving the wrong problem.

Next, structure your analysis. A proven approach is the 4C framework: Company (internal strengths and current strategy), Consumers (target audience behavior and sentiment), Competitors (what the market is doing), and Channel (where the drop happened and why). Walk the interviewer through each lens out loud — this demonstrates your thought process even if your final recommendation is imperfect.

When you reach your recommendation, be specific and tie it to data. Instead of "I would improve content marketing," say: "I would audit the top 20 pages that lost rankings post-rebrand, identify keyword gaps using tools like Ahrefs, and launch a 90-day content refresh sprint targeting those terms. Based on the 30 percent decline representing approximately 50,000 monthly sessions, recovering even half in 90 days would restore about 8,000 dollars in equivalent paid traffic value." Numbers show business acumen.

Finally, anticipate pushback. Every good interviewer will challenge your recommendation. Practice responding to "What if the budget is halved?" or "What would you deprioritize?" with grace. The goal is not to defend your answer rigidly — it is to show you can adapt, reason through constraints, and remain composed under pressure.`,
  },
  {
    title: 'What Finance Recruiters Look for in Fresh Grads',
    category: 'industry',
    publishedAt: '2026-01-21',
    readTime: 6,
    coverImage: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=400&q=80',
    excerpt: 'Breaking into finance straight out of college? Recruiters at Goldman Sachs, JP Morgan, and top firms reveal the traits that matter beyond your GPA.',
    content: `Finance recruiting is notoriously competitive. Tens of thousands of students apply for a few hundred analyst positions at bulge-bracket banks each year. While a strong GPA and relevant internships help clear the initial screen, recruiters consistently say that three qualities separate the candidates who get offers from those who do not.

First: intellectual curiosity about markets. Recruiters want to see that you follow financial news not because you have to, but because you genuinely find it interesting. Be prepared to discuss a recent deal, an earnings surprise, or a macro trend — and have a point of view. "I read that Company X's acquisition of Y was valued at 12 times EBITDA, which seems aggressive given the sector average of 8 times. I think the premium is justified because…" This kind of specificity signals passion and preparation.

Second: precision under pressure. Finance interviews often include mental math, brainteasers, and rapid-fire technical questions. Practice mental math daily: calculate percentages, compound growth, and basic DCF components without a calculator. When asked "Walk me through a DCF," deliver a clean, structured answer: project free cash flows, choose a discount rate (WACC), calculate the terminal value, discount everything back to present value, and sum. Speed and accuracy together create confidence.

Third: collaborative professionalism. Banking is a team sport. Analysts work in lean deal teams under extreme time pressure, and culture fit matters enormously. Demonstrate this by sharing stories about team projects, describing how you handled disagreements, and asking thoughtful questions about the team's dynamics during your interviews. "How does the team handle it when a deal timeline compresses unexpectedly?" shows you understand the reality of the job.

One often-overlooked tip: send a concise thank-you email within two hours of your interview. Reference a specific topic from the conversation. This small gesture has outsized influence — multiple recruiters have confirmed it is a tiebreaker between equally qualified candidates.`,
  },
  {
    title: 'Data Science Interview: Technical + Behavioral Prep',
    category: 'industry',
    publishedAt: '2026-01-16',
    readTime: 9,
    coverImage: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=400&q=80',
    excerpt: 'Data science interviews blend coding, statistics, and storytelling. Here is a dual-track preparation plan that covers the technical and human sides of the process.',
    content: `Data science interviews are uniquely challenging because they span three distinct skill sets: programming, statistical reasoning, and business communication. Most candidates over-prepare for one and neglect the others. A balanced preparation plan addresses all three in parallel.

For the technical track, focus on three areas. First, SQL — nearly every data science interview includes a SQL assessment, and the questions have gotten harder. Practice window functions, CTEs, self-joins, and query optimization. Second, Python or R — be ready to manipulate DataFrames, write clean functions, and implement algorithms from scratch. Common asks include writing a function to compute precision and recall, implementing k-means clustering, or cleaning a messy dataset live. Third, statistics — know your hypothesis testing, understand p-values intuitively (not just the formula), and be able to explain concepts like multicollinearity, overfitting, and the bias-variance trade-off to a non-technical audience.

For the behavioral track, prepare stories that demonstrate business impact. Data scientists who can only talk about models lose out to candidates who explain how their models changed decisions. Frame every story around impact: "I built a churn prediction model that identified at-risk customers 30 days earlier, enabling the retention team to reduce churn by 12 percent and save $2.4M annually." That sentence covers the technical (prediction model), the business (churn reduction), and the outcome (dollar impact).

The take-home assignment is increasingly common and serves as a crucial evaluation point. Treat it like a work deliverable, not a homework problem. Include a clear README, well-commented code, and a one-page summary of your approach, assumptions, and findings. Time-box yourself — recruiters know roughly how long the task should take, and spending 20 hours on a 4-hour assignment signals poor prioritization.

Finally, prepare questions that signal strategic thinking. Instead of "What tools does the team use?" ask "How does the data science team's work influence product roadmap decisions?" or "What is the biggest data quality challenge the team faces today?" These questions demonstrate that you are thinking about impact, not just tooling.`,
  },
  {
    title: 'Product Management: Breaking In as a Student',
    category: 'industry',
    publishedAt: '2026-01-10',
    readTime: 7,
    coverImage: 'https://images.unsplash.com/photo-1531403009284-440f080d1e12?w=400&q=80',
    excerpt: 'Product management is one of the hardest roles to land without experience. Here is how students with zero PM internships have successfully broken in.',
    content: `Product management is a paradox for students: companies want experienced PMs, but you cannot get experience without the role. The students who break through solve this by creating PM experience before they have the title.

Build a product teardown portfolio. Pick three to five apps you use daily and write structured analyses: What problem does it solve? Who is the target user? What is the core value proposition? Where does the experience fall short, and what would you change? Post these on Medium or a personal blog. When an interviewer asks about your PM experience, you can point to a body of work that demonstrates product thinking even without a formal PM role.

Master the PM interview frameworks. Product interviews typically include four types of questions: Product Design ("Design a feature for X"), Strategy ("Should Company Y enter market Z?"), Estimation ("How many piano tuners are in Chicago?"), and Behavioral ("Tell me about a time you influenced without authority"). For each type, learn one core framework — for design, use "Users, Pain Points, Solutions, Prioritization, Metrics." Practice enough that the framework becomes invisible and your answers sound natural.

Get scrappy experience. Volunteer to lead the product direction for a student org's app. Join a hackathon and play the PM role — define the problem, prioritize features, coordinate the team, and present the vision to judges. Contribute to open-source projects by writing user research or feature specifications. These experiences are remarkably transferable and show initiative that recruiters love.

Network strategically. PMs are generally generous with their time. Reach out on LinkedIn with a specific, concise message: "Hi, I'm a junior at [University] exploring PM. I read your blog post about [topic] and had a follow-up question. Would you have 15 minutes this week?" Most will say yes. Build relationships before you need a referral, and the referrals will come naturally when positions open up.`,
  },
  {
    title: 'Consulting Interview Frameworks You Must Know',
    category: 'industry',
    publishedAt: '2026-01-05',
    readTime: 8,
    coverImage: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=400&q=80',
    excerpt: 'Case interviews at McKinsey, BCG, and Bain follow predictable patterns. Master these frameworks and you will structure any business problem like a seasoned consultant.',
    content: `Consulting case interviews are intimidating because they simulate real client engagements in 30 minutes. The interviewer presents a business problem — declining profits, market entry decision, operational inefficiency — and expects you to structure, analyze, and recommend a path forward. The good news: with the right frameworks, you can approach any case systematically.

The Profitability Framework is the most common starting point. When told "Our client's profits have declined 20 percent," decompose the problem: Profit = Revenue minus Costs. Revenue = Price times Quantity. Costs = Fixed plus Variable. Walk through each lever: has price changed? Has volume dropped? Have costs increased? This structured breakdown prevents you from jumping to conclusions and ensures you explore the full problem space.

For market entry cases ("Should our client enter the Indian smartphone market?"), use the Market Attractiveness framework. Evaluate four dimensions: Market Size and Growth, Competitive Landscape, Customer Needs, and the Client's Capabilities. Size the market with a top-down or bottom-up estimation, identify key competitors and their share, understand what customers in that market value, and assess whether the client has the resources, brand, and distribution to win.

The most underrated skill in case interviews is not the framework itself — it is the synthesis. After 20 minutes of analysis, the interviewer will ask: "So what would you recommend?" Your answer must be a concise, actionable recommendation with supporting data. Practice the "Answer First" approach: "I recommend the client enter the market through a joint venture with a local distributor, targeting the mid-price segment. Three reasons support this: first, the mid-segment is growing at 15 percent annually with fewer competitors. Second, a JV reduces upfront capital requirements by 60 percent. Third, the client's brand recognition in adjacent markets provides a credible entry point."

Practice at least 40 to 50 cases before your interviews. Use a mix of solo practice (VIRA's case mode), peer practice with classmates, and professional coaching. Record yourself and review the recordings — you will catch structural gaps, filler words, and pacing issues that you cannot notice in the moment.`,
  },
  {
    title: 'Design Interview: Portfolio Presentation Tips',
    category: 'industry',
    publishedAt: '2026-01-02',
    readTime: 6,
    coverImage: 'https://images.unsplash.com/photo-1558655146-9f40138edfeb?w=400&q=80',
    excerpt: 'Your portfolio review is the most critical 20 minutes of a design interview. Learn how to present your work, handle tough questions, and leave a lasting impression.',
    content: `In a design interview, your portfolio is not just a gallery of pretty screens — it is evidence of how you think. Recruiters and design leads are evaluating your process, your reasoning, your ability to handle constraints, and your storytelling skills. How you present matters as much as what you present.

Select two to three projects maximum. You have about 20 minutes, and depth beats breadth. Choose projects that demonstrate different skills: one showing end-to-end product thinking (research through launch), one showing visual craft and interaction detail, and one showing collaboration or systems-level work (design systems, cross-team projects). If you are a student, class projects and personal projects are perfectly acceptable — what matters is the rigor of your process.

Structure each case study as a story arc: Context (who was the user, what was the problem, what were the constraints), Process (how you researched, ideated, and iterated), Decision Points (where you faced trade-offs and how you chose), and Outcome (what changed, what you learned). Spend the most time on Decision Points — this is where interviewers see your critical thinking. "I had two directions: A prioritized speed, B prioritized comprehensiveness. I chose A because user research showed that 80 percent of users abandon the flow if it takes more than 90 seconds."

Prepare for interruptions. Design interviewers will ask probing questions mid-presentation: "Why did you choose that color?" "What did users say about this flow?" "What would you do differently?" Do not get flustered. Welcome these questions — they are a sign the interviewer is engaged. Answer concisely and return to your narrative. If you do not have an answer, say so honestly: "I did not test that specific variant, but my hypothesis is X and here is how I would validate it."

Close each project with reflection. What would you do differently with more time or resources? What did you learn about yourself as a designer? This shows intellectual humility and growth mindset — two traits that design teams consistently rank as more important than raw skill.`,
  },

  /* ╔══════════════════════════════════════════╗
     ║  SOFT SKILLS TOOLKIT (7 articles)        ║
     ╚══════════════════════════════════════════╝ */
  {
    title: 'The STAR Method Explained (With Examples)',
    category: 'soft',
    publishedAt: '2026-01-28',
    readTime: 7,
    coverImage: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=400&q=80',
    excerpt: 'The STAR method is the gold standard for answering behavioral interview questions. Learn it once, apply it everywhere — with three full worked examples inside.',
    content: `Every behavioral interview question is an invitation to tell a story. The STAR method — Situation, Task, Action, Result — gives you a repeatable structure that ensures your stories are clear, concise, and compelling. Once you internalize it, you will never ramble through a behavioral answer again.

Situation: Set the scene in two to three sentences. Where were you working? What was the project? What was the broader context? Keep it tight — the interviewer needs just enough background to understand the stakes. "During my summer internship at a fintech startup, the marketing team was launching a new product but discovered three days before launch that the landing page conversion rate in testing was 40 percent below target."

Task: Clarify your specific role and responsibility. What were you asked to do? What was your ownership? "As the only design intern, I was asked to diagnose the UX issues and propose fixes within 48 hours so the launch could proceed on schedule."

Action: This is the heart of your answer and should get the most airtime. Describe what you specifically did — not what the team did. Use active language: "I conducted," "I proposed," "I redesigned." Walk through your decision-making process, the tools you used, and how you collaborated. "I ran five guerrilla usability tests with students on campus, identified three friction points in the checkout flow, redesigned the form to reduce it from four steps to two, and presented the mockups to the head of product that evening."

Result: Quantify the outcome whenever possible. "The redesigned page launched on time and achieved a 22 percent higher conversion rate than the original target. The head of product mentioned it during the all-hands meeting, and I was invited back for a full-time role after graduation." If the outcome was not a clear win, share what you learned and how you applied that lesson later — interviewers respect honesty and growth.

Pro tip: prepare five to seven STAR stories that cover different competencies — leadership, teamwork, failure, conflict resolution, innovation. Most behavioral questions can be answered by adapting one of these core stories with minor adjustments.`,
  },
  {
    title: 'How to Reduce Filler Words in 7 Days',
    category: 'soft',
    publishedAt: '2026-01-18',
    readTime: 5,
    coverImage: 'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?w=400&q=80',
    excerpt: 'Um, like, you know — filler words undermine your credibility. This 7-day action plan will cut your filler count dramatically without making you sound robotic.',
    content: `Filler words are vocal placeholders — sounds like "um," "uh," "like," "you know," and "so" that we insert when our brain is searching for the next thought. Everyone uses them, but excessive fillers in an interview can signal nervousness, lack of preparation, or unclear thinking. The good news: you can reduce them significantly in just one week with deliberate practice.

Day 1 and 2: Awareness. Record yourself answering three common interview questions and transcribe the recordings. Highlight every filler word. Count them. Most people are shocked — the average speaker uses 5 to 8 fillers per minute in casual conversation, but nerves can push this above 15 in interviews. Knowing your baseline is the foundation of improvement.

Day 3 and 4: The Pause Swap. Every filler word is a missed opportunity for a powerful pause. When you feel an "um" coming, close your mouth and let silence fill the space instead. This feels uncomfortable at first, but listeners perceive pauses as confidence and thoughtfulness. Practice with a partner: have them ring a bell or clap every time you use a filler. This real-time awareness interrupts the automatic habit.

Day 5 and 6: Structured Thinking. Fillers often appear when you are thinking and talking simultaneously. The fix is to separate these two processes. When asked a question, take a full two-second pause to organize your thoughts, then begin speaking with purpose. Have your first sentence mentally composed before you open your mouth. This "think, then speak" discipline eliminates the most common filler triggers.

Day 7: Integration. Do a full mock interview (with VIRA or a friend) and track your filler count. Compare it to Day 1. Most students see a 40 to 60 percent reduction in just one week. The key is maintenance: continue recording yourself weekly and reviewing the data. Like any habit, filler words will creep back if you stop paying attention. Make the pause your signature — it is one of the most underrated interview superpowers.`,
  },
  {
    title: 'Dealing with Interview Anxiety: Tips from Psychologists',
    category: 'soft',
    publishedAt: '2026-01-12',
    readTime: 8,
    coverImage: 'https://images.unsplash.com/photo-1544027993-37dbfe43562a?w=400&q=80',
    excerpt: 'Interview anxiety affects nearly everyone, but it does not have to control you. Clinical psychologists share evidence-based strategies to manage nerves and perform at your best.',
    content: `Interview anxiety is not a weakness — it is your body's natural response to a high-stakes social evaluation. Your brain perceives the interview as a threat, triggering the fight-or-flight system: elevated heart rate, shallow breathing, sweaty palms, and a narrowing of attention. Understanding this physiology is the first step to managing it.

Cognitive reframing is the most effective long-term strategy, according to psychologists. Instead of telling yourself "I am so nervous," reframe the sensation: "I feel energized because this matters to me." Research by Harvard psychologist Alison Wood Brooks found that participants who reframed anxiety as excitement performed significantly better in public speaking tasks than those who tried to calm down. The physiological state is nearly identical — your body is already activated, so channel it.

Box breathing is a rapid-onset tool for acute anxiety. Before the interview begins, breathe in for four counts, hold for four counts, exhale for four counts, hold for four counts. Repeat four times. This activates the parasympathetic nervous system, slowing your heart rate and restoring cognitive clarity within 90 seconds. Navy SEALs use this technique before high-stakes operations — it works in job interviews too.

Preparation-based confidence is different from hope-based confidence. Anxiety shrinks when your brain has evidence that you are ready. Complete at least 10 practice sessions before a real interview. Each session deposits a small amount of evidence into your confidence bank. By the time you sit across from the interviewer, your subconscious has proof: "I have done this before. I know what to say. I can handle surprises."

Finally, normalize imperfection. No interview is flawless. If you stumble on a question, acknowledge it briefly — "Let me rethink that" — and course-correct. Interviewers are not looking for perfection; they are looking for someone who can think on their feet, recover gracefully, and maintain composure. Sometimes your best interview moment comes right after your worst.`,
  },
  {
    title: 'Body Language Secrets for Video Interviews',
    category: 'soft',
    publishedAt: '2026-01-07',
    readTime: 6,
    coverImage: 'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=400&q=80',
    excerpt: 'Your body communicates more than your words. Master these nonverbal cues to project confidence, warmth, and professionalism — even through a laptop screen.',
    content: `Studies show that 55 percent of communication is nonverbal, 38 percent is vocal tone, and only 7 percent is the actual words you say. In a video interview, your body language is compressed into a small rectangle, which means every gesture and expression is amplified. Getting this right can dramatically shift how the interviewer perceives you.

Posture is your foundation. Sit upright but not rigid. Lean forward slightly — about 10 to 15 degrees — to signal engagement and interest. Leaning back reads as disengaged or overly casual. Plant both feet flat on the floor (this naturally aligns your spine) and keep your shoulders relaxed but open. Avoid crossing your arms, which unconsciously signals defensiveness.

Hand gestures add dynamism to your answers. Keep your hands visible and use natural, contained gestures to emphasize points. Think of your gesture space as a box between your shoulders and your waist — anything outside that zone looks frantic on camera. When listing points ("First... second... third..."), use your fingers to reinforce the structure visually. When you are not gesturing, rest your hands lightly on the desk or in your lap.

Your facial expressions should match your content. When you talk about a challenge you overcame, let your face show the weight of the problem before brightening when you describe the solution. When the interviewer is speaking, nod occasionally and maintain a soft, attentive expression. Avoid the "frozen face" trap — a completely still face reads as robotic or uninterested on camera.

Micro-behaviors matter too. Avoid touching your face, playing with a pen, or fidgeting with jewelry. These self-soothing behaviors signal nervousness and distract from your message. If you tend to fidget, give your hands a job: hold a pen lightly or rest your fingertips together in a steeple position, which conveys calm authority. Practice your setup with a two-minute recording before every interview and watch it back to catch any habits you might not notice in the moment.`,
  },
  {
    title: 'How to Structure Any Answer in 60 Seconds',
    category: 'soft',
    publishedAt: '2026-01-03',
    readTime: 5,
    coverImage: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=400&q=80',
    excerpt: 'Long, rambling answers lose the interviewer. Learn the 60-second answer formula that keeps every response tight, structured, and impactful.',
    content: `The number one complaint interviewers have about candidates is rambling. A three-minute answer might contain great content, but if the structure is unclear, the listener loses the thread and walks away with a vague impression. The 60-second answer formula solves this by forcing clarity and conciseness.

The formula has three parts: Headline, Evidence, and Insight. The Headline is your answer in one sentence — the main point you want the interviewer to walk away with. The Evidence is a specific example, data point, or story that supports the headline. The Insight is what you learned, how it connects to the role, or why it matters.

Here is an example. Question: "What is your greatest strength?" Headline: "I am exceptionally good at simplifying complex information for non-technical audiences." Evidence: "In my last internship, I was asked to present our machine learning pipeline to the sales team. I translated the algorithm into a simple analogy about sorting mail, created a one-page visual, and ran a 15-minute interactive session. Afterward, the sales team used that analogy to explain the product's AI capabilities to three enterprise clients, contributing to two closed deals." Insight: "I have learned that the ability to bridge technical and non-technical teams is often the bottleneck in organizations, and it is a skill I actively cultivate."

That answer takes about 45 seconds to deliver and leaves the interviewer with a clear understanding of your strength, evidence to believe it, and a connection to business impact. Compare that to a two-minute ramble that touches on five different strengths without depth.

Practice this formula on ten common interview questions. Time yourself. If your answer exceeds 90 seconds, cut the weakest sentence. Over time you will develop an instinct for what to include and what to edit, and your interviewing style will feel polished and decisive.`,
  },
  {
    title: 'The Power of Pausing: Why Silence is Okay',
    category: 'soft',
    publishedAt: '2025-12-29',
    readTime: 4,
    coverImage: 'https://images.unsplash.com/photo-1506784983877-45594efa4cbe?w=400&q=80',
    excerpt: 'Most candidates fear silence in interviews. But strategic pauses can make you sound more confident, thoughtful, and authoritative — here is the science behind why.',
    content: `Silence feels dangerous in an interview. When a question lands and your mind goes blank for even two seconds, panic sets in: "They think I do not know the answer. I am losing them. Say something, anything." So you fill the gap with filler words or start talking before your thoughts are organized. The result: a messy answer that undermines your credibility.

Here is the truth: a two to three second pause after hearing a question is perceived as thoughtfulness, not ignorance. Research from the University of Michigan found that speakers who paused before answering were rated as more competent and more credible than those who responded immediately. The pause signals to the listener: "This person is taking my question seriously enough to think before they speak."

Strategic pauses within your answer are equally powerful. When you transition from one idea to the next, a one-second pause creates emphasis and gives the listener time to absorb what you just said. Think of punctuation in writing — a period is a full stop that separates ideas. Your pauses serve the same function in speech. Without them, your words blur together into an undifferentiated stream.

The key is intentionality. An intentional pause — where you maintain eye contact, keep a composed expression, and breathe — reads as confident. An accidental pause — where you look down, furrow your brow, and say "uhhh" — reads as lost. Practice the difference by recording yourself. Deliver an answer, insert deliberate pauses, and watch the playback. Notice how the pauses actually elevate your answer rather than weaken it.

Start small. In your next practice session, set one rule: after every question, count "one Mississippi, two Mississippi" before speaking. That is your baseline pause. As you get comfortable, experiment with longer pauses and mid-answer pauses. Within a few sessions, silence will become one of your most powerful communication tools.`,
  },
  {
    title: "Voice Modulation: Sound Confident Even When You're Not",
    category: 'soft',
    publishedAt: '2025-12-24',
    readTime: 6,
    coverImage: 'https://images.unsplash.com/photo-1478737270239-2f02b77fc618?w=400&q=80',
    excerpt: 'Your voice reveals more than your words. Learn to control pitch, pace, and volume to project authority and warmth — even when your nerves are screaming inside.',
    content: `Your voice is an instrument, and most people play it on one note. In a high-stakes interview, nervousness tends to push your pitch higher, your pace faster, and your volume quieter — exactly the opposite of what conveys confidence. The good news: vocal presence is a learnable skill, and even small adjustments create a dramatic difference in how you are perceived.

Pitch is the most immediate credibility signal. A lower, resonant pitch is universally associated with authority and trustworthiness. Nervousness raises your pitch because tension tightens the vocal cords. To counteract this, take a deep belly breath before speaking — this relaxes the larynx and allows your voice to settle into its natural, lower register. Hum for five seconds before your interview starts; this warms up your vocal cords and helps you find your natural pitch.

Pace control keeps your listener engaged. The ideal interview pace is 130 to 160 words per minute. When you are nervous, you unconsciously speed up because your brain wants to "get it over with." But fast speech sounds anxious and makes your content harder to follow. Conversely, slowing down too much can sound condescending. The trick is deliberate variation: speed up slightly when delivering exciting or enthusiastic content, slow down when making an important point. This dynamic range holds attention far better than a monotone pace.

Volume is the forgotten variable. Many candidates speak at a uniform volume throughout the interview, which sounds flat. Practice projecting from your diaphragm rather than your throat — imagine speaking to someone 10 feet away even though the microphone is two feet from your face. Then use volume variation for emphasis: drop your volume slightly when sharing something personal or vulnerable, raise it when delivering a key result or takeaway. This creates an audio landscape that is inherently more engaging.

Record yourself answering three questions, once in your "normal" voice and once with deliberate modulation. Play both back to back. The difference will surprise you — and it will motivate you to make voice work a permanent part of your interview preparation routine.`,
  },

  /* ╔══════════════════════════════════════════╗
     ║  SUCCESS STORIES (6 articles)            ║
     ╚══════════════════════════════════════════╝ */
  {
    title: 'How Rahul Used AI Practice to Land a Job at Google',
    category: 'stories',
    publishedAt: '2026-01-25',
    readTime: 5,
    coverImage: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&q=80',
    excerpt: 'Rahul was rejected three times before discovering AI-powered interview practice. Four weeks and 28 sessions later, he received an offer from Google — here is exactly what he did differently.',
    content: `Rahul Mehta was a computer science senior at a mid-tier university with solid grades but a string of rejections from top tech companies. After his third rejection — this time from Google — he sat in his dorm room and asked himself an honest question: "Am I actually practicing, or am I just hoping I will magically improve?"

The answer was uncomfortable. Rahul had been reading interview guides and watching YouTube videos for months, but he had never actually spoken his answers out loud under interview-like conditions. He knew the theory of STAR answers. He could explain system design on paper. But when a real interviewer asked a question, his mind went blank, his voice went quiet, and his answers meandered.

He signed up for VIRA and committed to a simple plan: one practice session every morning before class for four weeks. He focused on one skill per week. Week one was answer structure — he practiced delivering every answer using the Headline-Evidence-Insight framework until it became automatic. Week two was vocal confidence — he worked on projecting his voice, eliminating filler words, and using strategic pauses. Week three was system design — he practiced at VIRA's whiteboard mode, talking through architectures out loud. Week four was full simulations — complete interview sessions with mixed question types.

The data told the story. His VIRA confidence score rose from 42 in session one to 78 in session 28. His average filler count dropped from 11 per minute to 3. His answer structure score went from 51 to 88. But more importantly, Rahul felt the difference. Walking into his Google re-interview, he felt calm, prepared, and genuinely excited to talk about his work.

He received his offer letter 10 days later. When asked what changed, Rahul says: "I stopped studying for interviews and started practicing for interviews. That shift — from passive learning to active repetition — made all the difference."`,
  },
  {
    title: "From 5 Rejections to 3 Offers: A Student's Journey",
    category: 'stories',
    publishedAt: '2026-01-19',
    readTime: 6,
    coverImage: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=400&q=80',
    excerpt: 'Ananya got rejected five times in two months. Instead of giving up, she overhauled her entire approach — and received three offers in the same week.',
    content: `Ananya Sharma kept a spreadsheet of her interview results. It was painful to maintain: Company A — rejected after round two. Company B — ghosted. Company C — positive feedback but "went with another candidate." Company D — rejected after the final round. Company E — rejected before even getting an interview. Five entries, zero offers, and a confidence level approaching zero.

The turning point came when a career counselor asked her to record herself answering three common interview questions. Watching the playback was revelatory. Ananya was smart, articulate in casual conversation, and deeply knowledgeable about her field. But in interview mode, she transformed: her voice flattened, her stories lacked structure, and she ended every answer with a trailing "so, yeah..." that undermined her closing impact.

She built a six-week recovery plan. Weeks one and two: she rewrote her five core stories using the STAR framework and timed each one to stay under 90 seconds. She practiced these stories until she could deliver them naturally without sounding rehearsed — the key was varying the details slightly each time. Weeks three and four: she focused on delivery. She recorded daily practice sessions, identified her specific anxiety triggers (technical follow-ups and "tell me about a failure" questions), and practiced those question types until they no longer spiked her heart rate.

Weeks five and six were full integration. She scheduled calls with three professionals in her target roles (found through LinkedIn) and treated them as practice interviews. Their feedback confirmed what her VIRA scores showed: she was now structured, composed, and engaging.

She re-entered the market with three new applications. All three advanced to final rounds. All three resulted in offers. She accepted a role at a company she genuinely loved, and the spreadsheet that once represented failure became evidence of persistence. "The five rejections were not the problem," Ananya says. "They were the expensive tuition I paid to learn how to interview properly."`,
  },
  {
    title: "Priya's Story: Introvert to Interview Champion",
    category: 'stories',
    publishedAt: '2026-01-13',
    readTime: 5,
    coverImage: 'https://images.unsplash.com/photo-1580894894513-541e068a3e2b?w=400&q=80',
    excerpt: 'Priya always thought being introverted was a liability in interviews. She discovered it was actually her greatest strength — once she learned to leverage it.',
    content: `Priya Nair is quiet by nature. In group settings she listens more than she speaks, and she processes information internally before forming an opinion. For years, she believed this made her a terrible interview candidate. "Extroverts are better at interviews," she told herself. "They are naturally charismatic, they think on their feet, and they fill silences comfortably."

Her first two interviews confirmed her fears. She gave short answers, avoided eye contact, and felt physically uncomfortable being the center of attention. Both were rejections. She almost decided to pursue paths that did not require interviews — freelancing, academic research — anything to avoid the ordeal.

Then she read an article about how many CEOs and successful leaders are introverts. The realization shifted her perspective: introversion is not the absence of communication skill. It is a different communication style — one characterized by depth over breadth, thoughtfulness over spontaneity, and listening over talking. These are valuable interview qualities.

She redesigned her preparation around her strengths. Instead of trying to be chatty and energetic, she leaned into her natural style. She prepared deeply researched answers with specific data points — something introverts excel at. She used the pause as a power tool rather than fighting it. She prepared thoughtful questions for the interviewer that showed she had listened carefully during the conversation. And she practiced specifically with VIRA, where there was no social pressure to perform — just her, the screen, and the opportunity to iterate in private.

Three months and 35 practice sessions later, Priya walked into her dream company's interview and delivered the best performance of her life. Not because she had become an extrovert, but because she had built a system that amplified who she already was. She received the offer. "I stopped trying to be someone I am not," she says. "And ironically, that is when I became the most compelling version of myself."`,
  },
  {
    title: 'Career Switcher: From Teacher to UX Designer',
    category: 'stories',
    publishedAt: '2026-01-06',
    readTime: 7,
    coverImage: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&q=80',
    excerpt: 'After six years of teaching, Meera made the leap to UX design. She had no portfolio, no connections in tech, and one shot to prove herself. Here is how she did it.',
    content: `Meera Joshi spent six years teaching high school science in Pune. She loved her students but felt increasingly drawn to design — she spent her evenings redesigning apps on Figma, took online courses on UX research, and started seeing everything through the lens of user experience. At 28, she decided to make the jump.

The challenge was credibility. She had no formal design degree, no industry portfolio, and no professional network in tech. Her teaching experience felt irrelevant on paper. But a mentor told her something that changed her framing: "Teaching is UX design. You research your users (students), design experiences (lessons), test and iterate (exams and feedback), and measure outcomes (learning). You have been doing this for six years."

Meera rebuilt her story around this framing. She created a portfolio with three projects: a redesign of her school's parent communication system (a real product she built and tested with 200 parents), a concept project for a language-learning app (showing her research-to-prototype process), and a case study of how she redesigned her classroom's physical layout to reduce student confusion during lab experiments (demonstrating systems thinking in a non-digital context).

For interview preparation, she used VIRA daily for three weeks. Her biggest challenge was not design knowledge — it was the transition narrative. "Why should we hire a teacher?" She practiced her answer until it was airtight: "Because I have spent six years studying how people learn, where they get confused, and how to design experiences that guide them from uncertainty to understanding. That is the essence of UX design. I just happened to practice it in a classroom instead of a screen."

She applied to 12 companies, got callbacks from 5, and received two offers. She accepted a junior UX designer role at a health-tech startup. Six months in, her manager told her: "Your teaching background is not a liability. It is your superpower. You think about the user more empathetically than anyone on the team."`,
  },
  {
    title: 'The Shy Developer Who Became a Tech Lead',
    category: 'stories',
    publishedAt: '2025-12-30',
    readTime: 6,
    coverImage: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=400&q=80',
    excerpt: 'Arjun barely spoke in meetings and dreaded presentations. Two years later he was leading a team of eight engineers. Here is the communication framework that transformed him.',
    content: `Arjun Kapoor wrote beautiful code. His pull requests were clean, his architecture decisions were sound, and his debugging instincts were uncanny. But in meetings, he was invisible. He sat quietly, typed answers in Slack instead of speaking them, and declined every opportunity to present at demos or all-hands meetings. His manager gave him consistent feedback: "Your technical work is excellent, but your communication is holding you back from the next level."

Arjun knew his manager was right, but knowing and doing are different things. Speaking up in a room of 15 people triggered intense anxiety — his throat tightened, his thoughts scattered, and he felt like everyone was judging him. He started researching communication techniques and stumbled onto the concept of "expanding your comfort zone in controlled increments."

He built a 90-day plan with four phases. Phase one (weeks 1 to 3): daily one-minute voice notes to himself — summarizing what he worked on that day as if explaining to a teammate. Phase two (weeks 4 to 6): sharing those summaries verbally in one-on-one meetings with his manager. Phase three (weeks 7 to 9): contributing one prepared comment in every team meeting — he would write the comment before the meeting and simply read it. Phase four (weeks 10 to 12): leading one sprint retrospective and one technical design review.

He supplemented this with VIRA practice sessions twice a week, specifically targeting presentation mode. The AI gave him feedback on his pace (too fast), his volume (too soft), and his filler words (mostly "so" and "basically"). Seeing the metrics drop session over session gave him concrete proof that he was improving — not just hoping.

By month three, the transformation was visible. He was volunteering for design reviews, leading sprint planning, and even presenting a technical deep-dive at the monthly engineering forum. His manager promoted him to tech lead within six months. "I used to think communication was a talent you either had or you did not," Arjun says. "Now I know it is a skill — and like any skill, it responds to systematic practice."`,
  },
  {
    title: 'First-Gen Student Lands Dream Job at Big 4',
    category: 'stories',
    publishedAt: '2025-12-22',
    readTime: 5,
    coverImage: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=400&q=80',
    excerpt: 'As the first in his family to attend college, Vikram had no professional network, no interview coaching, and no idea how corporate hiring works. He figured it out anyway.',
    content: `Vikram Patel was the first person in his family to attend a four-year university. His parents ran a small grocery store, and the concept of "networking" or "behavioral interviews" was as foreign to them as it was to him. When his classmates talked about their parents' connections at firms or their interview coaching sessions, Vikram felt a gap that no amount of textbook knowledge could bridge.

His first interview was at a Big 4 accounting firm. He wore his only formal shirt, arrived 30 minutes early, and froze when the interviewer asked: "Tell me about yourself." He had never practiced this. He rambled for four minutes, covering everything from his childhood to his favorite class. The rejection email arrived two days later.

Rather than retreating, Vikram approached the problem systematically — the same way he approached coursework. He broke "interviewing" down into learnable components: answer structure, vocal delivery, professional narrative, and company research. He found free resources for each: YouTube videos for theory, VIRA for practice, and his university's career center for feedback (he went every week, even when the line was long and the slots were short).

The narrative piece was the hardest and most important. He had to learn to tell his story not with apology ("I do not have connections") but with pride ("I built everything from scratch"). His revised "Tell me about yourself" became: "I am a first-generation college student studying accounting. I chose this field because growing up I watched my parents manage a business without formal financial training, and I saw how the right financial guidance could change a family's trajectory. That experience drives my passion for helping organizations make better financial decisions."

He practiced that answer 50 times until it felt natural. When the next Big 4 opportunity came, he delivered it with conviction. The partner interviewing him leaned forward and said: "That is one of the most compelling motivations I have heard." He received the offer that week. "Being first-generation is not a disadvantage," Vikram says now. "It is the origin story that makes everything else you have achieved more impressive."`,
  },

  /* ╔══════════════════════════════════════════╗
     ║  CAREER TRENDS & AI (7 articles)         ║
     ╚══════════════════════════════════════════╝ */
  {
    title: 'Will AI Replace My First Job? (Honest Answer)',
    category: 'trends',
    publishedAt: '2026-01-20',
    readTime: 7,
    coverImage: 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=400&q=80',
    excerpt: 'The headlines scream about AI taking jobs. But the reality for new graduates is more nuanced — and more optimistic — than the clickbait suggests.',
    content: `Every new wave of technology triggers the same fear: "Will this replace me?" The cotton gin, the assembly line, the spreadsheet, the internet — each one eliminated certain jobs while creating entirely new categories of work. AI is no different, but the transition dynamics matter enormously if you are entering the workforce right now.

The honest short answer: AI will not replace your first job. It will reshape it. Entry-level roles in 2026 look different from 2020 not because positions were eliminated but because the tasks within those positions have shifted. A junior analyst no longer manually cleans data in Excel — they use AI tools to clean it in seconds and spend their time interpreting results, building narratives, and presenting recommendations to stakeholders. The role still exists. The skills required have evolved.

The jobs most resistant to AI displacement share three characteristics: they require human judgment under ambiguity, they involve building trust and relationships, and they demand creative problem-solving in novel situations. Notice that these are not specific job titles — they are capabilities. A customer success manager who builds deep client relationships is harder to automate than one who just sends templated check-in emails. A software engineer who designs elegant architectures for new problem domains is harder to automate than one who writes boilerplate CRUD endpoints.

The takeaway for students: invest in the skills that amplify AI rather than compete with it. Learn to use AI tools proficiently — this is table stakes. But also develop your communication, critical thinking, emotional intelligence, and creative problem-solving. These are the moats that will keep you valuable regardless of how the technology evolves.

The graduates who will thrive in the AI era are not the ones who fear the technology or ignore it. They are the ones who say: "I understand what AI can do, I know what it cannot do, and I am building the human skills that fill the gap."`,
  },
  {
    title: 'Networking on LinkedIn for Introverts',
    category: 'trends',
    publishedAt: '2026-01-15',
    readTime: 6,
    coverImage: 'https://images.unsplash.com/photo-1611944212129-29977ae1398c?w=400&q=80',
    excerpt: 'You do not need to be outgoing to build a powerful professional network. LinkedIn offers introverts a unique advantage — here is how to use it strategically.',
    content: `Networking feels like an extroverted activity: cocktail parties, small talk, and bold cold emails. For introverts, this version of networking is exhausting and inauthentic. But LinkedIn offers a different arena — one where introverts actually have a structural advantage.

The introvert's edge is written communication. While extroverts shine in spontaneous conversation, introverts often excel at thoughtful, well-crafted writing. LinkedIn is a writing platform. Every post you publish, every comment you leave, and every message you send is an opportunity to demonstrate your thinking without the real-time pressure of face-to-face interaction.

Start by optimizing your profile. Your headline should not just state your title — it should communicate your value proposition: "Computer Science Student Passionate About Building Accessible Healthcare Technology" is more compelling than "Student at XYZ University." Your About section is your story — use the narrative arc from your interview preparation: who you are, what drives you, and where you are heading.

Next, build visibility through consistent commenting. You do not need to publish posts to build a network. Find 10 professionals in your target industry, follow them, and leave one thoughtful comment per day on their posts. Not "Great post!" but substantive engagement: "This resonates with something I learned in my capstone project — when we tested X approach, we found Y result, which supports your point about Z." This positions you as a thoughtful contributor without requiring the vulnerability of publishing your own content.

When you are ready to reach out directly, use the "compliment plus question" formula: "Hi [Name], I read your article about [topic] and found your point about [specific detail] particularly insightful. I am a student exploring [field] and would love to hear your perspective on [specific question]. Would you have 15 minutes this month?" This message works because it is specific, respectful of time, and demonstrates that you did your homework. People love being asked thoughtful questions.`,
  },
  {
    title: 'Building an AI-Ready Resume in 2026',
    category: 'trends',
    publishedAt: '2026-01-09',
    readTime: 8,
    coverImage: 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?w=400&q=80',
    excerpt: 'Most resumes are screened by AI before a human ever sees them. Learn how to write a resume that passes automated filters while still impressing the hiring manager on the other side.',
    content: `In 2026, approximately 75 percent of resumes are filtered by Applicant Tracking Systems (ATS) before a human recruiter ever reads them. These AI systems scan for keyword matches, formatting consistency, and relevance signals. If your resume does not pass the algorithmic screen, your skills and experience are invisible — no matter how impressive they are.

Keyword optimization is the foundation. Study the job description carefully and mirror its language in your resume. If the posting says "cross-functional collaboration," use that exact phrase — not "worked with different teams." ATS systems match on specific strings, and while newer systems understand synonyms to some degree, exact matches score higher. Create a "keyword cloud" for each application: list the top 15 terms from the job description and ensure each one appears naturally in your resume.

Formatting matters more than design. Clean, single-column layouts with standard section headers (Experience, Education, Skills, Projects) parse reliably across ATS platforms. Avoid tables, text boxes, headers/footers, images, and multi-column layouts — these often cause parsing errors that scramble your content. Use a standard font (Arial, Calibri, or Georgia) at 10 to 12 points. Save as PDF unless the application specifically requests a Word document.

Quantify everything. "Improved website performance" tells the ATS and the human nothing. "Reduced page load time by 40 percent by implementing lazy loading and CDN caching, improving user retention by 12 percent" tells both the AI and the human exactly what you did and why it mattered. Numbers are universally understood by both audiences.

Tailor for each application. This does not mean rewriting your resume from scratch — it means adjusting your bullet points, skills section, and sometimes your summary to align with the specific role. The ROI on this effort is enormous: a tailored resume is three to five times more likely to pass ATS filters than a generic one. Create a master resume with all your experiences, then create targeted versions by selecting the most relevant bullets for each application.

Finally, test your resume. Upload it to a free ATS simulator and see what the system extracts. If your name, contact information, or key experiences are garbled, you have a formatting problem. Fix it before you apply. This five-minute check can prevent weeks of silent rejections.`,
  },
  {
    title: "Remote vs Office: What's Best for Your Career?",
    category: 'trends',
    publishedAt: '2026-01-04',
    readTime: 5,
    coverImage: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=400&q=80',
    excerpt: 'The remote work debate rages on. For early-career professionals, the choice has outsized consequences — here is a framework for making the right decision.',
    content: `The remote versus office debate is not a binary choice — it is a strategic decision that depends on your career stage, learning style, and professional goals. For early-career professionals, the stakes are particularly high because the first three years of your career are when you build foundational skills, professional habits, and network density.

The case for office (especially early in your career): In-person environments offer what researchers call "ambient learning" — the knowledge you absorb passively by overhearing conversations, observing how senior colleagues handle problems, and catching the informal hallway discussions where real decisions happen. This ambient learning is nearly impossible to replicate remotely. You also build stronger relationships faster in person — shared lunches, whiteboard sessions, and casual conversations create trust that takes months to build over Slack.

The case for remote: flexibility, deep work, and broader opportunity access. Remote work eliminates commute time (the average American spends 55 minutes per day commuting), allows you to structure your day around your energy levels, and opens doors to companies in cities where you could not afford to live. For roles that require long stretches of focused work — coding, writing, analysis — remote environments often produce higher output.

A practical framework for deciding: ask yourself three questions. First, "Am I in a role where I learn primarily from others or from solo practice?" Client-facing, management, and collaborative roles benefit more from in-person interaction. Deep technical or creative individual contributor roles may benefit more from remote focus. Second, "How strong is my professional network?" If you are just starting out, the network-building advantage of office presence is hard to replicate. Third, "What is my company's culture?" A remote role at a remote-first company (where all processes and communication are designed for distributed teams) is very different from a remote role at an office-first company where you are an afterthought on every video call.

The best answer for most early-career professionals in 2026 is hybrid: two to three days in the office for collaboration, learning, and visibility, with two to three days remote for focused execution. This is not a compromise — it is the optimal configuration for building both relationships and output during the most formative years of your career.`,
  },
  {
    title: 'Skills That Will Matter in 5 Years',
    category: 'trends',
    publishedAt: '2025-12-28',
    readTime: 6,
    coverImage: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=400&q=80',
    excerpt: 'The job market of 2031 will reward different skills than today. Here are the capabilities worth investing in now — backed by labor market data and expert forecasts.',
    content: `Predicting the future of work is inherently uncertain, but labor economists and workforce researchers have identified several high-confidence trends that will shape skill demand over the next five years. If you are a student today, investing in these areas now gives you a compounding advantage.

AI literacy across all roles. By 2031, proficiency with AI tools will be as expected as proficiency with email is today. This does not mean everyone needs to build machine learning models — it means everyone needs to know how to use AI tools effectively: prompting, evaluating AI output for accuracy, integrating AI into workflows, and understanding when AI should and should not be trusted. Students who graduate knowing how to use AI as a thinking partner will be dramatically more productive than those who either ignore it or use it as a crutch.

Complex problem-solving under ambiguity. As AI handles routine cognitive tasks, humans will be valued for navigating situations where the problem itself is unclear. This requires comfort with uncertainty, the ability to ask good questions, and the judgment to act on incomplete information. You can build this skill through case competitions, research projects, and any experience that forces you to define the problem before solving it.

Cross-cultural communication. The workforce is becoming more global, more diverse, and more distributed. The ability to communicate effectively across cultural contexts — adapting your style, understanding different decision-making norms, and building trust across linguistic and geographic boundaries — will be a premium skill. Seek out international collaborations, study a second language, and expose yourself to working styles different from your own.

Systems thinking. The most valuable professionals in 2031 will be those who see connections between domains. A marketing professional who understands data engineering. A software developer who grasps business strategy. A finance analyst who can speak to product design. The T-shaped professional — deep expertise in one area with broad understanding across adjacent fields — will be the most sought-after profile in every industry.

Emotional resilience. The pace of change is accelerating, and career paths are becoming less linear. The ability to adapt, learn continuously, recover from setbacks, and maintain motivation through uncertainty is not a soft skill — it is a survival skill. Build it through practice: take on challenges that stretch you, reflect on failures with curiosity rather than shame, and develop habits (exercise, sleep, relationships) that sustain your energy through extended periods of change.`,
  },
  {
    title: 'How to Build a Personal Brand (Without Being Cringe)',
    category: 'trends',
    publishedAt: '2025-12-21',
    readTime: 7,
    coverImage: 'https://images.unsplash.com/photo-1557804506-669a67965ba0?w=400&q=80',
    excerpt: 'Personal branding does not require motivational quotes and selfies. Here is a practical, authenticity-first approach that builds credibility without making you uncomfortable.',
    content: `The phrase "personal brand" makes most people cringe — and understandably so. It conjures images of influencers posting motivational quotes against sunset backgrounds, or professionals turning every life event into a LinkedIn humblebrag. But personal branding, at its core, is simply the answer to the question: "What do people say about you when you are not in the room?"

If you do not shape that narrative intentionally, it gets shaped by default — by your resume, your last meeting, or whatever impression you left most recently. Intentional personal branding means deciding what you want to be known for and then consistently demonstrating it through your work, communication, and presence. It does not require being loud, self-promotional, or inauthentic.

Step one: define your positioning. Answer three questions: What am I genuinely good at? What do I care deeply about? What does the market need? The intersection of these three is your brand territory. For example: "I am good at translating technical concepts for non-technical audiences, I care about making technology accessible, and companies increasingly need professionals who bridge engineering and business teams." Your brand: the Translator.

Step two: create evidence. Write about your domain — a short LinkedIn post, a case study, a tutorial, or a project breakdown. You do not need to be a thought leader. You need to be a thought contributor. Share what you are learning, what you are building, and what you are curious about. Frequency matters more than virality: one thoughtful post per week for six months builds more credibility than one viral post that is never followed up.

Step three: be consistent and patient. Your personal brand is not built in a month. It is built through hundreds of small interactions where you show up as the same person: curious, helpful, competent, and genuine. Every email you write, every meeting you attend, every comment you leave contributes to the pattern. Over time, the pattern becomes your reputation, and your reputation becomes your brand. No sunset selfies required.`,
  },
  {
    title: 'The Future of Hiring: What Students Should Know',
    category: 'trends',
    publishedAt: '2025-12-15',
    readTime: 8,
    coverImage: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=400&q=80',
    excerpt: 'The hiring process is being transformed by AI, skills-based assessments, and changing employer priorities. Here is what the next generation of job seekers needs to understand.',
    content: `The hiring process in 2026 barely resembles what it looked like a decade ago, and it will look different again by 2030. Students who understand these shifts can position themselves ahead of the curve instead of being caught off guard.

Trend one: skills-based hiring is overtaking credential-based hiring. A growing number of companies — including Google, Apple, IBM, and major startups — have dropped degree requirements for many roles. They are replacing academic credentials with skills assessments, portfolio reviews, and work-sample tests. For students, this means your demonstrable skills (projects, contributions, certifications) matter more than your institution's name. Build a portfolio of work that shows what you can do, not just what you studied.

Trend two: AI is screening earlier and more comprehensively. Beyond resume parsing, AI now evaluates video interviews, code submissions, and even written communication samples. These systems look for signals that correlate with job performance: communication clarity, structured thinking, emotional stability, and culture alignment. Practicing with AI evaluation tools like VIRA is no longer optional — it is baseline preparation. If you are not comfortable being evaluated by AI, you are not ready for the modern hiring pipeline.

Trend three: the hiring timeline is compressing. Companies are moving faster: some startups go from first contact to offer in under two weeks. This means you need to be "interview-ready" at all times, not just when you see a posting. Maintain an updated resume, keep your stories sharp with regular practice, and have a clear, concise narrative about who you are and what you want ready to deploy at any moment.

Trend four: employer priorities have shifted. Post-pandemic, companies weigh adaptability, self-direction, and communication skills more heavily than traditional markers of achievement. They want to know: Can you work independently? Can you collaborate asynchronously? Can you communicate clearly in writing? Can you adapt when priorities change? Shape your stories and experiences around these themes.

Trend five: the candidate experience is becoming a differentiator. Companies that treat candidates poorly — ghosting, excessive interview rounds, vague timelines — are being publicly called out on platforms like Glassdoor and Blind. As a candidate, factor the interview experience into your evaluation of the company. How they treat you during the hiring process is a preview of how they will treat you as an employee. You are evaluating them as much as they are evaluating you.`,
  },
]

/* ── normalize into CMS-ready objects ── */
const articles = rawArticles.map((raw, idx) => ({
  slug: slugify(raw.title),
  title: raw.title,
  coverImage: raw.coverImage,
  excerpt: raw.excerpt,
  content: raw.content,
  category: raw.category,
  publishedAt: raw.publishedAt,
  readTime: raw.readTime,
  _id: idx + 1,
}))

/* ── public async API ── */

/** Fetch all categories / content pillars. */
export async function getPillars() {
  return pillars
}

/** Fetch the featured article. */
export async function getFeaturedArticle() {
  return featuredArticle
}

/**
 * Fetch articles list with fuzzy search.
 * @param {{ category?: string, search?: string }} opts
 */
export async function getArticles(opts = {}) {
  let result = [...articles]

  if (opts.category && opts.category !== 'all') {
    result = result.filter((a) => a.category === opts.category)
  }

  if (opts.search && opts.search.trim() !== '') {
    const scored = result
      .map((a) => ({ article: a, score: scoreArticle(a, opts.search) }))
      .filter((s) => s.score > 0)
      .sort((a, b) => b.score - a.score)
    result = scored.map((s) => s.article)
  }

  return result
}

/** Fetch a single article by slug (includes featured). */
export async function getArticleBySlug(slug) {
  if (!slug) return null
  const all = [...articles, { ...featuredArticle, _id: 'featured' }]
  return all.find((a) => a.slug === slug) || null
}

/**
 * Live search suggestions — returns top 6 matching articles across all categories.
 */
export async function searchArticles(query) {
  if (!query || query.trim().length < 2) return []

  const allItems = [...articles, { ...featuredArticle, _id: 'featured' }]
  const scored = allItems
    .map((a) => ({ article: a, score: scoreArticle(a, query) }))
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)

  return scored.map((s) => ({
    slug: s.article.slug,
    title: s.article.title,
    category: s.article.category,
    coverImage: s.article.coverImage,
    readTime: s.article.readTime,
    score: s.score,
  }))
}

/**
 * Resolve a pillar/category object by id.
 */
export function resolvePillar(id) {
  return pillars.find((p) => p.id === id) || pillars[0]
}
