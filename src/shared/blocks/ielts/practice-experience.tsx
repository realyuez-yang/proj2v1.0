'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  BadgeCheck,
  BookOpenCheck,
  CalendarDays,
  Check,
  CheckCircle2,
  CircleStop,
  Clock3,
  FileCheck2,
  FileText,
  Gauge,
  Headphones,
  Info,
  Layers3,
  Link2,
  LoaderCircle,
  MessageCircle,
  Mic2,
  NotebookPen,
  Play,
  RefreshCcw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Target,
  ThumbsDown,
  ThumbsUp,
  TriangleAlert,
  Volume2,
  XCircle,
  type LucideIcon,
} from 'lucide-react';

import {
  COLLECTION_PROMPTS,
  DEMO_REPORTS,
  DEMO_STORY,
  DEMO_TRANSCRIPTS,
  IELTS_QUESTIONS,
  SCORE_DIMENSIONS,
  localize,
  type Locale,
  type ScoreEvidence,
  type StoryFactKey,
  type TranscriptSegment,
} from './demo-data';
import { useAudioRecorder } from './use-audio-recorder';
import {
  type PracticeAttempt,
  type SelfLevel,
  usePracticeSession,
} from './use-practice-session';

import './practice.css';

const STEP_IDS = [
  'goal',
  'questions',
  'interview',
  'story',
  'coverage',
  'record',
  'processing',
  'report',
  'compare',
] as const;

type StepId = (typeof STEP_IDS)[number];

const STEP_ICONS: Record<StepId, LucideIcon> = {
  goal: Target,
  questions: BookOpenCheck,
  interview: MessageCircle,
  story: NotebookPen,
  coverage: Link2,
  record: Mic2,
  processing: LoaderCircle,
  report: FileCheck2,
  compare: Gauge,
};

const FACT_LABELS: Record<StoryFactKey, { zh: string; en: string }> = {
  person: { zh: '人物', en: 'Person' },
  setting: { zh: '背景', en: 'Setting' },
  challenge: { zh: '困难', en: 'Challenge' },
  action: { zh: '行动', en: 'Action' },
  result: { zh: '结果', en: 'Result' },
  feeling: { zh: '感受', en: 'Feeling' },
};

const LEVEL_OPTIONS: Array<{
  value: SelfLevel;
  zh: string;
  en: string;
}> = [
  { value: 'below-5', zh: '5 分以下', en: 'Below 5' },
  { value: '5-5.5', zh: '5–5.5', en: '5–5.5' },
  { value: '6-6.5', zh: '6–6.5', en: '6–6.5' },
  { value: '7-plus', zh: '7 分以上', en: '7+' },
];

const TARGET_OPTIONS = [6, 6.5, 7, 7.5];

const COPY = {
  zh: {
    prototype: '交互原型',
    demoTitle: '演示模式：进度只保存在当前浏览器',
    demoBody:
      '本页不会连接真实 AI、ASR 或评分服务。本机录音不会上传；示例报告只对应固定示例转写和示例时间点。',
    stepsLabel: 'Part 2 训练路径',
    progress: '原型进度',
    reset: '重置演示进度',
    stepOf: (current: number) => `第 ${current} / ${STEP_IDS.length} 步`,
    titles: {
      goal: '设置目标，找到下一步',
      questions: '选择一道当季练习题',
      interview: '讲清一段真实经历',
      story: '查看并确认故事卡',
      coverage: '用一张故事卡覆盖多题',
      record: '完成一次 Part 2 作答',
      processing: '演示处理与异常状态',
      report: '读懂有证据的示例报告',
      compare: '比较两次示例作答',
    },
    descriptions: {
      goal: '先记录目标分和当前水平。训练台会根据故事卡与练习状态推荐下一项任务。',
      questions: '这里展示 3 道公开练习主题的演示数据，不是雅思官方题库，也不承诺命中真实考试。',
      interview: '完成 3–5 轮信息采集。你的回答会原样保存在浏览器，但本原型不会用 AI 分析它。',
      story: '固定示例卡用于演示后续流程。你可以手动修改事实；确认前不能进入正式练习。',
      coverage: '查看每道题要保留什么、替换什么。接受映射后，才可进入对应题目的录音。',
      record: '可使用本机麦克风录音并试听，也可跳过麦克风进入固定示例流程。录音不会上传。',
      processing: '这一页只模拟产品状态，不会处理本机录音。你可以查看成功、失败和重试路径。',
      report: '以下为固定示例报告，不是对你本人或本机录音的实际评分，也不是雅思官方成绩。',
      compare: '对比两份固定示例，除分数外也展示停顿、重复和问题数量变化。',
    },
    continue: '继续',
    back: '返回上一步',
    start: '开始建立故事',
    saveGoal: '保存目标并选题',
    continueTask: '继续上次任务',
    selectQuestion: '确认选题，开始采集',
    useExisting: '使用已有故事卡',
    submitAnswer: '保存回答',
    skip: '跳过这一问',
    openDemoStory: '查看并编辑示例故事卡',
    confirmStory: '确认事实并保存故事卡',
    reconfirmStory: '重新确认修改后的故事卡',
    accept: '接受映射',
    change: '更换故事',
    practiceThis: '用这道题练习',
    prepareMic: '检查麦克风',
    startRecording: '开始录音',
    stopRecording: '结束录音',
    rerecord: '重新录音',
    useSample: '使用固定示例录音流程',
    submitRecording: '提交并查看处理状态',
    showReport: '加载固定示例报告',
    simulateFailure: '演示处理失败',
    retry: '重试处理流程',
    retake: '根据建议再次作答',
    viewCompare: '查看两次结果对比',
    startOwnFlow: '从头体验训练流程',
    practiceAnother: '再选择一道题',
    resetDialogTitle: '重置全部演示进度？',
    resetDialogBody: '目标、故事卡、映射和练习状态将从当前浏览器中删除。此操作无法撤销。',
    cancel: '取消',
    confirmReset: '确认重置',
  },
  en: {
    prototype: 'Interactive prototype',
    demoTitle: 'Demo mode: progress stays in this browser',
    demoBody:
      'This page does not connect to live AI, ASR, or scoring. Local recordings are never uploaded; sample reports only match the fixed transcript and timestamps.',
    stepsLabel: 'Part 2 practice path',
    progress: 'Prototype progress',
    reset: 'Reset demo progress',
    stepOf: (current: number) => `Step ${current} of ${STEP_IDS.length}`,
    titles: {
      goal: 'Set your target and next action',
      questions: 'Choose a seasonal practice topic',
      interview: 'Capture one real experience',
      story: 'Review and confirm a story card',
      coverage: 'Reuse one story across topics',
      record: 'Complete a Part 2 response',
      processing: 'Explore processing and failure states',
      report: 'Read an evidence-linked sample report',
      compare: 'Compare two sample attempts',
    },
    descriptions: {
      goal: 'Save a target band and current level. The studio recommends what to do next from story and practice progress.',
      questions: 'These three public practice adaptations are demo data, not an official IELTS question bank or prediction.',
      interview: 'Complete 3–5 collection turns. Answers stay in this browser, but this prototype does not analyse them with AI.',
      story: 'The fixed sample card demonstrates the next steps. Edit the facts manually; practice stays locked until confirmation.',
      coverage: 'See what to keep and replace for each topic. A mapping must be accepted before recording.',
      record: 'Record and replay locally, or skip the microphone and enter the fixed sample flow. Audio is never uploaded.',
      processing: 'This page simulates product states and never processes your local recording. Explore success, failure, and retry.',
      report: 'This fixed sample report is not a real assessment of you or your recording, and is not an official IELTS score.',
      compare: 'Compare two fixed samples using pauses, repetition, and issue counts as well as scores.',
    },
    continue: 'Continue',
    back: 'Back',
    start: 'Build a story',
    saveGoal: 'Save target and choose a topic',
    continueTask: 'Continue last task',
    selectQuestion: 'Confirm topic and collect story',
    useExisting: 'Use existing story card',
    submitAnswer: 'Save answer',
    skip: 'Skip this question',
    openDemoStory: 'Review and edit sample story card',
    confirmStory: 'Confirm facts and save story card',
    reconfirmStory: 'Reconfirm edited story card',
    accept: 'Accept mapping',
    change: 'Use another story',
    practiceThis: 'Practise this topic',
    prepareMic: 'Check microphone',
    startRecording: 'Start recording',
    stopRecording: 'Stop recording',
    rerecord: 'Record again',
    useSample: 'Use fixed sample recording flow',
    submitRecording: 'Submit and view processing',
    showReport: 'Load fixed sample report',
    simulateFailure: 'Simulate processing failure',
    retry: 'Retry processing flow',
    retake: 'Answer again with the advice',
    viewCompare: 'Compare both attempts',
    startOwnFlow: 'Start the full practice flow',
    practiceAnother: 'Choose another topic',
    resetDialogTitle: 'Reset all demo progress?',
    resetDialogBody: 'Your target, story card, mappings, and practice states will be removed from this browser. This cannot be undone.',
    cancel: 'Cancel',
    confirmReset: 'Reset progress',
  },
} as const;

