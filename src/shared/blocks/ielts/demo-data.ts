export const SUPPORTED_LOCALES = ['zh', 'en'] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];
export type LocalizedText = Record<Locale, string>;

export const SCORE_DIMENSIONS = [
  'fluency',
  'lexical',
  'grammar',
  'pronunciation',
] as const;
export type ScoreDimension = (typeof SCORE_DIMENSIONS)[number];

export type QuestionCategory = 'person' | 'experience' | 'achievement';
export type MappingLevel = 'high' | 'adaptable' | 'low';
export type MappingDecision = 'suggested' | 'accepted' | 'rejected';
export type StoryStatus =
  | 'draft'
  | 'pending_confirmation'
  | 'confirmed'
  | 'updated';
export type StoryFactKey =
  | 'person'
  | 'setting'
  | 'challenge'
  | 'action'
  | 'result'
  | 'feeling';

export interface IeltsQuestion {
  id: string;
  part: 2;
  category: QuestionCategory;
  categoryLabel: LocalizedText;
  season: string;
  sourceLabel: LocalizedText;
  status: 'active' | 'inactive';
  title: LocalizedText;
  cuePoints: LocalizedText[];
  preparationSeconds: number;
  answerSeconds: number;
}

export interface CollectionPrompt {
  id: string;
  order: number;
  prompt: LocalizedText;
  factKeys: StoryFactKey[];
  optional?: boolean;
}

export interface StoryFact {
  key: StoryFactKey;
  label: LocalizedText;
  value: LocalizedText;
  sourceTurnIds: string[];
  provenance: 'sample-user-input' | 'user-edit';
  editedLocales?: Locale[];
}

export interface StoryOutlineItem {
  id: string;
  label: LocalizedText;
  text: LocalizedText;
  factKeys: StoryFactKey[];
}

export interface StoryKeySentence {
  id: string;
  text: LocalizedText;
  factKeys: StoryFactKey[];
}

export interface StoryQuestionMapping {
  questionId: string;
  level: MappingLevel;
  reason: LocalizedText;
  keep: LocalizedText;
  replace: LocalizedText;
  focus: LocalizedText;
  status: MappingDecision;
}

export interface StoryCard {
  id: string;
  version: number;
  isDemo: boolean;
  status: StoryStatus;
  title: LocalizedText;
  facts: StoryFact[];
  keywords: Record<Locale, string[]>;
  outline: StoryOutlineItem[];
  keySentences: StoryKeySentence[];
  mappings: StoryQuestionMapping[];
  confirmedAt: string | null;
}

export interface TranscriptSegment {
  id: string;
  text: string;
  startMs: number;
  endMs: number;
  confidence: number;
}

export interface DemoTranscript {
  id: string;
  round: 1 | 2;
  language: 'en';
  isSample: true;
  durationMs: number;
  text: string;
  segments: TranscriptSegment[];
  disclaimer: LocalizedText;
}

export interface ScoreEvidence {
  id: string;
  kind: 'issue' | 'strength';
  issueType: string;
  quote: string;
  segmentId: string;
  startMs: number;
  endMs: number;
  explanation: LocalizedText;
}

export interface DimensionAssessment {
  dimension: ScoreDimension;
  label: LocalizedText;
  score: number;
  reason: LocalizedText;
  nextBandAdvice: LocalizedText[];
  evidence: ScoreEvidence[];
}

export interface DemoScoreReport {
  id: string;
  round: 1 | 2;
  mode: 'demo';
  status: 'complete';
  sampleTranscriptId: string;
  isIndependentOfUserRecording: true;
  disclaimer: LocalizedText;
  targetBand: number;
  overallScore: number | null;
  dimensions: Record<ScoreDimension, DimensionAssessment>;
}

