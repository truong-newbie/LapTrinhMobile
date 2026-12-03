import type { RoleplayDifficulty, ShadowingDifficulty, VocabularyExample } from '@/types';

export interface SeedVocabulary {
  id: string;
  word: string;
  phonetic: string;
  partOfSpeech: string;
  meaningVi: string;
  meaningEn: string;
  synonyms: string[];
  antonyms: string[];
  examples: VocabularyExample[];
}

export const DEMO_USER = {
  id: 'user-demo-1',
  email: 'demo@vocabverse.local',
  password: 'password123',
  fullName: 'Demo Learner',
};

export const SEED_PUBLIC_COLLECTIONS = [
  {
    id: 'col-pub-ielts',
    ownerId: 'system-seed',
    title: 'IELTS Essential Vocabulary',
    description: 'Từ vựng học thuật trọng tâm thường gặp trong IELTS Reading & Writing.',
    visibility: 'PUBLIC' as const,
    featured: true,
    words: [
      {
        id: 'voc-ielts-1',
        word: 'ubiquitous',
        phonetic: '/juːˈbɪk.wɪ.təs/',
        partOfSpeech: 'adjective',
        meaningVi: 'có mặt ở khắp mọi nơi, phổ biến',
        meaningEn: 'present, appearing, or found everywhere',
        synonyms: ['omnipresent', 'pervasive', 'universal'],
        antonyms: ['rare', 'scarce'],
        examples: [
          {
            en: 'Smartphones have become ubiquitous in modern daily life.',
            vi: 'Điện thoại thông minh đã trở nên phổ biến ở khắp mọi nơi trong đời sống hiện đại.',
          },
        ],
      },
      {
        id: 'voc-ielts-2',
        word: 'mitigate',
        phonetic: '/ˈmɪt.ɪ.ɡeɪt/',
        partOfSpeech: 'verb',
        meaningVi: 'làm dịu bớt, giảm nhẹ',
        meaningEn: 'make less severe, serious, or painful',
        synonyms: ['alleviate', 'reduce', 'ease'],
        antonyms: ['aggravate', 'intensify'],
        examples: [
          {
            en: 'Governments must act quickly to mitigate climate change.',
            vi: 'Chính phủ cần hành động nhanh để giảm nhẹ biến đổi khí hậu.',
          },
        ],
      },
      {
        id: 'voc-ielts-3',
        word: 'resilient',
        phonetic: '/rɪˈzɪl.jənt/',
        partOfSpeech: 'adjective',
        meaningVi: 'kiên cường, nhanh phục hồi',
        meaningEn: 'able to withstand or recover quickly from difficult conditions',
        synonyms: ['tough', 'adaptable', 'strong'],
        antonyms: ['fragile', 'vulnerable'],
        examples: [
          {
            en: 'Local businesses proved remarkably resilient after the crisis.',
            vi: 'Các doanh nghiệp địa phương tỏ ra phục hồi rất nhanh sau khủng hoảng.',
          },
        ],
      },
      {
        id: 'voc-ielts-4',
        word: 'pragmatic',
        phonetic: '/præɡˈmæt.ɪk/',
        partOfSpeech: 'adjective',
        meaningVi: 'thực tế, thực dụng',
        meaningEn: 'dealing with things sensibly and realistically',
        synonyms: ['practical', 'realistic', 'sensible'],
        antonyms: ['idealistic', 'impractical'],
        examples: [
          {
            en: 'We need a pragmatic approach to solve this engineering problem.',
            vi: 'Chúng ta cần một hướng tiếp cận thực tế để giải quyết bài toán kỹ thuật này.',
          },
        ],
      },
      {
        id: 'voc-ielts-5',
        word: 'proliferate',
        phonetic: '/prəˈlɪf.ə.reɪt/',
        partOfSpeech: 'verb',
        meaningVi: 'sinh sôi, tăng nhanh về số lượng',
        meaningEn: 'increase rapidly in numbers; multiply',
        synonyms: ['multiply', 'expand', 'escalate'],
        antonyms: ['dwindle', 'decline'],
        examples: [
          {
            en: 'Online learning platforms have proliferated over the last decade.',
            vi: 'Các nền tảng học trực tuyến đã phát triển nhanh chóng trong thập kỷ qua.',
          },
        ],
      },
      {
        id: 'voc-ielts-6',
        word: 'ambiguous',
        phonetic: '/æmˈbɪɡ.ju.əs/',
        partOfSpeech: 'adjective',
        meaningVi: 'mơ hồ, có nhiều cách hiểu',
        meaningEn: 'open to more than one interpretation; not having one obvious meaning',
        synonyms: ['vague', 'unclear', 'equivocal'],
        antonyms: ['clear', 'explicit', 'unambiguous'],
        examples: [
          {
            en: 'The wording of the contract was deliberately ambiguous.',
            vi: 'Câu chữ trong hợp đồng đã được viết một cách mơ hồ có chủ đích.',
          },
        ],
      },
    ] as SeedVocabulary[],
  },
  {
    id: 'col-pub-daily',
    ownerId: 'system-seed',
    title: 'Daily English Communication',
    description: 'Các từ và cụm từ thông dụng nhất trong giao tiếp hằng ngày.',
    visibility: 'PUBLIC' as const,
    featured: true,
    words: [
      {
        id: 'voc-daily-1',
        word: 'accomplish',
        phonetic: '/əˈkʌm.plɪʃ/',
        partOfSpeech: 'verb',
        meaningVi: 'hoàn thành, đạt được',
        meaningEn: 'achieve or complete successfully',
        synonyms: ['achieve', 'fulfill', 'complete'],
        antonyms: ['fail', 'abandon'],
        examples: [
          {
            en: 'She accomplished all her goals before the end of the year.',
            vi: 'Cô ấy đã hoàn thành mọi mục tiêu trước cuối năm.',
          },
        ],
      },
      {
        id: 'voc-daily-2',
        word: 'enthusiastic',
        phonetic: '/ɪnˌθjuː.ziˈæs.tɪk/',
        partOfSpeech: 'adjective',
        meaningVi: 'nhiệt tình, hào hứng',
        meaningEn: 'having or showing intense and eager enjoyment or interest',
        synonyms: ['eager', 'keen', 'passionate'],
        antonyms: ['apathetic', 'indifferent'],
        examples: [
          {
            en: 'The team is enthusiastic about launching the new mobile app.',
            vi: 'Cả nhóm rất hào hứng về việc ra mắt ứng dụng di động mới.',
          },
        ],
      },
      {
        id: 'voc-daily-3',
        word: 'hesitate',
        phonetic: '/ˈhez.ɪ.teɪt/',
        partOfSpeech: 'verb',
        meaningVi: 'do dự, ngập ngừng',
        meaningEn: 'pause before saying or doing something through uncertainty',
        synonyms: ['pause', 'waver', 'falter'],
        antonyms: ['decide', 'proceed'],
        examples: [
          {
            en: 'Do not hesitate to ask if you have any questions.',
            vi: 'Đừng ngần ngại hỏi nếu bạn có bất kỳ thắc mắc nào.',
          },
        ],
      },
      {
        id: 'voc-daily-4',
        word: 'reliable',
        phonetic: '/rɪˈlaɪ.ə.bəl/',
        partOfSpeech: 'adjective',
        meaningVi: 'đáng tin cậy',
        meaningEn: 'consistently good in quality or performance; able to be trusted',
        synonyms: ['dependable', 'trustworthy', 'steady'],
        antonyms: ['unreliable', 'untrustworthy'],
        examples: [
          {
            en: 'Local SQLite storage makes the app reliable even without internet.',
            vi: 'Lưu trữ SQLite cục bộ giúp ứng dụng đáng tin cậy ngay cả khi không có mạng.',
          },
        ],
      },
      {
        id: 'voc-daily-5',
        word: 'convenient',
        phonetic: '/kənˈviː.ni.ənt/',
        partOfSpeech: 'adjective',
        meaningVi: 'tiện lợi, thuận tiện',
        meaningEn: 'fitting in well with a person needs, activities, and plans',
        synonyms: ['handy', 'accessible', 'suitable'],
        antonyms: ['inconvenient', 'awkward'],
        examples: [
          {
            en: 'Reviewing flashcards on the bus is very convenient.',
            vi: 'Ôn tập flashcard trên xe buýt rất tiện lợi.',
          },
        ],
      },
    ] as SeedVocabulary[],
  },
];

