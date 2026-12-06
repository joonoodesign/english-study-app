// 중학생 첫 영어부터 계단식으로 올라가는 커리큘럼 로드맵 & Step 1~3 기본 지문

// Step 1~3 내장 WAV(12kHz/16bit/mono)의 문장 경계(초). 무음구간 검출 + 글자수 비율 DP로 산출.
// 값 i = (i)번째 문장과 (i+1)번째 문장 사이 무음 중앙. 문장 터치 시 이 구간만 잘라 API 없이 즉시 재생.
window.BUNDLED_AUDIO_MARKS = {
  "diary-step-1": [1.69, 4.16, 6.42, 8.76, 11.52, 14.8, 17.1],
  "diary-step-2": [3.23, 6.27, 8.9, 11.05, 14.1, 17.54, 20.41],
  "diary-step-3": [3.18, 6.32, 9.96, 12.99, 16.5, 19.02, 22.25],
  "conv-step-1": [2.12, 4.14, 5.73, 8.28, 10.89, 13.5, 15.72],
  "conv-step-2": [2.32, 5.09, 8.28, 11.14, 12.68, 16.66, 19.4],
  "conv-step-3": [2.77, 5.4, 7.6, 10.48, 12.71, 14.68, 16.63]
};

// v17: 팀 페리스 12문장 어순 해체법 기반 『나만의 12문장 어순 뼈대』 프레임 (번호·구조 고정)
window.BONES_FRAMEWORK = [
  { boneNo: 1, boneKey: "state", boneLabel: "상태 be동사", guide: "주어 + be + 형용사/명사 (조동사 금지)", koTip: "💡 상태 말하기: 한국어는 동사가 맨 끝이지만, 영어는 '주어 → be동사 → 상태' 순서로 바로 말해요." },
  { boneNo: 2, boneKey: "possess", boneLabel: "소유 's", guide: "명사's + 명사 (조동사 금지)", koTip: "💡 소유: 한국어 '~의'처럼 영어도 '주인's + 물건' 순서가 똑같아요. '의' 자리에 's만 붙이면 끝!" },
  { boneNo: 3, boneKey: "give-ab", boneLabel: "4형식 give A B", guide: "주어 + give/send/show 등 + 사람(명사) + 물건, 전치사 to/for 금지", koTip: "💡 영어는 동작 먼저! '주다 → 누구에게 → 무엇을' 순서로, to 없이 사람과 물건을 나란히 말해요." },
  { boneNo: 4, boneKey: "give-him", boneLabel: "대명사 give him B", guide: "주어 + 동사 + him/her/them/me/us + 물건, 전치사 to/for 금지", koTip: "💡 받는 사람이 him·her·me 같은 짧은 대명사면 동사 바로 뒤에 쏙! 물건은 그다음에 말해요." },
  { boneNo: 5, boneKey: "give-it-to", boneLabel: "3형식 give it to A", guide: "주어(또는 명령문) + 동사 + it/them + to + 사람", koTip: "💡 물건이 it·them 같은 대명사면 순서가 바뀌어요. '동사 + it + to + 사람' — 받는 사람을 to 뒤로 보내요." },
  { boneNo: 6, boneKey: "person", boneLabel: "주어·목적어 인칭변화", guide: "한 문장 안에 주격(I/she/they)과 목적격(me/her/them)이 함께 바뀌어 등장", koTip: "💡 한국어는 조사(가/에게)만 바뀌지만, 영어는 단어 자체가 바뀌어요. 주어 자리 I·she ↔ 목적어 자리 me·her!" },
  { boneNo: 7, boneKey: "question", boneLabel: "의문문 도치", guide: "be/do가 주어 앞 + 물음표", koTip: "💡 질문은 Is·Do·Did를 맨 앞으로! 한국어처럼 끝만 올려서는 질문이 되지 않아요." },
  { boneNo: 8, boneKey: "plural", boneLabel: "복수형·수일치", guide: "복수 명사 + are/were/have", koTip: "💡 한국어는 '들'을 자주 빼지만, 영어는 2개 이상이면 꼭 -s를 붙이고 동사도 are·were로 숫자를 맞춰요." },
  { boneNo: 9, boneKey: "negative", boneLabel: "부정 don't/didn't", guide: "don't / doesn't / didn't", koTip: "💡 한국어는 '안 했어요'처럼 부정이 끝에 오지만, 영어는 '주어 → don't·didn't → 동사' 순서로 먼저 부정해요." },
  { boneNo: 10, boneKey: "cant", boneLabel: "능력부정 can't", guide: "can't", koTip: "💡 '못 해요'는 동사 앞에 can't만 붙이면 끝! '주어 → can't → 동사' 순서예요." },
  { boneNo: 11, boneKey: "must-want", boneLabel: "의무·희망 must/want to", guide: "must / have to / want to", koTip: "💡 '~하고 싶다·해야 한다'는 마음을 먼저 말해요. '주어 → want to·have to → 동사' 순서!" },
  { boneNo: 12, boneKey: "future", boneLabel: "미래 going to/will", guide: "be going to / will", koTip: "💡 미래는 '주어 → will·going to → 동사' 순서, 내일·다음 주 같은 시간은 문장 맨 뒤에 붙여요." }
];

