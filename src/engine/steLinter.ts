// Deterministic UOR-STE1 (uor.ste1.core) vs ASD-STE100 Linter & Benchmark Presets

export interface LintFinding {
  readonly rule: string;
  readonly category: 'structural' | 'pos-collision' | 'contract-verb' | 'weak-modal' | 'actor-binding';
  readonly engine: 'BOTH' | 'UOR-STE1-ONLY';
  readonly token: string;
  readonly message: string;
  readonly line: number;
}

export interface LintReport {
  readonly totalWords: number;
  readonly maskedWords: number;
  readonly sentences: number;
  readonly meanSentenceWords: number;
  readonly maxSentenceWords: number;
  readonly fkglGrade: number;
  readonly semicolons: number;
  readonly longSentences20: number;
  readonly longSentences25: number;
  readonly posCollisions: number;
  readonly contractVerbIssues: number;
  readonly weakModals: number;
  readonly passiveVoiceCount: number;
  readonly asdHardDefects: number;
  readonly uorSte1HardDefects: number;
  readonly actorCoveragePct: number;
  readonly findings: readonly LintFinding[];
}

export interface BenchmarkPreset {
  readonly id: string;
  readonly label: string;
  readonly source: string;
  readonly text: string;
}

export const STE_BENCHMARK_PRESETS: readonly BenchmarkPreset[] = [
  {
    id: 'issue-2855-orig',
    label: 'Issue #2855 (Original uor-r4)',
    source: 'docs/roadmap/items/m3-memory-turn-discriminator-gate.md',
    text: `Post a design note on the issue. It must state: the geometric construction of the discriminator or margin gate; how it avoids softmax and matmul; where in \`action\` it acts (it must return \`Unresolved\`, never change a write into a read); the finite CPU controls (a hand-built compiler where a statement clears the margin and a small-talk turn does not, and a check that real statements still write); and the failure it must not cause, which is refusing true statements.`,
  },
  {
    id: 'issue-2855-asd',
    label: 'Issue #2855 (ASD-STE100 Rewrite)',
    source: 'ASD-STE100 Strict Pass',
    text: `Post a design note on the issue. Include these five items:\n1. State the geometric construction of the discriminator or margin gate.\n2. Show how the gate avoids softmax and matrix multiplication (CHARTER §3.2, §3.3).\n3. Identify where the gate acts in \`SavedCompiler::action\`. The gate must return \`Unresolved\`. It must never change a write into a read.\n4. Define the finite CPU controls. In a hand-built compiler, a true statement must clear the margin. A small-talk turn must not clear the margin. Confirm that true statements still write.\n5. Prove that the gate does not refuse true statements.`,
  },
  {
    id: 'issue-2855-uor-ste1',
    label: 'Issue #2855 (UOR-STE1 Rewrite)',
    source: 'uor.ste1.core@1.0.0 Compliant',
    text: `The agent posts a design-note on the issue.\n1. The design-note declares the geometric construction of the margin-gate.\n2. The design-note declares how the margin-gate excludes softmax and matrix-multiplication (CHARTER §3.2, §3.3).\n3. The margin-gate executes inside \`SavedCompiler::action\`. The margin-gate returns \`Unresolved\` on a rejected turn. The margin-gate guarantees that a write-action does not transition to a read-action.\n4. The harness checks two finite CPU controls on a hand-built compiler. First, the harness checks that a true statement clears the margin. Second, the harness checks that a small-talk turn fails the margin and that true statements write to turn-memory.\n5. The harness checks that the margin-gate does not reject true statements.`,
  },
  {
    id: 'plan-codex-orig',
    label: 'PLAN.md claude-489 (Original)',
    source: 'PLAN.md Dec 4 Owner Note',
    text: `The lab's reading, not the owner's words: the Codex lab (the \`codex/*\` PRs and the NCQ-001S line tagged \`[ncq]\`, an inference) delivers its own PRs through CHARTER §5 item 5 (own exact-head review, then the merge queue) and does not leave them as drafts waiting for another lab; no check, ruleset or charter text changes.`,
  },
  {
    id: 'claude-409-decision',
    label: 'claude-409 DECISION.md (§2 Contradiction)',
    source: 'docs/loop/tasks/written-state-count-model/claude-409/DECISION.md',
    text: `The label is 'count-class, 1B-cell' until bars A, R and B all pass at once. Each close closes a configuration, never a mechanism; the lab must confirm and validate that every run passes audit without a bit-for-bit check failure.`,
  },
];