export const COLLECTION_PROMPTS: CollectionPrompt[] = [
  {
    id: 'collection-person',
    order: 1,
    prompt: {
      zh: '先说说故事中的人物是谁，以及你们是什么关系。',
      en: 'Who is the main person in this story, and how do you know them?',
    },
    factKeys: ['person'],
  },
  {
    id: 'collection-setting',
    order: 2,
    prompt: {
      zh: '这件事发生在什么时候、什么地方？当时的背景是什么？',
      en: 'When and where did it happen, and what was the situation?',
    },
    factKeys: ['setting'],
  },
  {
    id: 'collection-challenge',
    order: 3,
    prompt: {
      zh: '你当时遇到了什么具体困难？',
      en: 'What specific difficulty were you facing?',
    },
    factKeys: ['challenge'],
  },
  {
    id: 'collection-action-result',
    order: 4,
    prompt: {
      zh: '对方做了什么？你采取了什么行动，最后结果怎样？',
      en: 'What did the person do, what action did you take, and what happened?',
    },
    factKeys: ['action', 'result'],
  },
  {
    id: 'collection-feeling',
    order: 5,
    prompt: {
      zh: '这段经历给你什么感受，为什么至今仍然重要？',
      en: 'How did the experience make you feel, and why does it still matter?',
    },
    factKeys: ['feeling'],
    optional: true,
  },
];

export const IELTS_QUESTIONS: IeltsQuestion[] = [
  {
    id: 'part2-teacher-inspired-you',
    part: 2,
    category: 'person',
    categoryLabel: { zh: '人物', en: 'People' },
    season: '2026-Q4-demo',
    sourceLabel: {
      zh: '公开练习主题整理（演示）',
      en: 'Public practice topic adaptation (demo)',
    },
    status: 'active',
    title: {
      zh: '描述一位曾经激励你的老师',
      en: 'Describe a teacher who inspired you',
    },
    cuePoints: [
      { zh: '这位老师是谁', en: 'who the teacher is' },
      { zh: '你在哪里认识他或她', en: 'where you met them' },
      { zh: '他或她做了什么', en: 'what they did' },
      { zh: '为什么这件事激励了你', en: 'why it inspired you' },
    ],
    preparationSeconds: 60,
    answerSeconds: 120,
  },
  {
    id: 'part2-time-someone-helped-you',
    part: 2,
    category: 'experience',
    categoryLabel: { zh: '经历', en: 'Experiences' },
    season: '2026-Q4-demo',
    sourceLabel: {
      zh: '公开练习主题整理（演示）',
      en: 'Public practice topic adaptation (demo)',
    },
    status: 'active',
    title: {
      zh: '描述一次别人帮助你的经历',
      en: 'Describe a time when someone helped you',
    },
    cuePoints: [
      { zh: '是谁帮助了你', en: 'who helped you' },
      { zh: '你当时遇到了什么困难', en: 'what difficulty you had' },
      { zh: '对方如何帮助你', en: 'how the person helped you' },
      { zh: '你对此有什么感受', en: 'how you felt about it' },
    ],
    preparationSeconds: 60,
    answerSeconds: 120,
  },
  {
    id: 'part2-success-you-are-proud-of',
    part: 2,
    category: 'achievement',
    categoryLabel: { zh: '成就', en: 'Achievements' },
    season: '2026-Q4-demo',
    sourceLabel: {
      zh: '公开练习主题整理（演示）',
      en: 'Public practice topic adaptation (demo)',
    },
    status: 'active',
    title: {
      zh: '描述一次令你自豪的成功经历',
      en: 'Describe a success that made you proud',
    },
    cuePoints: [
      { zh: '这次成功是什么', en: 'what the success was' },
      { zh: '你为此做了哪些准备', en: 'what you did to prepare' },
      { zh: '谁给了你帮助', en: 'who helped you' },
      { zh: '为什么你为它感到自豪', en: 'why it made you proud' },
    ],
    preparationSeconds: 60,
    answerSeconds: 120,
  },
];

