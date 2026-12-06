(() => {
  "use strict";

  const STORAGE_KEY = "joonoo_speech_dna_v1";
  const DEFAULT_PROXY_URL =
    "https://script.google.com/macros/s/AKfycbxkrrEXOawcHFU348vXRi50RRUDz-gCruIovf3Mz1TX2l1M0zybfpk1hZ3qVr1ll7A/exec";
  const MAX_RECORD_MS = 15000;

  const VALID_CATEGORIES = [
    "일상·인사",
    "업무·요청",
    "일정·약속",
    "감정·생각",
    "식사·카페",
    "가족·가정",
    "쇼핑·이동"
  ];

  // =========================================================
  // v17: ⚡ 원어민 만능 동사 6개 (GET · TAKE · MAKE · PUT · GIVE · KEEP)
  // =========================================================
  const POWER_VERB_FORMS = [
    ["GET", /\b(get|gets|got|gotten|getting)\b/i],
    ["TAKE", /\b(take|takes|took|taken|taking)\b/i],
    ["MAKE", /\b(make|makes|made|making)\b/i],
    ["PUT", /\b(put|puts|putting)\b/i],
    ["GIVE", /\b(give|gives|gave|given|giving)\b/i],
    ["KEEP", /\b(keep|keeps|kept|keeping)\b/i]
  ];
  const POWER_VERB_NAMES = POWER_VERB_FORMS.map((p) => p[0]);

  function normalizeQuotes(str) {
    return String(str || "").replace(/[\u2018\u2019\u02BC\u0060\u00B4]/g, "'");
  }

  function detectPowerVerbs(en) {
    const text = normalizeQuotes(en);
    if (!text.trim()) return [];
    return POWER_VERB_FORMS.filter(([, re]) => re.test(text)).map(([name]) => name);
  }

  // AI 자기신고(배열/문자열 모두 허용) ∩ 실제 문장 검출 → 거짓 배지 0건
  function normalizePowerVerbs(claimed, en) {
    const detected = detectPowerVerbs(en);
    if (!detected.length) return "";
    const claimedList = (Array.isArray(claimed) ? claimed.join(" ") : String(claimed || ""))
      .toUpperCase()
      .split(/[^A-Z]+/)
      .filter((v) => POWER_VERB_NAMES.includes(v));
    const picked = [];
    claimedList.forEach((v) => {
      if (detected.includes(v) && !picked.includes(v)) picked.push(v);
    });
    const finalList = picked.length ? picked : detected;
    return finalList.slice(0, 2).join(" + ");
  }

  // =========================================================
  // v17: 🧩 영어 어순 덩어리(청크) 분절기 — 규칙 기반 O(n), API 0회
  // =========================================================
  const CK_PRONOUN_SUBJ = new Set(["i", "we", "you", "he", "she", "they", "it", "there", "this", "that", "these", "those"]);
  const CK_OBJ_PRON = new Set(["me", "us", "you", "him", "her", "them", "it"]);
  const CK_DETERMINERS = new Set(["the", "a", "an", "my", "your", "his", "her", "our", "their", "this", "these", "those", "some"]);
  const CK_CONJ = new Set(["because", "if", "when", "while", "although", "though", "unless", "until", "since", "whether", "which", "who", "where", "before", "after"]);
  const CK_PREPS = new Set(["to", "at", "in", "on", "for", "with", "from", "about", "by", "into", "during", "without", "over", "under", "through", "around", "near"]);
  const CK_PARTICLES = new Set(["on", "in", "up", "out", "off", "over", "back", "along", "around", "down", "away"]);
  const CK_PHRASAL_HEADS = new Set([
    "hop", "log", "sign", "check", "carry", "turn", "pick", "get", "got", "put", "keep", "kept", "come", "came",
    "go", "went", "move", "hold", "catch", "take", "took", "make", "made", "give", "gave", "look", "wrap", "figure",
    "sort", "set", "find", "work", "fill", "hang", "show", "try", "call", "drop", "run", "ran", "hand", "log"
  ]);
  const CK_INF_TRIGGERS = new Set([
    "want", "wants", "wanted", "need", "needs", "needed", "have", "has", "had", "going", "got", "used", "able",
    "like", "likes", "liked", "love", "loves", "loved", "try", "tries", "tried", "plan", "plans", "planned",
    "hope", "hopes", "hoped", "decide", "decided", "manage", "managed", "start", "started", "ask", "asked",
    "help", "helped", "glad", "happy", "ready", "free", "easy", "hard", "nice", "would", "ought", "forget",
    "forgot", "remember", "learn", "learned", "seem", "seems", "seemed", "agree", "agreed", "promise",
    "promised", "expect", "expected", "sorry", "supposed", "begin", "began", "continue", "prefer", "wish"
  ]);
  const CK_THINK = new Set(["think", "thought", "know", "knew", "said", "say", "says", "hope", "believe", "sure", "glad", "realize", "realized", "feel", "felt", "mean", "guess", "heard", "told"]);
  const CK_VERBISH = new Set([
    "ate", "drank", "went", "got", "had", "took", "made", "came", "saw", "ran", "rode", "did", "was", "were",
    "is", "are", "am", "will", "can", "could", "should", "would", "then", "also", "still", "finally", "later",
    "bought", "sent", "gave", "met", "left", "felt", "slept", "read", "wrote", "spent", "found", "kept", "put",
    "grab", "ride", "have", "go", "get", "make", "take", "eat", "drink", "watch", "play", "call", "send"
  ]);
  const CK_TIME = new Set(["tomorrow", "yesterday", "tonight", "today", "next", "last", "every"]);
  const CK_TAIL_WORDS = new Set(["too", "please", "though", "either", "again", "right", "okay", "ok"]);
  const CK_ABBR = new Set(["mr.", "mrs.", "ms.", "dr.", "st.", "a.m.", "p.m.", "vs.", "etc.", "e.g.", "i.e.", "jr.", "sr.", "no."]);

  function ckWord(tok) {
    return normalizeQuotes(tok)
      .toLowerCase()
      .replace(/^[^a-z0-9']+|[^a-z0-9']+$/g, "");
  }

  function ckBase(tok) {
    return ckWord(tok).split("'")[0];
  }

  function splitTokenSentences(tokens) {
    const out = [];
    let cur = [];
    tokens.forEach((t, i) => {
      cur.push(t);
      const lw = t.toLowerCase().replace(/["'\u2019\u201d)\]]+$/g, "");
      if (/[.!?]$/.test(lw) && !CK_ABBR.has(lw) && i < tokens.length - 1) {
        out.push(cur);
        cur = [];
      }
    });
    if (cur.length) out.push(cur);
    return out;
  }

  function ckShouldBreakBefore(tokens, i, cur, chunkCount) {
    const prevTok = tokens[i - 1] || "";
    const w = ckWord(tokens[i]);
    const prevW = ckWord(prevTok);
    const next = tokens[i + 1] ? ckWord(tokens[i + 1]) : "";
    const nextBase = tokens[i + 1] ? ckBase(tokens[i + 1]) : "";
    const remaining = tokens.length - i;

    // ① 쉼표·세미콜론·콜론·대시 뒤 (단, 문장 끝 "…, too." 류 단문 종결어는 유지)
    if (/[,;:\u2014\u2013]$/.test(prevTok)) {
      if (remaining === 1 && CK_TAIL_WORDS.has(w)) return false;
      return true;
    }
    if (cur.length < 2) return false;

    // ② 등위·종속 접속사
    if (w === "and" || w === "or" || w === "but") {
      if (remaining < 3) return false; // 끝 2단어 병렬(eggs and toast.) 보호
      if (CK_PRONOUN_SUBJ.has(nextBase)) return true;
      if (CK_VERBISH.has(next) || /ed$/.test(next)) return true;
      return cur.length >= 4;
    }
    if (w === "so") return CK_PRONOUN_SUBJ.has(nextBase);
    if (w === "that") return CK_THINK.has(prevW);
    if ((w === "ahead" || w === "instead") && next === "of") return true;
    if (CK_CONJ.has(w)) {
      return remaining >= 2;
    }

    // ③ 전치사구 시작 (부정사 to · 구동사 · How/What about 보호)
    if (CK_PREPS.has(w)) {
      if (remaining === 1) return false;
      if (w === "about" && (prevW === "how" || prevW === "what")) return false;
      if (w === "to" && (CK_INF_TRIGGERS.has(prevW) || /'d$/.test(prevW))) return false;
      if (CK_PARTICLES.has(w) && CK_PHRASAL_HEADS.has(prevW)) return false;
      return true;
    }

    // ④ 첫 절: 주어대명사 + 동사(+목적격 대명사) 뒤 목적어 한정사
    if (
      chunkCount === 0 &&
      CK_DETERMINERS.has(w) &&
      i >= 2 &&
      remaining >= 2 &&
      CK_PRONOUN_SUBJ.has(ckBase(cur[0])) &&
      (cur.length === 2 || (cur.length === 3 && CK_OBJ_PRON.has(ckWord(cur[2]))))
    ) {
      return true;
    }

    // ⑤ 시간 부사 시작
    if (CK_TIME.has(w) && cur.length >= 3 && !CK_DETERMINERS.has(prevW)) return true;

    return false;
  }

  function chunkTokenSentence(tokens) {
    if (tokens.length <= 5) return [tokens.join(" ")];
    const chunks = [];
    let cur = [];
    for (let i = 0; i < tokens.length; i++) {
      if (cur.length && ckShouldBreakBefore(tokens, i, cur, chunks.length)) {
        chunks.push(cur);
        cur = [];
      }
      cur.push(tokens[i]);
    }
    if (cur.length) chunks.push(cur);

    // 쉼표로 끝나지 않는 1단어 고아 청크는 이웃 청크에 병합
    const isLoneWord = (c) => c.length === 1 && !/[,;:\u2014\u2013]$/.test(c[0]);
    const merged = [];
    chunks.forEach((c) => {
      if (isLoneWord(c) && merged.length) {
        merged[merged.length - 1] = merged[merged.length - 1].concat(c);
      } else {
        merged.push(c);
      }
    });
    if (merged.length > 1 && isLoneWord(merged[0])) {
      merged[1] = merged[0].concat(merged[1]);
      merged.shift();
    }
    return merged.map((c) => c.join(" "));
  }

  function formatEnglishChunks(en) {
    const text = String(en || "").replace(/\s+/g, " ").trim();
    if (!text) return [];
    const tokens = text.split(" ");
    const result = [];
    splitTokenSentences(tokens).forEach((sent) => {
      chunkTokenSentence(sent).forEach((c) => result.push(c));
    });
    return result;
  }

  // =========================================================
  // v17: 🦴 『나만의 12문장 어순 뼈대』 프레임 & 검증
  // =========================================================
  const FALLBACK_BONES_FRAMEWORK = [
    "상태 be동사", "소유 's", "4형식 give A B", "대명사 give him B", "3형식 give it to A", "주어·목적어 인칭변화",
    "의문문 도치", "복수형·수일치", "부정 don't/didn't", "능력부정 can't", "의무·희망 must/want to", "미래 going to/will"
  ].map((label, i) => ({ boneNo: i + 1, boneKey: `bone-${i + 1}`, boneLabel: label, guide: "" }));

  function getBonesFramework() {
    const fw = window.BONES_FRAMEWORK;
    return Array.isArray(fw) && fw.length === 12 ? fw : FALLBACK_BONES_FRAMEWORK;
  }

  function getDefaultBonesRaw() {
    const def = window.DEFAULT_12_BONES;
    if (Array.isArray(def) && def.length === 12) return def;
    return [
      "The new design is really clean.", "This is my manager's laptop.", "I gave the client the final draft.",
      "I sent him the file this morning.", "Please give it to the designer.", "She called me, and I called her back.",
      "Is the meeting at three today?", "The samples are on your desk.", "I didn't get your email yesterday.",
      "I can't make it to lunch today.", "I want to finish this before I go home.", "I'm going to call you tomorrow morning."
    ].map((en, i) => ({ boneNo: i + 1, en, ko: "" }));
  }

  // v18: 한국어 코칭 팁 정규화 (공백 정리 · 길이 제한 · 문자열 아니면 "")
  const MAX_TIP_LEN = 180;
  function sanitizeTip(raw) {
    if (typeof raw !== "string") return "";
    const t = normalizeQuotes(raw).replace(/\s+/g, " ").trim();
    if (!t) return "";
    return t.length > MAX_TIP_LEN ? `${t.slice(0, MAX_TIP_LEN - 1)}…` : t;
  }

  function decorateBone(boneNo, en, ko, koTip) {
    const fw = getBonesFramework()[boneNo - 1] || {};
    return {
      boneNo,
      boneKey: fw.boneKey || `bone-${boneNo}`,
      boneLabel: fw.boneLabel || `뼈대 ${boneNo}`,
      en: String(en || "").replace(/\s+/g, " ").trim(),
      ko: String(ko || "").replace(/\s+/g, " ").trim(),
      // v18: 문장별 한국어 어순 코칭 (없으면 뼈대 공통 원리 폴백 → v17 저장분도 항상 표시)
      koTip: sanitizeTip(koTip) || sanitizeTip(fw.koTip)
    };
  }

  function buildDefaultBones() {
    return getDefaultBonesRaw().map((b, i) => decorateBone(i + 1, b.en, b.ko, b.koTip));
  }

  const MODAL_RE = /\b(will|can|could|must|would|should|shall|might|may|won't|can't|cannot)\b|'ll\b/i;
  const DATIVE_TO_RE = /\b(give|gives|gave|given|giving|send|sends|sent|sending|show|shows|showed|shown|bring|brings|brought|tell|tells|told|hand|hands|handed|offer|offers|offered|pass|passes|passed|lend|lends|lent|buy|buys|bought|get|gets|got|make|makes|made|email|emails|emailed|pay|pays|paid|teach|teaches|taught)\s+(to|for)\b/i;
  const PRON_TO_RE = /\b(it|them|this|that)\s+(to|for)\b/i;
  // 수여 대상 전치사구(to the client / to Jimin) 검출 — 부정사(to check)는 허용
  const RECIPIENT_TO_RE = /\b[Tt]o\s+(?:(?:the|a|an|my|your|his|her|our|their|him|them|me|us)\b|[A-Z][a-z]+)/;

  const BONE_CHECKS = {
    1: (s) => /\b(am|is|are|was|were)\b|'(m|s|re)\b/i.test(s) && !MODAL_RE.test(s),
    2: (s) =>
      (/\b(?!(?:it|that|what|there|here|he|she|who|let|where|how|this)'s\b)[a-z0-9]+'s\s+[a-z]/i.test(s) ||
        /\b[a-z]+s'\s+[a-z]/i.test(s)) &&
      !MODAL_RE.test(s),
    3: (s) => !PRON_TO_RE.test(s) && !DATIVE_TO_RE.test(s) && !RECIPIENT_TO_RE.test(s) && !MODAL_RE.test(s),
    4: (s) =>
      /\b(him|her|them|me|us)\s+[a-z]/i.test(s) &&
      !PRON_TO_RE.test(s) &&
      !DATIVE_TO_RE.test(s) &&
      !RECIPIENT_TO_RE.test(s) &&
      !MODAL_RE.test(s),
    5: (s) => /\b(it|them)\s+to\b/i.test(s) && !MODAL_RE.test(s),
    6: (s) => /\b(i|we|he|she|they)\b/i.test(s) && /\b(me|us|him|her|them)\b/i.test(s) && !MODAL_RE.test(s),
    7: (s) => /\?\s*["')\]]*\s*$/.test(s),
    8: (s) => (/\b(are|were)\b/i.test(s) || /\b[a-z]+s\s+(have|need|look|seem)\b/i.test(s)) && !MODAL_RE.test(s),
    9: (s) => /\b(don't|doesn't|didn't|do not|does not|did not)\b/i.test(s),
    10: (s) => /\b(can't|cannot|can not)\b/i.test(s),
    11: (s) => /\b(must|have to|has to|had to|want to|wants to|wanted to|need to|needs to)\b/i.test(s),
    12: (s) => /\b(going to|will|won't)\b|'ll\b/i.test(s)
  };

  function checkBoneGrammar(boneNo, en) {
    const fn = BONE_CHECKS[boneNo];
    return typeof fn === "function" ? fn(normalizeQuotes(en)) : true;
  }

  // AI 응답 → { slots: {boneNo: {en, ko}}, failedNos: [...] } (구조·문법 검증)
  function validateBones(res) {
    const list = Array.isArray(res)
      ? res
      : res && Array.isArray(res.sentences)
      ? res.sentences
      : res && Array.isArray(res.bones)
      ? res.bones
      : [];
    const slots = {};
    list.forEach((item, idx) => {
      if (!item || typeof item !== "object") return;
      let no = Math.floor(Number(item.boneNo || item.no || item.number));
      if (!(no >= 1 && no <= 12)) no = idx + 1;
      if (no < 1 || no > 12 || slots[no]) return;
      const en = normalizeQuotes(item.en || item.english || "").replace(/\s+/g, " ").trim();
      const ko = String(item.ko || item.korean || "").replace(/\s+/g, " ").trim();
      if (!en || !ko || en.length > 160) return;
      if (!checkBoneGrammar(no, en)) return;
      slots[no] = { en, ko, koTip: sanitizeTip(item.koTip || item.tip) };
    });
    const failedNos = [];
    for (let n = 1; n <= 12; n++) {
      if (!slots[n]) failedNos.push(n);
    }
    return { slots, failedNos };
  }

  function sanitizeBonesStore(raw) {
    if (!raw || typeof raw !== "object" || !Array.isArray(raw.sentences) || raw.sentences.length !== 12) {
      return null;
    }
    const sentences = raw.sentences.map((s, i) => decorateBone(i + 1, s && s.en, s && s.ko, s && s.koTip));
    if (sentences.some((s) => !s.en)) return null;
    return {
      sentences,
      generatedAt: Number(raw.generatedAt) > 0 ? Number(raw.generatedAt) : Date.now(),
      source: raw.source === "ai" ? "ai" : "default",
      keyword: String(raw.keyword || "").slice(0, 80)
    };
  }

  // =========================================================
  // v18: ⚡ 『원어민 만능동사 6개 마스터』 가이드 · 기본 18문장 · 맞춤 12문장 검증
  // =========================================================
  const POWER_VERB_RE = Object.fromEntries(POWER_VERB_FORMS);
  const PV_CUSTOM_PER_VERB = 2;

  function getPowerVerbsGuide() {
    const g = window.POWER_VERBS_GUIDE;
    const list = Array.isArray(g) ? g : [];
    return POWER_VERB_NAMES.map((verb) => {
      const found = list.find((x) => x && String(x.verb).toUpperCase() === verb) || {};
      return {
        verb,
        emoji: found.emoji || "⚡",
        core: String(found.core || ""),
        desc: String(found.desc || ""),
        examples: String(found.examples || "")
      };
    });
  }

  function normalizeDrillVerb(raw) {
    const v = String(raw || "").toUpperCase().replace(/[^A-Z]/g, "");
    return POWER_VERB_NAMES.includes(v) ? v : "";
  }

  // 문장 1개 검증: 지정 동사(활용형 포함)가 영어 문장에 실제로 들어 있어야 통과 (거짓 라벨 0건)
  function sanitizeDrillItem(raw) {
    if (!raw || typeof raw !== "object") return null;
    const verb = normalizeDrillVerb(raw.verb || raw.powerVerb);
    const en = normalizeQuotes(raw.en || raw.english || "").replace(/\s+/g, " ").trim();
    const ko = String(raw.ko || raw.korean || "").replace(/\s+/g, " ").trim();
    if (!verb || !en || !ko || en.length > 160) return null;
    if (!POWER_VERB_RE[verb].test(en)) return null;
    return { verb, en, ko, koTip: sanitizeTip(raw.koTip || raw.tip) };
  }

  function buildDefaultPowerDrill() {
    const def = Array.isArray(window.DEFAULT_POWER_VERBS_DRILL) ? window.DEFAULT_POWER_VERBS_DRILL : [];
    const list = def.map(sanitizeDrillItem).filter(Boolean);
    if (list.length) return list;
    // data.js 로드 실패 대비 최소 폴백 (동사당 1문장)
    return [
      { verb: "GET", en: "We finally got the job done.", ko: "드디어 그 일을 끝냈어요.", koTip: "" },
      { verb: "TAKE", en: "Could you take a look at this draft?", ko: "이 시안 좀 봐 주실래요?", koTip: "" },
      { verb: "MAKE", en: "I can't make it to the meeting today.", ko: "오늘 회의에 못 갈 것 같아요.", koTip: "" },
      { verb: "PUT", en: "Let's put the meeting off until Monday.", ko: "회의를 월요일로 미뤄요.", koTip: "" },
      { verb: "GIVE", en: "Give me a call when you're free.", ko: "시간 될 때 전화 주세요.", koTip: "" },
      { verb: "KEEP", en: "Please keep me posted on the schedule.", ko: "일정 계속 알려 주세요.", koTip: "" }
    ];
  }

  // AI 응답 → 동사별 최대 2문장 슬롯 + 부족 동사 목록
  function validatePowerDrill(res) {
    const list = Array.isArray(res)
      ? res
      : res && Array.isArray(res.sentences)
      ? res.sentences
      : res && Array.isArray(res.drill)
      ? res.drill
      : [];
    const byVerb = {};
    POWER_VERB_NAMES.forEach((v) => { byVerb[v] = []; });
    const seenEn = new Set();
    list.forEach((raw) => {
      const item = sanitizeDrillItem(raw);
      if (!item) return;
      const key = item.en.toLowerCase();
      if (seenEn.has(key) || byVerb[item.verb].length >= PV_CUSTOM_PER_VERB) return;
      seenEn.add(key);
      byVerb[item.verb].push(item);
    });
    const missing = POWER_VERB_NAMES.reduce(
      (n, v) => n + Math.max(0, PV_CUSTOM_PER_VERB - byVerb[v].length),
      0
    );
    return { byVerb, missing };
  }

  function sanitizePowerVerbsStore(raw) {
    if (!raw || typeof raw !== "object" || !Array.isArray(raw.sentences)) return null;
    const sentences = raw.sentences.map(sanitizeDrillItem).filter(Boolean).slice(0, 24);
    if (!sentences.length) return null;
    return {
      sentences,
      generatedAt: Number(raw.generatedAt) > 0 ? Number(raw.generatedAt) : Date.now(),
      source: "ai",
      keyword: String(raw.keyword || "").slice(0, 80)
    };
  }

  function buildSeedEntries() {
    const baseNow = Date.now();
    return [
      {
        id: "utter-seed-1",
        ko: "오늘 시안 확인 부탁드려요",
        basicEn: "Please check the design today.",
        naturalEn: "Could you take a look at the draft today?",
        powerVerbEn: "Could you take a look at the draft and give me your thoughts today?",
        powerVerbs: "TAKE + GIVE",
        advancedEn: "I'd appreciate it if you could review the proof today.",
        basicTip: "💡 '확인하다 = check'를 그대로 옮긴 가장 쉬운 문장이에요. 정중함은 Please 하나면 충분해요.",
        naturalTip: "💡 check(검사하다) 대신 take a look at(한번 봐 주다)을 쓰면 '좀 봐 주실래요?'처럼 훨씬 부드러워져요.",
        powerVerbTip: "💡 어려운 단어 review 대신 '슬쩍 보다(take a look)'와 '생각을 건네다(give thoughts)'를 써서 입에서 바로 나오게 바꿨어요.",
        advancedTip: "💡 I'd appreciate it if ~ 는 '~해 주시면 감사하겠습니다'라는 격식체예요. 거래처 메일에 딱이에요.",
        patternKey: "polite-request-check",
        patternLabel: "정중한 확인·검토 요청 (Could you take a look at ~?)",
        coreFrame: "Could you take a look at ~?",
        category: "업무·요청",
        note: "거래처·동료에게 확인을 요청할 때 'check' 대신 'take a look at'을 쓰면 훨씬 부드럽고 자연스러워요.",
        vocab: [
          "take a look at (~을 살펴보다)",
          "draft (시안/초안)",
          "proof (인쇄 교정본)"
        ],
        count: 1,
        isSeed: true,
        createdAt: baseNow - 3000,
        lastUsedAt: baseNow - 3000
      },
      {
        id: "utter-seed-2",
        ko: "급한 일이 빨리 끝나서 정말 다행이야",
        basicEn: "I am very glad the urgent work finished early.",
        naturalEn: "What a relief that we wrapped up the urgent task so quickly.",
        powerVerbEn: "I'm so glad we got the urgent job done so fast.",
        powerVerbs: "GET",
        advancedEn: "Thankfully, we managed to get the urgent matter sorted out ahead of schedule.",
        basicTip: "💡 '다행이다 = glad', '끝나다 = finished'를 그대로 이어 붙인 기본형이에요. 뜻은 100% 통해요.",
        naturalTip: "💡 What a relief! 는 '휴, 다행이다!'를 한 방에 말하는 원어민 감탄사예요. wrap up은 '마무리하다'예요.",
        powerVerbTip: "💡 '완료하다(complete)' 대신 'get + 일 + done(해치워진 상태로 만들다)'으로 훨씬 쉽게 말했어요.",
        advancedTip: "💡 managed to(가까스로 해내다)와 ahead of schedule(예정보다 일찍)로 성취감을 세련되게 전해요.",
        patternKey: "relief-glad-that",
        patternLabel: "안도·다행 표현 (What a relief that ~)",
        coreFrame: "What a relief that ~",
        category: "감정·생각",
        note: "큰일을 마치고 한숨 돌렸을 때 원어민들이 입버릇처럼 쓰는 표현이 'What a relief!'입니다.",
        vocab: [
          "what a relief (정말 다행이다)",
          "wrap up (마무리하다)",
          "ahead of schedule (예정보다 일찍)"
        ],
        count: 1,
        isSeed: true,
        createdAt: baseNow - 2000,
        lastUsedAt: baseNow - 2000
      },
      {
        id: "utter-seed-3",
        ko: "오늘 오후 3시에 잠깐 통화 가능하세요?",
        basicEn: "Can we talk on the phone briefly at 3 PM today?",
        naturalEn: "Are you free for a quick call at 3 PM today?",
        powerVerbEn: "Can you make time for a quick call at 3 PM today?",
        powerVerbs: "MAKE",
        advancedEn: "Would you have a few minutes to hop on a quick call at 3 PM today?",
        basicTip: "💡 '통화하다 = talk on the phone'을 그대로 옮긴 기본형이에요. 뜻은 충분히 통해요.",
        naturalTip: "💡 '가능하세요?'는 available보다 Are you free for ~? 가 훨씬 일상적이에요. a quick call = 잠깐 통화.",
        powerVerbTip: "💡 '시간을 내다'를 어려운 단어 없이 make time(없던 시간을 만들어 내다)으로 쉽게 바꿨어요.",
        advancedTip: "💡 Would you have a few minutes ~? 는 상대를 배려하는 정중한 질문, hop on a call은 '잠깐 통화에 들어오다'예요.",
        patternKey: "schedule-availability-ask",
        patternLabel: "시간·일정 가능 여부 묻기 (Are you free for ~?)",
        coreFrame: "Are you free for ~?",
        category: "일정·약속",
        note: "'잠깐 통화하다'는 'a quick call' 또는 'hop on a call'로 말하면 원어민 실전 감각이 살아납니다.",
        vocab: [
          "free for (~할 시간이 되는)",
          "a quick call (짧은 통화)",
          "hop on a call (잠깐 통화하다)"
        ],
        count: 1,
        isSeed: true,
        createdAt: baseNow - 1000,
        lastUsedAt: baseNow - 1000
      }
    ];
  }

  function normalizeKoForMatch(str) {
    return String(str || "")
      .trim()
      .replace(/\s+/g, "")
      .replace(/[.?!~…]+$/g, "");
  }

  function slugifyPatternKey(raw, fallbackText = "") {
    const cleaned = String(raw || "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
    if (cleaned && cleaned.length >= 3) {
      return cleaned.slice(0, 48);
    }
    const fromFallback = String(fallbackText || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
    return (fromFallback || "everyday-expression").slice(0, 48);
  }

  function normalizeCoreFrame(frame) {
    return String(frame || "")
      .trim()
      .toLowerCase()
      .replace(/\s+/g, " ");
  }

  function sanitizeVocab(vocab) {
    if (!Array.isArray(vocab)) {
      if (typeof vocab === "string" && vocab.trim()) {
        return vocab
          .split(/[,/\n]+/)
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 5);
      }
      return [];
    }
    return vocab
      .map((item) => {
        if (typeof item === "string") return item.trim();
        if (item && typeof item === "object") {
          const w = item.word || item.en || item.term || "";
          const m = item.meaning || item.ko || item.desc || "";
          return m ? `${w} (${m})`.trim() : String(w).trim();
        }
        return "";
      })
      .filter(Boolean)
      .slice(0, 6);
  }

  function sanitizeEntry(raw, idx = 0) {
    if (!raw || typeof raw !== "object") return null;
    const ko = String(raw.ko || "").trim();
    if (!ko) return null;

    const now = Date.now();
    const basicEn = String(raw.basicEn || raw.naturalEn || "").trim();
    const naturalEn = String(raw.naturalEn || basicEn || "").trim();
    const advancedEn = String(raw.advancedEn || naturalEn || "").trim();
    if (!naturalEn && !basicEn) return null;
    // v17: 만능동사 버전은 폴백 없음 (없으면 UI에서 박스 생략)
    const powerVerbEn = normalizeQuotes(raw.powerVerbEn || "").replace(/\s+/g, " ").trim();
    const powerVerbs = normalizePowerVerbs(raw.powerVerbs, powerVerbEn);

    const coreFrame = String(raw.coreFrame || naturalEn).trim();
    const patternKey = slugifyPatternKey(raw.patternKey, coreFrame);
    const patternLabel = String(
      raw.patternLabel || `핵심 일상 패턴 (${coreFrame})`
    ).trim();
    const category = VALID_CATEGORIES.includes(raw.category)
      ? raw.category
      : String(raw.category || "일상·인사").trim() || "일상·인사";

    const createdAt = Number(raw.createdAt) > 0 ? Number(raw.createdAt) : now - idx;
    const lastUsedAt = Number(raw.lastUsedAt) > 0 ? Number(raw.lastUsedAt) : createdAt;
    const count = Math.max(1, Math.floor(Number(raw.count) || 1));

    return {
      id: String(raw.id || `utter-${createdAt}-${idx}`),
      ko,
      basicEn: basicEn || naturalEn,
      naturalEn: naturalEn || basicEn,
      advancedEn: advancedEn || naturalEn || basicEn,
      powerVerbEn,
      powerVerbs,
      // v18: 4단계 한국어 친절 해설 (없으면 "" → UI에서 생략)
      basicTip: sanitizeTip(raw.basicTip),
      naturalTip: sanitizeTip(raw.naturalTip),
      powerVerbTip: powerVerbEn ? sanitizeTip(raw.powerVerbTip) : "",
      advancedTip: sanitizeTip(raw.advancedTip),
      patternKey,
      patternLabel,
      coreFrame,
      category,
      note: String(raw.note || "").trim(),
      vocab: sanitizeVocab(raw.vocab),
      count,
      isSeed: Boolean(raw.isSeed),
      createdAt,
      lastUsedAt
    };
  }

  function isSameLocalDay(tsA, tsB) {
    const a = new Date(tsA);
    const b = new Date(tsB);
    return (
      a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate()
    );
  }

  const STORE_VERSION = 2;

  // v17: v1(v15/v16) 시드 엔트리에 만능동사 필드만 보강 (사용자 누적값 count·lastUsedAt 보존)
  // v18: 시드 3개의 한국어 해설(4단계 tip)도 비어 있을 때만 보강
  const TIP_FIELDS = ["basicTip", "naturalTip", "powerVerbTip", "advancedTip"];
  function migrateSeedPowerVerbs(entries) {
    const seedMap = new Map(buildSeedEntries().map((s) => [s.id, s]));
    let changed = false;
    entries.forEach((e) => {
      const tpl = seedMap.get(e.id);
      if (!tpl) return;
      if (!e.powerVerbEn && tpl.powerVerbEn) {
        e.powerVerbEn = tpl.powerVerbEn;
        e.powerVerbs = normalizePowerVerbs(tpl.powerVerbs, tpl.powerVerbEn);
        changed = true;
      }
      // 문장이 템플릿과 같을 때만 팁 보강 (사용자가 바꾼 문장에 엉뚱한 해설 0건)
      const sameText = { basicTip: "basicEn", naturalTip: "naturalEn", powerVerbTip: "powerVerbEn", advancedTip: "advancedEn" };
      TIP_FIELDS.forEach((f) => {
        if (!e[f] && tpl[f] && e[sameText[f]] === tpl[sameText[f]]) {
          e[f] = tpl[f];
          changed = true;
        }
      });
    });
    return changed;
  }

  function loadStore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const initial = {
          version: STORE_VERSION,
          seeded: true,
          entries: buildSeedEntries(),
          bones: null
        };
        saveStore(initial);
        return initial;
      }
      const parsed = JSON.parse(raw);
      const rawList = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed && parsed.entries)
        ? parsed.entries
        : null;

      if (!rawList) {
        const fallback = {
          version: STORE_VERSION,
          seeded: true,
          entries: buildSeedEntries(),
          bones: null
        };
        saveStore(fallback);
        return fallback;
      }

      const entries = rawList
        .map((item, idx) => sanitizeEntry(item, idx))
        .filter(Boolean);
      const bones = sanitizeBonesStore(parsed && parsed.bones);
      // v18: ⚡ 만능동사 맞춤 문장 (v17 이하 데이터는 없음 → null = 기본 18문장)
      const powerVerbs = sanitizePowerVerbsStore(parsed && parsed.powerVerbs);
      const loaded = {
        version: STORE_VERSION,
        seeded: true,
        entries,
        bones,
        powerVerbs
      };

      const migrated = migrateSeedPowerVerbs(entries);
      if (migrated || !parsed || parsed.version !== STORE_VERSION) {
        saveStore(loaded);
      }
      return loaded;
    } catch (_) {
      return {
        version: STORE_VERSION,
        seeded: true,
        entries: buildSeedEntries(),
        bones: null
      };
    }
  }

  function saveStore(storeObj) {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          version: STORE_VERSION,
          seeded: true,
          entries: storeObj.entries || [],
          bones: storeObj.bones || null,
          powerVerbs: storeObj.powerVerbs || null
        })
      );
    } catch (err) {
      console.warn("SpeechDNA 저장 실패:", err);
    }
  }

  let store = loadStore();

  function cloneEntry(e) {
    return {
      ...e,
      vocab: Array.isArray(e.vocab) ? [...e.vocab] : []
    };
  }

  function parseJsonSafe(text) {
    const cleaned = String(text || "")
      .trim()
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```$/i, "")
      .trim();
    return JSON.parse(cleaned);
  }

  async function defaultCallGeminiRaw(model, payload) {
    const res = await fetch(DEFAULT_PROXY_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      redirect: "follow",
      body: JSON.stringify({ model, payload })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.error) {
      const msg = (data.error && data.error.message) || `HTTP ${res.status}`;
      throw new Error(msg);
    }
    return data;
  }

  async function defaultCallGeminiJson(prompt) {
    const data = await defaultCallGeminiRaw("gemini-2.5-flash", {
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.5,
        responseMimeType: "application/json"
      }
    });
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error("AI 번역 응답이 비어 있습니다.");
    return parseJsonSafe(text);
  }

  function groupPatternsFromList(entryList, limit = 8) {
    const groups = new Map();

    for (const item of entryList) {
      const key = slugifyPatternKey(item.patternKey, item.coreFrame);
      if (!groups.has(key)) {
        groups.set(key, {
          patternKey: key,
          entries: [],
          totalUses: 0,
          lastUsedAt: 0
        });
      }
      const g = groups.get(key);
      g.entries.push(cloneEntry(item));
      g.totalUses += Math.max(1, Number(item.count) || 1);
      if ((item.lastUsedAt || 0) > g.lastUsedAt) {
        g.lastUsedAt = item.lastUsedAt || 0;
      }
    }

    const result = [];
    for (const g of groups.values()) {
      g.entries.sort((a, b) => {
        const diff = (Number(b.count) || 1) - (Number(a.count) || 1);
        if (diff !== 0) return diff;
        return (Number(b.lastUsedAt) || 0) - (Number(a.lastUsedAt) || 0);
      });
      const representative = g.entries[0];
      result.push({
        patternKey: g.patternKey,
        patternLabel: representative.patternLabel,
        coreFrame: representative.coreFrame,
        category: representative.category,
        totalUses: g.totalUses,
        lastUsedAt: g.lastUsedAt,
        sampleKo: representative.ko,
        sampleBasicEn: representative.basicEn,
        sampleNaturalEn: representative.naturalEn,
        sampleAdvancedEn: representative.advancedEn,
        entries: g.entries
      });
    }

    result.sort((a, b) => {
      if (b.totalUses !== a.totalUses) return b.totalUses - a.totalUses;
      if (b.entries.length !== a.entries.length) {
        return b.entries.length - a.entries.length;
      }
      return b.lastUsedAt - a.lastUsedAt;
    });

    return limit > 0 ? result.slice(0, limit) : result;
  }

  function getPatternUseCount(patternKey) {
    const norm = slugifyPatternKey(patternKey);
    return store.entries.reduce((sum, e) => {
      return slugifyPatternKey(e.patternKey, e.coreFrame) === norm
        ? sum + (Number(e.count) || 1)
        : sum;
    }, 0);
  }

  // =========================================================
  // 공개 API 메서드 구현
  // =========================================================

  function getAllEntries() {
    return [...store.entries]
      .sort((a, b) => (Number(b.lastUsedAt) || 0) - (Number(a.lastUsedAt) || 0))
      .map(cloneEntry);
  }

  function getTodayEntries() {
    const now = Date.now();
    return store.entries
      .filter(
        (e) =>
          isSameLocalDay(e.lastUsedAt || e.createdAt, now) ||
          isSameLocalDay(e.createdAt, now)
      )
      .sort((a, b) => (Number(b.lastUsedAt) || 0) - (Number(a.lastUsedAt) || 0))
      .map(cloneEntry);
  }

  function getState() {
    const entries = getAllEntries();
    const totalCount = entries.reduce((sum, e) => sum + (Number(e.count) || 1), 0);
    const todayEntries = getTodayEntries();
    const todayCount = todayEntries.reduce((sum, e) => sum + (Number(e.count) || 1), 0);
    const patternCount = groupPatternsFromList(entries, 0).length;
    return {
      entries,
      totalCount,
      uniqueCount: entries.length,
      todayCount,
      patternCount
    };
  }

  function getTopPatterns(limit = 8) {
    return groupPatternsFromList(store.entries, limit);
  }

  function getTopSentences(limit = 10) {
    const sorted = [...store.entries]
      .sort((a, b) => {
        const countDiff = (Number(b.count) || 1) - (Number(a.count) || 1);
        if (countDiff !== 0) return countDiff;
        return (Number(b.lastUsedAt) || 0) - (Number(a.lastUsedAt) || 0);
      })
      .map(cloneEntry);
    return limit > 0 ? sorted.slice(0, limit) : sorted;
  }

  function deleteEntry(id) {
    const before = store.entries.length;
    store.entries = store.entries.filter((e) => e.id !== id);
    if (store.entries.length !== before) {
      saveStore(store);
      return true;
    }
    return false;
  }

  function bumpEntryCount(id) {
    const target = store.entries.find((e) => e.id === id);
    if (!target) return null;
    target.count = (Number(target.count) || 1) + 1;
    target.lastUsedAt = Date.now();
    target.isSeed = false;
    saveStore(store);
    return cloneEntry(target);
  }

  async function translateAndRecord(koText, callGeminiJsonFn) {
    const cleanKo = String(koText || "").trim().replace(/\s+/g, " ");
    if (!cleanKo) {
      throw new Error("변환할 한국어 문장을 입력해 주세요.");
    }

    const normInput = normalizeKoForMatch(cleanKo);
    const existing = store.entries.find(
      (e) => normalizeKoForMatch(e.ko) === normInput
    );

    if (existing) {
      existing.count = (Number(existing.count) || 1) + 1;
      existing.lastUsedAt = Date.now();
      existing.isSeed = false;
      saveStore(store);
      return {
        entry: cloneEntry(existing),
        isDuplicate: true,
        patternTotalUses: getPatternUseCount(existing.patternKey)
      };
    }

    const existingPatterns = getTopPatterns(12);
    const existingPatternHint = existingPatterns.length
      ? existingPatterns
          .map(
            (p) =>
              `- "${p.patternKey}" => 패턴명: "${p.patternLabel}" | 핵심뼈대: "${p.coreFrame}" | 카테고리: "${p.category}"`
          )
          .join("\n")
      : "- (아직 등록된 패턴 없음)";

    const prompt = `
당신은 한국인의 실제 일상·업무 말버릇을 분석해 원어민 실전 영어로 바꿔주는 스피킹 코치입니다.
사용자가 방금 한국어로 한 말을 4가지 영어 문장(쉬운 기본 / 원어민 실전 / ⚡만능동사 6개로 쉽게 돌려 말하기 / 세련된 고급)으로 자연스럽게 번역하고, 이 문장의 핵심 영어 말하기 패턴(DNA)을 추출하세요.

[사용자가 방금 한 한국어 문장]:
"${cleanKo}"

[기존 누적 패턴 목록 (최대 12개 참고)]:
${existingPatternHint}

[작성 규칙]:
1. basicEn: 중학생도 바로 입 밖으로 꺼낼 수 있는 쉽고 짧은 기본 영어 1~2문장 (A1~A2).
2. naturalEn: 미국·영국 원어민이 실제 일상이나 직장에서 가장 자연스럽게 쓰는 실전 표현 (B1~B2).
2-1. powerVerbEn: 원어민 만능 동사 6개(get, take, make, put, give, keep) 중 1~2개를 문장의 핵심 동사로 써서, review/complete/receive/postpone/submit 같은 어려운 한자어식 단어 없이 중학생 단어로 쉽게 돌려 말한 자연스러운 영어 1문장 (A2~B1).
   ★basicEn·naturalEn과 똑같은 문장 금지! get ~ done, make it, take a look, keep ~ing, give ~ a try, put ~ on hold, put ~ off 같은 6동사 구동사·관용구로 풀어 쓰세요.
   예) "확인 부탁드려요" → "Could you take a look at it?" / "일정을 연기하자" → "Let's put it off until Friday." / "끝냈어" → "I got it done."
2-2. powerVerbs: powerVerbEn에 실제로 쓴 만능 동사를 대문자 원형으로 " + " 연결 (예: "TAKE", "PUT + GET"). 반드시 powerVerbEn 안에 해당 동사(활용형 포함)가 실제로 들어 있어야 합니다.
3. advancedEn: 격식 있거나 풍부한 어휘·구동사를 활용한 고급 표현 (B2~C1).
4. patternKey: 영문 소문자와 하이픈(-)으로 된 정규화 슬러그 (예: "polite-request-check", "relief-glad-that", "schedule-availability-ask").
   ★중요: 위 [기존 누적 패턴 목록] 중 문법 구조나 화행(요청·제안·감사·안도·일정확인·의견제시 등)이 동일/유사한 패턴이 있다면 **반드시 기존 patternKey를 그대로 재사용**하여 패턴 사용 횟수가 정확히 합산되도록 하세요! 기존 목록에 없을 때만 새 patternKey를 만드세요.
5. patternLabel: 한국어 패턴 설명 + 괄호 안 핵심 영어 구문 (예: "정중한 확인·검토 요청 (Could you take a look at ~?)").
6. coreFrame: 다른 단어를 넣어 응용할 수 있는 영어 핵심 뼈대 패턴 (예: "Could you take a look at ~?").
7. category: 반드시 다음 7개 중 가장 알맞은 1개만 선택하세요:
   ["일상·인사", "업무·요청", "일정·약속", "감정·생각", "식사·카페", "가족·가정", "쇼핑·이동"]
8. note: 원어민이 이 표현을 쓸 때의 뉘앙스나 실전 팁 한국어 1줄 (65자 이내).
9. vocab: 이 문장에서 꼭 외워둘 핵심 어휘·구동사 2~3개 배열 (형식: ["영어표현 (한국어 뜻)", ...]).
10. basicTip / naturalTip / powerVerbTip / advancedTip: 각 영어 문장 바로 아래에 보여줄 중학생도 고개가 끄덕여지는 친절한 한국어 해설 1문장씩 (각 70자 이내, "💡 "로 시작).
   - 문법 용어(4형식·분사 등) 대신 "한국어는 ~지만 영어는 ~ 순서", "어려운 단어 A 대신 쉬운 B를 썼어요"처럼 왜 이렇게 말하는지 쉬운 말로 설명하세요.
   - powerVerbTip은 반드시 "어려운 단어(review/complete 등) 대신 어떤 만능동사 표현을 어떤 그림으로 썼는지"를 설명하세요.
   - 예) powerVerbTip: "💡 어려운 단어 review 대신 '슬쩍 보다(take a look)'와 '생각을 건네다(give thoughts)'를 써서 입에서 바로 나오게 바꿨어요."

반드시 아래 JSON 형식으로만 응답하세요:
{
  "basicEn": "...",
  "basicTip": "💡 ...",
  "naturalEn": "...",
  "naturalTip": "💡 ...",
  "powerVerbEn": "...",
  "powerVerbs": "TAKE + GIVE",
  "powerVerbTip": "💡 ...",
  "advancedEn": "...",
  "advancedTip": "💡 ...",
  "patternKey": "...",
  "patternLabel": "...",
  "coreFrame": "...",
  "category": "...",
  "note": "...",
  "vocab": ["표현1 (뜻)", "표현2 (뜻)"]
}
`.trim();

    const caller =
      typeof callGeminiJsonFn === "function"
        ? callGeminiJsonFn
        : defaultCallGeminiJson;

    const res = await caller(prompt);
    if (!res || (!res.naturalEn && !res.basicEn)) {
      throw new Error("영어 변환 결과를 생성하지 못했습니다. 다시 시도해 주세요.");
    }

    let patternKey = slugifyPatternKey(res.patternKey, res.coreFrame || res.naturalEn);
    let patternLabel = String(
      res.patternLabel || `핵심 말하기 패턴 (${res.coreFrame || ""})`
    ).trim();
    let coreFrame = String(res.coreFrame || res.naturalEn || "").trim();
    let category = VALID_CATEGORIES.includes(res.category)
      ? res.category
      : "일상·인사";

    // 기존 동일 patternKey 또는 동일 coreFrame 패턴이 있으면 정규화하여 카운트 100% 합산 보장
    const normResFrame = normalizeCoreFrame(coreFrame);
    const matchedExisting = store.entries.find(
      (e) =>
        slugifyPatternKey(e.patternKey, e.coreFrame) === patternKey ||
        (normResFrame.length >= 6 &&
          normalizeCoreFrame(e.coreFrame) === normResFrame)
    );

    if (matchedExisting) {
      patternKey = slugifyPatternKey(
        matchedExisting.patternKey,
        matchedExisting.coreFrame
      );
      patternLabel = matchedExisting.patternLabel;
      coreFrame = matchedExisting.coreFrame;
      category = matchedExisting.category || category;
    }

    const now = Date.now();
    const newEntry = sanitizeEntry(
      {
        id: `utter-${now}-${Math.random().toString(36).slice(2, 7)}`,
        ko: cleanKo,
        basicEn: res.basicEn,
        naturalEn: res.naturalEn,
        powerVerbEn: res.powerVerbEn,
        powerVerbs: res.powerVerbs,
        advancedEn: res.advancedEn,
        basicTip: res.basicTip,
        naturalTip: res.naturalTip,
        powerVerbTip: res.powerVerbTip,
        advancedTip: res.advancedTip,
        patternKey,
        patternLabel,
        coreFrame,
        category,
        note: res.note,
        vocab: res.vocab,
        count: 1,
        isSeed: false,
        createdAt: now,
        lastUsedAt: now
      },
      0
    );

    store.entries.unshift(newEntry);
    saveStore(store);

    return {
      entry: cloneEntry(newEntry),
      isDuplicate: false,
      patternTotalUses: getPatternUseCount(newEntry.patternKey)
    };
  }

  const PLAY_TIERS = ["natural", "basic", "power", "advanced"];

  function pickEnglishByMode(entry, modePref) {
    if (!entry) return "";
    if (modePref === "basic") return entry.basicEn || entry.naturalEn;
    if (modePref === "advanced") return entry.advancedEn || entry.naturalEn;
    if (modePref === "power") return entry.powerVerbEn || entry.naturalEn || entry.basicEn;
    return entry.naturalEn || entry.basicEn;
  }

  function buildTopSentencesLesson(modePref = "natural", limit = 8) {
    const normalizedMode = PLAY_TIERS.includes(modePref) ? modePref : "natural";
    const safeLimit = Math.max(1, Number(limit) || 8);

    const realEntries = store.entries.filter((e) => !e.isSeed);
    const sourcePool =
      realEntries.length > 0
        ? realEntries
        : store.entries.length > 0
        ? store.entries
        : buildSeedEntries();

    const topItems = [...sourcePool]
      .sort((a, b) => {
        const countDiff = (Number(b.count) || 1) - (Number(a.count) || 1);
        if (countDiff !== 0) return countDiff;
        return (Number(b.lastUsedAt) || 0) - (Number(a.lastUsedAt) || 0);
      })
      .slice(0, safeLimit);

    return {
      id: "dna-top-loop",
      step: "★",
      level: "내 최다 빈도 문장",
      goal: "내가 실제로 가장 많이 쓰는 핵심 문장 체화하기",
      title: "My Top Everyday Expressions",
      subtitle: "내가 가장 자주 쓰는 말 모음",
      completed: false,
      bookmarked: false,
      modePref: normalizedMode,
      sentences: topItems.map((item) => ({
        en: pickEnglishByMode(item, normalizedMode),
        ko: item.ko
      }))
    };
  }

  function getPersonalContextSummary() {
    const realEntries = store.entries.filter((e) => !e.isSeed);
    if (!realEntries.length) return "";

    const topPatterns = groupPatternsFromList(realEntries, 5);
    const patternSummary = topPatterns
      .map(
        (p, idx) =>
          `${idx + 1}) ${p.patternLabel} [누적 ${p.totalUses}회, 대표표현: "${p.sampleNaturalEn}"]`
      )
      .join(" / ");

    const recentUtterances = [...realEntries]
      .sort((a, b) => (Number(b.lastUsedAt) || 0) - (Number(a.lastUsedAt) || 0))
      .slice(0, 5)
      .map((e) => `'${e.ko}' (${e.naturalEn})`)
      .join(", ");

    return `사용자가 평소 자주 쓰는 핵심 말 패턴 TOP ${topPatterns.length}: ${patternSummary}. 최근 실제 한 말: ${recentUtterances}`;
  }

  // =========================================================
  // v17: 레거시 엔트리 ⚡만능동사 버전 lazy 업그레이드 (엔트리별 1회)
  // v18: 한국어 4단계 해설(tip) 누락분도 같은 1회 호출로 보강
  //      (기존 powerVerbEn은 절대 덮어쓰지 않음 → 기캐싱 TTS 키 보존)
  // =========================================================
  const powerUpgradeInFlight = new Map(); // id -> Promise

  function entryNeedsCoaching(e) {
    if (!e) return false;
    if (!e.powerVerbEn) return true;
    return TIP_FIELDS.some((f) => !e[f]);
  }

  function needsPowerVerbUpgrade(id) {
    const target = store.entries.find((e) => e.id === id);
    return !!target && entryNeedsCoaching(target) && !powerUpgradeInFlight.has(id);
  }

  function upgradeEntryPowerVerb(id, callGeminiJsonFn) {
    if (powerUpgradeInFlight.has(id)) return powerUpgradeInFlight.get(id);
    const target = store.entries.find((e) => e.id === id);
    if (!target) return Promise.resolve(null);
    if (!entryNeedsCoaching(target)) return Promise.resolve(cloneEntry(target));

    const caller =
      typeof callGeminiJsonFn === "function" ? callGeminiJsonFn : defaultCallGeminiJson;
    const hasPower = !!target.powerVerbEn;
    const prompt = `
당신은 원어민 만능 동사 6개(get, take, make, put, give, keep)로 어려운 영어를 쉽게 돌려 말하게 해주고, 중학생도 이해하는 친절한 한국어 해설을 붙여주는 스피킹 코치입니다.
[한국어 원문]: "${target.ko}"
[1단계 기본 표현 basicEn]: "${target.basicEn}"
[2단계 원어민 표현 naturalEn]: "${target.naturalEn}"
${hasPower ? `[⚡만능동사 표현 powerVerbEn — 이 문장을 그대로 사용]: "${target.powerVerbEn}"` : "[⚡만능동사 표현 powerVerbEn]: (없음 — 새로 만드세요)"}
[3단계 고급 표현 advancedEn]: "${target.advancedEn}"
규칙:
${hasPower ? "- powerVerbEn은 위 문장을 글자 그대로 돌려주세요." : "- powerVerbEn: 만능 동사 6개 중 1~2개를 핵심 동사로 써서, 어려운 한자어식 단어 없이 중학생 단어로 쉽게 돌려 말한 자연스러운 영어 1문장(A2~B1). 위 표현들과 똑같은 문장 금지, get ~ done, make it, take a look, keep ~ing, give ~ a try, put ~ off 같은 구동사 활용."}
- basicTip/naturalTip/powerVerbTip/advancedTip: 각 문장 아래 보여줄 친절한 한국어 해설 1문장씩(각 70자 이내, "💡 "로 시작). 문법 용어 대신 "한국어는 ~지만 영어는 ~ 순서", "어려운 단어 A 대신 쉬운 B"처럼 왜 이렇게 말하는지 설명. powerVerbTip은 어려운 단어 대신 어떤 만능동사 표현을 어떤 그림으로 썼는지 설명.
반드시 JSON만: {"powerVerbEn": "...", "powerVerbs": "TAKE + GIVE", "basicTip": "💡 ...", "naturalTip": "💡 ...", "powerVerbTip": "💡 ...", "advancedTip": "💡 ..."}
`.trim();

    const p = Promise.resolve()
      .then(() => caller(prompt))
      .then((res) => {
        const live = store.entries.find((e) => e.id === id);
        if (!live || !res || typeof res !== "object") return live ? cloneEntry(live) : null;
        let changed = false;
        if (!live.powerVerbEn) {
          const en = normalizeQuotes(res.powerVerbEn).replace(/\s+/g, " ").trim();
          if (en) {
            live.powerVerbEn = en;
            live.powerVerbs = normalizePowerVerbs(res.powerVerbs, en);
            changed = true;
          }
        }
        TIP_FIELDS.forEach((f) => {
          if (f === "powerVerbTip" && !live.powerVerbEn) return;
          const tip = sanitizeTip(res[f]);
          if (!live[f] && tip) {
            live[f] = tip;
            changed = true;
          }
        });
        if (changed) saveStore(store);
        return cloneEntry(live);
      })
      .finally(() => {
        powerUpgradeInFlight.delete(id);
      });
    powerUpgradeInFlight.set(id, p);
    return p;
  }

  // =========================================================
  // v17: 🦴 『나만의 12문장 어순 뼈대』 조회 · AI 재합성 · 초기화
  // =========================================================
  function getMyBones() {
    if (store.bones && Array.isArray(store.bones.sentences) && store.bones.sentences.length === 12) {
      return {
        sentences: store.bones.sentences.map((s) => ({ ...s })),
        isCustom: store.bones.source === "ai",
        generatedAt: store.bones.generatedAt || 0,
        keyword: store.bones.keyword || ""
      };
    }
    return { sentences: buildDefaultBones(), isCustom: false, generatedAt: 0, keyword: "" };
  }

  function resetMyBones() {
    store.bones = null;
    saveStore(store);
    return getMyBones();
  }

  function buildBonesMaterial(keyword) {
    const realEntries = store.entries.filter((e) => !e.isSeed);
    // QA R2 #1: 신규 사용자(실제 기록 0개 + 키워드 없음)도 시드 문장 + 기본 직장·일상 상황으로 정상 재합성
    const pool = realEntries.length ? realEntries : store.entries.length ? store.entries : buildSeedEntries();
    const topPool = [...pool]
      .sort((a, b) => {
        const diff = (Number(b.count) || 1) - (Number(a.count) || 1);
        if (diff !== 0) return diff;
        return (Number(b.lastUsedAt) || 0) - (Number(a.lastUsedAt) || 0);
      })
      .slice(0, 8);
    const sentenceLines = topPool
      .map((e, i) => `${i + 1}. "${e.ko}" => "${e.naturalEn}"`)
      .join("\n");
    const vocabSet = [];
    topPool.forEach((e) => {
      (e.vocab || []).forEach((v) => {
        if (vocabSet.length < 10 && !vocabSet.includes(v)) vocabSet.push(v);
      });
    });
    const summary = realEntries.length
      ? getPersonalContextSummary()
      : "아직 기록이 적은 신규 학습자입니다. 디자인·인쇄 업무(시안, 거래처, 인쇄, 일정)와 일상(식사, 가족, 통화) 기본 상황을 활용하세요.";
    return {
      summary,
      sentenceLines: sentenceLines || "- (기록 없음)",
      vocabLine: vocabSet.length ? vocabSet.join(", ") : "(없음)",
      keyword: String(keyword || "").trim().slice(0, 80)
    };
  }

  function buildBonesPrompt(material) {
    const frameworkLines = getBonesFramework()
      .map((f, i) => {
        const ex = (getDefaultBonesRaw()[i] || {}).en || "";
        return `${f.boneNo}. ${f.boneLabel}: ${f.guide || ""} (예: ${ex})`;
      })
      .join("\n");
    return `
당신은 팀 페리스(Tim Ferriss)의 '12문장 어순 해체법'으로 한국인 학습자가 영어 어순 뼈대를 체화하도록 돕는 코치입니다.
아래 [12개 어순 뼈대]의 번호와 문법 구조를 절대 바꾸지 말고, [학습자 재료]의 실제 상황·단어를 각 문장에 1개 이상 넣어 '나만의 12문장'을 만드세요.

[12개 어순 뼈대 — 번호·구조 고정]
${frameworkLines}

[학습자 재료]
- 말버릇 요약: ${material.summary}
- 자주 한 말:
${material.sentenceLines}
- 핵심 어휘: ${material.vocabLine}
- 꼭 넣고 싶은 키워드: ${material.keyword || "(없음)"}

[규칙]
- 각 문장 5~12단어, A2~B1, 실제 직장·일상에서 바로 쓰는 자연스러운 말. ko는 자연스러운 한국어 해석.
- 3·4번은 전치사 to/for를 절대 쓰지 말고 '사람 + 물건' 순서로만 쓰세요. 5번은 반드시 'it/them + to + 사람' 구조입니다.
- 1~9번(7번 의문문, 9번 don't/didn't 제외)에는 will/can/must/would 등 조동사를 쓰지 마세요. 7번은 be/do 도치 + 물음표, 9번은 don't/doesn't/didn't만 사용하세요.
- koTip: 각 문장마다 중학생도 무릎을 탁 치는 한국어 어순 비교 설명 1문장(80자 이내, "💡 "로 시작). 문법 용어 대신 그 문장의 실제 단어로 "한국어는 '~'지만, 영어는 '동사(gave) → 누구에게(the client) → 무엇을(the draft)' 순서"처럼 설명하세요.

반드시 JSON만 응답하세요:
{"sentences":[{"boneNo":1,"en":"...","ko":"...","koTip":"💡 ..."}, ... boneNo 1~12 순서대로 정확히 12개]}
`.trim();
  }

  async function regenerateMyBones(keyword, callGeminiJsonFn) {
    const caller =
      typeof callGeminiJsonFn === "function" ? callGeminiJsonFn : defaultCallGeminiJson;
    const material = buildBonesMaterial(keyword);
    const prompt = buildBonesPrompt(material);

    let best = null;
    let lastErr = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await caller(prompt);
        const checked = validateBones(res);
        if (!best || checked.failedNos.length < best.failedNos.length) best = checked;
        if (best.failedNos.length <= 2) break;
      } catch (err) {
        lastErr = err;
      }
    }
    if (!best || best.failedNos.length >= 12) {
      throw lastErr || new Error("나만의 12문장 생성에 실패했습니다. 다시 시도해 주세요.");
    }

    const defaults = buildDefaultBones();
    const sentences = [];
    for (let n = 1; n <= 12; n++) {
      const slot = best.slots[n];
      sentences.push(slot ? decorateBone(n, slot.en, slot.ko, slot.koTip) : defaults[n - 1]);
    }
    store.bones = {
      sentences,
      generatedAt: Date.now(),
      source: "ai",
      keyword: material.keyword
    };
    saveStore(store);
    return { ...getMyBones(), replacedNos: best.failedNos.slice() };
  }

  // =========================================================
  // v18: ⚡ 『원어민 만능동사 6개 마스터』 조회 · AI 맞춤 12문장 생성 · 초기화
  // =========================================================
  function getPowerVerbsDrill() {
    if (store.powerVerbs && Array.isArray(store.powerVerbs.sentences) && store.powerVerbs.sentences.length) {
      return {
        sentences: store.powerVerbs.sentences.map((s) => ({ ...s })),
        isCustom: true,
        generatedAt: store.powerVerbs.generatedAt || 0,
        keyword: store.powerVerbs.keyword || ""
      };
    }
    return { sentences: buildDefaultPowerDrill(), isCustom: false, generatedAt: 0, keyword: "" };
  }

  function resetPowerVerbsDrill() {
    store.powerVerbs = null;
    saveStore(store);
    return getPowerVerbsDrill();
  }

  function buildPowerVerbsPrompt(material) {
    const guideLines = getPowerVerbsGuide()
      .map((g) => `- ${g.verb}: ${g.core} (예: ${g.examples})`)
      .join("\n");
    return `
당신은 한국인 초보 학습자가 어려운 단어 대신 원어민 만능동사 6개(GET·TAKE·MAKE·PUT·GIVE·KEEP)로 쉽게 말하도록 돕는 스피킹 코치입니다.
[학습자 재료]의 실제 상황·단어를 넣어, 6개 동사별로 정확히 2문장씩 총 12문장의 '내 말 만능동사 치환 문장'을 만드세요.

[만능동사 6개 핵심 그림]
${guideLines}

[학습자 재료]
- 말버릇 요약: ${material.summary}
- 자주 한 말:
${material.sentenceLines}
- 핵심 어휘: ${material.vocabLine}
- 꼭 넣고 싶은 키워드: ${material.keyword || "(없음)"}

[규칙]
- verb: "GET" | "TAKE" | "MAKE" | "PUT" | "GIVE" | "KEEP" 중 하나 (대문자). 각 동사 정확히 2문장.
- en: 그 동사(활용형 got/took/made/kept 등 포함)를 핵심 동사로 쓴 5~12단어 자연스러운 실전 영어 1문장(A2~B1). review/complete/postpone/receive/attend 같은 어려운 단어는 쓰지 마세요.
- ko: 자연스러운 한국어 뜻.
- koTip: 중학생도 고개가 끄덕이는 한국어 치환 공식 설명 1문장(80자 이내, "💡 "로 시작).
  형식 예) "💡 한국인은 '마무리하다(complete)'를 떠올리지만, 원어민은 get + 일 + done(해치워진 상태로 만들다)으로 훨씬 쉽게 말해요!"

반드시 JSON만 응답하세요:
{"sentences":[{"verb":"GET","en":"...","ko":"...","koTip":"💡 ..."}, ... GET 2 → TAKE 2 → MAKE 2 → PUT 2 → GIVE 2 → KEEP 2 순서로 정확히 12개]}
`.trim();
  }

  async function regeneratePowerVerbsDrill(keyword, callGeminiJsonFn) {
    const caller =
      typeof callGeminiJsonFn === "function" ? callGeminiJsonFn : defaultCallGeminiJson;
    // 신규 사용자(비시드 0개 + 키워드 없음)도 시드 3문장 + 기본 직장·일상 재료로 폴백 (bones와 동일)
    const material = buildBonesMaterial(keyword);
    const prompt = buildPowerVerbsPrompt(material);

    let best = null;
    let lastErr = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await caller(prompt);
        const checked = validatePowerDrill(res);
        if (!best || checked.missing < best.missing) best = checked;
        if (best.missing <= 2) break;
      } catch (err) {
        lastErr = err;
      }
    }
    const totalSlots = POWER_VERB_NAMES.length * PV_CUSTOM_PER_VERB;
    if (!best || best.missing >= totalSlots / 2) {
      throw lastErr || new Error("만능동사 맞춤 문장 생성에 실패했습니다. 다시 시도해 주세요.");
    }

    // 부족 슬롯은 같은 동사의 기본 문장으로 채움 (동사별 2문장 보장)
    const defaults = buildDefaultPowerDrill();
    const sentences = [];
    const filledVerbs = [];
    POWER_VERB_NAMES.forEach((verb) => {
      const got = best.byVerb[verb].slice();
      const pool = defaults.filter(
        (d) => d.verb === verb && !got.some((g) => g.en.toLowerCase() === d.en.toLowerCase())
      );
      while (got.length < PV_CUSTOM_PER_VERB && pool.length) {
        got.push({ ...pool.shift() });
        if (!filledVerbs.includes(verb)) filledVerbs.push(verb);
      }
      got.forEach((s) => sentences.push(s));
    });

    store.powerVerbs = {
      sentences,
      generatedAt: Date.now(),
      source: "ai",
      keyword: material.keyword
    };
    saveStore(store);
    return { ...getPowerVerbsDrill(), filledVerbs };
  }

  // =========================================================
  // 모바일 호환 한국어 음성인식 (1순위 Web Speech API / 2순위 MediaRecorder + Gemini)
  // =========================================================
  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const dataUrl = String(reader.result || "");
        const commaIdx = dataUrl.indexOf(",");
        resolve(commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl);
      };
      reader.onerror = () => reject(new Error("오디오 데이터 변환에 실패했습니다."));
      reader.readAsDataURL(blob);
    });
  }

  function pickSupportedAudioMime() {
    if (typeof MediaRecorder === "undefined" || !MediaRecorder.isTypeSupported) {
      return "";
    }
    const candidates = [
      "audio/webm;codecs=opus",
      "audio/webm",
      "audio/mp4",
      "audio/ogg;codecs=opus"
    ];
    for (const mime of candidates) {
      try {
        if (MediaRecorder.isTypeSupported(mime)) return mime;
      } catch (_) {}
    }
    return "";
  }

  function startMediaRecorderFallback({
    onInterim,
    onFinal,
    onError,
    onStateChange,
    callGeminiRawFn
  }) {
    if (
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== "function" ||
      typeof MediaRecorder === "undefined"
    ) {
      const err = new Error(
        "이 브라우저는 음성 입력을 지원하지 않습니다. 아래 입력창에 직접 한국어를 입력해 주세요."
      );
      onStateChange("error");
      onError(err);
      return { stop() {} };
    }

    let mediaStream = null;
    let recorder = null;
    let autoStopTimer = null;
    let stopped = false;
    const chunks = [];

    const cleanupStream = () => {
      clearTimeout(autoStopTimer);
      if (mediaStream) {
        try {
          mediaStream.getTracks().forEach((t) => t.stop());
        } catch (_) {}
        mediaStream = null;
      }
    };

    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then((stream) => {
        if (stopped) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        mediaStream = stream;
        const mimeType = pickSupportedAudioMime();
        recorder = mimeType
          ? new MediaRecorder(stream, { mimeType })
          : new MediaRecorder(stream);

        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) {
            chunks.push(ev.data);
          }
        };

        recorder.onerror = () => {
          cleanupStream();
          onStateChange("error");
          onError(new Error("마이크 녹음 중 오류가 발생했습니다."));
        };

        recorder.onstop = async () => {
          const actualMime =
            (recorder && recorder.mimeType) || mimeType || "audio/webm";
          cleanupStream();

          if (!chunks.length) {
            onStateChange("error");
            onError(new Error("녹음된 음성이 없습니다. 다시 말씀해 주세요."));
            return;
          }

          onStateChange("processing");
          onInterim("음성을 한국어 문장으로 변환하고 있어요...");

          try {
            const audioBlob = new Blob(chunks, { type: actualMime });
            const base64Data = await blobToBase64(audioBlob);
            const cleanMime = actualMime.split(";")[0] || "audio/webm";
            const rawCaller =
              typeof callGeminiRawFn === "function"
                ? callGeminiRawFn
                : defaultCallGeminiRaw;

            const data = await rawCaller("gemini-2.5-flash", {
              contents: [
                {
                  role: "user",
                  parts: [
                    {
                      inlineData: {
                        mimeType: cleanMime,
                        data: base64Data
                      }
                    },
                    {
                      text: "이 오디오에서 사용자가 말한 한국어 문장을 들리는 그대로 정확하게 받아쓰기하세요. 부연 설명이나 따옴표 없이 오직 한국어 문장 텍스트만 출력하세요. 아무 말도 들리지 않으면 빈 문자열만 출력하세요."
                    }
                  ]
                }
              ],
              generationConfig: {
                temperature: 0.1
              }
            });

            const transcript = String(
              data?.candidates?.[0]?.content?.parts?.[0]?.text || ""
            )
              .trim()
              .replace(/^["'“”‘’]+|["'“”‘’]+$/g, "")
              .trim();

            if (!transcript) {
              onStateChange("error");
              onError(
                new Error(
                  "음성이 또렷하게 인식되지 않았습니다. 다시 한 번 말씀해 주세요."
                )
              );
              return;
            }

            onStateChange("stopped");
            onFinal(transcript);
          } catch (err) {
            onStateChange("error");
            onError(
              new Error(
                `음성 받아쓰기 실패: ${err && err.message ? err.message : "네트워크 오류"}`
              )
            );
          }
        };

        recorder.start();
        onStateChange("listening");
        onInterim("🎙️ 녹음 중... 말씀 후 버튼을 한 번 더 누르면 변환됩니다.");

        autoStopTimer = setTimeout(() => {
          if (recorder && recorder.state === "recording") {
            try {
              recorder.stop();
            } catch (_) {}
          }
        }, MAX_RECORD_MS);
      })
      .catch((err) => {
        cleanupStream();
        onStateChange("error");
        const isDenied =
          err &&
          (err.name === "NotAllowedError" || err.name === "PermissionDeniedError");
        onError(
          new Error(
            isDenied
              ? "마이크 권한이 거부되었습니다. 브라우저 설정에서 마이크 권한을 허용해 주세요."
              : "마이크를 시작할 수 없습니다. 입력창에 직접 입력해 주세요."
          )
        );
      });

    return {
      stop() {
        stopped = true;
        clearTimeout(autoStopTimer);
        if (recorder && recorder.state === "recording") {
          try {
            recorder.stop();
          } catch (_) {
            cleanupStream();
          }
        } else {
          cleanupStream();
        }
      }
    };
  }

  function startVoiceCapture(options = {}) {
    const onInterim =
      typeof options.onInterim === "function" ? options.onInterim : () => {};
    const onFinal =
      typeof options.onFinal === "function" ? options.onFinal : () => {};
    const onError =
      typeof options.onError === "function" ? options.onError : () => {};
    const onStateChange =
      typeof options.onStateChange === "function"
        ? options.onStateChange
        : () => {};
    const callGeminiRawFn = options.callGeminiRawFn;

    const SpeechRec =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRec) {
      return startMediaRecorderFallback({
        onInterim,
        onFinal,
        onError,
        onStateChange,
        callGeminiRawFn
      });
    }

    let recognition = null;
    let fallbackController = null;
    let manualStopped = false;
    let settled = false;
    let finalTranscript = "";
    let latestInterim = "";
    let safetyTimer = null;

    try {
      recognition = new SpeechRec();
      recognition.lang = "ko-KR";
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;
    } catch (_) {
      return startMediaRecorderFallback({
        onInterim,
        onFinal,
        onError,
        onStateChange,
        callGeminiRawFn
      });
    }

    recognition.onstart = () => {
      onStateChange("listening");
    };

    recognition.onresult = (event) => {
      let interimChunk = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const txt = (res[0] && res[0].transcript) || "";
        if (res.isFinal) {
          finalTranscript += txt;
        } else {
          interimChunk += txt;
        }
      }
      latestInterim = (finalTranscript + " " + interimChunk).trim();
      if (latestInterim) {
        onInterim(latestInterim);
      }
    };

    recognition.onerror = (event) => {
      clearTimeout(safetyTimer);
      if (settled) return;
      const code = event && event.error;

      // 인앱 브라우저(카톡/네이버 등)에서 SpeechRecognition 객체는 존재하지만 서비스가 막힌 경우 자동 백업 녹음 전환
      if (
        (code === "service-not-allowed" || code === "language-not-supported") &&
        !manualStopped
      ) {
        settled = true;
        fallbackController = startMediaRecorderFallback({
          onInterim,
          onFinal,
          onError,
          onStateChange,
          callGeminiRawFn
        });
        return;
      }

      if (code === "aborted" && manualStopped && (finalTranscript || latestInterim)) {
        return;
      }

      settled = true;
      onStateChange("error");
      if (code === "not-allowed") {
        onError(
          new Error(
            "마이크 권한이 차단되어 있습니다. 주소창 옆 마이크 권한을 허용해 주세요."
          )
        );
      } else if (code === "no-speech") {
        onError(
          new Error(
            "음성이 감지되지 않았습니다. 마이크에 대고 편하게 한국어로 말씀해 주세요."
          )
        );
      } else {
        onError(
          new Error(
            "음성 인식 중 일시적인 오류가 발생했습니다. 다시 시도하거나 텍스트로 입력해 주세요."
          )
        );
      }
    };

    recognition.onend = () => {
      clearTimeout(safetyTimer);
      if (fallbackController || settled) return;
      settled = true;
      const resolvedText = (finalTranscript || latestInterim || "").trim();
      onStateChange("stopped");
      if (resolvedText) {
        onFinal(resolvedText);
      } else if (!manualStopped) {
        onError(
          new Error(
            "인식된 문장이 없습니다. 마이크 버튼을 누르고 다시 말씀해 주세요."
          )
        );
      }
    };

    try {
      recognition.start();
      safetyTimer = setTimeout(() => {
        try {
          recognition.stop();
        } catch (_) {}
      }, MAX_RECORD_MS);
    } catch (_) {
      return startMediaRecorderFallback({
        onInterim,
        onFinal,
        onError,
        onStateChange,
        callGeminiRawFn
      });
    }

    return {
      stop() {
        manualStopped = true;
        clearTimeout(safetyTimer);
        if (fallbackController) {
          fallbackController.stop();
          return;
        }
        try {
          recognition.stop();
        } catch (_) {}
      }
    };
  }

  // =========================================================
  // 백업 · 복원 연동
  // =========================================================
  function exportRaw() {
    return {
      version: STORE_VERSION,
      seeded: true,
      exportedAt: Date.now(),
      entries: store.entries.map(cloneEntry),
      bones: store.bones ? { ...store.bones, sentences: store.bones.sentences.map((s) => ({ ...s })) } : null,
      powerVerbs: store.powerVerbs
        ? { ...store.powerVerbs, sentences: store.powerVerbs.sentences.map((s) => ({ ...s })) }
        : null
    };
  }

  function importRaw(data) {
    if (!data) return { importedCount: 0 };
    const rawList = Array.isArray(data)
      ? data
      : Array.isArray(data.entries)
      ? data.entries
      : null;

    if (!rawList) return { importedCount: 0 };

    const sanitized = rawList
      .map((item, idx) => sanitizeEntry(item, idx))
      .filter(Boolean);

    migrateSeedPowerVerbs(sanitized);
    const importedBones = sanitizeBonesStore(data && data.bones);
    const importedPower = sanitizePowerVerbsStore(data && data.powerVerbs);

    store = {
      version: STORE_VERSION,
      seeded: true,
      entries: sanitized,
      // 백업에 bones가 없으면(v16 이하 백업) 현재 나만의 12문장 유지
      bones: importedBones || store.bones || null,
      // v18: 백업에 powerVerbs가 없으면(v17 이하 백업) 현재 만능동사 맞춤 문장 유지
      powerVerbs: importedPower || store.powerVerbs || null
    };
    saveStore(store);
    return { importedCount: sanitized.length };
  }

  window.SpeechDNA = {
    STORAGE_KEY,
    VALID_CATEGORIES,
    getState,
    getTodayEntries,
    getAllEntries,
    getTopPatterns,
    getTopSentences,
    getPatternUseCount,
    deleteEntry,
    bumpEntryCount,
    translateAndRecord,
    buildTopSentencesLesson,
    getPersonalContextSummary,
    startVoiceCapture,
    exportRaw,
    importRaw,
    // v17
    PLAY_TIERS,
    POWER_VERB_NAMES,
    detectPowerVerbs,
    normalizePowerVerbs,
    needsPowerVerbUpgrade,
    upgradeEntryPowerVerb,
    formatEnglishChunks,
    getMyBones,
    regenerateMyBones,
    resetMyBones,
    validateBones,
    checkBoneGrammar,
    // v18
    getPowerVerbsGuide,
    getPowerVerbsDrill,
    regeneratePowerVerbsDrill,
    resetPowerVerbsDrill,
    validatePowerDrill
  };
})();