function stripInlineCode(line: string): string {
  return line.replace(/`[^`]*`/g, ' CODE ');
}

function countSyllables(word: string): number {
  const clean = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!clean) return 0;
  if (clean.length <= 3) return 1;
  const trimmed = clean.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
  const matches = trimmed.match(/[aeiouy]{1,2}/g);
  return matches ? Math.max(1, matches.length) : 1;
}

const NOUN_ONLY_TOKENS = ['state', 'step', 'task', 'proof', 'error', 'gate', 'note'];
const VERB_ONLY_TOKENS = ['check', 'verify', 'call', 'return', 'transition', 'read', 'write', 'close', 'run'];
const BANNED_CONTRACT_VERBS = ['confirm', 'validate', 'ensure', 'audit', 'prove'];
const WEAK_MODALS = ['must', 'shall', 'should', 'could', 'might', 'would'];
const PASSIVE_REGEX = /\b(is|are|was|were|be|been|being)\s+([a-z]+ed|written|read|run|done|seen|known|built|made|found|given|taken|shown)\b/gi;

export function analyzeTextWithSte(rawText: string): LintReport {
  const lines = rawText.split(/\r?\n/);
  const findings: LintFinding[] = [];

  let totalWords = 0;
  let maskedWords = 0;
  let semicolons = 0;
  let longSentences20 = 0;
  let longSentences25 = 0;
  let posCollisions = 0;
  let contractVerbIssues = 0;
  let weakModals = 0;
  let passiveVoiceCount = 0;
  let totalSyllables = 0;
  const sentenceLengths: number[] = [];
  let explicitActorSentences = 0;

  lines.forEach((rawLine, lineIdx) => {
    const lineNum = lineIdx + 1;
    const masked = stripInlineCode(rawLine);

    // 1. Semicolon rule (Rule 8.1)
    const semiMatches = masked.match(/;/g);
    if (semiMatches) {
      semicolons += semiMatches.length;
      findings.push({
        rule: 'ste/semicolon',
        category: 'structural',
        engine: 'BOTH',
        token: ';',
        message: `${semiMatches.length} semicolon(s) pack multiple clauses into one sentence (Rule 8.1).`,
        line: lineNum,
      });
    }

    // Split line into sentences
    const cleanedLine = masked.replace(/^\s*\d+\.\s+/, '');
    const rawSents = cleanedLine
      .split(/(?<=[.!?])\s+|\n+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    const origWords = rawLine.trim().split(/\s+/).filter(Boolean);
    totalWords += origWords.length;

    rawSents.forEach((sent) => {
      const words = sent.replace(/[^\w\s'-]/g, ' ').trim().split(/\s+/).filter(Boolean);
      if (words.length === 0) return;
      maskedWords += words.length;
      sentenceLengths.push(words.length);
      for (const w of words) {
        totalSyllables += countSyllables(w);
      }

      if (words.length > 20) {
        longSentences20++;
      }
      if (words.length > 25) {
        longSentences25++;
        findings.push({
          rule: 'ste/long-sentence',
          category: 'structural',
          engine: 'BOTH',
          token: `${words.length} words`,
          message: `Sentence has ${words.length} words (exceeds 25-word hard cap & 20-word Strict cap).`,
          line: lineNum,
        });
      }

      // Check explicit actor (<The ...> / <Actor> <Present-Verb>)
      const sentForActor = sent.replace(/^(?:First|Second|Third|Next),\s+/i, '');
      const startsWithImperativeOrPassive =
        /^(Post|Include|State|Show|Identify|Define|Confirm|Prove|Do|It)\b/.test(sentForActor) ||
        PASSIVE_REGEX.test(sentForActor);
      PASSIVE_REGEX.lastIndex = 0;
      if (!startsWithImperativeOrPassive) {
        explicitActorSentences++;
      }

      // Passive voice check
      let pMatch: RegExpExecArray | null;
      while ((pMatch = PASSIVE_REGEX.exec(sent)) !== null) {
        passiveVoiceCount++;
        findings.push({
          rule: 'uor-ste1/passive-or-untyped-actor',
          category: 'actor-binding',
          engine: 'UOR-STE1-ONLY',
          token: pMatch[0],
          message: `Passive construction "${pMatch[0]}" omits the executing actor.`,
          line: lineNum,
        });
      }

      // UOR-STE1 POS Disjointness Checks
      // 1) Verb-only tokens used after determiners/prepositions ("a check", "no check", "the read", "a write", "each close", "every run")
      //    Negative lookahead (?!-) preserves valid compound nouns like "write-action" / "read-action".
      const nounUseOfVerbRegex = /\b(?:a|an|the|no|each|every|this|that)\s+(check|verify|call|return|transition|read|write|close|run)\b(?!-)/gi;
      let m: RegExpExecArray | null;
      while ((m = nounUseOfVerbRegex.exec(sent)) !== null) {
        const tok = m[1].toLowerCase();
        if (VERB_ONLY_TOKENS.includes(tok)) {
          posCollisions++;
          findings.push({
            rule: 'uor-ste1/pos-violation',
            category: 'pos-collision',
            engine: 'UOR-STE1-ONLY',
            token: m[0],
            message: `"${tok}" is VERB-only in uor.ste1.core; replace noun usage "${m[0]}" with a disjoint noun (e.g. gate / test / write-action).`,
            line: lineNum,
          });
        }
      }

      // 2) Noun-only tokens used as verbs ("must state", "to state", "note declares" vs "state:")
      const verbUseOfNounRegex = /\b(?:must|to|will|can|may|should)\s+(state|step|task|proof|error)\b|(?:^|\.\s+)(State|Task)\s+(?:the|how|where|what)\b/gi;
      while ((m = verbUseOfNounRegex.exec(sent)) !== null) {
        const tok = (m[1] || m[2]).toLowerCase();
        if (NOUN_ONLY_TOKENS.includes(tok)) {
          posCollisions++;
          findings.push({
            rule: 'uor-ste1/pos-violation',
            category: 'pos-collision',
            engine: 'UOR-STE1-ONLY',
            token: m[0].trim(),
            message: `"${tok}" is NOUN-only in uor.ste1.core; use VERB "declare" instead.`,
            line: lineNum,
          });
        }
      }

      // 3) Contract verb disambiguation
      const lowerWords = words.map((w) => w.toLowerCase());
      lowerWords.forEach((w) => {
        if (BANNED_CONTRACT_VERBS.includes(w)) {
          contractVerbIssues++;
          findings.push({
            rule: 'uor-ste1/contract-verb',
            category: 'contract-verb',
            engine: 'UOR-STE1-ONLY',
            token: w,
            message: `"${w}" is disallowed; use "require" (precondition), "check" (runtime test), "verify" (kernel proof), or "guarantee" (postcondition).`,
            line: lineNum,
          });
        }
        if (WEAK_MODALS.includes(w)) {
          weakModals++;
          findings.push({
            rule: 'uor-ste1/modal-violation',
            category: 'weak-modal',
            engine: 'UOR-STE1-ONLY',
            token: w,
            message: `Deontic/weak modal "${w}" banned in normative STE1 prose; use simple present or isolate uncertainty in "Kept as-is:".`,
            line: lineNum,
          });
        }
      });
    });
  });

  const sentences = Math.max(1, sentenceLengths.length);
  const meanSentenceWords = maskedWords / sentences;
  const maxSentenceWords = sentenceLengths.length > 0 ? Math.max(...sentenceLengths) : 0;
  const syllablesPerWord = maskedWords > 0 ? totalSyllables / maskedWords : 1.4;
  const fkglGrade = Math.max(
    0,
    0.39 * meanSentenceWords + 11.8 * syllablesPerWord - 15.59
  );

  const asdHardDefects = semicolons + longSentences25;
  const uorSte1HardDefects =
    semicolons + longSentences20 + posCollisions + contractVerbIssues + weakModals + passiveVoiceCount;
  const actorCoveragePct = sentenceLengths.length > 0
    ? Math.round((explicitActorSentences / sentenceLengths.length) * 100)
    : 100;

  return {
    totalWords,
    maskedWords,
    sentences: sentenceLengths.length,
    meanSentenceWords: Number(meanSentenceWords.toFixed(2)),
    maxSentenceWords,
    fkglGrade: Number(fkglGrade.toFixed(2)),
    semicolons,
    longSentences20,
    longSentences25,
    posCollisions,
    contractVerbIssues,
    weakModals,
    passiveVoiceCount,
    asdHardDefects,
    uorSte1HardDefects,
    actorCoveragePct,
    findings,
  };
}