export const DEMO_STORY: StoryCard = {
  id: 'story-ms-chen-speech-contest',
  version: 1,
  isDemo: true,
  status: 'confirmed',
  title: {
    zh: '陈老师陪我准备演讲比赛',
    en: 'Ms. Chen helped me prepare for a speech contest',
  },
  facts: [
    {
      key: 'person',
      label: { zh: '人物', en: 'Person' },
      value: {
        zh: '高中英语老师陈老师，她耐心而且很了解我。',
        en: 'Ms. Chen, my patient high-school English teacher, knew me well.',
      },
      sourceTurnIds: ['demo-turn-1'],
      provenance: 'sample-user-input',
    },
    {
      key: 'setting',
      label: { zh: '背景', en: 'Setting' },
      value: {
        zh: '高二时，我报名参加学校英语演讲比赛。',
        en: 'In my second year of high school, I entered an English speech contest.',
      },
      sourceTurnIds: ['demo-turn-2'],
      provenance: 'sample-user-input',
    },
    {
      key: 'challenge',
      label: { zh: '困难', en: 'Challenge' },
      value: {
        zh: '我从未在很多人面前演讲，非常紧张，也不知道怎样组织内容。',
        en: 'I had never addressed a large audience, felt very nervous, and could not structure the speech.',
      },
      sourceTurnIds: ['demo-turn-3'],
      provenance: 'sample-user-input',
    },
    {
      key: 'action',
      label: { zh: '行动', en: 'Action' },
      value: {
        zh: '陈老师课后陪我练习，教我组织观点，并逐段给反馈。',
        en: 'Ms. Chen practised with me after class, taught me to organise my ideas, and gave detailed feedback.',
      },
      sourceTurnIds: ['demo-turn-4'],
      provenance: 'sample-user-input',
    },
    {
      key: 'result',
      label: { zh: '结果', en: 'Result' },
      value: {
        zh: '我最终获得二等奖，并能更自信地公开表达。',
        en: 'I eventually won second prize and became more confident about speaking in public.',
      },
      sourceTurnIds: ['demo-turn-4'],
      provenance: 'sample-user-input',
    },
    {
      key: 'feeling',
      label: { zh: '感受', en: 'Feeling' },
      value: {
        zh: '我很感激她，因为这段经历改变了我对公开表达的看法。',
        en: 'I still feel grateful because the experience changed how I see public speaking.',
      },
      sourceTurnIds: ['demo-turn-5'],
      provenance: 'sample-user-input',
    },
  ],
  keywords: {
    zh: [
      '英语老师',
      '演讲比赛',
      '紧张',
      '课后练习',
      '逐段反馈',
      '二等奖',
      '自信',
    ],
    en: [
      'English teacher',
      'speech contest',
      'nervous',
      'after-class practice',
      'detailed feedback',
      'second prize',
      'confidence',
    ],
  },
  outline: [
    {
      id: 'outline-background',
      label: { zh: '背景', en: 'Background' },
      text: {
        zh: '高二参加英语演讲比赛，第一次面对大量观众。',
        en: 'I entered a speech contest in high school and had never faced a large audience.',
      },
      factKeys: ['setting', 'challenge'],
    },
    {
      id: 'outline-action',
      label: { zh: '行动', en: 'Action' },
      text: {
        zh: '陈老师课后训练我组织内容，并给出具体反馈。',
        en: 'Ms. Chen coached me after class, helped structure the speech, and gave concrete feedback.',
      },
      factKeys: ['person', 'action'],
    },
    {
      id: 'outline-result',
      label: { zh: '结果与感受', en: 'Result and reflection' },
      text: {
        zh: '我获得二等奖，也建立了公开表达的信心。',
        en: 'I won second prize and gained confidence in public speaking.',
      },
      factKeys: ['result', 'feeling'],
    },
  ],
  keySentences: [
    {
      id: 'sentence-help',
      text: {
        zh: '她没有替我写稿，而是教我怎样清楚地组织自己的观点。',
        en: 'She did not write the speech for me; instead, she taught me how to organise my own ideas clearly.',
      },
      factKeys: ['action'],
    },
    {
      id: 'sentence-impact',
      text: {
        zh: '二等奖固然令人开心，但更重要的是我不再害怕公开表达。',
        en: 'Winning second prize was exciting, but becoming less afraid of public speaking mattered more.',
      },
      factKeys: ['result', 'feeling'],
    },
  ],
  mappings: [
    {
      questionId: 'part2-teacher-inspired-you',
      level: 'high',
      reason: {
        zh: '人物、具体帮助和长期影响都直接对应题目。',
        en: 'The person, specific help, and lasting impact all directly match the topic.',
      },
      keep: {
        zh: '保留老师、备赛行动和信心变化。',
        en: 'Keep the teacher, preparation actions, and change in confidence.',
      },
      replace: {
        zh: '开头明确她为什么激励你，结尾强调长期影响。',
        en: 'Open with why she inspired you and end with the lasting impact.',
      },
      focus: {
        zh: '突出老师的行为和它对你的改变。',
        en: 'Focus on what the teacher did and how it changed you.',
      },
      status: 'accepted',
    },
    {
      questionId: 'part2-time-someone-helped-you',
      level: 'high',
      reason: {
        zh: '困难、帮助过程和结果完整，几乎不需要改变事实。',
        en: 'The problem, help, and outcome are complete, so the facts need little adaptation.',
      },
      keep: {
        zh: '保留紧张、课后练习、内容组织和比赛结果。',
        en: 'Keep the nervousness, after-class practice, speech structure, and result.',
      },
      replace: {
        zh: '开头从“老师”改为“我需要帮助的一次经历”。',
        en: 'Change the opening from describing a teacher to a time when you needed help.',
      },
      focus: {
        zh: '突出当时的困难以及她如何一步步帮助你。',
        en: 'Emphasise the difficulty and the steps she took to help.',
      },
      status: 'accepted',
    },
    {
      questionId: 'part2-success-you-are-proud-of',
      level: 'adaptable',
      reason: {
        zh: '比赛结果符合成功经历，但需要把叙述重心从老师转向你的准备与成长。',
        en: 'The contest result fits a success topic, but the focus should move from the teacher to your effort and growth.',
      },
      keep: {
        zh: '保留比赛、训练过程、二等奖和信心提升。',
        en: 'Keep the contest, practice process, second prize, and increased confidence.',
      },
      replace: {
        zh: '减少老师背景，增加自己反复练习和克服紧张的句子。',
        en: 'Reduce the teacher background and add how you practised repeatedly and managed your nerves.',
      },
      focus: {
        zh: '说明你为结果付出的努力，以及为什么这比名次更值得自豪。',
        en: 'Explain your effort and why the personal change mattered more than the prize.',
      },
      status: 'accepted',
    },
  ],
  confirmedAt: '2026-11-01T10:00:00.000Z',
};