function isStepId(value: string | null): value is StepId {
  return STEP_IDS.includes(value as StepId);
}

function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(safe / 60);
  return `${minutes}:${String(safe % 60).padStart(2, '0')}`;
}

function formatTimestamp(milliseconds: number): string {
  return formatDuration(milliseconds / 1000);
}

function getQuestion(questionId: string | null) {
  return IELTS_QUESTIONS.find((question) => question.id === questionId) ?? IELTS_QUESTIONS[0];
}

function getStepAvailability(
  step: StepId,
  state: ReturnType<typeof usePracticeSession>['state'],
  directExample: boolean
): boolean {
  const story = state.stories[0];
  const hasConfirmedStory = story?.status === 'confirmed';
  const hasAcceptedMapping = story?.mappings.some(
    (mapping) => mapping.status === 'accepted' && mapping.level !== 'low'
  );
  const hasAttempt = state.attempts.length > 0;
  const hasReport = state.attempts.some((attempt) => attempt.status === 'completed');
  const hasRoundTwo = state.attempts.some(
    (attempt) => attempt.round === 2 && attempt.status === 'completed'
  );

  switch (step) {
    case 'goal':
    case 'questions':
      return true;
    case 'interview':
      return Boolean(state.selectedQuestionId);
    case 'story':
      return Boolean(story) || state.collection.turns.length >= 3;
    case 'coverage':
      return hasConfirmedStory;
    case 'record':
      return Boolean(hasConfirmedStory && hasAcceptedMapping);
    case 'processing':
      return hasAttempt;
    case 'report':
      return directExample || hasReport;
    case 'compare':
      return directExample || hasRoundTwo;
  }
}

function HighlightedSegment({
  segment,
  evidence,
  active,
}: {
  segment: TranscriptSegment;
  evidence?: ScoreEvidence;
  active: boolean;
}) {
  if (!evidence || !segment.text.includes(evidence.quote)) {
    return <span>{segment.text} </span>;
  }
  const [before, after] = segment.text.split(evidence.quote);
  return (
    <span id={`transcript-${segment.id}`}>
      {before}
      <mark className="transcript-mark" data-active={active || undefined}>
        {evidence.quote}
      </mark>
      {after}{' '}
    </span>
  );
}