// 처음부터 바로 학습·재생 가능한 실용 직장·일상 기본 12문장
window.DEFAULT_12_BONES = [
  { boneNo: 1, en: "The new design is really clean.", ko: "새 디자인이 정말 깔끔해요.", koTip: "💡 한국어는 '디자인이 깔끔해요'처럼 동사가 맨 끝이지만, 영어는 '디자인은 → 이다(is) → 깔끔한' 순서! 주어 바로 뒤에 be동사를 붙여요." },
  { boneNo: 2, en: "This is my manager's laptop.", ko: "이건 우리 팀장님 노트북이에요.", koTip: "💡 '팀장님의 노트북'처럼 영어도 '주인's + 물건' 순서는 한국어와 같아요. '의' 자리에 's만 붙이면 끝!" },
  { boneNo: 3, en: "I gave the client the final draft.", ko: "고객에게 최종 시안을 줬어요.", koTip: "💡 한국어는 '고객에게 시안을 줬다'지만, 영어는 동작 먼저! '줬다(gave) → 누구에게(the client) → 무엇을(the final draft)' 순서로 to 없이 말해요." },
  { boneNo: 4, en: "I sent him the file this morning.", ko: "오늘 아침에 그에게 파일을 보냈어요.", koTip: "💡 받는 사람이 him 같은 짧은 대명사면 동사 바로 뒤에 쏙! '보냈다(sent) → 그에게(him) → 파일을(the file)' 순서, 시간은 맨 뒤예요." },
  { boneNo: 5, en: "Please give it to the designer.", ko: "그걸 디자이너에게 전해 주세요.", koTip: "💡 물건이 '그것(it)'처럼 짧으면 순서가 바뀌어요. 'give it → to 사람'으로 물건 먼저, 받는 사람은 to 뒤로! (give the designer it ✗)" },
  { boneNo: 6, en: "She called me, and I called her back.", ko: "그녀가 내게 전화했고, 내가 다시 걸었어요.", koTip: "💡 한국어는 '그녀가 / 그녀에게'처럼 조사만 바뀌지만, 영어는 단어가 바뀌어요. 주어 she ↔ 목적어 her, 주어 I ↔ 목적어 me!" },
  { boneNo: 7, en: "Is the meeting at three today?", ko: "오늘 회의가 3시인가요?", koTip: "💡 한국어는 끝만 올려 '~인가요?'지만, 영어는 Is를 맨 앞으로 끌어와야 질문이 돼요. '이에요?(Is) → 회의가 → 3시에' 순서!" },
  { boneNo: 8, en: "The samples are on your desk.", ko: "샘플들은 책상 위에 있어요.", koTip: "💡 한국어는 '샘플들'의 '들'을 자주 빼지만, 영어는 2개 이상이면 꼭 samples처럼 -s를 붙이고 동사도 is 대신 are로 맞춰요." },
  { boneNo: 9, en: "I didn't get your email yesterday.", ko: "어제 메일을 못 받았어요.", koTip: "💡 한국어는 '못 받았어요'처럼 부정이 끝에 오지만, 영어는 '나는 → 안 했다(didn't) → 받다(get)' 순서로 부정부터 먼저 말해요." },
  { boneNo: 10, en: "I can't make it to lunch today.", ko: "오늘 점심에 못 갈 것 같아요.", koTip: "💡 '못 가요'는 동사 앞에 can't만 붙이면 끝! '나는 → 못(can't) → 해내다(make it) → 점심에' 순서로 말해요." },
  { boneNo: 11, en: "I want to finish this before I go home.", ko: "퇴근 전에 이거 끝내고 싶어요.", koTip: "💡 한국어는 '끝내고 싶어요'처럼 마음이 끝에 오지만, 영어는 '원해요(want to) → 끝내기(finish) → 이거' 순서로 마음부터 말해요." },
  { boneNo: 12, en: "I'm going to call you tomorrow morning.", ko: "내일 아침에 전화드릴게요.", koTip: "💡 한국어는 '내일 아침에'를 앞에 두지만, 영어는 '전화할 거예요(going to call) → 당신에게(you) → 내일 아침에' 순서로 시간을 맨 뒤에 붙여요." }
];