export const SEED_DEMO_COLLECTION = {
  id: 'col-demo-basic',
  ownerId: DEMO_USER.id,
  title: 'Từ vựng cơ bản',
  description: 'Bộ từ vựng khởi đầu dành cho ôn tập Flashcard, Quiz và Typing.',
  visibility: 'PRIVATE' as const,
  featured: false,
  words: [
    {
      id: 'voc-demo-1',
      word: 'persistence',
      phonetic: '/pəˈsɪs.təns/',
      partOfSpeech: 'noun',
      meaningVi: 'sự kiên trì, bền bỉ',
      meaningEn: 'firm or obstinate continuance in a course of action',
      synonyms: ['perseverance', 'determination', 'tenacity'],
      antonyms: ['laziness', 'surrender'],
      examples: [
        {
          en: 'Learning a language requires daily persistence.',
          vi: 'Học một ngôn ngữ đòi hỏi sự kiên trì mỗi ngày.',
        },
      ],
    },
    {
      id: 'voc-demo-2',
      word: 'fluency',
      phonetic: '/ˈfluː.ən.si/',
      partOfSpeech: 'noun',
      meaningVi: 'sự trôi chảy, lưu loát',
      meaningEn: 'the quality or condition of being fluent',
      synonyms: ['eloquence', 'articulateness'],
      antonyms: ['hesitation'],
      examples: [
        {
          en: 'Speaking every day improves your English fluency.',
          vi: 'Nói mỗi ngày giúp cải thiện sự lưu loát tiếng Anh của bạn.',
        },
      ],
    },
    {
      id: 'voc-demo-3',
      word: 'comprehend',
      phonetic: '/ˌkɒm.prɪˈhend/',
      partOfSpeech: 'verb',
      meaningVi: 'hiểu thấu, lĩnh hội',
      meaningEn: 'grasp mentally; understand',
      synonyms: ['understand', 'grasp', 'perceive'],
      antonyms: ['misunderstand', 'ignore'],
      examples: [
        {
          en: 'It took a moment to comprehend the whole article.',
          vi: 'Mất một lúc để hiểu thấu toàn bộ bài viết.',
        },
      ],
    },
    {
      id: 'voc-demo-4',
      word: 'efficient',
      phonetic: '/ɪˈfɪʃ.ənt/',
      partOfSpeech: 'adjective',
      meaningVi: 'hiệu quả, năng suất cao',
      meaningEn: 'achieving maximum productivity with minimum wasted effort',
      synonyms: ['effective', 'productive', 'capable'],
      antonyms: ['inefficient', 'wasteful'],
      examples: [
        {
          en: 'Spaced repetition is an efficient way to remember vocabulary.',
          vi: 'Lặp lại ngắt quãng là cách hiệu quả để ghi nhớ từ vựng.',
        },
      ],
    },
    {
      id: 'voc-demo-5',
      word: 'collaborate',
      phonetic: '/kəˈlæb.ə.reɪt/',
      partOfSpeech: 'verb',
      meaningVi: 'hợp tác, cộng tác',
      meaningEn: 'work jointly on an activity or project',
      synonyms: ['cooperate', 'partner', 'team up'],
      antonyms: ['compete', 'oppose'],
      examples: [
        {
          en: 'Developers and designers collaborate closely on mobile apps.',
          vi: 'Lập trình viên và nhà thiết kế hợp tác chặt chẽ khi làm ứng dụng di động.',
        },
      ],
    },
    {
      id: 'voc-demo-6',
      word: 'innovative',
      phonetic: '/ˈɪn.ə.və.tɪv/',
      partOfSpeech: 'adjective',
      meaningVi: 'đổi mới, sáng tạo',
      meaningEn: 'featuring new methods; advanced and original',
      synonyms: ['creative', 'original', 'inventive'],
      antonyms: ['conventional', 'traditional'],
      examples: [
        {
          en: 'They built an innovative study tool for students.',
          vi: 'Họ đã xây dựng một công cụ học tập sáng tạo cho sinh viên.',
        },
      ],
    },
  ] as SeedVocabulary[],
};

