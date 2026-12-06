// 중학생 첫 영어부터 계단식으로 올라가는 커리큘럼 로드맵 & Step 1~3 기본 지문

window.CURRICULUM_ROADMAP = {
  diary: [
    { step: 1, level: "중학 1단계 (A1)", goal: "be동사(am/is/are)로 오늘 날씨와 기분 쓰기", guide: "한 문장 5~8단어, be동사(am, is, are)와 아주 쉬운 형용사(happy, warm, sunny, good)만 사용" },
    { step: 2, level: "중학 2단계 (A1)", goal: "일반동사 현재형으로 매일의 하루 일과 쓰기", guide: "한 문장 6~10단어, 일반동사 현재형(wake up, eat, go, study, like)과 시간 표현(at 7, in the morning) 사용" },
    { step: 3, level: "중학 3단계 (A1)", goal: "일반동사 과거형으로 어제 있었던 일 쓰기", guide: "한 문장 8~12단어, 자주 쓰는 과거동사(got up, ate, went, saw, played, had) 사용" },
    { step: 4, level: "중학 4단계 (A1+)", goal: "조동사 can / want to / like to로 하고 싶은 일 쓰기", guide: "can, want to, like to, need to를 활용해 자신의 생각과 바람을 쉽게 표현" },
    { step: 5, level: "중학 5단계 (A1+)", goal: "현재진행형(be -ing)과 미래(will / be going to)로 계획 쓰기", guide: "지금 하고 있는 일과 내일/주말 계획을 will과 be going to로 자연스럽게 작성" },
    { step: 6, level: "초급 6단계 (A2)", goal: "접속사(because, when, so, before, after)로 문장 연결하기", guide: "두 개의 짧은 문장을 because, when, so 등으로 이어 자연스러운 일기 문장 구성" },
    { step: 7, level: "초급 7단계 (A2)", goal: "비교급(-er than)과 동명사(-ing) 표현 익히기", guide: "earlier than, better than 같은 비교 표현과 instead of -ing, without -ing 활용" },
    { step: 8, level: "초급 8단계 (A2+)", goal: "현재완료(have + p.p.)로 경험과 최근 변화 쓰기", guide: "I have tried, I have been, I have learned 등 현재완료 기본 패턴 적용" },
    { step: 9, level: "중급 9단계 (B1)", goal: "관계대명사(which, who, that)로 자세하게 묘사하기", guide: "명사를 뒤에서 꾸며주는 관계대명사와 원어민 일상 구동사 2~3개 포함" },
    { step: 10, level: "중급 10단계 (B1)", goal: "조동사 should / might / would로 생각과 다짐 쓰기", guide: "감정과 성찰이 담긴 자연스러운 성인·원어민 스타일 영어일기 작성" }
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
      goal: "be동사(am/is/are)로 오늘 날씨와 기분 쓰기",
      title: "My Sunny Morning",
      subtitle: "나의 화창한 아침 (첫 영어일기)",
      completed: false,
      bookmarked: false,
      sentences: [
        { en: "Today is Monday.", ko: "오늘은 월요일이다." },
        { en: "The morning sky is very blue.", ko: "아침 하늘이 아주 파랗다." },
        { en: "The air is cool and fresh.", ko: "공기가 시원하고 상쾌하다." },
        { en: "I am in my room now.", ko: "나는 지금 내 방에 있다." },
        { en: "My desk is clean and neat.", ko: "내 책상은 깨끗하고 정돈되어 있다." },
        { en: "My mom is in the kitchen.", ko: "엄마는 부엌에 계신다." },
        { en: "Breakfast is warm and sweet.", ko: "아침 식사가 따뜻하고 달콤하다." },
        { en: "I am ready for a good day!", ko: "나는 좋은 하루를 보낼 준비가 되었다!" }
      ],
      grammar: {
        overview: "영어의 가장 첫걸음인 be동사(am, is)를 사용해 '누구/무엇이 ~이다, ~에 있다'를 만드는 1단계 일기입니다. 모든 문장이 5~7단어로 아주 쉽습니다.",
        items: [
          {
            en: "I am ~ / Today is ~ / The sky is ~",
            desc: "주어가 I(나)일 때는 'am', 주어가 하나(Today, The sky, My mom)일 때는 'is'를 씁니다. '~이다' 또는 '~에 있다'라는 뜻입니다.",
            vocab: ["am (~이다/있다)", "is (~이다/있다)"]
          },
          {
            en: "in my room / in the kitchen",
            desc: "'~안에'라는 장소를 말할 때는 전치사 'in'을 붙입니다. 'be동사 + in + 장소'로 어디에 있는지 바로 말할 수 있어요.",
            vocab: ["in my room (내 방에)", "neat (단정한)"]
          },
          {
            en: "I am ready for a good day!",
            desc: "'be ready for ~'는 '~할 준비가 되다'라는 뜻으로, 매일 아침 일기 끝에 쓰기 아주 좋은 표현입니다.",
            vocab: ["be ready for (~할 준비가 되다)", "fresh (상쾌한)"]
          }
        ]
      }
    },
    {
      id: "diary-step-2",
      step: 2,
      level: "중학 2단계 (A1)",
      goal: "일반동사 현재형으로 매일의 하루 일과 쓰기",
      title: "My Daily Routine",
      subtitle: "매일 반복되는 나의 하루 일과",
      completed: false,
      bookmarked: false,
      sentences: [
        { en: "I wake up at seven every morning.", ko: "나는 매일 아침 7시에 일어난다." },
        { en: "First, I wash my face and drink warm water.", ko: "먼저, 나는 세수를 하고 따뜻한 물을 마신다." },
        { en: "Then I eat a simple breakfast at the table.", ko: "그런 다음 식탁에서 간단한 아침을 먹는다." },
        { en: "I leave home at eight and walk to the bus stop.", ko: "나는 8시에 집을 나서서 버스 정류장까지 걷는다." },
        { en: "On the bus, I listen to easy English stories.", ko: "버스 안에서 나는 쉬운 영어 이야기를 듣는다." },
        { en: "After lunch, I take a short walk outside.", ko: "점심 식사 후에 나는 밖에서 짧은 산책을 한다." },
        { en: "In the evening, I read a book and rest at home.", ko: "저녁에는 집에서 책을 읽고 휴식을 취한다." },
        { en: "I go to bed at eleven and sleep very well.", ko: "나는 11시에 잠자리에 들고 아주 잘 잔다." }
      ],
      grammar: {
        overview: "2단계에서는 매일 하는 행동을 나타내는 '일반동사 현재형(wake up, wash, eat, walk, read)'과 시간 표현(at 7, in the evening)을 배웁니다.",
        items: [
          {
            en: "I wake up / I wash / I eat / I walk",
            desc: "매일 반복하는 습관은 '주어(I) + 동사원형'으로 씁니다. be동사(am)를 같이 쓰지 않도록 주의하세요! (I am wake up ❌ → I wake up ⭕)",
            vocab: ["wake up (일어나다)", "every morning (매일 아침)"]
          },
          {
            en: "at seven / in the evening",
            desc: "정확한 시각 앞에는 'at(at seven, at eleven)', 아침·오후·저녁 앞에는 'in(in the morning, in the evening)'을 씁니다.",
            vocab: ["at seven (7시에)", "in the evening (저녁에)"]
          },
          {
            en: "listen to ~ / take a short walk / go to bed",
            desc: "영어에서 덩어리로 자주 쓰이는 기본 표현입니다. 'listen' 뒤에는 항상 'to'를 함께 씁니다.",
            vocab: ["listen to (~을 듣다)", "go to bed (잠자리에 들다)"]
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