// v18: ⚡ 원어민 만능동사 6개 — 원어민 머릿속 한국어 핵심 그림
window.POWER_VERBS_GUIDE = [
  {
    verb: "GET",
    emoji: "🎯",
    core: "없던 물건·상태를 '얻게 되다 · 도달하다'",
    desc: "받다(receive) · 도착하다(arrive) · 이해하다(understand) · 끝내다(finish) 대신 모두 GET 하나로 해결! '없던 것 → 있게 되는' 변화가 보이면 GET을 떠올리세요.",
    examples: "get an email (메일을 받다) · get there (도착하다) · I get it (이해했어) · get it done (끝내다)"
  },
  {
    verb: "TAKE",
    emoji: "🤲",
    core: "앞에 있는 것을 '내 쪽으로 가져와 잡다 · 쓰다'",
    desc: "검토하다(review) · 쉬다(rest) · (시간이) 걸리다(require) · (택시를) 타다 대신 TAKE! 손을 뻗어 내 쪽으로 가져가는 그림이에요.",
    examples: "take a look (한번 보다) · take a break (쉬다) · take a taxi (택시 타다) · It takes 10 minutes (10분 걸려요)"
  },
  {
    verb: "MAKE",
    emoji: "🛠️",
    core: "없던 것을 내 손으로 '만들어 내다'",
    desc: "결정하다(decide) · 참석하다(attend) · 시간을 내다 · 성공하다(succeed) 대신 MAKE! 결과물이나 변화가 '새로 생겨나는' 그림이면 MAKE예요.",
    examples: "make a decision (결정하다) · make it (해내다·시간 맞춰 가다) · make time (시간을 내다) · make a call (전화하다)"
  },
  {
    verb: "PUT",
    emoji: "📦",
    core: "무엇을 어떤 '자리 · 상태에 놓다'",
    desc: "연기하다(postpone) · 보류하다(suspend) · 입다(wear) · 정리하다(organize) 대신 PUT! 물건을 어딘가에 쿡 놓는 그림에 on·off·away 같은 방향어로 뜻이 완성돼요.",
    examples: "put it off (미루다) · put it on hold (보류하다) · put on (입다) · put together (모아서 만들다)"
  },
  {
    verb: "GIVE",
    emoji: "🎁",
    core: "내 것을 상대에게 '건네주다' — 시간 · 생각 · 도움까지",
    desc: "연락하다(contact) · 시도하다(attempt) · 돕다(assist) · 알려주다(inform) 대신 GIVE! '나 → 너' 방향으로 무언가 넘어가는 그림이에요.",
    examples: "give me a call (전화 줘) · give it a try (한번 해 봐) · give me a hand (도와줘) · give you an update (소식을 알려주다)"
  },
  {
    verb: "KEEP",
    emoji: "🔒",
    core: "지금 상태를 '놓지 않고 쭉 유지하다'",
    desc: "계속하다(continue) · 유지하다(maintain) · 보관하다(store) · 수시로 알려주다 대신 KEEP! 손에 쥔 것을 놓지 않고 계속 붙잡고 있는 그림이에요.",
    examples: "keep going (계속하다) · keep in touch (연락하고 지내다) · keep me posted (계속 알려줘) · keep it (가지다·보관하다)"
  }
];

