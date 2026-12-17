'use client';

import { useCallback, useEffect, useMemo, useReducer, useState } from 'react';

import {
  COLLECTION_PROMPTS,
  DEMO_REPORTS,
  DEMO_STORY,
  DEMO_TRANSCRIPTS,
  IELTS_QUESTIONS,
  Locale,
  MappingDecision,
  StoryCard,
  StoryFactKey,
} from './demo-data';

export const PRACTICE_SESSION_SCHEMA_VERSION = 1 as const;
export function practiceSessionStorageKey(userId: string): string {
  return `ielts-practice-session:v1:user:${encodeURIComponent(userId)}`;
}

export type SelfLevel = 'not-set' | 'below-5' | '5-5.5' | '6-6.5' | '7-plus';
export type CollectionStatus =
  | 'not_started'
  | 'collecting'
  | 'ready'
  | 'completed';
export type AttemptStatus =
  | 'ready'
  | 'recording'
  | 'processing'
  | 'completed'
  | 'failed';
export type AttemptRelation = 'revision' | 'retry' | null;

export interface PracticeProfile {
  targetBand: number;
  examDate: string;
  selfLevel: SelfLevel;
}

export interface CollectionTurn {
  id: string;
  promptId: string;
  answer: string;
  skipped: boolean;
  createdAt: string;
}

export interface StoryCollection {
  status: CollectionStatus;
  turns: CollectionTurn[];
  completeness: number;
  missingFactKeys: StoryFactKey[];
}

export interface PracticeAttempt {
  id: string;
  questionId: string;
  storyId: string;
  round: 1 | 2;
  status: AttemptStatus;
  recordingSource: 'microphone' | 'sample';
  transcriptSource: 'none' | 'fixed-demo';
  reportSource: 'none' | 'fixed-demo';
  reportMatchesUserRecording: false;
  transcriptId: string | null;
  reportId: string | null;
  parentAttemptId: string | null;
  relation: AttemptRelation;
  failureReason: string | null;
  createdAt: string;
  completedAt: string | null;
}

export interface PracticeSessionState {
  schemaVersion: typeof PRACTICE_SESSION_SCHEMA_VERSION;
  locale: Locale;
  profile: PracticeProfile;
  selectedQuestionId: string | null;
  collection: StoryCollection;
  stories: StoryCard[];
  attempts: PracticeAttempt[];
  activeAttemptId: string | null;
  demoFailure: boolean;
}

export interface StartAttemptInput {
  questionId: string;
  storyId: string;
  round?: 1 | 2;
  parentAttemptId?: string;
  recordingSource?: 'microphone' | 'sample';
}

export type PracticeActionResult =
  | { ok: true; attemptId: string }
  | {
      ok: false;
      error:
        | PracticeGateReason
        | 'attempt_not_found'
        | 'attempt_not_failed'
        | 'round_mismatch';
    };

export type PracticeGateReason =
  | 'question_not_found'
  | 'story_not_found'
  | 'story_unconfirmed'
  | 'mapping_not_accepted'
  | 'low_match'
  | 'round_two_requires_completed_round_one';

export interface PracticeGate {
  allowed: boolean;
  reason: PracticeGateReason | null;
}

export type PracticeSessionAction =
  | { type: 'hydrate'; state: PracticeSessionState }
  | { type: 'set_locale'; locale: Locale }
  | { type: 'update_profile'; patch: Partial<PracticeProfile> }
  | { type: 'select_question'; questionId: string | null }
  | { type: 'upsert_collection_turn'; turn: CollectionTurn }
  | { type: 'create_demo_story'; story: StoryCard }
  | {
      type: 'update_story_fact';
      storyId: string;
      factKey: StoryFactKey;
      locale: Locale;
      value: string;
    }
  | { type: 'confirm_story'; storyId: string; confirmedAt: string }
  | {
      type: 'set_mapping_decision';
      storyId: string;
      questionId: string;
      decision: Exclude<MappingDecision, 'suggested'>;
    }
  | { type: 'start_attempt'; attempt: PracticeAttempt }
  | {
      type: 'complete_demo_attempt';
      attemptId: string;
      demoRound: 'round1' | 'round2';
      completedAt: string;
    }
  | { type: 'mark_attempt_failed'; attemptId: string; reason: string }
  | { type: 'set_demo_failure'; active: boolean }
  | { type: 'reset' };