const ROUND_ONE_SEGMENTS: TranscriptSegment[] = [
  {
    id: 'r1-s1',
    text: "Um, I'd like to talk about my high school English teacher, Ms. Chen.",
    startMs: 0,
    endMs: 7200,
    confidence: 0.96,
  },
  {
    id: 'r1-s2',
    text: 'She was a very kind person and she helped me a lot.',
    startMs: 7600,
    endMs: 12500,
    confidence: 0.94,
  },
  {
    id: 'r1-s3',
    text: 'When I was preparing for an important speech contest, I was, was extremely nervous because I had never spoken in front of a large audience.',
    startMs: 13200,
    endMs: 26700,
    confidence: 0.91,
  },
  {
    id: 'r1-s4',
    text: 'And then she encourage me to practise after class.',
    startMs: 29200,
    endMs: 34100,
    confidence: 0.93,
  },
  {
    id: 'r1-s5',
    text: 'She showed me how to organize the speech and gave me useful advice.',
    startMs: 34600,
    endMs: 41600,
    confidence: 0.96,
  },
  {
    id: 'r1-s6',
    text: 'Finally, I won second prize.',
    startMs: 42500,
    endMs: 45500,
    confidence: 0.98,
  },
  {
    id: 'r1-s7',
    text: 'It was good and important to me because it made me more confident.',
    startMs: 46200,
    endMs: 52600,
    confidence: 0.95,
  },
];