// v18: ⚡ 만능동사 실전 치환 기본 18문장 (동사당 3문장) — koTip = 왜 어려운 단어 대신 이 동사인지 한국어 해설
window.DEFAULT_POWER_VERBS_DRILL = [
  { verb: "GET", en: "I got your email this morning.", ko: "오늘 아침에 메일 받았어요.", koTip: "💡 '받다'라고 하면 receive가 떠오르지만, 원어민은 '내 손에 들어오게 됐다'는 그림으로 got을 써요. 메일·문자·택배 받을 때 전부 get!" },
  { verb: "GET", en: "We finally got the job done.", ko: "드디어 그 일을 끝냈어요.", koTip: "💡 한국인은 '완료하다(complete)'를 떠올리지만, 원어민은 'get + 일 + done(해치워진 상태로 만들다)'으로 훨씬 쉽게 말해요!" },
  { verb: "GET", en: "What time did you get to the office?", ko: "사무실에 몇 시에 도착했어요?", koTip: "💡 '도착하다(arrive at)' 대신 'get to + 장소' = '그곳에 닿게 되다'. get home(집에 도착), get there(거기 도착)처럼 짧게 말해요." },
  { verb: "TAKE", en: "Could you take a look at this draft?", ko: "이 시안 좀 봐 주실래요?", koTip: "💡 '검토하다(review)'는 딱딱해요. 원어민은 '한 번 봄(a look)을 가져가다' = take a look at으로 부드럽게 부탁해요." },
  { verb: "TAKE", en: "It takes about two days to print.", ko: "인쇄하는 데 이틀 정도 걸려요.", koTip: "💡 한국어는 '이틀이 걸린다'지만, 영어는 'It(그 일)이 시간을 가져간다'는 그림! 'It takes + 시간 + to 동사' 공식으로 외워요." },
  { verb: "TAKE", en: "Let's take a short break.", ko: "잠깐 쉬었다 해요.", koTip: "💡 '휴식하다(rest)' 대신 '짧은 휴식(a break)을 집어 들자' = take a break. 커피 한 잔 할 때 바로 나오는 말이에요." },
  { verb: "MAKE", en: "I can't make it to the meeting today.", ko: "오늘 회의에 못 갈 것 같아요.", koTip: "💡 '참석하다(attend)' 대신 make it = '(시간 맞춰) 해내다 · 가다'. 못 가면 can't make it 한마디로 끝!" },
  { verb: "MAKE", en: "Let's make a decision by Friday.", ko: "금요일까지 결정해요.", koTip: "💡 decide도 되지만, 원어민은 '결정을 만들어 내다' = make a decision을 즐겨 써요. make a plan(계획 세우기)도 같은 그림이에요." },
  { verb: "MAKE", en: "Can you make time for a quick call?", ko: "잠깐 통화할 시간 내 줄 수 있어요?", koTip: "💡 '시간을 내다'는 영어로 옮기기 어렵죠? 없던 시간을 '만들어 내다' = make time. 바쁜 사람에게 부탁할 때 딱이에요." },
  { verb: "PUT", en: "Let's put the meeting off until Monday.", ko: "회의를 월요일로 미뤄요.", koTip: "💡 '연기하다(postpone)' 대신 put ~ off = '저 멀리(off) 놓아두다'. 일정을 뒤로 쓱 밀어 놓는 그림이에요." },
  { verb: "PUT", en: "Please put the samples on my desk.", ko: "샘플은 제 책상 위에 놓아 주세요.", koTip: "💡 영어는 동작 먼저! '놓아 주세요(put) → 무엇을(the samples) → 어디에(on my desk)' 순서. put은 '어딘가에 놓다'의 기본 동사예요." },
  { verb: "PUT", en: "We had to put the project on hold.", ko: "그 프로젝트는 잠시 보류해야 했어요.", koTip: "💡 '보류하다(suspend)' 대신 '대기 상태(on hold)에 놓다' = put ~ on hold. 전화 대기(hold)와 같은 그림이라 외우기 쉬워요." },
  { verb: "GIVE", en: "Give me a call when you're free.", ko: "시간 될 때 전화 주세요.", koTip: "💡 '연락하다(contact)' 대신 '전화 한 통(a call)을 나에게 건네줘' = give me a call. 한국어 '전화 줘'와 그림이 똑같아요!" },
  { verb: "GIVE", en: "Why don't you give it a try?", ko: "한번 해 보는 게 어때요?", koTip: "💡 '시도하다(attempt)' 대신 '그것에 한 번의 시도(a try)를 건네다' = give it a try. 망설이는 사람을 응원할 때 딱이에요." },
  { verb: "GIVE", en: "Can you give me a hand with these boxes?", ko: "이 상자들 좀 도와줄래요?", koTip: "💡 '돕다(assist)' 대신 '손(a hand)을 빌려줘' = give me a hand. 무거운 짐 옮길 때 원어민이 가장 먼저 하는 말이에요." },
  { verb: "KEEP", en: "Please keep me posted on the schedule.", ko: "일정 계속 알려 주세요.", koTip: "💡 '수시로 알려주다(inform)' 대신 keep me posted = '나를 소식 들은 상태로 쭉 유지해 줘'. 거래처와 일할 때 정말 자주 써요." },
  { verb: "KEEP", en: "Keep going, you're doing great.", ko: "계속해요, 아주 잘하고 있어요.", koTip: "💡 '계속하다(continue)' 대신 'keep + 동사ing' = '그 동작을 놓지 않고 쭉'. keep trying(계속 노력해)처럼 바로 응용돼요." },
  { verb: "KEEP", en: "Let's keep in touch after the project.", ko: "프로젝트 끝나고도 연락하고 지내요.", koTip: "💡 '연락을 유지하다(maintain contact)' 대신 '닿아 있는 상태(in touch)를 쭉 유지하자' = keep in touch. 헤어질 때 인사로 최고예요." }
];

