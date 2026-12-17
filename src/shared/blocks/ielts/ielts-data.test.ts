import assert from 'node:assert/strict';
import test from 'node:test';

import {
  calculateOverallScore,
  DEMO_REPORTS,
  DEMO_STORY,
  DEMO_TRANSCRIPTS,
  validateDemoEvidence,
} from './demo-data';
import {
  calculateCollectionState,
  createDemoStoryDraft,
  createInitialPracticeSession,
  deserializePracticeSession,
  getAttemptPair,
  getPracticeGate,
  PracticeAttempt,
  practiceSessionReducer,
  practiceSessionStorageKey,
} from './use-practice-session';

test('overall score requires all four valid dimensions and rounds to a half band', () => {
  assert.equal(
    calculateOverallScore({
      fluency: 6,
      lexical: 6.5,
      grammar: 6,
      pronunciation: 6.5,
    }),
    6.5
  );
  assert.equal(
    calculateOverallScore({ fluency: 6, lexical: 6, grammar: 6 }),
    null
  );
  assert.equal(
    calculateOverallScore({
      fluency: 6,
      lexical: 6,
      grammar: 6,
      pronunciation: 9.5,
    }),
    null
  );
});

test('every fixed report evidence quote exists in its declared sample segment', () => {
  assert.deepEqual(
    validateDemoEvidence(DEMO_REPORTS.round1, DEMO_TRANSCRIPTS.round1),
    []
  );
  assert.deepEqual(
    validateDemoEvidence(DEMO_REPORTS.round2, DEMO_TRANSCRIPTS.round2),
    []
  );

  const tamperedReport = structuredClone(DEMO_REPORTS.round1);
  tamperedReport.dimensions.grammar.evidence[0].quote = 'words never spoken';
  assert.ok(
    validateDemoEvidence(tamperedReport, DEMO_TRANSCRIPTS.round1).some(
      (error) => error.includes('absent')
    )
  );
});

test('collection keeps raw answers and derives readiness from answered prompts', () => {
  const rawAnswer = '  Ms. Chen was my high-school English teacher.  ';
  const turns = [
    {
      id: 'turn-1',
      promptId: 'collection-person',
      answer: rawAnswer,
      skipped: false,
      createdAt: '2026-11-01T10:00:00.000Z',
    },
    {
      id: 'turn-2',
      promptId: 'collection-setting',
      answer: 'It happened before a school speech contest.',
      skipped: false,
      createdAt: '2026-11-01T10:01:00.000Z',
    },
    {
      id: 'turn-3',
      promptId: 'collection-challenge',
      answer: 'I was afraid of speaking to a large audience.',
      skipped: false,
      createdAt: '2026-11-01T10:02:00.000Z',
    },
  ];

  const collection = calculateCollectionState(turns);
  assert.equal(turns[0].answer, rawAnswer);
  assert.equal(collection.status, 'ready');
  assert.ok(collection.completeness > 0 && collection.completeness < 100);
  assert.deepEqual(collection.missingFactKeys, ['action', 'result', 'feeling']);
});

test('story confirmation and accepted mapping gate practice, including after edits', () => {
  let state = createInitialPracticeSession();
  const draft = createDemoStoryDraft();
  state = practiceSessionReducer(state, {
    type: 'create_demo_story',
    story: draft,
  });

  assert.equal(
    getPracticeGate(state, DEMO_STORY.mappings[0].questionId, draft.id).reason,
    'story_unconfirmed'
  );

  state = practiceSessionReducer(state, {
    type: 'confirm_story',
    storyId: draft.id,
    confirmedAt: '2026-11-01T10:03:00.000Z',
  });
  assert.equal(
    getPracticeGate(state, DEMO_STORY.mappings[0].questionId, draft.id).reason,
    'mapping_not_accepted'
  );

  state = practiceSessionReducer(state, {
    type: 'set_mapping_decision',
    storyId: draft.id,
    questionId: DEMO_STORY.mappings[0].questionId,
    decision: 'accepted',
  });
  assert.equal(
    getPracticeGate(state, DEMO_STORY.mappings[0].questionId, draft.id).allowed,
    true
  );

  state = practiceSessionReducer(state, {
    type: 'update_story_fact',
    storyId: draft.id,
    factKey: 'result',
    locale: 'en',
    value: 'I reached the final and became more confident.',
  });
  const edited = state.stories[0];
  assert.equal(edited.version, 2);
  assert.equal(edited.status, 'updated');
  assert.equal(edited.confirmedAt, null);
  assert.equal(
    edited.facts.find((fact) => fact.key === 'result')?.provenance,
    'user-edit'
  );
  assert.equal(
    getPracticeGate(state, DEMO_STORY.mappings[0].questionId, draft.id).reason,
    'story_unconfirmed'
  );
});

