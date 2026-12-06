// 초기 기본 제공 지문 (영어일기 2편 + 일상회화 2편)
// API 키를 등록하면 '학습 완료 & 다음 단계 생성'으로 Step 3, 4, 5... 무한 자동 생성됩니다.

window.INITIAL_LESSONS = {
  diary: [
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