window.CURRICULUM_ROADMAP = {
  diary: [
    { step: 1, level: "중학 1단계 (A1)", goal: "be동사 과거형(was/were)으로 오늘 날씨와 기분 돌아보기", guide: "한 문장 5~8단어, 모든 문장을 be동사 과거형(was, were)으로 작성해 하루를 돌아보는 쉬운 첫 일기" },
    { step: 2, level: "중학 2단계 (A1)", goal: "규칙 과거동사(-ed)로 오늘 내가 한 일 쓰기", guide: "한 문장 6~10단어, walked, cleaned, listened, talked, cooked, rested 등 -ed 규칙 과거동사 중심으로 작성" },
    { step: 3, level: "중학 3단계 (A1)", goal: "필수 불규칙 과거동사(got, ate, went)로 하루 기록하기", guide: "한 문장 8~12단어, 자주 쓰는 불규칙 과거동사(got up, ate, went, rode, drank, came, felt) 사용" },
    { step: 4, level: "중학 4단계 (A1+)", goal: "과거 부정문(didn't + 동사원형)과 wanted to 활용하기", guide: "오늘 하지 않은 일(didn't ~)과 하고 싶었던 일(wanted to, tried to)을 과거시제로 자연스럽게 작성" },
    { step: 5, level: "중학 5단계 (A1+)", goal: "과거진행형(was/were -ing)으로 생생한 순간 묘사 + 내일 다짐(will)", guide: "오늘 인상 깊었던 순간을 과거진행형(was -ing)과 과거형으로 묘사하고, 마지막 1문장만 내일 다짐(will) 작성" },
    { step: 6, level: "초급 6단계 (A2)", goal: "접속사(when, because, so, after)로 오늘 있었던 일 연결하기", guide: "과거시제 두 문장을 when, because, so, before, after로 매끄럽게 이어 자연스러운 일기 작성" },
    { step: 7, level: "초급 7단계 (A2)", goal: "비교급(-er than)과 전치사 + -ing(instead of, without) 활용하기", guide: "과거시제를 기본으로 하되, 평소와 오늘을 비교하고 instead of -ing, without -ing로 표현력 넓히기" },
    { step: 8, level: "초급 8단계 (A2+)", goal: "감각동사 과거형(felt, looked, sounded)과 감정 표현 익히기", guide: "오늘 보고 듣고 느낀 감정을 풍부한 과거시제 문장으로 생생하게 표현" },
    { step: 9, level: "중급 9단계 (B1)", goal: "관계대명사(which, who, that)로 오늘 겪은 일 자세히 묘사하기", guide: "과거시제 서술 속에 관계대명사와 원어민 일상 구동사 과거형 2~3개 포함" },
    { step: 10, level: "중급 10단계 (B1)", goal: "과거완료(had + p.p.)와 성찰 표현으로 깊이 있는 일기 쓰기", guide: "하루의 사건 순서(과거 + 대과거 had p.p.)와 배운 점을 원어민 스타일로 자연스럽게 서술" }
  ],
  conversation: [
    { step: 1, level: "중학 1단계 (A1)", goal: "be동사로 첫 인사와 자기소개 주고받기", guide: "한 문장 5~8단어, Hi, My name is, How are you, Nice to meet you 등 왕초보 기초 인사만 사용" },
    { step: 2, level: "중학 2단계 (A1)", goal: "Do you ~? / What do you like?로 취미와 일상 묻기", guide: "한 문장 7~11단어, 일반동사 의문문(Where do you, What do you like to)과 대답 패턴" },
    { step: 3, level: "중학 3단계 (A1)", goal: "Can I have ~? / How much ~?로 가게·카페에서 주문하기", guide: "실생활에서 바로 쓰는 아주 쉬운 주문·가격 묻기·감사 표현(Can I, Please, Here you are)" },
    { step: 4, level: "중학 4단계 (A1+)", goal: "Did you ~? 과거 질문으로 어제·주말 이야기 나누기", guide: "Did you go, What did you eat 등 과거형 질문과 짧은 대답 주고받기" },
    { step: 5, level: "중학 5단계 (A1+)", goal: "Are you going to ~? / Let's ~로 약속 잡기", guide: "주말 약속 시간·장소 정하기, Let's / How about / Sounds good 활용" },
    { step: 6, level: "초급 6단계 (A2)", goal: "Could you ~? / Would you like ~?로 공손하게 부탁·제안하기", guide: "카페·식당·직장에서 쓰는 정중한 요청과 응답 패턴" },
    { step: 7, level: "초급 7단계 (A2)", goal: "because / if / when으로 이유와 조건 설명하며 대화하기", guide: "길 안내, 날씨, 일정 조율 등 이유를 덧붙이는 자연스러운 대화" },
    { step: 8, level: "초급 8단계 (A2+)", goal: "Have you ever ~?로 경험 묻고 추천 주고받기", guide: "맛집·여행지·영화 경험을 현재완료로 묻고 답하는 실전 회화" },
    { step: 9, level: "중급 9단계 (B1)", goal: "원어민 필수 구동사(pick up, figure out, catch up)로 수다 떨기", guide: "교과서를 벗어나 실제 원어민 친구들처럼 자연스러운 구어체 대화" },
    { step: 10, level: "중급 10단계 (B1)", goal: "의견 말하기·동의하기·부드럽게 거절하기 실전 회화", guide: "I think, To be honest, That makes sense 등 풍부한 회화 표현 활용" }
  ]
};