test('a completed second attempt stays linked to its completed first attempt', () => {
  let state = createInitialPracticeSession();
  const story = structuredClone(DEMO_STORY);
  state = practiceSessionReducer(state, { type: 'create_demo_story', story });

  const baseAttempt: Omit<
    PracticeAttempt,
    'id' | 'round' | 'parentAttemptId' | 'relation'
  > = {
    questionId: story.mappings[0].questionId,
    storyId: story.id,
    status: 'ready',
    recordingSource: 'sample',
    transcriptSource: 'none',
    reportSource: 'none',
    reportMatchesUserRecording: false,
    transcriptId: null,
    reportId: null,
    failureReason: null,
    createdAt: '2026-11-01T11:00:00.000Z',
    completedAt: null,
  };
  const round1: PracticeAttempt = {
    ...baseAttempt,
    id: 'attempt-round-1',
    round: 1,
    parentAttemptId: null,
    relation: null,
  };
  state = practiceSessionReducer(state, {
    type: 'start_attempt',
    attempt: round1,
  });
  state = practiceSessionReducer(state, {
    type: 'complete_demo_attempt',
    attemptId: round1.id,
    demoRound: 'round1',
    completedAt: '2026-11-01T11:01:00.000Z',
  });

  assert.equal(
    getPracticeGate(state, round1.questionId, round1.storyId, 2, round1.id)
      .allowed,
    true
  );

  const round2: PracticeAttempt = {
    ...baseAttempt,
    id: 'attempt-round-2',
    round: 2,
    parentAttemptId: round1.id,
    relation: 'revision',
  };
  state = practiceSessionReducer(state, {
    type: 'start_attempt',
    attempt: round2,
  });
  state = practiceSessionReducer(state, {
    type: 'complete_demo_attempt',
    attemptId: round2.id,
    demoRound: 'round2',
    completedAt: '2026-11-01T11:03:00.000Z',
  });

  const pair = getAttemptPair(state, round1.id);
  assert.equal(pair?.round2.id, round2.id);
  assert.equal(pair?.round2.reportId, DEMO_REPORTS.round2.id);
  assert.equal(pair?.round2.reportMatchesUserRecording, false);
});

test('each account has its own key and cannot inherit unowned practice progress', () => {
  const firstKey = practiceSessionStorageKey('account-one');
  const secondKey = practiceSessionStorageKey('account-two');
  const initial = createInitialPracticeSession();
  const saved = { ...initial, selectedQuestionId: null };
  const storage = new Map([
    ['ielts-practice-session:v1', JSON.stringify(saved)],
    [firstKey, JSON.stringify(saved)],
  ]);

  const load = (key: string) =>
    deserializePracticeSession(storage.get(key) ?? null);
  assert.equal(load(secondKey).selectedQuestionId, initial.selectedQuestionId);
  assert.equal(load(firstKey).selectedQuestionId, saved.selectedQuestionId);
  storage.set(secondKey, JSON.stringify(initial));
  storage.delete(secondKey);
  assert.equal(load(firstKey).selectedQuestionId, saved.selectedQuestionId);
});
