// 초기 기본 제공 지문 (영어일기 2편 + 일상회화 2편)
// API 키를 등록하면 '학습 완료 & 다음 단계 생성'으로 Step 3, 4, 5... 무한 자동 생성됩니다.

window.INITIAL_LESSONS = {
  diary: [
    {
      id: "diary-0",
      step: 0,
      level: "중학 기초 A1",
      title: "My Happy Sunday",
      subtitle: "나의 즐거운 일요일 (중학 기초)",
      completed: false,
      bookmarked: false,
      sentences: [
        {
          en: "Today is Sunday, and the weather is very sunny and warm.",
          ko: "오늘은 일요일이고, 날씨가 아주 화창하고 따뜻하다."
        },
        {
          en: "I got up at eight o'clock and ate eggs and toast for breakfast.",
          ko: "나는 8시에 일어나서 아침으로 달걀과 토스트를 먹었다."
        },
        {
          en: "After breakfast, I cleaned my room and watered the small plants.",
          ko: "아침 식사 후에 나는 내 방을 청소하고 작은 화분들에 물을 주었다."
        },
        {
          en: "In the afternoon, I went to the park with my best friend Minji.",
          ko: "오후에 나는 가장 친한 친구 민지와 함께 공원에 갔다."
        },
        {
          en: "We rode bikes near the river and drank cold orange juice.",
          ko: "우리는 강 근처에서 자전거를 탔고 시원한 오렌지 주스를 마셨다."
        },
        {
          en: "We talked a lot about our favorite movies and funny school stories.",
          ko: "우리는 우리가 좋아하는 영화와 재미있는 학교 이야기에 대해 많이 나누었다."
        },
        {
          en: "I came back home at six and had delicious noodles with my family.",
          ko: "나는 6시에 집에 돌아와서 가족들과 맛있는 국수를 먹었다."
        },
        {
          en: "It was a very simple day, but I feel really happy right now.",
          ko: "아주 소박한 하루였지만, 나는 지금 정말 행복하다."
        }
      ],
      grammar: {
        overview: "중학교 1~2학년 필수 기초 시제인 일반동사 과거형(got up, ate, went, rode, drank)과 be동사(is, was)를 자연스럽게 익히는 일기입니다.",
        items: [
          {
            en: "got up / ate / went / rode / drank",
            desc: "불규칙 과거동사 5종(get→got, eat→ate, go→went, ride→rode, drink→drank)은 영어일기에서 매일 쓰이는 핵심 단어입니다.",
            vocab: ["get up (일어나다)", "ride a bike (자전거를 타다)"]
          },
          {
            en: "ate eggs and toast for breakfast",
            desc: "'아침/점심/저녁으로 ~을 먹다'라고 할 때 전치사 'for'를 써서 'for breakfast / for lunch / for dinner'로 표현합니다.",
            vocab: ["for breakfast (아침으로)", "clean my room (방 청소하다)"]
          },
          {
            en: "talked a lot about ~",
            desc: "'~에 대해 많이 이야기하다'는 'talk a lot about + 명사' 형태로 쓰면 아주 자연스럽습니다.",
            vocab: ["a lot (많이)", "right now (지금 당장)"]
          }
        ]
      }
    },
    {
      id: "diary-1",
      step: 1,
      level: "초급 A2",
      title: "A Quiet Morning Coffee",
      subtitle: "조용한 아침 커피 한 잔",
      completed: false,
      bookmarked: false,
      sentences: [
        {
          en: "I woke up a little earlier than usual this morning, even before my alarm went off.",
          ko: "오늘 아침에는 알람이 울리기도 전에 평소보다 조금 일찍 눈을 떴다."
        },
        {
          en: "The house was completely quiet, and soft sunlight was coming through the kitchen window.",
          ko: "집 안은 완전히 조용했고, 부드러운 햇살이 부엌 창문으로 들어오고 있었다."
        },
        {
          en: "I decided to brew a fresh cup of coffee instead of checking my phone right away.",
          ko: "나는 곧바로 휴대폰을 확인하는 대신 신선한 커피를 한 잔 내리기로 마음먹었다."
        },
        {
          en: "While waiting for the water to boil, I stretched my arms and took a few deep breaths.",
          ko: "물이 끓기를 기다리는 동안 팔을 쭉 뻗고 몇 번 깊게 숨을 들이마셨다."
        },
        {
          en: "The warm smell of coffee slowly filled the room and made me feel calm and refreshed.",
          ko: "따뜻한 커피 향이 서서히 방 안을 채웠고, 나를 차분하고 상쾌하게 만들어 주었다."
        },
        {
          en: "I sat by the table for ten minutes and wrote down three simple goals for today.",
          ko: "나는 10분 동안 식탁에 앉아 오늘의 간단한 목표 세 가지를 적어 보았다."
        },
        {
          en: "Starting the day without rushing gave me a lot more energy than I expected.",
          ko: "서두르지 않고 하루를 시작하니 생각했던 것보다 훨씬 더 많은 에너지가 생겼다."
        },
        {
          en: "I hope I can keep this peaceful morning habit for the rest of the week.",
          ko: "이번 주 남은 날들에도 이 평화로운 아침 습관을 계속 유지할 수 있기를 바란다."
        }
      ],
      grammar: {
        overview: "과거 시제(woke up, decided, sat)를 중심으로 하루의 일과를 자연스럽게 서술하는 일기 패턴입니다. 비교급(earlier than)과 동명사 주어(Starting the day...) 표현이 핵심입니다.",
        items: [
          {
            en: "a little earlier than usual / went off",
            desc: "비교급 수식 'a little + 비교급'으로 '조금 더 일찍'을 표현합니다. 'go off'는 알람이 울리다는 필수 구동사입니다.",
            vocab: ["go off (알람이 울리다)", "than usual (평소보다)"]
          },
          {
            en: "instead of checking my phone",
            desc: "'instead of + 동명사(-ing)'는 '~하는 대신에'라는 뜻으로, 전치사 of 뒤에는 반드시 동사원형이 아닌 -ing 형태가 옵니다.",
            vocab: ["instead of -ing (~대신에)", "right away (곧바로)"]
          },
          {
            en: "made me feel calm and refreshed",
            desc: "사역동사 'make + 목적어 + 동사원형(feel)' 구문입니다. 감정을 느낄 때는 과거분사 refreshed를 사용합니다.",
            vocab: ["make O V (O가 V하게 만들다)", "refreshed (상쾌해진)"]
          },
          {
            en: "Starting the day without rushing gave me...",
            desc: "동명사구(Starting...) 전체가 문장의 주어 역할을 합니다. 'without + -ing'는 '~하지 않고'라는 의미입니다.",
            vocab: ["without rushing (서두르지 않고)", "keep a habit (습관을 유지하다)"]
          }
        ]
      }
    },
    {
      id: "diary-2",
      step: 2,
      level: "초급 A2",
      title: "An Evening Walk After Rain",
      subtitle: "비 온 뒤 저녁 산책",
      completed: false,
      bookmarked: false,
      sentences: [
        {
          en: "It rained on and off all afternoon, so I stayed indoors and finished my work.",
          ko: "오후 내내 비가 오락가락해서 나는 실내에 머물며 일을 마쳤다."
        },
        {
          en: "Around six o'clock, the clouds finally cleared up and the air felt cool and clean.",
          ko: "여섯 시쯤 되자 마침내 구름이 걷혔고 공기가 시원하고 깨끗하게 느껴졌다."
        },
        {
          en: "I put on my light jacket and went out for a short walk around the neighborhood park.",
          ko: "나는 가벼운 재킷을 걸치고 동네 공원 주변으로 짧은 산책을 나갔다."
        },
        {
          en: "The wet pavement reflected the orange sunset, which looked like a beautiful painting.",
          ko: "젖은 포장도로가 주황빛 노을을 비추고 있었는데, 마치 아름다운 그림 같았다."
        },
        {
          en: "A few people were walking their dogs, and everyone seemed relaxed after the rain.",
          ko: "몇몇 사람들이 강아지를 산책시키고 있었고, 비가 그친 뒤 모두가 편안해 보였다."
        },
        {
          en: "Walking for twenty minutes helped clear my mind from all the small worries of the day.",
          ko: "20분 동안 걷는 것은 하루 동안 쌓인 사소한 걱정들을 머릿속에서 비우는 데 도움이 되었다."
        },
        {
          en: "On my way back home, I stopped by a small bakery and bought a warm loaf of bread.",
          ko: "집으로 돌아오는 길에 작은 빵집에 들러 따뜻한 식빵 한 덩이를 샀다."
        },
        {
          en: "Sometimes a simple walk is all we need to turn an ordinary day into a good memory.",
          ko: "때로는 평범한 하루를 좋은 추억으로 바꾸는 데 필요한 건 그저 가벼운 산책뿐이다."
        }
      ],
      grammar: null
    }
  ],
  conversation: [
    {
      id: "conv-0",
      step: 0,
      level: "중학 기초 A1",
      title: "Meeting a New Friend",
      subtitle: "새 친구와 반갑게 인사하기 (중학 기초)",
      completed: false,
      bookmarked: false,
      sentences: [
        {
          speaker: "A",
          en: "Hi! My name is Sora. Are you new in this English class?",
          ko: "안녕! 내 이름은 소라야. 이 영어 수업에 새로 왔니?"
        },
        {
          speaker: "B",
          en: "Hello, Sora! Yes, I am. My name is Tom. Nice to meet you.",
          ko: "안녕, 소라! 응, 맞아. 내 이름은 톰이야. 만나서 반가워."
        },
        {
          speaker: "A",
          en: "Nice to meet you, too, Tom. Where do you live around here?",
          ko: "나도 만나서 반가워, 톰. 이 근처 어디에 살아?"
        },
        {
          speaker: "B",
          en: "I live near the subway station. It takes only ten minutes on foot.",
          ko: "지하철역 근처에 살아. 걸어서 딱 10분 걸려."
        },
        {
          speaker: "A",
          en: "Oh, that is very close! What do you like to do in your free time?",
          ko: "오, 정말 가깝네! 쉬는 시간에는 뭐 하는 걸 좋아해?"
        },
        {
          speaker: "B",
          en: "I like to listen to music and play soccer with my friends. How about you?",
          ko: "나는 음악 듣고 친구들이랑 축구하는 걸 좋아해. 너는 어때?"
        },
        {
          speaker: "A",
          en: "I love watching movies and eating sweet bread at small cafes.",
          ko: "나는 영화 보고 작은 카페에서 달콤한 빵 먹는 걸 정말 좋아해."
        },
        {
          speaker: "B",
          en: "That sounds great! Let's study hard together and have fun this semester.",
          ko: "정말 좋다! 이번 학기에 같이 열심히 공부하고 즐겁게 보내자."
        }
      ],
      grammar: {
        overview: "중학교 기초 회화의 핵심인 be동사 의문문(Are you ~?), 일반동사 의문문(Where do you ~?, What do you like to ~?), 그리고 제안 표현(Let's ~)을 익힙니다.",
        items: [
          {
            en: "Where do you live? / What do you like to do?",
            desc: "일반동사(live, like)로 질문할 때는 주어(you) 앞에 'do'를 붙입니다. 'like to + 동사원형'은 '~하는 것을 좋아하다'라는 뜻입니다.",
            vocab: ["in your free time (여가 시간에)", "around here (이 근처에)"]
          },
          {
            en: "It takes only ten minutes on foot.",
            desc: "시간이 걸린다고 말할 때 'It takes + 시간' 패턴을 씁니다. '걸어서'는 'on foot'으로 외워두면 편리합니다.",
            vocab: ["It takes ~ (~가 걸리다)", "on foot (걸어서)"]
          },
          {
            en: "Let's study hard together",
            desc: "'Let's + 동사원형'은 '같이 ~하자!'라고 제안할 때 쓰는 가장 기본적인 회화 표현입니다.",
            vocab: ["Let's ~ (~하자)", "How about you? (너는 어때?)"]
          }
        ]
      }
    },
    {
      id: "conv-1",
      step: 1,
      level: "초급 A2",
      title: "Ordering at a Neighborhood Cafe",
      subtitle: "동네 카페에서 주문하고 자리 잡기",
      completed: false,
      bookmarked: false,
      sentences: [
        {
          speaker: "A",
          en: "Good afternoon! Welcome to Sunny Cafe. What can I get started for you today?",
          ko: "안녕하세요! 써니 카페에 오신 것을 환영합니다. 오늘 무엇으로 주문 도와드릴까요?"
        },
        {
          speaker: "B",
          en: "Hi there. I'd like an iced Americano, please. Could you make it with less ice?",
          ko: "안녕하세요. 아이스 아메리카노 한 잔 주세요. 얼음은 조금 적게 넣어주실 수 있나요?"
        },
        {
          speaker: "A",
          en: "Of course, no problem. Would you like a medium or a large size?",
          ko: "물론이죠, 문제없습니다. 미디엄과 라지 중 어떤 사이즈로 드릴까요?"
        },
        {
          speaker: "B",
          en: "A large one, please. Also, do you happen to have any freshly baked croissants left?",
          ko: "라지로 주세요. 그리고 혹시 갓 구운 크루아상이 남아 있나요?"
        },
        {
          speaker: "A",
          en: "You're in luck! We just took a new tray out of the oven five minutes ago.",
          ko: "운이 좋으시네요! 방금 5분 전에 오븐에서 새 판을 꺼냈어요."
        },
        {
          speaker: "B",
          en: "That sounds amazing. I'll take one croissant as well. Is it okay if I sit by the window?",
          ko: "정말 좋네요. 크루아상도 하나 같이 주세요. 창가 자리에 앉아도 괜찮을까요?"
        },
        {
          speaker: "A",
          en: "Sure, feel free to sit anywhere you like. Will this be for here or to go?",
          ko: "네, 원하시는 곳 어디든 편하게 앉으세요. 매장에서 드시나요, 포장해 가시나요?"
        },
        {
          speaker: "B",
          en: "For here, please. I'm going to read for a little while. Here is my card.",
          ko: "매장에서 먹을게요. 잠시 책 좀 읽으려고요. 여기 카드 있습니다."
        }
      ],
      grammar: {
        overview: "카페·식당에서 공손하게 요청할 때 쓰는 'I'd like...', 'Could you...', 'Do you happen to...' 3대 핵심 회화 패턴이 담겨 있습니다.",
        items: [
          {
            en: "I'd like ~ / Could you make it with less ice?",
            desc: "'I want'보다 훨씬 정중한 주문 표현이 'I'd like(= I would like)'입니다. 'less + 불가산명사(ice)'로 '덜'을 표현합니다.",
            vocab: ["I'd like (~을 원합니다)", "less ice (얼음 적게)"]
          },
          {
            en: "do you happen to have ~?",
            desc: "'혹시 ~이 있으신가요?'라고 부드럽게 물어볼 때 쓰는 아주 자연스러운 원어민 관용 패턴입니다.",
            vocab: ["happen to (혹시 ~하다)", "freshly baked (갓 구운)"]
          },
          {
            en: "feel free to sit anywhere you like",
            desc: "'feel free to + 동사원형'은 '부담 갖지 말고 편하게 ~하세요'라는 뜻으로 일상에서 매우 자주 쓰입니다.",
            vocab: ["feel free to (편하게 ~하다)", "for here or to go (매장/포장)"]
          }
        ]
      }
    },
    {
      id: "conv-2",
      step: 2,
      level: "초급 A2",
      title: "Making Weekend Plans with a Friend",
      subtitle: "친구와 주말 약속 잡기",
      completed: false,
      bookmarked: false,
      sentences: [
        {
          speaker: "A",
          en: "Hey, do you have any plans for this Saturday? The weather is supposed to be really nice.",
          ko: "야, 이번 주 토요일에 계획 있어? 날씨가 정말 좋을 거래."
        },
        {
          speaker: "B",
          en: "Nothing special yet. I was just thinking about catching up on some sleep. Why do you ask?",
          ko: "아직 특별한 건 없어. 그냥 밀린 잠이나 좀 잘까 생각 중이었어. 왜 물어봐?"
        },
        {
          speaker: "A",
          en: "There is a new outdoor market near the river, and I heard the street food there is great.",
          ko: "강 근처에 새로운 야외 마켓이 열렸는데, 거기 길거리 음식이 엄청 맛있대."
        },
        {
          speaker: "B",
          en: "Oh, that actually sounds really fun! What time were you thinking of heading over?",
          ko: "오, 그거 진짜 재밌겠다! 몇 시쯤 갈 생각이었어?"
        },
        {
          speaker: "A",
          en: "How about meeting around eleven so we can beat the lunch crowd?",
          ko: "점심 인파를 피할 수 있게 11시쯤 만나는 건 어때?"
        },
        {
          speaker: "B",
          en: "Eleven works perfectly for me. Should we take the subway or drive there?",
          ko: "11시 나한테 딱 좋아. 지하철 타고 갈까, 아니면 차 몰고 갈까?"
        },
        {
          speaker: "A",
          en: "Let's take the subway. Parking around the river is usually a nightmare on weekends.",
          ko: "지하철 타자. 주말에 강 근처 주차는 보통 완전 악몽이거든."
        },
        {
          speaker: "B",
          en: "Good call. I'll text you on Friday night to double-check the exit number.",
          ko: "좋은 생각이야. 출구 번호 다시 확인하려고 금요일 밤에 문자할게."
        }
      ],
      grammar: null
    }
  ]
};
