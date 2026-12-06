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

  function buildSeedEntries() {
    const baseNow = Date.now();
    return [
      {
        id: "utter-seed-1",
        ko: "오늘 시안 확인 부탁드려요",
        basicEn: "Please check the design today.",
        naturalEn: "Could you take a look at the draft today?",
        advancedEn: "I'd appreciate it if you could review the proof today.",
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
        advancedEn: "Thankfully, we managed to get the urgent matter sorted out ahead of schedule.",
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
        advancedEn: "Would you have a few minutes to hop on a quick call at 3 PM today?",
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

  function loadStore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const initial = {
          version: 1,
          seeded: true,
          entries: buildSeedEntries()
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
          version: 1,
          seeded: true,
          entries: buildSeedEntries()
        };
        saveStore(fallback);
        return fallback;
      }

      const entries = rawList
        .map((item, idx) => sanitizeEntry(item, idx))
        .filter(Boolean);

      return {
        version: 1,
        seeded: true,
        entries
      };
    } catch (_) {
      return {
        version: 1,
        seeded: true,
        entries: buildSeedEntries()
      };
    }
  }

  function saveStore(storeObj) {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          version: 1,
          seeded: true,
          entries: storeObj.entries || []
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
사용자가 방금 한국어로 한 말을 3단계 영어 문장(쉬운 기본 / 원어민 실전 / 세련된 고급)으로 자연스럽게 번역하고, 이 문장의 핵심 영어 말하기 패턴(DNA)을 추출하세요.

[사용자가 방금 한 한국어 문장]:
"${cleanKo}"

[기존 누적 패턴 목록 (최대 12개 참고)]:
${existingPatternHint}

[작성 규칙]:
1. basicEn: 중학생도 바로 입 밖으로 꺼낼 수 있는 쉽고 짧은 기본 영어 1~2문장 (A1~A2).
2. naturalEn: 미국·영국 원어민이 실제 일상이나 직장에서 가장 자연스럽게 쓰는 실전 표현 (B1~B2).
3. advancedEn: 격식 있거나 풍부한 어휘·구동사를 활용한 고급 표현 (B2~C1).
4. patternKey: 영문 소문자와 하이픈(-)으로 된 정규화 슬러그 (예: "polite-request-check", "relief-glad-that", "schedule-availability-ask").
   ★중요: 위 [기존 누적 패턴 목록] 중 문법 구조나 화행(요청·제안·감사·안도·일정확인·의견제시 등)이 동일/유사한 패턴이 있다면 **반드시 기존 patternKey를 그대로 재사용**하여 패턴 사용 횟수가 정확히 합산되도록 하세요! 기존 목록에 없을 때만 새 patternKey를 만드세요.
5. patternLabel: 한국어 패턴 설명 + 괄호 안 핵심 영어 구문 (예: "정중한 확인·검토 요청 (Could you take a look at ~?)").
6. coreFrame: 다른 단어를 넣어 응용할 수 있는 영어 핵심 뼈대 패턴 (예: "Could you take a look at ~?").
7. category: 반드시 다음 7개 중 가장 알맞은 1개만 선택하세요:
   ["일상·인사", "업무·요청", "일정·약속", "감정·생각", "식사·카페", "가족·가정", "쇼핑·이동"]
8. note: 원어민이 이 표현을 쓸 때의 뉘앙스나 실전 팁 한국어 1줄 (65자 이내).
9. vocab: 이 문장에서 꼭 외워둘 핵심 어휘·구동사 2~3개 배열 (형식: ["영어표현 (한국어 뜻)", ...]).

반드시 아래 JSON 형식으로만 응답하세요:
{
  "basicEn": "...",
  "naturalEn": "...",
  "advancedEn": "...",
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
        advancedEn: res.advancedEn,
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

  function pickEnglishByMode(entry, modePref) {
    if (modePref === "basic") return entry.basicEn || entry.naturalEn;
    if (modePref === "advanced") return entry.advancedEn || entry.naturalEn;
    return entry.naturalEn || entry.basicEn;
  }

  function buildTopSentencesLesson(modePref = "natural", limit = 8) {
    const normalizedMode =
      modePref === "basic" || modePref === "advanced" ? modePref : "natural";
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
      version: 1,
      seeded: true,
      exportedAt: Date.now(),
      entries: store.entries.map(cloneEntry)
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

    store = {
      version: 1,
      seeded: true,
      entries: sanitized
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
    importRaw
  };
})();