export const SEED_ROLEPLAY_SCENARIOS: Array<{
  id: string;
  title: string;
  description: string;
  difficulty: RoleplayDifficulty;
  aiPersona: string;
  suggestedOpener: string;
  estimatedTurns: number;
  tags: string[];
}> = [
  {
    id: 'rp-coffee-shop',
    title: 'Gọi đồ uống ở quán cà phê',
    description: 'Luyện tập gọi món, chọn kích cỡ, đường/đá và thanh toán tại quầy.',
    difficulty: 'EASY',
    aiPersona: 'Nhân viên pha chế thân thiện tại quán cà phê',
    suggestedOpener: 'Hi! Could I get an iced latte with oat milk, please?',
    estimatedTurns: 5,
    tags: ['daily', 'ordering', 'coffee'],
  },
  {
    id: 'rp-job-interview',
    title: 'Phỏng vấn vị trí Mobile Developer',
    description: 'Trả lời câu hỏi về kinh nghiệm React Native, SQLite và xử lý sự cố.',
    difficulty: 'MEDIUM',
    aiPersona: 'Trưởng nhóm kỹ thuật đang phỏng vấn ứng viên',
    suggestedOpener: 'Hello! Thanks for inviting me to the interview today.',
    estimatedTurns: 6,
    tags: ['career', 'tech', 'interview'],
  },
  {
    id: 'rp-airport-checkin',
    title: 'Làm thủ tục tại sân bay',
    description: 'Giao tiếp với nhân viên mặt đất về hành lý, chọn chỗ ngồi và cổng lên máy bay.',
    difficulty: 'EASY',
    aiPersona: 'Nhân viên làm thủ tục check-in tại sân bay',
    suggestedOpener: 'Good morning! Here is my passport and booking reference.',
    estimatedTurns: 5,
    tags: ['travel', 'airport'],
  },
];