window.INITIAL_LESSONS = {
  diary: [
    {
      id: "diary-step-1",
      step: 1,
      level: "중학 1단계 (A1)",
      goal: "be동사 과거형(was/were)으로 오늘 날씨와 기분 돌아보기",
      title: "A Sunny Monday",
      subtitle: "화창했던 월요일 하루 (첫 영어일기)",
      completed: false,
      bookmarked: false,
      sentences: [
        { en: "Today was Monday.", ko: "오늘은 월요일이었다." },
        { en: "The morning sky was very blue.", ko: "아침 하늘이 아주 파랬다." },
        { en: "The air was cool and fresh.", ko: "공기가 시원하고 상쾌했다." },
        { en: "My work was busy in the afternoon.", ko: "오후에는 내 일이 바빴다." },
        { en: "Everyone around me was very kind.", ko: "내 주변 사람들은 모두 참 친절했다." },
        { en: "Dinner with my family was warm and delicious.", ko: "가족과 함께한 저녁 식사는 따뜻하고 맛있었다." },
        { en: "My parents were happy at the table.", ko: "부모님도 식탁에서 즐거워하셨다." },
        { en: "I was really thankful for this peaceful day.", ko: "나는 이 평화로운 하루가 정말 감사했다." }
      ],
      grammar: {
        overview: "일기는 하루를 마치고 돌아보며 쓰므로 '과거형'이 기본입니다! 1단계에서는 am/is의 과거형인 'was(~였다)'와 are의 과거형인 'were(~였다)'만 알면 완벽한 첫 일기를 쓸 수 있습니다.",
        items: [
          {
            en: "Today was ~ / The sky was ~ / I was ~",
            desc: "주어가 나(I)이거나 하나(단수: Today, The sky, Dinner)일 때는 모두 'was(~였다/있었다)'를 씁니다.",
            vocab: ["was (~였다/있었다)", "peaceful (평화로운)"]
          },
          {
            en: "My parents were happy",
            desc: "주어가 여러 명(복수: My parents, We, They)일 때는 'was' 대신 'were'를 씁니다.",
            vocab: ["were (~였다/있었다)", "at the table (식탁에서)"]
          },
          {
            en: "I was really thankful for ~",
            desc: "'be thankful for ~'는 '~에 감사하다'라는 뜻으로, 영어일기 마지막 문장으로 가장 많이 쓰이는 만능 표현입니다.",
            vocab: ["be thankful for (~에 감사하다)", "around me (내 주변의)"]
          }
        ]
      }
    },
    {
      id: "diary-step-2",
      step: 2,
      level: "중학 2단계 (A1)",
      goal: "규칙 과거동사(-ed)로 오늘 내가 한 일 쓰기",
      title: "A Calm Evening",
      subtitle: "차분하게 보낸 오늘 하루 (-ed 과거형)",
      completed: false,
      bookmarked: false,
      sentences: [
        { en: "I started my day with a warm smile.", ko: "나는 따뜻한 미소로 하루를 시작했다." },
        { en: "In the morning, I walked to the station slowly.", ko: "아침에 나는 역까지 천천히 걸어갔다." },
        { en: "At noon, I talked with my close friend.", ko: "정오에는 친한 친구와 이야기를 나누었다." },
        { en: "We laughed a lot during lunch.", ko: "우리는 점심시간 동안 많이 웃었다." },
        { en: "In the afternoon, I finished my work on time.", ko: "오후에 나는 제시간에 일을 마쳤다." },
        { en: "After dinner, I cleaned my desk and washed my cup.", ko: "저녁 식사 후에 책상을 정리하고 내 컵을 씻었다." },
        { en: "Then I listened to soft music for thirty minutes.", ko: "그런 다음 30분 동안 잔잔한 음악을 들었다." },
        { en: "I rested well at home tonight.", ko: "오늘 밤 나는 집에서 푹 쉬었다." }
      ],
      grammar: {
        overview: "2단계에서는 오늘 내가 한 행동을 쓰는 가장 쉬운 방법인 '동사 + ed(규칙 과거형)'를 배웁니다. 동사 뒤에 -ed만 붙이면 모두 '~했다'가 됩니다!",
        items: [
          {
            en: "started / walked / talked / laughed / finished",
            desc: "일반동사 원형(start, walk, talk, laugh, finish) 뒤에 '-ed'만 붙이면 오늘 있었던 일을 바로 일기로 쓸 수 있습니다.",
            vocab: ["on time (제시간에)", "during lunch (점심시간 동안)"]
          },
          {
            en: "cleaned / washed / listened / rested",
            desc: "집에 돌아와 한 일(정리했다, 씻었다, 음악을 들었다, 쉬었다)도 모두 동사 뒤에 '-ed'만 붙이면 완성됩니다.",
            vocab: ["listen to (~을 듣다)", "rest well (푹 쉬다)"]
          }
        ]
      }
    },
    {
      id: "diary-step-3",
      step: 3,
      level: "중학 3단계 (A1)",
      goal: "일반동사 과거형으로 어제 있었던 일 쓰기",
      title: "My Happy Sunday",
      subtitle: "어제 보낸 즐거운 일요일",
      completed: false,
      bookmarked: false,
      sentences: [
        { en: "Yesterday was Sunday, and the weather was sunny.", ko: "어제는 일요일이었고, 날씨가 화창했다." },
        { en: "I got up at eight and ate eggs and toast.", ko: "나는 8시에 일어나서 달걀과 토스트를 먹었다." },
        { en: "After breakfast, I cleaned my room and watered the plants.", ko: "아침 식사 후에 내 방을 청소하고 화분에 물을 주었다." },
        { en: "In the afternoon, I went to the park with my friend.", ko: "오후에 나는 친구와 함께 공원에 갔다." },
        { en: "We rode bikes near the river and drank cold juice.", ko: "우리는 강 근처에서 자전거를 탔고 시원한 주스를 마셨다." },
        { en: "We talked a lot about our favorite movies.", ko: "우리는 좋아하는 영화에 대해 많이 이야기했다." },
        { en: "I came back home at six and had dinner with my family.", ko: "나는 6시에 집에 돌아와 가족들과 저녁을 먹었다." },
        { en: "It was a simple day, and I felt really happy.", ko: "소박한 하루였고, 나는 정말 행복했다." }
      ],
      grammar: {
        overview: "3단계에서는 일기의 핵심인 '과거형'을 배웁니다. 동사 뒤에 -ed를 붙이는 규칙 변화(cleaned, talked)와 모양이 바뀌는 불규칙 변화(got, ate, went)가 핵심입니다.",
        items: [
          {
            en: "cleaned / watered / talked (-ed 규칙 과거)",
            desc: "대부분의 일반동사는 뒤에 '-ed'만 붙이면 '~했다'라는 과거형이 됩니다.",
            vocab: ["clean → cleaned (청소했다)", "talk → talked (이야기했다)"]
          },
          {
            en: "got up / ate / went / rode / drank / came / felt",
            desc: "자주 쓰는 필수 불규칙 과거동사들입니다. (get→got, eat→ate, go→went, ride→rode, drink→drank, come→came, feel→felt)",
            vocab: ["go → went (갔다)", "eat → ate (먹었다)"]
          }
        ]
      }
    }
  ],
  conversation: [
    {
      id: "conv-step-1",
      step: 1,
      level: "중학 1단계 (A1)",
      goal: "be동사로 첫 인사와 자기소개 주고받기",
      title: "Hello, Nice to Meet You",
      subtitle: "처음 만나 반갑게 인사하기 (첫 회화)",
      completed: false,
      bookmarked: false,
      sentences: [
        { speaker: "A", en: "Hello! My name is Mina.", ko: "안녕하세요! 제 이름은 미나예요." },
        { speaker: "B", en: "Hi, Mina! I am Tom.", ko: "안녕, 미나! 나는 톰이야." },
        { speaker: "A", en: "Nice to meet you, Tom.", ko: "만나서 반가워, 톰." },
        { speaker: "B", en: "Nice to meet you, too. How are you today?", ko: "나도 만나서 반가워. 오늘 기분 어때?" },
        { speaker: "A", en: "I am very good, thank you. And you?", ko: "아주 좋아, 고마워. 너는?" },
        { speaker: "B", en: "I am great! Are you a student here?", ko: "나도 최고야! 너 여기 학생이니?" },
        { speaker: "A", en: "Yes, I am. I am in Class One.", ko: "응, 맞아. 나는 1반이야." },
        { speaker: "B", en: "Oh, I am in Class One, too! Let's be good friends.", ko: "오, 나도 1반이야! 좋은 친구가 되자." }
      ],
      grammar: {
        overview: "회화의 가장 첫 단계인 인사(Hello, How are you?), 자기소개(My name is ~, I am ~), 그리고 be동사 질문(Are you ~?)과 대답(Yes, I am.)을 익힙니다.",
        items: [
          {
            en: "Are you a student? — Yes, I am.",
            desc: "be동사로 물어볼 때는 'You are'의 순서를 바꿔 'Are you ~?'로 묻고, 대답은 'Yes, I am.' 또는 'No, I'm not.'으로 합니다.",
            vocab: ["Are you ~? (너는 ~니?)", "Yes, I am. (응, 맞아.)"]
          },
          {
            en: "Nice to meet you, too. / I am in Class One, too!",
            desc: "문장 끝에 ', too'를 붙이면 '나도 역시 ~하다'라는 공감을 아주 쉽게 표현할 수 있습니다.",
            vocab: ["Nice to meet you (만나서 반가워)", "too (역시, ~도)"]
          }
        ]
      }
    },
    {
      id: "conv-step-2",
      step: 2,
      level: "중학 2단계 (A1)",
      goal: "Do you ~? / What do you like?로 취미와 일상 묻기",
      title: "Talking About Hobbies",
      subtitle: "좋아하는 것과 취미 물어보기",
      completed: false,
      bookmarked: false,
      sentences: [
        { speaker: "A", en: "Tom, where do you live around here?", ko: "톰, 이 근처 어디에 살아?" },
        { speaker: "B", en: "I live near the park. It is very quiet.", ko: "공원 근처에 살아. 아주 조용해." },
        { speaker: "A", en: "That is nice! What do you like to do after school?", ko: "좋겠다! 방과 후에는 뭐 하는 걸 좋아해?" },
        { speaker: "B", en: "I like to listen to music and ride my bike.", ko: "나는 음악 듣고 자전거 타는 걸 좋아해." },
        { speaker: "A", en: "Do you like sports, too?", ko: "운동도 좋아해?" },
        { speaker: "B", en: "Yes, I do. I play soccer every Saturday. How about you?", ko: "응, 좋아해. 매주 토요일에 축구를 해. 너는 어때?" },
        { speaker: "A", en: "I love watching movies and eating sweet bread.", ko: "나는 영화 보고 달콤한 빵 먹는 걸 정말 좋아해." },
        { speaker: "B", en: "Sounds fun! Let's watch a movie together someday.", ko: "재밌겠다! 언젠가 같이 영화 보자." }
      ],
      grammar: {
        overview: "2단계에서는 일반동사로 질문하는 핵심 패턴 'Do you ~?', 'Where do you ~?', 'What do you like to ~?'를 배웁니다.",
        items: [
          {
            en: "Do you like sports? — Yes, I do.",
            desc: "일반동사(like, live)로 물어볼 때는 맨 앞에 'Do'를 붙이고, 대답도 'Yes, I do.'로 합니다.",
            vocab: ["Do you ~? (~하니?)", "How about you? (너는 어때?)"]
          },
          {
            en: "What do you like to do?",
            desc: "'like to + 동사원형'은 '~하는 것을 좋아하다'라는 뜻으로 취미를 말할 때 가장 많이 쓰는 패턴입니다.",
            vocab: ["like to ~ (~하는 걸 좋아하다)", "someday (언젠가)"]
          }
        ]
      }
    },
    {
      id: "conv-step-3",
      step: 3,
      level: "중학 3단계 (A1)",
      goal: "Can I have ~? / How much ~?로 가게·카페에서 주문하기",
      title: "Ordering a Drink",
      subtitle: "카페에서 쉽고 자연스럽게 주문하기",
      completed: false,
      bookmarked: false,
      sentences: [
        { speaker: "A", en: "Hello! Welcome. What would you like today?", ko: "안녕하세요! 어서 오세요. 오늘 무엇으로 드릴까요?" },
        { speaker: "B", en: "Hi! Can I have one iced tea, please?", ko: "안녕하세요! 아이스티 한 잔 주실 수 있나요?" },
        { speaker: "A", en: "Sure! Small or large?", ko: "물론이죠! 스몰과 라지 중 어떤 걸로 드릴까요?" },
        { speaker: "B", en: "Large, please. And one chocolate cookie, too.", ko: "라지로 주세요. 그리고 초콜릿 쿠키도 하나 주세요." },
        { speaker: "A", en: "Okay. For here or to go?", ko: "알겠습니다. 여기서 드시나요, 가져가시나요?" },
        { speaker: "B", en: "To go, please. How much is it?", ko: "가져갈게요. 얼마인가요?" },
        { speaker: "A", en: "It is six dollars in total.", ko: "모두 합해서 6달러입니다." },
        { speaker: "B", en: "Here is my card. Thank you very much!", ko: "여기 카드 있습니다. 정말 감사합니다!" }
      ],
      grammar: {
        overview: "3단계에서는 해외여행이나 일상에서 바로 써먹을 수 있는 'Can I have ~?(~주시겠어요?)', 'How much is it?(얼마예요?)', 'Here is ~(여기 있어요)'를 배웁니다.",
        items: [
          {
            en: "Can I have one iced tea, please?",
            desc: "'Can I have + 물건, please?'는 식당·카페 어디서나 통하는 가장 쉽고 정중한 만능 주문 표현입니다.",
            vocab: ["Can I have ~? (~주시겠어요?)", "in total (합해서)"]
          },
          {
            en: "For here or to go? / How much is it?",
            desc: "'매장에서(For here)' vs '포장(to go)'과 가격을 묻는 'How much is it?'은 통째로 외워두면 바로 쓸 수 있습니다.",
            vocab: ["for here (매장에서)", "to go (포장해서)"]
          }
        ]
      }
    }
  ]
};