const ALL_FACT_KEYS: StoryFactKey[] = [
  'person',
  'setting',
  'challenge',
  'action',
  'result',
  'feeling',
];

function cloneSerializable<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function createInitialPracticeSession(): PracticeSessionState {
  return {
    schemaVersion: PRACTICE_SESSION_SCHEMA_VERSION,
    locale: 'zh',
    profile: {
      targetBand: 6.5,
      examDate: '',
      selfLevel: 'not-set',
    },
    selectedQuestionId: IELTS_QUESTIONS[0]?.id ?? null,
    collection: {
      status: 'not_started',
      turns: [],
      completeness: 0,
      missingFactKeys: [...ALL_FACT_KEYS],
    },
    stories: [],
    attempts: [],
    activeAttemptId: null,
    demoFailure: false,
  };
}

export function createDemoStoryDraft(): StoryCard {
  const story = cloneSerializable(DEMO_STORY);
  story.status = 'pending_confirmation';
  story.confirmedAt = null;
  story.mappings = story.mappings.map((mapping) => ({
    ...mapping,
    status: 'suggested',
  }));
  return story;
}

export function calculateCollectionState(
  turns: CollectionTurn[]
): Pick<StoryCollection, 'status' | 'completeness' | 'missingFactKeys'> {
  const covered = new Set<StoryFactKey>();
  const answeredPromptIds = new Set<string>();

  for (const turn of turns) {
    if (turn.skipped || !turn.answer.trim()) continue;
    answeredPromptIds.add(turn.promptId);
    const prompt = COLLECTION_PROMPTS.find((item) => item.id === turn.promptId);
    prompt?.factKeys.forEach((key) => covered.add(key));
  }

  const completeness = Math.round((covered.size / ALL_FACT_KEYS.length) * 100);
  const missingFactKeys = ALL_FACT_KEYS.filter((key) => !covered.has(key));
  const answeredCount = answeredPromptIds.size;
  const status: CollectionStatus =
    answeredCount === 0
      ? 'not_started'
      : answeredCount >= COLLECTION_PROMPTS.length
        ? 'completed'
        : answeredCount >= 3
          ? 'ready'
          : 'collecting';

  return { status, completeness, missingFactKeys };
}

export function getPracticeGate(
  state: PracticeSessionState,
  questionId: string,
  storyId: string,
  round: 1 | 2 = 1,
  parentAttemptId?: string
): PracticeGate {
  const question = IELTS_QUESTIONS.find(
    (item) => item.id === questionId && item.status === 'active'
  );
  if (!question) return { allowed: false, reason: 'question_not_found' };

  const story = state.stories.find((item) => item.id === storyId);
  if (!story) return { allowed: false, reason: 'story_not_found' };
  if (story.status !== 'confirmed') {
    return { allowed: false, reason: 'story_unconfirmed' };
  }

  const mapping = story.mappings.find((item) => item.questionId === questionId);
  if (!mapping || mapping.status !== 'accepted') {
    return { allowed: false, reason: 'mapping_not_accepted' };
  }
  if (mapping.level === 'low') return { allowed: false, reason: 'low_match' };

  if (round === 2) {
    const parent = state.attempts.find(
      (attempt) =>
        attempt.id === parentAttemptId &&
        attempt.round === 1 &&
        attempt.status === 'completed' &&
        attempt.questionId === questionId &&
        attempt.storyId === storyId
    );
    if (!parent) {
      return {
        allowed: false,
        reason: 'round_two_requires_completed_round_one',
      };
    }
  }

  return { allowed: true, reason: null };
}

