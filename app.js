(() => {
  "use strict";

  const STORAGE_KEY = "joonoo_1min_english_v3_past_diary";
  const PREV_STORAGE_KEY = "joonoo_1min_english_v2_curriculum";
  const LEGACY_STORAGE_KEY = "joonoo_1min_english_v1";
  const AUDIO_DB_NAME = "joonoo_1min_english_audio_cache";
  const AUDIO_STORE = "wav_blobs";
  const ONE_HOUR_MS = 60 * 60 * 1000;
  const DEFAULT_TTS_MODEL = "gemini-2.5-flash-preview-tts";
  const DEFAULT_PROXY_URL = "https://script.google.com/macros/s/AKfycbxkrrEXOawcHFU348vXRi50RRUDz-gCruIovf3Mz1TX2l1M0zybfpk1hZ3qVr1ll7A/exec";
  const VALID_MODES = ["speak", "patterns", "diary", "conversation"];
  const VIEW_MODES = ["both", "chunk", "en", "blind"]; // v17: 🧩 어순청크 추가
  const DNA_TIERS = ["natural", "basic", "power", "advanced"]; // v17: ⚡ 만능동사 버전
  const REFLEX_DELAYS = [1500, 2200, 3000, 4000];
  const DEFAULT_REFLEX_DELAY = 2200;
  const REFLEX_AFTER_GAP_MS = 700;

  // 기본 상태 구조
  const defaultState = {
    mode: "speak", // "speak" | "patterns" | "diary" | "conversation"
    lastStudyMode: "diary", // "diary" | "conversation"
    currentIndex: { diary: 0, conversation: 0 },
    viewMode: "both", // "both" | "chunk" | "en" | "blind"
    dnaPlayTier: "natural", // "natural" | "basic" | "power" | "advanced"
    reflexMode: false, // v17: ⚡ 2초 어순 순발력 모드
    theme: "light",
    hideHelp: false,
    settings: {
      apiKey: "",
      model: "gemini-2.5-flash",
      ttsModel: DEFAULT_TTS_MODEL,
      difficulty: "auto",
      rate: 0.95,
      voiceName: "gemini:Zephyr",
      pauseMs: 800,
      reflexDelayMs: DEFAULT_REFLEX_DELAY,
      ghSyncToken: ""
    },
    lessons: JSON.parse(JSON.stringify(window.INITIAL_LESSONS))
  };

  let state = loadState();
  let lastTranslatedResult = null; // { entry, isDuplicate, patternTotalUses }
  let activeVoiceController = null;
  let isMicRecording = false;
  let activeInlineTtsBtn = null;
  // v17: 내 패턴 탭에서 하단 도크 ▶/🔁가 재생할 대상 (마지막으로 조작한 플레이어)
  // v18: ⚡ 만능동사 필터("ALL" | GET~KEEP) · 맞춤 생성 중 플래그
  const uiState = { patternsSource: "dnaTop", bonesBusy: false, powerVerbFilter: "ALL", powerBusy: false };

  // 오디오 / 연속재생 상태
  const audioState = {
    isPlaying: false,
    isLooping: false,
    engine: "gemini", // "gemini" | "device"
    currentSentenceIdx: -1,
    loopEndTime: 0,
    loopCycle: 1,
    loopTimerInterval: null,
    nextSentenceTimeout: null,
    watchdogTimeout: null,
    chromeResumeInterval: null,
    wakeLock: null,
    audioCtx: null,
    htmlAudio: new Audio(),
    currentBlobUrl: null,
    voices: [],
    playSessionId: 0,
    activeSource: "lesson", // v17: "lesson" | "dnaTop" | "bones" · v18: | "powerVerbs"
    reflex: { phase: "idle", idx: -1, deadline: 0, ticker: null, watchdog: null, stepToken: 0, waiting: false }
  };
  audioState.htmlAudio.playsInline = true;
  audioState.htmlAudio.preload = "auto";

  // DOM 요소 캐시
  const $ = (id) => document.getElementById(id);
  const els = {
    btnInstallApp: $("btnInstallApp"),
    btnTheme: $("btnTheme"),
    btnHelp: $("btnHelp"),
    btnSettings: $("btnSettings"),
    modeTabs: document.querySelectorAll(".mode-tab"),
    speakTodayBadge: $("speakTodayBadge"),
    patternCountBadge: $("patternCountBadge"),
    diaryCountBadge: $("diaryCountBadge"),
    convCountBadge: $("convCountBadge"),
    // 뷰 컨테이너
    viewSpeak: $("viewSpeak"),
    viewPatterns: $("viewPatterns"),
    viewStudy: $("viewStudy"),
    bottomSpacer: $("bottomSpacer"),
    audioDock: $("audioDock"),
    // 🎤 내 말 번역 뷰 요소
    btnMicRecord: $("btnMicRecord"),
    micBtnIcon: $("micBtnIcon"),
    micBtnLabel: $("micBtnLabel"),
    micStatusText: $("micStatusText"),
    speakKoInput: $("speakKoInput"),
    btnClearSpeakInput: $("btnClearSpeakInput"),
    btnTranslateNow: $("btnTranslateNow"),
    speakLoading: $("speakLoading"),
    speakResultCard: $("speakResultCard"),
    todayLogCountBadge: $("todayLogCountBadge"),
    todayLogSubText: $("todayLogSubText"),
    btnMakeDiaryFromToday: $("btnMakeDiaryFromToday"),
    btnMakeConvFromToday: $("btnMakeConvFromToday"),
    makeFromTodayLoading: $("makeFromTodayLoading"),
    makeFromTodayLoadingText: $("makeFromTodayLoadingText"),
    todayUtterList: $("todayUtterList"),
    // 🧬 내 패턴 뷰 요소
    statTotalUses: $("statTotalUses"),
    statSavedSentencesSub: $("statSavedSentencesSub"),
    statTotalPatterns: $("statTotalPatterns"),
    statTodayCount: $("statTodayCount"),
    selectDnaPlayTier: $("selectDnaPlayTier"),
    btnDnaViewMode: $("btnDnaViewMode"),
    btnDnaPlayOnce: $("btnDnaPlayOnce"),
    btnDnaPlayLoop: $("btnDnaPlayLoop"),
    dnaTopPlayList: $("dnaTopPlayList"),
    patternLessonLoading: $("patternLessonLoading"),
    topPatternsList: $("topPatternsList"),
    topSentencesList: $("topSentencesList"),
    // v17: 🦴 나만의 12문장 어순 뼈대
    bonesStatusPill: $("bonesStatusPill"),
    inputBonesKeyword: $("inputBonesKeyword"),
    btnBonesRegenerate: $("btnBonesRegenerate"),
    bonesLoading: $("bonesLoading"),
    btnBonesPlayOnce: $("btnBonesPlayOnce"),
    btnBonesPlayLoop: $("btnBonesPlayLoop"),
    btnBonesReset: $("btnBonesReset"),
    bonesPlayList: $("bonesPlayList"),
    // v18: ⚡ 원어민 만능동사 6개 마스터
    btnJumpPowerVerbs: $("btnJumpPowerVerbs"),
    powerVerbsCard: $("powerVerbsCard"),
    powerVerbFilterRow: $("powerVerbFilterRow"),
    powerVerbGuideBox: $("powerVerbGuideBox"),
    powerStatusPill: $("powerStatusPill"),
    btnPowerReset: $("btnPowerReset"),
    inputPowerKeyword: $("inputPowerKeyword"),
    btnPowerRegenerate: $("btnPowerRegenerate"),
    powerLoading: $("powerLoading"),
    btnPowerPlayOnce: $("btnPowerPlayOnce"),
    btnPowerPlayLoop: $("btnPowerPlayLoop"),
    powerVerbsPlayList: $("powerVerbsPlayList"),
    // 기존 영어일기·일상회화 커리큘럼 요소
    btnPrevStep: $("btnPrevStep"),
    btnNextStep: $("btnNextStep"),
    btnOpenStepList: $("btnOpenStepList"),
    btnOpenStepListSmall: $("btnOpenStepListSmall"),
    btnOpenNewCustom: $("btnOpenNewCustom"),
    stepBadge: $("stepBadge"),
    levelBadge: $("levelBadge"),
    completedBadge: $("completedBadge"),
    lessonTitle: $("lessonTitle"),
    lessonSubtitle: $("lessonSubtitle"),
    lessonGoal: $("lessonGoal"),
    btnViewMode: $("btnViewMode"),
    btnToggleBookmark: $("btnToggleBookmark"),
    speakingStatus: $("speakingStatus"),
    sentenceList: $("sentenceList"),
    btnExplainGemini: $("btnExplainGemini"),
    grammarLoading: $("grammarLoading"),
    grammarContent: $("grammarContent"),
    writingInput: $("writingInput"),
    btnWritingHint: $("btnWritingHint"),
    btnReviewWriting: $("btnReviewWriting"),
    writingLoading: $("writingLoading"),
    writingFeedback: $("writingFeedback"),
    nextStepNum: $("nextStepNum"),
    selectQuickDifficulty: $("selectQuickDifficulty"),
    nextTopicInput: $("nextTopicInput"),
    btnCompleteOnly: $("btnCompleteOnly"),
    btnCompleteAndGenerate: $("btnCompleteAndGenerate"),
    generateLoading: $("generateLoading"),
    loopBanner: $("loopBanner"),
    loopTimerDisplay: $("loopTimerDisplay"),
    loopCycleDisplay: $("loopCycleDisplay"),
    wakeLockBadge: $("wakeLockBadge"),
    btnStopAudio: $("btnStopAudio"),
    ttsLoadingBar: $("ttsLoadingBar"),
    selectRate: $("selectRate"),
    selectVoice: $("selectVoice"),
    selectPause: $("selectPause"),
    btnPlayOnce: $("btnPlayOnce"),
    btnPlayLoop: $("btnPlayLoop"),
    btnReflexToggle: $("btnReflexToggle"),
    selectReflexDelay: $("selectReflexDelay"),
    // 모달
    modalSettings: $("modalSettings"),
    inputApiKey: $("inputApiKey"),
    btnToggleKeyVis: $("btnToggleKeyVis"),
    selectModel: $("selectModel"),
    selectTtsModel: $("selectTtsModel"),
    selectDifficulty: $("selectDifficulty"),
    inputGhSync: $("inputGhSync"),
    btnExportData: $("btnExportData"),
    btnImportData: $("btnImportData"),
    inputImportFile: $("inputImportFile"),
    btnTestApi: $("btnTestApi"),
    btnSaveSettings: $("btnSaveSettings"),
    modalStepList: $("modalStepList"),
    stepListModalTitle: $("stepListModalTitle"),
    stepListContainer: $("stepListContainer"),
    modalHelp: $("modalHelp"),
    chkDontShowHelp: $("chkDontShowHelp"),
    toast: $("toast")
  };

  // =========================================================
  // 1. 상태 저장 / 로드 / URL 해시 자동 키 등록
  // =========================================================
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const legacyRaw = localStorage.getItem(PREV_STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
        const fresh = JSON.parse(JSON.stringify(defaultState));
        if (legacyRaw) {
          try {
            const legacy = JSON.parse(legacyRaw);
            if (legacy.theme) fresh.theme = legacy.theme;
            if (legacy.hideHelp) fresh.hideHelp = legacy.hideHelp;
            if (legacy.viewMode) fresh.viewMode = legacy.viewMode;
            if (legacy.settings) {
              fresh.settings = { ...fresh.settings, ...legacy.settings };
            }
            if (legacy.lessons && Array.isArray(legacy.lessons.diary)) {
              const extraDiary = legacy.lessons.diary.filter((x) => Number(x.step) >= 4);
              fresh.lessons.diary = [...fresh.lessons.diary, ...extraDiary];
            }
            if (legacy.lessons && Array.isArray(legacy.lessons.conversation)) {
              const extraConv = legacy.lessons.conversation.filter((x) => Number(x.step) >= 4);
              fresh.lessons.conversation = [...fresh.lessons.conversation, ...extraConv];
            }
          } catch (_) {}
        }
        return fresh;
      }
      const parsed = JSON.parse(raw);
      const mergedSettings = { ...defaultState.settings, ...(parsed.settings || {}) };
      const validVoices = [
        "gemini:Zephyr", "gemini:Sulafat", "gemini:Aoede", "gemini:Kore",
        "gemini:Puck", "gemini:Fenrir", "gemini:Charon", "device:auto"
      ];
      if (!validVoices.includes(mergedSettings.voiceName)) {
        mergedSettings.voiceName = "gemini:Zephyr";
      }
      if (!mergedSettings.ttsModel) {
        mergedSettings.ttsModel = DEFAULT_TTS_MODEL;
      }
      if (!["gemini-2.5-flash", "gemini-2.5-pro"].includes(mergedSettings.model)) {
        mergedSettings.model = "gemini-2.5-flash"; // 지원 종료 모델(2.0/1.5) 자동 교체
      }
      const resolvedMode = VALID_MODES.includes(parsed.mode) ? parsed.mode : "speak";
      const resolvedLastStudy =
        parsed.lastStudyMode === "conversation" || parsed.mode === "conversation"
          ? "conversation"
          : "diary";
      const resolvedTier = DNA_TIERS.includes(parsed.dnaPlayTier)
        ? parsed.dnaPlayTier
        : "natural";
      const resolvedViewMode = VIEW_MODES.includes(parsed.viewMode) ? parsed.viewMode : "both";
      if (!REFLEX_DELAYS.includes(Number(mergedSettings.reflexDelayMs))) {
        mergedSettings.reflexDelayMs = DEFAULT_REFLEX_DELAY;
      }

      return {
        ...defaultState,
        ...parsed,
        mode: resolvedMode,
        lastStudyMode: resolvedLastStudy,
        dnaPlayTier: resolvedTier,
        viewMode: resolvedViewMode,
        reflexMode: parsed.reflexMode === true,
        currentIndex: { ...defaultState.currentIndex, ...(parsed.currentIndex || {}) },
        settings: mergedSettings,
        lessons: {
          diary: (parsed.lessons && parsed.lessons.diary && parsed.lessons.diary.length)
            ? parsed.lessons.diary
            : defaultState.lessons.diary,
          conversation: (parsed.lessons && parsed.lessons.conversation && parsed.lessons.conversation.length)
            ? parsed.lessons.conversation
            : defaultState.lessons.conversation
        }
      };
    } catch (e) {
      return JSON.parse(JSON.stringify(defaultState));
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn("저장 실패:", e);
    }
  }

  function processUrlHashParams() {
    const hash = window.location.hash;
    if (!hash || hash.length < 2) return;
    const params = new URLSearchParams(hash.slice(1));
    let changed = false;

    const apiKey = params.get("apiKey") || params.get("key");
    if (apiKey && apiKey.trim().length > 10) {
      state.settings.apiKey = apiKey.trim();
      changed = true;
      showToast("✅ 대표님 Gemini API 키가 기기에 자동 등록되었습니다!");
    }

    const ghSync = params.get("ghSync");
    if (ghSync && ghSync.trim().length > 5) {
      state.settings.ghSyncToken = ghSync.trim();
      changed = true;
    }

    if (changed) {
      saveState();
      try {
        history.replaceState(null, "", window.location.pathname + window.location.search);
      } catch (_) {}
    }
  }

  // =========================================================
  // 2. IndexedDB 오디오 캐시 (1시간 반복 시 API 재호출 0회)
  // =========================================================
  function openAudioDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) return reject(new Error("no idb"));
      const req = indexedDB.open(AUDIO_DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(AUDIO_STORE)) {
          db.createObjectStore(AUDIO_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function getCachedAudioBlob(cacheKey) {
    try {
      const db = await openAudioDb();
      return await new Promise((resolve) => {
        const tx = db.transaction(AUDIO_STORE, "readonly");
        const req = tx.objectStore(AUDIO_STORE).get(cacheKey);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
    } catch (_) {
      return null;
    }
  }

  async function putCachedAudioBlob(cacheKey, blob) {
    try {
      const db = await openAudioDb();
      await new Promise((resolve) => {
        const tx = db.transaction(AUDIO_STORE, "readwrite");
        tx.objectStore(AUDIO_STORE).put(blob, cacheKey);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch (_) {}
  }

  // =========================================================
  // 3. 유틸리티 & 모드/레슨 헬퍼
  // =========================================================
  function hashShort(str) {
    const s = String(str || "");
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(36);
  }

  function isStudyMode(m = state.mode) {
    return m === "diary" || m === "conversation";
  }

  function getStudyMode() {
    return isStudyMode(state.mode) ? state.mode : (state.lastStudyMode || "diary");
  }

  function getCurrentLessons() {
    return state.lessons[getStudyMode()];
  }

  function getCurrentLesson() {
    const studyMode = getStudyMode();
    const list = state.lessons[studyMode];
    let idx = state.currentIndex[studyMode] || 0;
    if (idx < 0) idx = 0;
    if (idx >= list.length) idx = list.length - 1;
    state.currentIndex[studyMode] = idx;
    return list[idx];
  }

  function getCurrentDnaTopLesson() {
    if (!window.SpeechDNA || typeof window.SpeechDNA.buildTopSentencesLesson !== "function") {
      return getCurrentLesson();
    }
    const tier = state.dnaPlayTier || "natural";
    const baseLesson = window.SpeechDNA.buildTopSentencesLesson(tier, 8);
    const sig = hashShort((baseLesson.sentences || []).map((s) => s.en).join("|"));
    return {
      ...baseLesson,
      id: `dna-top-${tier}-${sig}`
    };
  }

  // v17: 🦴 나만의 12문장 → 재생용 lesson 객체 (내장 WAV 미사용 → canUseBundled=false)
  function getBonesLesson() {
    const bonesData =
      window.SpeechDNA && typeof window.SpeechDNA.getMyBones === "function"
        ? window.SpeechDNA.getMyBones()
        : { sentences: [], isCustom: false };
    const sentences = (bonesData.sentences || []).map((b) => ({
      en: b.en,
      ko: b.ko,
      koTip: b.koTip || "",
      boneNo: b.boneNo,
      boneLabel: b.boneLabel
    }));
    return {
      id: `bones-${hashShort(sentences.map((s) => s.en).join("|"))}`,
      step: "🦴",
      level: bonesData.isCustom ? "나만의 12문장" : "기본 12문장",
      title: "My 12 Core Bones",
      subtitle: "나만의 12문장 어순 뼈대",
      isCustom: !!bonesData.isCustom,
      generatedAt: bonesData.generatedAt || 0,
      sentences
    };
  }

  function resolveDefaultSource() {
    if (state.mode === "patterns") {
      const ps = uiState.patternsSource;
      return ps === "bones" || ps === "powerVerbs" ? ps : "dnaTop";
    }
    return "lesson";
  }

  // v18: ⚡ 만능동사 → 재생용 lesson (현재 필터 적용 → DOM 목록과 인덱스 1:1 일치)
  const POWER_VERB_LIST = ["GET", "TAKE", "MAKE", "PUT", "GIVE", "KEEP"];
  function getPowerVerbsData() {
    return window.SpeechDNA && typeof window.SpeechDNA.getPowerVerbsDrill === "function"
      ? window.SpeechDNA.getPowerVerbsDrill()
      : { sentences: [], isCustom: false, generatedAt: 0 };
  }

  function getPowerVerbFilter() {
    const f = uiState.powerVerbFilter;
    return POWER_VERB_LIST.includes(f) ? f : "ALL";
  }

  function getPowerVerbsLesson(data = getPowerVerbsData()) {
    const filter = getPowerVerbFilter();
    const sentences = (data.sentences || [])
      .filter((s) => filter === "ALL" || s.verb === filter)
      .map((s) => ({ en: s.en, ko: s.ko, koTip: s.koTip || "", verb: s.verb }));
    return {
      id: `power-${filter}-${hashShort(sentences.map((s) => s.en).join("|"))}`,
      step: "⚡",
      level: data.isCustom ? "내 말 만능동사" : "기본 만능동사",
      title: filter === "ALL" ? "6 Power Verbs" : `Power Verb ${filter}`,
      subtitle: "원어민 만능동사 6개 마스터",
      isCustom: !!data.isCustom,
      generatedAt: data.generatedAt || 0,
      filter,
      sentences
    };
  }

  function getPlaybackLesson(source = resolveDefaultSource()) {
    if (source === "powerVerbs") return getPowerVerbsLesson();
    if (source === "bones") return getBonesLesson();
    if (source === "dnaTop") return getCurrentDnaTopLesson();
    return getCurrentLesson();
  }

  function getListElForSource(source) {
    if (source === "powerVerbs") return els.powerVerbsPlayList;
    if (source === "bones") return els.bonesPlayList;
    if (source === "dnaTop") return els.dnaTopPlayList;
    return els.sentenceList;
  }

  function getActiveSentenceListEl() {
    return getListElForSource(audioState.activeSource);
  }

  function countWords(sentences) {
    return (sentences || [])
      .map((s) => s.en || "")
      .join(" ")
      .trim()
      .split(/\s+/)
      .filter(Boolean).length;
  }

  let toastTimer = null;
  function showToast(msg, duration = 2800) {
    els.toast.textContent = msg;
    els.toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.classList.add("hidden");
    }, duration);
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatMMSS(ms) {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const min = Math.floor(totalSec / 60);
    const sec = totalSec % 60;
    return `${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  }

  function getViewModeLabel(vm) {
    if (vm === "chunk") return "🧩 청크+한";
    if (vm === "en") return "🔤 영어만";
    if (vm === "blind") return "🎧 귀뚫기";
    return "👁️ 영+한";
  }

  // v17: 🧩 영어 어순 청크 HTML (청크별 escapeHtml 후 고정 태그만 결합 → XSS 0)
  function formatChunksHtml(en) {
    const chunks =
      window.SpeechDNA && typeof window.SpeechDNA.formatEnglishChunks === "function"
        ? window.SpeechDNA.formatEnglishChunks(en)
        : [];
    if (chunks.length <= 1) return escapeHtml(en);
    return chunks
      .map((c) => `<span class="chunk">${escapeHtml(c)}</span>`)
      .join(`<span class="chunk-sep" aria-hidden="true"> / </span>`);
  }

  function resetInlineTtsButton() {
    if (activeInlineTtsBtn) {
      activeInlineTtsBtn.classList.remove("playing");
      if (activeInlineTtsBtn.dataset.origLabel) {
        activeInlineTtsBtn.textContent = activeInlineTtsBtn.dataset.origLabel;
      }
      activeInlineTtsBtn = null;
    }
  }

  // =========================================================
  // 4. UI 렌더링 (4탭 통합)
  // =========================================================
  function applyTheme() {
    document.documentElement.setAttribute("data-theme", state.theme);
    els.btnTheme.textContent = state.theme === "dark" ? "☀️" : "🌙";
  }

  function updateHeaderBadges() {
    els.diaryCountBadge.textContent = `${state.lessons.diary.length}단계`;
    els.convCountBadge.textContent = `${state.lessons.conversation.length}단계`;

    if (window.SpeechDNA && typeof window.SpeechDNA.getState === "function") {
      const dnaState = window.SpeechDNA.getState();
      const todayEntries = window.SpeechDNA.getTodayEntries
        ? window.SpeechDNA.getTodayEntries()
        : [];
      const realToday = todayEntries.filter((e) => !e.isSeed);
      if (els.speakTodayBadge) {
        els.speakTodayBadge.textContent = realToday.length > 0 ? `오늘 ${realToday.length}` : "즉시";
      }
      if (els.patternCountBadge) {
        els.patternCountBadge.textContent = `${dnaState.patternCount || 0}패턴`;
      }
    }
  }

  function renderAll() {
    applyTheme();
    updateHeaderBadges();

    // 1) 상단 4탭 활성화 상태
    els.modeTabs.forEach((tab) => {
      const active = tab.dataset.mode === state.mode;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", String(active));
    });

    // 2) 섹션 노출 제어
    const onSpeak = state.mode === "speak";
    const onPatterns = state.mode === "patterns";
    const onStudy = isStudyMode(state.mode);

    if (els.viewSpeak) els.viewSpeak.classList.toggle("hidden", !onSpeak);
    if (els.viewPatterns) els.viewPatterns.classList.toggle("hidden", !onPatterns);
    if (els.viewStudy) els.viewStudy.classList.toggle("hidden", !onStudy);

    // 오디오 도크는 영어일기·일상회화·내 패턴 탭에서 상시 표시, 내 말 번역 탭에서는 연속재생 중일 때만 표시
    const showDock = onStudy || onPatterns || (audioState.isPlaying && audioState.isLooping);
    if (els.audioDock) els.audioDock.classList.toggle("hidden", !showDock);
    if (els.bottomSpacer) els.bottomSpacer.classList.toggle("compact", !showDock);

    // 3) 오디오 옵션 동기화
    els.selectRate.value = String(state.settings.rate || 0.95);
    if ([...els.selectVoice.options].some((o) => o.value === state.settings.voiceName)) {
      els.selectVoice.value = state.settings.voiceName;
    }
    if ([...els.selectPause.options].some((o) => o.value === String(state.settings.pauseMs))) {
      els.selectPause.value = String(state.settings.pauseMs);
    }

    // 4) 뷰별 렌더링
    if (onSpeak) {
      renderSpeakView();
    } else if (onPatterns) {
      renderPatternsView();
    } else {
      renderStudyView();
    }

    updateAudioButtonsUI();
    schedulePrefetchCurrentLesson();
  }

  function renderStudyView() {
    const studyMode = getStudyMode();
    const list = state.lessons[studyMode];
    const idx = state.currentIndex[studyMode] || 0;
    const lesson = getCurrentLesson();

    els.stepBadge.textContent = `Step ${lesson.step}`;
    els.levelBadge.textContent = lesson.level || "중급 B1";
    els.completedBadge.classList.toggle("hidden", !lesson.completed);
    els.lessonTitle.textContent = lesson.title;
    const words = countWords(lesson.sentences);
    els.lessonSubtitle.textContent = `${lesson.subtitle || ""} · 약 1분 (${words}단어)`;
    if (els.lessonGoal) {
      els.lessonGoal.textContent = lesson.goal ? `🎯 학습 목표: ${lesson.goal}` : "";
      els.lessonGoal.classList.toggle("hidden", !lesson.goal);
    }

    els.btnPrevStep.disabled = idx <= 0;
    els.btnNextStep.disabled = idx >= list.length - 1;

    const vm = state.viewMode || "both";
    if (els.btnViewMode) {
      els.btnViewMode.textContent = getViewModeLabel(vm);
      els.btnViewMode.classList.add("active");
    }
    els.btnToggleBookmark.textContent = lesson.bookmarked ? "★ 즐겨찾기됨" : "☆ 즐겨찾기";
    els.btnToggleBookmark.classList.toggle("active", !!lesson.bookmarked);

    const maxStep = list.reduce((m, x) => Math.max(m, Number(x.step) || 0), 0);
    els.nextStepNum.textContent = String(maxStep + 1);
    if (els.selectQuickDifficulty) {
      els.selectQuickDifficulty.value = state.settings.difficulty || "auto";
    }
    els.btnCompleteOnly.textContent = lesson.completed ? "✓ 완료 해제" : "✓ 완료만 체크";

    renderSentenceListInto(els.sentenceList, lesson, "lesson");
    renderGrammar(lesson);
    renderWritingSection(lesson);
  }

  function renderSentenceListInto(containerEl, lesson, sourceKey = "lesson") {
    if (!containerEl || !lesson) return;
    const vm = VIEW_MODES.includes(state.viewMode) ? state.viewMode : "both";
    containerEl.classList.toggle("blind-mode", vm === "blind");
    VIEW_MODES.forEach((m) => containerEl.classList.toggle(`vm-${m}`, m === vm));
    const isActiveSource = audioState.isPlaying && audioState.activeSource === sourceKey;
    containerEl.innerHTML = (lesson.sentences || [])
      .map((s, i) => {
        const speakerBadge = s.speaker
          ? `<span class="sentence-speaker ${s.speaker === "B" ? "speaker-b" : ""}">${escapeHtml(s.speaker)}</span>`
          : "";
        const boneRow = s.boneNo
          ? `<span class="bone-label">뼈대 #${Number(s.boneNo)} · ${escapeHtml(s.boneLabel || "")}</span>`
          : "";
        // v18: 만능동사 라벨은 동사명만 (정답 구문 스포일러 0)
        const verbRow = s.verb
          ? `<span class="pv-verb-label pv-${escapeHtml(String(s.verb).toLowerCase())}">⚡ ${escapeHtml(s.verb)}</span>`
          : "";
        const enHtml = vm === "chunk" ? formatChunksHtml(s.en) : escapeHtml(s.en);
        // v17: ko는 항상 DOM에 두고 vm-* CSS로 숨김 → ⚡순발력 모드가 '영어만' 보기에서도 한국어 제시 가능
        const koHtml = s.ko ? `<p class="sentence-ko">${escapeHtml(s.ko)}</p>` : "";
        // v18: 한국어 코칭(koTip)은 영어 정답을 포함 → 귀뚫기·⚡순발력 제시 단계에서 CSS로 가림
        const tipHtml = s.koTip ? `<p class="sentence-tip">${escapeHtml(s.koTip)}</p>` : "";
        const activeCls = isActiveSource && audioState.currentSentenceIdx === i ? "active-speaking" : "";
        return `
          <div class="sentence-item ${activeCls}" data-idx="${i}">
            ${boneRow}${verbRow}
            <p class="sentence-en">${speakerBadge}${enHtml}</p>
            ${koHtml}
            ${tipHtml}
          </div>
        `;
      })
      .join("");

    containerEl.querySelectorAll(".sentence-item").forEach((el) => {
      el.addEventListener("click", () => {
        if ((state.viewMode || "both") === "blind") {
          el.classList.toggle("revealed");
        }
        const sIdx = Number(el.dataset.idx);
        if (state.mode === "patterns") uiState.patternsSource = sourceKey;
        playSingleSentence(sIdx, sourceKey);
      });
    });

    applyReflexDom(containerEl, sourceKey);
  }

  // =========================================================
  // 4-A. 🎤 내 말 번역 뷰 (#viewSpeak) 렌더링 & 액션
  // =========================================================
  function renderSpeakView() {
    if (!window.SpeechDNA) return;

    if (els.btnClearSpeakInput && els.speakKoInput) {
      els.btnClearSpeakInput.classList.toggle("hidden", !els.speakKoInput.value.trim());
    }

    renderSpeakResultCard();
    renderTodayUtterList();
  }

  function renderSpeakResultCard() {
    if (!els.speakResultCard) return;
    if (!lastTranslatedResult || !lastTranslatedResult.entry) {
      els.speakResultCard.classList.add("hidden");
      els.speakResultCard.innerHTML = "";
      return;
    }

    const { entry, isDuplicate } = lastTranslatedResult;
    const patternUses =
      window.SpeechDNA && typeof window.SpeechDNA.getPatternUseCount === "function"
        ? window.SpeechDNA.getPatternUseCount(entry.patternKey)
        : (lastTranslatedResult.patternTotalUses || entry.count || 1);

    const vocabTags = (entry.vocab || [])
      .map((v) => `<span class="vocab-tag">💡 ${escapeHtml(v)}</span>`)
      .join("");

    const dupPill = isDuplicate
      ? `<span class="pill pill-done">🔥 반복 사용 +1 (문장 누적 ${entry.count}회)</span>`
      : "";

    const powerBadge = entry.powerVerbs
      ? `<span class="power-verbs-badge">${escapeHtml(entry.powerVerbs)}</span>`
      : "";
    // v18: 각 단계 영어 문장 바로 아래 친절한 한국어 해설
    const tipLine = (tip) => (tip ? `<p class="tier-ko-tip">${escapeHtml(tip)}</p>` : "");
    const powerTierHtml = entry.powerVerbEn
      ? `
        <div class="tier-box tier-power">
          <div class="tier-top-row">
            <span class="tier-badge-label"><span class="tier-dot tier-dot-power"></span>⚡ 만능동사 6 · 쉽게 돌려 말하기 ${powerBadge}</span>
            <button type="button" class="btn-tts-mini" data-tts-en="${escapeHtml(entry.powerVerbEn)}">🔊 듣기</button>
          </div>
          <p class="tier-en-text">${escapeHtml(entry.powerVerbEn)}</p>
          ${tipLine(entry.powerVerbTip)}
        </div>`
      : "";

    els.speakResultCard.innerHTML = `
      <div class="result-ko-header">
        <div class="result-badges-row">
          <span class="pill-pattern">🧬 ${escapeHtml(entry.patternLabel)} · 누적 ${patternUses}회</span>
          <span class="pill-category">${escapeHtml(entry.category || "일상·인사")}</span>
          ${dupPill}
        </div>
        <p class="result-ko-text">“${escapeHtml(entry.ko)}”</p>
        ${entry.coreFrame ? `<p class="result-core-frame">핵심 영어 뼈대: ${escapeHtml(entry.coreFrame)}</p>` : ""}
      </div>

      <div class="tier-list">
        <div class="tier-box tier-basic">
          <div class="tier-top-row">
            <span class="tier-badge-label"><span class="tier-dot tier-dot-basic"></span>1단계 · 쉬운 기본 표현</span>
            <button type="button" class="btn-tts-mini" data-tts-en="${escapeHtml(entry.basicEn)}">🔊 듣기</button>
          </div>
          <p class="tier-en-text">${escapeHtml(entry.basicEn)}</p>
          ${tipLine(entry.basicTip)}
        </div>

        <div class="tier-box tier-natural">
          <div class="tier-top-row">
            <span class="tier-badge-label"><span class="tier-dot tier-dot-natural"></span>2단계 · 원어민 실전 표현 (추천)</span>
            <button type="button" class="btn-tts-mini" data-tts-en="${escapeHtml(entry.naturalEn)}">🔊 듣기</button>
          </div>
          <p class="tier-en-text">${escapeHtml(entry.naturalEn)}</p>
          ${tipLine(entry.naturalTip)}
        </div>
        ${powerTierHtml}

        <div class="tier-box tier-advanced">
          <div class="tier-top-row">
            <span class="tier-badge-label"><span class="tier-dot tier-dot-advanced"></span>3단계 · 고급 어휘 표현</span>
            <button type="button" class="btn-tts-mini" data-tts-en="${escapeHtml(entry.advancedEn)}">🔊 듣기</button>
          </div>
          <p class="tier-en-text">${escapeHtml(entry.advancedEn)}</p>
          ${tipLine(entry.advancedTip)}
        </div>
      </div>

      ${entry.note ? `<div class="speak-tip-box">💬 <strong>원어민 뉘앙스 팁:</strong> ${escapeHtml(entry.note)}</div>` : ""}
      ${vocabTags ? `<div class="grammar-vocab-tags" style="margin-top:9px;">${vocabTags}</div>` : ""}
    `;

    els.speakResultCard.classList.remove("hidden");
    els.speakResultCard.querySelectorAll("[data-tts-en]").forEach((btn) => {
      btn.addEventListener("click", () => {
        playArbitraryEnglish(btn.getAttribute("data-tts-en"), btn);
      });
    });
    maybeUpgradePowerVerb(entry);
  }

  // v17: 레거시(v15/v16) 사용자 엔트리는 카드에 띄울 때 ⚡만능동사 버전을 백그라운드로 1회 보강
  // v18: 한국어 4단계 해설(tip) 누락 엔트리도 같은 1회 호출로 보강 (기존 powerVerbEn 보존)
  const powerUpgradeTried = new Set(); // 세션당 엔트리별 1회만 시도 (실패 시 반복 호출 0회)
  function maybeUpgradePowerVerb(entry) {
    const dna = window.SpeechDNA;
    if (!entry || !dna || typeof dna.needsPowerVerbUpgrade !== "function") return;
    if (powerUpgradeTried.has(entry.id)) return;
    if (!dna.needsPowerVerbUpgrade(entry.id) || !hasGeminiAccess()) return;
    powerUpgradeTried.add(entry.id);
    const hadPower = !!entry.powerVerbEn;
    dna
      .upgradeEntryPowerVerb(entry.id, callGeminiJson)
      .then((updated) => {
        if (!updated) return;
        if (state.mode === "speak") renderTodayUtterList();
        const showing = lastTranslatedResult && lastTranslatedResult.entry;
        if (!showing || showing.id !== updated.id) return;
        lastTranslatedResult = { ...lastTranslatedResult, entry: updated };
        if (state.mode === "speak") renderSpeakResultCard();
        if (!hadPower && updated.powerVerbEn) prefetchTranslatedEntry(updated);
      })
      .catch(() => {});
  }

  function renderTodayUtterList() {
    if (!els.todayUtterList || !window.SpeechDNA) return;
    const todayItems = window.SpeechDNA.getTodayEntries();
    const allItems = window.SpeechDNA.getAllEntries();
    const showingToday = todayItems.length > 0;
    const listToRender = showingToday ? todayItems : allItems.slice(0, 8);

    if (els.todayLogCountBadge) {
      els.todayLogCountBadge.textContent = `${todayItems.length}문장`;
    }
    if (els.todayLogSubText) {
      els.todayLogSubText.textContent = showingToday
        ? "오늘 말한 문장들로 나만의 1분 영어일기·회화 지문을 바로 만들 수 있어요"
        : "오늘 아직 새로 말한 문장이 없어 최근 기록된 표현을 표시합니다";
    }

    if (!listToRender.length) {
      els.todayUtterList.innerHTML = `
        <div class="grammar-empty">
          <p>아직 기록된 내 문장이 없습니다. 위에서 한국어로 말하거나 입력해 첫 표현을 적립해 보세요!</p>
        </div>
      `;
      return;
    }

    els.todayUtterList.innerHTML = listToRender
      .map((item) => {
        const seedBadge = item.isSeed ? `<span class="pill-category">예시</span>` : "";
        // v18: ⚡ 만능동사 표현을 기록장 카드에 전면 노출 (상단 라벨행 / 문장 / 한국어 팁 분리 → 390px 오버플로 0)
        const powerHtml = item.powerVerbEn
          ? `
            <div class="utter-power">
              <div class="utter-power-head">
                <span class="utter-power-label">⚡ 만능동사</span>
                ${item.powerVerbs ? `<span class="power-verbs-badge">${escapeHtml(item.powerVerbs)}</span>` : ""}
                <button type="button" class="btn-tts-mini utter-power-tts" data-utter-tts="${escapeHtml(item.powerVerbEn)}" aria-label="만능동사 문장 듣기">🔊</button>
              </div>
              <p class="utter-power-en" data-inspect-id="${escapeHtml(item.id)}">${escapeHtml(item.powerVerbEn)}</p>
              ${item.powerVerbTip ? `<p class="utter-power-tip">${escapeHtml(item.powerVerbTip)}</p>` : ""}
            </div>`
          : `
            <div class="utter-power utter-power-empty" data-inspect-id="${escapeHtml(item.id)}">
              <span class="utter-power-label">⚡ 만능동사</span>
              <span class="utter-power-tip">문장을 터치하면 GET·TAKE·MAKE 같은 쉬운 만능동사 버전을 만들어 드려요</span>
            </div>`;
        return `
          <div class="utter-item" data-entry-id="${escapeHtml(item.id)}">
            <div class="utter-top">
              <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
                <span class="utter-pattern-tag">🧬 ${escapeHtml(item.coreFrame || item.patternLabel)}</span>
                ${seedBadge}
              </div>
              <span class="utter-count-badge">${Number(item.count) || 1}회 누적</span>
            </div>
            <p class="utter-ko" data-inspect-id="${escapeHtml(item.id)}">${escapeHtml(item.ko)}</p>
            <p class="utter-en" data-inspect-id="${escapeHtml(item.id)}">${escapeHtml(item.naturalEn)}</p>
            ${powerHtml}
            <div class="utter-actions">
              <div class="utter-actions-left">
                <button type="button" class="btn-utter-action primary" data-utter-tts="${escapeHtml(item.naturalEn)}">🔊 원어민 발음</button>
                <button type="button" class="btn-utter-action" data-utter-bump="${escapeHtml(item.id)}">+1 연습체크</button>
              </div>
              <button type="button" class="btn-utter-delete" data-utter-del="${escapeHtml(item.id)}" aria-label="기록 삭제">✕ 삭제</button>
            </div>
          </div>
        `;
      })
      .join("");

    // 문장 텍스트 클릭 시 상단 3단계 결과 카드에 자세히 열기
    els.todayUtterList.querySelectorAll("[data-inspect-id]").forEach((el) => {
      el.addEventListener("click", () => {
        const id = el.getAttribute("data-inspect-id");
        const found = window.SpeechDNA.getAllEntries().find((x) => x.id === id);
        if (!found) return;
        lastTranslatedResult = {
          entry: found,
          isDuplicate: false,
          patternTotalUses: window.SpeechDNA.getPatternUseCount(found.patternKey)
        };
        renderSpeakResultCard();
        els.speakResultCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
    });

    // 원어민 발음 버튼
    els.todayUtterList.querySelectorAll("[data-utter-tts]").forEach((btn) => {
      btn.addEventListener("click", () => {
        playArbitraryEnglish(btn.getAttribute("data-utter-tts"), btn);
      });
    });

    // +1 연습체크 버튼
    els.todayUtterList.querySelectorAll("[data-utter-bump]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-utter-bump");
        const updated = window.SpeechDNA.bumpEntryCount(id);
        if (!updated) return;
        if (lastTranslatedResult && lastTranslatedResult.entry && lastTranslatedResult.entry.id === id) {
          lastTranslatedResult = {
            entry: updated,
            isDuplicate: false,
            patternTotalUses: window.SpeechDNA.getPatternUseCount(updated.patternKey)
          };
        }
        updateHeaderBadges();
        renderSpeakView();
        showToast(`🔥 연습 체크 완료! (누적 ${updated.count}회)`);
      });
    });

    // 삭제 버튼
    els.todayUtterList.querySelectorAll("[data-utter-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-utter-del");
        window.SpeechDNA.deleteEntry(id);
        if (lastTranslatedResult && lastTranslatedResult.entry && lastTranslatedResult.entry.id === id) {
          lastTranslatedResult = null;
        }
        updateHeaderBadges();
        renderSpeakView();
        showToast("🗑️ 선택한 문장 기록을 삭제했습니다.");
      });
    });
  }

  function setMicUiState(status, customStatusMsg = "") {
    if (!els.btnMicRecord) return;
    if (status === "listening") {
      isMicRecording = true;
      els.btnMicRecord.classList.add("recording");
      els.micBtnIcon.textContent = "⏹️";
      els.micBtnLabel.textContent = "듣고 있어요... 다시 누르면 완료";
      els.micStatusText.textContent =
        customStatusMsg || "🎙️ 듣고 있어요... 편하게 한국어로 말씀하세요 (다시 누르면 완료)";
      els.micStatusText.classList.add("recording-active");
    } else if (status === "processing") {
      isMicRecording = false;
      els.btnMicRecord.classList.remove("recording");
      els.micBtnIcon.textContent = "⏳";
      els.micBtnLabel.textContent = "음성 문장 인식 중...";
      els.micStatusText.textContent = customStatusMsg || "⏳ 음성을 한국어 텍스트로 변환하고 있어요...";
      els.micStatusText.classList.add("recording-active");
    } else {
      isMicRecording = false;
      activeVoiceController = null;
      els.btnMicRecord.classList.remove("recording");
      els.micBtnIcon.textContent = "🎙️";
      els.micBtnLabel.textContent = "터치하고 한국어로 말하기";
      els.micStatusText.textContent =
        customStatusMsg || "조용한 곳에서는 아래 입력창에 직접 타이핑해도 바로 변환됩니다";
      els.micStatusText.classList.remove("recording-active");
    }
  }

  function toggleVoiceCapture() {
    if (!window.SpeechDNA || typeof window.SpeechDNA.startVoiceCapture !== "function") {
      showToast("⚠️ 음성 엔진이 아직 준비되지 않았습니다.");
      return;
    }

    if (isMicRecording && activeVoiceController) {
      activeVoiceController.stop();
      return;
    }

    stopAudio(true);
    setMicUiState("listening");

    activeVoiceController = window.SpeechDNA.startVoiceCapture({
      callGeminiRawFn: callGeminiRaw,
      onStateChange: (st) => {
        if (st === "listening") {
          setMicUiState("listening");
        } else if (st === "processing") {
          setMicUiState("processing");
        } else if (st === "stopped" || st === "error") {
          setMicUiState("idle");
        }
      },
      onInterim: (txt) => {
        const str = String(txt || "").trim();
        if (!str) return;
        if (str.startsWith("🎙️") || str.startsWith("음성을 한국어 문장으로")) {
          els.micStatusText.textContent = str;
          return;
        }
        els.speakKoInput.value = str;
        if (els.btnClearSpeakInput) els.btnClearSpeakInput.classList.remove("hidden");
      },
      onFinal: (finalTxt) => {
        setMicUiState("idle");
        const clean = String(finalTxt || "").trim();
        if (!clean) return;
        els.speakKoInput.value = clean;
        if (els.btnClearSpeakInput) els.btnClearSpeakInput.classList.remove("hidden");
        handleTranslateSpeakInput(clean);
      },
      onError: (err) => {
        setMicUiState("idle");
        showToast(`⚠️ ${(err && err.message) || "음성 인식에 실패했습니다."}`, 4000);
      }
    });
  }

  async function handleTranslateSpeakInput(overrideText) {
    if (!window.SpeechDNA) return;
    const koText = String(
      typeof overrideText === "string" ? overrideText : (els.speakKoInput.value || "")
    ).trim();

    if (!koText) {
      showToast("🎤 먼저 한국어 문장을 말하거나 입력해 주세요!");
      els.speakKoInput.focus();
      return;
    }

    els.btnTranslateNow.disabled = true;
    els.speakLoading.classList.remove("hidden");

    try {
      const result = await window.SpeechDNA.translateAndRecord(koText, callGeminiJson);
      lastTranslatedResult = result;
      prefetchTranslatedEntry(result.entry); // [🔊 듣기] 누르기 전에 미리 합성 시작
      updateHeaderBadges();
      renderSpeakView();
      if (result.isDuplicate) {
        showToast(`🧬 이미 저장된 내 표현입니다! 사용 횟수 +1 누적 (${result.entry.count}회)`);
      } else {
        showToast("✨ 4단계 영어 변환(⚡만능동사 포함) & 내 패턴 DNA 적립 완료!");
      }
      els.speakResultCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
    } catch (err) {
      showToast(`⚠️ ${err.message || "번역 중 오류가 발생했습니다."}`, 4200);
    } finally {
      els.btnTranslateNow.disabled = false;
      els.speakLoading.classList.add("hidden");
    }
  }

  // =========================================================
  // 4-B. 🧬 내 패턴 뷰 (#viewPatterns) 렌더링 & 액션
  // =========================================================
  function renderPatternsView() {
    if (!window.SpeechDNA) return;

    const dnaState = window.SpeechDNA.getState();
    const todayItems = window.SpeechDNA.getTodayEntries();

    if (els.statTotalUses) els.statTotalUses.textContent = `${dnaState.totalCount || 0}회`;
    if (els.statSavedSentencesSub) els.statSavedSentencesSub.textContent = `문장 ${dnaState.uniqueCount || 0}개`;
    if (els.statTotalPatterns) els.statTotalPatterns.textContent = `${dnaState.patternCount || 0}개`;
    if (els.statTodayCount) els.statTodayCount.textContent = `${todayItems.length}개`;

    if (els.selectDnaPlayTier) {
      els.selectDnaPlayTier.value = state.dnaPlayTier || "natural";
    }
    if (els.btnDnaViewMode) {
      els.btnDnaViewMode.textContent = getViewModeLabel(state.viewMode || "both");
      els.btnDnaViewMode.classList.add("active");
    }

    // 1) 최다 빈도 문장 1시간 연속재생 리스트 렌더링
    const topLesson = getCurrentDnaTopLesson();
    renderSentenceListInto(els.dnaTopPlayList, topLesson, "dnaTop");

    // 1-B) v17: 🦴 나만의 12문장 어순 뼈대
    renderBonesSection();

    // 1-A) v18: ⚡ 원어민 만능동사 6개 마스터
    renderPowerVerbsSection();

    // 2) 내가 가장 많이 쓰는 말 패턴 TOP 랭킹
    const topPatterns = window.SpeechDNA.getTopPatterns(8);
    if (!topPatterns.length) {
      els.topPatternsList.innerHTML = `<div class="grammar-empty">아직 누적된 말 패턴이 없습니다. [🎤 내 말 번역] 탭에서 평소 자주 쓰는 말을 기록해 보세요!</div>`;
    } else {
      els.topPatternsList.innerHTML = topPatterns
        .map((p, i) => {
          const rankNum = i + 1;
          const medalCls = rankNum <= 3 ? `rank-${rankNum}` : "";
          return `
            <div class="pattern-rank-card">
              <div class="pattern-rank-top">
                <div class="pattern-rank-badges">
                  <span class="rank-medal ${medalCls}">${rankNum}위</span>
                  <span class="pill-category">${escapeHtml(p.category || "일상")}</span>
                </div>
                <span class="pattern-uses-pill">🔥 누적 ${p.totalUses}회</span>
              </div>
              <p class="pattern-title">${escapeHtml(p.patternLabel)}</p>
              <div class="pattern-frame-box">뼈대 패턴: ${escapeHtml(p.coreFrame)}</div>
              <div class="pattern-sample-row">
                <div class="pattern-sample-texts">
                  <p class="pattern-sample-en">“${escapeHtml(p.sampleNaturalEn)}”</p>
                  <p class="pattern-sample-ko">${escapeHtml(p.sampleKo)}</p>
                </div>
                <button type="button" class="btn-tts-mini" data-pattern-tts="${escapeHtml(p.sampleNaturalEn)}">🔊</button>
              </div>
              <button type="button" class="btn-pattern-drill" data-drill-idx="${i}">
                ✨ 이 패턴 집중 훈련 지문 만들기
              </button>
            </div>
          `;
        })
        .join("");

      els.topPatternsList.querySelectorAll("[data-pattern-tts]").forEach((btn) => {
        btn.addEventListener("click", () => {
          playArbitraryEnglish(btn.getAttribute("data-pattern-tts"), btn);
        });
      });

      els.topPatternsList.querySelectorAll("[data-drill-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const pIdx = Number(btn.getAttribute("data-drill-idx"));
          const targetPattern = topPatterns[pIdx];
          if (targetPattern) {
            generateLessonFromPattern(targetPattern, btn);
          }
        });
      });
    }

    // 3) 내가 가장 자주 한 말 TOP 10
    const topSentences = window.SpeechDNA.getTopSentences(10);
    if (!topSentences.length) {
      els.topSentencesList.innerHTML = `<div class="grammar-empty">아직 저장된 내 문장이 없습니다.</div>`;
    } else {
      const tier = state.dnaPlayTier || "natural";
      els.topSentencesList.innerHTML = topSentences
        .map((item, i) => {
          const enByTier =
            tier === "power"
              ? (item.powerVerbEn || item.naturalEn)
              : tier === "basic"
              ? item.basicEn
              : tier === "advanced"
              ? item.advancedEn
              : item.naturalEn;
          return `
            <div class="top-sent-item" data-top-tts="${escapeHtml(enByTier)}">
              <span class="top-sent-rank">${i + 1}</span>
              <div class="top-sent-body">
                <p class="top-sent-en">${escapeHtml(enByTier)}</p>
                <p class="top-sent-ko">${escapeHtml(item.ko)}</p>
              </div>
              <div class="top-sent-meta">
                <span class="utter-count-badge">${Number(item.count) || 1}회</span>
                <span style="font-size:13px;" aria-hidden="true">🔊</span>
              </div>
            </div>
          `;
        })
        .join("");

      els.topSentencesList.querySelectorAll("[data-top-tts]").forEach((row) => {
        row.addEventListener("click", () => {
          playArbitraryEnglish(row.getAttribute("data-top-tts"), null);
        });
      });
    }
  }

  // =========================================================
  // 4-B2. v17 🦴 나만의 12문장 어순 뼈대 (팀 페리스 12문장 해체법)
  // =========================================================
  function renderBonesSection() {
    if (!els.bonesPlayList) return;
    const bonesLesson = getBonesLesson();
    if (els.bonesStatusPill) {
      if (bonesLesson.isCustom) {
        const d = new Date(bonesLesson.generatedAt || Date.now());
        els.bonesStatusPill.textContent = `✨ 나만의 12문장 · ${d.getMonth() + 1}/${d.getDate()}`;
        els.bonesStatusPill.classList.add("pill-done");
      } else {
        els.bonesStatusPill.textContent = "기본 12문장";
        els.bonesStatusPill.classList.remove("pill-done");
      }
    }
    if (els.btnBonesReset) els.btnBonesReset.classList.toggle("hidden", !bonesLesson.isCustom);
    renderSentenceListInto(els.bonesPlayList, bonesLesson, "bones");
  }

  function prefetchBonesClips(voice, opts = { allowFallback: false }) {
    const lesson = getBonesLesson();
    const items = lessonTtsItems(lesson, voice);
    // 12문장 = chirp_batch_tts 1회 (CHIRP_BATCH_MAX 12, Code.gs MAX_BATCH 16)
    if (items.length) ensureTtsClips(items, opts).catch(() => {});
  }

  async function handleRegenerateBones() {
    if (!window.SpeechDNA || typeof window.SpeechDNA.regenerateMyBones !== "function") return;
    if (uiState.bonesBusy) return;
    const keyword = (els.inputBonesKeyword && els.inputBonesKeyword.value || "").trim();
    uiState.bonesBusy = true;
    if (els.btnBonesRegenerate) els.btnBonesRegenerate.disabled = true;
    if (els.bonesLoading) els.bonesLoading.classList.remove("hidden");
    try {
      const res = await window.SpeechDNA.regenerateMyBones(keyword, callGeminiJson);
      if (audioState.isPlaying && audioState.activeSource === "bones") stopAudio(true);
      uiState.patternsSource = "bones";
      if (state.mode === "patterns") renderPatternsView();
      const voiceSetting = state.settings.voiceName || "gemini:Zephyr";
      if (voiceSetting.startsWith("gemini:")) {
        prefetchBonesClips(voiceSetting.split(":")[1] || "Zephyr");
      }
      const replaced = (res && res.replacedNos) || [];
      showToast(
        replaced.length
          ? `🦴 나만의 12문장 완성! (뼈대 #${replaced.join(", #")}는 기본 문장 유지)`
          : "🦴 내 말로 만든 나만의 12문장 완성! 원어민 음성까지 미리 준비합니다.",
        3600
      );
    } catch (err) {
      showToast(`⚠️ ${err.message || "12문장 생성 실패"}`, 4200);
    } finally {
      uiState.bonesBusy = false;
      if (els.btnBonesRegenerate) els.btnBonesRegenerate.disabled = false;
      if (els.bonesLoading) els.bonesLoading.classList.add("hidden");
    }
  }

  function handleResetBones() {
    if (!window.SpeechDNA || typeof window.SpeechDNA.resetMyBones !== "function") return;
    if (audioState.isPlaying && audioState.activeSource === "bones") stopAudio(true);
    window.SpeechDNA.resetMyBones();
    renderPatternsView();
    schedulePrefetchCurrentLesson();
    showToast("↺ 기본 12문장으로 되돌렸습니다.");
  }

  // =========================================================
  // 4-B3. v18 ⚡ 『원어민 만능동사 6개 마스터』 (GET · TAKE · MAKE · PUT · GIVE · KEEP)
  // =========================================================
  function getPowerVerbsGuideList() {
    return window.SpeechDNA && typeof window.SpeechDNA.getPowerVerbsGuide === "function"
      ? window.SpeechDNA.getPowerVerbsGuide()
      : [];
  }

  function renderPowerVerbsSection() {
    if (!els.powerVerbsPlayList) return;
    const data = getPowerVerbsData();
    const all = data.sentences || [];
    const filter = getPowerVerbFilter();

    if (els.powerStatusPill) {
      if (data.isCustom) {
        const d = new Date(data.generatedAt || Date.now());
        els.powerStatusPill.textContent = `✨ 내 말 맞춤 ${all.length}문장 · ${d.getMonth() + 1}/${d.getDate()}`;
        els.powerStatusPill.classList.add("pill-done");
      } else {
        els.powerStatusPill.textContent = `기본 ${all.length}문장`;
        els.powerStatusPill.classList.remove("pill-done");
      }
    }
    if (els.btnPowerReset) els.btnPowerReset.classList.toggle("hidden", !data.isCustom);

    // 필터 칩 7개 (전체 + 6동사, 개수 동적 표시)
    if (els.powerVerbFilterRow) {
      const chips = [{ key: "ALL", label: `전체 ${all.length}` }].concat(
        POWER_VERB_LIST.map((v) => ({ key: v, label: v, count: all.filter((s) => s.verb === v).length }))
      );
      els.powerVerbFilterRow.innerHTML = chips
        .map((c) => {
          const on = c.key === filter;
          const countHtml = c.count != null ? `<span class="pv-chip-count">${c.count}</span>` : "";
          return `<button type="button" class="pv-filter-chip ${on ? "active" : ""}" data-pv-filter="${c.key}" role="tab" aria-selected="${on}">${escapeHtml(c.label)}${countHtml}</button>`;
        })
        .join("");
      els.powerVerbFilterRow.querySelectorAll("[data-pv-filter]").forEach((btn) => {
        btn.addEventListener("click", () => setPowerVerbFilter(btn.getAttribute("data-pv-filter")));
      });
    }

    // 원어민 머릿속 한국어 핵심 그림 설명 박스
    if (els.powerVerbGuideBox) {
      const guide = getPowerVerbsGuideList();
      if (filter === "ALL") {
        els.powerVerbGuideBox.innerHTML = `
          <p class="pv-guide-intro">💡 어려운 단어(review·complete·postpone…)를 몰라도 괜찮아요! 원어민은 이 6개 동사에 짧은 단어를 붙여 대부분의 말을 해요. 동사를 누르면 자세한 그림 설명과 예문만 모아 볼 수 있어요.</p>
          <div class="pv-guide-grid">
            ${guide
              .map(
                (g) => `
              <button type="button" class="pv-mini-card pv-${g.verb.toLowerCase()}" data-pv-filter="${g.verb}">
                <span class="pv-mini-verb">${escapeHtml(g.emoji)} ${escapeHtml(g.verb)}</span>
                <span class="pv-mini-core">${escapeHtml(g.core)}</span>
              </button>`
              )
              .join("")}
          </div>`;
        els.powerVerbGuideBox.querySelectorAll("[data-pv-filter]").forEach((btn) => {
          btn.addEventListener("click", () => setPowerVerbFilter(btn.getAttribute("data-pv-filter")));
        });
      } else {
        const g = guide.find((x) => x.verb === filter) || { verb: filter, emoji: "⚡", core: "", desc: "", examples: "" };
        els.powerVerbGuideBox.innerHTML = `
          <div class="pv-detail pv-${g.verb.toLowerCase()}">
            <p class="pv-detail-head"><span class="pv-detail-verb">${escapeHtml(g.emoji)} ${escapeHtml(g.verb)}</span> 원어민 머릿속 그림</p>
            ${g.core ? `<p class="pv-detail-core">${escapeHtml(g.core)}</p>` : ""}
            ${g.desc ? `<p class="pv-detail-desc">${escapeHtml(g.desc)}</p>` : ""}
            ${g.examples ? `<p class="pv-detail-ex">📝 ${escapeHtml(g.examples)}</p>` : ""}
          </div>`;
      }
    }

    renderSentenceListInto(els.powerVerbsPlayList, getPowerVerbsLesson(data), "powerVerbs");
  }

  function getPowerLoopLabel() {
    const f = getPowerVerbFilter();
    return f === "ALL" ? "만능동사 1시간 연속재생" : `${f} 문장 1시간 연속재생`;
  }

  // 필터 변경: 만능동사 재생 중일 때만 개입 (연속재생→새 목록으로 재시작, 단발→정지) / 타 소스 재생은 유지
  function setPowerVerbFilter(next) {
    const target = POWER_VERB_LIST.includes(next) ? next : "ALL";
    if (target === getPowerVerbFilter()) return;
    const pvPlaying = audioState.isPlaying && !activeInlineTtsBtn && audioState.activeSource === "powerVerbs";
    const wasLoop = audioState.isLooping;
    if (pvPlaying) stopAudio(true);
    uiState.powerVerbFilter = target;
    uiState.patternsSource = "powerVerbs";
    renderPowerVerbsSection();
    updateAudioButtonsUI();
    if (pvPlaying && wasLoop) startPlayback(true, "powerVerbs");
  }

  // 전체 문장(필터 무관) 선행 캐싱: ensureTtsClips 1회 → CHIRP_BATCH_MAX(12) 기준 12 + 6 두 배치 자동 분할
  function prefetchPowerVerbsClips(voice, opts = { allowFallback: false }) {
    const items = (getPowerVerbsData().sentences || [])
      .map((s) => ({ text: s.en, voice }))
      .filter((it) => normalizeTtsText(it.text));
    if (items.length) ensureTtsClips(items, opts).catch(() => {});
  }

  async function handleRegeneratePowerVerbs() {
    if (!window.SpeechDNA || typeof window.SpeechDNA.regeneratePowerVerbsDrill !== "function") return;
    if (uiState.powerBusy) return;
    const keyword = ((els.inputPowerKeyword && els.inputPowerKeyword.value) || "").trim();
    uiState.powerBusy = true;
    if (els.btnPowerRegenerate) els.btnPowerRegenerate.disabled = true;
    if (els.powerLoading) els.powerLoading.classList.remove("hidden");
    try {
      const res = await window.SpeechDNA.regeneratePowerVerbsDrill(keyword, callGeminiJson);
      if (audioState.isPlaying && audioState.activeSource === "powerVerbs") stopAudio(true);
      uiState.patternsSource = "powerVerbs";
      uiState.powerVerbFilter = "ALL";
      if (state.mode === "patterns") renderPatternsView();
      const voiceSetting = state.settings.voiceName || "gemini:Zephyr";
      if (voiceSetting.startsWith("gemini:")) {
        prefetchPowerVerbsClips(voiceSetting.split(":")[1] || "Zephyr");
      }
      const filled = (res && res.filledVerbs) || [];
      showToast(
        filled.length
          ? `⚡ 내 말 만능동사 ${res.sentences.length}문장 완성! (${filled.join("·")} 일부는 기본 문장 사용)`
          : `⚡ 내 말로 만든 만능동사 ${res.sentences.length}문장 완성! 원어민 음성까지 미리 준비합니다.`,
        3600
      );
    } catch (err) {
      showToast(`⚠️ ${err.message || "만능동사 문장 생성 실패"}`, 4200);
    } finally {
      uiState.powerBusy = false;
      if (els.btnPowerRegenerate) els.btnPowerRegenerate.disabled = false;
      if (els.powerLoading) els.powerLoading.classList.add("hidden");
    }
  }

  function handleResetPowerVerbs() {
    if (!window.SpeechDNA || typeof window.SpeechDNA.resetPowerVerbsDrill !== "function") return;
    if (audioState.isPlaying && audioState.activeSource === "powerVerbs") stopAudio(true);
    window.SpeechDNA.resetPowerVerbsDrill();
    uiState.powerVerbFilter = "ALL";
    renderPatternsView();
    schedulePrefetchCurrentLesson();
    showToast("↺ 기본 18문장으로 되돌렸습니다.");
  }

  // 🎤 내 말 번역 탭 → ⚡ 만능동사 카드 원터치 이동
  function jumpToPowerVerbs() {
    if (isMicRecording && activeVoiceController) activeVoiceController.stop();
    if (state.mode !== "patterns") {
      stopAudio(true);
      state.mode = "patterns";
      saveState();
      renderAll();
    }
    uiState.patternsSource = "powerVerbs";
    requestAnimationFrame(() => {
      if (els.powerVerbsCard) els.powerVerbsCard.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  // =========================================================
  // 4-C. 오늘 내가 한 말 / 내 TOP 패턴으로 새 Step 지문 자동 생성
  // =========================================================
  async function generateLessonFromTodayUtterances(targetMode) {
    if (!window.SpeechDNA) return;
    const todayEntries = window.SpeechDNA.getTodayEntries();
    const fallbackEntries = window.SpeechDNA.getTopSentences(6);
    const sourceEntries = todayEntries.length ? todayEntries : fallbackEntries;

    if (!sourceEntries.length) {
      showToast("🎤 먼저 한국어 문장을 1개 이상 입력·변환해 주세요!");
      return;
    }

    const isConv = targetMode === "conversation";
    const targetList = state.lessons[targetMode];
    const maxStep = targetList.reduce((m, x) => Math.max(m, Number(x.step) || 0), 0);
    const nextStepNum = maxStep + 1;
    const spec = getCurriculumSpec(targetMode, nextStepNum);

    const utterLines = sourceEntries
      .slice(0, 8)
      .map(
        (e, i) =>
          `${i + 1}. 한국어: "${e.ko}" | 원어민표현: "${e.naturalEn}" | 패턴: ${e.coreFrame || e.patternLabel}`
      )
      .join("\n");

    const prompt = `
당신은 사용자가 오늘 실제로 한 말들을 엮어 1분 영어 학습 지문을 만들어 주는 맞춤 영어 코치입니다.
아래 [사용자가 실제 한 말 목록]의 상황과 핵심 표현들을 자연스럽게 녹여 Step ${nextStepNum} ${isConv ? "일상회화(A/B 8문장 대화)" : "영어일기(8문장)"} 지문과 문법 해설을 작성하세요.

[모드]: ${isConv ? "일상회화 (화자 A와 B가 자연스럽게 주고받는 8문장 실전 대화)" : "영어일기 (오늘 하루 내가 한 말과 겪은 일을 돌아보는 1인칭 일기 8문장)"}
${isConv ? "" : "[영어일기 시제 절대 원칙]: 하루를 돌아보는 일기이므로 본문 문장들은 반드시 자연스러운 '과거시제(Past Tense)' 중심으로 작성하세요! (마지막 8번째 다짐/감사 문장만 현재/미래 허용)"}
[목표 난이도]: ${spec.level}
[사용자가 오늘 실제 한 말 목록]:
${utterLines}

반드시 아래 JSON 형식으로만 응답하세요:
{
  "title": "영어 제목 (간결하게)",
  "subtitle": "오늘 내 말로 만든 ${isConv ? "실전 회화" : "영어일기"}",
  "level": "내 말 맞춤 (${spec.level})",
  "goal": "오늘 내가 실제로 한 말과 핵심 패턴을 문맥 속에서 체화하기",
  "sentences": [
    ${isConv ? '{"speaker": "A", "en": "영어 문장", "ko": "자연스러운 한국어 해석"}' : '{"en": "영어 문장", "ko": "자연스러운 한국어 해석"}'}
  ],
  "grammar": {
    "overview": "오늘 내가 쓴 표현들이 지문 속에서 어떻게 자연스럽게 연결되었는지 2문장 요약 (한국어)",
    "items": [
      {
        "en": "지문 속 핵심 구절",
        "desc": "시제·패턴·원어민 뉘앙스를 초보자도 이해하기 쉽게 한국어로 2문장 설명",
        "vocab": ["표현1 (뜻)", "표현2 (뜻)"]
      }
    ]
  }
}
정확히 8문장, grammar.items는 3~5개로 작성하세요.
`.trim();

    els.btnMakeDiaryFromToday.disabled = true;
    els.btnMakeConvFromToday.disabled = true;
    els.makeFromTodayLoadingText.textContent = isConv
      ? "오늘 내가 한 말들로 생생한 1분 일상회화 대화를 만들고 있습니다..."
      : "오늘 내가 한 말들로 나만의 1분 영어일기를 만들고 있습니다...";
    els.makeFromTodayLoading.classList.remove("hidden");

    try {
      const result = await callGeminiJson(prompt);
      if (!result || !Array.isArray(result.sentences) || result.sentences.length < 4) {
        throw new Error("지문 생성 형식이 올바르지 않습니다.");
      }

      const newLesson = {
        id: `${targetMode}-${Date.now()}`,
        step: nextStepNum,
        level: result.level || `내 말 맞춤 · Step ${nextStepNum}`,
        goal: result.goal || "오늘 내가 한 말 체화하기",
        title: result.title || "My Words Today",
        subtitle: result.subtitle || (isConv ? "오늘 내 말로 만든 일상회화" : "오늘 내 말로 만든 영어일기"),
        completed: false,
        bookmarked: true,
        sentences: result.sentences,
        grammar: result.grammar || null
      };

      targetList.push(newLesson);
      state.currentIndex[targetMode] = targetList.length - 1;
      state.mode = targetMode;
      state.lastStudyMode = targetMode;
      stopAudio(true);
      saveState();
      renderAll();
      window.scrollTo({ top: 0, behavior: "smooth" });
      showToast(
        isConv
          ? `🎉 오늘 내가 한 말로 일상회화 Step ${nextStepNum} 완성!`
          : `🎉 오늘 내가 한 말로 영어일기 Step ${nextStepNum} 완성!`
      );
    } catch (err) {
      showToast(`⚠️ ${err.message}`, 4000);
    } finally {
      els.btnMakeDiaryFromToday.disabled = false;
      els.btnMakeConvFromToday.disabled = false;
      els.makeFromTodayLoading.classList.add("hidden");
    }
  }

  async function generateLessonFromPattern(patternObj, btnEl) {
    const targetMode = "conversation";
    const targetList = state.lessons[targetMode];
    const maxStep = targetList.reduce((m, x) => Math.max(m, Number(x.step) || 0), 0);
    const nextStepNum = maxStep + 1;

    const sampleLines = (patternObj.entries || [])
      .slice(0, 4)
      .map((e) => `- "${e.ko}" => "${e.naturalEn}"`)
      .join("\n");

    const prompt = `
당신은 한국인 학습자의 최다 빈도 말버릇 패턴을 완벽히 입에 붙게 만들어 주는 원어민 회화 코치입니다.
학습자가 평소 자주 사용하는 아래 핵심 패턴을 다양한 상황 문장으로 반복 연습할 수 있는 1분 일상회화(A/B 8문장 대화)와 문법 해설을 작성하세요.

[집중 훈련 패턴명]: ${patternObj.patternLabel}
[핵심 영어 뼈대]: ${patternObj.coreFrame}
[카테고리]: ${patternObj.category}
[학습자가 실제 했던 말 예시]:
${sampleLines || `- "${patternObj.sampleKo}" => "${patternObj.sampleNaturalEn}"`}

[작성 조건]:
- 화자 A와 B가 주고받는 자연스러운 8문장 대화(약 110~140단어, 1분 분량)로 구성하세요.
- 8문장 중 최소 3~4문장에서 핵심 뼈대(${patternObj.coreFrame}) 또는 그 자연스러운 변형 표현이 실전적으로 등장하도록 만드세요.

반드시 아래 JSON 형식으로만 응답하세요:
{
  "title": "영어 제목 (간결하게)",
  "subtitle": "핵심 패턴 집중 훈련 (${patternObj.category})",
  "level": "패턴 집중 · Step ${nextStepNum}",
  "goal": "${patternObj.coreFrame} 패턴을 실전 대화에서 자유자재로 구사하기",
  "sentences": [
    {"speaker": "A", "en": "영어 문장", "ko": "자연스러운 한국어 해석"}
  ],
  "grammar": {
    "overview": "이 핵심 패턴의 뉘앙스와 응용 비법을 친절하게 2문장으로 요약 (한국어)",
    "items": [
      {
        "en": "지문 속 패턴 활용 문장",
        "desc": "어떻게 단어를 바꿔 끼우며 응용했는지 한국어로 알기 쉽게 2문장 설명",
        "vocab": ["표현1 (뜻)", "표현2 (뜻)"]
      }
    ]
  }
}
`.trim();

    if (btnEl) btnEl.disabled = true;
    els.patternLessonLoading.classList.remove("hidden");
    els.patternLessonLoading.scrollIntoView({ behavior: "smooth", block: "nearest" });

    try {
      const result = await callGeminiJson(prompt);
      if (!result || !Array.isArray(result.sentences) || result.sentences.length < 4) {
        throw new Error("패턴 훈련 지문 생성에 실패했습니다.");
      }

      const newLesson = {
        id: `conversation-pattern-${Date.now()}`,
        step: nextStepNum,
        level: result.level || `패턴 집중 · Step ${nextStepNum}`,
        goal: result.goal || `${patternObj.coreFrame} 집중 체화`,
        title: result.title || "Pattern Power Drill",
        subtitle: result.subtitle || `내 최다 패턴 훈련 (${patternObj.coreFrame})`,
        completed: false,
        bookmarked: true,
        sentences: result.sentences,
        grammar: result.grammar || null
      };

      targetList.push(newLesson);
      state.currentIndex[targetMode] = targetList.length - 1;
      state.mode = targetMode;
      state.lastStudyMode = targetMode;
      stopAudio(true);
      saveState();
      renderAll();
      window.scrollTo({ top: 0, behavior: "smooth" });
      showToast(`🎉 [${patternObj.coreFrame}] 집중 훈련 지문(Step ${nextStepNum}) 완성!`);
    } catch (err) {
      showToast(`⚠️ ${err.message}`, 4000);
    } finally {
      if (btnEl) btnEl.disabled = false;
      els.patternLessonLoading.classList.add("hidden");
    }
  }

  // =========================================================
  // 4-D. 기존 문법 해설 & 영작 첨삭 렌더링
  // =========================================================
  function renderGrammar(lesson) {
    const g = lesson.grammar;
    if (!g) {
      els.grammarContent.innerHTML = `
        <div class="grammar-empty">
          <p>위 <strong>[✦ 문법 설명 받기]</strong> 버튼을 누르면 Gemini AI가 이 지문의 문장별 문법과 핵심 표현을 알기 쉽게 정리해 드립니다.</p>
        </div>
      `;
      els.btnExplainGemini.innerHTML = `<span class="sparkle">✦</span> 문법 설명 받기`;
      return;
    }

    els.btnExplainGemini.innerHTML = `<span class="sparkle">↻</span> 문법 다시 분석`;
    const itemsHtml = (g.items || [])
      .map((item) => {
        const vocabHtml = (item.vocab && item.vocab.length)
          ? `<div class="grammar-vocab-tags">${item.vocab.map((v) => `<span class="vocab-tag">${escapeHtml(v)}</span>`).join("")}</div>`
          : "";
        return `
          <div class="grammar-item">
            <p class="grammar-item-en">📌 ${escapeHtml(item.en)}</p>
            <p class="grammar-item-desc">${escapeHtml(item.desc)}</p>
            ${vocabHtml}
          </div>
        `;
      })
      .join("");

    els.grammarContent.innerHTML = `
      ${g.overview ? `<div class="grammar-overview"><strong>핵심 요약:</strong> ${escapeHtml(g.overview)}</div>` : ""}
      ${itemsHtml}
    `;
  }

  function renderWritingSection(lesson) {
    if (!els.writingInput || !els.writingFeedback) return;
    els.writingInput.value = lesson.userWriting || "";
    const fb = lesson.writingFeedback;
    if (!fb) {
      els.writingFeedback.classList.add("hidden");
      els.writingFeedback.innerHTML = "";
      return;
    }
    const vocabTags = (fb.advancedVocab || [])
      .map((v) => `<span class="vocab-tag">💎 ${escapeHtml(v)}</span>`)
      .join("");
    const pvList =
      fb.powerVerb && window.SpeechDNA && typeof window.SpeechDNA.normalizePowerVerbs === "function"
        ? window.SpeechDNA.normalizePowerVerbs(fb.powerVerbs || "", fb.powerVerb)
        : "";
    const powerBadge = pvList ? ` <span class="power-verbs-badge">${escapeHtml(pvList)}</span>` : "";
    els.writingFeedback.innerHTML = `
      <div class="fb-box fb-fix">
        <span class="fb-label">✅ 1단계 · 문법 교정</span>
        <p class="fb-en">${escapeHtml(fb.corrected || "")}</p>
        <p class="fb-note">${escapeHtml(fb.fixNote || "")}</p>
      </div>
      <div class="fb-box fb-native">
        <span class="fb-label">🗣️ 2단계 · 자연스러운 원어민 표현</span>
        <p class="fb-en">${escapeHtml(fb.natural || "")}</p>
        <p class="fb-note">${escapeHtml(fb.naturalNote || "")}</p>
      </div>
      ${fb.powerVerb ? `
      <div class="fb-box fb-power">
        <span class="fb-label">⚡ 3단계 · 만능 동사 6개 쉽게 말하기${powerBadge}</span>
        <p class="fb-en">${escapeHtml(fb.powerVerb)}</p>
        <p class="fb-note">${escapeHtml(fb.powerVerbNote || "")}</p>
      </div>` : ""}
      <div class="fb-box fb-adv">
        <span class="fb-label">💎 ${fb.powerVerb ? "4" : "3"}단계 · 고급 어휘 업그레이드 (C1 감각)</span>
        <p class="fb-en">${escapeHtml(fb.advanced || "")}</p>
        <p class="fb-note">${escapeHtml(fb.advancedNote || "")}</p>
        ${vocabTags ? `<div class="grammar-vocab-tags">${vocabTags}</div>` : ""}
      </div>
    `;
    els.writingFeedback.classList.remove("hidden");
  }

  async function reviewUserWriting() {
    const lesson = getCurrentLesson();
    const userText = (els.writingInput.value || "").trim();
    if (!userText) {
      showToast("✍️ 먼저 영어로 1~2문장을 자유롭게 써 보세요!");
      els.writingInput.focus();
      return;
    }

    const prompt = `
당신은 한국인 학습자의 영어 작문 능력과 고급 어휘력을 길러주는 최고의 1:1 원어민+한국인 영어 코치입니다.
학습자가 [${lesson.level}] "${lesson.title}" (목표: ${lesson.goal || "실용 영어"})을 공부한 뒤 아래 문장을 직접 영작했습니다.

[학습자 영작]:
${userText}

학습자가 자신감을 얻으면서도 문법 교정 → 자연스러운 원어민 표현 → ⚡만능 동사 6개로 쉽게 말하기 → 세련된 고급 어휘(B2~C1) 구사까지 한 번에 체득할 수 있도록 아래 JSON 형식으로만 응답하세요:
{
  "corrected": "학습자 문장의 틀린 문법/관사/시제만 정확히 고친 영어 문장",
  "fixNote": "어디를 왜 고쳤는지 중학생도 이해하게 친절한 한국어 설명 (1~2문장)",
  "natural": "같은 뜻으로 실제 미국인이 일상에서 가장 자연스럽게 말하는 영어 문장",
  "naturalNote": "원어민 표현 포인트 한국어 설명 (1문장)",
  "powerVerb": "같은 뜻을 원어민 만능 동사 6개(get/take/make/put/give/keep) 중 1~2개를 핵심 동사로 써서 어려운 단어 없이 쉽게 돌려 말한 영어 문장 (natural과 똑같은 문장 금지)",
  "powerVerbs": "실제 사용한 만능 동사 대문자 원형 (예: TAKE + GIVE)",
  "powerVerbNote": "어떤 만능 동사로 어떤 어려운 단어를 대체했는지 한국어 1문장 설명",
  "advanced": "같은 내용을 한 단계 격상시킨 세련된 고급 어휘·구문 영어 문장 (고급 에세이/스피킹 수준)",
  "advancedNote": "고급 어휘가 주는 뉘앙스 차이를 한국어로 1~2문장 설명",
  "advancedVocab": ["고급표현1 (뜻)", "고급표현2 (뜻)", "고급표현3 (뜻)"]
}
`.trim();

    els.btnReviewWriting.disabled = true;
    els.writingLoading.classList.remove("hidden");
    try {
      const fb = await callGeminiJson(prompt);
      lesson.userWriting = userText;
      lesson.writingFeedback = fb;
      saveState();
      renderWritingSection(lesson);
      showToast("💎 4단 첨삭(⚡만능동사 포함) & 고급 어휘 업그레이드가 완료되었습니다!");
    } catch (err) {
      showToast(`⚠️ ${err.message}`, 4000);
    } finally {
      els.btnReviewWriting.disabled = false;
      els.writingLoading.classList.add("hidden");
    }
  }

  function highlightActiveSentence(idx) {
    if (audioState.currentSentenceIdx === idx) return;
    audioState.currentSentenceIdx = idx;
    const container = getActiveSentenceListEl();
    if (!container) return;
    const items = container.querySelectorAll(".sentence-item");
    items.forEach((el, i) => {
      const isActive = i === idx;
      el.classList.toggle("active-speaking", isActive);
      if (isActive) {
        el.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    });
  }

  function updateAudioButtonsUI() {
    if (els.speakingStatus) {
      els.speakingStatus.classList.toggle("hidden", !audioState.isPlaying);
      if (audioState.isPlaying) {
        els.speakingStatus.textContent = audioState.engine === "gemini" ? "🎙️ AI 원어민 재생 중" : "🔊 재생 중";
      }
    }

    const playingOnce = audioState.isPlaying && !audioState.isLooping && !activeInlineTtsBtn;
    const playingLoop = audioState.isPlaying && audioState.isLooping;
    const src = audioState.activeSource;
    const ICON_STOP = `<span class="btn-icon">■</span>`;
    const setBtn = (btn, playing, idleIcon, idleLabel, playingLabel) => {
      if (!btn) return;
      btn.classList.toggle("playing", playing);
      btn.innerHTML = playing
        ? `${ICON_STOP}<span class="btn-label">${playingLabel}</span>`
        : `<span class="btn-icon">${idleIcon}</span><span class="btn-label">${idleLabel}</span>`;
    };

    // 하단 도크(소스 무관) · 내 패턴 최다문장(dnaTop) · 나만의 12문장(bones) 버튼쌍 분리
    setBtn(els.btnPlayOnce, playingOnce, "▶", "1번 듣기", "재생 중지");
    setBtn(els.btnPlayLoop, playingLoop, "🔁", "연속재생 (1시간)", "연속재생 끄기");
    setBtn(els.btnDnaPlayOnce, playingOnce && src === "dnaTop", "▶", "1번 듣기", "재생 중지");
    setBtn(els.btnDnaPlayLoop, playingLoop && src === "dnaTop", "🔁", "내 최다 문장 연속재생", "연속재생 끄기");
    setBtn(els.btnBonesPlayOnce, playingOnce && src === "bones", "▶", "1번 듣기", "재생 중지");
    setBtn(els.btnBonesPlayLoop, playingLoop && src === "bones", "🔁", "나만의 12문장 1시간 연속재생", "연속재생 끄기");
    // v18: ⚡ 만능동사
    setBtn(els.btnPowerPlayOnce, playingOnce && src === "powerVerbs", "▶", "1번 듣기", "재생 중지");
    setBtn(els.btnPowerPlayLoop, playingLoop && src === "powerVerbs", "🔁", getPowerLoopLabel(), "연속재생 끄기");

    if (playingLoop) {
      els.loopBanner.classList.remove("hidden");
      if (els.audioDock) els.audioDock.classList.remove("hidden");
      if (els.bottomSpacer) els.bottomSpacer.classList.remove("compact");
    } else {
      els.loopBanner.classList.add("hidden");
    }

    // v17: ⚡ 2초 순발력 토글
    if (els.btnReflexToggle) {
      const on = !!state.reflexMode;
      els.btnReflexToggle.classList.toggle("on", on);
      els.btnReflexToggle.setAttribute("aria-pressed", String(on));
      els.btnReflexToggle.innerHTML = `<span class="reflex-top">⚡2초</span><span class="reflex-state">${on ? "ON" : "OFF"}</span>`;
    }
  }

  // =========================================================
  // 5. 최신 Gemini 2.5 Flash Native TTS (사람 같은 2인 대화 & 1인 낭독)
  // =========================================================
  function base64ToUint8Array(base64) {
    const bin = atob(base64);
    const len = bin.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return bytes;
  }

  function pcm16ToWavBlob(pcmBytes, sampleRate = 24000, channels = 1) {
    const buffer = new ArrayBuffer(44 + pcmBytes.length);
    const view = new DataView(buffer);
    const writeStr = (off, str) => {
      for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i));
    };

    writeStr(0, "RIFF");
    view.setUint32(4, 36 + pcmBytes.length, true);
    writeStr(8, "WAVE");
    writeStr(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, channels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * channels * 2, true);
    view.setUint16(32, channels * 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, "data");
    view.setUint32(40, pcmBytes.length, true);
    new Uint8Array(buffer, 44).set(pcmBytes);

    return new Blob([buffer], { type: "audio/wav" });
  }

  function getCompanionVoice(primaryVoice) {
    const femaleVoices = ["Zephyr", "Sulafat", "Aoede", "Kore", "Leda"];
    return femaleVoices.includes(primaryVoice) ? "Puck" : "Zephyr";
  }

  function hasGeminiAccess() {
    return !!((state.settings.apiKey || "").trim() || DEFAULT_PROXY_URL);
  }

  async function callGeminiRaw(model, payload) {
    const apiKey = (state.settings.apiKey || "").trim();
    let res;
    if (apiKey) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
    } else {
      res = await fetch(DEFAULT_PROXY_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        redirect: "follow",
        body: JSON.stringify({ model, payload })
      });
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.error) {
      const msg = (data.error && data.error.message) || `HTTP ${res.status}`;
      const err = new Error(msg);
      // Apps Script 중계기는 오류도 HTTP 200으로 감싸므로 error.code를 우선 사용
      err.status = Number(data.error && data.error.code) || res.status;
      throw err;
    }
    return data;
  }

  async function requestGeminiTtsApi(promptText, speechConfig) {
    // v16: pro-preview-tts 이중 재시도(+38초) 차단 — 선택 모델 1회 (+ pro 선택 시에만 flash 1회)
    const primaryTts = state.settings.ttsModel || DEFAULT_TTS_MODEL;
    const candidates = [primaryTts, DEFAULT_TTS_MODEL].filter((v, i, a) => a.indexOf(v) === i);

    let lastErr = null;
    for (const model of candidates) {
      try {
        const data = await callGeminiRaw(model, {
          contents: [{ role: "user", parts: [{ text: promptText }] }],
          generationConfig: {
            responseModalities: ["AUDIO"],
            speechConfig
          }
        });
        const part = data?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData && p.inlineData.data);
        if (!part) {
          lastErr = new Error("오디오 데이터가 비어 있습니다.");
          continue;
        }
        const mime = part.inlineData.mimeType || "audio/L16;codec=pcm;rate=24000";
        const bytes = base64ToUint8Array(part.inlineData.data);
        if (/pcm|L16/i.test(mime)) {
          const rateMatch = mime.match(/rate=(\d+)/i);
          const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
          return pcm16ToWavBlob(bytes, sampleRate, 1);
        }
        return new Blob([bytes], { type: mime });
      } catch (err) {
        if (err.status === 400 || err.status === 401 || err.status === 403) {
          throw new Error(`API 키 오류: ${err.message}`);
        }
        lastErr = err;
      }
    }
    throw lastErr || new Error("Gemini TTS 생성 실패");
  }

  const BUNDLED_AUDIO_IDS = new Set([
    "diary-step-1", "diary-step-2", "diary-step-3",
    "conv-step-1", "conv-step-2", "conv-step-3"
  ]);

  // =========================================================
  // 5-B. v16 통합 문장 TTS 캐시 (Chirp 3 HD 1순위 → Gemini TTS 폴백)
  //  - 캐시 키 = 보이스 + 문장 내용 해시 → 번역·기록장·내 패턴·일기·회화 전 탭 공유
  //  - singleflight: 같은 문장 동시 요청은 1회만 합성
  // =========================================================
  const TTS_CACHE_PREFIX = "tts:v16:";
  const CHIRP_BATCH_MAX = 12;
  const SENTENCE_GAP_MS = 250;
  const ttsInFlight = new Map(); // cacheKey -> Promise<Blob>
  let chirpBlockedUntil = 0;

  function normalizeTtsText(text) {
    return String(text || "").replace(/\s+/g, " ").trim();
  }

  function ttsCacheKey(voice, text) {
    return `${TTS_CACHE_PREFIX}${voice}:${hashShort(text)}${text.length.toString(36)}`;
  }

  function getSentenceVoice(sentence, baseVoice) {
    return sentence && sentence.speaker === "B" ? getCompanionVoice(baseVoice) : baseVoice;
  }

  function isChirpAvailable() {
    return Date.now() >= chirpBlockedUntil;
  }

  async function requestChirpBatch(items) {
    const res = await fetch(DEFAULT_PROXY_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      redirect: "follow",
      body: JSON.stringify({
        action: "chirp_batch_tts",
        sentences: items.map((it) => ({ en: it.text, voice: it.voice }))
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!data.ok || !Array.isArray(data.clips) || data.clips.length !== items.length) {
      const err = new Error((data.error && data.error.message) || "Chirp3 HD 합성 실패");
      err.status = Number(data.status || (data.error && data.error.code) || (res.ok ? 0 : res.status)) || 0;
      throw err;
    }
    const mime = data.mimeType || "audio/mpeg";
    return data.clips.map((b64) => new Blob([base64ToUint8Array(b64)], { type: mime }));
  }

  function synthGeminiSingle(text, voice) {
    const promptText = `Read this English sentence naturally and warmly, like a real native speaker talking to a friend:\n\n${text}`;
    return requestGeminiTtsApi(promptText, { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } });
  }

  // 캐시 미스 문장들 합성 → 문장별 Promise<Blob> (Chirp 일괄 1회, 실패 시 문장별 Gemini 폴백)
  function startSynthesis(items, allowFallback) {
    let chirpPromise;
    if (isChirpAvailable()) {
      const batches = [];
      for (let i = 0; i < items.length; i += CHIRP_BATCH_MAX) {
        batches.push(requestChirpBatch(items.slice(i, i + CHIRP_BATCH_MAX)));
      }
      chirpPromise = Promise.all(batches).then((arrs) => [].concat(...arrs));
    } else {
      chirpPromise = Promise.reject(Object.assign(new Error("Chirp 일시 비활성"), { status: -1 }));
    }
    chirpPromise.catch((err) => {
      // 인증/설정 오류(4xx)면 10분간 Chirp 시도 생략 → 매번 1.5초 낭비 방지
      if (err && err.status >= 400 && err.status < 500) {
        chirpBlockedUntil = Date.now() + 10 * 60 * 1000;
      }
    });

    return items.map((it, i) =>
      chirpPromise
        .then((blobs) => blobs[i], () => {
          if (!allowFallback) {
            throw Object.assign(new Error("Chirp 미사용 (프리페치 폴백 생략)"), { noFallback: true });
          }
          return synthGeminiSingle(it.text, it.voice);
        })
        .then(async (blob) => {
          await putCachedAudioBlob(it.key, blob);
          return blob;
        })
    );
  }

  // items: [{ text, voice }] → 순서대로 Promise<Blob>[] (캐시 히트·진행중 요청 재사용)
  async function ensureTtsClips(rawItems, opts = {}) {
    const allowFallback = opts.allowFallback !== false;
    const items = rawItems.map((it) => {
      const text = normalizeTtsText(it.text);
      return { text, voice: it.voice, key: ttsCacheKey(it.voice, text) };
    });
    const result = new Array(items.length);
    const missing = [];

    await Promise.all(items.map(async (it, i) => {
      if (!it.text) {
        result[i] = Promise.reject(new Error("빈 문장"));
        return;
      }
      if (ttsInFlight.has(it.key)) {
        result[i] = ttsInFlight.get(it.key);
        return;
      }
      const cached = await getCachedAudioBlob(it.key);
      if (cached) {
        result[i] = Promise.resolve(cached);
        return;
      }
      if (ttsInFlight.has(it.key)) {
        result[i] = ttsInFlight.get(it.key);
        return;
      }
      let resolveFn;
      let rejectFn;
      const p = new Promise((res, rej) => { resolveFn = res; rejectFn = rej; });
      ttsInFlight.set(it.key, p);
      result[i] = p;
      missing.push({ it, resolveFn, rejectFn, p });
    }));

    if (missing.length) {
      const promises = startSynthesis(missing.map((m) => m.it), allowFallback);
      promises.forEach((sp, j) => {
        const m = missing[j];
        const cleanup = () => {
          if (ttsInFlight.get(m.it.key) === m.p) ttsInFlight.delete(m.it.key);
        };
        sp.then((blob) => { cleanup(); m.resolveFn(blob); }, (err) => { cleanup(); m.rejectFn(err); });
      });
    }

    result.forEach((p) => p.catch(() => {}));
    return result;
  }

  // 사용자 클릭용: 프리페치(폴백 생략) 진행분에 합류했다가 실패하면 폴백 허용으로 1회 재시도
  async function getTtsClip(text, voice) {
    try {
      const [p] = await ensureTtsClips([{ text, voice }]);
      return await p;
    } catch (err) {
      if (!err || !err.noFallback) throw err;
      const [p2] = await ensureTtsClips([{ text, voice }]);
      return p2;
    }
  }

  function prefetchTexts(texts, voice, opts) {
    const uniq = [...new Set(texts.map(normalizeTtsText).filter(Boolean))];
    if (!uniq.length) return;
    ensureTtsClips(uniq.map((text) => ({ text, voice })), opts).catch(() => {});
  }

  function lessonTtsItems(lesson, baseVoice) {
    return (lesson.sentences || []).map((s) => ({ text: s.en, voice: getSentenceVoice(s, baseVoice) }));
  }

  // 첫 문장은 단독 요청(TTFA 최소화), 나머지는 1회 일괄 요청 — 병렬
  function prefetchLessonClips(lesson, baseVoice) {
    const items = lessonTtsItems(lesson, baseVoice);
    if (!items.length) return;
    ensureTtsClips(items.slice(0, 1)).catch(() => {});
    if (items.length > 1) ensureTtsClips(items.slice(1)).catch(() => {});
  }

  // v17: 번역 직후 [원어민, ⚡만능동사, 기본, 고급] 4문장을 ensureTtsClips 1회 = chirp_batch_tts 1요청으로 일괄 프리페치
  function prefetchTranslatedEntry(entry) {
    const voiceSetting = state.settings.voiceName || "gemini:Zephyr";
    if (!entry || !voiceSetting.startsWith("gemini:")) return;
    const voice = voiceSetting.split(":")[1] || "Zephyr";
    const texts = [];
    [entry.naturalEn, entry.powerVerbEn, entry.basicEn, entry.advancedEn].forEach((t) => {
      const n = normalizeTtsText(t);
      if (n && !texts.includes(n)) texts.push(n);
    });
    if (!texts.length) return;
    const coreTexts = [normalizeTtsText(entry.naturalEn), normalizeTtsText(entry.powerVerbEn)].filter(Boolean);
    ensureTtsClips(texts.map((text) => ({ text, voice })), { allowFallback: false })
      .then((promises) => {
        promises.forEach((p, i) => {
          if (!coreTexts.includes(texts[i])) return;
          // Chirp 장애 시에만: 핵심 2문장(원어민·만능동사)은 Gemini TTS 폴백으로 개별 프리페치
          p.catch((err) => {
            if (err && err.noFallback) prefetchTexts([texts[i]], voice);
          });
        });
      })
      .catch(() => {});
  }

  function prefetchSpeakTabClips(voice) {
    if (!window.SpeechDNA) return;
    const entry = lastTranslatedResult && lastTranslatedResult.entry;
    if (entry) prefetchTranslatedEntry(entry);
    if (!isChirpAvailable()) return;
    const todayItems = window.SpeechDNA.getTodayEntries();
    const list = todayItems.length ? todayItems : window.SpeechDNA.getAllEntries().slice(0, 8);
    prefetchTexts(list.slice(0, 8).map((e) => e.naturalEn), voice, { allowFallback: false });
  }

  function prefetchPatternExtras(voice) {
    if (!window.SpeechDNA || !isChirpAvailable()) return;
    const tier = state.dnaPlayTier || "natural";
    const texts = window.SpeechDNA.getTopSentences(10).map((it) =>
      tier === "basic"
        ? it.basicEn
        : tier === "advanced"
        ? it.advancedEn
        : tier === "power"
        ? it.powerVerbEn || it.naturalEn
        : it.naturalEn
    );
    window.SpeechDNA.getTopPatterns(8).forEach((p) => texts.push(p.sampleNaturalEn));
    prefetchTexts(texts, voice, { allowFallback: false });
  }

  function runWhenIdle(fn) {
    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(fn, { timeout: 1500 });
    } else {
      setTimeout(fn, 0);
    }
  }

  let prefetchTimer = null;
  function schedulePrefetchCurrentLesson() {
    clearTimeout(prefetchTimer);
    const voiceSetting = state.settings.voiceName || "gemini:Zephyr";
    if (!voiceSetting.startsWith("gemini:") || !hasGeminiAccess()) return;
    const voiceName = voiceSetting.split(":")[1] || "Zephyr";

    prefetchTimer = setTimeout(() => {
      runWhenIdle(() => {
        if (state.mode === "speak") {
          prefetchSpeakTabClips(voiceName);
          return;
        }
        if (state.mode === "patterns") {
          prefetchLessonClips(getCurrentDnaTopLesson(), voiceName);
          if (isChirpAvailable()) {
            prefetchBonesClips(voiceName);
            prefetchPowerVerbsClips(voiceName);
          }
          prefetchPatternExtras(voiceName);
          return;
        }
        const lesson = getCurrentLesson();
        if (canUseBundled(lesson, voiceName)) {
          loadBundledWav(lesson.id).catch(() => {});
        } else {
          prefetchLessonClips(lesson, voiceName);
        }
      });
    }, 300);
  }

  // =========================================================
  // 5-C. Step 1~3 내장 WAV: 문장 경계(BUNDLED_AUDIO_MARKS)로 PCM 바이트만 잘라 즉시 재생 (API 0회)
  // =========================================================
  const bundledWavCache = new Map(); // lessonId -> Promise<{ sampleRate, channels, blockAlign, pcm, duration, fullBlob }>

  function canUseBundled(lesson, voiceName) {
    return !!lesson && BUNDLED_AUDIO_IDS.has(lesson.id) && voiceName === "Zephyr";
  }

  function parseWav16(buf) {
    const view = new DataView(buf);
    let off = 12;
    let fmt = null;
    let pcm = null;
    while (off + 8 <= buf.byteLength) {
      const id = String.fromCharCode(
        view.getUint8(off), view.getUint8(off + 1), view.getUint8(off + 2), view.getUint8(off + 3)
      );
      const size = view.getUint32(off + 4, true);
      if (id === "fmt ") {
        fmt = {
          channels: view.getUint16(off + 10, true),
          sampleRate: view.getUint32(off + 12, true),
          blockAlign: view.getUint16(off + 20, true)
        };
      } else if (id === "data") {
        pcm = new Uint8Array(buf, off + 8, Math.min(size, buf.byteLength - off - 8));
        break;
      }
      off += 8 + size + (size % 2);
    }
    if (!fmt || !pcm) throw new Error("WAV 형식 오류");
    return {
      ...fmt,
      pcm,
      duration: pcm.length / (fmt.sampleRate * fmt.blockAlign),
      fullBlob: new Blob([buf], { type: "audio/wav" })
    };
  }

  function loadBundledWav(lessonId) {
    if (!bundledWavCache.has(lessonId)) {
      const p = fetch(`./audio/${lessonId}.wav?v=16`)
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.arrayBuffer();
        })
        .then(parseWav16);
      p.catch(() => bundledWavCache.delete(lessonId));
      bundledWavCache.set(lessonId, p);
    }
    return bundledWavCache.get(lessonId);
  }

  function getBundledMarks(lesson) {
    const marks = (window.BUNDLED_AUDIO_MARKS || {})[lesson.id];
    return Array.isArray(marks) && marks.length === (lesson.sentences || []).length - 1 ? marks : null;
  }

  async function getBundledSentenceBlob(lesson, idx) {
    const marks = getBundledMarks(lesson);
    if (!marks) return null;
    const wav = await loadBundledWav(lesson.id);
    const startSec = idx === 0 ? 0 : marks[idx - 1];
    const endSec = idx >= marks.length ? wav.duration : marks[idx];
    const toByte = (sec) =>
      Math.max(0, Math.min(wav.pcm.length, Math.round(sec * wav.sampleRate) * wav.blockAlign));
    return pcm16ToWavBlob(wav.pcm.subarray(toByte(startSec), toByte(endSec)), wav.sampleRate, wav.channels);
  }

  function playBlobInAudio(blob, sessionId, onEnded) {
    if (audioState.currentBlobUrl) URL.revokeObjectURL(audioState.currentBlobUrl);
    audioState.currentBlobUrl = URL.createObjectURL(blob);
    const audio = audioState.htmlAudio;
    audio.src = audioState.currentBlobUrl;
    audio.playbackRate = Number(state.settings.rate) || 0.95;
    audio.ontimeupdate = null;
    audio.onended = () => {
      if (audioState.playSessionId === sessionId) onEnded();
    };
    audio.play().catch(() => {
      if (audioState.playSessionId !== sessionId) return;
      showToast("⚠️ 오디오 재생이 차단되었습니다. 버튼을 한 번 더 눌러주세요.");
      stopAudio(true);
    });
  }

  // =========================================================
  // 5-D. v17 ⚡ 2초 어순 순발력 모드 (Reflex Drill)
  //  - 한국어만 제시 → delay 동안 무음 WAV 실재생(오디오 세션 유지) → onended에서 영어 공개 + 정답 재생
  //  - 단일 audioState.htmlAudio 재사용(iOS 제스처 언락 유지), stepToken+sessionId 1회 소비 가드
  // =========================================================
  const silentWavUrlCache = new Map(); // ms -> blob URL (재사용, revoke 금지)

  function getSilentWavUrl(ms) {
    const key = Math.max(200, Math.round(ms));
    if (!silentWavUrlCache.has(key)) {
      const sampleRate = 8000;
      const samples = Math.round((sampleRate * key) / 1000);
      const blob = pcm16ToWavBlob(new Uint8Array(samples * 2), sampleRate, 1);
      silentWavUrlCache.set(key, URL.createObjectURL(blob));
    }
    return silentWavUrlCache.get(key);
  }

  function getReflexDelayMs() {
    const v = Number(state.settings.reflexDelayMs);
    return REFLEX_DELAYS.includes(v) ? v : DEFAULT_REFLEX_DELAY;
  }

  function reflexStale(sessionId, token) {
    return (
      audioState.playSessionId !== sessionId ||
      !audioState.isPlaying ||
      audioState.reflex.stepToken !== token
    );
  }

  function clearReflexTimers() {
    const r = audioState.reflex;
    clearInterval(r.ticker);
    clearTimeout(r.watchdog);
    r.ticker = null;
    r.watchdog = null;
  }

  function resetReflexState() {
    const r = audioState.reflex;
    clearReflexTimers();
    r.phase = "idle";
    r.idx = -1;
    r.deadline = 0;
    r.waiting = false;
    r.stepToken += 1;
    applyReflexDomAll();
  }

  function reflexBadgeText() {
    const r = audioState.reflex;
    if (r.phase === "prompt") {
      const remain = Math.max(0, r.deadline - Date.now()) / 1000;
      return `🗣️ 먼저 말해보세요! ${remain.toFixed(1)}s`;
    }
    if (r.phase === "reveal") return r.waiting ? "⏳ 정답 음성 준비 중..." : "✅ 원어민 정답 듣기";
    return "";
  }

  function updateReflexBadge() {
    const list = getActiveSentenceListEl();
    if (!list) return;
    const badge = list.querySelector(".reflex-badge");
    if (!badge) return;
    badge.textContent = reflexBadgeText();
    badge.classList.toggle("reveal", audioState.reflex.phase === "reveal");
  }

  // 현재 reflex 상태를 해당 리스트 DOM에 반영 (재렌더 후에도 상태 유실 0건)
  function applyReflexDom(container, sourceKey) {
    if (!container) return;
    container.querySelectorAll(".reflex-badge").forEach((b) => b.remove());
    container.querySelectorAll(".reflex-prompt, .reflex-reveal").forEach((el) => {
      el.classList.remove("reflex-prompt", "reflex-reveal");
    });
    const r = audioState.reflex;
    if (r.phase === "idle" || r.idx < 0 || !audioState.isPlaying || audioState.activeSource !== sourceKey) return;
    const item = container.querySelector(`.sentence-item[data-idx="${r.idx}"]`);
    if (!item) return;
    item.classList.add(r.phase === "prompt" ? "reflex-prompt" : "reflex-reveal");
    const badge = document.createElement("span");
    badge.className = "reflex-badge";
    badge.setAttribute("aria-live", "polite");
    item.insertBefore(badge, item.firstChild);
    badge.textContent = reflexBadgeText();
    badge.classList.toggle("reveal", r.phase === "reveal");
  }

  function applyReflexDomAll() {
    applyReflexDom(els.sentenceList, "lesson");
    applyReflexDom(els.dnaTopPlayList, "dnaTop");
    applyReflexDom(els.bonesPlayList, "bones");
    applyReflexDom(els.powerVerbsPlayList, "powerVerbs");
  }

  function enterReflexPrompt(idx, delay, sessionId, token) {
    const r = audioState.reflex;
    r.phase = "prompt";
    r.idx = idx;
    r.waiting = false;
    r.deadline = Date.now() + delay;
    applyReflexDomAll();
    // 표시용 카운트다운 (절대시간 기반 → 백그라운드 스로틀링에도 정확, 진행 트리거 아님)
    clearInterval(r.ticker);
    r.ticker = setInterval(() => {
      if (reflexStale(sessionId, token)) {
        clearInterval(r.ticker);
        return;
      }
      updateReflexBadge();
    }, 100);
  }

  function enterReflexReveal(waiting) {
    const r = audioState.reflex;
    clearInterval(r.ticker);
    r.ticker = null;
    r.phase = "reveal";
    r.waiting = !!waiting;
    applyReflexDomAll();
  }

  // delay 길이 무음 WAV를 같은 엘리먼트로 재생 → onended가 진행 트리거 (iOS 잠금화면·블루투스 세션 유지)
  function playSilentGap(ms, sessionId, token, onDone) {
    const audio = audioState.htmlAudio;
    audio.ontimeupdate = null;
    audio.onended = () => {
      if (!reflexStale(sessionId, token)) onDone();
    };
    audio.src = getSilentWavUrl(ms); // currentBlobUrl에 넣지 않음 → playBlobInAudio의 revoke 대상 제외
    audio.playbackRate = 1; // 속도 설정이 갭 길이를 바꾸지 않도록
    audio.play().catch(() => {
      // 무음 재생 거부(드묾) → 타이머 폴백 (워치독도 별도 대기)
      setTimeout(() => {
        if (!reflexStale(sessionId, token)) onDone();
      }, ms);
    });
  }

  async function getClipForSentence(lesson, idx, voiceName) {
    const sentence = (lesson.sentences || [])[idx];
    if (!sentence) throw new Error("문장 없음");
    if (canUseBundled(lesson, voiceName)) {
      // Step 1~3 내장 WAV: 문장 구간 PCM 슬라이스 (API 호출 0회)
      const sliced = await getBundledSentenceBlob(lesson, idx).catch(() => null);
      if (sliced) return sliced;
    }
    return getTtsClip(sentence.en, getSentenceVoice(sentence, voiceName));
  }

  function runReflexStep(lesson, idx, voiceName, sessionId) {
    const r = audioState.reflex;
    clearReflexTimers();
    const token = ++r.stepToken;
    const delay = getReflexDelayMs();

    // ① 정답 클립 병렬 선행 (내장 슬라이스 > IDB 캐시 > Chirp)
    let clipReady = false;
    const clipP = getClipForSentence(lesson, idx, voiceName);
    clipP.then(() => { clipReady = true; }, () => {});

    enterReflexPrompt(idx, delay, sessionId, token);

    let fired = false;
    const proceed = async () => {
      if (fired) return;
      fired = true;
      clearReflexTimers();
      if (reflexStale(sessionId, token)) return;
      enterReflexReveal(!clipReady);
      if (!clipReady) els.ttsLoadingBar.classList.remove("hidden");

      let blob;
      try {
        blob = await clipP;
      } catch (err) {
        if (reflexStale(sessionId, token)) return;
        stopAudio(true);
        showToast(`⚠️ 원어민 음성 생성 실패: ${err.message}`, 4500);
        return;
      }
      if (reflexStale(sessionId, token)) return;
      els.ttsLoadingBar.classList.add("hidden");
      if (r.waiting) {
        r.waiting = false;
        updateReflexBadge();
      }
      playBlobInAudio(blob, sessionId, () => {
        if (reflexStale(sessionId, token)) return;
        audioState.nextSentenceTimeout = setTimeout(() => {
          playClipSequence(lesson, idx + 1, voiceName, sessionId);
        }, REFLEX_AFTER_GAP_MS);
      });
    };

    // ② 진행 트리거: 무음 클립 onended(1순위) + 워치독(2순위), fired 가드로 이중 진행 0건
    playSilentGap(delay, sessionId, token, proceed);
    r.watchdog = setTimeout(proceed, delay + 1200);
  }

  // 앱 진입·복귀 시 Apps Script 컨테이너 워밍 (콜드스타트 1~3초 제거)
  let lastProxyWarmAt = 0;
  function warmUpProxy() {
    if (Date.now() - lastProxyWarmAt < 4 * 60 * 1000) return;
    lastProxyWarmAt = Date.now();
    try {
      fetch(DEFAULT_PROXY_URL, { method: "GET", cache: "no-store" }).catch(() => {});
    } catch (_) {}
  }

  // v15 이하의 위치 기반 캐시(청크/문장 WAV) 1회 정리
  async function purgeLegacyAudioCache() {
    try {
      if (localStorage.getItem("audio_cache_purged_v16") === "1") return;
      const db = await openAudioDb();
      await new Promise((resolve) => {
        const tx = db.transaction(AUDIO_STORE, "readwrite");
        const store = tx.objectStore(AUDIO_STORE);
        const req = store.getAllKeys();
        req.onsuccess = () => {
          (req.result || []).forEach((k) => {
            if (!String(k).startsWith(TTS_CACHE_PREFIX)) store.delete(k);
          });
        };
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
      localStorage.setItem("audio_cache_purged_v16", "1");
    } catch (_) {}
  }

  async function playArbitraryEnglish(enText, btnEl) {
    const cleanEn = String(enText || "").trim();
    if (!cleanEn) return;

    if (btnEl && activeInlineTtsBtn === btnEl && audioState.isPlaying) {
      stopAudio(false);
      return;
    }

    unlockMobileAudio();
    stopAudio(true);

    const voiceSetting = state.settings.voiceName || "gemini:Zephyr";
    const isGeminiSelected = voiceSetting.startsWith("gemini:");

    if (btnEl) {
      if (!btnEl.dataset.origLabel) {
        btnEl.dataset.origLabel = btnEl.textContent;
      }
      activeInlineTtsBtn = btnEl;
      btnEl.classList.add("playing");
      btnEl.textContent = "⏳ 준비중";
    }

    if (isGeminiSelected) {
      if (!hasGeminiAccess()) {
        resetInlineTtsButton();
        openModal("modalSettings");
        showToast("🎙️ 제미나이 사람 보이스를 들으려면 먼저 Gemini API 키를 입력해 주세요!", 4000);
        return;
      }

      const sessionId = ++audioState.playSessionId;
      audioState.isPlaying = true;
      audioState.isLooping = false;
      audioState.engine = "gemini";
      updateAudioButtonsUI();

      try {
        const geminiVoice = voiceSetting.split(":")[1] || "Zephyr";
        const wavBlob = await getTtsClip(cleanEn, geminiVoice);
        if (audioState.playSessionId !== sessionId) return;

        if (btnEl && activeInlineTtsBtn === btnEl) {
          btnEl.textContent = "🔊 재생중";
        }

        if (audioState.currentBlobUrl) URL.revokeObjectURL(audioState.currentBlobUrl);
        audioState.currentBlobUrl = URL.createObjectURL(wavBlob);
        const audio = audioState.htmlAudio;
        audio.src = audioState.currentBlobUrl;
        audio.playbackRate = Number(state.settings.rate) || 0.95;
        audio.ontimeupdate = null;
        audio.onended = () => {
          if (audioState.playSessionId === sessionId) stopAudio(true);
        };
        audio.play().catch(() => stopAudio(true));
      } catch (err) {
        if (audioState.playSessionId !== sessionId) return;
        stopAudio(true);
        showToast(`⚠️ 발음 오디오 생성 실패: ${err.message}`, 4000);
      }
      return;
    }

    if (!("speechSynthesis" in window)) {
      resetInlineTtsButton();
      return;
    }
    const sessionId = ++audioState.playSessionId;
    audioState.isPlaying = true;
    audioState.isLooping = false;
    audioState.engine = "device";
    if (btnEl && activeInlineTtsBtn === btnEl) {
      btnEl.textContent = "🔊 재생중";
    }
    updateAudioButtonsUI();

    speakDeviceText(cleanEn, sessionId, () => {
      if (audioState.playSessionId === sessionId) stopAudio(true);
    });
  }

  function setupMediaSession(lesson) {
    if (!("mediaSession" in navigator)) return;
    try {
      const artistLabel =
        audioState.activeSource === "powerVerbs"
          ? "1분 영어 · 원어민 만능동사 6개"
          : audioState.activeSource === "bones"
          ? "1분 영어 · 나만의 12문장 어순 뼈대"
          : audioState.activeSource === "dnaTop"
          ? "1분 영어 · 내 최다 빈도 문장"
          : getStudyMode() === "diary"
          ? "1분 영어 · 영어일기"
          : "1분 영어 · 일상회화 (2인 대화)";
      navigator.mediaSession.metadata = new MediaMetadata({
        title: `Step ${lesson.step}. ${lesson.title}`,
        artist: artistLabel,
        album: "Daily 1-Min English"
      });
      navigator.mediaSession.setActionHandler("pause", () => stopAudio(false));
      navigator.mediaSession.setActionHandler("stop", () => stopAudio(false));
      navigator.mediaSession.setActionHandler("play", () => {
        if (!audioState.isPlaying) startPlayback(true);
      });
    } catch (_) {}
  }

  // =========================================================
  // 6. 하이브리드 오디오 재생 엔진 (Gemini Native Audio + 기기 음성 폴백)
  // =========================================================
  function loadDeviceVoices() {
    if (!("speechSynthesis" in window)) return;
    const all = window.speechSynthesis.getVoices() || [];
    audioState.voices = all.filter((v) => /^en[-_]/i.test(v.lang));
  }

  function pickBestDeviceVoice() {
    const voices = audioState.voices.length
      ? audioState.voices
      : (window.speechSynthesis.getVoices() || []).filter((v) => /^en[-_]/i.test(v.lang));

    const preferred = [
      (v) => /Google US English/i.test(v.name),
      (v) => /Samantha|Ava|Allison|Aaron|Nicky/i.test(v.name) && /en[-_]US/i.test(v.lang),
      (v) => /Natural|Enhanced|Premium/i.test(v.name) && /en[-_]US/i.test(v.lang),
      (v) => /en[-_]US/i.test(v.lang),
      (v) => /en[-_]GB/i.test(v.lang),
      (v) => /^en/i.test(v.lang)
    ];
    for (const pred of preferred) {
      const found = voices.find(pred);
      if (found) return found;
    }
    return null;
  }

  function unlockMobileAudio() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx && !audioState.audioCtx) {
        audioState.audioCtx = new AudioCtx();
      }
      if (audioState.audioCtx && audioState.audioCtx.state === "suspended") {
        audioState.audioCtx.resume();
      }
      const silentWav = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";
      audioState.htmlAudio.src = silentWav;
      audioState.htmlAudio.play().catch(() => {});
    } catch (_) {}
  }

  async function requestWakeLock() {
    try {
      if ("wakeLock" in navigator) {
        audioState.wakeLock = await navigator.wakeLock.request("screen");
        els.wakeLockBadge.textContent = "☀️ 화면유지 ON";
        audioState.wakeLock.addEventListener("release", () => {
          els.wakeLockBadge.textContent = "☀️ 화면유지";
        });
      } else {
        els.wakeLockBadge.textContent = "📱 재생유지";
      }
    } catch (_) {
      els.wakeLockBadge.textContent = "📱 재생유지";
    }
  }

  function releaseWakeLock() {
    if (audioState.wakeLock) {
      audioState.wakeLock.release().catch(() => {});
      audioState.wakeLock = null;
    }
  }

  function stopAudio(silent = false) {
    audioState.playSessionId += 1;
    audioState.isPlaying = false;
    audioState.isLooping = false;
    clearTimeout(audioState.nextSentenceTimeout);
    clearTimeout(audioState.watchdogTimeout);
    clearInterval(audioState.loopTimerInterval);
    clearInterval(audioState.chromeResumeInterval);
    releaseWakeLock();
    resetInlineTtsButton();
    resetReflexState();
    els.ttsLoadingBar.classList.add("hidden");

    try {
      audioState.htmlAudio.pause();
      audioState.htmlAudio.currentTime = 0;
      audioState.htmlAudio.onended = null;
      audioState.htmlAudio.ontimeupdate = null;
    } catch (_) {}

    if ("speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (_) {}
    }

    highlightActiveSentence(-1);
    updateAudioButtonsUI();
    if (state.mode === "speak") {
      if (els.audioDock) els.audioDock.classList.add("hidden");
      if (els.bottomSpacer) els.bottomSpacer.classList.add("compact");
    }
    if (!silent) {
      showToast("⏹ 재생을 정지했습니다.");
    }
  }

  function setupLoopTimer(sessionId) {
    audioState.loopEndTime = Date.now() + ONE_HOUR_MS;
    els.loopTimerDisplay.textContent = formatMMSS(ONE_HOUR_MS);
    els.loopCycleDisplay.textContent = "(1회차)";
    requestWakeLock();

    audioState.loopTimerInterval = setInterval(() => {
      if (audioState.playSessionId !== sessionId) return;
      const remain = audioState.loopEndTime - Date.now();
      if (remain <= 0) {
        stopAudio(true);
        showToast("🎉 1시간 연속재생을 완료했습니다!");
        return;
      }
      els.loopTimerDisplay.textContent = formatMMSS(remain);
    }, 1000);
  }

  async function startPlayback(loopMode, source = resolveDefaultSource()) {
    if (
      audioState.isPlaying &&
      !activeInlineTtsBtn &&
      audioState.isLooping === loopMode &&
      audioState.activeSource === source
    ) {
      stopAudio(false);
      return;
    }

    unlockMobileAudio();
    stopAudio(true);

    const sessionId = ++audioState.playSessionId;
    audioState.activeSource = source;
    if (state.mode === "patterns" && source !== "lesson") uiState.patternsSource = source;
    const lesson = getPlaybackLesson(source);
    const voiceSetting = state.settings.voiceName || "gemini:Zephyr";
    const isGeminiSelected = voiceSetting.startsWith("gemini:");
    const hasAccess = hasGeminiAccess();

    if (isGeminiSelected && !hasAccess) {
      openModal("modalSettings");
      showToast("🎙️ 제미나이 사람 보이스를 들으려면 먼저 Gemini API 키를 입력해 주세요!", 4200);
      return;
    }

    audioState.isPlaying = true;
    audioState.isLooping = loopMode;
    audioState.loopCycle = 1;
    audioState.engine = isGeminiSelected ? "gemini" : "device";

    if (loopMode) {
      setupLoopTimer(sessionId);
    }
    updateAudioButtonsUI();

    if (isGeminiSelected) {
      const geminiVoice = voiceSetting.split(":")[1] || "Zephyr";

      if (loopMode) {
        showToast(
          state.reflexMode
            ? "⚡ 2초 순발력 모드 1시간 연속재생! 한국어를 보고 먼저 영어로 말해보세요."
            : source === "powerVerbs"
            ? "🔁 ⚡ 만능동사 1시간 연속재생 시작!"
            : source === "bones"
            ? "🔁 나만의 12문장 1시간 연속재생 시작!"
            : source === "dnaTop"
            ? "🔁 내 최다 빈도 문장 1시간 연속재생 시작!"
            : "🎙️ 제미나이 사람 보이스 1시간 연속재생 시작!"
        );
      } else if (state.reflexMode) {
        showToast("⚡ 2초 순발력: 한국어를 보고 먼저 영어로 말한 뒤 원어민 정답을 들어보세요!");
      }

      if (!(lesson.sentences || []).length) {
        stopAudio(true);
        return;
      }
      const bundled = canUseBundled(lesson, geminiVoice);
      if (bundled && !state.reflexMode) {
        playBundledFull(lesson, geminiVoice, sessionId);
        return;
      }
      // ⚡순발력 ON + Step 1~3: 문장별 내장 PCM 슬라이스 경로(API 0회) → Chirp 프리페치 생략
      if (bundled) {
        loadBundledWav(lesson.id).catch(() => {});
      } else {
        prefetchLessonClips(lesson, geminiVoice);
      }
      playClipSequence(lesson, 0, geminiVoice, sessionId);
      return;
    }

    startDeviceSpeechPlayback(lesson, sessionId, loopMode);
  }

  async function playBundledFull(lesson, voiceName, sessionId) {
    let wav;
    try {
      wav = await loadBundledWav(lesson.id);
    } catch (_) {
      if (audioState.playSessionId !== sessionId) return;
      prefetchLessonClips(lesson, voiceName);
      playClipSequence(lesson, 0, voiceName, sessionId);
      return;
    }
    if (audioState.playSessionId !== sessionId || !audioState.isPlaying) return;

    // 하이라이트: 실제 무음 경계(marks) 우선, 없으면 글자수 비율 추정
    const marks = getBundledMarks(lesson);
    const lengths = lesson.sentences.map((s) => Math.max(8, (s.en || "").length));
    const totalChars = lengths.reduce((a, b) => a + b, 0);
    const ratioThresholds = [];
    let acc = 0;
    for (const len of lengths) {
      acc += len;
      ratioThresholds.push(acc / totalChars);
    }

    if (audioState.currentBlobUrl) URL.revokeObjectURL(audioState.currentBlobUrl);
    audioState.currentBlobUrl = URL.createObjectURL(wav.fullBlob);
    const audio = audioState.htmlAudio;
    audio.src = audioState.currentBlobUrl;
    audio.playbackRate = Number(state.settings.rate) || 0.95;
    setupMediaSession(lesson);
    highlightActiveSentence(0);

    audio.ontimeupdate = () => {
      if (audioState.playSessionId !== sessionId || !audio.duration) return;
      let idx;
      if (marks) {
        idx = marks.filter((m) => audio.currentTime >= m).length;
      } else {
        const ratio = audio.currentTime / audio.duration;
        idx = ratioThresholds.findIndex((t) => ratio <= t);
        if (idx < 0) idx = lesson.sentences.length - 1;
      }
      highlightActiveSentence(idx);
    };

    audio.onended = () => {
      if (audioState.playSessionId !== sessionId || !audioState.isPlaying) return;
      if (audioState.isLooping && Date.now() < audioState.loopEndTime) {
        audioState.loopCycle += 1;
        els.loopCycleDisplay.textContent = `(${audioState.loopCycle}회차)`;
        const gap = Number(state.settings.pauseMs) || 800;
        audioState.nextSentenceTimeout = setTimeout(() => {
          if (audioState.playSessionId !== sessionId || !audioState.isPlaying) return;
          audio.currentTime = 0;
          audio.playbackRate = Number(state.settings.rate) || 0.95;
          audio.play().catch(() => {});
        }, gap);
      } else {
        stopAudio(true);
        showToast("✅ 1번 듣기가 완료되었습니다.");
      }
    };

    audio.play().catch(() => {
      if (audioState.playSessionId !== sessionId) return;
      showToast("⚠️ 오디오 재생이 차단되었습니다. 버튼을 한 번 더 눌러주세요.");
      stopAudio(true);
    });
  }

  // 문장 단위 클립 순차 재생 (클립은 전 탭 공유 해시 캐시에서 즉시 꺼내거나 합성 대기)
  async function playClipSequence(lesson, idx, voiceName, sessionId) {
    if (audioState.playSessionId !== sessionId || !audioState.isPlaying) return;
    const sents = lesson.sentences || [];

    if (idx >= sents.length) {
      if (audioState.isLooping && Date.now() < audioState.loopEndTime) {
        audioState.loopCycle += 1;
        els.loopCycleDisplay.textContent = `(${audioState.loopCycle}회차)`;
        const gap = Number(state.settings.pauseMs) || 800;
        audioState.nextSentenceTimeout = setTimeout(() => {
          playClipSequence(lesson, 0, voiceName, sessionId);
        }, gap);
      } else {
        stopAudio(true);
        showToast("✅ 1번 듣기가 완료되었습니다.");
      }
      return;
    }

    const sentence = sents[idx];
    highlightActiveSentence(idx);

    if (state.reflexMode) {
      if (idx === 0) setupMediaSession(lesson);
      runReflexStep(lesson, idx, voiceName, sessionId);
      return;
    }
    els.ttsLoadingBar.classList.remove("hidden");

    let blob;
    try {
      blob = await getClipForSentence(lesson, idx, voiceName);
    } catch (err) {
      if (audioState.playSessionId !== sessionId) return;
      stopAudio(true);
      showToast(`⚠️ 원어민 음성 생성 실패: ${err.message}`, 4500);
      return;
    }

    if (audioState.playSessionId !== sessionId || !audioState.isPlaying) return;
    els.ttsLoadingBar.classList.add("hidden");
    if (idx === 0) setupMediaSession(lesson);

    playBlobInAudio(blob, sessionId, () => {
      if (!audioState.isPlaying) return;
      audioState.nextSentenceTimeout = setTimeout(() => {
        playClipSequence(lesson, idx + 1, voiceName, sessionId);
      }, SENTENCE_GAP_MS);
    });
  }

  function startDeviceSpeechPlayback(lesson, sessionId, loopMode) {
    if (!("speechSynthesis" in window)) {
      stopAudio(true);
      showToast("이 브라우저는 음성 합성을 지원하지 않습니다.");
      return;
    }
    if (loopMode) {
      showToast("🔁 1시간 연속재생을 시작합니다. 끄기 전까지 계속 반복됩니다.");
    }

    audioState.chromeResumeInterval = setInterval(() => {
      if (audioState.isPlaying && window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
        try {
          window.speechSynthesis.pause();
          window.speechSynthesis.resume();
        } catch (_) {}
      }
    }, 12000);

    playDeviceSentenceSequence(lesson, 0, sessionId);
  }

  async function playSingleSentence(idx, source = resolveDefaultSource()) {
    unlockMobileAudio();
    stopAudio(true);

    audioState.activeSource = source;
    const lesson = getPlaybackLesson(source);
    const sentence = lesson.sentences[idx];
    if (!sentence) return;

    const voiceSetting = state.settings.voiceName || "gemini:Zephyr";
    const isGeminiSelected = voiceSetting.startsWith("gemini:");
    const hasAccess = hasGeminiAccess();

    if (isGeminiSelected) {
      if (!hasAccess) {
        openModal("modalSettings");
        showToast("🎙️ 제미나이 사람 보이스로 들으려면 먼저 Gemini API 키를 입력해 주세요!", 4000);
        return;
      }
      const sessionId = ++audioState.playSessionId;
      audioState.isPlaying = true;
      audioState.isLooping = false;
      audioState.engine = "gemini";
      updateAudioButtonsUI();
      highlightActiveSentence(idx);
      els.ttsLoadingBar.classList.remove("hidden");

      try {
        const geminiVoice = voiceSetting.split(":")[1] || "Zephyr";
        let wavBlob = null;
        if (canUseBundled(lesson, geminiVoice)) {
          // Step 1~3 내장 WAV: 해당 문장 구간만 잘라 즉시 재생 (API 호출 0회)
          wavBlob = await getBundledSentenceBlob(lesson, idx).catch(() => null);
        }
        if (!wavBlob) {
          wavBlob = await getTtsClip(sentence.en, getSentenceVoice(sentence, geminiVoice));
        }
        if (audioState.playSessionId !== sessionId) return;
        els.ttsLoadingBar.classList.add("hidden");

        if (audioState.currentBlobUrl) URL.revokeObjectURL(audioState.currentBlobUrl);
        audioState.currentBlobUrl = URL.createObjectURL(wavBlob);
        const audio = audioState.htmlAudio;
        audio.src = audioState.currentBlobUrl;
        audio.playbackRate = Number(state.settings.rate) || 0.95;
        audio.ontimeupdate = null;
        audio.onended = () => {
          if (audioState.playSessionId === sessionId) stopAudio(true);
        };
        audio.play().catch(() => stopAudio(true));
      } catch (err) {
        if (audioState.playSessionId !== sessionId) return;
        stopAudio(true);
        showToast(`⚠️ 문장 음성 생성 실패: ${err.message}`, 4000);
      }
      return;
    }

    if (!("speechSynthesis" in window)) return;
    const sessionId = ++audioState.playSessionId;
    audioState.isPlaying = true;
    audioState.isLooping = false;
    audioState.engine = "device";
    updateAudioButtonsUI();
    highlightActiveSentence(idx);

    speakDeviceText(sentence.en, sessionId, () => {
      if (audioState.playSessionId !== sessionId) return;
      stopAudio(true);
    });
  }

  function playDeviceSentenceSequence(lesson, idx, sessionId) {
    if (audioState.playSessionId !== sessionId || !audioState.isPlaying) return;

    if (idx >= lesson.sentences.length) {
      if (audioState.isLooping && Date.now() < audioState.loopEndTime) {
        audioState.loopCycle += 1;
        els.loopCycleDisplay.textContent = `(${audioState.loopCycle}회차)`;
        const cycleGap = Math.max(1000, Number(state.settings.pauseMs) || 800);
        audioState.nextSentenceTimeout = setTimeout(() => {
          playDeviceSentenceSequence(lesson, 0, sessionId);
        }, cycleGap);
      } else {
        stopAudio(true);
        showToast("✅ 1번 듣기가 완료되었습니다.");
      }
      return;
    }

    highlightActiveSentence(idx);
    if (state.reflexMode) {
      runDeviceReflexStep(lesson, idx, sessionId);
      return;
    }
    speakDeviceText(lesson.sentences[idx].en, sessionId, () => {
      if (audioState.playSessionId !== sessionId || !audioState.isPlaying) return;
      audioState.nextSentenceTimeout = setTimeout(() => {
        playDeviceSentenceSequence(lesson, idx + 1, sessionId);
      }, 300);
    });
  }

  // v17: 기기 음성(speechSynthesis) ⚡순발력 — 오디오 엘리먼트 미사용 → 타이머 갭 (포그라운드 기준)
  function runDeviceReflexStep(lesson, idx, sessionId) {
    const r = audioState.reflex;
    clearReflexTimers();
    const token = ++r.stepToken;
    const delay = getReflexDelayMs();
    enterReflexPrompt(idx, delay, sessionId, token);
    r.watchdog = setTimeout(() => {
      if (reflexStale(sessionId, token)) return;
      enterReflexReveal(false);
      speakDeviceText(lesson.sentences[idx].en, sessionId, () => {
        if (reflexStale(sessionId, token)) return;
        audioState.nextSentenceTimeout = setTimeout(() => {
          playDeviceSentenceSequence(lesson, idx + 1, sessionId);
        }, REFLEX_AFTER_GAP_MS);
      });
    }, delay);
  }

  function speakDeviceText(text, sessionId, onDone) {
    clearTimeout(audioState.watchdogTimeout);
    const utter = new SpeechSynthesisUtterance(text);
    const voice = pickBestDeviceVoice();
    if (voice) {
      utter.voice = voice;
      utter.lang = voice.lang;
    } else {
      utter.lang = "en-US";
    }
    utter.rate = Number(state.settings.rate) || 0.95;

    let finished = false;
    const finishOnce = () => {
      if (finished) return;
      finished = true;
      clearTimeout(audioState.watchdogTimeout);
      if (audioState.playSessionId === sessionId) onDone();
    };

    utter.onend = finishOnce;
    utter.onerror = (e) => {
      if (e.error === "interrupted" || e.error === "canceled") return;
      finishOnce();
    };

    const estimatedMs = Math.max(8000, Math.min(22000, text.length * 140));
    audioState.watchdogTimeout = setTimeout(() => {
      if (!finished && audioState.playSessionId === sessionId) {
        try { window.speechSynthesis.cancel(); } catch (_) {}
        finishOnce();
      }
    }, estimatedMs);

    try {
      window.speechSynthesis.speak(utter);
    } catch (_) {
      finishOnce();
    }
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") return;
    warmUpProxy();
    if (audioState.isPlaying && audioState.isLooping) {
      requestWakeLock();
    }
  });

  // =========================================================
  // 7. Gemini API 연동 (문법 해설 & 다음 단계 자동 생성 + 내 말 패턴 반영)
  // =========================================================
  async function callGeminiJson(prompt) {
    if (!hasGeminiAccess()) {
      openModal("modalSettings");
      throw new Error("먼저 ⚙️ 설정에서 Gemini API 키를 입력해 주세요.");
    }

    const primaryModel = state.settings.model || "gemini-2.5-flash";
    const fallbackModels = [primaryModel, "gemini-2.5-flash"]
      .filter((v, i, a) => a.indexOf(v) === i);

    let lastErr = null;
    for (const model of fallbackModels) {
      try {
        const data = await callGeminiRaw(model, {
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.7,
            responseMimeType: "application/json"
          }
        });
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!text) {
          lastErr = new Error("응답 내용이 비어 있습니다.");
          continue;
        }
        return parseJsonSafe(text);
      } catch (err) {
        if (err.status === 400 || err.status === 401 || err.status === 403) {
          throw new Error(`API 키 인증 오류: ${err.message}`);
        }
        lastErr = err;
      }
    }

    throw lastErr || new Error("Gemini API 호출에 실패했습니다.");
  }

  function parseJsonSafe(text) {
    const cleaned = text.trim()
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```$/i, "")
      .trim();
    return JSON.parse(cleaned);
  }

  async function explainCurrentLessonGrammar() {
    const studyMode = getStudyMode();
    const lesson = getCurrentLesson();
    const fullText = lesson.sentences
      .map((s, i) => `${i + 1}. ${s.speaker ? `[${s.speaker}] ` : ""}${s.en}`)
      .join("\n");

    const prompt = `
당신은 친절하고 명쾌한 한국인 영어 문법 선생님입니다.
아래 영어 지문을 학습자가 휴대폰에서 한눈에 이해할 수 있도록 문법적으로 설명해 주세요.

[카테고리]: ${studyMode === "diary" ? "영어일기" : "일상회화"}
[제목]: ${lesson.title}
[지문]:
${fullText}

반드시 아래 JSON 형식으로만 응답하세요:
{
  "overview": "이 지문 전체에서 꼭 익혀야 할 핵심 문법 흐름 2문장 요약 (한국어)",
  "items": [
    {
      "en": "지문 속 핵심 구절 또는 문장 일부",
      "desc": "시제, 문장 구조, 구동사, 어법 포인트를 초보자도 이해하기 쉽게 한국어로 2~3문장 설명",
      "vocab": ["핵심표현1 (뜻)", "핵심표현2 (뜻)"]
    }
  ]
}
items는 지문에서 가장 중요한 4~6개 핵심 문법 포인트를 뽑아 작성하세요.
`.trim();

    els.btnExplainGemini.disabled = true;
    els.grammarLoading.classList.remove("hidden");

    try {
      const result = await callGeminiJson(prompt);
      if (!result || !Array.isArray(result.items)) {
        throw new Error("문법 해설 형식 변환에 실패했습니다.");
      }
      lesson.grammar = {
        overview: result.overview || "",
        items: result.items
      };
      saveState();
      renderGrammar(lesson);
      showToast("✨ Gemini 문법 해설이 완성되었습니다!");
    } catch (err) {
      showToast(`⚠️ ${err.message}`, 4000);
    } finally {
      els.btnExplainGemini.disabled = false;
      els.grammarLoading.classList.add("hidden");
    }
  }

  function getCurriculumSpec(mode, nextStepNum) {
    const pref = state.settings.difficulty || "auto";
    const roadmap = (window.CURRICULUM_ROADMAP && window.CURRICULUM_ROADMAP[mode]) || [];
    const matched = roadmap.find((r) => r.step === nextStepNum);

    if (pref === "auto") {
      if (matched) {
        return {
          level: matched.level,
          goal: matched.goal,
          guide: matched.guide,
          wordRange: nextStepNum <= 3 ? "60~95단어" : nextStepNum <= 5 ? "95~120단어" : "120~145단어"
        };
      }
      return {
        level: nextStepNum <= 13 ? `중급 ${nextStepNum}단계 (B1+)` : nextStepNum <= 17 ? `중상급 ${nextStepNum}단계 (B2)` : `고급 ${nextStepNum}단계 (C1)`,
        goal: nextStepNum <= 17
          ? "이전 단계 문법을 복습하며 원어민 실전 구동사·고급 어휘 2개 확장하기"
          : "C1 고급 어휘와 세련된 구문으로 원어민 에세이·토론 수준 표현 구사하기",
        guide: "이전 단계보다 어휘 수준을 한 계단 높이고, 실생활·비즈니스에서 빛나는 고급 어휘 2~3개를 자연스럽게 녹여내기",
        wordRange: "130~155단어"
      };
    }

    if (pref === "A1") {
      return {
        level: `중학 기초 A1 (Step ${nextStepNum})`,
        goal: "중학교 1~2학년 필수 기초 문법과 짧은 문장 익히기",
        guide: "한국 중학교 1~2학년 수준의 아주 쉬운 기초 영단어와 짧은 단문(한 문장 6~10단어), be동사·일반동사 현재/과거·can·like to만 사용",
        wordRange: "70~100단어"
      };
    }
    if (pref === "A2") {
      return {
        level: `초급 A2 (Step ${nextStepNum})`,
        goal: "접속사와 비교 표현으로 자연스러운 일상 문장 만들기",
        guide: "초급 일상 영단어와 접속사(because, when, so), 비교급, 기본 구동사를 쉽게 활용",
        wordRange: "105~130단어"
      };
    }
    if (pref === "B1") {
      return {
        level: `중급 B1 (Step ${nextStepNum})`,
        goal: "자연스러운 원어민 일상 영어와 관용 표현 익히기",
        guide: "자연스러운 복문, 현재완료, 관계대명사, 원어민 일상 구동사 활용",
        wordRange: "125~145단어"
      };
    }
    return {
      level: `중상급 B2 (Step ${nextStepNum})`,
      goal: "풍부한 어휘와 세련된 원어민 표현력 키우기",
      guide: "풍부한 어휘, 가정법·뉘앙스 표현, 자연스러운 팟캐스트/대화체 사용",
      wordRange: "135~155단어"
    };
  }

  async function completeAndGenerateNextStep() {
    const studyMode = getStudyMode();
    const currentLesson = getCurrentLesson();
    const list = state.lessons[studyMode];
    const maxStep = list.reduce((m, x) => Math.max(m, Number(x.step) || 0), 0);
    const nextStepNum = maxStep + 1;
    const spec = getCurriculumSpec(studyMode, nextStepNum);
    const customTopic = (els.nextTopicInput.value || "").trim();
    const prevTitles = list.slice(-10).map((l) => `Step ${l.step}: ${l.title} (${l.goal || l.level})`).join(" / ");
    const isConv = studyMode === "conversation";
    const personalSummary =
      window.SpeechDNA && typeof window.SpeechDNA.getPersonalContextSummary === "function"
        ? window.SpeechDNA.getPersonalContextSummary()
        : "";
    const personalDirective = personalSummary
      ? `\n[사용자 실제 누적 말버릇·빈도 패턴 반영 지침]: ${personalSummary}\n위 사용자가 평소 실제로 자주 쓰는 말버릇 패턴이나 관심 상황 중 1~2가지를 이번 단계 난이도·시제 원칙에 맞게 지문 속에 자연스럽게 녹여내세요.`
      : "";

    const prompt = `
당신은 한국인 중학생에게 영어를 처음부터 한 단계씩 차근차근 가르치는 친절한 영어 선생님입니다.
학습자가 직전 단계(Step ${currentLesson.step})를 마쳤습니다. 이제 바로 다음 계단인 Step ${nextStepNum}의 1분 분량 영어 지문과 문법 해설을 만들어 주세요.

[모드]: ${isConv ? "일상회화 (화자 A와 B가 자연스럽게 주고받는 8문장 대화)" : "영어일기 (1인칭 시점의 하루를 돌아보는 일기 8문장)"}
${isConv ? "" : "[영어일기 시제 절대 원칙]: 일기는 하루를 마치고 오늘/어제 있었던 일을 돌아보며 기록하는 글이므로, 본문 문장들은 반드시 자연스러운 '과거시제(Past Tense: was/were, -ed, 불규칙 과거, 과거진행, 과거완료 등)'로 작성하세요! (단, 마지막 8번째 문장에서 내일 다짐이나 지금의 감사함을 표현할 때만 예외 허용)"}
[목표 단계 및 난이도]: ${spec.level}
[이번 단계 핵심 학습 목표]: ${spec.goal}
[문법·어휘 작성 지침]: ${spec.guide}
[분량 조건]: 전체 약 ${spec.wordRange} (천천히 읽었을 때 약 1분 분량), 정확히 8문장
[이미 학습한 이전 단계들 (주제 중복 금지, 배운 문법은 자연스럽게 복습)]: ${prevTitles}
[사용자 요청 주제]: ${customTopic || "없음 (이번 단계 문법 목표를 연습하기 가장 좋은 친근한 일상 주제를 직접 선정)"}${personalDirective}

반드시 아래 JSON 형식으로만 응답하세요:
{
  "title": "영어 제목 (간결하게)",
  "subtitle": "한국어 부제목 (18자 이내)",
  "level": "${spec.level}",
  "goal": "${spec.goal}",
  "sentences": [
    ${isConv ? '{"speaker": "A", "en": "영어 문장", "ko": "자연스러운 한국어 해석"}' : '{"en": "영어 문장", "ko": "자연스러운 한국어 해석"}'}
  ],
  "grammar": {
    "overview": "선생님이 중학생에게 말해주듯 친절하게 이번 단계 핵심 문법을 2문장으로 설명 (한국어)",
    "items": [
      {
        "en": "지문 속 핵심 구절",
        "desc": "어려운 문법 용어를 줄이고 초보자도 바로 이해할 수 있게 한국어로 2문장 설명",
        "vocab": ["표현1 (뜻)", "표현2 (뜻)"]
      }
    ]
  }
}
grammar.items는 3~5개로 작성하세요.
`.trim();

    els.btnCompleteAndGenerate.disabled = true;
    els.generateLoading.classList.remove("hidden");

    try {
      const result = await callGeminiJson(prompt);
      if (!result || !Array.isArray(result.sentences) || result.sentences.length < 4) {
        throw new Error("생성된 지문 형식이 올바르지 않습니다.");
      }

      currentLesson.completed = true;

      const newLesson = {
        id: `${studyMode}-${Date.now()}`,
        step: nextStepNum,
        level: result.level || spec.level,
        goal: result.goal || spec.goal,
        title: result.title || `Step ${nextStepNum} Practice`,
        subtitle: result.subtitle || "새로 생성된 1분 지문",
        completed: false,
        bookmarked: false,
        sentences: result.sentences,
        grammar: result.grammar || null
      };

      list.push(newLesson);
      state.currentIndex[studyMode] = list.length - 1;
      els.nextTopicInput.value = "";
      stopAudio(true);
      saveState();
      renderAll();
      window.scrollTo({ top: 0, behavior: "smooth" });
      showToast(`🎉 Step ${nextStepNum} (${newLesson.level}) 생성 완료!`);
    } catch (err) {
      showToast(`⚠️ ${err.message}`, 4000);
    } finally {
      els.btnCompleteAndGenerate.disabled = false;
      els.generateLoading.classList.add("hidden");
    }
  }

  // =========================================================
  // 8. 모달 & 단계 목록 & 백업/복원 (SpeechDNA 포함)
  // =========================================================
  function openModal(id) {
    const el = $(id);
    if (!el) return;
    if (id === "modalSettings") {
      els.inputApiKey.value = state.settings.apiKey || "";
      els.selectModel.value = state.settings.model || "gemini-2.5-flash";
      els.selectTtsModel.value = state.settings.ttsModel || DEFAULT_TTS_MODEL;
      els.selectDifficulty.value = state.settings.difficulty || "auto";
      els.inputGhSync.value = state.settings.ghSyncToken || "";
      if (els.selectReflexDelay) {
        els.selectReflexDelay.value = String(getReflexDelayMs());
      }
    } else if (id === "modalStepList") {
      renderStepListModal("all");
    }
    el.classList.remove("hidden");
  }

  function closeModal(id) {
    const el = $(id);
    if (!el) return;
    if (id === "modalHelp" && els.chkDontShowHelp.checked) {
      state.hideHelp = true;
      saveState();
    }
    el.classList.add("hidden");
  }

  function renderStepListModal(filter) {
    const studyMode = getStudyMode();
    const list = state.lessons[studyMode];
    const curIdx = state.currentIndex[studyMode];
    els.stepListModalTitle.textContent = studyMode === "diary"
      ? `📓 영어일기 전체 단계 (${list.length})`
      : `💬 일상회화 전체 단계 (${list.length})`;

    document.querySelectorAll("#modalStepList .filter-row .chip-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.filter === filter);
    });

    const filtered = list
      .map((item, idx) => ({ item, idx }))
      .filter(({ item }) => {
        if (filter === "bookmark") return item.bookmarked;
        if (filter === "incomplete") return !item.completed;
        return true;
      });

    if (!filtered.length) {
      els.stepListContainer.innerHTML = `<div class="grammar-empty">해당 조건의 학습 단계가 없습니다.</div>`;
      return;
    }

    els.stepListContainer.innerHTML = filtered
      .map(({ item, idx }) => `
        <div class="step-list-item ${idx === curIdx ? "current" : ""}" data-idx="${idx}">
          <div>
            <p class="step-list-title">Step ${item.step}. ${escapeHtml(item.title)}</p>
            <p class="step-list-sub">${escapeHtml(item.subtitle || "")} · ${escapeHtml(item.level || "")}</p>
          </div>
          <div>
            ${item.bookmarked ? "★" : ""}
            ${item.completed ? '<span class="pill pill-done">완료</span>' : '<span class="pill pill-primary">학습</span>'}
          </div>
        </div>
      `)
      .join("");

    els.stepListContainer.querySelectorAll(".step-list-item").forEach((el) => {
      el.addEventListener("click", () => {
        stopAudio(true);
        state.currentIndex[studyMode] = Number(el.dataset.idx);
        state.mode = studyMode;
        saveState();
        renderAll();
        closeModal("modalStepList");
      });
    });
  }

  function exportData() {
    const exportObj = {
      ...state,
      settings: { ...state.settings, apiKey: "" },
      speechDna:
        window.SpeechDNA && typeof window.SpeechDNA.exportRaw === "function"
          ? window.SpeechDNA.exportRaw()
          : null
    };
    const blob = new Blob([JSON.stringify(exportObj, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `1min-english-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("📤 학습 진도 및 내 말 패턴 DNA를 백업했습니다. (API 키 제외)");
  }

  function importData(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (!parsed.lessons || !parsed.lessons.diary) throw new Error("잘못된 백업 파일");
        const keepKey = state.settings.apiKey;
        if (parsed.speechDna && window.SpeechDNA && typeof window.SpeechDNA.importRaw === "function") {
          window.SpeechDNA.importRaw(parsed.speechDna);
        }
        const { speechDna: _omit, ...restParsed } = parsed;
        state = {
          ...state,
          ...restParsed,
          mode: VALID_MODES.includes(restParsed.mode) ? restParsed.mode : state.mode,
          settings: { ...state.settings, ...(restParsed.settings || {}), apiKey: keepKey }
        };
        saveState();
        renderAll();
        closeModal("modalSettings");
        showToast("📥 학습 데이터와 내 말 패턴 DNA를 복원했습니다!");
      } catch (e) {
        showToast("⚠️ 올바른 백업 파일이 아닙니다.");
      }
    };
    reader.readAsText(file);
  }

  // =========================================================
  // 9. 이벤트 바인딩 & 초기화
  // =========================================================
  function cycleViewMode() {
    const order = VIEW_MODES;
    const nextIdx = (order.indexOf(state.viewMode || "both") + 1) % order.length;
    state.viewMode = order[nextIdx];
    saveState();
    renderAll();
    if (state.viewMode === "blind") {
      showToast("🎧 귀뚫기 모드 ON! 글자를 가리고 귀로만 들어보세요. (문장 터치 시 확인)", 3200);
    } else if (state.viewMode === "chunk") {
      showToast("🧩 어순청크+한글: 원어민 사고 덩어리(/)대로 끊어 읽기", 3000);
    } else if (state.viewMode === "en") {
      showToast("🔤 영어만 보기 모드 (직독직해 훈련)");
    } else {
      showToast("👁️ 영어 + 한글 해석 보기");
    }
  }

  // v17: ⚡ 2초 순발력 ON/OFF (재생 중이면 같은 소스·모드로 즉시 재시작)
  function toggleReflexMode() {
    const wasPlaying = audioState.isPlaying && !activeInlineTtsBtn;
    const wasLoop = audioState.isLooping;
    const wasSource = audioState.activeSource;
    state.reflexMode = !state.reflexMode;
    saveState();
    if (wasPlaying) {
      stopAudio(true);
      startPlayback(wasLoop, wasSource);
    } else {
      updateAudioButtonsUI();
    }
    showToast(
      state.reflexMode
        ? `⚡ 2초 순발력 ON! 한국어만 보고 ${(getReflexDelayMs() / 1000).toFixed(1)}초 안에 영어로 먼저 말해보세요`
        : "⚡ 2초 순발력 OFF (일반 듣기)",
      3200
    );
  }

  function bindEvents() {
    els.btnTheme.addEventListener("click", () => {
      state.theme = state.theme === "dark" ? "light" : "dark";
      saveState();
      applyTheme();
    });

    els.btnHelp.addEventListener("click", () => openModal("modalHelp"));
    els.btnSettings.addEventListener("click", () => openModal("modalSettings"));

    document.querySelectorAll("[data-close]").forEach((btn) => {
      btn.addEventListener("click", () => closeModal(btn.dataset.close));
    });
    document.querySelectorAll(".modal-backdrop").forEach((bd) => {
      bd.addEventListener("click", (e) => {
        if (e.target === bd) closeModal(bd.id);
      });
    });

    // 4탭 전환
    els.modeTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const nextMode = tab.dataset.mode;
        if (!VALID_MODES.includes(nextMode) || state.mode === nextMode) return;
        if (isMicRecording && activeVoiceController) {
          activeVoiceController.stop();
        }
        stopAudio(true);
        state.mode = nextMode;
        if (isStudyMode(nextMode)) {
          state.lastStudyMode = nextMode;
        }
        saveState();
        renderAll();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });

    // 🎤 내 말 번역 탭 이벤트
    if (els.btnMicRecord) {
      els.btnMicRecord.addEventListener("click", toggleVoiceCapture);
    }
    if (els.speakKoInput) {
      els.speakKoInput.addEventListener("input", () => {
        if (els.btnClearSpeakInput) {
          els.btnClearSpeakInput.classList.toggle("hidden", !els.speakKoInput.value.trim());
        }
      });
      els.speakKoInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          handleTranslateSpeakInput();
        }
      });
    }
    if (els.btnClearSpeakInput) {
      els.btnClearSpeakInput.addEventListener("click", () => {
        els.speakKoInput.value = "";
        els.btnClearSpeakInput.classList.add("hidden");
        els.speakKoInput.focus();
      });
    }
    document.querySelectorAll(".sample-ko-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        const txt = chip.getAttribute("data-sample") || "";
        els.speakKoInput.value = txt;
        if (els.btnClearSpeakInput) els.btnClearSpeakInput.classList.remove("hidden");
        handleTranslateSpeakInput(txt);
      });
    });
    if (els.btnTranslateNow) {
      els.btnTranslateNow.addEventListener("click", () => handleTranslateSpeakInput());
    }
    if (els.btnMakeDiaryFromToday) {
      els.btnMakeDiaryFromToday.addEventListener("click", () => generateLessonFromTodayUtterances("diary"));
    }
    if (els.btnMakeConvFromToday) {
      els.btnMakeConvFromToday.addEventListener("click", () => generateLessonFromTodayUtterances("conversation"));
    }

    // 🧬 내 패턴 탭 이벤트
    if (els.selectDnaPlayTier) {
      els.selectDnaPlayTier.addEventListener("change", () => {
        state.dnaPlayTier = els.selectDnaPlayTier.value;
        saveState();
        const wasPlaying = audioState.isPlaying && !activeInlineTtsBtn;
        const wasLoop = audioState.isLooping;
        const wasSource = audioState.activeSource;
        if (wasPlaying) stopAudio(true);
        renderPatternsView();
        schedulePrefetchCurrentLesson();
        if (wasPlaying) startPlayback(wasLoop, wasSource);
      });
    }
    if (els.btnDnaViewMode) {
      els.btnDnaViewMode.addEventListener("click", cycleViewMode);
    }
    if (els.btnDnaPlayOnce) {
      els.btnDnaPlayOnce.addEventListener("click", () => startPlayback(false, "dnaTop"));
    }
    if (els.btnDnaPlayLoop) {
      els.btnDnaPlayLoop.addEventListener("click", () => startPlayback(true, "dnaTop"));
    }
    // v17: 🦴 나만의 12문장
    if (els.btnBonesPlayOnce) {
      els.btnBonesPlayOnce.addEventListener("click", () => startPlayback(false, "bones"));
    }
    if (els.btnBonesPlayLoop) {
      els.btnBonesPlayLoop.addEventListener("click", () => startPlayback(true, "bones"));
    }
    if (els.btnBonesRegenerate) {
      els.btnBonesRegenerate.addEventListener("click", handleRegenerateBones);
    }
    if (els.btnBonesReset) {
      els.btnBonesReset.addEventListener("click", handleResetBones);
    }
    if (els.inputBonesKeyword) {
      els.inputBonesKeyword.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          handleRegenerateBones();
        }
      });
    }
    // v18: ⚡ 원어민 만능동사 6개 마스터
    if (els.btnJumpPowerVerbs) {
      els.btnJumpPowerVerbs.addEventListener("click", jumpToPowerVerbs);
    }
    if (els.btnPowerPlayOnce) {
      els.btnPowerPlayOnce.addEventListener("click", () => startPlayback(false, "powerVerbs"));
    }
    if (els.btnPowerPlayLoop) {
      els.btnPowerPlayLoop.addEventListener("click", () => startPlayback(true, "powerVerbs"));
    }
    if (els.btnPowerRegenerate) {
      els.btnPowerRegenerate.addEventListener("click", handleRegeneratePowerVerbs);
    }
    if (els.btnPowerReset) {
      els.btnPowerReset.addEventListener("click", handleResetPowerVerbs);
    }
    if (els.inputPowerKeyword) {
      els.inputPowerKeyword.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          handleRegeneratePowerVerbs();
        }
      });
    }
    // v17: ⚡ 2초 순발력 토글
    if (els.btnReflexToggle) {
      els.btnReflexToggle.addEventListener("click", toggleReflexMode);
    }

    // 기존 영어일기·일상회화 이벤트
    els.btnPrevStep.addEventListener("click", () => {
      const sm = getStudyMode();
      if (state.currentIndex[sm] > 0) {
        stopAudio(true);
        state.currentIndex[sm] -= 1;
        saveState();
        renderAll();
      }
    });

    els.btnNextStep.addEventListener("click", () => {
      const sm = getStudyMode();
      const list = state.lessons[sm];
      if (state.currentIndex[sm] < list.length - 1) {
        stopAudio(true);
        state.currentIndex[sm] += 1;
        saveState();
        renderAll();
      }
    });

    els.btnOpenStepList.addEventListener("click", () => openModal("modalStepList"));
    els.btnOpenStepListSmall.addEventListener("click", () => openModal("modalStepList"));
    els.btnOpenNewCustom.addEventListener("click", () => {
      els.nextTopicInput.scrollIntoView({ behavior: "smooth", block: "center" });
      setTimeout(() => els.nextTopicInput.focus(), 350);
    });

    document.querySelectorAll("#modalStepList .filter-row .chip-btn").forEach((btn) => {
      btn.addEventListener("click", () => renderStepListModal(btn.dataset.filter));
    });

    if (els.btnViewMode) {
      els.btnViewMode.addEventListener("click", cycleViewMode);
    }

    if (els.btnReviewWriting) {
      els.btnReviewWriting.addEventListener("click", reviewUserWriting);
    }
    if (els.btnWritingHint) {
      els.btnWritingHint.addEventListener("click", () => {
        const lesson = getCurrentLesson();
        const mission = `이번 단계 목표 [${lesson.goal || lesson.title}]을 활용해서 오늘 나의 하루나 생각을 영어로 2문장만 적어보세요!`;
        els.writingInput.placeholder = mission;
        els.writingInput.focus();
        showToast(`💡 미션: ${lesson.goal || lesson.title}`, 3500);
      });
    }

    els.btnToggleBookmark.addEventListener("click", () => {
      const lesson = getCurrentLesson();
      lesson.bookmarked = !lesson.bookmarked;
      saveState();
      renderAll();
      showToast(lesson.bookmarked ? "★ 즐겨찾기에 추가했습니다." : "즐겨찾기에서 해제했습니다.");
    });

    els.btnExplainGemini.addEventListener("click", explainCurrentLessonGrammar);

    els.btnCompleteOnly.addEventListener("click", () => {
      const lesson = getCurrentLesson();
      lesson.completed = !lesson.completed;
      saveState();
      renderAll();
      showToast(lesson.completed ? "✅ 이 단계를 학습 완료 처리했습니다!" : "완료를 해제했습니다.");
    });

    els.btnCompleteAndGenerate.addEventListener("click", completeAndGenerateNextStep);

    if (els.selectQuickDifficulty) {
      els.selectQuickDifficulty.addEventListener("change", () => {
        state.settings.difficulty = els.selectQuickDifficulty.value;
        saveState();
        const label = els.selectQuickDifficulty.options[els.selectQuickDifficulty.selectedIndex]?.text || "";
        showToast(`📚 ${label}`);
      });
    }

    // 하단 오디오 도크 컨트롤
    els.btnPlayOnce.addEventListener("click", () => startPlayback(false));
    els.btnPlayLoop.addEventListener("click", () => startPlayback(true));
    els.btnStopAudio.addEventListener("click", () => stopAudio(false));

    els.selectRate.addEventListener("change", () => {
      state.settings.rate = Number(els.selectRate.value);
      if (audioState.isPlaying && audioState.engine === "gemini") {
        audioState.htmlAudio.playbackRate = state.settings.rate;
      }
      saveState();
    });

    els.selectVoice.addEventListener("change", () => {
      state.settings.voiceName = els.selectVoice.value;
      saveState();
      const label = els.selectVoice.options[els.selectVoice.selectedIndex]?.text || state.settings.voiceName;
      showToast(`🎙️ 음성 변경: ${label}`);
      if (audioState.isPlaying && !activeInlineTtsBtn) {
        const wasLoop = audioState.isLooping;
        const wasSource = audioState.activeSource;
        stopAudio(true);
        startPlayback(wasLoop, wasSource);
      }
    });

    els.selectPause.addEventListener("change", () => {
      state.settings.pauseMs = Number(els.selectPause.value);
      saveState();
    });

    els.btnToggleKeyVis.addEventListener("click", () => {
      const isPw = els.inputApiKey.type === "password";
      els.inputApiKey.type = isPw ? "text" : "password";
      els.btnToggleKeyVis.textContent = isPw ? "숨김" : "보기";
    });

    els.btnSaveSettings.addEventListener("click", () => {
      state.settings.apiKey = els.inputApiKey.value.trim();
      state.settings.model = els.selectModel.value;
      state.settings.ttsModel = els.selectTtsModel.value;
      state.settings.difficulty = els.selectDifficulty.value;
      state.settings.ghSyncToken = els.inputGhSync.value.trim();
      if (els.selectReflexDelay) {
        const d = Number(els.selectReflexDelay.value);
        state.settings.reflexDelayMs = REFLEX_DELAYS.includes(d) ? d : DEFAULT_REFLEX_DELAY;
      }
      saveState();
      closeModal("modalSettings");
      showToast("✅ 설정이 저장되었습니다.");
    });

    els.btnTestApi.addEventListener("click", async () => {
      state.settings.apiKey = els.inputApiKey.value.trim();
      state.settings.model = els.selectModel.value;
      saveState();
      els.btnTestApi.disabled = true;
      els.btnTestApi.textContent = "확인 중...";
      try {
        const res = await callGeminiJson('Reply with JSON: {"ok": true, "msg": "연결 성공"}');
        if (res && res.ok) {
          showToast("✅ Gemini API 연결 성공! (AI 원어민 TTS & 실시간 번역 준비완료)");
        } else {
          showToast("✅ 응답 수신 완료!");
        }
      } catch (err) {
        showToast(`⚠️ ${err.message}`, 4000);
      } finally {
        els.btnTestApi.disabled = false;
        els.btnTestApi.textContent = "연결 테스트";
      }
    });

    els.btnExportData.addEventListener("click", exportData);
    els.btnImportData.addEventListener("click", () => els.inputImportFile.click());
    els.inputImportFile.addEventListener("change", (e) => {
      if (e.target.files && e.target.files[0]) {
        importData(e.target.files[0]);
        e.target.value = "";
      }
    });
  }

  function registerServiceWorker() {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    }
  }

  // PWA 기기 자동 인식 & 원클릭 바탕화면(홈 화면) 설치 엔진
  let deferredInstallPrompt = null;

  function detectClientEnv() {
    const ua = navigator.userAgent || "";
    const isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const isAndroid = /Android/i.test(ua);
    const isInApp = /KAKAOTALK|NAVER|Instagram|FBAN|FBAV|Line/i.test(ua);
    const isStandalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
    return { isIOS, isAndroid, isInApp, isStandalone };
  }

  function renderDeviceInstallModal(env) {
    const titleEl = $("installModalTitle");
    const bodyEl = $("installModalBody");
    if (!titleEl || !bodyEl) return;

    if (env.isIOS) {
      titleEl.textContent = "🍎 아이폰 홈 화면에 앱으로 추가";
      bodyEl.innerHTML = `
        <div class="tut-step">
          <span class="tut-num">1</span>
          <div><strong>하단 공유 버튼(⬆️) 터치</strong><p>Safari 화면 맨 아래 가운데의 <strong>공유(네모+화살표)</strong> 아이콘을 누르세요.</p></div>
        </div>
        <div class="tut-step">
          <span class="tut-num">2</span>
          <div><strong>[홈 화면에 추가] → [추가]</strong><p>메뉴를 살짝 올려 <strong>홈 화면에 추가</strong>를 누르면 바탕화면에 '1분 영어' 앱 아이콘이 생성됩니다.</p></div>
        </div>
      `;
    } else if (env.isAndroid) {
      titleEl.textContent = "🤖 갤럭시 바탕화면에 앱 설치";
      bodyEl.innerHTML = `
        <div class="tut-step">
          <span class="tut-num">1</span>
          <div><strong>브라우저 메뉴 열기</strong><p>우측 상단 <strong>메뉴(⋮)</strong> (삼성 인터넷은 하단 <strong>≡</strong>)를 누르세요.</p></div>
        </div>
        <div class="tut-step">
          <span class="tut-num">2</span>
          <div><strong>[앱 설치] 또는 [홈 화면에 추가]</strong><p>터치 후 <strong>설치</strong>를 누르면 바탕화면에 앱 아이콘이 바로 만들어집니다.</p></div>
        </div>
      `;
    } else {
      titleEl.textContent = "💻 PC 바탕화면에 앱 설치";
      bodyEl.innerHTML = `
        <div class="tut-step">
          <span class="tut-num">1</span>
          <div><strong>주소창 오른쪽 설치 아이콘 클릭</strong><p>Chrome / Edge 주소창 오른쪽 끝의 <strong>앱 설치(⊕ / 모니터)</strong> 버튼을 누르면 바탕화면에 바로 설치됩니다.</p></div>
        </div>
      `;
    }
  }

  function initInstallPrompt() {
    const env = detectClientEnv();
    const banner = $("installSmartBanner");
    const titleEl = $("installSmartTitle");
    const descEl = $("installSmartDesc");
    const btnNow = $("btnSmartInstallNow");
    const btnDismiss = $("btnDismissInstall");

    if (env.isStandalone) {
      if (els.btnInstallApp) els.btnInstallApp.classList.add("hidden");
      if (banner) banner.classList.add("hidden");
      return;
    }

    const dismissed = sessionStorage.getItem("install_banner_dismissed") === "1";
    if (banner && !dismissed) {
      if (env.isAndroid && env.isInApp) {
        titleEl.textContent = "갤럭시 Chrome으로 열어 앱 설치";
        descEl.textContent = "버튼을 누르면 Chrome으로 이동해 바로 설치할 수 있어요";
        btnNow.textContent = "Chrome 열기";
      } else if (env.isIOS) {
        titleEl.textContent = "아이폰 홈 화면에 앱으로 저장";
        descEl.textContent = "바탕화면에 아이콘을 만들어 앱처럼 바로 실행하세요";
        btnNow.textContent = "추가 방법";
      } else if (env.isAndroid) {
        titleEl.textContent = "갤럭시 바탕화면에 앱 설치";
        descEl.textContent = "버튼 한 번으로 홈 화면에 앱 아이콘을 만듭니다";
        btnNow.textContent = "바로 설치";
      } else {
        titleEl.textContent = "PC 바탕화면에 앱으로 설치";
        descEl.textContent = "독립 앱 창으로 바탕화면에 바로 추가합니다";
        btnNow.textContent = "바로 설치";
      }
      banner.classList.remove("hidden");
    }

    if (btnDismiss && banner) {
      btnDismiss.addEventListener("click", () => {
        banner.classList.add("hidden");
        sessionStorage.setItem("install_banner_dismissed", "1");
      });
    }

    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      if (els.btnInstallApp) els.btnInstallApp.classList.remove("hidden");
      if (banner && !dismissed) {
        btnNow.textContent = "1초 설치";
        banner.classList.remove("hidden");
      }
    });

    window.addEventListener("appinstalled", () => {
      deferredInstallPrompt = null;
      if (els.btnInstallApp) els.btnInstallApp.classList.add("hidden");
      if (banner) banner.classList.add("hidden");
      showToast("🎉 바탕화면에 '1분 영어' 앱이 설치되었습니다!");
    });

    const handleInstallClick = async () => {
      if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt();
        const choice = await deferredInstallPrompt.userChoice.catch(() => null);
        if (choice && choice.outcome === "accepted") {
          deferredInstallPrompt = null;
          if (banner) banner.classList.add("hidden");
        }
        return;
      }
      if (env.isAndroid && env.isInApp) {
        const cleanUrl = window.location.href.replace(/^https?:\/\//i, "");
        window.location.href = `intent://${cleanUrl}#Intent;scheme=https;package=com.android.chrome;end`;
        return;
      }
      renderDeviceInstallModal(env);
      openModal("modalInstall");
    };

    if (els.btnInstallApp) els.btnInstallApp.addEventListener("click", handleInstallClick);
    if (btnNow) btnNow.addEventListener("click", handleInstallClick);
  }

  // 앱 시작
  processUrlHashParams();
  bindEvents();
  initInstallPrompt();
  loadDeviceVoices();
  if ("speechSynthesis" in window) {
    window.speechSynthesis.onvoiceschanged = loadDeviceVoices;
  }
  warmUpProxy();
  renderAll();
  registerServiceWorker();
  setTimeout(purgeLegacyAudioCache, 5000);

  if (!state.hideHelp && !hasGeminiAccess()) {
    setTimeout(() => openModal("modalHelp"), 400);
  }
})();
