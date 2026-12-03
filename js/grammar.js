(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.SnarxivGrammar = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const STOPWORDS = new Set([
    "a", "an", "the", "of", "for", "in", "on", "to", "with", "via", "by",
    "and", "or", "is", "are", "do", "does", "can", "from", "at", "as", "into",
    "under", "without", "through", "over", "towards", "toward", "when", "why",
    "how", "all", "you", "need", "survey", "study", "analysis", "evaluating",
    "benchmarking", "llms", "llm", "agents", "agent", "large", "language", "models"
  ]);

  const LEX = {
    acronymPrefix: [
      "Trace", "Swarm", "Proto", "Cache", "Harness", "Tool", "Drift", "Rollout",
      "Spec", "Prompt", "Context", "Reflex", "Sand", "Route", "Compac", "Verify",
      "Syc", "Judge", "Graph", "Loop", "Plan", "Patch", "Fork", "Sieve", "Pulse"
    ],
    acronymSuffix: [
      "Bench", "Eval", "Guard", "Scope", "Forge", "Sim", "Flow", "Tune", "Probe",
      "Craft", "Net", "RL", "OS", "Pilot", "Lab", "Check", "Warden", "Mesh", "Cast"
    ],
    modifier: [
      "Long-Horizon", "Zero-Shot", "Verifier-Guided", "Speculative", "Hierarchical",
      "Self-Correcting", "Budget-Aware", "Latency-Bounded", "Sandboxed", "Decentralized",
      "Execution-Grounded", "Trajectory-Level", "Test-Time", "Cross-Server", "Asynchronous",
      "Sparse", "Adaptive", "Recursive", "Stateful", "Schema-Constrained", "Tool-Augmented"
    ],
    mechanism: [
      "Context Compaction", "Speculative Tool Calling", "KV-Cache Eviction",
      "Reward Shaping", "Trajectory Pruning", "Prompt Caching", "Reflexion Loops",
      "Mixture-of-Experts Routing", "Test-Time Compute Scaling", "Process Reward Modeling",
      "Sandbox Checkpointing", "Memory Consolidation", "Tool Shadowing Detection",
      "Graph-Structured Orchestration", "Speculative Decoding", "Verifier-Guided Search",
      "Rollout Distillation", "Semantic Compaction", "Agentic Harness Engineering",
      "Token-Budget Allocation", "Dynamic Tool Routing", "Multi-Turn Self-Critique"
    ],
    shortMechanism: [
      "Context Compaction", "Harness Engineering", "Trajectory Pruning",
      "Speculative Tool Use", "KV-Cache Compression", "Test-Time Scaling",
      "Sandbox Rollbacks", "Recursive Prompting", "Verifier Guidance",
      "Tool-Schema Filtering", "Execution Feedback", "Memory Pinning"
    ],
    phenomenon: [
      "Reward Hacking", "Sycophancy Cascades", "Silent Context Drift",
      "Tool-Call Hallucination", "Routing Collapse", "Prompt Injection Propagation",
      "Overthinking Loops", "Specification Gaming", "Verification Laziness",
      "Instruction Amnesia", "Benchmark Contamination", "Sandbox Escape",
      "Agreement Amplification", "Retry Degeneration", "Context Rot"
    ],
    subject: [
      "Coding Agents", "Multi-Agent Swarms", "Computer-Use Agents",
      "Reasoning LLMs", "Agentic RAG Pipelines", "Tool-Using Language Models",
      "Autonomous Software Engineers", "Model Context Protocol Servers",
      "Orchestrator-Worker Systems", "Mixture-of-Experts Models",
      "LLM-as-a-Judge Evaluators", "Enterprise Agent Harnesses"
    ],
    verbIng: [
      "Auditing", "Mitigating", "Benchmarking", "Characterizing", "Uncovering",
      "Scaling", "Accelerating", "Stabilizing", "Diagnosing", "Rethinking",
      "Disentangling", "Quantifying", "Preventing", "Orchestrating", "Stress-Testing"
    ],
    questionVerb: [
      "Understand Their Tool Schemas", "Benefit from Multi-Agent Debate",
      "Need Vector Databases", "Learn from Self-Critique", "Respect Sandbox Boundaries",
      "Use Their Full Context Window", "Stop Thinking When They Should",
      "Verify Their Own Patches", "Remember Compacted Trajectories",
      "Generalize Across Agent Harnesses"
    ],
    subtitleNoun: [
      "An Empirical Study", "A Systematic Evaluation", "A Controlled Study",
      "A Mechanistic Analysis", "A Field Study", "A Benchmark and Analysis",
      "Lessons from Production Traces", "Evidence from Long-Horizon Rollouts"
    ],
    domain: [
      "Autonomous Repository Maintenance", "Multi-Turn Tool Use", "Agentic Code Generation",
      "Production Agent Harnesses", "Long-Horizon Planning", "Web Navigation Agents",
      "Distributed Agent Orchestration", "Real-World Software Engineering",
      "Tool-Augmented Reasoning", "Enterprise MCP Deployments"
    ]
  };

  function pick(arr, rng) {
    return arr[Math.floor(rng() * arr.length)];
  }

  function makeAcronym(rng) {
    const r = rng();
    if (r < 0.72) {
      const a = pick(LEX.acronymPrefix, rng);
      const b = pick(LEX.acronymSuffix, rng);
      if (a.toLowerCase() === b.toLowerCase()) return makeAcronym(rng);
      return rng() < 0.25 ? `${a}-${b}` : `${a}${b}`;
    }
    const letters = ["A", "C", "E", "G", "H", "K", "M", "P", "R", "S", "T", "V"];
    const len = 4 + Math.floor(rng() * 3);
    let out = "";
    for (let i = 0; i < len; i++) out += pick(letters, rng);
    return out;
  }

  const TEMPLATES = [
    {
      weight: 28,
      render: (rng) => `${makeAcronym(rng)}: ${pick(LEX.verbIng, rng)} ${pick(LEX.phenomenon, rng)} in ${pick(LEX.modifier, rng)} ${pick(LEX.subject, rng)}`
    },
    {
      weight: 20,
      render: (rng) => `${makeAcronym(rng)}: ${pick(LEX.modifier, rng)} ${pick(LEX.mechanism, rng)} for ${pick(LEX.subject, rng)}`
    },
    {
      weight: 12,
      render: (rng) => `Towards ${pick(LEX.modifier, rng)} ${pick(LEX.mechanism, rng)} in ${pick(LEX.subject, rng)}`
    },
    {
      weight: 10,
      render: (rng) => `Do LLMs Really ${pick(LEX.questionVerb, rng)}? ${pick(LEX.subtitleNoun, rng)}`
    },
    {
      weight: 8,
      render: (rng) => `${pick(LEX.shortMechanism, rng)} Is All You Need for ${pick(LEX.modifier, rng)} ${pick(LEX.subject, rng)}`
    },
    {
      weight: 8,
      render: (rng) => `When ${pick(LEX.shortMechanism, rng)} Meets ${pick(LEX.phenomenon, rng)}: ${pick(LEX.subtitleNoun, rng)} in ${pick(LEX.subject, rng)}`
    },
    {
      weight: 7,
      render: (rng) => `${pick(LEX.mechanism, rng)} for ${pick(LEX.subject, rng)}: A Survey`
    },
    {
      weight: 7,
      render: (rng) => `Why ${pick(LEX.subject, rng)} Fail Under ${pick(LEX.phenomenon, rng)} — and How ${pick(LEX.shortMechanism, rng)} Helps`
    }
  ];

  const TOTAL_WEIGHT = TEMPLATES.reduce((sum, t) => sum + t.weight, 0);

  function pickTemplate(rng) {
    let roll = rng() * TOTAL_WEIGHT;
    for (const t of TEMPLATES) {
      roll -= t.weight;
      if (roll <= 0) return t;
    }
    return TEMPLATES[0];
  }

  function normalizeTitle(title) {
    return String(title || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function contentTokens(title) {
    return new Set(
      normalizeTitle(title)
        .split(" ")
        .filter((w) => w.length > 2 && !STOPWORDS.has(w))
    );
  }

  function tokenOverlap(a, b) {
    const setA = a instanceof Set ? a : contentTokens(a);
    const setB = b instanceof Set ? b : contentTokens(b);
    if (setA.size === 0 || setB.size === 0) return 0;
    let common = 0;
    for (const tok of setA) {
      if (setB.has(tok)) common++;
    }
    return common / Math.min(setA.size, setB.size);
  }

  function extractPrefix(title) {
    const m = String(title).match(/^([A-Za-z0-9-]{3,18}):/);
    return m ? m[1].toLowerCase() : null;
  }

  function hasClumsyRepetition(title) {
    const words = normalizeTitle(title).split(" ").filter((w) => w.length > 3 && !STOPWORDS.has(w));
    const stems = new Set();
    for (const w of words) {
      const stem = w.slice(0, 6);
      if (stems.has(stem)) return true;
      stems.add(stem);
    }
    return false;
  }

  function buildRealIndex(realItems) {
    const normSet = new Set();
    const prefixSet = new Set();
    const tokenSets = [];
    for (const item of realItems || []) {
      const title = typeof item === "string" ? item : item.title;
      normSet.add(normalizeTitle(title));
      const p = extractPrefix(title);
      if (p) prefixSet.add(p);
      tokenSets.push(contentTokens(title));
    }
    return { normSet, prefixSet, tokenSets };
  }

  function isTooCloseToReal(candidate, realIndex, threshold = 0.58) {
    if (!realIndex) return false;
    const norm = normalizeTitle(candidate);
    if (realIndex.normSet.has(norm)) return true;
    const p = extractPrefix(candidate);
    if (p && realIndex.prefixSet.has(p)) return true;
    const candTokens = contentTokens(candidate);
    for (const realToks of realIndex.tokenSets) {
      if (tokenOverlap(candTokens, realToks) >= threshold) return true;
    }
    return false;
  }

  function generateFake(realIndex, options = {}) {
    const rng = options.rng || Math.random;
    const maxAttempts = options.maxAttempts || 40;
    const usedSet = options.usedSet || null;

    for (let i = 0; i < maxAttempts; i++) {
      const title = pickTemplate(rng).render(rng).replace(/\s+/g, " ").trim();
      if (title.length < 32 || title.length > 125) continue;
      if (hasClumsyRepetition(title)) continue;
      const norm = normalizeTitle(title);
      if (usedSet && usedSet.has(norm)) continue;
      if (isTooCloseToReal(title, realIndex)) continue;
      if (usedSet) usedSet.add(norm);
      return title;
    }
    return "HarnessEval: Quantifying Trajectory Drift in Long-Horizon Tool-Using Agents";
  }

  function generateBatch(count, realItems, rng = Math.random) {
    const realIndex = buildRealIndex(realItems);
    const usedSet = new Set();
    const out = [];
    for (let i = 0; i < count; i++) {
      out.push(generateFake(realIndex, { rng, usedSet }));
    }
    return out;
  }

  return {
    generateFake,
    generateBatch,
    buildRealIndex,
    isTooCloseToReal,
    normalizeTitle,
    tokenOverlap
  };
});