const ROUND_TWO_SEGMENTS: TranscriptSegment[] = [
  {
    id: 'r2-s1',
    text: "I'd like to talk about my high school English teacher, Ms. Chen, who helped me become a more confident speaker.",
    startMs: 0,
    endMs: 8200,
    confidence: 0.98,
  },
  {
    id: 'r2-s2',
    text: 'Before an important speech contest, I felt extremely nervous because I had never addressed a large audience.',
    startMs: 8600,
    endMs: 16700,
    confidence: 0.97,
  },
  {
    id: 'r2-s3',
    text: 'She encouraged me to practise after class and taught me how to structure my ideas clearly.',
    startMs: 17100,
    endMs: 24400,
    confidence: 0.98,
  },
  {
    id: 'r2-s4',
    text: 'With her detailed feedback, I improved step by step and eventually won second prize.',
    startMs: 24800,
    endMs: 31700,
    confidence: 0.98,
  },
  {
    id: 'r2-s5',
    text: 'More importantly, the experience gave me the confidence to speak in public, so I still feel grateful for her support.',
    startMs: 32200,
    endMs: 41200,
    confidence: 0.97,
  },
];

export const DEMO_TRANSCRIPTS: Record<'round1' | 'round2', DemoTranscript> = {
  round1: {
    id: 'demo-transcript-round-1',
    round: 1,
    language: 'en',
    isSample: true,
    durationMs: 52600,
    text: ROUND_ONE_SEGMENTS.map((segment) => segment.text).join(' '),
    segments: ROUND_ONE_SEGMENTS,
    disclaimer: {
      zh: '这是固定示例转写，不是对你的本机录音进行识别。',
      en: 'This is a fixed sample transcript, not a transcription of your local recording.',
    },
  },
  round2: {
    id: 'demo-transcript-round-2',
    round: 2,
    language: 'en',
    isSample: true,
    durationMs: 41200,
    text: ROUND_TWO_SEGMENTS.map((segment) => segment.text).join(' '),
    segments: ROUND_TWO_SEGMENTS,
    disclaimer: {
      zh: '这是固定示例转写，不是对你的本机录音进行识别。',
      en: 'This is a fixed sample transcript, not a transcription of your local recording.',
    },
  },
};

const DIMENSION_LABELS: Record<ScoreDimension, LocalizedText> = {
  fluency: { zh: '流利度与连贯性', en: 'Fluency and coherence' },
  lexical: { zh: '词汇资源', en: 'Lexical resource' },
  grammar: { zh: '语法范围与准确性', en: 'Grammatical range and accuracy' },
  pronunciation: { zh: '发音', en: 'Pronunciation' },
};