export function practiceSessionReducer(
  state: PracticeSessionState,
  action: PracticeSessionAction
): PracticeSessionState {
  switch (action.type) {
    case 'hydrate':
      return cloneSerializable(action.state);
    case 'set_locale':
      return { ...state, locale: action.locale };
    case 'update_profile':
      return {
        ...state,
        profile: { ...state.profile, ...action.patch },
      };
    case 'select_question':
      return { ...state, selectedQuestionId: action.questionId };
    case 'upsert_collection_turn': {
      const turns = [
        ...state.collection.turns.filter(
          (turn) => turn.promptId !== action.turn.promptId
        ),
        action.turn,
      ].sort((left, right) => {
        const leftOrder =
          COLLECTION_PROMPTS.find((prompt) => prompt.id === left.promptId)
            ?.order ?? Number.MAX_SAFE_INTEGER;
        const rightOrder =
          COLLECTION_PROMPTS.find((prompt) => prompt.id === right.promptId)
            ?.order ?? Number.MAX_SAFE_INTEGER;
        return leftOrder - rightOrder;
      });
      return {
        ...state,
        collection: {
          turns,
          ...calculateCollectionState(turns),
        },
      };
    }
    case 'create_demo_story': {
      const stories = [
        ...state.stories.filter((story) => story.id !== action.story.id),
        cloneSerializable(action.story),
      ];
      return { ...state, stories };
    }
    case 'update_story_fact':
      return {
        ...state,
        stories: state.stories.map((story) => {
          if (story.id !== action.storyId) return story;
          const fact = story.facts.find((item) => item.key === action.factKey);
          if (!fact || fact.value[action.locale] === action.value) return story;

          const wasConfirmed =
            story.status === 'confirmed' || story.status === 'updated';
          return {
            ...story,
            version: wasConfirmed ? story.version + 1 : story.version,
            status: wasConfirmed ? 'updated' : 'pending_confirmation',
            confirmedAt: null,
            facts: story.facts.map((item) =>
              item.key === action.factKey
                ? {
                    ...item,
                    value: { ...item.value, [action.locale]: action.value },
                    provenance: 'user-edit',
                    sourceTurnIds: [],
                    editedLocales: Array.from(
                      new Set([...(item.editedLocales ?? []), action.locale])
                    ),
                  }
                : item
            ),
          };
        }),
      };
    case 'confirm_story':
      return {
        ...state,
        stories: state.stories.map((story) =>
          story.id === action.storyId &&
          (story.status === 'draft' ||
            story.status === 'pending_confirmation' ||
            story.status === 'updated')
            ? {
                ...story,
                status: 'confirmed',
                confirmedAt: action.confirmedAt,
              }
            : story
        ),
      };
    case 'set_mapping_decision':
      return {
        ...state,
        stories: state.stories.map((story) =>
          story.id === action.storyId && story.status === 'confirmed'
            ? {
                ...story,
                mappings: story.mappings.map((mapping) =>
                  mapping.questionId === action.questionId
                    ? { ...mapping, status: action.decision }
                    : mapping
                ),
              }
            : story
        ),
      };
    case 'start_attempt':
      return {
        ...state,
        attempts: [...state.attempts, action.attempt],
        activeAttemptId: action.attempt.id,
        demoFailure: false,
      };
    case 'complete_demo_attempt': {
      const transcript = DEMO_TRANSCRIPTS[action.demoRound];
      const report = DEMO_REPORTS[action.demoRound];
      return {
        ...state,
        attempts: state.attempts.map((attempt) =>
          attempt.id === action.attemptId
            ? {
                ...attempt,
                status: 'completed',
                transcriptSource: 'fixed-demo',
                reportSource: 'fixed-demo',
                reportMatchesUserRecording: false,
                transcriptId: transcript.id,
                reportId: report.id,
                failureReason: null,
                completedAt: action.completedAt,
              }
            : attempt
        ),
        activeAttemptId:
          state.activeAttemptId === action.attemptId
            ? null
            : state.activeAttemptId,
        demoFailure: false,
      };
    }
    case 'mark_attempt_failed':
      return {
        ...state,
        attempts: state.attempts.map((attempt) =>
          attempt.id === action.attemptId
            ? {
                ...attempt,
                status: 'failed',
                failureReason: action.reason,
                completedAt: null,
              }
            : attempt
        ),
        activeAttemptId:
          state.activeAttemptId === action.attemptId
            ? null
            : state.activeAttemptId,
        demoFailure: true,
      };
    case 'set_demo_failure':
      return { ...state, demoFailure: action.active };
    case 'reset':
      return createInitialPracticeSession();
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStoredSession(value: unknown): value is PracticeSessionState {
  if (!isRecord(value)) return false;
  if (value.schemaVersion !== PRACTICE_SESSION_SCHEMA_VERSION) return false;
  if (value.locale !== 'zh' && value.locale !== 'en') return false;
  if (!isRecord(value.profile) || !Number.isFinite(value.profile.targetBand)) {
    return false;
  }
  if (
    typeof value.profile.examDate !== 'string' ||
    typeof value.profile.selfLevel !== 'string'
  ) {
    return false;
  }
  if (!isRecord(value.collection) || !Array.isArray(value.collection.turns)) {
    return false;
  }
  if (
    !value.collection.turns.every(
      (turn) =>
        isRecord(turn) &&
        typeof turn.id === 'string' &&
        typeof turn.promptId === 'string' &&
        typeof turn.answer === 'string' &&
        typeof turn.skipped === 'boolean' &&
        typeof turn.createdAt === 'string'
    )
  ) {
    return false;
  }
  if (!Array.isArray(value.stories) || !Array.isArray(value.attempts)) {
    return false;
  }
  if (
    !value.stories.every(
      (story) =>
        isRecord(story) &&
        typeof story.id === 'string' &&
        typeof story.isDemo === 'boolean' &&
        typeof story.status === 'string' &&
        Array.isArray(story.facts) &&
        Array.isArray(story.mappings)
    )
  ) {
    return false;
  }
  if (
    !value.attempts.every(
      (attempt) =>
        isRecord(attempt) &&
        typeof attempt.id === 'string' &&
        typeof attempt.questionId === 'string' &&
        typeof attempt.storyId === 'string' &&
        (attempt.round === 1 || attempt.round === 2) &&
        typeof attempt.status === 'string'
    )
  ) {
    return false;
  }
  if (
    value.selectedQuestionId !== null &&
    typeof value.selectedQuestionId !== 'string'
  ) {
    return false;
  }
  if (
    value.activeAttemptId !== null &&
    typeof value.activeAttemptId !== 'string'
  ) {
    return false;
  }
  return typeof value.demoFailure === 'boolean';
}

export function deserializePracticeSession(
  raw: string | null
): PracticeSessionState {
  if (!raw) return createInitialPracticeSession();
  try {
    const parsed: unknown = JSON.parse(raw);
    return isStoredSession(parsed)
      ? cloneSerializable(parsed)
      : createInitialPracticeSession();
  } catch {
    return createInitialPracticeSession();
  }
}

export function getAttemptPair(
  state: PracticeSessionState,
  roundOneAttemptId: string
): { round1: PracticeAttempt; round2: PracticeAttempt } | null {
  const round1 = state.attempts.find(
    (attempt) =>
      attempt.id === roundOneAttemptId &&
      attempt.round === 1 &&
      attempt.status === 'completed'
  );
  if (!round1) return null;

  const round2 = state.attempts.find(
    (attempt) =>
      attempt.round === 2 &&
      attempt.status === 'completed' &&
      attempt.relation === 'revision' &&
      attempt.parentAttemptId === round1.id
  );
  return round2 ? { round1, round2 } : null;
}

function createClientId(prefix: string): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function createAttempt(
  input: Required<Pick<StartAttemptInput, 'questionId' | 'storyId' | 'round'>> &
    Pick<StartAttemptInput, 'parentAttemptId' | 'recordingSource'> & {
      id: string;
      createdAt: string;
      relation: AttemptRelation;
    }
): PracticeAttempt {
  return {
    id: input.id,
    questionId: input.questionId,
    storyId: input.storyId,
    round: input.round,
    status: 'ready',
    recordingSource: input.recordingSource ?? 'microphone',
    transcriptSource: 'none',
    reportSource: 'none',
    reportMatchesUserRecording: false,
    transcriptId: null,
    reportId: null,
    parentAttemptId: input.parentAttemptId ?? null,
    relation: input.relation,
    failureReason: null,
    createdAt: input.createdAt,
    completedAt: null,
  };
}

export interface UsePracticeSessionResult {
  state: PracticeSessionState;
  hydrated: boolean;
  setLocale: (locale: Locale) => void;
  updateProfile: (patch: Partial<PracticeProfile>) => void;
  selectQuestion: (questionId: string | null) => void;
  addCollectionTurn: (input: { promptId: string; answer: string }) => string;
  skipCollectionPrompt: (promptId: string) => string;
  createStoryDraftFromDemo: () => string;
  updateStoryFact: (
    storyId: string,
    factKey: StoryFactKey,
    value: string,
    locale?: Locale
  ) => boolean;
  confirmStory: (storyId: string) => boolean;
  setMappingDecision: (
    storyId: string,
    questionId: string,
    decision: Exclude<MappingDecision, 'suggested'>
  ) => boolean;
  startAttempt: (input: StartAttemptInput) => PracticeActionResult;
  completeDemoAttempt: (
    attemptId: string,
    demoRound: 'round1' | 'round2'
  ) => PracticeActionResult;
  markAttemptFailed: (attemptId: string, reason: string) => boolean;
  linkRetryAttempt: (failedAttemptId: string) => PracticeActionResult;
  setDemoFailure: (active: boolean) => void;
  resetSession: () => void;
  canPracticeQuestion: (questionId: string, storyId?: string) => boolean;
}

export function usePracticeSession(userId: string): UsePracticeSessionResult {
  const storageKey = practiceSessionStorageKey(userId);
  const [state, dispatch] = useReducer(
    practiceSessionReducer,
    undefined,
    createInitialPracticeSession
  );
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let stored: string | null = null;
    try {
      // Legacy browser-wide progress has no verified owner.
      stored = window.localStorage.getItem(storageKey);
    } catch {
      // Continue with in-memory progress when browser storage is unavailable.
    }
    dispatch({ type: 'hydrate', state: deserializePracticeSession(stored) });
    setHydrated(true);
  }, [storageKey]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      // The demo remains usable when storage is unavailable or full.
    }
  }, [hydrated, state, storageKey]);

  const setLocale = useCallback((locale: Locale) => {
    dispatch({ type: 'set_locale', locale });
  }, []);

  const updateProfile = useCallback((patch: Partial<PracticeProfile>) => {
    dispatch({ type: 'update_profile', patch });
  }, []);

  const selectQuestion = useCallback((questionId: string | null) => {
    dispatch({ type: 'select_question', questionId });
  }, []);

  const addCollectionTurn = useCallback(
    ({ promptId, answer }: { promptId: string; answer: string }) => {
      const turnId = createClientId('turn');
      dispatch({
        type: 'upsert_collection_turn',
        turn: {
          id: turnId,
          promptId,
          answer,
          skipped: false,
          createdAt: new Date().toISOString(),
        },
      });
      return turnId;
    },
    []
  );

  const skipCollectionPrompt = useCallback((promptId: string) => {
    const turnId = createClientId('turn');
    dispatch({
      type: 'upsert_collection_turn',
      turn: {
        id: turnId,
        promptId,
        answer: '',
        skipped: true,
        createdAt: new Date().toISOString(),
      },
    });
    return turnId;
  }, []);

  const createStoryDraftFromDemo = useCallback(() => {
    const story = createDemoStoryDraft();
    dispatch({ type: 'create_demo_story', story });
    return story.id;
  }, []);

  const updateStoryFact = useCallback(
    (
      storyId: string,
      factKey: StoryFactKey,
      value: string,
      locale: Locale = state.locale
    ) => {
      const story = state.stories.find((item) => item.id === storyId);
      if (!story || !value.trim()) return false;
      dispatch({
        type: 'update_story_fact',
        storyId,
        factKey,
        value: value.trim(),
        locale,
      });
      return true;
    },
    [state.locale, state.stories]
  );

  const confirmStory = useCallback(
    (storyId: string) => {
      const story = state.stories.find((item) => item.id === storyId);
      if (
        !story ||
        !['draft', 'pending_confirmation', 'updated'].includes(story.status)
      ) {
        return false;
      }
      dispatch({
        type: 'confirm_story',
        storyId,
        confirmedAt: new Date().toISOString(),
      });
      return true;
    },
    [state.stories]
  );

  const setMappingDecision = useCallback(
    (
      storyId: string,
      questionId: string,
      decision: Exclude<MappingDecision, 'suggested'>
    ) => {
      const story = state.stories.find((item) => item.id === storyId);
      const mapping = story?.mappings.find(
        (item) => item.questionId === questionId
      );
      if (!story || story.status !== 'confirmed' || !mapping) return false;
      dispatch({
        type: 'set_mapping_decision',
        storyId,
        questionId,
        decision,
      });
      return true;
    },
    [state.stories]
  );

  const startAttempt = useCallback(
    (input: StartAttemptInput): PracticeActionResult => {
      const round = input.round ?? 1;
      const gate = getPracticeGate(
        state,
        input.questionId,
        input.storyId,
        round,
        input.parentAttemptId
      );
      if (!gate.allowed) {
        return { ok: false, error: gate.reason ?? 'mapping_not_accepted' };
      }

      const attempt = createAttempt({
        ...input,
        round,
        id: createClientId('attempt'),
        createdAt: new Date().toISOString(),
        relation: round === 2 ? 'revision' : null,
      });
      dispatch({ type: 'start_attempt', attempt });
      return { ok: true, attemptId: attempt.id };
    },
    [state]
  );

  const completeDemoAttempt = useCallback(
    (
      attemptId: string,
      demoRound: 'round1' | 'round2'
    ): PracticeActionResult => {
      const attempt = state.attempts.find((item) => item.id === attemptId);
      if (!attempt) return { ok: false, error: 'attempt_not_found' };
      const expectedRound = demoRound === 'round1' ? 1 : 2;
      if (attempt.round !== expectedRound) {
        return { ok: false, error: 'round_mismatch' };
      }
      dispatch({
        type: 'complete_demo_attempt',
        attemptId,
        demoRound,
        completedAt: new Date().toISOString(),
      });
      return { ok: true, attemptId };
    },
    [state.attempts]
  );

  const markAttemptFailed = useCallback(
    (attemptId: string, reason: string) => {
      if (!state.attempts.some((attempt) => attempt.id === attemptId)) {
        return false;
      }
      dispatch({ type: 'mark_attempt_failed', attemptId, reason });
      return true;
    },
    [state.attempts]
  );

  const linkRetryAttempt = useCallback(
    (failedAttemptId: string): PracticeActionResult => {
      const failed = state.attempts.find(
        (attempt) => attempt.id === failedAttemptId
      );
      if (!failed) return { ok: false, error: 'attempt_not_found' };
      if (failed.status !== 'failed') {
        return { ok: false, error: 'attempt_not_failed' };
      }

      const gateParent =
        failed.round === 2 ? (failed.parentAttemptId ?? undefined) : undefined;
      const gate = getPracticeGate(
        state,
        failed.questionId,
        failed.storyId,
        failed.round,
        gateParent
      );
      if (!gate.allowed) {
        return { ok: false, error: gate.reason ?? 'mapping_not_accepted' };
      }

      const retry = createAttempt({
        id: createClientId('attempt'),
        questionId: failed.questionId,
        storyId: failed.storyId,
        round: failed.round,
        parentAttemptId: failed.id,
        recordingSource: failed.recordingSource,
        createdAt: new Date().toISOString(),
        relation: 'retry',
      });
      dispatch({ type: 'start_attempt', attempt: retry });
      return { ok: true, attemptId: retry.id };
    },
    [state]
  );

  const setDemoFailure = useCallback((active: boolean) => {
    dispatch({ type: 'set_demo_failure', active });
  }, []);

  const resetSession = useCallback(() => {
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      // Reset the in-memory state even if storage is unavailable.
    }
    dispatch({ type: 'reset' });
  }, [storageKey]);

  const canPracticeQuestion = useCallback(
    (questionId: string, storyId: string = DEMO_STORY.id) =>
      getPracticeGate(state, questionId, storyId).allowed,
    [state]
  );

  return useMemo(
    () => ({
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
      setDemoFailure,
      resetSession,
      canPracticeQuestion,
    }),
    [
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
      setDemoFailure,
      resetSession,
      canPracticeQuestion,
    ]
  );
}