export const SEED_SHADOWING_LESSONS: Array<{
  id: string;
  title: string;
  description: string;
  difficulty: ShadowingDifficulty;
  referenceAudioUrl: string;
  referenceTranscript: string;
  durationSeconds: number;
  tags: string[];
}> = [
  {
    id: 'sh-morning-greeting',
    title: 'Daily Standup Update',
    description: 'Báo cáo tiến độ công việc ngắn gọn trong buổi họp sáng.',
    difficulty: 'BEGINNER',
    referenceAudioUrl: 'offline://shadowing/standup',
    referenceTranscript:
      'Yesterday I finished the local SQLite database schema, and today I am testing the flashcard review flow.',
    durationSeconds: 12,
    tags: ['work', 'tech'],
  },
  {
    id: 'sh-coffee-order',
    title: 'Ordering at a Cafe',
    description: 'Câu nói tự nhiên khi gọi đồ uống và hỏi mật khẩu Wi-Fi.',
    difficulty: 'BEGINNER',
    referenceAudioUrl: 'offline://shadowing/cafe',
    referenceTranscript:
      'Excuse me, could I have a medium Americano to go, and what is the Wi-Fi password here?',
    durationSeconds: 10,
    tags: ['daily', 'travel'],
  },
  {
    id: 'sh-presentation',
    title: 'Presenting a New Idea',
    description: 'Trình bày ý tưởng rõ ràng với ngữ điệu nhấn nhá chuyên nghiệp.',
    difficulty: 'INTERMEDIATE',
    referenceAudioUrl: 'offline://shadowing/presentation',
    referenceTranscript:
      'Our key priority this quarter is improving retention through consistent spaced repetition and interactive practice.',
    durationSeconds: 14,
    tags: ['business', 'ielts'],
  },
];

export const OFFLINE_DICTIONARY_ENTRIES: SeedVocabulary[] = [
  ...SEED_PUBLIC_COLLECTIONS.flatMap(c => c.words),
  ...SEED_DEMO_COLLECTION.words,
  {
    id: 'dict-apple',
    word: 'apple',
    phonetic: '/ˈæp.əl/',
    partOfSpeech: 'noun',
    meaningVi: 'quả táo',
    meaningEn: 'the round fruit of a tree of the rose family',
    synonyms: ['pome'],
    antonyms: [],
    examples: [{ en: 'An apple a day keeps the doctor away.', vi: 'Mỗi ngày một quả táo giúp bạn khỏe mạnh.' }],
  },
  {
    id: 'dict-hello',
    word: 'hello',
    phonetic: '/həˈloʊ/',
    partOfSpeech: 'exclamation',
    meaningVi: 'xin chào',
    meaningEn: 'used as a greeting or to begin a phone conversation',
    synonyms: ['hi', 'greetings'],
    antonyms: ['goodbye'],
    examples: [{ en: 'Hello! Nice to meet you.', vi: 'Xin chào! Rất vui được gặp bạn.' }],
  },
  {
    id: 'dict-learn',
    word: 'learn',
    phonetic: '/lɜːrn/',
    partOfSpeech: 'verb',
    meaningVi: 'học, tiếp thu kiến thức',
    meaningEn: 'gain or acquire knowledge of or skill in something by study or experience',
    synonyms: ['study', 'acquire', 'master'],
    antonyms: ['forget', 'ignore'],
    examples: [{ en: 'Children learn new words remarkably fast.', vi: 'Trẻ em học từ mới nhanh đến kinh ngạc.' }],
  },
];