const ROUND_ONE_DIMENSIONS: Record<ScoreDimension, DimensionAssessment> = {
  fluency: {
    dimension: 'fluency',
    label: DIMENSION_LABELS.fluency,
    score: 5.5,
    reason: {
      zh: '能够持续讲完故事，但有重复和较长停顿，内容推进依赖简单连接。',
      en: 'The story is completed, but repetition and longer pauses interrupt its progression.',
    },
    evidence: [
      {
        id: 'r1-fluency-1',
        kind: 'issue',
        issueType: 'repetition',
        quote: 'I was, was extremely nervous',
        segmentId: 'r1-s3',
        startMs: 17000,
        endMs: 19800,
        explanation: {
          zh: '自我重复打断了句子的连续性。',
          en: 'The self-repetition interrupts the flow of the sentence.',
        },
      },
    ],
    nextBandAdvice: [
      {
        zh: '按“背景—困难—帮助—结果”四步推进，减少临时组织造成的停顿。',
        en: 'Use a background–difficulty–help–result structure to reduce planning pauses.',
      },
    ],
  },
  lexical: {
    dimension: 'lexical',
    label: DIMENSION_LABELS.lexical,
    score: 5.5,
    reason: {
      zh: '意思清楚，但评价性词汇较笼统，未充分表达帮助的具体影响。',
      en: 'Meaning is clear, but evaluative vocabulary is general and does not fully express the impact.',
    },
    evidence: [
      {
        id: 'r1-lexical-1',
        kind: 'issue',
        issueType: 'general-vocabulary',
        quote: 'It was good and important to me',
        segmentId: 'r1-s7',
        startMs: 46200,
        endMs: 49200,
        explanation: {
          zh: 'good 和 important 信息量有限，可以换成更准确的影响描述。',
          en: '“Good” and “important” carry limited detail and could be replaced with a precise impact.',
        },
      },
    ],
    nextBandAdvice: [
      {
        zh: '用 detailed feedback、structure my ideas、gain confidence 等准确搭配替换宽泛表达。',
        en: 'Use precise collocations such as “detailed feedback”, “structure my ideas”, and “gain confidence”.',
      },
    ],
  },
  grammar: {
    dimension: 'grammar',
    label: DIMENSION_LABELS.grammar,
    score: 5.5,
    reason: {
      zh: '以简单句为主，基本能够理解，但第三人称形式错误明显。',
      en: 'Mostly simple structures are understandable, but a clear third-person agreement error remains.',
    },
    evidence: [
      {
        id: 'r1-grammar-1',
        kind: 'issue',
        issueType: 'subject-verb-agreement',
        quote: 'she encourage me',
        segmentId: 'r1-s4',
        startMs: 30100,
        endMs: 32000,
        explanation: {
          zh: '过去时应使用 encouraged；该错误不妨碍理解，但会影响准确性。',
          en: 'The past form should be “encouraged”; the error is understandable but reduces accuracy.',
        },
      },
    ],
    nextBandAdvice: [
      {
        zh: '先稳定过去时，再用 who 和 because 连接人物行为与影响。',
        en: 'Stabilise past tense forms, then use “who” and “because” to connect actions and impact.',
      },
    ],
  },
  pronunciation: {
    dimension: 'pronunciation',
    label: DIMENSION_LABELS.pronunciation,
    score: 6,
    reason: {
      zh: '固定示例音频整体可理解，但长句重音较平均，关键词不够突出。',
      en: 'The fixed sample audio is generally intelligible, but stress is rather even in the longer sentence.',
    },
    evidence: [
      {
        id: 'r1-pronunciation-1',
        kind: 'issue',
        issueType: 'sentence-stress',
        quote: 'spoken in front of a large audience',
        segmentId: 'r1-s3',
        startMs: 22400,
        endMs: 26500,
        explanation: {
          zh: '这是固定示例时间点；large audience 的信息重音可以更清楚。',
          en: 'This is a fixed sample timestamp; the information stress on “large audience” could be clearer.',
        },
      },
    ],
    nextBandAdvice: [
      {
        zh: '在长句中突出 nervous、never 和 large audience，弱化功能词。',
        en: 'Stress “nervous”, “never”, and “large audience” while reducing function words.',
      },
    ],
  },
};