export function PracticeExperience({ locale }: { locale: string }) {
  const localeCode: Locale = locale === 'zh' ? 'zh' : 'en';
  const zh = localeCode === 'zh';
  const copy = COPY[localeCode];
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedStep = searchParams.get('step');
  const step: StepId = isStepId(requestedStep) ? requestedStep : 'goal';
  const directExample = searchParams.get('example') === '1';
  const round: 1 | 2 = searchParams.get('round') === '2' ? 2 : 1;
  const requestedAttemptId = searchParams.get('attempt');

  const session = usePracticeSession();
  const {
    state,
    hydrated,
    setLocale,
    updateProfile,
    selectQuestion,
    addCollectionTurn,
    skipCollectionPrompt,
    createStoryDraftFromDemo,
    updateStoryFact,
    confirmStory,
    setMappingDecision,
    startAttempt,
    completeDemoAttempt,
    markAttemptFailed,
    linkRetryAttempt,
    resetSession,
  } = session;
  const recorder = useAudioRecorder({ maxDurationSeconds: 120 });

  const [answer, setAnswer] = useState('');
  const [recordingMode, setRecordingMode] = useState<'microphone' | 'sample'>('microphone');
  const [preparationSeconds, setPreparationSeconds] = useState(60);
  const [preparationRunning, setPreparationRunning] = useState(false);
  const [processingStage, setProcessingStage] = useState(0);
  const [resetOpen, setResetOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [activeEvidenceId, setActiveEvidenceId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Record<string, 'helpful' | 'inaccurate' | 'unclear'>>({});
  const [adoptedAdvice, setAdoptedAdvice] = useState<Record<string, boolean>>({});
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (hydrated && state.locale !== localeCode) setLocale(localeCode);
  }, [hydrated, localeCode, setLocale, state.locale]);

  useEffect(() => {
    if (!preparationRunning) return;
    if (preparationSeconds <= 0) {
      setPreparationRunning(false);
      return;
    }
    const timer = window.setTimeout(
      () => setPreparationSeconds((current) => Math.max(0, current - 1)),
      1000
    );
    return () => window.clearTimeout(timer);
  }, [preparationRunning, preparationSeconds]);

  useEffect(() => {
    if (step !== 'processing') return;
    setProcessingStage(0);
    const timers = [
      window.setTimeout(() => setProcessingStage(1), 450),
      window.setTimeout(() => setProcessingStage(2), 1000),
      window.setTimeout(() => setProcessingStage(3), 1550),
    ];
    return () => timers.forEach(window.clearTimeout);
  }, [requestedAttemptId, step]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [state.collection.turns.length]);

  const selectedQuestion = getQuestion(state.selectedQuestionId);
  const story = state.stories.find((item) => item.id === DEMO_STORY.id) ?? state.stories[0];
  const currentMapping = story?.mappings.find(
    (mapping) => mapping.questionId === selectedQuestion.id
  );
  const completedRoundOne = [...state.attempts]
    .reverse()
    .find((attempt) => attempt.round === 1 && attempt.status === 'completed');
  const completedRoundTwo = [...state.attempts]
    .reverse()
    .find((attempt) => attempt.round === 2 && attempt.status === 'completed');
  const activeAttempt =
    state.attempts.find((attempt) => attempt.id === requestedAttemptId) ??
    state.attempts.find((attempt) => attempt.id === state.activeAttemptId) ??
    [...state.attempts].reverse()[0];

  const questionForAttempt = getQuestion(activeAttempt?.questionId ?? selectedQuestion.id);
  const reportRound: 'round1' | 'round2' =
    round === 2 || activeAttempt?.round === 2 ? 'round2' : 'round1';
  const report = DEMO_REPORTS[reportRound];
  const transcript = DEMO_TRANSCRIPTS[reportRound];
  const allEvidence = SCORE_DIMENSIONS.flatMap(
    (dimension) => report.dimensions[dimension].evidence
  );
  const nextPrompt = COLLECTION_PROMPTS.find(
    (prompt) => !state.collection.turns.some((turn) => turn.promptId === prompt.id)
  );
  const answeredTurns = state.collection.turns.filter((turn) => !turn.skipped).length;
  const acceptedMappings = story?.mappings.filter(
    (mapping) => mapping.status === 'accepted'
  ).length ?? 0;
  const completedAttempts = state.attempts.filter(
    (attempt) => attempt.status === 'completed'
  ).length;

  const stepIndex = STEP_IDS.indexOf(step);
  const progress = ((stepIndex + 1) / STEP_IDS.length) * 100;

  const goTo = (
    nextStep: StepId,
    options: { round?: 1 | 2; attempt?: string; example?: boolean } = {}
  ) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('step', nextStep);
    if (options.round) params.set('round', String(options.round));
    else if (nextStep !== 'record' && nextStep !== 'processing' && nextStep !== 'report') params.delete('round');
    if (options.attempt) params.set('attempt', options.attempt);
    else if (nextStep !== 'processing') params.delete('attempt');
    if (options.example) params.set('example', '1');
    else if (nextStep !== 'report' && nextStep !== 'compare') params.delete('example');
    router.push(`?${params.toString()}`, { scroll: true });
    setActionError(null);
  };

  const previousStep = () => {
    if (stepIndex > 0) goTo(STEP_IDS[stepIndex - 1]);
  };

  const handleCollectionSubmit = () => {
    if (!nextPrompt || !answer.trim()) return;
    addCollectionTurn({ promptId: nextPrompt.id, answer: answer.trim() });
    setAnswer('');
  };

  const handleCreateStory = () => {
    createStoryDraftFromDemo();
    goTo('story');
  };

  const handleConfirmStory = () => {
    if (!story) return;
    const missingValue = story.facts.some(
      (fact) => !localize(fact.value, localeCode).trim()
    );
    if (missingValue) {
      setActionError(
        zh ? '请补全所有事实字段后再确认。' : 'Complete every fact field before confirming.'
      );
      return;
    }
    confirmStory(story.id);
    goTo('coverage');
  };

  const handleChooseMapping = (questionId: string) => {
    selectQuestion(questionId);
    goTo('record');
  };

  const handleMicrophone = async () => {
    setRecordingMode('microphone');
    setActionError(null);
    if (recorder.status === 'recording') {
      recorder.stop();
      return;
    }
    if (recorder.status === 'stopped') {
      await recorder.rerecord();
      return;
    }
    const started = await recorder.start();
    if (!started) {
      setActionError(
        zh
          ? '无法开始录音。请检查浏览器权限，或使用固定示例流程。'
          : 'Recording could not start. Check browser permission or use the fixed sample flow.'
      );
    }
  };

  const handleSubmitAttempt = () => {
    if (!story) return;
    if (recordingMode === 'microphone' && !recorder.audioUrl) {
      setActionError(
        zh ? '请先完成一段本机录音，或选择固定示例流程。' : 'Record locally first, or choose the fixed sample flow.'
      );
      return;
    }
    const result = startAttempt({
      questionId: selectedQuestion.id,
      storyId: story.id,
      round,
      parentAttemptId: round === 2 ? completedRoundOne?.id : undefined,
      recordingSource: recordingMode,
    });
    if (!result.ok) {
      const messages: Record<string, string> = zh
        ? {
            story_unconfirmed: '故事卡尚未确认。',
            mapping_not_accepted: '请先接受这道题的故事映射。',
            low_match: '低匹配题目不能直接进入练习。',
            round_two_requires_completed_round_one: '请先完成第一次示例报告。',
          }
        : {
            story_unconfirmed: 'The story card is not confirmed.',
            mapping_not_accepted: 'Accept this topic mapping first.',
            low_match: 'A low-match topic cannot enter practice.',
            round_two_requires_completed_round_one: 'Complete the first sample attempt first.',
          };
      setActionError(messages[result.error] ?? (zh ? '当前状态不能开始练习。' : 'Practice cannot start from this state.'));
      return;
    }
    goTo('processing', { round, attempt: result.attemptId });
  };

  const handleCompleteProcessing = () => {
    if (!activeAttempt) return;
    const result = completeDemoAttempt(
      activeAttempt.id,
      activeAttempt.round === 2 ? 'round2' : 'round1'
    );
    if (!result.ok) {
      setActionError(zh ? '示例报告加载失败，请重试。' : 'The sample report could not be loaded. Try again.');
      return;
    }
    goTo('report', { round: activeAttempt.round });
  };

  const handleProcessingFailure = () => {
    if (!activeAttempt) return;
    markAttemptFailed(
      activeAttempt.id,
      zh ? '演示：转写服务暂时不可用' : 'Demo: transcription service unavailable'
    );
  };

  const handleRetry = () => {
    if (!activeAttempt) return;
    const result = linkRetryAttempt(activeAttempt.id);
    if (!result.ok) {
      setActionError(zh ? '当前记录无法重试。' : 'This attempt cannot be retried.');
      return;
    }
    goTo('processing', { round: activeAttempt.round, attempt: result.attemptId });
  };

  const beginRetake = () => {
    if (!completedRoundOne) {
      goTo('goal');
      return;
    }
    selectQuestion(completedRoundOne.questionId);
    recorder.reset();
    setRecordingMode('sample');
    goTo('record', { round: 2 });
  };

  if (!hydrated) {
    return (
      <div className="ielts-practice">
        <div className="practice-shell hydration-shell" role="status">
          <div>
            <div className="skeleton-card" />
            <p className="small-copy" style={{ marginTop: 16, textAlign: 'center' }}>
              {zh ? '正在恢复演示进度…' : 'Restoring demo progress…'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const renderGoal = () => (
    <div className="content-stack">
      <div className="dashboard-stats" aria-label={zh ? '训练进度' : 'Practice progress'}>
        <div className="stat-card">
          <span className="stat-card__icon"><Target size={18} /></span>
          <strong className="stat-card__value">{state.profile.targetBand.toFixed(1)}</strong>
          <span className="stat-card__label">{zh ? '目标分' : 'Target band'}</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__icon"><NotebookPen size={18} /></span>
          <strong className="stat-card__value">{state.stories.length}</strong>
          <span className="stat-card__label">{zh ? '故事卡' : 'Story cards'}</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__icon"><Link2 size={18} /></span>
          <strong className="stat-card__value">{acceptedMappings}</strong>
          <span className="stat-card__label">{zh ? '已覆盖题目' : 'Topics covered'}</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__icon"><Mic2 size={18} /></span>
          <strong className="stat-card__value">{completedAttempts}</strong>
          <span className="stat-card__label">{zh ? '已完成示例练习' : 'Sample attempts'}</span>
        </div>
      </div>

      <section className="content-card content-card--tinted">
        <div className="section-title-row">
          <div>
            <p className="eyebrow">{zh ? '个人目标' : 'Your target'}</p>
            <h2>{zh ? '先让推荐更贴近你的节奏' : 'Make the next action fit your timeline'}</h2>
            <p className="card-description">
              {zh ? '考试日期可以暂时跳过，其他信息只保存在本机。' : 'The exam date is optional. All fields remain in this browser.'}
            </p>
          </div>
          <CalendarDays size={24} aria-hidden="true" />
        </div>
        <div className="form-grid">
          <div className="field-group field-group--full">
            <span className="field-label">{zh ? '目标分数' : 'Target band'}</span>
            <div className="score-options">
              {TARGET_OPTIONS.map((target) => (
                <button
                  key={target}
                  type="button"
                  className={`choice-card${state.profile.targetBand === target ? ' is-selected' : ''}`}
                  onClick={() => updateProfile({ targetBand: target })}
                >
                  {target.toFixed(1)}
                </button>
              ))}
            </div>
          </div>
          <label className="field-group">
            <span className="field-label">{zh ? '考试日期（选填）' : 'Exam date (optional)'}</span>
            <input
              className="text-input"
              type="date"
              value={state.profile.examDate}
              onChange={(event) => updateProfile({ examDate: event.target.value })}
            />
          </label>
          <div className="field-group">
            <span className="field-label">{zh ? '当前自评水平' : 'Current self-assessment'}</span>
            <div className="level-options">
              {LEVEL_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={`choice-card${state.profile.selfLevel === option.value ? ' is-selected' : ''}`}
                  onClick={() => updateProfile({ selfLevel: option.value })}
                >
                  {zh ? option.zh : option.en}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="footer-actions">
          <p className="small-copy">
            {state.profile.selfLevel === 'not-set'
              ? zh ? '请选择当前自评水平后继续。' : 'Choose your current level to continue.'
              : zh ? '目标会随浏览器刷新保留。' : 'Your target survives a browser refresh.'}
          </p>
          <button
            type="button"
            className="practice-button practice-button--primary practice-button--wide"
            disabled={state.profile.selfLevel === 'not-set'}
            onClick={() => goTo('questions')}
          >
            <Target size={17} /> {copy.saveGoal}
          </button>
        </div>
      </section>

      <section className={`content-card ${story ? 'content-card--success' : 'content-card--coral'}`}>
        <div className="empty-dashboard">
          <span className="empty-dashboard__icon">
            {story ? <BadgeCheck size={26} /> : <Sparkles size={26} />}
          </span>
          <div>
            <h3>
              {story
                ? zh ? '故事卡已保留，可以继续训练' : 'Your story card is ready to continue'
                : zh ? '先用一段真实经历建立素材' : 'Start with one real experience'}
            </h3>
            <p className="card-description">
              {story
                ? zh
                  ? `“${localize(story.title, localeCode)}”已覆盖 ${acceptedMappings} 道演示题。`
                  : `“${localize(story.title, localeCode)}” covers ${acceptedMappings} demo topics.`
                : zh
                  ? '原型会先采集你的回答，再让你查看并编辑一张固定示例卡。'
                  : 'The prototype saves your answers, then lets you review and edit a fixed sample card.'}
            </p>
          </div>
          <button
            type="button"
            className="practice-button practice-button--primary"
            onClick={() => goTo(story?.status === 'confirmed' ? 'coverage' : story ? 'story' : 'questions')}
          >
            {story ? copy.continueTask : copy.start}
          </button>
        </div>
      </section>

      {completedRoundOne && (
        <section className="content-card">
          <div className="section-title-row">
            <div>
              <p className="eyebrow">{zh ? '最近练习' : 'Recent practice'}</p>
              <h3>{localize(getQuestion(completedRoundOne.questionId).title, localeCode)}</h3>
              <p className="card-description">
                {zh ? '固定示例报告已生成，可继续复练或查看报告。' : 'A fixed sample report is ready to review or retry.'}
              </p>
            </div>
            <span className="mini-tag mini-tag--success"><CheckCircle2 size={13} /> {zh ? '示例报告' : 'Sample report'}</span>
          </div>
          <div className="button-row">
            <button type="button" className="practice-button practice-button--secondary" onClick={() => goTo('report', { round: 1 })}>
              <FileText size={16} /> {zh ? '查看报告' : 'View report'}
            </button>
            <button type="button" className="practice-button practice-button--primary" onClick={beginRetake}>
              <RotateCcw size={16} /> {copy.retake}
            </button>
          </div>
        </section>
      )}
    </div>
  );

  const renderQuestions = () => (
    <div className="content-stack">
      <section className="content-card">
        <div className="section-title-row">
          <div>
            <p className="eyebrow">{zh ? '2026 Q4 · 演示题集' : '2026 Q4 · Demo set'}</p>
            <h2>{zh ? '选择一个最想开始的话题' : 'Choose where you want to begin'}</h2>
          </div>
          <span className="mini-tag mini-tag--coral">{zh ? '非官方题库' : 'Not official'}</span>
        </div>
        <div className="question-list">
          {IELTS_QUESTIONS.map((question, index) => {
            const selected = state.selectedQuestionId === question.id;
            const mapping = story?.mappings.find((item) => item.questionId === question.id);
            return (
              <button
                key={question.id}
                type="button"
                className={`question-card${selected ? ' is-selected' : ''}`}
                onClick={() => selectQuestion(question.id)}
              >
                <span className="question-index">0{index + 1}</span>
                <span className="question-copy">
                  <strong>{localize(question.title, localeCode)}</strong>
                  <span className="question-meta">
                    <span className="mini-tag">{localize(question.categoryLabel, localeCode)}</span>
                    <span className="mini-tag">Part {question.part}</span>
                    {mapping?.status === 'accepted' && (
                      <span className="mini-tag mini-tag--success">{zh ? '已有故事覆盖' : 'Story mapped'}</span>
                    )}
                  </span>
                  <p>{localize(question.sourceLabel, localeCode)}</p>
                </span>
                <span className="check-orb"><Check size={15} /></span>
              </button>
            );
          })}
        </div>
      </section>
      <div className="source-note">
        <ShieldCheck size={18} />
        <span>
          {zh
            ? '产品对外统一称“当季练习题”或“高频主题”。本原型不声称这些题目来自雅思官方，也不承诺考试命中。'
            : 'The product uses “seasonal practice topics” or “high-frequency themes”. This prototype does not claim official IELTS sourcing or predict test questions.'}
        </span>
      </div>
      <div className="footer-actions">
        <button type="button" className="practice-button practice-button--ghost" onClick={previousStep}>{copy.back}</button>
        <div className="button-row">
          {story?.status === 'confirmed' && (
            <button type="button" className="practice-button practice-button--secondary" onClick={() => goTo('coverage')}>
              <Link2 size={16} /> {copy.useExisting}
            </button>
          )}
          <button type="button" className="practice-button practice-button--primary" onClick={() => goTo('interview')}>
            <MessageCircle size={16} /> {copy.selectQuestion}
          </button>
        </div>
      </div>
    </div>
  );

  const renderInterview = () => (
    <div className="content-stack">
      <div className="interview-layout">
        <section className="content-card">
          <div className="section-title-row">
            <div>
              <p className="eyebrow">{zh ? `第 ${Math.min(state.collection.turns.length + 1, 5)} / 5 轮` : `Turn ${Math.min(state.collection.turns.length + 1, 5)} of 5`}</p>
              <h2>{zh ? '只说你真实经历过的事' : 'Use only facts from your real experience'}</h2>
            </div>
            <span className="mini-tag mini-tag--primary">{state.collection.completeness}%</span>
          </div>
          <div className="chat-window" aria-live="polite">
            {COLLECTION_PROMPTS.map((prompt) => {
              const turn = state.collection.turns.find((item) => item.promptId === prompt.id);
              if (!turn && prompt.id !== nextPrompt?.id) return null;
              return (
                <div key={prompt.id}>
                  <div className="chat-turn">
                    <span className="chat-avatar"><MessageCircle size={16} /></span>
                    <div className="chat-bubble">
                      {localize(prompt.prompt, localeCode)}
                      {prompt.optional && <small>{zh ? '选答' : 'Optional'}</small>}
                    </div>
                  </div>
                  {turn && (
                    <div className="chat-turn chat-turn--user" style={{ marginTop: 10 }}>
                      <span className="chat-avatar"><Sparkles size={16} /></span>
                      <div className="chat-bubble">
                        {turn.skipped ? (zh ? '已跳过这一问' : 'Question skipped') : turn.answer}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
            <div ref={chatEndRef} />
          </div>
          {nextPrompt ? (
            <div className="conversation-composer">
              <label className="field-group">
                <span className="field-label">{zh ? '你的回答（中文、英文或混合均可）' : 'Your answer (Chinese, English, or both)'}</span>
                <textarea
                  className="text-area"
                  value={answer}
                  onChange={(event) => setAnswer(event.target.value)}
                  placeholder={zh ? '例如：她是我的高中英语老师……' : 'For example: She was my high-school English teacher…'}
                />
              </label>
              <div className="footer-actions">
                <button type="button" className="practice-button practice-button--ghost" onClick={() => skipCollectionPrompt(nextPrompt.id)}>{copy.skip}</button>
                <button type="button" className="practice-button practice-button--primary" disabled={!answer.trim()} onClick={handleCollectionSubmit}>
                  <Check size={16} /> {copy.submitAnswer}
                </button>
              </div>
            </div>
          ) : (
            <div className="success-note"><CheckCircle2 size={18} /> {zh ? '5 轮采集已完成。你仍可回到前面修改回答。' : 'All five collection turns are complete. You can still revise them later.'}</div>
          )}
        </section>

        <aside className="content-card">
          <p className="eyebrow">{zh ? '信息完整度' : 'Information coverage'}</p>
          <h3>{zh ? '故事事实清单' : 'Story fact checklist'}</h3>
          <div className="progress-track" style={{ marginBottom: 18 }}><span style={{ width: `${state.collection.completeness}%` }} /></div>
          <div className="completeness">
            {(Object.keys(FACT_LABELS) as StoryFactKey[]).map((factKey) => {
              const complete = !state.collection.missingFactKeys.includes(factKey);
              return (
                <div key={factKey} className={`completeness-item${complete ? ' is-complete' : ''}`}>
                  {complete ? <CheckCircle2 size={17} /> : <XCircle size={17} />}
                  <span>{zh ? FACT_LABELS[factKey].zh : FACT_LABELS[factKey].en}</span>
                </div>
              );
            })}
          </div>
          <div className="guardrail-note" style={{ marginTop: 18 }}>
            <Info size={18} />
            <span>
              {zh
                ? '原型只保存输入，不会根据回答自动生成故事。下一步会载入固定示例卡，供你手工编辑。'
                : 'The prototype only stores answers. Next, it loads a fixed sample card for manual editing; it does not generate one from your answers.'}
            </span>
          </div>
          <button
            type="button"
            className="practice-button practice-button--coral"
            style={{ width: '100%', marginTop: 16 }}
            disabled={answeredTurns < 3}
            onClick={handleCreateStory}
          >
            <NotebookPen size={16} /> {copy.openDemoStory}
          </button>
          {answeredTurns < 3 && (
            <p className="small-copy" style={{ marginTop: 9 }}>
              {zh ? `还需回答 ${3 - answeredTurns} 轮，才能进入故事卡。` : `Answer ${3 - answeredTurns} more turn(s) before opening the story card.`}
            </p>
          )}
        </aside>
      </div>
      <div className="footer-actions">
        <button type="button" className="practice-button practice-button--ghost" onClick={previousStep}>{copy.back}</button>
      </div>
    </div>
  );

  const renderStory = () => {
    if (!story) {
      return (
        <section className="content-card content-card--coral">
          <div className="empty-dashboard">
            <span className="empty-dashboard__icon"><NotebookPen size={25} /></span>
            <div><h3>{zh ? '还没有故事卡' : 'No story card yet'}</h3><p className="card-description">{zh ? '先完成至少三轮经历采集。' : 'Complete at least three collection turns first.'}</p></div>
            <button type="button" className="practice-button practice-button--primary" onClick={() => goTo('interview')}>{zh ? '返回经历采集' : 'Return to collection'}</button>
          </div>
        </section>
      );
    }
    const needsConfirmation = story.status !== 'confirmed';
    return (
      <div className="content-stack">
        <div className="guardrail-note">
          <TriangleAlert size={18} />
          <span>
            {zh
              ? '这是一张固定示例故事卡，不是系统根据你刚才的回答生成。请把示例事实改成自己的真实经历，再确认保存。'
              : 'This is a fixed sample card, not a card generated from your previous answers. Replace the sample facts with your real experience before confirming.'}
          </span>
        </div>
        <section className="content-card">
          <div className="section-title-row">
            <div>
              <p className="eyebrow">{zh ? `故事卡 v${story.version}` : `Story card v${story.version}`}</p>
              <h2>{localize(story.title, localeCode)}</h2>
              <p className="card-description">
                {needsConfirmation
                  ? zh ? '待确认：修改事实后必须再次确认，才能用于练习。' : 'Pending confirmation: edited facts must be reconfirmed before practice.'
                  : zh ? '已确认：关键事实可追溯到示例输入或你的手工修改。' : 'Confirmed: facts are traceable to sample input or your manual edits.'}
              </p>
            </div>
            <span className={`mini-tag ${needsConfirmation ? 'mini-tag--coral' : 'mini-tag--success'}`}>
              {needsConfirmation ? (zh ? '待确认' : 'Pending') : (zh ? '已确认' : 'Confirmed')}
            </span>
          </div>
          <div className="story-grid">
            {story.facts.map((fact) => (
              <label key={fact.key} className="fact-card">
                <span className="fact-card__label">
                  {localize(fact.label, localeCode)}
                  <span className="mini-tag">{fact.provenance === 'user-edit' ? (zh ? '手工修改' : 'Manual edit') : (zh ? '固定示例' : 'Sample')}</span>
                </span>
                <textarea
                  value={localize(fact.value, localeCode)}
                  onChange={(event) => updateStoryFact(story.id, fact.key, event.target.value, localeCode)}
                  aria-label={localize(fact.label, localeCode)}
                />
              </label>
            ))}
          </div>
        </section>
        <section className="content-card content-card--tinted">
          <div className="section-title-row">
            <div><p className="eyebrow">{zh ? '口语素材结构' : 'Speaking material, not a script'}</p><h2>{zh ? '故事骨架与关键句' : 'Story outline and key sentences'}</h2></div>
            <Layers3 size={23} />
          </div>
          <div className="story-grid">
            {story.outline.map((item) => (
              <div key={item.id} className="fact-card">
                <div className="fact-card__label">{localize(item.label, localeCode)}</div>
                <p className="small-copy">{localize(item.text, localeCode)}</p>
              </div>
            ))}
          </div>
          <div className="tag-row" style={{ marginTop: 18 }}>
            {story.keywords[localeCode].map((keyword) => <span key={keyword} className="mini-tag mini-tag--primary">{keyword}</span>)}
          </div>
          <div className="question-list" style={{ marginTop: 18 }}>
            {story.keySentences.map((sentence) => (
              <div key={sentence.id} className="source-note"><Sparkles size={17} /><span>{localize(sentence.text, localeCode)}</span></div>
            ))}
          </div>
        </section>
        {actionError && <div className="error-note"><TriangleAlert size={18} /> {actionError}</div>}
        <div className="footer-actions">
          <button type="button" className="practice-button practice-button--ghost" onClick={previousStep}>{copy.back}</button>
          <button type="button" className="practice-button practice-button--primary" onClick={needsConfirmation ? handleConfirmStory : () => goTo('coverage')}>
            <ShieldCheck size={17} /> {needsConfirmation ? (story.status === 'updated' ? copy.reconfirmStory : copy.confirmStory) : copy.continue}
          </button>
        </div>
      </div>
    );
  };

  const renderCoverage = () => {
    if (!story || story.status !== 'confirmed') {
      return (
        <div className="content-stack">
          <div className="error-note"><ShieldCheck size={18} /> {zh ? '故事卡未确认，录音与题目映射仍处于锁定状态。' : 'The story card is unconfirmed, so mapping and recording remain locked.'}</div>
          <button type="button" className="practice-button practice-button--primary" onClick={() => goTo('story')}>{zh ? '确认故事卡' : 'Confirm story card'}</button>
        </div>
      );
    }
    return (
      <div className="content-stack">
        <section className="content-card content-card--tinted">
          <div className="section-title-row">
            <div><p className="eyebrow">{zh ? '故事复用' : 'Story reuse'}</p><h2>{localize(story.title, localeCode)}</h2><p className="card-description">{zh ? `当前接受 ${acceptedMappings} / ${story.mappings.length} 个映射。` : `${acceptedMappings} of ${story.mappings.length} mappings accepted.`}</p></div>
            <span className="mini-tag mini-tag--success"><BadgeCheck size={14} /> {zh ? '事实已确认' : 'Facts confirmed'}</span>
          </div>
          <div className="mapping-list">
            {story.mappings.map((mapping) => {
              const question = getQuestion(mapping.questionId);
              const accepted = mapping.status === 'accepted';
              const levelLabel = mapping.level === 'high' ? (zh ? '高匹配' : 'High match') : mapping.level === 'adaptable' ? (zh ? '可改造' : 'Adaptable') : (zh ? '低匹配' : 'Low match');
              return (
                <article key={mapping.questionId} className={`mapping-card${accepted ? ' is-accepted' : ''}`}>
                  <div className="mapping-card__top">
                    <div><h3>{localize(question.title, localeCode)}</h3><p className="card-description">{localize(mapping.reason, localeCode)}</p></div>
                    <span className={`mapping-level mapping-level--${mapping.level === 'adaptable' ? 'medium' : mapping.level}`}>{levelLabel}</span>
                  </div>
                  <div className="mapping-detail-grid">
                    <div className="mapping-detail"><strong>{zh ? '保留内容' : 'Keep'}</strong><p>{localize(mapping.keep, localeCode)}</p></div>
                    <div className="mapping-detail"><strong>{zh ? '必须替换' : 'Replace'}</strong><p>{localize(mapping.replace, localeCode)}</p></div>
                    <div className="mapping-detail" style={{ gridColumn: '1 / -1' }}><strong>{zh ? '答题重点' : 'Focus'}</strong><p>{localize(mapping.focus, localeCode)}</p></div>
                  </div>
                  <div className="button-row">
                    <button type="button" className={`practice-button practice-button--small ${accepted ? 'practice-button--secondary' : 'practice-button--primary'}`} disabled={mapping.level === 'low'} onClick={() => setMappingDecision(story.id, mapping.questionId, 'accepted')}>
                      <Check size={15} /> {accepted ? (zh ? '已接受' : 'Accepted') : copy.accept}
                    </button>
                    <button type="button" className="practice-button practice-button--ghost practice-button--small" onClick={() => setMappingDecision(story.id, mapping.questionId, 'rejected')}>
                      <RefreshCcw size={15} /> {copy.change}
                    </button>
                    {accepted && mapping.level !== 'low' && (
                      <button type="button" className="practice-button practice-button--coral practice-button--small" onClick={() => handleChooseMapping(mapping.questionId)}>
                        <Mic2 size={15} /> {copy.practiceThis}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
        <div className="footer-actions"><button type="button" className="practice-button practice-button--ghost" onClick={previousStep}>{copy.back}</button></div>
      </div>
    );
  };

  const renderRecord = () => {
    const gateOpen = Boolean(story && story.status === 'confirmed' && currentMapping?.status === 'accepted' && currentMapping.level !== 'low');
    if (!gateOpen) {
      return (
        <div className="content-stack">
          <div className="error-note"><ShieldCheck size={18} /> {zh ? '请先确认故事卡，并接受当前题目的映射。' : 'Confirm the story card and accept this topic mapping first.'}</div>
          <button type="button" className="practice-button practice-button--primary" onClick={() => goTo('coverage')}>{zh ? '返回题目映射' : 'Return to mappings'}</button>
        </div>
      );
    }
    return (
      <div className="content-stack">
        <div className="record-layout">
          <section className="content-card">
            <div className="prompt-card">
              <p className="eyebrow">Part 2 · {localize(selectedQuestion.categoryLabel, localeCode)}</p>
              <h2>{localize(selectedQuestion.title, localeCode)}</h2>
              <ul>{selectedQuestion.cuePoints.map((point) => <li key={localize(point, localeCode)}>{localize(point, localeCode)}</li>)}</ul>
            </div>
            <div className="timer-panel" style={{ marginTop: 16 }}>
              <Clock3 size={22} />
              <span className="small-copy">{zh ? '准备倒计时' : 'Preparation timer'}</span>
              <strong className="countdown-value">{formatDuration(preparationSeconds)}</strong>
              <button
                type="button"
                className="practice-button practice-button--secondary practice-button--small"
                onClick={() => {
                  setPreparationSeconds(selectedQuestion.preparationSeconds);
                  setPreparationRunning((current) => !current);
                }}
              >
                <Clock3 size={14} /> {preparationRunning ? (zh ? '暂停准备' : 'Pause timer') : (zh ? '开始准备' : 'Start timer')}
              </button>
            </div>
            <div className="guardrail-note" style={{ marginTop: 16 }}><ShieldCheck size={18} /><span>{zh ? '故事卡只提供骨架和替换句，不生成需要背诵的完整答案。' : 'The story card offers structure and replacement cues, not a script to memorise.'}</span></div>
          </section>

          <section className="content-card recorder-stage">
            <p className="eyebrow">{round === 2 ? (zh ? '第二次作答' : 'Second attempt') : (zh ? '第一次作答' : 'First attempt')}</p>
            <button
              type="button"
              className={`record-orb${recorder.status === 'recording' ? ' is-recording' : ''}`}
              aria-label={recorder.status === 'recording' ? copy.stopRecording : copy.startRecording}
              onClick={handleMicrophone}
            >
              {recorder.status === 'recording' ? <CircleStop size={34} /> : <Mic2 size={36} />}
            </button>
            <strong className="record-time">{formatDuration(recorder.durationSeconds)}</strong>
            <div className={`waveform${recorder.status === 'recording' ? ' is-active' : ''}`} aria-hidden="true">
              {Array.from({ length: 19 }).map((_, index) => <span key={index} />)}
            </div>
            <p className="small-copy">
              {recorder.status === 'recording'
                ? zh ? '正在本机录音，最长 2 分钟。' : 'Recording locally for up to two minutes.'
                : recorder.audioUrl
                  ? zh ? '录音仅保留在本页内存中，可试听或重录。' : 'The recording remains in this page memory for playback or rerecording.'
                  : zh ? '首次点击时浏览器会请求麦克风权限。' : 'Your browser requests microphone access on first use.'}
            </p>
            {recorder.audioUrl && (
              <audio className="audio-preview" src={recorder.audioUrl} controls aria-label={zh ? '本机录音试听' : 'Local recording playback'} />
            )}
            {recorder.audioUrl && (
              <button type="button" className="practice-button practice-button--secondary practice-button--small" onClick={handleMicrophone}><RotateCcw size={14} /> {copy.rerecord}</button>
            )}
            {!recorder.isSupported && <div className="error-note"><TriangleAlert size={17} /> {zh ? '当前浏览器不支持录音，请使用固定示例流程。' : 'This browser cannot record audio. Use the fixed sample flow.'}</div>}
          </section>
        </div>

        <section className="example-audio-choice">
          <div className="section-title-row" style={{ marginBottom: 10 }}>
            <div><h3>{zh ? '没有麦克风？仍可体验完整流程' : 'No microphone? Continue through the full flow'}</h3><p className="card-description">{zh ? '选择后会使用固定示例转写与报告；它们与您的声音无关。' : 'The next steps use a fixed sample transcript and report unrelated to your voice.'}</p></div>
            <Headphones size={22} />
          </div>
          <button type="button" className={`practice-button ${recordingMode === 'sample' ? 'practice-button--primary' : 'practice-button--secondary'}`} onClick={() => setRecordingMode('sample')}>
            <Play size={16} /> {copy.useSample}
          </button>
        </section>
        {recordingMode === 'sample' && <div className="success-note"><CheckCircle2 size={18} /> {zh ? '已选择固定示例流程。下一步不会上传或分析本机录音。' : 'Fixed sample flow selected. No local recording will be uploaded or analysed.'}</div>}
        {actionError && <div className="error-note"><TriangleAlert size={18} /> {actionError}</div>}
        <div className="footer-actions">
          <button type="button" className="practice-button practice-button--ghost" onClick={previousStep}>{copy.back}</button>
          <button type="button" className="practice-button practice-button--primary" disabled={recorder.status === 'recording'} onClick={handleSubmitAttempt}>
            <FileCheck2 size={17} /> {copy.submitRecording}
          </button>
        </div>
      </div>
    );
  };

  const renderProcessing = () => {
    if (!activeAttempt) {
      return (
        <section className="content-card content-card--coral">
          <div className="empty-dashboard"><span className="empty-dashboard__icon"><Clock3 size={25} /></span><div><h3>{zh ? '还没有待处理的练习' : 'No attempt is waiting'}</h3><p className="card-description">{zh ? '完成录音或选择固定示例流程后再回来。' : 'Record locally or choose the fixed sample flow first.'}</p></div><button type="button" className="practice-button practice-button--primary" onClick={() => goTo('record')}>{zh ? '前往录音' : 'Go to recording'}</button></div>
        </section>
      );
    }
    if (activeAttempt.status === 'failed') {
      return (
        <div className="content-stack">
          <section className="content-card content-card--coral processing-hero">
            <XCircle size={52} color="var(--practice-red)" />
            <h2 style={{ marginTop: 18 }}>{zh ? '演示处理失败' : 'Demo processing failed'}</h2>
            <p className="card-description">{activeAttempt.failureReason}</p>
            <div className="error-note" style={{ marginTop: 18 }}><Info size={18} /> {zh ? '真实产品应保留原始录音并允许重试；没有可靠转写时不得进入完整评分。' : 'A live product should retain the original recording and allow retry. No reliable transcript means no full score.'}</div>
            <button type="button" className="practice-button practice-button--primary" style={{ marginTop: 18 }} onClick={handleRetry}><RefreshCcw size={17} /> {copy.retry}</button>
          </section>
          {actionError && <div className="error-note"><TriangleAlert size={18} /> {actionError}</div>}
        </div>
      );
    }
    const processItems = [
      zh ? '保存练习状态（不上传本机录音）' : 'Save attempt state (without uploading local audio)',
      zh ? '载入固定示例转写与时间点' : 'Load fixed sample transcript and timestamps',
      zh ? '校验固定报告字段和证据引用' : 'Validate sample report fields and evidence',
    ];
    return (
      <section className="content-card processing-hero">
        {processingStage < 3 ? <div className="processing-spinner" /> : <CheckCircle2 size={70} color="var(--practice-green)" />}
        <h2>{processingStage < 3 ? (zh ? '正在演示处理流程' : 'Simulating the processing flow') : (zh ? '固定示例已准备好' : 'The fixed sample is ready')}</h2>
        <p className="card-description">{zh ? '页面不会识别、分析或评分你的本机录音。' : 'This page never transcribes, analyses, or scores your local recording.'}</p>
        <div className="processing-list">
          {processItems.map((item, index) => (
            <div key={item} className={`processing-item${processingStage > index ? ' is-complete' : ''}`}>
              {processingStage > index ? <CheckCircle2 size={18} /> : <LoaderCircle size={18} />}
              <span>{item}</span>
              <span>{processingStage > index ? (zh ? '完成' : 'Done') : (zh ? '等待' : 'Waiting')}</span>
            </div>
          ))}
        </div>
        <div className="button-row" style={{ justifyContent: 'center', marginTop: 22 }}>
          <button type="button" className="practice-button practice-button--secondary" onClick={handleProcessingFailure}><TriangleAlert size={16} /> {copy.simulateFailure}</button>
          <button type="button" className="practice-button practice-button--primary" disabled={processingStage < 3} onClick={handleCompleteProcessing}><FileText size={16} /> {copy.showReport}</button>
        </div>
        {actionError && <div className="error-note" style={{ marginTop: 18 }}><TriangleAlert size={18} /> {actionError}</div>}
      </section>
    );
  };

  const renderReport = () => {
    const canRetake = Boolean(completedRoundOne);
    return (
      <div className="content-stack">
        <div className="guardrail-note">
          <ShieldCheck size={19} />
          <span><strong>{zh ? '固定示例，不是本人评分。' : 'Fixed sample, not your assessment.'}</strong> {localize(report.disclaimer, localeCode)}</span>
        </div>
        <section className="content-card content-card--tinted report-hero">
          <div>
            <p className="eyebrow">{zh ? `第 ${report.round} 次固定示例` : `Fixed sample · attempt ${report.round}`}</p>
            <h2>{zh ? '本次 Part 2 表现 AI 预估（示例）' : 'Sample AI estimate for this Part 2 response'}</h2>
            <p className="card-description">{zh ? `示例目标分 ${report.targetBand.toFixed(1)}。首要差距：让表达更连贯，并用准确搭配替换宽泛词。` : `Sample target ${report.targetBand.toFixed(1)}. Main gap: improve progression and replace general words with precise collocations.`}</p>
            <div className="tag-row" style={{ marginTop: 16 }}><span className="mini-tag mini-tag--coral">{zh ? '非官方成绩' : 'Not an official score'}</span><span className="mini-tag">{zh ? '固定示例转写' : 'Fixed transcript'}</span><span className="mini-tag">{zh ? '证据已校验' : 'Evidence validated'}</span></div>
          </div>
          <div className="overall-score"><div><strong>{report.overallScore?.toFixed(1) ?? '—'}</strong><span>{zh ? '示例综合预估' : 'Sample estimate'}</span></div></div>
        </section>
        <section className="content-card">
          <div className="section-title-row"><div><p className="eyebrow">{zh ? '四维表现' : 'Four dimensions'}</p><h2>{zh ? '分数必须和理由一起看' : 'Read every score with its rationale'}</h2></div><Gauge size={23} /></div>
          <div className="dimension-list">
            {SCORE_DIMENSIONS.map((dimension) => {
              const assessment = report.dimensions[dimension];
              return (
                <div key={dimension} className="dimension-card">
                  <div className="dimension-card__name"><strong>{localize(assessment.label, localeCode)}</strong><span>{localize(assessment.reason, localeCode)}</span></div>
                  <div className="dimension-track"><span style={{ width: `${(assessment.score / 9) * 100}%` }} /></div>
                  <div className="dimension-score">{assessment.score.toFixed(1)}</div>
                </div>
              );
            })}
          </div>
        </section>
        <section className="content-card">
          <div className="section-title-row"><div><p className="eyebrow">{zh ? '扣分证据' : 'Evidence'}</p><h2>{zh ? '每个判断都指回固定示例原话' : 'Every finding points to the fixed sample'}</h2></div><Volume2 size={23} /></div>
          <div className="evidence-list">
            {allEvidence.map((item) => (
              <article key={item.id} className="evidence-item">
                <button
                  type="button"
                  className="evidence-time practice-button practice-button--ghost practice-button--small"
                  onClick={() => {
                    setActiveEvidenceId(item.id);
                    document.getElementById(`transcript-${item.segmentId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }}
                >
                  <Play size={13} /> {formatTimestamp(item.startMs)}
                </button>
                <div className="evidence-copy">
                  <blockquote>“{item.quote}”</blockquote>
                  <p>{localize(item.explanation, localeCode)}</p>
                  <div className="feedback-row">
                    <button type="button" className={`feedback-button${feedback[item.id] === 'helpful' ? ' is-selected' : ''}`} onClick={() => setFeedback((current) => ({ ...current, [item.id]: 'helpful' }))}><ThumbsUp size={12} /> {zh ? '有帮助' : 'Helpful'}</button>
                    <button type="button" className={`feedback-button${feedback[item.id] === 'inaccurate' ? ' is-selected' : ''}`} onClick={() => setFeedback((current) => ({ ...current, [item.id]: 'inaccurate' }))}><ThumbsDown size={12} /> {zh ? '不准确' : 'Inaccurate'}</button>
                    <button type="button" className={`feedback-button${feedback[item.id] === 'unclear' ? ' is-selected' : ''}`} onClick={() => setFeedback((current) => ({ ...current, [item.id]: 'unclear' }))}><Info size={12} /> {zh ? '看不懂' : 'Unclear'}</button>
                  </div>
                </div>
                <span className="evidence-type">{item.issueType}</span>
              </article>
            ))}
          </div>
        </section>
        <section className="content-card content-card--tinted">
          <div className="section-title-row"><div><p className="eyebrow">{zh ? '优先建议' : 'Priority actions'}</p><h2>{zh ? '下一次只专注这些动作' : 'Focus only on these actions next time'}</h2></div><Sparkles size={23} /></div>
          <div className="suggestion-list">
            {SCORE_DIMENSIONS.flatMap((dimension) => report.dimensions[dimension].nextBandAdvice.map((advice, index) => ({ id: `${dimension}-${index}`, dimension, advice }))).map((item, index) => {
              const assessment = report.dimensions[item.dimension];
              const adopted = adoptedAdvice[item.id];
              return (
                <article key={item.id} className={`suggestion-card${adopted ? ' is-adopted' : ''}`}>
                  <span className="suggestion-index">{index + 1}</span>
                  <div className="suggestion-copy"><strong>{localize(assessment.label, localeCode)}</strong><p>{localize(item.advice, localeCode)}</p></div>
                  <button type="button" className={`practice-button practice-button--small ${adopted ? 'practice-button--secondary' : 'practice-button--primary'}`} onClick={() => setAdoptedAdvice((current) => ({ ...current, [item.id]: !current[item.id] }))}><Check size={14} /> {adopted ? (zh ? '已采纳' : 'Adopted') : (zh ? '本轮采用' : 'Use next time')}</button>
                </article>
              );
            })}
          </div>
        </section>
        <section className="content-card">
          <div className="section-title-row"><div><p className="eyebrow">{zh ? '示例转写' : 'Sample transcript'}</p><h2>{zh ? '证据只引用这里真实存在的文字' : 'Evidence only quotes text shown here'}</h2></div><FileText size={23} /></div>
          <div className="transcript-box">
            {transcript.segments.map((segment) => (
              <HighlightedSegment key={segment.id} segment={segment} evidence={allEvidence.find((item) => item.segmentId === segment.id)} active={allEvidence.find((item) => item.segmentId === segment.id)?.id === activeEvidenceId} />
            ))}
          </div>
          <p className="small-copy" style={{ marginTop: 12 }}>{localize(transcript.disclaimer, localeCode)}</p>
        </section>
        <div className="footer-actions">
          <button type="button" className="practice-button practice-button--ghost" onClick={() => goTo('coverage')}>{zh ? '返回故事映射' : 'Back to mappings'}</button>
          {report.round === 2 || completedRoundTwo ? (
            <button type="button" className="practice-button practice-button--primary" onClick={() => goTo('compare', { example: directExample })}><Gauge size={16} /> {copy.viewCompare}</button>
          ) : canRetake ? (
            <button type="button" className="practice-button practice-button--coral" onClick={beginRetake}><RotateCcw size={16} /> {copy.retake}</button>
          ) : (
            <button type="button" className="practice-button practice-button--primary" onClick={() => goTo('goal')}><Target size={16} /> {copy.startOwnFlow}</button>
          )}
        </div>
      </div>
    );
  };

  const renderCompare = () => {
    const first = DEMO_REPORTS.round1;
    const second = DEMO_REPORTS.round2;
    const metricRows = [
      { label: zh ? '示例综合预估' : 'Sample overall estimate', before: first.overallScore?.toFixed(1) ?? '—', after: second.overallScore?.toFixed(1) ?? '—', change: '+1.0', flat: false },
      { label: zh ? '明显重复' : 'Clear repetitions', before: '2', after: '0', change: zh ? '减少 2 次' : '2 fewer', flat: false },
      { label: zh ? '长停顿' : 'Long pauses', before: '3', after: '1', change: zh ? '减少 2 次' : '2 fewer', flat: false },
      { label: zh ? '发音示例分' : 'Sample pronunciation', before: '6.0', after: '6.0', change: zh ? '分数不变' : 'No score change', flat: true },
    ];
    return (
      <div className="content-stack">
        <div className="guardrail-note"><ShieldCheck size={19} /><span>{zh ? '以下是两份固定示例的对比，不表示你的真实提升幅度。' : 'This compares two fixed samples and does not represent your personal improvement.'}</span></div>
        <section className="content-card content-card--success">
          <div className="section-title-row"><div><p className="eyebrow">{zh ? '复练回顾' : 'Retry review'}</p><h2>{zh ? '分数不变，也要看具体指标' : 'Concrete metrics matter even when a score is flat'}</h2><p className="card-description">{zh ? '第二份示例采用了更清晰的结构和准确搭配；发音分未变，但其他证据已有改善。' : 'The second sample uses clearer structure and more precise collocations. Pronunciation stays flat while other evidence improves.'}</p></div><BadgeCheck size={30} color="var(--practice-green)" /></div>
          <div className="compare-summary">
            <div className="stat-card"><span className="stat-card__label">{zh ? '第一次示例' : 'Sample 1'}</span><strong className="stat-card__value">{first.overallScore?.toFixed(1)}</strong></div>
            <div className="stat-card"><span className="stat-card__label">{zh ? '第二次示例' : 'Sample 2'}</span><strong className="stat-card__value">{second.overallScore?.toFixed(1)}</strong></div>
            <div className="stat-card"><span className="stat-card__label">{zh ? '回答时长' : 'Response time'}</span><strong className="stat-card__value">41s</strong></div>
            <div className="stat-card"><span className="stat-card__label">{zh ? '已采纳建议' : 'Advice used'}</span><strong className="stat-card__value">3</strong></div>
          </div>
        </section>
        <section className="content-card">
          <div className="compare-head"><span>{zh ? '指标' : 'Metric'}</span><span>{zh ? '第一次' : 'First'}</span><span>{zh ? '第二次' : 'Second'}</span><span>{zh ? '变化' : 'Change'}</span></div>
          <div className="compare-list">
            {metricRows.map((row) => (
              <div key={row.label} className="compare-row"><strong>{row.label}</strong><span className="compare-value">{row.before}</span><span className="compare-value">{row.after}</span><span className={`compare-change${row.flat ? ' is-flat' : ''}`}>{row.change}</span></div>
            ))}
          </div>
        </section>
        <section className="content-card content-card--tinted">
          <div className="section-title-row"><div><p className="eyebrow">{zh ? '四维变化' : 'Dimension comparison'}</p><h2>{zh ? '理解变化发生在哪里' : 'See where the change happened'}</h2></div><Gauge size={23} /></div>
          <div className="story-grid">
            {SCORE_DIMENSIONS.map((dimension) => {
              const before = first.dimensions[dimension];
              const after = second.dimensions[dimension];
              const delta = after.score - before.score;
              return (
                <div key={dimension} className="fact-card">
                  <div className="fact-card__label"><span>{localize(after.label, localeCode)}</span><span className={`compare-change${delta === 0 ? ' is-flat' : ''}`}>{delta === 0 ? (zh ? '持平' : 'Flat') : `+${delta.toFixed(1)}`}</span></div>
                  <div className="metric-bars">
                    <div className="metric-bar"><span>{zh ? '第一次' : 'First'}</span><span className="metric-bar__track"><span style={{ width: `${(before.score / 9) * 100}%`, opacity: 0.45 }} /></span><strong>{before.score.toFixed(1)}</strong></div>
                    <div className="metric-bar"><span>{zh ? '第二次' : 'Second'}</span><span className="metric-bar__track"><span style={{ width: `${(after.score / 9) * 100}%` }} /></span><strong>{after.score.toFixed(1)}</strong></div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
        <div className="footer-actions">
          <button type="button" className="practice-button practice-button--secondary" onClick={() => goTo('report', { round: 2, example: directExample })}><FileText size={16} /> {zh ? '查看第二次报告' : 'View second report'}</button>
          <button type="button" className="practice-button practice-button--primary" onClick={() => goTo('questions')}><BookOpenCheck size={16} /> {copy.practiceAnother}</button>
        </div>
      </div>
    );
  };

  const renderCurrentStep = () => {
    switch (step) {
      case 'goal': return renderGoal();
      case 'questions': return renderQuestions();
      case 'interview': return renderInterview();
      case 'story': return renderStory();
      case 'coverage': return renderCoverage();
      case 'record': return renderRecord();
      case 'processing': return renderProcessing();
      case 'report': return renderReport();
      case 'compare': return renderCompare();
    }
  };

  return (
    <div className="ielts-practice">
      <div className="practice-shell">
        <div className="demo-notice">
          <div className="demo-notice__copy">
            <Info size={19} aria-hidden="true" />
            <div><strong>{copy.demoTitle}</strong><p>{copy.demoBody}</p></div>
          </div>
          <span className="demo-badge">{copy.prototype}</span>
        </div>

        <div className="practice-layout">
          <aside className="practice-sidebar" aria-label={copy.stepsLabel}>
            <div className="practice-sidebar__head">
              <div><p className="eyebrow">{copy.progress}</p><h2>{copy.stepsLabel}</h2><p>{zh ? '完成一条故事复用与评分复练闭环。' : 'Complete one story-reuse and retry loop.'}</p></div>
              <div className="progress-track" aria-label={`${Math.round(progress)}%`}><span style={{ width: `${progress}%` }} /></div>
            </div>
            <ol className="step-list">
              {STEP_IDS.map((stepId, index) => {
                const Icon = STEP_ICONS[stepId];
                const available = getStepAvailability(stepId, state, directExample);
                const complete = index < stepIndex;
                return (
                  <li key={stepId}>
                    <button type="button" className={`step-link${step === stepId ? ' is-current' : ''}${complete ? ' is-complete' : ''}`} disabled={!available} aria-current={step === stepId ? 'step' : undefined} onClick={() => goTo(stepId, { example: directExample && (stepId === 'report' || stepId === 'compare') })}>
                      <span className="step-number">{complete ? <Check size={14} /> : index + 1}</span>
                      <span className="step-name">{copy.titles[stepId]}</span>
                      <Icon size={15} aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ol>
            <div className="sidebar-actions"><button type="button" className="reset-link" onClick={() => setResetOpen(true)}><RefreshCcw size={14} /> {copy.reset}</button></div>
          </aside>

          <main className="practice-main">
            <header className="step-heading">
              <div><p className="eyebrow">{zh ? '雅思口语 Part 2 · 产品原型' : 'IELTS Speaking Part 2 · Product prototype'}</p><h1>{copy.titles[step]}</h1><p>{copy.descriptions[step]}</p></div>
              <span className="step-count">{copy.stepOf(stepIndex + 1)}</span>
            </header>
            {renderCurrentStep()}
          </main>
        </div>
      </div>

      {resetOpen && (
        <div className="dialog-backdrop" role="presentation" onMouseDown={() => setResetOpen(false)}>
          <div className="dialog-card" role="dialog" aria-modal="true" aria-labelledby="reset-title" onMouseDown={(event) => event.stopPropagation()}>
            <h2 id="reset-title">{copy.resetDialogTitle}</h2>
            <p>{copy.resetDialogBody}</p>
            <div className="button-row" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="practice-button practice-button--secondary" onClick={() => setResetOpen(false)}>{copy.cancel}</button>
              <button type="button" className="practice-button practice-button--danger" onClick={() => { resetSession(); recorder.reset(); setResetOpen(false); goTo('goal'); }}>{copy.confirmReset}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