const ROUND_TWO_DIMENSIONS: Record<ScoreDimension, DimensionAssessment> = {
  fluency: {
    dimension: 'fluency',
    label: DIMENSION_LABELS.fluency,
    score: 6.5,
    reason: {
      zh: '叙述顺序清楚，停顿减少，行动与结果之间的推进更自然。',
      en: 'The sequence is clear, pauses are reduced, and the progression from action to result is smoother.',
    },
    evidence: [
      {
        id: 'r2-fluency-1',
        kind: 'strength',
        issueType: 'clear-progression',
        quote:
          'With her detailed feedback, I improved step by step and eventually won second prize.',
        segmentId: 'r2-s4',
        startMs: 24800,
        endMs: 31700,
        explanation: {
          zh: '反馈、进步和结果按顺序连接，内容推进清晰。',
          en: 'Feedback, progress, and outcome are connected in a clear sequence.',
        },
      },
    ],
    nextBandAdvice: [
      {
        zh: '继续用清晰段落推进，并加入一个具体训练细节提升展开程度。',
        en: 'Keep the clear progression and add one concrete practice detail for fuller development.',
      },
    ],
  },
  lexical: {
    dimension: 'lexical',
    label: DIMENSION_LABELS.lexical,
    score: 6.5,
    reason: {
      zh: '词汇更具体，能够准确描述训练过程和个人变化。',
      en: 'Vocabulary is more precise and describes both the training process and personal change.',
    },
    evidence: [
      {
        id: 'r2-lexical-1',
        kind: 'strength',
        issueType: 'precise-collocation',
        quote: 'structure my ideas clearly',
        segmentId: 'r2-s3',
        startMs: 21800,
        endMs: 24300,
        explanation: {
          zh: '该搭配比笼统的 useful advice 更准确地说明帮助内容。',
          en: 'This collocation explains the help more precisely than a general phrase such as “useful advice”.',
        },
      },
    ],
    nextBandAdvice: [
      {
        zh: '可以再补充一个描述紧张如何缓解的准确表达，扩大同一主题下的词汇范围。',
        en: 'Add one precise expression for how the nervousness eased to widen the topic vocabulary.',
      },
    ],
  },
  grammar: {
    dimension: 'grammar',
    label: DIMENSION_LABELS.grammar,
    score: 6.5,
    reason: {
      zh: '过去时更稳定，并能使用定语从句和原因从句组织信息。',
      en: 'Past tense is more stable, with relative and reason clauses used to organise information.',
    },
    evidence: [
      {
        id: 'r2-grammar-1',
        kind: 'strength',
        issueType: 'complex-structure',
        quote: 'who helped me become a more confident speaker',
        segmentId: 'r2-s1',
        startMs: 4400,
        endMs: 8100,
        explanation: {
          zh: '定语从句自然补充人物影响，且没有牺牲清晰度。',
          en: 'The relative clause adds the person’s impact naturally without reducing clarity.',
        },
      },
    ],
    nextBandAdvice: [
      {
        zh: '保持准确性，并尝试用 while 或 although 表达更复杂的对比关系。',
        en: 'Maintain accuracy and try “while” or “although” for a more complex contrast.',
      },
    ],
  },
  pronunciation: {
    dimension: 'pronunciation',
    label: DIMENSION_LABELS.pronunciation,
    score: 6,
    reason: {
      zh: '固定示例音频清晰可理解，关键词重音有所改善，但尾句节奏仍可更有层次。',
      en: 'The fixed sample audio is clear and key-word stress improves, though the final sentence could have more rhythmic contrast.',
    },
    evidence: [
      {
        id: 'r2-pronunciation-1',
        kind: 'strength',
        issueType: 'intelligibility',
        quote: 'the confidence to speak in public',
        segmentId: 'r2-s5',
        startMs: 35000,
        endMs: 38400,
        explanation: {
          zh: '这是固定示例时间点；关键词较清楚，短语容易理解。',
          en: 'This is a fixed sample timestamp; the key words are clear and the phrase is easy to understand.',
        },
      },
    ],
    nextBandAdvice: [
      {
        zh: '尾句在 confidence、public 和 grateful 上形成三处信息重音。',
        en: 'Create three information-stress points on “confidence”, “public”, and “grateful” in the final sentence.',
      },
    ],
  },
};

export function calculateOverallScore(
  scores:
    | Partial<Record<ScoreDimension, number>>
    | Record<ScoreDimension, Pick<DimensionAssessment, 'score'>>
): number | null {
  const values = SCORE_DIMENSIONS.map((dimension) => {
    const value = scores[dimension];
    return typeof value === 'number' ? value : value?.score;
  });

  if (
    values.some(
      (value) =>
        typeof value !== 'number' ||
        !Number.isFinite(value) ||
        value < 0 ||
        value > 9
    )
  ) {
    return null;
  }

  const average =
    (values as number[]).reduce((sum, value) => sum + value, 0) / 4;
  return Math.round(average * 2) / 2;
}

const DEMO_REPORT_DISCLAIMER: LocalizedText = {
  zh: '固定示例报告，仅与页面中的示例转写和示例时间点对应；系统不会分析或评价你的本机录音。',
  en: 'This fixed demo report only matches the sample transcript and sample timestamps shown on this page. It does not analyse or assess your local recording.',
};

export const DEMO_REPORTS: Record<'round1' | 'round2', DemoScoreReport> = {
  round1: {
    id: 'demo-report-round-1',
    round: 1,
    mode: 'demo',
    status: 'complete',
    sampleTranscriptId: DEMO_TRANSCRIPTS.round1.id,
    isIndependentOfUserRecording: true,
    disclaimer: DEMO_REPORT_DISCLAIMER,
    targetBand: 6.5,
    overallScore: calculateOverallScore(ROUND_ONE_DIMENSIONS),
    dimensions: ROUND_ONE_DIMENSIONS,
  },
  round2: {
    id: 'demo-report-round-2',
    round: 2,
    mode: 'demo',
    status: 'complete',
    sampleTranscriptId: DEMO_TRANSCRIPTS.round2.id,
    isIndependentOfUserRecording: true,
    disclaimer: DEMO_REPORT_DISCLAIMER,
    targetBand: 6.5,
    overallScore: calculateOverallScore(ROUND_TWO_DIMENSIONS),
    dimensions: ROUND_TWO_DIMENSIONS,
  },
};

export function localize(text: LocalizedText, locale: Locale): string {
  return text[locale];
}

/**
 * Checks deterministic demo integrity only. It deliberately makes no claim
 * about a user's microphone recording.
 */
export function validateDemoEvidence(
  report: DemoScoreReport,
  transcript: DemoTranscript
): string[] {
  const errors: string[] = [];

  if (report.sampleTranscriptId !== transcript.id) {
    errors.push(
      `Report ${report.id} points to ${report.sampleTranscriptId}, not ${transcript.id}`
    );
  }

  for (const dimension of SCORE_DIMENSIONS) {
    const assessment = report.dimensions[dimension];
    if (
      !Number.isFinite(assessment.score) ||
      assessment.score < 0 ||
      assessment.score > 9 ||
      assessment.score * 2 !== Math.round(assessment.score * 2)
    ) {
      errors.push(`${dimension} has an invalid score: ${assessment.score}`);
    }

    if (
      assessment.nextBandAdvice.length < 1 ||
      assessment.nextBandAdvice.length > 3
    ) {
      errors.push(
        `${dimension} must contain between one and three advice items`
      );
    }

    for (const evidence of assessment.evidence) {
      const segment = transcript.segments.find(
        (candidate) => candidate.id === evidence.segmentId
      );
      if (!transcript.text.includes(evidence.quote)) {
        errors.push(`${evidence.id} quotes text absent from ${transcript.id}`);
      }
      if (!segment) {
        errors.push(`${evidence.id} points to a missing segment`);
        continue;
      }
      if (!segment.text.includes(evidence.quote)) {
        errors.push(`${evidence.id} quote is absent from ${segment.id}`);
      }
      if (
        evidence.startMs < segment.startMs ||
        evidence.endMs > segment.endMs ||
        evidence.startMs >= evidence.endMs
      ) {
        errors.push(`${evidence.id} has a timestamp outside ${segment.id}`);
      }
    }
  }

  return errors;
}
