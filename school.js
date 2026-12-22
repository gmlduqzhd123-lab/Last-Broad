'use strict';

const LIMIT = 8;
const CUE_TIME = 4;
const INTRO_LENGTH = 20000;
const SAVE_KEY = 'hallyeo-fm-quiz-final-v1';
const AUDIO = {
  future: 'future-review', opening: 'opening-question', leak: 'answer', door: 'door',
  question: 'question', hold: 'hold-reason', backup: 'backup', clean: 'clean', student: 'student', deadline: 'deadline-v6',
  handoffLive: 'handoff-live', handoffLiveKnown: 'handoff-live-known', holdKnown: 'hold-reason-known',
  yellowReply: 'yellow-reply',
  backupRestart: 'backup-restart', backupRestartKnown: 'backup-restart-known',
  closeClean: 'close-clean', holdAnswer: 'hold-answer', closeBackup: 'close-backup',
  winnerLive: 'winner-live', winnerBackup: 'winner-backup', holdStudent: 'hold-student', practice: 'practice',
  cleanReactions: 'clean-reactions', backupReactions: 'backup-reactions',
  swapBrief: 'swap-brief', readyYellow: 'ready-yellow', readyBlue: 'ready-blue',
  epilogueSave: 'epilogue-save', epilogueClock: 'epilogue-clock',
  teacherCue: 'teacher-cue', classroomCue: 'classroom-cue', queueQuestion: 'queue-question',
  teacherEnvelope: 'teacher-envelope', teacherHandoff: 'teacher-handoff',
  backupClassroom: 'backup-classroom',
  answerTail: 'answer-tail', practiceTail: 'practice-tail', questionTail: 'question-tail', doorTail: 'door-tail',
};
const PRE_BROADCAST = {
  [CUE_TIME - 2]: { caption: 'teacherPreparesEnvelope', clip: 'teacherCue' },
  [CUE_TIME - 1]: { caption: 'classroomReadySignal', clip: 'classroomCue' },
};
const INCIDENT_BEATS = [
  { phase: 'answer', clip: 'leak', readTime: 1300, feed: 'relayFeed', speaker: 'relaySpeaker', caption: 'relayAnswerCue' },
  { phase: 'student', clip: 'student', readTime: 2500, feed: 'relayFeedStudent', speaker: 'relayStudent', caption: 'relayStudentLine', team: 'blue' },
  { phase: 'yellow', clip: 'yellowReply', readTime: 2300, feed: 'relayFeedYellow', speaker: 'relayYellowStudent', caption: 'relayYellowStudentLine', team: 'yellow' },
  { phase: 'jiu', clip: 'deadline', readTime: 4400, feed: 'relayFeedJiu', speaker: 'relayJiuSpeaker', caption: 'relayJiuLine' },
];
const CLUES = {
  future: { title: 'futureClue', fact: 'futureFact', caption: 'future', clip: 'future' },
  leak: { title: 'leakClue', fact: 'leakFact', caption: 'leakClip', clip: 'leak' },
  mic: { title: 'micClue', fact: 'micFact' },
  schedule: { title: 'scheduleClue', fact: 'scheduleFact' },
  finalQuestion: { title: 'finalQuestionClue', shortTitle: 'compareFinalQuestion', fact: 'finalQuestionFact', caption: 'questionClip', clip: 'question' },
  practice: { title: 'practiceClue', shortTitle: 'comparePractice', fact: 'practiceFact', caption: 'leakClip', clip: 'practice' },
  door: { title: 'doorClue', shortTitle: 'compareDoor', fact: 'doorFact', caption: 'doorClip', clip: 'door' },
  proof: { title: 'proofClue', fact: 'proofFact' },
};
const RECORDINGS = ['leak', 'practice', 'finalQuestion', 'door'];
const MATCHING_RECORDINGS = ['leak', 'practice'];
const RECORDING_TAILS = {
  leak: { clip: 'answerTail', caption: 'pencilTailClip' },
  practice: { clip: 'practiceTail', caption: 'pencilTailClip' },
  finalQuestion: { clip: 'questionTail', caption: 'questionTailClip' },
  door: { clip: 'doorTail', caption: 'doorClip' },
};
const RECORDING_LABELS = {
  leak: 'recordingSourceLeak', practice: 'recordingSourcePractice',
  finalQuestion: 'recordingSourceFinal', door: 'recordingSourceDoor',
};
const recordingForClip = (clip) => RECORDINGS.find((id) => CLUES[id].clip === clip || RECORDING_TAILS[id].clip === clip);
const JOURNAL_CAPTION_CUES = {
  future: [[0, 'journalFutureAnswer'], [3.95, 'journalFutureVoice'], [6.19, 'journalFutureLeak']],
  question: [[0, 'journalQuestionIntro'], [3.04, 'journalQuestionPrompt'],
    [6.74, 'journalQuestionFirst'], [8.23, 'journalQuestionSecond'], [9.64, 'journalQuestionThird']],
};
const JOURNAL_CLIPS = new Set([...Object.values(CLUES), ...Object.values(RECORDING_TAILS)]
  .map(({ clip }) => clip).filter(Boolean));
const ENDINGS = {
  held: { title: 'endHeldTitle', caption: 'endHeldCaption', story: 'endHeldStory', clip: 'hold' },
  backup: { title: 'endBackupTitle', caption: 'winnerBackupCaption', story: 'endBackupStory', clip: 'backupRestart' },
  clean: { title: 'endCleanTitle', caption: 'endCleanCaption', story: 'endCleanStory', clip: 'clean' },
};
const EXPLAINED_ENDINGS = {
  held: { caption: 'endHeldKnownCaption', story: 'endHeldKnownStory', clip: 'holdKnown' },
  backup: { story: 'endBackupKnownStory', clip: 'backupRestartKnown' },
};
const LOOP_GOALS = {
  clean: { label: 'goalClean', endingLabel: 'endingRouteClean', startLabel: 'endingStartClean', tip: 'goalCleanTip' },
  backup: { label: 'goalBackup', endingLabel: 'endingRouteBackup', startLabel: 'endingStartBackup', tip: 'goalBackupTip' },
  held: { label: 'goalHeld', endingLabel: 'goalHeld', startLabel: 'endingStartHeld', tip: 'goalHeldTip' },
};
const WINNER_BEATS = ['announce', 'winnerReaction'];
const ENDING_BEATS = {
  clean: WINNER_BEATS,
  backup: WINNER_BEATS,
  held: ['notice', 'received', 'heldAnswer'],
};
const RESULT_SCENES = {
  clean: { text: 'cleanResultScene', clip: 'closeClean' },
  backup: { text: 'backupResultScene', clip: 'closeBackup' },
  held: { text: 'heldResultScene', clip: 'holdAnswer' },
};
const QUIZ = {
  clean: { options: ['optionThermometer', 'optionScale', 'optionVane'], submitted: [1, 2], correct: 2,
    reasons: ['gradeCleanBlueReason', 'gradeCleanYellowReason'], question: 'gradeCleanQuestion', hint: 'gradeCleanHint' },
  backup: { options: ['optionSolid', 'optionLiquid', 'optionGas'], submitted: [0, 1], correct: 0,
    reasons: ['gradeBackupBlueReason', 'gradeBackupYellowReason'], question: 'gradeBackupQuestion', hint: 'gradeBackupHint' },
};
const TEAMS = ['blue', 'yellow'];
// Cue positions follow the team-name onset in the shipped announcement recordings.
const WINNER_ANNOUNCEMENTS = {
  clean: { clip: 'winnerLive', caption: 'winnerLiveCaption', nameAt: 1.52, duration: 2.664 },
  backup: { clip: 'winnerBackup', caption: 'winnerBackupCaption', nameAt: 1.62, duration: 2.736 },
};
// These ranges follow the two voices in each classroom reaction recording.
const WINNER_REACTIONS = {
  clean: { clip: 'cleanReactions', winner: 'yellow', winningLine: 'cleanYellowReaction', otherLine: 'cleanBlueReaction', firstVoice: [.25, 1.34], secondVoice: [2.02, 6.36] },
  backup: { clip: 'backupReactions', winner: 'blue', winningLine: 'backupBlueReaction', otherLine: 'backupYellowReaction', firstVoice: [.25, 3.01], secondVoice: [3.69, 7.92] },
};
const CLASSROOM_BEATS = ['received', 'solving', 'first', 'ready'];
const CLASSROOM_DELAYS = [1000, 1750, 1400];
const OPTION_NUMBER = ['①', '②', '③'];
const INTRO_SHOTS = [
  { at: 0, clock: '12:40', shot: 'future', caption: 'introHook' },
  { at: 900, clock: '12:40', shot: 'future', caption: 'future', clip: 'future' },
  { at: 10600, clock: '12:32', shot: 'shift', caption: 'introShift' },
  { at: 12100, clock: '12:32', shot: 'studio', caption: 'opening', clip: 'opening' },
  { at: 16900, clock: '12:32', shot: 'studio', caption: 'introFinal' },
];

const newRun = () => ({
  elapsed: 0, room: 'studio', goal: '', mic: true, queued: false, leaked: false, leakMicOff: false,
  assigned: false, handoffPending: false, handoffCheckpoint: null, backup: false, returned: false, briefed: false,
  previewChecked: false, classroomsReady: false, swapBriefPending: false, questionDelivered: false, classroomAnswersReady: false,
  answersClosed: false, checked: false, gradeHint: false, announcementReady: false,
  outcome: '', endingCheckpoint: null, incidentCheckpoint: null, incidentPreviousCheckpoint: null,
  incidentManualCheckpoint: null, archiveCheckpoint: null,
  backupGradePending: false, backupQuestionDelivered: false, message: '', log: [],
});
const $ = (id) => document.getElementById(id);
const clock = (elapsed) => '12:' + (32 + elapsed);
const actionButton = (id) => document.querySelector(`[data-action="${id}"]`);
const primaryAction = () => document.querySelector('[data-primary="true"]');
const actionTitle = (button) => button?.querySelector('.action-top strong')?.textContent;

function readIncidentCheckpoint(position) {
  if (!INCIDENT_BEATS.some((beat) => beat.phase === position?.phase)
    || !Number.isFinite(position.seconds) || position.seconds < 0 || position.seconds > 30) return null;
  const { phase, seconds } = position;
  return position.userPaused === true ? { phase, seconds, userPaused: true } : { phase, seconds };
}

function load() {
  const fresh = {
    version: 2, loop: 1, known: ['future'], unlocked: [], compared: false, proofMicOff: false, seen: false,
    firstBroadcastHeld: false, epilogueSeen: false,
    language: 'ko', sound: false, previous: null, leakOrigin: '', journalPositions: {}, journalLastClip: '',
    endingRecords: {}, epilogueProgress: 'record', run: newRun(),
  };
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!saved || (saved.version !== 1 && saved.version !== fresh.version)) return fresh;
    for (const flag of ['compared', 'proofMicOff', 'seen', 'sound', 'epilogueSeen', 'firstBroadcastHeld']) fresh[flag] = saved[flag] === true;
    if (saved.language === 'en') fresh.language = 'en';
    if (Number.isSafeInteger(saved.loop) && saved.loop > 0) fresh.loop = saved.loop;
    if (JOURNAL_CLIPS.has(saved.journalLastClip)) fresh.journalLastClip = saved.journalLastClip;
    if (saved.epilogueProgress === 'archive') fresh.epilogueProgress = 'archive';
    for (const clip of JOURNAL_CLIPS) {
      const seconds = saved.journalPositions?.[clip];
      if (Number.isFinite(seconds) && seconds > 0 && seconds <= 60) fresh.journalPositions[clip] = seconds;
    }
    if (Array.isArray(saved.known)) fresh.known = [...new Set([...fresh.known, ...saved.known.filter((id) => Object.hasOwn(CLUES, id))])];
    if (['future', 'rewound'].includes(saved.leakOrigin)) fresh.leakOrigin = saved.leakOrigin;
    if (fresh.known.includes('schedule') && !fresh.known.includes('finalQuestion')) fresh.known.push('finalQuestion');
    if (Array.isArray(saved.unlocked)) fresh.unlocked = [...new Set(saved.unlocked.filter((id) => Object.hasOwn(ENDINGS, id)))];
    for (const kind of fresh.unlocked) {
      const entry = saved.endingRecords?.[kind];
      if (!Number.isInteger(entry?.loop) || entry.loop < 1 || entry.loop > fresh.loop
        || !Number.isInteger(entry.minute) || entry.minute <= CUE_TIME || entry.minute > LIMIT) continue;
      const decision = ['endHeldByChoice', 'endHeldMissedDeparture', 'endHeldMissedAirtime'].includes(entry.decision)
        ? entry.decision : '';
      fresh.endingRecords[kind] = { loop: entry.loop, minute: entry.minute, briefed: entry.briefed === true, decision };
    }
    const previous = saved.previous;
    if (Number.isInteger(previous?.minute) && previous.minute >= 0 && previous.minute <= LIMIT
      && Object.hasOwn(SCHOOL_COPY, previous.text)) {
      fresh.previous = { minute: previous.minute, text: previous.text };
      if (Object.hasOwn(LOOP_GOALS, previous.experiment?.goal) && Object.hasOwn(SCHOOL_COPY, previous.experiment.tip)) {
        fresh.previous.experiment = previous.experiment;
      }
    }
    const run = saved.run;
    if (!run || !Number.isInteger(run.elapsed) || run.elapsed < 0 || run.elapsed > LIMIT
      || (run.room !== 'studio' && run.room !== 'hall') || (run.outcome && !Object.hasOwn(ENDINGS, run.outcome))) return fresh;
    fresh.run = { ...fresh.run, ...run };
    fresh.run.gradeHint = run.gradeHint === true;
    fresh.run.handoffCheckpoint = run.handoffPending && Number.isFinite(run.handoffCheckpoint)
      && run.handoffCheckpoint >= 0 && run.handoffCheckpoint <= 13 ? run.handoffCheckpoint : null;
    const checkpoint = run.endingCheckpoint;
    fresh.run.endingCheckpoint = ENDING_BEATS[run.outcome]?.includes(checkpoint?.beat)
      && Number.isInteger(checkpoint.minute) && checkpoint.minute >= CUE_TIME + 1 && checkpoint.minute <= LIMIT
      ? { beat: checkpoint.beat, minute: checkpoint.minute } : null;
    if (fresh.run.endingCheckpoint?.beat === 'announce' && Number.isFinite(checkpoint.announcementSeconds)
      && checkpoint.announcementSeconds >= 0 && checkpoint.announcementSeconds <= WINNER_ANNOUNCEMENTS[run.outcome].duration) {
      fresh.run.endingCheckpoint.announcementSeconds = checkpoint.announcementSeconds;
    }
    const atLeak = run.elapsed === CUE_TIME && run.leaked && !run.assigned && !run.outcome;
    fresh.run.incidentCheckpoint = atLeak ? readIncidentCheckpoint(run.incidentCheckpoint) : null;
    fresh.run.incidentPreviousCheckpoint = atLeak ? readIncidentCheckpoint(run.incidentPreviousCheckpoint) : null;
    const manual = [fresh.run.incidentCheckpoint, fresh.run.incidentPreviousCheckpoint].find((position) => position?.userPaused);
    fresh.run.incidentManualCheckpoint = atLeak ? readIncidentCheckpoint(run.incidentManualCheckpoint) ?? manual ?? null : null;
    fresh.run.archiveCheckpoint = null;
    const archive = run.archiveCheckpoint;
    if (WINNER_ANNOUNCEMENTS[run.outcome] && WINNER_BEATS.includes(archive?.beat)) {
      const positions = {};
      for (const beat of WINNER_BEATS) {
        const entry = archive.positions?.[beat];
        if (!Number.isFinite(entry?.seconds) || entry.seconds < 0 || entry.seconds > 60) continue;
        const duration = Number.isFinite(entry.duration) && entry.duration > 0 && entry.duration <= 60 ? entry.duration : 0;
        positions[beat] = { seconds: duration ? Math.min(entry.seconds, duration) : entry.seconds, duration, ended: entry.ended === true };
      }
      fresh.run.archiveCheckpoint = { beat: archive.beat, open: archive.open === true, positions };
    }
    if (!Object.hasOwn(LOOP_GOALS, run.goal)) fresh.run.goal = '';
    if (run.winnerCard) fresh.run.announcementReady = true;
    if (inAnnouncementStandby(fresh.run)) fresh.run.mic = false;
    if (run.checked) fresh.run.answersClosed = true;
    if (run.queued && run.elapsed > CUE_TIME) fresh.run.questionDelivered = true;
    if (run.backupGradePending && !Object.hasOwn(run, 'backupQuestionDelivered')) fresh.run.backupQuestionDelivered = true;
    if (!Object.hasOwn(run, 'classroomAnswersReady') && (fresh.run.questionDelivered || run.backupGradePending)) {
      fresh.run.classroomAnswersReady = true;
    }
    if (saved.version === 1 && run.queued) fresh.run.briefed = true;
    if (run.leaked && !fresh.known.includes('leak')) fresh.known.push('leak');
    fresh.run.log = Array.isArray(run.log) ? run.log.filter((entry) =>
      Number.isInteger(entry?.minute) && entry.minute >= 0 && entry.minute <= LIMIT && Object.hasOwn(SCHOOL_COPY, entry.text)).slice(-20) : [];
    if (run.outcome === 'backup') {
      for (const entry of fresh.run.log) {
        if (entry.text === 'backupClip') entry.minute = LIMIT - 1;
      }
    }
    if (fresh.known.includes('proof') && !Object.hasOwn(saved, 'proofMicOff')) {
      const proofIndex = fresh.run.log.findIndex((entry) => entry.text === 'logProof');
      if (proofIndex >= 0) {
        fresh.proofMicOff = fresh.run.log.slice(0, proofIndex)
          .some((entry) => entry.text === 'micMessage' || entry.text === 'logLeakOff');
      }
    }
    if (run.leaked) fresh.leakOrigin = 'rewound';
    else if (!fresh.leakOrigin && fresh.run.log.some((entry) => entry.text === 'excerptLogged')) fresh.leakOrigin = 'future';
    return fresh;
  } catch {
    return fresh;
  }
}

const game = load();
const langParam = new URLSearchParams(location.search).get('lang');
if (langParam === 'en' || langParam === 'ko') game.language = langParam;
let audio;
let manualRecording;
let intro;
let endingScene;
let rememberedArchive;
let classroomScene;
let announcementSignal = 0;
let epilogueScene = 'record';
let incidentScene;
let restoringIncidentRun;
let incidentRestoreFailed = false;
let handoffTimer;
let handoffPlayback;
let handoffWaiting = game.run.handoffPending && game.seen;
let handoffLoading = false;
let journalTrack;
let recordingSource;
let journalExitFocus;
let journalOpener;
let journalHadProof;
let endingRecordsReturn;
let monitorSelection;
let pendingInvestigation;
const selected = new Set(game.compared ? MATCHING_RECORDINGS.filter((id) => game.known.includes(id)) : []);
const mobileClock = window.matchMedia('(max-width: 700px), (max-height: 500px) and (pointer: coarse)');
const mobileActions = $('mobile-actions');
const otherActions = $('other-actions-dialog');
const investigationConfirm = $('investigation-confirm');
let dockedControls = [];
let comparisonFeedback = '';
let selectedSource = '';
let replacementRecording;

const t = (key, ...args) => (SCHOOL_COPY[key]?.[game.language === 'en' ? 1 : 0] || '').replace(/\{(\d+)\}/g, (_, index) => args[index] ?? '');
const known = (id) => game.known.includes(id);
function learn(id) { if (!known(id)) game.known.push(id); }
let resettingProgress = false;
let saveFailed = false;
function save() {
  if (resettingProgress) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(game));
    saveFailed = false;
  } catch {
    saveFailed = true; // Play continues with this session’s state.
  }
}
function node(tag, value = '', className = '') {
  const element = document.createElement(tag);
  element.textContent = value;
  if (className) element.className = className;
  return element;
}
function text(id, key, ...args) { $(id).textContent = t(key, ...args); }

function setRecordingStatus(state) {
  const { button, label, name, icon } = manualRecording;
  button.dataset.recordingState = state === 'recordingStop' ? 'playing' : 'loading';
  label.textContent = t(state);
  if (icon) icon.textContent = '■';
  if (name !== null) button.setAttribute('aria-label', t(state) + ' · ' + name);
}

function clearRecordingStatus() {
  if (!manualRecording) return;
  const { button, label, originalText, name, icon } = manualRecording;
  delete button.dataset.recordingState;
  label.textContent = originalText;
  if (icon) icon.textContent = '▶';
  if (name !== null) button.setAttribute('aria-label', name);
  manualRecording = null;
}

function updateIncidentScene() {
  if (document.body.dataset.relay === 'true' && canStartBackup(game.run)) renderScene();
}

const audioSource = (id) => 'audio/school-' + AUDIO[id] + '.mp3';

function stopAudio(keepIncident = false) {
  audio?.pause();
  audio = null;
  clearRecordingStatus();
  if (incidentScene && !keepIncident) {
    clearTimeout(incidentScene.timer);
    if (incidentScene.source) URL.revokeObjectURL(incidentScene.source);
    incidentScene = null;
    if (game.run.incidentCheckpoint) {
      game.run.incidentCheckpoint = null;
      save();
    }
    updateIncidentScene();
  }
}

function stopRecording(button, keepIncident = false) {
  if (manualRecording?.button !== button) return false;
  stopAudio(keepIncident);
  return true;
}

function playAudio(id, explicit = false, after = null, options = {}) {
  const { button = null, onError, keepIncident = false, keepTimeWhenMuted = false, preparedPlayer } = options;
  stopAudio(keepIncident);
  if ((!game.sound && !explicit && !keepTimeWhenMuted) || !AUDIO[id]) return;
  const player = preparedPlayer ?? new Audio(audioSource(id));
  player.muted = keepTimeWhenMuted && !game.sound && !explicit;
  audio = player;
  if (button) {
    const label = button.id === 'monitor' ? $('monitor-label') : button;
    manualRecording = {
      button, label, originalText: label.textContent,
      name: button.getAttribute('aria-label'), icon: button.querySelector('.play-symbol'),
    };
    setRecordingStatus('recordingLoading');
    player.addEventListener('playing', () => {
      if (audio === player) setRecordingStatus('recordingStop');
    }, { once: true });
    player.addEventListener('pause', () => {
      if (audio === player && player.paused && !player.ended) stopAudio(keepIncident && incidentScene?.player !== player);
    });
  }
  const fail = () => {
    if (audio !== player || (!button && !onError)) return;
    stopAudio(keepIncident);
    onError?.();
  };
  if (button || onError) player.addEventListener('error', fail, { once: true });
  if (after || button) player.addEventListener('ended', () => {
    if (audio !== player) return;
    if (button) clearRecordingStatus();
    after?.();
  }, { once: true });
  player.play().catch(fail);
  return player;
}
function toggleSound() {
  game.sound = !game.sound;
  save();
  renderSound();
  if (manualRecording || journalTrack) return;
  if (incidentScene) {
    const scene = incidentScene;
    const player = scene.player;
    if (!scene.replay && player) {
      player.muted = !game.sound;
      if (game.sound && scene.audioStarted) {
        const remaining = incidentPlaybackLimit(player);
        if (scene.paused) scene.remaining = remaining;
        else scheduleIncidentBeat(scene, scene.advance, remaining);
      }
    }
    return;
  }
  if (game.run.handoffPending) {
    if (audio) audio.muted = !game.sound;
    return;
  }
  const scene = endingScene;
  if (scene?.replay) {
    setArchiveAutoSpeech(scene);
    return;
  }
  if (scene?.beat === 'announce' && scene.announcementPlayer) {
    scene.announcementPlayer.muted = !game.sound;
    return;
  }
  if (!game.sound) {
    const reactionTime = scene?.reactionPlayback?.player === audio ? audio?.currentTime : undefined;
    stopAudio();
    if (reactionTime !== undefined) showReactionSpeakers(scene, null, reactionTime);
  }
  if (game.sound && !intro && !$('epilogue').open) {
    if (scene?.beat === 'winnerReaction') playClassroomReactions(scene);
    else if (game.run.swapBriefPending) playSwapBrief();
    else if (awaitingQuestion(game.run)) playQuestion();
    else if (endingScene?.beat === 'question') playAudio('backup');
  }
}
function renderSound() {
  for (const id of ['sound', 'intro-sound']) {
    $(id).setAttribute('aria-pressed', String(game.sound));
    text(id, game.sound ? 'soundOn' : 'soundOff');
  }
}

function record(key, minute = game.run.elapsed) { game.run.log.push({ minute, text: key }); }
function recordBackupBeat(key, minute) {
  if (!game.run.log.some((entry) => entry.text === key)) record(key, minute);
}

const awaitingQuestion = (run) => run.queued && run.elapsed === CUE_TIME && !run.swapBriefPending && !run.questionDelivered && !run.outcome;
function confirmQuestionDelivery(run = game.run) {
  if (run !== game.run || !awaitingQuestion(run)) return;
  stopAudio();
  monitorSelection = null;
  run.questionDelivered = true;
  record('logClean');
  save();
  startClassrooms('clean');
}

function playQuestion(explicit = false, button = null) {
  const run = game.run;
  playAudio('question', explicit, () => confirmQuestionDelivery(run), { button });
}

function startQueuedQuestion(run = game.run) {
  if (game.run !== run || !run.swapBriefPending) return;
  run.swapBriefPending = false;
  record('logQuestionStarted');
  save();
  render();
  playQuestion();
  revealPanel($('scene'));
  if (!$('journal').open && !$('review-dialog').open) {
    actionButton('confirmQuestion')?.focus({ preventScroll: true });
  }
}

function playSwapBrief() {
  const run = game.run;
  playAudio('swapBrief', false, () => startQueuedQuestion(run));
}

function inAnnouncementStandby(run) {
  return run.queued && run.checked && !run.outcome && run.elapsed >= LIMIT - 2;
}

function awaitingAnnouncementCheck(run) {
  return inAnnouncementStandby(run) && run.elapsed === LIMIT - 2 && !run.announcementReady;
}

function startAnnouncementSignals(run) {
  announcementSignal = 0;
  const stillWaiting = () => game.run === run && awaitingAnnouncementCheck(run);
  const canPlay = () => !intro && !$('journal').open && !$('review-dialog').open;
  const showBoth = () => {
    if (!stillWaiting() || announcementSignal !== 1) return;
    announcementSignal = 2;
    render();
    if (canPlay()) {
      playAudio('readyBlue');
      actionButton('confirmAnnouncement')?.focus({ preventScroll: true });
    }
  };
  setTimeout(() => {
    if (!stillWaiting()) return;
    announcementSignal = 1;
    render();
    const player = canPlay() && playAudio('readyYellow', false, showBoth);
    setTimeout(showBoth, player ? 5600 : 1500);
  }, 780);
}

const incidentPlaybackLimit = (player) => Number.isFinite(player.duration)
  ? (Math.max(0, player.duration - player.currentTime) + 2) * 1000 : 12000;

function scheduleIncidentBeat(scene, advance, delay) {
  clearTimeout(scene.timer);
  scene.next = advance;
  scene.deadline = performance.now() + delay;
  scene.timer = setTimeout(() => {
    if (incidentScene === scene && !scene.paused) advance();
  }, delay);
}

function incidentPosition() {
  if (!incidentScene) return game.run.incidentCheckpoint;
  const { phase, player, userPaused } = incidentScene;
  const seconds = player?.currentTime || 0;
  return userPaused ? { phase, seconds, userPaused: true } : { phase, seconds };
}

function rememberIncident(byChoice = false) {
  if (!incidentScene || !canStartBackup(game.run)) return;
  game.run.incidentCheckpoint = incidentPosition();
  if (byChoice) game.run.incidentManualCheckpoint = game.run.incidentCheckpoint;
  save();
}

const savedIncident = () => !incidentScene && canStartBackup(game.run) ? game.run.incidentCheckpoint : null;

function pauseIncident(byChoice = false) {
  const scene = incidentScene;
  if (!scene || !canStartBackup(game.run)) return false;
  if (byChoice) scene.userPaused = true;
  if (scene.paused) {
    if (byChoice) rememberIncident(true);
    return true;
  }
  scene.paused = true;
  scene.remaining = Math.max(0, scene.deadline - performance.now());
  clearTimeout(scene.timer);
  if (scene.player && audio === scene.player) {
    scene.recording = manualRecording;
    audio = null;
    scene.player.pause();
    clearRecordingStatus();
  }
  rememberIncident(byChoice);
  updateIncidentScene();
  return true;
}

function resumeIncident(byChoice = false) {
  const scene = incidentScene;
  if (!scene?.paused || (scene.userPaused && !byChoice) || document.querySelector('dialog[open]')) return;
  scene.paused = false;
  scene.userPaused = false;
  if (!canStartBackup(game.run)) { stopAudio(); return; }
  const { player, recording } = scene;
  if (byChoice) {
    scene.replay = true;
    if (player) {
      player.muted = false;
      if (scene.audioStarted) scene.remaining = incidentPlaybackLimit(player);
    }
  }
  scene.recording = null;
  if (player?.ended) { scene.advance(); return; }
  if (player?.error) { scene.read(); return; }
  if (player) {
    audio = player;
    manualRecording = recording;
    if (manualRecording) setRecordingStatus('recordingLoading');
    player.play().then(() => {
      if (audio === player && manualRecording) setRecordingStatus('recordingStop');
    }).catch(() => {
      if (incidentScene !== scene || audio !== player) return;
      stopAudio(true);
      scene.read();
    });
  }
  scheduleIncidentBeat(scene, scene.next, scene.remaining);
  updateIncidentScene();
}

function playIncident(explicit = false, button = null, checkpoint = null, restoredAudio = null) {
  stopAudio();
  incidentRestoreFailed = false;
  const firstBeat = checkpoint ? INCIDENT_BEATS.findIndex((beat) => beat.phase === checkpoint.phase) : 0;
  const scene = { phase: INCIDENT_BEATS[firstBeat].phase, replay: explicit, timer: 0, source: restoredAudio?.source };
  incidentScene = scene;
  updateIncidentScene();
  function playBeat(index) {
    if (incidentScene !== scene) return;
    clearTimeout(scene.timer);
    const beat = INCIDENT_BEATS[index];
    if (!beat) { stopAudio(); return; }
    if (index !== firstBeat && scene.source) {
      URL.revokeObjectURL(scene.source);
      scene.source = null;
    }
    const show = () => {
      if (incidentScene !== scene) return;
      scene.phase = beat.phase;
      updateIncidentScene();
    };
    const advance = () => playBeat(index + 1);
    const read = () => {
      if (incidentScene !== scene) return;
      scene.player = null;
      if (!canStartBackup(game.run)) { stopAudio(); return; }
      show();
      scheduleIncidentBeat(scene, advance, beat.readTime);
    };
    scene.advance = advance;
    scene.read = read;
    scene.audioStarted = false;
    const player = scene.player = playAudio(beat.clip, scene.replay, advance, {
      button, onError: read, keepIncident: true, keepTimeWhenMuted: true,
      preparedPlayer: index === firstBeat ? restoredAudio?.player : null,
    });
    if (!player) { read(); return; }
    scheduleIncidentBeat(scene, () => {
      if (audio !== player) return;
      stopAudio(true);
      read();
    }, 3800);
    player.addEventListener('playing', () => {
      if (incidentScene !== scene || audio !== player) return;
      scene.audioStarted = true;
      show();
      scheduleIncidentBeat(scene, advance, player.muted ? beat.readTime : incidentPlaybackLimit(player));
    }, { once: true });
  }
  playBeat(firstBeat);
}

async function loadRecordingAt(clip, seconds) {
  // The public host can return a whole file for a range request. A local blob supports seeking.
  const response = await fetch(audioSource(clip));
  if (!response.ok) throw new Error('Could not load recording');
  const source = URL.createObjectURL(await response.blob());
  try {
    const player = new Audio();
    player.preload = 'auto';
    await new Promise((resolve, reject) => {
      player.addEventListener('loadedmetadata', resolve, { once: true });
      player.addEventListener('error', reject, { once: true });
      player.src = source;
    });
    await new Promise((resolve, reject) => {
      player.addEventListener('seeked', resolve, { once: true });
      player.addEventListener('error', reject, { once: true });
      player.currentTime = Math.min(seconds, Math.max(0, player.duration - .05));
      if (!player.seeking) resolve();
    });
    return { player, source };
  } catch (error) {
    URL.revokeObjectURL(source);
    throw error;
  }
}

async function resumeSavedIncident(checkpoint) {
  const run = game.run;
  if (!checkpoint.seconds) { playIncident(true, null, checkpoint); return; }
  const { clip } = INCIDENT_BEATS.find((beat) => beat.phase === checkpoint.phase);
  restoringIncidentRun = run;
  incidentRestoreFailed = false;
  renderScene();
  let prepared;
  try {
    prepared = await loadRecordingAt(clip, checkpoint.seconds);
    if (game.run !== run || savedIncident() !== checkpoint || document.querySelector('dialog[open]')) return;
    playIncident(true, null, checkpoint, prepared);
    prepared = null;
  } catch {
    if (game.run === run) incidentRestoreFailed = true;
  } finally {
    if (prepared) URL.revokeObjectURL(prepared.source);
    if (restoringIncidentRun === run) restoringIncidentRun = null;
    if (game.run === run) renderScene();
  }
}

function endingFor(run) {
  const basic = ENDINGS[run.outcome];
  if (!basic) return null;
  const explained = run.briefed ? EXPLAINED_ENDINGS[run.outcome] : null;
  const ending = explained ? { ...basic, ...explained } : basic;
  if (run.outcome !== 'held') return ending;
  if (missedBackupAirtime(run)) return { ...ending, story: 'endHeldMissedAirtime', next: 'rewindAirtimeHint' };
  const missedDeparture = run.log.some((entry) => entry.text === 'logBackupClosed');
  return {
    ...ending,
    decision: missedDeparture ? 'endHeldMissedDeparture' : 'endHeldByChoice',
    story: !explained && !run.leakMicOff ? 'endHeldOther' : ending.story,
    next: missedDeparture ? 'rewindBackupHint' : '',
  };
}

function replayEnding(run, button) {
  const ending = endingFor(run);
  if (!ending) return;
  const play = (id, after = null) => playAudio(id, true, after, { button });
  const close = () => play(RESULT_SCENES[run.outcome].clip);
  const playWinner = () => play(WINNER_ANNOUNCEMENTS[run.outcome].clip,
    () => play(WINNER_REACTIONS[run.outcome].clip, close));
  if (run.outcome === 'clean') { playWinner(); return; }
  play(ending.clip, () => {
    if (run.outcome === 'held') play('holdStudent', close);
    else play('backup', playWinner);
  });
}

function briefJiu(run) {
  if (!known('proof') || run.briefed) return;
  run.briefed = true;
  record('logBriefed');
}

const handoffClip = (run) => run.briefed ? 'handoffLiveKnown' : 'handoffLive';

function clearHandoffPlayback() {
  clearTimeout(handoffTimer);
  if (handoffPlayback?.source) URL.revokeObjectURL(handoffPlayback.source);
  handoffPlayback = null;
}

function finishHandoff(run, skipped = false) {
  if (run !== game.run || !run.handoffPending) return;
  stopAudio();
  clearHandoffPlayback();
  handoffWaiting = false;
  handoffLoading = false;
  run.handoffPending = false;
  run.handoffCheckpoint = null;
  run.message = skipped ? 'handoffSkippedScene' : 'handoffStandbyScene';
  record(run.message);
  save();
  render();
  revealPanel($('scene'));
  actionButton('getBackup')?.focus({ preventScroll: true });
}

function playHandoffNotice(run, prepared = null, resumed = false) {
  clearHandoffPlayback();
  handoffWaiting = false;
  handoffLoading = false;
  const done = () => finishHandoff(run);
  const onError = () => {
    clearHandoffPlayback();
    if (resumed) {
      handoffWaiting = true;
      render();
    } else {
      handoffTimer = setTimeout(done, run.briefed ? 7800 : 6300);
    }
  };
  const player = playAudio(handoffClip(run), false, done, {
    keepTimeWhenMuted: true, onError, preparedPlayer: prepared?.player,
  });
  handoffPlayback = { player, source: prepared?.source };
  handoffTimer = setTimeout(done, 12500);
  render();
  revealPanel($('scene'));
  if (resumed) $('handoff-skip').focus({ preventScroll: true });
}

$('handoff-resume').addEventListener('click', async () => {
  const run = game.run;
  if (!run.handoffPending || !handoffWaiting || handoffLoading) return;
  const seconds = run.handoffCheckpoint ?? 0;
  if (!seconds) { playHandoffNotice(run, null, true); return; }
  handoffLoading = true;
  renderScene();
  let prepared;
  try {
    prepared = await loadRecordingAt(handoffClip(run), seconds);
    if (game.run !== run || !run.handoffPending) return;
    playHandoffNotice(run, prepared, true);
    prepared = null;
  } catch {
    if (game.run === run && run.handoffPending) {
      handoffLoading = false;
      renderScene();
    }
  } finally {
    if (prepared) URL.revokeObjectURL(prepared.source);
  }
});
$('handoff-skip').addEventListener('click', () => finishHandoff(game.run, true));

function askAboutEnvelope() {
  const run = game.run;
  run.message = 'teacherEnvelopeReply';
  record(run.message);
  save();
  render();
  playAudio('teacherEnvelope');
  primaryAction()?.focus({ preventScroll: true });
}

const canStartBackup = (run) => run.leaked && !run.assigned && !run.outcome && run.elapsed === CUE_TIME;
const missedBackup = (run) => run.leaked && !run.assigned && run.elapsed > CUE_TIME;
const lastBackupChance = (run) => run.returned && !run.outcome && run.elapsed === LIMIT - 1;
const missedBackupAirtime = (run) => run.log.some(({ minute, text }) =>
  text === 'logBackupAirtimeMissed' || (run.returned && run.outcome === 'held' && minute === LIMIT &&
    (text === 'practiceMessage' || text === 'scheduleMessage')));
function learnSchedule() {
  learn('schedule');
  learn('finalQuestion');
}

function clearSceneTimers(scene) {
  scene.timers.forEach(clearTimeout);
  scene.timers.length = 0;
}

function later(scene, delay, action) {
  scene.timers.push(setTimeout(() => {
    if (endingScene === scene) action();
  }, delay));
}

function commitEnding(run) {
  if (!game.unlocked.includes(run.outcome)) game.unlocked.push(run.outcome);
  const ending = endingFor(run);
  const decision = ending.story === 'endHeldMissedAirtime' ? ending.story : ending.decision ?? '';
  game.endingRecords[run.outcome] = { loop: game.loop, minute: endingScene.minute, briefed: run.briefed, decision };
  record(ENDINGS[run.outcome].title);
  save();
}

function finishEndingScene(playClosing = true) {
  const r = game.run;
  const scene = endingScene;
  const replay = scene.replay;
  clearSceneTimers(scene);
  endingScene = null;
  if (replay) {
    rememberedArchive = scene;
    pauseArchive(scene);
    rememberArchive(scene, false);
  } else {
    r.endingCheckpoint = null;
    stopAudio();
    save();
  }
  render();
  revealPanel($('ending-heading'), true);
  $(replay ? 'replay-announcement' : 'ending-title').focus({ preventScroll: true });
  if (!replay && playClosing) playAudio(RESULT_SCENES[r.outcome].clip);
}

function openBackupGrading(scene) {
  clearSceneTimers(scene);
  stopAudio();
  scene.beat = 'answers';
  scene.minute = LIMIT;
  render();
  focusGradeCard();
}

function startClassrooms(kind) {
  const run = game.run;
  const ending = kind === 'backup' ? endingScene : null;
  if (ending) {
    clearSceneTimers(ending);
    stopAudio();
    ending.beat = 'classrooms';
    run.backupQuestionDelivered = true;
    save();
  }
  const scene = { kind, phase: 'received' };
  classroomScene = scene;
  function showPhase(index) {
    if (game.run !== run || classroomScene !== scene) return;
    scene.phase = CLASSROOM_BEATS[index];
    if (scene.phase === 'ready') {
      run.classroomAnswersReady = true;
      if (ending) {
        ending.minute = LIMIT;
        recordBackupBeat('logBackupBothAnswers', ending.minute);
        later(ending, 850, () => openBackupGrading(ending));
      }
      save();
    } else if (ending && scene.phase === 'solving') {
      playEndingBeat(ending, 'backupClassroom', game.sound ? 5500 : 3200, () => showPhase(index + 1));
    } else {
      if (ending && scene.phase === 'first') {
        recordBackupBeat('logBackupFirstAnswer', ending.minute);
        save();
      }
      setTimeout(() => showPhase(index + 1), CLASSROOM_DELAYS[index]);
    }
    render();
    if (scene.phase === 'ready' && !ending && !$('journal').open && !$('review-dialog').open) {
      actionButton('closeAnswers')?.focus({ preventScroll: true });
    }
  }
  const firstAnswerLogged = ending && run.log.some((entry) => entry.text === 'logBackupFirstAnswer');
  showPhase(firstAnswerLogged ? CLASSROOM_BEATS.indexOf('first') : 0);
}

function playBackupExplanation(scene) {
  playEndingBeat(scene, endingFor(game.run).clip, game.sound ? 7600 : 2300, () => showBackupQuestion(scene));
}

function showBackupQuestion(scene) {
  clearSceneTimers(scene);
  scene.beat = 'question';
  recordBackupBeat('logBackup', scene.minute);
  recordBackupBeat('backupClip', scene.minute);
  save();
  render();
  revealPanel($('ending'));
  $('ending-title').focus({ preventScroll: mobileClock.matches });
  playAudio('backup');
}

function playEndingBeat(scene, clip, duration, next) {
  const advance = () => {
    clearSceneTimers(scene);
    next();
  };
  const player = playAudio(clip, false, advance);
  later(scene, player ? duration + 1800 : duration, advance);
}

function checkpointEnding(scene) {
  game.run.endingCheckpoint = { beat: scene.beat, minute: scene.minute };
  if (scene.beat === 'announce') {
    game.run.endingCheckpoint.announcementSeconds = scene.announcementSeconds ?? 0;
  }
}

function playHoldNotice(scene) {
  const r = game.run;
  const duration = game.sound ? (r.briefed ? 10000 : 8500) : 5300;
  render();
  revealPanel($('ending'));
  $('ending-title').focus({ preventScroll: true });
  playEndingBeat(scene, endingFor(r).clip, duration, () => showHoldReceipts(scene));
}

function showHoldReceipts(scene) {
  clearSceneTimers(scene);
  scene.beat = 'received';
  checkpointEnding(scene);
  save();
  render();
  revealPanel($('ending'));
  playEndingBeat(scene, 'holdStudent', 3800, () => showHoldAnswer(scene));
}

function showHoldAnswer(scene) {
  clearSceneTimers(scene);
  scene.beat = 'heldAnswer';
  checkpointEnding(scene);
  save();
  render();
  revealPanel($('ending'));
  playEndingBeat(scene, 'holdAnswer', game.sound ? 10800 : 4300, () => finishEndingScene(false));
}

function renderReactionSpeaker(team) {
  $('relay-rooms').dataset.speaker = team;
  for (const id of ['winner-room', 'other-room']) {
    const room = $(id);
    room.toggleAttribute('data-speaking', Boolean(team && room.dataset.team === team));
  }
  const label = team ? t('reactionSpeaking', t(team === 'blue' ? 'classroomBlue' : 'classroomYellow')) : '';
  if ($('reaction-speaker').textContent !== label) $('reaction-speaker').textContent = label;
}

function reactionSpeakerAt(kind, seconds) {
  const { winner, firstVoice, secondVoice } = WINNER_REACTIONS[kind];
  if (seconds >= firstVoice[0] && seconds < firstVoice[1]) return winner;
  if (seconds >= secondVoice[0] && seconds < secondVoice[1]) return winner === 'blue' ? 'yellow' : 'blue';
  return '';
}

function showReactionSpeakers(scene, player, offset = 0) {
  const lastVoiceEnd = WINNER_REACTIONS[scene.kind].secondVoice[1];
  const playback = { player, started: performance.now() - offset * 1000 };
  scene.reactionPlayback = playback;
  const setSpeaker = (team) => {
    if (scene.speaker === team) return;
    scene.speaker = team;
    renderReactionSpeaker(team);
  };
  if (!scene.replay) setSpeaker('');
  function update(now) {
    if (endingScene !== scene || scene.reactionPlayback !== playback) return;
    if (player && (audio !== player || player.ended)) { setSpeaker(''); return; }
    if (scene.replay && player?.paused) return;
    const seconds = player ? player.currentTime : (now - playback.started) / 1000;
    setSpeaker(player?.paused ? '' : reactionSpeakerAt(scene.kind, seconds));
    if (seconds < lastVoiceEnd) requestAnimationFrame(update);
  }
  requestAnimationFrame(update);
}

function playClassroomReactions(scene) {
  const { clip } = WINNER_REACTIONS[scene.kind];
  const player = playAudio(clip, false, null, { onError: () => showReactionSpeakers(scene, null) });
  showReactionSpeakers(scene, player);
}

function archivePosition(track) {
  const player = track?.player;
  return {
    seconds: player?.currentTime ?? track?.position?.seconds ?? 0,
    duration: Number.isFinite(player?.duration) ? player.duration : track?.position?.duration ?? 0,
    ended: player?.ended ?? track?.position?.ended ?? false,
  };
}

const archiveScorePublished = (scene) => scene.beat === 'winnerReaction' || archivePosition(scene.tracks.announce).ended;

function setEndingCaption(key) {
  const line = $('ending-caption-line');
  const caption = t(key);
  if (line.textContent !== caption) line.textContent = caption;
}

function renderWinnerCaption(scene) {
  const { caption, nameAt } = WINNER_ANNOUNCEMENTS[scene.kind];
  const position = scene.replay ? archivePosition(scene.tracks.announce) : null;
  const named = position ? position.ended || position.seconds >= nameAt : scene.winnerNameSpoken;
  setEndingCaption(named ? caption : 'winnerCaptionLead');
}

function followWinnerName(scene, player) {
  const { nameAt } = WINNER_ANNOUNCEMENTS[scene.kind];
  cancelAnimationFrame(scene.winnerFrame);
  const update = () => {
    if (endingScene !== scene || scene.beat !== 'announce' || audio !== player || player.paused) return;
    if (player.currentTime < nameAt) scene.winnerFrame = requestAnimationFrame(update);
    else {
      scene.winnerNameSpoken = true;
      renderWinnerCaption(scene);
    }
  };
  update();
}

function rememberArchive(scene, open = true) {
  const positions = {};
  for (const beat of WINNER_BEATS) {
    if (scene.tracks[beat]) positions[beat] = archivePosition(scene.tracks[beat]);
  }
  game.run.archiveCheckpoint = { open, beat: scene.beat, positions };
  save();
}

function pauseArchive(scene) {
  const track = scene.tracks[scene.beat];
  if (track?.loading) scene.tracks[scene.beat] = { position: track.position };
  scene.reactionPlayback = null;
  stopAudio();
}

function playbackTime(seconds) {
  const time = Math.floor(seconds);
  return Math.floor(time / 60) + ':' + String(time % 60).padStart(2, '0');
}

function renderArchiveTime(scene) {
  const position = archivePosition(scene.tracks[scene.beat]);
  const total = Math.floor(position.duration);
  const elapsed = playbackTime(position.ended && total ? total : position.seconds);
  const value = total ? elapsed + ' / ' + playbackTime(total) : elapsed;
  const counter = $('archive-position');
  if (counter.textContent !== value) counter.textContent = value;
  const label = t('archivePlaybackTime', value);
  if (counter.getAttribute('aria-label') !== label) counter.setAttribute('aria-label', label);
}

function renderArchivePlayback(scene) {
  const track = scene.tracks[scene.beat];
  const player = track?.player;
  const position = archivePosition(track);
  const button = $('replay-scene-audio');
  const restart = $('replay-scene-restart');
  const startKey = scene.beat === 'announce' ? 'archivePlayAnnouncement' : 'archivePlayReactions';
  let state = 'ready';
  let label = startKey;
  if (track?.loading) { state = 'loading'; label = 'archiveAudioLoading'; }
  else if (track?.failed) { state = 'error'; label = 'archiveRetry'; }
  else if (position.ended) { state = 'ended'; label = 'archiveFinished'; }
  else if (player && !player.paused) { state = 'playing'; label = 'archivePause'; }
  else if (position.seconds > 0) { state = 'paused'; label = 'archiveResume'; }
  const focusRestart = state === 'ended' && document.activeElement === button;
  button.dataset.playback = state;
  button.disabled = state === 'loading' || state === 'ended';
  text(button.id, label);
  restart.disabled = state === 'ready' || state === 'loading';
  if (focusRestart) restart.focus({ preventScroll: true });
  text('budget', state === 'playing' ? 'replayRecording' : state === 'paused' ? 'archivePausedClock' : 'archiveIdleClock');
  text('ending-category', state === 'playing' ? 'replayAnnouncementCue' : state === 'paused' ? 'archivePausedCue' : 'archiveIdleCue');
  renderArchiveTime(scene);
  renderRelayScore(archiveScorePublished(scene), true);
  if (scene.beat === 'announce') renderWinnerCaption(scene);
}

async function playArchiveAudio(scene, automatic = false) {
  const beat = scene.beat;
  let track = scene.tracks[beat];
  if (track?.loading) return;
  const isCurrent = () => endingScene === scene && scene.beat === beat && scene.tracks[beat] === track;
  const position = archivePosition(track);
  if (!track?.player || track.failed || position.ended) {
    const clip = beat === 'announce' ? WINNER_ANNOUNCEMENTS[scene.kind].clip : WINNER_REACTIONS[scene.kind].clip;
    if (track?.source) URL.revokeObjectURL(track.source);
    const offset = position.ended ? 0 : position.seconds;
    track = { position: { ...position, seconds: offset, ended: false }, loading: offset > 0 };
    scene.tracks[beat] = track;
    let prepared;
    if (offset > 0) {
      renderArchivePlayback(scene);
      try {
        prepared = await loadRecordingAt(clip, offset);
      } catch {
        track.failed = true;
      }
      track.loading = false;
      if (!isCurrent()) {
        if (prepared) URL.revokeObjectURL(prepared.source);
        return;
      }
      if (track.failed) { renderArchivePlayback(scene); return; }
    }
    track.player = prepared?.player ?? new Audio(audioSource(clip));
    track.source = prepared?.source;
    const { player } = track;
    for (const event of ['loadedmetadata', 'timeupdate']) {
      player.addEventListener(event, () => {
        if (isCurrent()) renderArchiveTime(scene);
      });
    }
    for (const event of ['playing', 'pause', 'ended']) {
      player.addEventListener(event, () => {
        if (!isCurrent()) return;
        renderArchivePlayback(scene);
        rememberArchive(scene);
        if (beat === 'announce' && event === 'playing') followWinnerName(scene, player);
        if (beat !== 'winnerReaction') return;
        if (event === 'playing' && audio === player) showReactionSpeakers(scene, player);
        if (event === 'ended') {
          scene.speaker = '';
          renderReactionSpeaker('');
        }
      });
    }
    player.addEventListener('error', () => {
      track.failed = true;
      if (isCurrent()) {
        if (audio === player) stopAudio();
        renderArchivePlayback(scene);
      }
    });
  }
  const { player } = track;
  if (audio !== player) stopAudio();
  audio = player;
  track.automatic = automatic;
  track.pausedBySetting = false;
  player.play().catch((error) => {
    if (error.name !== 'AbortError') track.failed = true;
    if (isCurrent()) {
      if (track.failed && audio === player) stopAudio();
      renderArchivePlayback(scene);
    }
  });
  renderArchivePlayback(scene);
}

function setArchiveAutoSpeech(scene) {
  const track = scene.tracks[scene.beat];
  if (game.sound) {
    if (!track || track.pausedBySetting) playArchiveAudio(scene, true);
  } else if (track?.automatic && track.player && !track.player.paused) {
    track.pausedBySetting = true;
    track.player.pause();
    renderArchivePlayback(scene);
  }
}

function showArchiveBeat(scene, beat) {
  if (scene.beat === beat) return;
  pauseArchive(scene);
  scene.beat = beat;
  scene.reactionPlayback = null;
  const position = archivePosition(scene.tracks[beat]);
  scene.speaker = beat === 'winnerReaction' && !position.ended ? reactionSpeakerAt(scene.kind, position.seconds) : '';
  rememberArchive(scene);
  render();
  revealPanel($('ending'), true);
  if (game.sound && !scene.tracks[beat]) playArchiveAudio(scene, true);
}

function showWinnerReactions(scene) {
  const run = game.run;
  clearSceneTimers(scene);
  stopAudio();
  releaseWinnerAnnouncement(scene);
  scene.beat = 'winnerReaction';
  checkpointEnding(scene);
  if (run.backupGradePending) {
    run.backupGradePending = false;
    commitEnding(run);
  } else {
    save();
  }
  render();
  revealPanel($('ending'), true);
  $('ending-title').focus({ preventScroll: true });
  playClassroomReactions(scene);
}

function releaseWinnerAnnouncement(scene) {
  cancelAnimationFrame(scene.winnerFrame);
  if (scene.announcementSource) URL.revokeObjectURL(scene.announcementSource);
  scene.announcementSource = null;
  scene.announcementPlayer = null;
}

function beginWinnerAnnouncement(scene, prepared = null) {
  const { clip, nameAt, duration } = WINNER_ANNOUNCEMENTS[scene.kind];
  const offset = prepared?.player.currentTime ?? 0;
  scene.beat = 'announce';
  scene.paused = false;
  scene.restoring = false;
  scene.resumeError = false;
  scene.announcementSeconds = offset;
  scene.winnerNameSpoken = offset >= nameAt;
  checkpointEnding(scene);
  if (scene.kind === 'backup') recordBackupBeat('logBackupAnnounced', scene.minute);
  save();
  render();
  revealPanel($('ending'), true);
  $('ending-title').focus({ preventScroll: true });
  const done = () => showWinnerReactions(scene);
  const readAnnouncement = () => {
    clearSceneTimers(scene);
    const seconds = Math.max(offset, scene.announcementPlayer?.currentTime ?? 0);
    if (audio === scene.announcementPlayer) stopAudio();
    later(scene, Math.max(0, nameAt - seconds) * 1000, () => {
      scene.winnerNameSpoken = true;
      renderWinnerCaption(scene);
    });
    later(scene, Math.max(0, duration - seconds) * 1000, done);
  };
  scene.announcementSource = prepared?.source;
  const player = scene.announcementPlayer = playAudio(clip, false, done, {
    keepTimeWhenMuted: true, onError: readAnnouncement, preparedPlayer: prepared?.player,
  });
  player.addEventListener('playing', () => followWinnerName(scene, player));
  later(scene, 8000, readAnnouncement);
}

async function resumeWinnerAnnouncement(scene) {
  if (scene.restoring) return;
  const seconds = scene.announcementSeconds;
  if (!seconds) { beginWinnerAnnouncement(scene); return; }
  scene.restoring = true;
  scene.resumeError = false;
  renderEnding(liveEndingView());
  let prepared;
  try {
    prepared = await loadRecordingAt(WINNER_ANNOUNCEMENTS[scene.kind].clip, seconds);
    if (endingScene !== scene || !scene.paused) return;
    beginWinnerAnnouncement(scene, prepared);
    prepared = null;
  } catch {
    if (endingScene === scene && scene.paused) {
      scene.restoring = false;
      scene.resumeError = true;
      renderEnding(liveEndingView());
      $('ending-resume').focus({ preventScroll: true });
    }
  } finally {
    if (prepared) URL.revokeObjectURL(prepared.source);
  }
}

function replayWinnerAnnouncement() {
  const { outcome } = game.run;
  if (endingScene || !WINNER_ANNOUNCEMENTS[outcome]) return;
  if (rememberedArchive?.kind === outcome) {
    endingScene = rememberedArchive;
    const position = archivePosition(endingScene.tracks[endingScene.beat]);
    endingScene.speaker = endingScene.beat === 'winnerReaction' && !position.ended
      ? reactionSpeakerAt(outcome, position.seconds) : '';
    rememberArchive(endingScene);
    render();
    revealPanel($('ending'), true);
  } else if (game.run.archiveCheckpoint) {
    const { beat, positions } = game.run.archiveCheckpoint;
    const tracks = Object.fromEntries(Object.entries(positions).map(([name, position]) => [name, { position }]));
    const position = archivePosition(tracks[beat]);
    const speaker = beat === 'winnerReaction' && !position.ended ? reactionSpeakerAt(outcome, position.seconds) : '';
    endingScene = { kind: outcome, minute: LIMIT, timers: [], replay: true, tracks, beat, speaker };
    rememberArchive(endingScene);
    render();
    revealPanel($('ending'), true);
  } else {
    endingScene = { kind: outcome, minute: LIMIT, timers: [], replay: true, tracks: {} };
    showArchiveBeat(endingScene, 'announce');
  }
  $('archive-tabs').querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
}

function finish(kind) {
  const r = game.run;
  const minute = r.elapsed;
  r.elapsed = LIMIT;
  r.outcome = kind;
  const beats = { backup: 'explain', clean: 'announce', held: 'notice' };
  const scene = { kind, beat: beats[kind], minute: kind === 'backup' ? LIMIT - 1 : minute, timers: [] };
  endingScene = scene;
  if (kind === 'backup') {
    r.backupGradePending = true;
    save();
    render();
    $('ending-title').focus({ preventScroll: true });
    playBackupExplanation(scene);
    return;
  }
  checkpointEnding(scene);
  commitEnding(r);
  if (kind === 'clean') beginWinnerAnnouncement(scene);
  else playHoldNotice(scene);
}

function step(message, apply = null, outcome = '', minutes = 1) {
  const r = game.run;
  if (r.outcome || r.elapsed >= LIMIT) return;
  if (!outcome && lastBackupChance(r)) record('logBackupAirtimeMissed');
  r.gradeHint = false;
  monitorSelection = null;
  stopAudio();
  r.incidentCheckpoint = null;
  r.incidentPreviousCheckpoint = null;
  r.incidentManualCheckpoint = null;
  if (apply) apply(r);
  const endMinute = r.elapsed + minutes;
  for (let minute = r.elapsed + 1; minute < endMinute; minute += 1) {
    const cue = PRE_BROADCAST[minute];
    if (cue) record(cue.caption, minute);
  }
  r.elapsed = endMinute;
  r.message = message;
  if (message) record(message);
  const leadIn = PRE_BROADCAST[r.elapsed];
  if (leadIn) {
    record(leadIn.caption);
    if (!audio && message !== 'previewQueuedMessage' && message !== 'scheduleMessage') playAudio(leadIn.clip);
  }
  if (message === 'scheduleMessage' && r.elapsed < CUE_TIME) playAudio('queueQuestion');
  if (r.elapsed === CUE_TIME) {
    if (r.queued) {
      r.message = 'cueClean';
      if (message === 'swapMessage') {
        r.swapBriefPending = true;
        playSwapBrief();
      } else {
        record('logQuestionStarted');
        playQuestion();
      }
    } else {
      r.leaked = true;
      r.leakMicOff = !r.mic;
      learn('mic');
      learn('leak');
      game.leakOrigin = 'rewound';
      record(r.leakMicOff ? 'logLeakOff' : 'logLeakOn');
      r.message = r.room === 'hall' ? 'incidentHall' : 'incidentScene';
      playIncident();
    }
  }
  if (!outcome && missedBackup(r) && r.elapsed === CUE_TIME + 1) record('logBackupClosed');
  if (outcome) { finish(outcome); return; }
  if (r.elapsed === LIMIT) {
    finish(r.queued && r.checked ? 'clean' : 'held');
    return;
  }
  if (awaitingAnnouncementCheck(r)) {
    r.mic = false;
    startAnnouncementSignals(r);
  }
  save();
  render();
  if (showingAnnouncementPrep(r)) revealPanel($('announcement-check'), true);
  if (gradingQuiz()) focusGradeCard();
  else if (lateQueueInspection()) {
    revealPanel($('scene'));
    $('game-title').focus({ preventScroll: true });
  } else primaryAction()?.focus({ preventScroll: true });
}

function rewind(reason = '', goal = '') {
  if (endingScene) return;
  const r = game.run;
  const broadcasts = ['logClean', 'logBackup', 'logLeakOff', 'logLeakOn', 'logQuestionStarted'];
  const backupRecap = missedBackupAirtime(r) ? { minute: LIMIT - 1, text: 'logBackupAirtimeMissed' }
    : r.backup && !r.outcome ? { minute: r.elapsed, text: r.returned ? 'logBackupVoluntaryRewind' : 'logBackupEnvelopeRewind' }
      : r.log.findLast((entry) => entry.text === 'logBackupClosed');
  const decision = reason === 'logMicCheckRewind' ? { minute: r.elapsed, text: reason } : null;
  const moment = decision ?? backupRecap
    ?? r.log.findLast((entry) => broadcasts.includes(entry.text))
    ?? r.log.findLast((entry) => entry.text === 'logProof');
  game.previous = { ...(moment ?? { minute: r.elapsed, text: 'logNoEnd' }) };
  const experiment = r.outcome && endingExperiment(r);
  if (goal && experiment?.goal === goal) game.previous.experiment = experiment;
  game.loop += 1;
  game.run = newRun();
  for (const track of Object.values(rememberedArchive?.tracks ?? {})) {
    if (track.source) URL.revokeObjectURL(track.source);
  }
  rememberedArchive = null;
  game.run.goal = goal;
  classroomScene = null;
  clearHandoffPlayback();
  handoffWaiting = false;
  handoffLoading = false;
  announcementSignal = 0;
  monitorSelection = null;
  stopAudio();
  $('history').open = false;
  if ($('journal').open) {
    journalExitFocus = $('mission');
    $('journal').close();
  }
  if ($('review-dialog').open) $('review-dialog').close();
  save();
  render();
  window.scrollTo(0, 0);
  $('mission').focus({ preventScroll: true });
}

const retryEnvelopeAirtime = () => ['logBackupAirtimeMissed', 'logBackupVoluntaryRewind', 'logBackupEnvelopeRewind'].includes(game.previous?.text);
const openingTurn = () => game.loop === 1 && game.run.elapsed === 0 && !game.run.outcome;
const openingMicTest = () => game.loop === 1 && game.run.elapsed === 1 && game.run.message === 'micMessage'
  && !game.run.mic && !known('schedule');
const openingInvestigation = () => game.loop === 1 && game.run.elapsed < CUE_TIME
  && ['scheduleMessage', 'practiceMessage'].includes(game.run.message);
const lateQueueInspection = () => !game.run.outcome && game.run.elapsed === CUE_TIME - 1
  && game.run.message === 'scheduleMessage';
const missingEndingGoals = () => Object.keys(LOOP_GOALS).filter((goal) => !game.unlocked.includes(goal));

function recommendedGoal() {
  if (game.loop < 2) return '';
  if (game.previous?.text === 'logMicCheckRewind') return 'clean';
  const reason = game.previous?.text;
  if (retryEnvelopeAirtime() && reason !== 'logBackupAirtimeMissed') return 'backup';
  if (['logBackupAirtimeMissed', 'logBackupClosed'].includes(reason) && !game.unlocked.includes('backup')) return 'backup';
  return missingEndingGoals()[0] ?? '';
}

const activeGoal = () => game.run.goal || recommendedGoal();
const consideringPrevention = () => {
  const r = game.run;
  const goal = activeGoal();
  return (goal === 'clean' || (game.loop === 1 && !goal)) && !r.queued && !r.outcome && r.elapsed < CUE_TIME;
};
function preventionActionCount() {
  const clues = known('proof') ? 0 : ['mic', 'schedule', 'practice'].filter((id) => !known(id)).length;
  return clues + (game.run.room === 'hall' ? 1 : 0) + 1;
}
const preventionIsShort = () => consideringPrevention() && preventionActionCount() > CUE_TIME - game.run.elapsed;
const showingPreventionPlan = () => game.loop === 1 ? preventionIsShort() : consideringPrevention();

function mission() {
  const r = game.run;
  if (r.outcome) return 'missionEnd';
  if (openingTurn()) return 'missionOpening';
  if (r.handoffPending) return 'handoffOnAirStatus';
  if (r.leaked) {
    if (r.assigned && !r.backup) return 'missionGet';
    if (r.backup && !r.returned) return 'missionReturn';
    if (r.returned) return lastBackupChance(r) ? 'missionLastBackup' : 'missionUse';
    return canStartBackup(r) ? 'missionLate' : 'missionHold';
  }
  if (r.swapBriefPending) return 'swapBriefTitle';
  if (awaitingQuestion(r)) return 'missionQuestionDelivery';
  if (awaitingAnnouncementCheck(r)) return 'missionAnnouncement';
  if (r.questionDelivered && !r.classroomAnswersReady && !r.answersClosed) return 'classroomTitle';
  if (r.elapsed >= CUE_TIME) return 'missionClean';
  if (r.queued) return 'missionClean';
  if (activeGoal() === 'backup') return retryEnvelopeAirtime() ? 'missionOpenEnvelope' : 'missionGoalBackup';
  if (activeGoal() === 'held') return 'missionGoalHeld';
  if (preventionIsShort()) return 'preventionMission';
  if (known('proof')) return 'missionFix';
  if (known('practice') && known('schedule')) return 'missionCompare';
  if (known('schedule') && !known('practice') && r.room === 'studio') return 'queueLesson';
  return 'missionFind';
}

function actionChoices() {
  const r = game.run;
  const choices = [];
  function offer(id, detail, run, free = false, label = id) { choices.push({ id, detail, run, free, label }); }
  if (r.handoffPending) return choices;
  if (r.leaked) {
    const lastChance = lastBackupChance(r);
    const canLeaveNow = canStartBackup(r);
    const compactRelay = canLeaveNow && mobileClock.matches && $('relay-incident');
    const clueWarning = lastChance ? 'finalClueCost' : canLeaveNow ? 'handoffClueCost' : '';
    if (canLeaveNow) {
      const explain = known('proof');
      const inHall = r.room === 'hall';
      const detail = compactRelay ? (inHall ? 'relayHallDetail' : explain ? 'relayKnownDetail' : 'relayHandoffDetail')
        : inHall ? 'handoffHallDetail' : explain ? 'handoffKnownDetail' : 'handoffDetail';
      offer('handoff', detail, () => {
        step(explain ? 'handoffKnownMessage' : 'handoffMessage', (run) => {
          briefJiu(run);
          run.room = 'hall';
          run.assigned = true;
          run.handoffPending = true;
          run.mic = false;
        });
        playHandoffNotice(r);
      }, false, inHall ? 'handoffHall' : compactRelay ? 'relayHandoff' : 'handoff');
    }
    if (r.assigned && !r.backup && r.elapsed <= 5) offer('getBackup', 'getDetail', () => {
      step('getMessage', (run) => { run.backup = true; });
      playAudio('teacherHandoff');
    });
    if (r.backup && !r.returned && r.elapsed <= 6) offer('returnStudio', 'returnDetail', () => step('returnMessage', (run) => { run.room = 'studio'; run.returned = true; }));
    if (r.returned) offer('useBackup', lastChance ? 'finalBackupDetail' : 'useDetail',
      () => step('', briefJiu, 'backup'), false, lastChance ? 'finalBackupAir' : 'useBackup');
    const holdDetail = lastChance ? 'finalHoldDetail' : compactRelay ? 'relayHoldDetail' : canLeaveNow ? 'handoffHoldDetail' : 'holdDetail';
    offer('hold', holdDetail, () => step('', briefJiu, 'held'), false, lastChance ? 'finalBackupHold' : compactRelay ? 'relayHold' : 'hold');
    if (r.room === 'studio' && !known('practice')) offer('practice', clueWarning || 'practiceDetail', () => step('practiceMessage', () => learn('practice')));
    if (r.room === 'studio' && !known('schedule')) offer('schedule', clueWarning || 'scheduleDetail', () => step('scheduleMessage', learnSchedule));
    return choices;
  }
  if (r.swapBriefPending) {
    offer('startQueuedQuestion', 'startQueuedQuestionDetail', () => startQueuedQuestion(), true);
    return choices;
  }
  if (awaitingQuestion(r)) {
    offer('confirmQuestion', 'confirmQuestionDetail', () => confirmQuestionDelivery(), true);
    return choices;
  }
  if (r.elapsed >= CUE_TIME) {
    if (!r.answersClosed && r.elapsed < LIMIT - 2) {
      if (r.classroomAnswersReady) {
        offer('closeAnswers', 'closeAnswersDetail', () => step('closeAnswersMessage', (run) => { run.answersClosed = true; }));
      }
    } else if (awaitingAnnouncementCheck(r)) {
      if (announcementSignal === 2) {
        offer('confirmAnnouncement', 'confirmAnnouncementDetail',
          () => step('announcementCheckMessage', (run) => { run.announcementReady = true; }));
      }
    } else {
      offer('announce', 'announceDetail', () => step('', null, 'clean'));
    }
    return choices;
  }
  if (r.room === 'hall') {
    if (r.elapsed === CUE_TIME - 2 && r.message !== 'teacherEnvelopeReply') {
      offer('askEnvelope', 'askEnvelopeDetail', askAboutEnvelope, true);
    }
    offer('returnStudio', 'returnDetail', () => step('returnMessage', (run) => { run.room = 'studio'; }));
  } else if (r.queued) {
    if (!r.previewChecked && r.elapsed < CUE_TIME - 1) {
      offer('previewQueued', 'previewQueuedDetail', () => {
        step('previewQueuedMessage', (run) => { run.previewChecked = true; });
        playAudio('question');
      });
    } else if (!r.classroomsReady && r.elapsed < CUE_TIME - 1) {
      offer('checkClassrooms', 'checkClassroomsDetail', () => step('checkClassroomsMessage', (run) => { run.classroomsReady = true; }));
    } else {
      offer('callFinal', 'callFinalDetail', () => step('callFinalMessage'));
    }
    return choices;
  } else if (!r.queued) {
    if (known('proof')) offer('swap', 'swapDetail', () => step('swapMessage', (run) => {
      briefJiu(run);
      run.queued = true;
    }));
    if (r.mic) {
      const detail = openingTurn() ? 'openingMuteDetail' : r.elapsed === CUE_TIME - 1 ? 'muteDeadlineDetail' : 'muteDetail';
      offer('mute', detail, () => step('micMessage', (run) => { run.mic = false; learn('mic'); }));
    }
    if (!known('schedule')) offer('schedule', 'scheduleDetail', () => step('scheduleMessage', learnSchedule));
    if (!known('practice')) offer('practice', 'practiceDetail', () => step('practiceMessage', () => learn('practice')), false,
      r.message === 'scheduleMessage' ? 'queueFindOriginal' : 'practice');
    if (!known('proof') && known('practice') && known('schedule')) {
      const choice = known('leak') ? { id: 'check', detail: 'checkDetail', run: () => {
        openJournal();
        const title = $('compare-title');
        title.scrollIntoView({ block: 'start' });
        title.focus({ preventScroll: true });
      }, free: true }
        : { id: 'findExcerpt', detail: 'findExcerptDetail', run: () => {
          playMonitor();
          $('save-excerpt').focus();
        }, free: true };
      if (known('mic')) choices.unshift(choice);
      else choices.push(choice);
    }
    const revisit = known('door');
    offer('hallVisit', revisit ? 'hallRevisitDetail' : 'hallDetail', () => {
      step(revisit ? 'hallRevisitMessage' : 'hallMessage', (run) => {
        run.room = 'hall';
        if (!revisit) {
          learn('door');
          playAudio('door');
        }
      });
    }, false, revisit ? 'hallRevisit' : 'hallVisit');
  }
  const goal = activeGoal();
  const waitingForLeak = goal === 'backup' || goal === 'held';
  const choseLeakRoute = r.goal === 'backup' || r.goal === 'held';
  const retryingEnvelope = goal === 'backup' && retryEnvelopeAirtime();
  if ((choseLeakRoute || retryingEnvelope) && r.room === 'studio' && !r.mic && r.elapsed > 0 && r.elapsed < CUE_TIME - 1) {
    const cost = CUE_TIME - r.elapsed;
    choices.unshift({ id: 'waitUntilLeak', detail: 'fastWaitDetail', cost, run: () => step('logFastWait', null, '', cost) });
  }
  offer('advance', waitingForLeak ? 'waitForLeakDetail' : 'advanceDetail',
    () => step(r.room === 'hall' ? 'hallAdvanceMessage' : 'advanceMessage'), false, waitingForLeak ? 'waitForLeak' : 'advance');
  return choices;
}

function chooseAction(perform) {
  if (otherActions.open) otherActions.close('chosen');
  perform();
}

function confirmInvestigation(label, perform) {
  pendingInvestigation = { run: game.run, perform };
  text('investigation-message', 'investigationMessage', t(label));
  pauseIncident();
  investigationConfirm.showModal();
}

function renderChoices() {
  const r = game.run;
  const lastChance = lastBackupChance(r);
  const decisions = canStartBackup(r) ? {
    handoff: ['decisionNewQuestion', r.room === 'hall' ? 'decisionNewQuestionHall' : 'decisionNewQuestionEffect'],
    hold: ['decisionHoldWinner', 'decisionHoldWinnerEffect'],
  } : {};
  const openingAction = $('opening-action');
  const storyAction = $('guided-action');
  const announcementAction = $('announcement-action');
  openingAction?.replaceChildren();
  storyAction.replaceChildren();
  announcementAction.replaceChildren();
  $('choices').hidden = Boolean(r.outcome || r.handoffPending || gradingQuiz() || (r.questionDelivered && !r.classroomAnswersReady));
  text('choices-heading', lastChance ? 'finalBackupTitle' : 'actions');
  $('backup-deadline-note').hidden = !lastChance;
  $('review').hidden = !r.elapsed || Boolean(r.outcome) || r.handoffPending;
  if ($('choices').hidden) { $('actions').replaceChildren(); return; }
  const choices = actionChoices();
  const goal = activeGoal();
  let priority;
  if (goal === 'held' && r.leaked && !r.assigned) priority = 'hold';
  if (goal && goal !== 'clean' && !r.queued && !r.leaked && choices[0]?.id !== 'waitUntilLeak') {
    priority = r.mic && r.room === 'studio' ? 'mute' : 'advance';
  }
  if (preventionIsShort()) priority = lateQueueInspection() && !known('practice') ? 'practice' : 'advance';
  else if (showingPreventionPlan() && r.elapsed <= CUE_TIME - 2 && known('mic') && !known('proof')) {
    priority = !known('schedule') ? 'schedule' : !known('practice') ? 'practice' : priority;
  }
  const priorityIndex = choices.findIndex((choice) => choice.id === priority);
  if (priorityIndex > 0) choices.unshift(...choices.splice(priorityIndex, 1));
  $('actions').replaceChildren(...choices.map(({ id, detail, run, free, cost = 1, label = id }, index) => {
    const decision = decisions[id];
    const button = node('button', '', decision ? 'action decision-card' : 'action');
    button.type = 'button';
    button.dataset.action = id;
    button.dataset.primary = String(index === 0);
    const title = node('span', '', 'action-top');
    const costLabel = free ? 'noCost' : decision || detail === 'openingMuteDetail' ? 'oneMinuteClock' : cost === 1 ? 'oneActionClock' : 'actionClock';
    title.append(node('strong', t(decision?.[0] ?? label)), node('small', t(costLabel, cost)));
    const warning = ['handoffClueCost', 'finalClueCost', 'muteDeadlineDetail'].includes(detail);
    button.append(title, node('span', t(decision?.[1] ?? detail), warning ? 'action-detail action-warning' : 'action-detail'));
    if (!free && id !== 'swap' && r.elapsed + cost === CUE_TIME) {
      button.append(node('span', t('actionStartsBroadcast'), 'action-deadline'));
    }
    const needsConfirmation = detail === 'handoffClueCost';
    if (needsConfirmation) button.setAttribute('aria-haspopup', 'dialog');
    button.addEventListener('click', () => {
      if (needsConfirmation) confirmInvestigation(label, run);
      else chooseAction(run);
    });
    return button;
  }));
  const announce = actionButton('announce');
  if (announce && showingAnnouncementPrep(r)) announcementAction.append(announce);
  const openingChoice = openingTurn() ? 'mute' : openingMicTest() ? 'schedule' : '';
  if (openingChoice && openingAction) {
    const button = actionButton(openingChoice);
    if (button) {
      button.setAttribute('aria-describedby', 'scene-line opening-record-copy');
      openingAction.append(button);
    }
  } else if (openingInvestigation()) {
    const next = primaryAction();
    if (next && ['practice', 'check', 'swap'].includes(next.dataset.action)) storyAction.append(next);
  }
}

function monitorInfo() {
  const r = game.run;
  if (r.outcome === 'backup') return ['previewBackup', 'backupClip', 'backup'];
  if (r.queued) return ['previewQuestion', 'questionClip', 'question'];
  if (r.leaked) return ['previewLeak', 'incidentTranscript', 'leak'];
  return ['previewFuture', 'future', 'future'];
}

function scoreLine(outcome) {
  const quiz = QUIZ[outcome];
  const points = quiz ? quiz.submitted.map((answer) => 4 + Number(answer === quiz.correct)) : [4, 4];
  return t('scoreLine', ...points);
}

function gradingQuiz() {
  const r = game.run;
  if (endingScene?.beat === 'answers' && r.backupGradePending) return 'backup';
  if (!r.outcome && r.queued && r.answersClosed && !r.checked) return 'clean';
  return null;
}

function focusGradeCard() {
  revealPanel($('answer-cards'));
  $('answer-list').querySelector('[data-grade-team]')?.focus({ preventScroll: true });
}

function gradeAnswer(kind, answer) {
  if (gradingQuiz() !== kind) return;
  if (answer !== QUIZ[kind].correct) {
    game.run.gradeHint = true;
    save();
    text('grade-feedback', QUIZ[kind].hint);
    revealPanel($('answer-cards'));
    return;
  }
  if (kind === 'clean') { step('checkAnswersMessage', (run) => { run.checked = true; }); return; }
  game.run.gradeHint = false;
  game.run.checked = true;
  game.run.answersClosed = true;
  recordBackupBeat('backupGraded', endingScene.minute);
  endingScene.beat = 'winnerReady';
  save();
  render();
  revealPanel($('announcement-check'), true);
  $('backup-announce').focus({ preventScroll: true });
}

const showingAnnouncementPrep = (run) => inAnnouncementStandby(run) || endingScene?.beat === 'winnerReady';

function renderAnswers() {
  const r = game.run;
  const grading = gradingQuiz();
  const kind = grading || (r.outcome === 'backup' && (r.checked || !endingScene) ? 'backup'
    : r.outcome === 'clean' || (!r.outcome && r.queued && r.answersClosed) ? 'clean' : null);
  const scoreSlip = $('score-slip');
  const prep = showingAnnouncementPrep(r);
  const scores = $(prep ? 'announcement-scores' : 'answer-scores');
  if (scores && scoreSlip.parentElement !== scores) scores.append(scoreSlip);
  if ($('private-score-label')) {
    text('private-score-label', prep ? 'prepPrivateScore' : 'privateScoreLabel');
    text('pending-public-label', prep ? 'prepPublicScore' : 'publicPending');
  }
  $('answer-cards').hidden = !kind;
  if (!kind) return;
  const quiz = QUIZ[kind];
  $('answer-cards').dataset.grading = String(Boolean(grading));
  for (const id of ['grade-question', 'grade-prompt', 'grade-feedback']) $(id).hidden = !grading;
  text('grade-question', quiz.question);
  text('grade-prompt', kind === 'clean' ? 'gradePrompt' : 'gradeBackupPrompt');
  text('grade-feedback', r.gradeHint ? quiz.hint : '');
  scoreSlip.hidden = !r.checked || Boolean(r.outcome && !prep);
  $('private-score').textContent = scoreLine(kind);
  $('pending-public-score').textContent = scoreLine('');
  $('answer-list').replaceChildren(...quiz.submitted.map((answer, index) => {
    const card = node('li', '', 'answer-card');
    const team = index === 0 ? 'teamBlue' : 'teamYellow';
    card.dataset.team = TEAMS[index];
    const content = [node('span', t(team), 'answer-team'),
      node('strong', OPTION_NUMBER[answer] + ' ' + t(quiz.options[answer]), 'answer-option'),
      node('small', t(quiz.reasons[index]), 'answer-reason')];
    if (grading) {
      const control = node('button', '', 'answer-select');
      control.type = 'button';
      control.dataset.gradeTeam = TEAMS[index];
      control.setAttribute('aria-describedby', 'grade-question grade-prompt');
      control.append(...content);
      control.addEventListener('click', () => gradeAnswer(kind, answer));
      card.append(control);
    } else {
      const correct = answer === quiz.correct;
      card.append(...content);
      card.dataset.correct = String(correct);
      card.append(node('span', t(correct ? 'answerCorrect' : 'answerWrong'), 'answer-mark'));
    }
    return card;
  }));
}

function classroomView() {
  const run = game.run;
  if (endingScene?.beat === 'classrooms') return classroomScene;
  if (!run.outcome && run.questionDelivered && !run.answersClosed) {
    return { kind: 'clean', phase: run.classroomAnswersReady ? 'ready' : classroomScene?.phase };
  }
  return null;
}

function renderBackupOptions(id) {
  $(id).replaceChildren(...QUIZ.backup.options.map((option, index) =>
    node('li', OPTION_NUMBER[index] + ' ' + t(option))));
}

function renderClassrooms(view) {
  $('classrooms').hidden = !view;
  if (!view) return;
  const { kind, phase } = view;
  $('classrooms').dataset.phase = phase;
  const keepQuestion = kind === 'backup' && (phase === 'received' || phase === 'solving');
  $('classroom-question').hidden = !keepQuestion;
  if (keepQuestion) {
    text('classroom-question-text', QUIZ.backup.question);
    renderBackupOptions('classroom-options');
  }
  for (const team of TEAMS) {
    const arrived = phase === 'ready' || (phase === 'first' && team === 'yellow');
    const state = arrived ? 'accepted' : phase === 'received' ? 'received' : 'solving';
    $(team + '-classroom').dataset.state = state;
    const received = kind === 'backup'
      ? (team === 'blue' ? 'blueHeardNewQuestion' : 'yellowHeardNewQuestion')
      : (team === 'blue' ? 'blueHeardFinalQuestion' : 'yellowHeardFinalQuestion');
    text(team + '-classroom-status', arrived ? 'classroomAnswerIn' : phase === 'received' ? received : 'classroomSolving');
  }
  const captions = {
    received: 'classroomBothHeard',
    solving: kind === 'backup' ? 'classroomBackupAsks' : 'classroomThinking',
    first: kind === 'backup' ? 'classroomBackupFirst' : 'classroomCleanFirst',
    ready: 'classroomBothIn',
  };
  const message = t(captions[phase]);
  if ($('classrooms-line').textContent !== message) $('classrooms-line').textContent = message;
}

function liveEndingView() {
  if (!endingScene) return null;
  const { beat } = endingScene;
  if (inWinnerBroadcast(endingScene)) {
    const { caption } = WINNER_ANNOUNCEMENTS[endingScene.kind];
    const view = beat === 'announce' ? {
      caption, title: 'winnerLiveTitle', cue: 'winnerLiveCue',
      line: 'winnerLiveScene', status: 'winnerLiveStatus', mic: 'open', file: 'liveNotice', skip: 'winnerReactionSkip',
    } : {
      caption, title: 'winnerReactionsTitle', cue: 'winnerReactionsCue',
      line: 'winnerReactionsScene', status: 'winnerReactionsTitle', mic: 'off', file: 'closed', published: true, skip: 'winnerContinue',
    };
    if (!endingScene.replay) return view;
    return {
      ...view, cue: 'replayAnnouncementCue', line: 'replayScene', status: 'replayRecording', mic: 'off', file: 'replayRecording',
      skip: '',
    };
  }
  if (beat === 'winnerReady') return {
    title: 'winnerReadyTitle', caption: 'winnerReadyCaption', cue: 'winnerReadyCue',
    line: 'winnerReadyCaption', status: 'winnerReadyTitle', mic: 'off', file: 'announcementStandby', standby: true,
  };
  if (beat === 'classrooms') return {
    title: 'backupSolvingTitle', caption: 'backupClassroomsCaption', cue: 'backupClassroomsCue',
    line: 'backupClassroomsCaption', status: 'classroomTitle', mic: 'off', file: 'announcementStandby', standby: true,
  };
  if (beat === 'notice') return {
    title: 'holdLiveTitle', caption: endingFor(game.run).caption, cue: 'holdLiveCue',
    line: missedBackupAirtime(game.run) ? 'holdMissedAirtime' : 'holdLiveScene',
    status: 'holdLiveStatus', mic: 'jiuMic', file: 'liveNotice', skip: 'holdSkip',
  };
  if (beat === 'received') return {
    title: 'holdReceivedTitle', caption: 'holdStudentCaption', cue: 'holdReceivedCue',
    line: 'holdReceivedScene', status: 'holdReceivedStatus', mic: 'off', file: 'liveNotice', skip: 'holdAnswerSkip',
  };
  if (beat === 'heldAnswer') return {
    title: 'holdAnswerTitle', caption: 'holdAnswerCaption', cue: 'holdAnswerCue',
    line: 'holdAnswerScene', status: 'holdAnswerTitle', mic: 'jiuMic', file: 'liveNotice', skip: 'endingSkip',
  };
  if (beat === 'answers') return {
    title: 'backupGradingTitle', caption: 'backupAnswerCards', cue: 'backupAnswersCue',
    line: 'backupAnswersScene', status: 'backupAnswersStatus', mic: 'off', file: 'announcementStandby', standby: true,
  };
  return {
    title: 'backupLiveTitle', caption: beat === 'explain' ? game.run.briefed ? 'backupExplain' : 'backupRestartCaption' : QUIZ.backup.question,
    cue: beat === 'explain' ? 'backupExplainCue' : 'backupOnAirCue',
    line: 'backupOnAirScene', status: 'backupOnAirStatus', mic: 'jiuMic', file: 'backupNow',
    skip: beat === 'explain' ? 'backupSkip' : '',
  };
}

function renderIncidentCaptions(checkpoint) {
  if (document.body.dataset.relay !== 'true') return;
  const phase = incidentScene?.phase ?? checkpoint?.phase ?? 'ready';
  const { feed, speaker, caption, team } = INCIDENT_BEATS.find((beat) => beat.phase === phase)
    ?? { feed: 'relayFeedReady', speaker: 'relayReadySpeaker', caption: 'relayReadyLine' };
  $('relay-rooms').dataset.speaker = team ?? '';
  $('relay-feed').dataset.phase = phase;
  const position = checkpoint || (incidentScene?.paused ? incidentPosition() : null);
  if (position) text('relay-feed-label', 'relayFeedResumeAt', t(speaker), playbackTime(position.seconds));
  else text('relay-feed-label', incidentScene?.replay && audio ? 'relayFeedReplay' : feed);
  text('relay-speaker', speaker);
  if ($('scene-line').textContent !== t(caption)) text('scene-line', caption);
  $('relay-jiu').hidden = phase !== 'ready';
}

const inWinnerBroadcast = (scene) => scene?.beat === 'announce' || scene?.beat === 'winnerReaction';

function renderRelayClassroomState(state) {
  for (const [side, name] of [['blue', 'classroomBlue'], ['yellow', 'classroomYellow']]) {
    if (state) text('relay-' + side + '-label', 'classroomState', t(name), t(state));
    else text('relay-' + side + '-label', name);
  }
}

function renderRelayScreen(live) {
  const r = game.run;
  const prep = showingAnnouncementPrep(r);
  const finale = inWinnerBroadcast(endingScene);
  const deciding = canStartBackup(r);
  document.body.dataset.winnerRelay = String(finale);
  $('relay-choice-context').hidden = !deciding;
  if (!deciding && !finale) delete $('relay-rooms').dataset.speaker;
  $('relay-ending-rooms').hidden = !finale;
  const slot = $(prep ? 'relay-prep-rooms' : finale ? 'relay-ending-rooms' : 'relay-incident-rooms');
  const screen = $('relay-screen');
  if (screen.parentElement !== slot) slot.append(screen);
  $('announcement-scores').hidden = !prep;
  $('relay-public-score').hidden = !finale;
  if (finale) renderRelayScore(endingScene.replay ? archiveScorePublished(endingScene) : Boolean(live.published), endingScene.replay);
  else renderRelayClassroomState(deciding ? 'roomAnswerHeard' : prep ? 'roomWinnerReady' : '');
}

function renderRelayScore(published, replay) {
  renderRelayClassroomState(published ? 'roomWinnerHeard' : 'roomWinnerListening');
  $('relay-public-score').dataset.published = String(published);
  const label = replay ? (published ? 'replayScorePublished' : 'replayScoreBefore')
    : published ? 'publicScoreLabel' : 'relayScorePending';
  const value = scoreLine(published ? game.run.outcome : '');
  if ($('relay-score-label').textContent !== t(label)) text('relay-score-label', label);
  if ($('relay-score-value').textContent !== value) $('relay-score-value').textContent = value;
}

function queueFilePair(liveQueue = false) {
  const figure = node('figure', '', 'queue-files');
  const files = node('dl');
  const scheduled = liveQueue ? 'queueAirs' : 'queueScheduled';
  for (const [status, label, savedAt] of [[scheduled, 'queueMorningTime', '08:41'], ['queueOther', 'queueNoonTime', '12:24']]) {
    const group = node('div');
    const details = node('dd');
    const time = node('time', t(label));
    time.dateTime = savedAt;
    details.append(node('strong', t('queueFileName')), time);
    group.append(node('dt', t(status)), details);
    files.append(group);
  }
  figure.append(node('figcaption', t('queueScript')), files);
  return figure;
}

function renderScene(live = liveEndingView()) {
  const r = game.run;
  const paused = endingScene?.paused;
  const replay = endingScene?.replay;
  const relay = canStartBackup(r);
  const checkpoint = savedIncident();
  const pausedDialogue = relay && Boolean(incidentScene?.paused || checkpoint);
  $('journal-clock-note').hidden = pausedDialogue;
  $('journal-dialog-pause').hidden = !pausedDialogue;
  $('investigation-dialog-pause').hidden = !pausedDialogue;
  document.body.dataset.relay = String(relay);
  $('relay-incident').hidden = !relay;
  $('relay-speaker').hidden = !relay;
  $('relay-jiu').hidden = !relay;
  renderRelayScreen(live);
  const announcementStandby = inAnnouncementStandby(r);
  const ready = announcementStandby && (announcementSignal === 2 || r.announcementReady);
  const questionStandby = !r.outcome && r.swapBriefPending;
  const incidentOnAir = relay && incidentScene?.phase === 'answer' && !incidentScene.replay && !incidentScene.paused;
  const standbyLabel = paused ? 'endingPaused' : handoffWaiting ? 'handoffPaused'
    : announcementStandby || live?.standby ? 'announcementStandby'
    : questionStandby ? 'questionStandby' : relay && !incidentOnAir ? incidentScene || checkpoint ? 'broadcastStandby' : 'relayDecisionStandby'
      : !r.outcome && r.assigned && !r.handoffPending ? 'broadcastStandby' : '';
  const leadIn = PRE_BROADCAST[r.elapsed];
  const waiting = r.message === 'advanceMessage' || r.message === 'hallAdvanceMessage';
  const showOrigin = monitorSelection === 'future' && Boolean(game.previous);
  $('scene').dataset.room = r.room;
  text('place', r.room);
  const queueFiles = $('queue-files');
  const inspectQueue = Boolean(queueFiles) && !live && !r.outcome && r.message === 'scheduleMessage';
  if (queueFiles) queueFiles.hidden = !inspectQueue;
  if (inspectQueue) queueFiles.replaceChildren(queueFilePair(r.elapsed < CUE_TIME));
  const heading = live?.title ?? (r.outcome ? 'sceneAfterShow' : relay ? 'title' : inspectQueue ? 'scheduleClue'
    : r.leaked ? r.assigned ? 'sceneBackup' : 'sceneAfterLeak'
      : r.elapsed >= CUE_TIME ? 'sceneFinalLive'
        : r.room === 'hall' ? 'sceneHallStandby' : 'sceneStudioStandby');
  text('game-title', heading);
  const published = !live || live.published;
  $('scoreboard').textContent = scoreLine(published || replay ? r.outcome : '');
  $('public-score-pending').hidden = !r.checked || Boolean(r.outcome && (published || replay));
  if (relay) renderIncidentCaptions(checkpoint);
  else if (openingTurn()) $('scene-line').textContent = t('present') + ' ' + t('opening');
  else if (openingMicTest()) text('scene-line', 'openingMicReply');
  else if (inspectQueue) text('scene-line', 'queueQuestion');
  else text('scene-line', paused ? 'endingPaused' : live ? live.line
    : r.outcome ? RESULT_SCENES[r.outcome].text : r.swapBriefPending ? 'swapBriefScene' : r.queued && r.elapsed === CUE_TIME ? 'questionClip'
      : leadIn && waiting ? leadIn.caption
      : r.message || (game.loop > 1 ? 'remembered' : 'present'));
  const showStudent = !r.outcome && r.leaked && r.assigned && r.elapsed === CUE_TIME + 1;
  $('handoff-controls').hidden = !r.handoffPending;
  $('handoff-resume').hidden = !handoffWaiting;
  $('handoff-resume').disabled = handoffLoading;
  text('handoff-resume', handoffLoading ? 'archiveAudioLoading' : 'handoffResume', playbackTime(r.handoffCheckpoint ?? 0));
  $('handoff-student')?.toggleAttribute('hidden', !showStudent);
  const handoffRooms = $('handoff-rooms');
  handoffRooms.hidden = Boolean(r.outcome) || !r.leaked || !r.assigned;
  $('handoff-receipt').hidden = r.handoffPending || handoffRooms.hidden;
  if (!handoffRooms.hidden) {
    const listening = handoffWaiting ? 'handoffRoomWaiting' : 'handoffRoomListening';
    text('handoff-blue-state', 'roomState', t('classroomBlue'), t(r.handoffPending ? listening : 'handoffCardsDown'));
    text('handoff-yellow-state', 'roomState', t('classroomYellow'), t(r.handoffPending ? listening : 'handoffWaitingQuestion'));
  }
  const showFastWait = canStartBackup(r) && r.log.some((entry) => entry.text === 'logFastWait');
  $('fast-wait-summary')?.toggleAttribute('hidden', !showFastWait);
  $('pre-broadcast-line').hidden = !leadIn || waiting || inspectQueue || r.message === 'teacherEnvelopeReply';
  if (!$('pre-broadcast-line').hidden) text('pre-broadcast-line', leadIn.caption);
  const bulletin = $('queue-bulletin');
  if (bulletin) {
    bulletin.hidden = !inspectQueue || !leadIn;
    if (bulletin.hidden || bulletin.dataset.cue !== leadIn.caption) bulletin.open = false;
    if (!bulletin.hidden) {
      bulletin.dataset.cue = leadIn.caption;
      text('queue-bulletin-label', leadIn.clip === 'teacherCue' ? 'queueHallNews' : 'queueClassNews');
      text('queue-bulletin-copy', leadIn.caption);
    }
  }
  const onAir = !replay && !standbyLabel && (Boolean(live && !published) || r.handoffPending || (!r.outcome && !r.assigned));
  $('air-label').dataset.held = String(!onAir);
  $('air-label').dataset.mode = replay ? 'replay' : standbyLabel ? 'standby' : onAir ? 'live' : 'off';
  $('air-label').lastElementChild.textContent = replay ? t('replayRecording') : standbyLabel ? t(standbyLabel) : onAir ? 'ON AIR' : 'OFF AIR';
  const micState = paused || handoffWaiting ? 'off' : live?.mic ?? (r.handoffPending ? 'jiuMic' : r.mic && (onAir || relay) ? 'open' : 'off');
  const pendingQuestion = awaitingQuestion(r);
  const questionReceived = r.queued && r.questionDelivered && r.elapsed === CUE_TIME;
  const file = paused ? 'endingPaused' : live?.file ?? (r.outcome ? 'closed' : handoffWaiting ? 'handoffPaused'
    : r.handoffPending ? 'liveNotice' : standbyLabel ? standbyLabel
    : r.leaked ? incidentOnAir ? 'publicNow' : 'publicDone'
      : pendingQuestion ? 'questionDelivery' : questionReceived ? 'questionReceived'
        : r.queued ? r.elapsed < CUE_TIME ? 'questionStandby' : 'cleanNow' : 'waiting');
  text('console-status', paused ? 'endingPaused' : live?.status ?? (r.outcome ? 'closed' : handoffWaiting ? 'handoffPaused'
    : r.handoffPending ? 'handoffOnAirStatus'
    : announcementStandby ? ready ? 'announcementConsoleReady' : 'announcementConsoleWaiting'
    : questionStandby ? 'cueSwapped' : r.assigned ? 'consoleHeld'
    : r.leaked ? 'consoleAccident' : pendingQuestion ? 'questionDeliveryStatus' : r.elapsed >= CUE_TIME ? 'consoleClean' : 'consoleReady'));
  text('mic-status', micState);
  if (relay) {
    const hasOriginal = known('practice');
    text('relay-mic', 'relayMic', t(r.leakMicOff ? 'off' : 'open'));
    $('relay-compare').dataset.needsOriginal = String(!hasOriginal);
    text('relay-compare-label', hasOriginal ? 'relayCompare' : 'relayListen');
    text('relay-compare-readiness', known('proof') ? 'relayProofReady' : hasOriginal ? 'relayCanCompare' : 'relayNeedsOriginal');
  }
  text('file-status', file);
  text('headphone-status', announcementStandby ? 'announcementTalkback' : 'private');
  $('mic-channel').dataset.state = micState === 'off' ? 'off' : 'live';
  $('file-channel').dataset.state = file === 'questionReceived' || (relay && file === 'publicDone') ? 'received'
    : ['publicNow', 'publicDone', 'cleanNow', 'backupNow', 'liveNotice', 'questionDelivery'].includes(file) ? 'live' : 'off';
  text('cue', paused ? 'endingPaused' : live?.cue ??
    (r.outcome === 'backup' ? 'cueBackup' : r.outcome === 'held' ? 'cueHeldResult' : r.outcome === 'clean' ? 'cueCleanResult'
      : r.handoffPending ? 'handoffLiveCue' : announcementStandby ? ready ? 'announcementReadyCue' : 'announcementWaitingCue'
      : lastBackupChance(r) ? 'finalBackupTitle' : missedBackup(r) ? 'lateTight' : r.assigned ? 'cueHeld'
        : r.leaked ? r.leakMicOff ? 'cueOff' : 'cueOn'
          : r.queued ? r.swapBriefPending ? 'cueSwapped' : pendingQuestion ? 'questionDeliveryCue' : r.elapsed >= CUE_TIME ? 'questionDeliveredCue' : 'cueSwapped' : 'cuePending'), clock(r.elapsed));
  const openingRecord = openingTurn();
  const micTest = openingMicTest();
  $('opening-record').hidden = !openingRecord && !micTest;
  text('opening-record-copy', micTest ? 'openingMicResult' : 'openingRecord');
  const monitorSlot = openingRecord ? $('opening-monitor') ?? $('opening-record') : $('console-monitor');
  if ($('monitor-controls').parentElement !== monitorSlot) monitorSlot.append($('monitor-controls'));
  const monitor = $('monitor');
  if (relay && monitor.parentElement !== $('relay-replay-slot')) $('relay-replay-slot').append(monitor);
  if (!relay && monitor.parentElement !== $('monitor-controls')) $('monitor-controls').prepend(monitor);
  const restoring = restoringIncidentRun === r && Boolean(checkpoint);
  const relayPlaying = relay && Boolean(incidentScene && !incidentScene.paused);
  const relayMonitor = restoring ? 'relayRestoreLoading'
    : checkpoint ? incidentRestoreFailed ? 'relayRestoreRetry' : 'relayResume'
      : incidentScene?.paused ? 'relayResume' : relayPlaying ? 'relayPause' : 'relayReplay';
  if (manualRecording?.button !== monitor) {
    text('monitor-label', relay ? relayMonitor : openingRecord ? 'openingRecordListen' : monitorInfo()[0]);
    monitor.querySelector('.play-symbol').textContent = relayPlaying ? 'Ⅱ' : '▶';
  }
  $('relay-restart').hidden = !relay || !(incidentScene || checkpoint);
  const previous = r.incidentPreviousCheckpoint;
  $('relay-previous').hidden = !relay || !previous;
  if (relay && previous) {
    const { speaker } = INCIDENT_BEATS.find((beat) => beat.phase === previous.phase);
    text('relay-previous-position', 'relayPreviousPosition', t(speaker), playbackTime(previous.seconds));
  }
  if (openingRecord) $('monitor').setAttribute('aria-describedby', 'opening-record-copy');
  else if (pausedDialogue) $('monitor').setAttribute('aria-describedby', 'relay-feed-label');
  else $('monitor').removeAttribute('aria-describedby');
  $('monitor').disabled = Boolean(live || r.swapBriefPending || r.handoffPending || restoring);
  $('replay-incident').hidden = Boolean(live || r.outcome !== 'backup');
  $('incident-compare').hidden = Boolean(relay || live || monitorSelection !== 'incidentTranscript');
  $('monitor-caption').hidden = !monitorSelection;
  if (monitorSelection) text('monitor-caption', monitorSelection);
  $('monitor-origin').hidden = !showOrigin;
  if (showOrigin) text('monitor-origin', 'monitorPrevious', clock(game.previous.minute), t(game.previous.text));
  const canSaveExcerpt = monitorSelection === 'future' && !known('leak');
  $('excerpt-prompt').hidden = !canSaveExcerpt;
  $('save-excerpt').hidden = !canSaveExcerpt;
  $('excerpt-compare').hidden = monitorSelection !== 'excerptSaved' || !known('practice');
}

function logRows(container) {
  $(container).replaceChildren(...game.run.log.map(({ minute, text: key }) => {
    const item = node('li');
    item.append(node('time', clock(minute)), node('span', t(key)));
    return item;
  }));
}

const epilogueUnlocked = () => game.unlocked.length === Object.keys(ENDINGS).length;
const epilogueLabel = () => game.epilogueProgress === 'archive' ? 'epilogueResume'
  : game.epilogueSeen ? 'epilogueReplay' : 'epilogueOpen';

function renderGoals() {
  const run = game.run;
  const show = game.loop > 1 && run.elapsed === 0 && !run.outcome;
  $('loop-goals').hidden = !show;
  if (!show) return;
  const recommended = recommendedGoal();
  const goal = run.goal || recommended;
  for (const button of $('loop-goals').querySelectorAll('[data-goal]')) {
    const id = button.dataset.goal;
    text(button.id, id === 'backup' && retryEnvelopeAirtime() ? 'goalOpenEnvelope' : LOOP_GOALS[id].label);
    button.setAttribute('aria-pressed', String(run.goal === id));
    button.dataset.suggested = String(!run.goal && recommended === id);
  }
  const openingEnvelope = goal === 'backup' && retryEnvelopeAirtime();
  const experiment = game.previous?.experiment;
  text('goal-tip', experiment?.goal === goal ? experiment.tip
    : openingEnvelope ? 'goalOpenEnvelopeTip' : goal ? LOOP_GOALS[goal].tip : 'goalAllTip');
  $('goal-recommended').hidden = Boolean(run.goal || !recommended);
  if (recommended) text('goal-recommended', 'goalRecommended', $('goal-' + recommended).textContent);
}

function renderPreventionPlan() {
  const show = showingPreventionPlan();
  const onTime = game.run.elapsed <= CUE_TIME - 2;
  const short = preventionIsShort();
  const queueWarning = short && lateQueueInspection();
  const plan = $('prevention-plan');
  const home = $(queueWarning ? 'queue-prevention' : mobileClock.matches ? 'mobile-status' : 'prevention-home');
  if (plan.parentElement !== home) home.append(plan);
  plan.hidden = !show;
  plan.dataset.short = String(short);
  plan.dataset.first = String(game.loop === 1);
  $('prevention-warning').hidden = !short;
  if (show) text('prevention-deadline', queueWarning ? 'queueLastAction' : short ? onTime ? 'preventionShort' : 'preventionLate' : 'preventionDeadline');
  $('prevention-backup-hint').hidden = queueWarning;
  if (queueWarning) text('prevention-budget', known('practice') ? 'queueBackupTime' : 'queueSaveOriginal');
  else if (short) text('prevention-budget', 'preventionBudget', CUE_TIME - game.run.elapsed, preventionActionCount());
  for (const id of ['schedule', 'practice']) {
    const slot = $('prevention-' + id + '-action');
    const choice = show && onTime && !short ? $('actions').querySelector(`[data-action="${id}"]`) : null;
    slot.replaceChildren(...(choice ? [choice] : []));
    if (!show) continue;
    const status = $('prevention-' + id + '-status');
    status.dataset.found = String(known(id));
    text(status.id, known(id) ? 'preventionChecked' : 'preventionPending');
  }
}

function renderAnnouncementCheck() {
  const r = game.run;
  const open = showingAnnouncementPrep(r);
  $('announcement-check').hidden = !open;
  $('backup-announce').hidden = endingScene?.beat !== 'winnerReady';
  document.body.dataset.announcement = String(open);
  if (!open) return;
  const confirmed = r.announcementReady || endingScene?.beat === 'winnerReady';
  const signals = confirmed ? 2 : announcementSignal;
  $('announcement-check').dataset.signal = String(signals);
  for (const [team, needed] of [['yellow', 1], ['blue', 2]]) {
    $(team + '-announcement').dataset.state = signals >= needed ? 'accepted' : 'waiting';
    text(team + '-announcement-status', signals >= needed ? 'announcementSignalReady' : 'announcementSignalWaiting');
  }
  text('announcement-line', confirmed ? 'announcementBothConfirmed'
    : ['announcementAsk', 'announcementYellow', 'announcementBlue'][signals]);
}

function endingExperiment(run) {
  const remaining = missingEndingGoals();
  const repair = endingFor(run).next;
  const goal = repair && remaining.includes('backup') ? 'backup' : remaining[0] ?? '';
  if (goal === 'clean') {
    const tip = !known('practice') ? 'turnTryOriginal' : !known('schedule') ? 'turnTryQueue'
      : !known('proof') ? 'turnTryCompare' : 'turnTrySwap';
    return { goal, tip };
  }
  if (goal === 'backup') return { goal, tip: repair === 'rewindAirtimeHint' ? 'turnTryEnvelope' : 'turnTryHandoff' };
  return { goal, tip: goal === 'held' ? 'turnTryHeld' : 'turnTryEpilogue' };
}

function renderEnding(live) {
  const r = game.run;
  $('ending').hidden = !r.outcome || endingScene?.beat === 'winnerReady';
  if (!r.outcome) return;
  const paused = Boolean(endingScene?.paused);
  const replay = Boolean(endingScene?.replay);
  $('ending').dataset.beat = endingScene?.beat ?? 'result';
  $('ending').dataset.paused = String(paused);
  $('ending').dataset.replay = String(replay);
  $('ending-resume-panel')?.toggleAttribute('hidden', !paused);
  if (paused) {
    const seconds = endingScene.announcementSeconds ?? 0;
    const announcement = endingScene.beat === 'announce';
    text('ending-resume-copy', endingScene.resumeError ? 'endingResumeError'
      : announcement && seconds > 0 ? 'endingResumeAt' : 'endingResumePrompt', playbackTime(seconds));
    text('ending-resume', endingScene.restoring ? 'archiveAudioLoading' : 'endingResume');
    $('ending-resume').disabled = Boolean(endingScene.restoring);
    $('ending-restart').hidden = !announcement || seconds <= 0;
  }
  $('ending-routes-panel')?.setAttribute('hidden', '');
  const showingBackupOptions = endingScene?.beat === 'question';
  $('backup-options').hidden = !showingBackupOptions;
  $('backup-confirm').hidden = !showingBackupOptions;
  if (showingBackupOptions) renderBackupOptions('backup-options');
  for (const id of ['ending-count', 'ending-story', 'ending-next', 'rewind', 'end-replay']) $(id).hidden = Boolean(live);
  $('ending-skip').hidden = paused || !live?.skip;
  $('ending-skip').classList.toggle('primary', endingScene?.beat === 'winnerReaction');
  $('archive-tabs').hidden = !replay;
  $('archive-position').hidden = !replay;
  $('replay-scene-audio').hidden = !replay;
  $('replay-scene-restart').hidden = !replay;
  if (replay) {
    for (const button of $('archive-tabs').querySelectorAll('[data-archive-beat]')) {
      button.setAttribute('aria-pressed', String(button.dataset.archiveBeat === endingScene.beat));
    }
  }
  $('replay-return').hidden = !replay;
  $('replay-announcement').hidden = Boolean(live) || !WINNER_ANNOUNCEMENTS[r.outcome];
  $('ending-turn-review').hidden = Boolean(live);
  $('ending-epilogue').hidden = Boolean(live) || !epilogueUnlocked();
  text('ending-epilogue', epilogueLabel());
  $('ending-actions').hidden = paused || Boolean(live && !live.skip && !showingBackupOptions && !replay);
  $('ending-on-air').hidden = paused || !live || live.mic === 'off';
  $('ending-standby').hidden = !live?.standby;
  $('hold-receipts').hidden = paused || r.outcome !== 'held';
  const hearingHold = endingScene?.beat === 'notice';
  text('hold-blue-state', hearingHold ? 'roomState' : 'holdBlueReceipt', t('classroomBlue'), t('holdRoomListening'));
  text('hold-yellow-state', hearingHold ? 'roomState' : 'holdYellowReceipt', t('classroomYellow'), t('holdRoomListening'));
  $('hold-dialogue').hidden = r.outcome !== 'held' || Boolean(live);
  const decision = $('hold-decision');
  if (decision) decision.hidden = true;
  const reactions = WINNER_REACTIONS[r.outcome];
  $('winner-reactions').hidden = paused || !reactions || Boolean(live && !live.published);
  if (reactions && !$('winner-reactions').hidden) {
    const { winner, winningLine, otherLine } = reactions;
    const other = winner === 'blue' ? 'yellow' : 'blue';
    for (const [id, team, line] of [['winner-room', winner, winningLine], ['other-room', other, otherLine]]) {
      $(id).dataset.team = team;
      text(id + '-title', team === 'blue' ? 'classroomBlue' : 'classroomYellow');
      text(id + '-line', line);
    }
  }
  renderReactionSpeaker(endingScene?.speaker ?? '');
  if (live) {
    text('ending-skip', live.skip);
    text('ending-category', live.cue);
    text('ending-title', live.title);
    $('ending-caption').hidden = (paused && endingScene.beat !== 'announce') || !live.caption;
    if (endingScene.beat === 'announce') {
      $('ending-caption').dataset.winnerLine = t(live.caption);
      renderWinnerCaption(endingScene);
    } else setEndingCaption(live.caption);
    if (replay) renderArchivePlayback(endingScene);
    return;
  }
  const ending = endingFor(r);
  if (decision && ending.decision) {
    decision.textContent = t(ending.decision);
    decision.hidden = false;
  }
  $('ending-caption').hidden = false;
  if (r.outcome === 'backup') text('ending-category', 'backupResultLabel', scoreLine('backup'));
  else text('ending-category', 'endingLabel');
  text('ending-count', 'endingCount', game.unlocked.length);
  text('ending-title', ending.title);
  setEndingCaption(ending.caption);
  text('ending-story', ending.story);
  const choice = { clean: 'turnChoiceClean', backup: 'turnChoiceBackup', held: 'turnChoiceHeld' }[r.outcome];
  text('ending-choice', ending.story === 'endHeldMissedAirtime' ? 'turnChoiceNoAirtime'
    : ending.decision === 'endHeldMissedDeparture' ? 'turnChoiceDeparture' : choice);
  text('ending-effect', { clean: 'turnEffectClean', backup: 'turnEffectBackup', held: 'turnEffectHeld' }[r.outcome]);
  const experiment = endingExperiment(r);
  text('ending-experiment', experiment.tip);
  const remaining = [experiment.goal, ...missingEndingGoals().filter((goal) => goal !== experiment.goal)].filter(Boolean);
  if (epilogueUnlocked()) text('ending-next', 'endAll');
  else {
    const labels = remaining.map((id) => t(LOOP_GOALS[id].endingLabel)).join(', ');
    text('ending-next', 'turnRemaining', labels);
    if ($('ending-routes')) {
      $('ending-routes').replaceChildren(...remaining.map((id, index) => {
        const button = node('button', t(LOOP_GOALS[id].startLabel), index ? 'utility' : 'primary');
        button.type = 'button';
        button.dataset.endingGoal = id;
        return button;
      }));
      $('ending-routes-panel').hidden = false;
    }
  }
}

function renderBackupRoute() {
  const r = game.run;
  const route = $('backup-route');
  const home = $(mobileClock.matches ? 'mobile-status' : 'desktop-clock-slot');
  if (route.parentElement !== home) home.append(route);
  route.hidden = Boolean(!r.elapsed || r.outcome || r.queued || (!r.assigned && activeGoal() !== 'backup'));
  if (route.hidden) return;
  if (r.elapsed < CUE_TIME) {
    const line = t('backupRouteBefore');
    if (route.textContent !== line) route.textContent = line;
    return;
  }
  if (canStartBackup(r)) {
    text(route.id, 'backupRouteHandoff', actionTitle(actionButton('handoff')) ?? t('stepHandoff'));
    return;
  }
  const next = r.handoffPending ? handoffWaiting ? 'backupRouteResume' : 'backupRouteNotice'
    : r.assigned && !r.backup && r.elapsed === CUE_TIME + 1 ? 'backupRouteEnvelope'
    : r.backup && !r.returned && r.elapsed <= CUE_TIME + 2 ? 'backupRouteReturn'
    : lastBackupChance(r) ? 'backupRouteAir' : 'backupRouteHold';
  if (route.textContent !== t(next)) text(route.id, next);
}

function renderQuizGuide() {
  const r = game.run;
  const timeline = $('rewind-timeline');
  const steps = $('quiz-steps');
  timeline.hidden = r.elapsed !== 0 || Boolean(r.outcome);
  if (!timeline.hidden) {
    const goal = activeGoal();
    $('rewind-backup-cutoff').hidden = goal !== 'backup';
    text('rewind-cue-label', goal === 'backup' ? 'rewindHandoff' : goal === 'held' ? 'rewindLeak' : 'rewindDeadline');
  }
  $('track').hidden = !timeline.hidden;
  const backupAvailable = r.assigned ? (r.handoffPending || r.backup || r.elapsed <= CUE_TIME + 1) : !missedBackup(r);
  const action = primaryAction();
  const id = action?.dataset.action;
  const now = r.handoffPending && handoffWaiting ? $('handoff-resume').textContent : actionTitle(action);
  let labels = [];
  let current = 0;
  let next;
  if (!r.outcome && !r.queued && backupAvailable && (r.assigned || activeGoal() === 'backup')) {
    labels = ['stepHandoff', 'stepEnvelope', 'stepBackupAir'];
    current = !r.assigned || r.handoffPending ? 0 : r.backup ? 2 : 1;
    if (!r.assigned && id !== 'handoff') next = 'stepHandoff';
    else if (id === 'getBackup') next = 'returnStudio';
    else if (id === 'returnStudio') next = 'stepBackupAir';
  } else if (!r.outcome && consideringPrevention() && !preventionIsShort()) {
    labels = ['stepQueue', 'stepMatch', 'stepSwap'];
    current = !known('schedule') ? 0 : known('proof') ? 2 : 1;
    if (id === 'mute') next = known('schedule') && !known('practice') ? 'stepOriginal' : labels[current];
    else if (id === 'schedule' && !known('practice')) next = 'stepOriginal';
    else if (id === 'practice' || id === 'findExcerpt') next = 'stepMatch';
    else if (id === 'check') next = 'stepLeakSource';
    else if (id === 'swap') next = 'stepQuestion';
  } else if (!r.outcome && r.queued) {
    labels = ['stepQuestion', 'stepGrade', 'stepWinner'];
    current = r.checked ? 2 : r.questionDelivered ? 1 : 0;
  }
  steps.hidden = !labels.length || !now;
  if (steps.hidden) {
    steps.replaceChildren();
    return;
  }
  const upcoming = labels.slice(current + 1);
  if (next && next !== upcoming[0]) upcoming.unshift(next);
  const titles = [...labels.slice(0, current).map((label) => t(label)), now, ...upcoming.map((label) => t(label))];
  steps.replaceChildren(...titles.map((title, index) => {
    const item = node('li');
    const state = index === current ? 'current' : index < current ? 'done' : index === current + 1 ? 'next' : 'later';
    item.dataset.state = state;
    if (state === 'current') item.setAttribute('aria-current', 'step');
    if (state === 'current' || state === 'next') {
      item.append(node('span', t(state === 'current' ? 'stepNow' : 'stepNext') + ' '));
    }
    item.append(document.createTextNode(title));
    return item;
  }));
}

function renderClock(minute, live, classrooms) {
  const r = game.run;
  const face = $('clock').closest('.clock-face');
  const slot = $(mobileClock.matches ? 'mobile-clock-slot' : 'desktop-clock-slot');
  if (slot && face.parentElement !== slot) slot.append(face);
  const tools = $(mobileClock.matches ? 'mobile-play-tools' : 'desktop-play-tools');
  if (tools && $('sound').parentElement !== tools) tools.append($('sound'), $('journal-open'));
  $('clock').textContent = clock(minute);
  const remaining = LIMIT - minute;
  const phase = { received: 'classroomHeard', solving: 'classroomSolving', first: 'classroomAnswerIn', ready: 'clockAnswersReady' }[classrooms?.phase];
  const paused = endingScene?.paused;
  const airing = !paused && (live?.mic === 'open' || live?.mic === 'jiuMic' || awaitingQuestion(r) || (r.handoffPending && !handoffWaiting));
  face.dataset.mode = endingScene?.replay ? 'replay' : airing ? 'live' : paused || r.swapBriefPending || showingAnnouncementPrep(r) ? 'standby' : '';
  if (paused) text('budget', 'endingPaused');
  else if (showingAnnouncementPrep(r)) text('budget', r.announcementReady || r.outcome ? 'clockWinnerReady' : 'clockClassReady');
  else if (gradingQuiz()) text('budget', 'clockGrading');
  else if (phase) text('budget', phase);
  else if (live) text('budget', live.status);
  else if (r.outcome) text('budget', 'closed');
  else if (r.swapBriefPending) text('budget', 'questionStandby');
  else if (awaitingQuestion(r)) text('budget', 'clockQuestionLive');
  else if (minute < CUE_TIME) {
    const untilBroadcast = CUE_TIME - minute;
    const goal = activeGoal();
    const prevent = !r.queued && goal !== 'backup' && goal !== 'held';
    text('budget', prevent ? 'fileDeadline' : 'leakDeadline', t(untilBroadcast === 1 ? 'one' : 'actionCount', untilBroadcast));
  } else if (canStartBackup(r) || r.assigned) {
    text('budget', 'backupDeadlineClock', t(remaining === 1 ? 'one' : 'actionCount', remaining));
  } else text('budget', remaining === 1 ? 'budgetOne' : 'budget', remaining);
}

function restoreMobileControls() {
  for (const { control, anchor } of dockedControls) anchor.replaceWith(control);
  dockedControls = [];
}

function updateDockHeight() {
  document.documentElement.style.setProperty('--mobile-actions-height', `${Math.ceil(mobileActions.getBoundingClientRect().height)}px`);
}

function renderMobileControls(focused) {
  if (!mobileActions) return;
  const actions = $('actions');
  const otherButton = $('other-actions-open');
  const guidedMenu = $('guided-other-actions');
  const desktopGuide = !mobileClock.matches && actions.childElementCount > 0
    && Boolean($('opening-action').children.length || $('guided-action').children.length);
  guidedMenu.hidden = !desktopGuide;
  if (!desktopGuide) guidedMenu.open = false;
  // 큰 화면: '다른 행동'을 장면 카드 안 대표 행동 바로 아래에 둔다
  const guideHost = $('guided-action').children.length ? $('guided-action') : $('opening-action');
  if (desktopGuide) { if (guideHost.nextElementSibling !== guidedMenu) guideHost.after(guidedMenu); }
  else if (guidedMenu.parentElement !== $('choices')) $('actions-home').after(guidedMenu);
  $('choices').dataset.guided = String(desktopGuide);
  const actionsSlot = $(mobileClock.matches && otherActions?.open ? 'other-actions-list'
    : desktopGuide ? 'guided-other-actions' : 'actions-home');
  if (actionsSlot && actions.parentElement !== actionsSlot) actionsSlot.append(actions);
  if (!mobileClock.matches) {
    if (otherActions?.open) otherActions.close('resize');
    if (otherButton) otherButton.hidden = true;
    mobileActions.hidden = true;
    updateDockHeight();
    return;
  }
  const visible = (id) => {
    const control = $(id);
    return control && !control.closest('[hidden]') ? control : null;
  };
  const r = game.run;
  const primary = primaryAction();
  let controls = [];
  let layout = 'single';
  if (gradingQuiz()) controls = [$('answer-list')];
  else if (endingScene) {
    controls = [visible('ending-resume'), visible('ending-restart'), visible('backup-confirm')];
    if (endingScene.paused) layout = 'split';
    if (!inWinnerBroadcast(endingScene)) controls.push(visible('ending-skip'));
  } else if (r.outcome) controls = [visible('ending-routes') ?? visible('ending-epilogue')];
  else {
    const saveExcerpt = visible('save-excerpt');
    const compare = visible('excerpt-compare');
    if (compare) controls = [compare];
    else if (saveExcerpt) {
      controls = [saveExcerpt, primary?.dataset.action === 'findExcerpt' ? null : primary];
      layout = 'split';
    } else if (canStartBackup(r) || lastBackupChance(r)) {
      controls = [primary, actionButton(primary?.dataset.action === 'hold' ? 'handoff' : 'hold')];
      layout = 'decision';
    } else if (!primary?.closest('#announcement-check, #prevention-plan')) controls = [primary];
  }
  const primaryActions = $('mobile-primary-actions') ?? mobileActions;
  for (const control of controls.filter(Boolean)) {
    const anchor = document.createComment('mobile control home');
    control.before(anchor);
    dockedControls.push({ control, anchor });
    primaryActions.append(control);
  }
  const hasOtherActions = Boolean(otherActions && actions.childElementCount);
  if (otherButton) otherButton.hidden = !hasOtherActions;
  if (!hasOtherActions && otherActions?.open) otherActions.close('stage');
  mobileActions.hidden = !dockedControls.length && !hasOtherActions;
  mobileActions.dataset.layout = dockedControls.length > 1 ? layout : 'single';
  updateDockHeight();
  if (mobileActions.contains(focused)) focused.focus({ preventScroll: true });
}

function revealPanel(panel, includeDesktop = false) {
  if ((!includeDesktop && !mobileClock.matches) || !panel?.getClientRects().length || document.querySelector('dialog[open]')) return;
  const top = Math.max(0, $('mobile-status')?.getBoundingClientRect().bottom ?? 0);
  const bottom = mobileActions && !mobileActions.hidden ? mobileActions.getBoundingClientRect().top : window.innerHeight;
  const rect = panel.getBoundingClientRect();
  if (rect.top < top || rect.bottom > bottom) {
    panel.scrollIntoView({ block: rect.height > bottom - top ? 'start' : 'nearest', inline: 'nearest' });
  }
}

function render() {
  if (renderFirstBroadcast()) return;
  const focused = document.activeElement;
  const wasRelay = document.body.dataset.relay === 'true';
  restoreMobileControls();
  const r = game.run;
  const live = liveEndingView();
  const classrooms = classroomView();
  const minute = endingScene?.minute ?? r.elapsed;
  renderClock(minute, live, classrooms);
  text('loop', 'round', game.loop);
  text('mission', live?.title ?? (gradingQuiz() ? 'missionGrade' : mission()));
  $('memory').hidden = !game.previous;
  if (game.previous) text('memory', 'previous', clock(game.previous.minute), t(game.previous.text));
  const hint = { logBackupClosed: 'rewindBackupHint', logBackupAirtimeMissed: 'rewindAirtimeHint', logMicCheckRewind: 'rewindMicHint' }[game.previous?.text];
  const hintGoal = game.previous?.text === 'logMicCheckRewind' ? 'clean' : 'backup';
  $('rewind-hint').hidden = !hint || r.elapsed !== 0 || Boolean(r.goal && r.goal !== hintGoal);
  if (hint) text('rewind-hint', hint);
  $('journal-count').textContent = game.known.length;
  $('track').replaceChildren(...Array.from({ length: LIMIT }, (_, i) =>
    node('i', '', i < minute ? '' : i === CUE_TIME - 1 ? 'remaining deadline' : 'remaining')));
  document.body.dataset.urgent = String(!r.outcome && r.elapsed >= CUE_TIME - 1);
  document.body.dataset.incident = String(r.leaked);
  document.body.dataset.emergency = String(r.leaked && r.elapsed === CUE_TIME && !r.outcome);
  document.body.dataset.backupDeadline = String(lastBackupChance(r));
  document.body.dataset.delivery = String(r.queued && r.elapsed === CUE_TIME && !r.outcome);
  document.body.dataset.swapBrief = String(r.swapBriefPending);
  document.body.dataset.answering = String(r.queued && r.answersClosed && !r.outcome);
  document.body.dataset.classrooms = String(Boolean(classrooms));
  document.body.dataset.ended = String(Boolean(r.outcome));
  document.body.dataset.endingFocus = String(Boolean(endingScene && ENDING_BEATS[endingScene.kind].includes(endingScene.beat)));
  $('history').hidden = Boolean(live) || !r.log.length;
  $('journal-open').disabled = Boolean(live || r.handoffPending);
  $('replay-intro').disabled = Boolean(live || r.handoffPending);
  $('menu-ending-records').hidden = !game.unlocked.length || Boolean(live || r.handoffPending);
  $('menu-epilogue').hidden = !epilogueUnlocked() || Boolean(live) || (!r.outcome && r.elapsed !== 0);
  text('menu-epilogue', epilogueLabel());
  renderSound();
  renderScene(live);
  renderGoals();
  $('swap-brief').hidden = !r.swapBriefPending;
  renderClassrooms(classrooms);
  renderAnswers();
  renderAnnouncementCheck();
  renderChoices();
  renderPreventionPlan();
  renderBackupRoute();
  renderQuizGuide();
  renderEnding(live);
  renderMobileControls(focused);
  if (!wasRelay && document.body.dataset.relay === 'true') revealPanel($('scene'));
  logRows('history-list');
  if ($('review-dialog').open) logRows('review-list');
}

function leakRecordingCopy() {
  if (game.run.leaked) return { title: 'leakClueThisRun', shortTitle: 'compareLeakThisRun', fact: 'leakFactThisRun' };
  if (game.leakOrigin === 'future') return {
    title: 'leakClueFuture', shortTitle: 'compareLeakFuture', fact: game.run.queued ? 'leakFactPrevented' : 'leakFactFuture',
  };
  if (game.leakOrigin === 'rewound') return { title: 'leakClueRewound', shortTitle: 'compareLeakRewound', fact: 'leakFactRewound' };
  return { title: 'leakClue', shortTitle: 'compareLeak', fact: 'leakFact' };
}

function showJournalCaption(track, cue) {
  track.cue = cue;
  text('journal-caption-text', track.cues[cue][1]);
  $('journal-caption-text').scrollTop = 0;
}

const journalCueAt = (track, seconds) => track.cues.findLastIndex(([start]) => seconds >= start);
const journalAudioLabels = {
  loading: 'journalAudioLoading', playing: 'journalAudioPause', paused: 'journalAudioResume', error: 'journalAudioRetry',
};

function renderJournalClipButton(button) {
  const { journalClip, journalLabel, journalTitle } = button.dataset;
  const state = journalTrack?.clip === journalClip ? journalTrack.state
    : game.journalPositions[journalClip] ? 'paused' : 'ready';
  const full = journalLabel === 'recordingFullListen';
  const resume = journalLabel === 'recordingCandidateTail' ? 'recordingCandidateResume'
    : journalLabel === 'recordingTailListen' ? 'journalResumeTail' : full ? 'journalResumeFull' : 'journalAudioResume';
  const label = t(state === 'paused' ? resume : journalAudioLabels[state] ?? journalLabel);
  button.textContent = label;
  button.setAttribute('aria-label', label + ' · ' + t(journalTitle));
  if (state === 'ready') delete button.dataset.recordingState;
  else button.dataset.recordingState = state;
  button.setAttribute('aria-disabled', String(state === 'loading'));
}

function renderJournalClipButtons(clip) {
  for (const button of $('journal').querySelectorAll(`[data-journal-clip="${clip}"]`)) renderJournalClipButton(button);
}

function renderJournalTransport() {
  const state = journalTrack?.state;
  const disabled = !journalTrack || state === 'loading';
  const label = journalAudioLabels[state] ?? (state === 'ended' ? 'journalAudioRestart' : 'journalAudioStart');
  text('journal-transport', label);
  $('journal-transport').disabled = disabled;
  $('journal-repeat').disabled = disabled;
  renderJournalTime();
}

function renderJournalTime() {
  const position = $('journal-caption-time');
  position.hidden = !journalTrack;
  if (!journalTrack) return;
  const elapsed = playbackTime(journalTrack.player?.currentTime ?? journalTrack.start);
  if (position.textContent !== elapsed) position.textContent = elapsed;
  position.setAttribute('aria-label', t('journalTimeLabel', elapsed));
}

function rememberJournalTrack(track = journalTrack) {
  const player = track?.player;
  if (!player) return;
  const seconds = player.ended || player.currentTime <= 0 ? undefined : player.currentTime;
  if (seconds === game.journalPositions[track.clip]) return;
  if (seconds === undefined) delete game.journalPositions[track.clip];
  else game.journalPositions[track.clip] = seconds;
  save();
}

function setJournalPlayback(track, state) {
  track.state = state;
  if (state === 'paused' || state === 'ended') rememberJournalTrack(track);
  renderJournalClipButtons(track.clip);
  renderJournalTransport();
}

function clearJournalPlayback() {
  const track = journalTrack;
  journalTrack = null;
  if (track) {
    if (audio === track.player) stopAudio(true);
    rememberJournalTrack(track);
    if (track.source) URL.revokeObjectURL(track.source);
    renderJournalClipButtons(track.clip);
  }
  renderJournalTransport();
}

function playJournalTrack(track) {
  const { player } = track;
  if (audio !== player) stopAudio(true);
  audio = player;
  setJournalPlayback(track, 'loading');
  player.play().catch((error) => {
    if (journalTrack !== track || track.player !== player || audio !== player) return;
    setJournalPlayback(track, error.name === 'NotAllowedError' && player.currentTime > 0 ? 'paused' : 'error');
  });
}

async function startJournalTrack(track, seconds = 0) {
  if (audio === track.player) stopAudio(true);
  if (track.source) URL.revokeObjectURL(track.source);
  track.player = null;
  track.source = null;
  track.start = seconds;
  setJournalPlayback(track, 'loading');
  let prepared;
  try {
    if (seconds > 0) prepared = await loadRecordingAt(track.clip, seconds);
  } catch {
    if (journalTrack === track) setJournalPlayback(track, 'error');
    return;
  }
  if (journalTrack !== track || !$('journal').open) {
    if (prepared) URL.revokeObjectURL(prepared.source);
    return;
  }
  const player = track.player = prepared?.player ?? new Audio(audioSource(track.clip));
  track.source = prepared?.source;
  const isCurrent = () => journalTrack === track && track.player === player && $('journal').open;
  const syncCaption = () => {
    if (!isCurrent() || player.paused || player.seeking) return;
    renderJournalTime();
    if (track.repeatUntil !== null) {
      if (player.currentTime >= track.repeatUntil) {
        track.repeatUntil = null;
        player.pause();
      }
      return;
    }
    const cue = journalCueAt(track, player.currentTime);
    if (cue !== track.cue) showJournalCaption(track, cue);
  };
  let frame;
  const watchSentence = () => {
    syncCaption();
    if (isCurrent() && !player.paused && track.repeatUntil !== null) frame = requestAnimationFrame(watchSentence);
  };
  player.addEventListener('timeupdate', syncCaption);
  player.addEventListener('playing', () => {
    if (!isCurrent()) return;
    setJournalPlayback(track, 'playing');
    syncCaption();
    cancelAnimationFrame(frame);
    if (track.repeatUntil !== null) frame = requestAnimationFrame(watchSentence);
  });
  player.addEventListener('pause', () => {
    if (isCurrent() && player.paused && !player.ended && track.state === 'playing') setJournalPlayback(track, 'paused');
  });
  player.addEventListener('ended', () => {
    if (isCurrent()) setJournalPlayback(track, 'ended');
  });
  player.addEventListener('error', () => {
    if (isCurrent()) setJournalPlayback(track, 'error');
  });
  playJournalTrack(track);
}

function toggleJournalTrack(track) {
  if (track.state === 'playing') {
    track.player.pause();
    setJournalPlayback(track, 'paused');
  } else if (track.state === 'paused') {
    if (track.player) playJournalTrack(track);
    else startJournalTrack(track, track.start);
  } else if (track.state === 'ended') {
    track.repeatUntil = null;
    showJournalCaption(track, 0);
    startJournalTrack(track);
  } else if (track.state === 'ready' || track.state === 'error') {
    startJournalTrack(track, track.start);
  }
}

function selectJournalRecording(button, play = false) {
  const { journalClip: clip, journalTitle: title, journalLabel: label, journalCaption: caption } = button.dataset;
  clearJournalPlayback();
  const start = game.journalPositions[clip] ?? 0;
  const cues = JOURNAL_CAPTION_CUES[clip] ?? [[0, caption]];
  const track = journalTrack = { clip, cues, start, repeatUntil: null };
  game.journalLastClip = clip;
  save();
  text('journal-caption-source', 'journalCaptionSource', t(label), t(title));
  showJournalCaption(track, journalCueAt(track, start));
  if (play) startJournalTrack(track, start);
  else setJournalPlayback(track, start ? 'paused' : 'ready');
}

function cluePlayback(recording, title, label) {
  const listen = node('button', '', 'utility');
  listen.type = 'button';
  listen.setAttribute('aria-controls', 'journal-caption');
  listen.dataset.journalClip = recording.clip;
  listen.dataset.journalTitle = title;
  listen.dataset.journalLabel = label;
  listen.dataset.journalCaption = recording.caption;
  renderJournalClipButton(listen);
  listen.addEventListener('click', () => {
    const source = recordingForClip(recording.clip);
    if (source && source !== recordingSource) renderRecordingTransport(source);
    if (journalTrack?.clip === recording.clip) { toggleJournalTrack(journalTrack); return; }
    selectJournalRecording(listen, true);
  });
  return listen;
}

$('journal-transport').addEventListener('click', () => {
  if (journalTrack) toggleJournalTrack(journalTrack);
});
$('journal-repeat').addEventListener('click', () => {
  const track = journalTrack;
  if (!track || track.state === 'loading') return;
  track.repeatUntil = track.cues[track.cue + 1]?.[0] ?? null;
  startJournalTrack(track, track.cues[track.cue][0]);
});

function renderRecordingTransport(id) {
  recordingSource = id;
  for (const source of $('compare-options').querySelectorAll('[data-recording-source]')) {
    source.setAttribute('aria-pressed', String(source.dataset.recordingSource === id));
  }
  $('recording-transport').hidden = !id;
  if (!id) return;
  const title = id === 'leak' ? leakRecordingCopy().title : CLUES[id].title;
  text('recording-active', 'recordingActive', t(RECORDING_LABELS[id]));
  const full = cluePlayback(CLUES[id], title, 'recordingFullListen');
  const tail = cluePlayback(RECORDING_TAILS[id], title, 'recordingTailListen');
  full.id = 'recording-full';
  tail.id = 'recording-tail';
  $('recording-controls').replaceChildren(full, tail);
  text('recording-tail-text', RECORDING_TAILS[id].caption);
}

$('recording-transcript').addEventListener('click', () => {
  const transcript = $('recording-tail-text');
  transcript.hidden = !transcript.hidden;
  $('recording-transcript').setAttribute('aria-expanded', String(!transcript.hidden));
});

function renderJournal() {
  const leak = leakRecordingCopy();
  const atLeak = canStartBackup(game.run);
  text('journal-close', atLeak ? 'relayBackShort' : 'close');
  $('journal-close').setAttribute('aria-label', t(atLeak ? 'relayBackDecision' : 'close'));
  $('journal-clues').replaceChildren(...game.known.map((id) => {
    const clue = CLUES[id];
    const { title, fact } = id === 'leak' ? leak : clue;
    const item = node('li');
    item.append(node('h3', t(title)), id === 'schedule' ? queueFilePair() : node('p', t(fact)));
    if (clue.clip) {
      const listen = cluePlayback(clue, title, 'audioReplay');
      listen.dataset.clip = id;
      item.append(listen);
    }
    return item;
  }));
  const options = $('compare-options');
  const recordings = $('recording-pair');
  const available = RECORDINGS.filter(known);
  options.replaceChildren(...available.map((id) => {
    const sample = node('div', '', 'recording-sample');
    sample.id = id + '-sample';
    const source = node('button', '', 'utility recording-source');
    source.type = 'button';
    source.dataset.recordingSource = id;
    source.setAttribute('aria-controls', 'recording-transport');
    source.append(node('strong', t(RECORDING_LABELS[id])));
    const time = id === 'leak' ? t(game.run.leaked ? 'recordingAiredAt'
      : game.leakOrigin === 'future' ? 'recordingFromFuture' : 'recordingFromPrevious')
      : id === 'practice' || id === 'finalQuestion' ? t('recordingSavedAt', id === 'practice' ? '08:41' : '12:24') : '';
    if (time) source.append(node('span', time));
    source.addEventListener('click', () => {
      if (recordingSource === id) return;
      clearJournalPlayback();
      renderRecordingTransport(id);
      // 위에서 고른 녹음을 아래 자막 칸에도 바로 올려 둔다 (재생은 누를 때)
      selectJournalRecording($('recording-full'));
    });
    const button = node('button', '', 'utility');
    button.type = 'button';
    button.dataset.recording = id;
    button.addEventListener('click', () => toggleComparisonRecording(id));
    sample.append(source, button);
    return sample;
  }));
  const lastSource = recordingForClip(game.journalLastClip);
  renderRecordingTransport(available.includes(recordingSource) ? recordingSource
    : available.includes(lastSource) ? lastSource : available[0]);
  const listenOnly = known('leak') && !known('practice');
  $('recording-missing').hidden = !listenOnly;
  text('recording-missing', atLeak ? 'relayMissingOriginal' : 'recordingMissing');
  text('compare-title', listenOnly ? 'relayListenTitle' : 'compareTitle');
  recordings.hidden = !available.length;
  renderComparison();
}
const matchingSelection = () => selected.size === MATCHING_RECORDINGS.length && MATCHING_RECORDINGS.every((id) => selected.has(id));
const canConnectComparison = () => !replacementRecording && game.compared && matchingSelection()
  && !known('proof') && known('mic') && known('schedule');

function setReplacementRecording(next) {
  if (replacementRecording === next) return;
  if (replacementRecording) {
    clearJournalPlayback();
    text('journal-caption-source', 'journalCaptionTitle');
    text('journal-caption-text', next ? 'recordingCandidatePrompt' : 'journalCaptionPrompt');
    if (next) renderRecordingTransport(next);
  }
  replacementRecording = next;
}

function toggleComparisonRecording(id) {
  if (replacementRecording && selected.has(id)) {
    replaceComparisonRecording(id, replacementRecording);
    return;
  }
  if (selected.has(id)) selected.delete(id);
  else if (selected.size === 2) {
    setReplacementRecording(id);
    renderComparison();
    $('compare-replace-options').querySelector('button')?.focus({ preventScroll: true });
    return;
  } else selected.add(id);
  refreshComparisonSelection();
}

function replaceComparisonRecording(target, replacement) {
  if (!selected.has(target) || selected.has(replacement) || !RECORDINGS.includes(replacement) || !known(replacement)) return;
  const pair = [...selected].map((id) => id === target ? replacement : id);
  selected.clear();
  for (const id of pair) selected.add(id);
  refreshComparisonSelection();
  $('compare').focus({ preventScroll: true });
}

function refreshComparisonSelection() {
  setReplacementRecording(null);
  if (game.compared || comparisonFeedback) comparisonFeedback = 'pairChanged';
  if (game.compared) {
    game.compared = false;
    save();
  }
  selectedSource = '';
  renderComparison();
}

function renderComparisonSelection(canSelect, shortTitle, recordingTitle) {
  const replacing = canSelect && Boolean(replacementRecording);
  $('journal-compare-actions').hidden = !canSelect;
  $('compare-selection-summary').hidden = replacing;
  $('compare-replace').hidden = !replacing;
  $('compare').hidden = replacing;
  $('compare').disabled = !canSelect || replacing || selected.size !== 2;
  text('compare-selected-count', 'compareSelectedCount', selected.size);
  $('compare-selected-pair').replaceChildren(...[...selected].map((id) => node('li', shortTitle(id))));
  if (!replacing) return;
  const replacement = replacementRecording;
  text('compare-replace-target', 'recordingReplaceTarget', shortTitle(replacement));
  $('compare-replace-audio').replaceChildren(
    cluePlayback(RECORDING_TAILS[replacement], recordingTitle(replacement), 'recordingCandidateTail'));
  $('compare-replace-options').replaceChildren(...[...selected].map((id) => {
    const button = node('button', shortTitle(id), 'utility');
    button.type = 'button';
    button.dataset.replaceRecording = id;
    button.setAttribute('aria-label', t('recordingReplaceSlot', shortTitle(id)));
    button.addEventListener('click', () => replaceComparisonRecording(id, replacement));
    return button;
  }));
}

function renderComparison() {
  const r = game.run;
  const atLeak = canStartBackup(r);
  const needsOriginal = !known('practice');
  const needsQueue = !known('schedule');
  const proven = known('proof');
  const canSelect = !needsOriginal && !proven && RECORDINGS.filter(known).length >= 2;
  const compared = game.compared && matchingSelection();
  for (const button of $('compare-options').querySelectorAll('[data-recording]')) {
    const id = button.dataset.recording;
    const included = selected.has(id);
    button.setAttribute('aria-pressed', String(included));
    const title = t(RECORDING_LABELS[id]);
    const swapSlot = included && replacementRecording;
    button.setAttribute('aria-label', swapSlot ? t('recordingReplaceSlot', title)
      : t(included ? 'recordingSelected' : 'recordingSelect') + ' · ' + title);
    button.textContent = t(swapSlot ? 'recordingReplaceRow' : included ? 'recordingAddedShort' : 'recordingAddShort');
    button.hidden = !canSelect;
  }
  $('compare-prompt')?.toggleAttribute('hidden', !canSelect);
  $('compare-queue-note').hidden = needsQueue || proven;
  $('proof-path')?.toggleAttribute('hidden', !proven);
  $('journal-swap')?.toggleAttribute('hidden', !proven || !actionButton('swap'));
  text('compare', comparisonFeedback === 'pairChanged' ? 'compareAgain' : 'compare');
  const leak = leakRecordingCopy();
  const shortTitle = (id) => t(id === 'leak' ? leak.shortTitle : CLUES[id].shortTitle);
  const recordingTitle = (id) => id === 'leak' ? leak.title : CLUES[id].title;
  if ($('compare-pair')) {
    const showPair = compared && !proven || comparisonFeedback === 'pairNo';
    $('compare-pair').hidden = !showPair;
    if (showPair) text('compare-pair', 'comparedPair', ...[...selected].map(shortTitle));
  }
  renderComparisonSelection(canSelect, shortTitle, recordingTitle);
  const readyToConnect = canConnectComparison();
  $('source-choice').hidden = !readyToConnect;
  $('compare-evidence').hidden = !readyToConnect && !proven;
  for (const id of ['proof-taps-evidence', 'proof-files-evidence']) $(id)?.toggleAttribute('hidden', !proven);
  text('source-prompt', r.leaked ? 'sourcePrompt' : 'sourcePromptFuture');
  const micWasOff = r.leaked ? r.leakMicOff : !r.mic;
  text('compare-mic-evidence', proven && game.proofMicOff ? 'proofMicOffEvidence'
    : !proven && micWasOff ? 'compareMicOffEvidence' : 'compareMicIndependentEvidence');
  $('connect').disabled = !readyToConnect || !selectedSource;
  for (const button of $('source-choice').querySelectorAll('[data-source]')) {
    button.setAttribute('aria-pressed', String(button.dataset.source === selectedSource));
  }
  const proof = r.leaked ? 'pairConnectedThisRun' : r.queued ? 'pairConnectedPrevented' : 'pairConnected';
  const micPrompt = r.elapsed === CUE_TIME - 1 ? 'pairNeedMicDeadline' : 'pairNeedMic';
  const queuePrompt = atLeak ? 'pairNeedScheduleAtLeak' : 'pairNeedSchedule';
  const feedback = comparisonFeedback || (proven ? proof : compared
    ? needsQueue ? queuePrompt : !known('mic') ? micPrompt : 'pairYes' : '');
  const showInference = Boolean(feedback) && r.elapsed < CUE_TIME && !r.queued && !r.outcome
    && known('mic') && !needsQueue && !needsOriginal;
  $('compare-inference').hidden = !showInference;
  if (showInference) text('compare-inference', proven ? 'inferenceSwap' : compared ? 'inferenceSource' : 'inferenceMatch');
  const showGuide = atLeak && !proven && (needsOriginal || (compared && needsQueue));
  $('relay-journal-guide').hidden = !showGuide;
  if (showGuide) {
    text('relay-next-plan', needsOriginal ? (needsQueue ? 'relayNextBoth' : 'relayNextOriginal') : 'relayNextQueue');
  }
  $('compare-result').hidden = !feedback && !showGuide;
  $('compare-decision')?.toggleAttribute('hidden', feedback !== 'pairNeedMicDeadline');
  $('compare-feedback').hidden = !feedback;
  text('compare-feedback', feedback);
  const wrongPair = feedback === 'pairNo';
  const alternatives = RECORDINGS.filter((id) => known(id) && !selected.has(id));
  $('compare-relisten').hidden = !wrongPair;
  $('compare-relisten').replaceChildren(...(wrongPair ? [...selected].map((id) => {
    const item = node('div');
    item.append(node('p', shortTitle(id)), cluePlayback(RECORDING_TAILS[id], recordingTitle(id), 'recordingTailListen'));
    if (alternatives.length) {
      const replace = node('select', '', 'utility');
      replace.setAttribute('aria-label', t('recordingReplaceLabel', t(RECORDING_LABELS[id])));
      const prompt = new Option(t('recordingReplacePrompt'), '');
      prompt.disabled = true;
      replace.append(prompt, ...alternatives.map((source) => new Option(t(RECORDING_LABELS[source]), source)));
      replace.value = '';
      replace.addEventListener('change', () => replaceComparisonRecording(id, replace.value));
      item.append(replace);
    }
    return item;
  }) : []));
}
function openJournal() {
  clearJournalPlayback();
  if (!pauseIncident()) stopAudio();
  text('journal-caption-source', 'journalCaptionTitle');
  text('journal-caption-text', 'journalCaptionPrompt');
  journalOpener = document.activeElement;
  journalHadProof = known('proof');
  comparisonFeedback = '';
  selectedSource = '';
  replacementRecording = null;
  recordingSource = null;
  $('recording-tail-text').hidden = true;
  $('recording-transcript').setAttribute('aria-expanded', 'false');
  renderJournal();
  $('journal').showModal();
  if (game.journalLastClip) {
    const selector = `[data-journal-clip="${game.journalLastClip}"]`;
    const last = $('recording-pair').querySelector(selector) ?? $('journal-clues').querySelector(selector);
    if (last) selectJournalRecording(last);
  }
  // 마지막으로 들은 녹음이 없으면, 강조된 녹음을 자막 칸에 올려 둔다
  if (!journalTrack && $('recording-full')) selectJournalRecording($('recording-full'));
  $('journal').querySelector('.dialog-body').scrollTop = 0;
}
$('compare-replace-cancel').addEventListener('click', () => {
  setReplacementRecording(null);
  renderComparison();
  $('compare').focus({ preventScroll: true });
});
for (const id of ['relay-compare', 'incident-compare', 'excerpt-compare']) {
  $(id).addEventListener('click', () => {
    openJournal();
    const title = $('compare-title');
    if (id === 'relay-compare') title.scrollIntoView({ block: 'start' });
    title.focus({ preventScroll: id === 'relay-compare' });
  });
}
$('compare').addEventListener('click', () => {
  if (replacementRecording || selected.size !== 2 || known('proof')) return;
  game.compared = matchingSelection();
  comparisonFeedback = game.compared ? '' : 'pairNo';
  selectedSource = '';
  save();
  renderComparison();
  $('compare-result').scrollIntoView({ block: 'center' });
  $('compare-feedback').focus({ preventScroll: true });
});
for (const button of $('source-choice').querySelectorAll('[data-source]')) {
  button.addEventListener('click', () => {
    if (!canConnectComparison()) return;
    selectedSource = button.dataset.source;
    comparisonFeedback = '';
    renderComparison();
  });
}
$('connect').addEventListener('click', () => {
  if (!canConnectComparison() || !selectedSource) return;
  if (selectedSource !== 'file') {
    const r = game.run;
    comparisonFeedback = (r.leaked ? r.leakMicOff : !r.mic) ? 'sourceWrongMicOff' : 'sourceWrong';
    renderComparison();
    return;
  }
  learn('proof');
  game.proofMicOff = game.run.leaked ? game.run.leakMicOff : !game.run.mic;
  if (!game.run.outcome) record('logProof');
  comparisonFeedback = '';
  clearJournalPlayback();
  save();
  render();
  renderJournal();
  $('compare-result').scrollIntoView({ block: 'center' });
  $('compare-feedback').focus({ preventScroll: true });
});
$('journal-open').addEventListener('click', openJournal);
$('journal-close').addEventListener('click', () => $('journal').close());
$('journal-swap')?.addEventListener('click', () => {
  const swap = actionButton('swap');
  if (!swap) return;
  journalExitFocus = swap;
  $('journal').close();
});
$('journal-continue')?.addEventListener('click', () => {
  journalExitFocus = actionButton('mute') ?? actionButton('advance');
  $('journal').close();
});
$('journal-rewind')?.addEventListener('click', () => rewind('logMicCheckRewind'));
$('journal').addEventListener('close', () => {
  if ($('journal').open) return;
  clearJournalPlayback();
  resumeIncident();
  if (!endingScene) {
    const swap = !journalHadProof && known('proof') ? actionButton('swap') : null;
    const opener = journalOpener?.isConnected && !journalOpener.hidden ? journalOpener : $('journal-open');
    const target = journalExitFocus ?? swap ?? opener;
    target.focus({ preventScroll: target === $('mission') || target === opener || Boolean(mobileActions?.contains(target)) });
  }
  journalExitFocus = null;
  journalOpener = null;
});
function playMonitor() {
  const button = $('monitor');
  if (canStartBackup(game.run)) {
    const checkpoint = savedIncident();
    if (incidentScene?.paused) resumeIncident(true);
    else if (incidentScene) pauseIncident(true);
    else if (checkpoint) resumeSavedIncident(checkpoint);
    else playIncident(true);
    return;
  }
  if (stopRecording(button)) return;
  const [, caption, clip] = monitorInfo();
  monitorSelection = caption;
  render();
  if (document.body.dataset.relay !== 'true') revealPanel($('monitor-caption'));
  if (clip === 'question' && awaitingQuestion(game.run)) playQuestion(true, button);
  else if (clip === 'leak') playIncident(true, button);
  else playAudio(clip, true, null, { button });
}
$('monitor').addEventListener('click', playMonitor);
$('relay-restart').addEventListener('click', () => {
  const r = game.run;
  if (!canStartBackup(r)) return;
  const position = incidentPosition();
  if (r.incidentManualCheckpoint) r.incidentPreviousCheckpoint = r.incidentManualCheckpoint;
  else if (position && !r.incidentPreviousCheckpoint && (position.phase !== 'answer' || position.seconds > .05)) {
    r.incidentPreviousCheckpoint = position;
  }
  r.incidentCheckpoint = null;
  save();
  playIncident(true);
});
$('relay-previous').addEventListener('click', () => {
  const r = game.run;
  if (!canStartBackup(r) || !r.incidentPreviousCheckpoint) return;
  stopAudio();
  r.incidentCheckpoint = r.incidentPreviousCheckpoint;
  r.incidentPreviousCheckpoint = null;
  incidentRestoreFailed = false;
  save();
  updateIncidentScene();
  $('monitor').focus({ preventScroll: true });
});
$('replay-incident').addEventListener('click', ({ currentTarget: button }) => {
  if (stopRecording(button)) return;
  monitorSelection = 'incidentTranscript';
  renderScene();
  playIncident(true, button);
});
$('save-excerpt').addEventListener('click', () => {
  if (monitorSelection !== 'future' || known('leak')) return;
  learn('leak');
  game.leakOrigin = 'future';
  record('excerptLogged');
  monitorSelection = 'excerptSaved';
  save();
  render();
  if (!$('excerpt-compare').hidden) $('excerpt-compare').focus();
  else $('monitor-caption').focus({ preventScroll: true });
});
$('other-actions-open')?.addEventListener('click', () => {
  if (otherActions.open) return;
  pauseIncident();
  $('other-actions-list').append($('actions'));
  otherActions.returnValue = '';
  otherActions.showModal();
});
$('other-actions-close')?.addEventListener('click', () => otherActions.close());
otherActions?.addEventListener('close', () => {
  if (!otherActions.open && $('actions').parentElement === $('other-actions-list')) $('actions-home').append($('actions'));
  if (!otherActions.returnValue && !$('other-actions-open').hidden) $('other-actions-open').focus({ preventScroll: true });
  resumeIncident();
});
function cancelInvestigation() {
  pendingInvestigation = null;
  investigationConfirm.close();
  if (otherActions.open) otherActions.close('decision');
  revealPanel($('scene'), true);
  primaryAction()?.focus({ preventScroll: true });
}

$('investigation-back').addEventListener('click', cancelInvestigation);
investigationConfirm.addEventListener('cancel', (event) => {
  event.preventDefault();
  cancelInvestigation();
});
$('investigation-go').addEventListener('click', () => {
  const choice = pendingInvestigation;
  pendingInvestigation = null;
  investigationConfirm.close();
  if (choice?.run === game.run && canStartBackup(choice.run)) chooseAction(choice.perform);
});
investigationConfirm.addEventListener('close', () => {
  if (!investigationConfirm.open) pendingInvestigation = null;
  resumeIncident();
});
$('review').addEventListener('click', () => {
  if (!pauseIncident()) stopAudio();
  text('review-note', 'reviewNote');
  logRows('review-list');
  $('review-dialog').showModal();
});
$('review-close').addEventListener('click', () => $('review-dialog').close());
$('review-dialog').addEventListener('close', () => resumeIncident());
$('review-rewind').addEventListener('click', () => rewind());
$('rewind').addEventListener('click', () => rewind());
$('ending-routes')?.addEventListener('click', (event) => {
  const goal = event.target.closest('button')?.dataset.endingGoal;
  if (missingEndingGoals().includes(goal)) rewind('', goal);
});
for (const button of $('loop-goals').querySelectorAll('[data-goal]')) {
  button.addEventListener('click', () => {
    if ($('loop-goals').hidden || !Object.hasOwn(LOOP_GOALS, button.dataset.goal)) return;
    game.run.goal = button.dataset.goal;
    save();
    render();
  });
}
$('prevention-backup').addEventListener('click', () => {
  if (!preventionIsShort()) return;
  game.run.goal = 'backup';
  save();
  render();
  primaryAction()?.focus({ preventScroll: true });
});

function endingRecordClips(kind, entry) {
  if (kind === 'held') {
    const notice = entry?.briefed ? EXPLAINED_ENDINGS.held : ENDINGS.held;
    return [
      ['endingRecordNotice', notice.clip, t(notice.caption)],
      ['endingRecordStudent', 'holdStudent', t('holdStudentCaption')],
      ['endingRecordReply', RESULT_SCENES.held.clip, t('holdAnswerCaption')],
    ];
  }
  const announcement = WINNER_ANNOUNCEMENTS[kind];
  const reactions = WINNER_REACTIONS[kind];
  return [
    ['endingRecordAnnouncement', announcement.clip, t(announcement.caption)],
    ['endingRecordReaction', reactions.clip, t(reactions.winningLine) + '\n' + t(reactions.otherLine)],
  ];
}

function renderEndingRecord(kind) {
  const entry = game.endingRecords[kind];
  const record = node('section', '', 'ending-record');
  const summary = { clean: 'endingRecordClean', backup: 'endingRecordBackup', held: 'endingRecordHeld' }[kind];
  const caption = node('p', '', 'ending-record-caption');
  caption.setAttribute('role', 'status');
  const controls = node('div', '', 'end-actions');
  for (const [label, clip, subtitle] of endingRecordClips(kind, entry)) {
    const button = node('button', t(label), 'utility');
    button.type = 'button';
    button.addEventListener('click', () => {
      caption.textContent = subtitle;
      if (!stopRecording(button, true)) playAudio(clip, true, null, { button, keepIncident: true });
    });
    controls.append(button);
  }
  record.append(node('p', entry ? t('endingRecordRound', entry.loop, clock(entry.minute)) : t('endingRecordEarlier'), 'ending-record-round'),
    node('h3', t(ENDINGS[kind].title)), node('p', t(entry?.decision || summary)),
    node('strong', t('publicScoreLabel') + ' · ' + scoreLine(kind)), controls, caption);
  return record;
}

function openEndingRecords(event) {
  if (!game.unlocked.length || endingScene || game.run.handoffPending || document.querySelector('dialog[open]')) return;
  endingRecordsReturn = { opener: event.currentTarget, scroll: window.scrollY };
  $('menu').open = false;
  if (!pauseIncident()) stopAudio();
  $('ending-records-list').replaceChildren(...Object.keys(LOOP_GOALS).filter((kind) => game.unlocked.includes(kind)).map(renderEndingRecord));
  $('ending-records').showModal();
  $('ending-records-close').focus({ preventScroll: true });
}

$('menu-ending-records').addEventListener('click', openEndingRecords);
$('ending-records-open').addEventListener('click', openEndingRecords);
$('ending-records-close').addEventListener('click', () => $('ending-records').close());
$('ending-records').addEventListener('close', () => {
  if ($('ending-records').open) return;
  stopAudio(true);
  resumeIncident();
  const returnTo = endingRecordsReturn;
  endingRecordsReturn = null;
  if (!returnTo) return;
  if (returnTo.opener === $('menu-ending-records')) $('menu').open = true;
  window.scrollTo({ top: returnTo.scroll, behavior: 'instant' });
  if (returnTo.opener === $('ending-records-open')) revealPanel($('ending-turn-review'));
  returnTo.opener.focus({ preventScroll: true });
});

function renderEpilogue() {
  $('epilogue-view').dataset.shot = epilogueScene;
  $('epilogue-clock').textContent = epilogueScene === 'forward' ? '12:41' : '12:40';
  text('epilogue-frame', { record: 'epilogueRecordFrame', archive: 'epilogueArchiveFrame', forward: 'epilogueForwardFrame' }[epilogueScene]);
  $('epilogue-caption').hidden = epilogueScene === 'record';
  if (epilogueScene !== 'record') text('epilogue-caption', epilogueScene === 'forward' ? 'epilogueForwardCaption' : 'epilogueArchiveCaption');
  $('epilogue-advance').hidden = epilogueScene === 'forward';
  $('epilogue-episode').hidden = epilogueScene !== 'forward';
  text('epilogue-advance', epilogueScene === 'record' ? 'epilogueRecordOpen' : 'epilogueAdvance');
}

function openEpilogue() {
  const run = game.run;
  if (!epilogueUnlocked() || endingScene || (!run.outcome && run.elapsed !== 0)) return;
  $('menu').open = false;
  stopAudio();
  epilogueScene = game.epilogueProgress;
  renderEpilogue();
  $('epilogue').showModal();
}

$('ending-epilogue').addEventListener('click', openEpilogue);
$('menu-epilogue').addEventListener('click', openEpilogue);
$('epilogue-advance').addEventListener('click', () => {
  if (!$('epilogue').open || epilogueScene === 'forward') return;
  if (epilogueScene === 'record') {
    epilogueScene = 'archive';
    game.epilogueProgress = epilogueScene;
    save();
    renderEpilogue();
    playAudio('epilogueSave');
    return;
  }
  epilogueScene = 'forward';
  game.epilogueSeen = true;
  game.epilogueProgress = 'record';
  save();
  renderEpilogue();
  playAudio('epilogueClock');
  $('epilogue-close').focus();
});
$('epilogue-close').addEventListener('click', () => $('epilogue').close());
$('epilogue').addEventListener('close', () => {
  stopAudio();
  render();
  const back = game.run.outcome ? 'ending-epilogue' : 'menu-epilogue';
  if (back === 'menu-epilogue') $('menu').open = true;
  $(back).focus({ preventScroll: true });
});
$('end-replay').addEventListener('click', ({ currentTarget: button }) => {
  if (!stopRecording(button)) replayEnding(game.run, button);
});
$('replay-announcement').addEventListener('click', replayWinnerAnnouncement);
$('archive-tabs').addEventListener('click', (event) => {
  const beat = event.target.closest('[data-archive-beat]')?.dataset.archiveBeat;
  if (beat && endingScene?.replay) showArchiveBeat(endingScene, beat);
});
$('replay-scene-audio').addEventListener('click', () => {
  const scene = endingScene;
  if (!scene?.replay) return;
  const track = scene.tracks[scene.beat];
  if (track?.player && !track.failed && !track.player.paused && !track.player.ended) {
    track.automatic = false;
    track.pausedBySetting = false;
    track.player.pause();
    renderArchivePlayback(scene);
    rememberArchive(scene);
  } else {
    playArchiveAudio(scene);
  }
});
$('replay-scene-restart').addEventListener('click', () => {
  const scene = endingScene;
  if (!scene?.replay) return;
  const source = scene.tracks[scene.beat]?.source;
  if (source) URL.revokeObjectURL(source);
  delete scene.tracks[scene.beat];
  scene.speaker = '';
  renderReactionSpeaker('');
  rememberArchive(scene);
  playArchiveAudio(scene);
  $('replay-scene-audio').focus({ preventScroll: true });
});
$('replay-return').addEventListener('click', () => {
  if (endingScene?.replay) finishEndingScene(false);
});
$('ending-resume')?.addEventListener('click', () => {
  const scene = endingScene;
  if (!scene?.paused) return;
  if (scene.beat === 'announce') { resumeWinnerAnnouncement(scene); return; }
  scene.paused = false;
  const resume = {
    notice: playHoldNotice, received: showHoldReceipts, heldAnswer: showHoldAnswer,
  };
  resume[scene.beat](scene);
});
$('ending-restart').addEventListener('click', () => {
  if (endingScene?.paused && endingScene.beat === 'announce') beginWinnerAnnouncement(endingScene);
});
$('ending-skip').addEventListener('click', () => {
  const scene = endingScene;
  if (!scene || $('ending-skip').hidden) return;
  if (scene.beat === 'explain') showBackupQuestion(scene);
  else if (scene.beat === 'notice') showHoldReceipts(scene);
  else if (scene.beat === 'received') showHoldAnswer(scene);
  else if (scene.beat === 'announce') showWinnerReactions(scene);
  else finishEndingScene(scene.beat === 'winnerReaction');
});
$('backup-confirm').addEventListener('click', () => {
  if (endingScene?.beat !== 'question') return;
  startClassrooms('backup');
  $('classrooms-title').focus();
});
$('backup-announce').addEventListener('click', () => {
  if (endingScene?.beat === 'winnerReady') beginWinnerAnnouncement(endingScene);
});
$('sound').addEventListener('click', toggleSound);

function tickIntro(now) {
  if (!intro) return;
  const elapsed = Math.max(0, now - intro.started);
  if (elapsed >= INTRO_LENGTH) { closeIntro(); return; }
  const shot = INTRO_SHOTS.findLast(({ at }) => at <= elapsed);
  if (intro.shot !== shot) {
    intro.shot = shot;
    $('intro-clock').textContent = shot.clock;
    $('intro-view').dataset.shot = shot.shot;
    text('intro-caption', shot.caption);
    if (shot.clip) playAudio(shot.clip);
  }
  $('intro-progress').value = elapsed;
  intro.frame = requestAnimationFrame(tickIntro);
}
function openIntro() {
  stopAudio();
  intro = { started: performance.now(), shot: null, frame: 0 };
  text('intro-start', 'resume');
  $('intro').showModal();
  tickIntro(performance.now());
}
function closeIntro() {
  if (!intro) return;
  cancelAnimationFrame(intro.frame);
  intro = null;
  stopAudio();
  $('intro').close();
  $('menu').querySelector('summary')?.focus({ preventScroll: true });
}
$('intro-start').addEventListener('click', closeIntro);
$('intro').addEventListener('cancel', (event) => { event.preventDefault(); closeIntro(); });
$('intro-sound').addEventListener('click', () => {
  toggleSound();
  if (game.sound && intro?.shot?.clip) playAudio(intro.shot.clip);
});
$('replay-intro').addEventListener('click', () => { $('menu').open = false; openIntro(); });
// 교실 공용 기기: 1화·2화 진행과 결말 기록을 지우고 처음부터 (언어는 주소로 유지)
$('menu-reset').addEventListener('click', () => {
  $('menu').open = false;
  stopAudio();
  $('reset-dialog').showModal();
});
$('reset-cancel').addEventListener('click', () => $('reset-dialog').close());
// 메뉴 안 버튼은 메뉴가 닫히면 보이지 않으므로, 창을 닫으면 메뉴 버튼으로 포커스를 돌려준다
$('reset-dialog').addEventListener('close', () => $('menu').querySelector('summary')?.focus({ preventScroll: true }));
$('reset-confirm').addEventListener('click', () => {
  resettingProgress = true;
  try {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem('hallyeo-fm-field-day-v1');
  } catch { /* 저장소를 못 쓰면 지울 기록도 없다 */ }
  location.replace('./?lang=' + game.language);
});

function renderFirstBroadcast() {
  const first = !game.seen && openingTurn();
  document.body.dataset.firstBroadcast = String(first);
  $('first-broadcast').hidden = !first;
  $('game').hidden = first;
  if (!first) return false;
  const held = game.firstBroadcastHeld;
  $('first-broadcast-scene').dataset.held = String(held);
  text('first-blue-label', 'classroomState', t('classroomBlue'), t(held ? 'roomAnnouncementPaused' : 'roomWinnerWaiting'));
  text('first-yellow-label', 'classroomState', t('classroomYellow'), t(held ? 'roomNewQuestionWaiting' : 'roomWinnerWaiting'));
  text('first-broadcast-status', held ? 'firstBroadcastPaused' : 'firstBroadcastPending');
  text('first-broadcast-blue', held ? 'firstBroadcastBlueHeld' : 'firstBroadcastBlue');
  text('first-broadcast-yellow', held ? 'firstBroadcastYellowHeld' : 'firstBroadcastYellow');
  $('first-broadcast-jiu').hidden = !held;
  const action = $('first-broadcast-action');
  action.textContent = t(held ? 'firstBroadcastRewind' : 'firstBroadcastPause');
  if (held) action.setAttribute('aria-describedby', 'first-broadcast-jiu');
  else action.removeAttribute('aria-describedby');
  renderSound();
  return true;
}

$('first-broadcast-action').addEventListener('click', () => {
  if ($('first-broadcast').hidden) return;
  if (!game.firstBroadcastHeld) {
    game.firstBroadcastHeld = true;
    save();
    renderFirstBroadcast();
    playAudio('yellowReply');
    return;
  }
  game.seen = true;
  game.firstBroadcastHeld = false;
  learn('leak');
  game.leakOrigin = 'future';
  save();
  render();
  window.scrollTo(0, 0);
  primaryAction()?.focus({ preventScroll: true });
  playAudio('opening');
});

function renderLanguage() {
  document.documentElement.lang = game.language;
  document.title = t('brand') + ', ' + t('title');
  for (const element of document.querySelectorAll('[data-t]')) element.textContent = t(element.dataset.t);
  for (const element of document.querySelectorAll('[data-label]')) element.setAttribute('aria-label', t(element.dataset.label));
  $('language').textContent = game.language === 'ko' ? 'English' : '한국어';
  $('language').lang = game.language === 'ko' ? 'en' : 'ko';
  $('clock').setAttribute('aria-label', game.language === 'ko' ? '방송 시각' : 'Broadcast time');
  $('choices').setAttribute('aria-label', t('actions'));
  $('archive-tabs').setAttribute('aria-label', t('archiveScenes'));
  for (const link of document.querySelectorAll('[data-episode-two]')) {
    link.href = './episode-2.html' + (game.language === 'en' ? '?lang=en' : '');
    link.setAttribute('aria-label', t('episodeTwoLinkLabel'));
  }
  mobileActions?.setAttribute('aria-label', t('actions'));
}
$('language').addEventListener('click', () => {
  if (manualRecording) stopAudio();
  game.language = game.language === 'ko' ? 'en' : 'ko';
  const url = new URL(location.href);
  url.searchParams.set('lang', game.language);
  history.replaceState(null, '', url);
  $('menu').open = false;
  save();
  renderLanguage();
  render();
});

renderLanguage();
function rememberListeningPositions() {
  rememberIncident();
  rememberJournalTrack();
  if (game.run.handoffPending && handoffPlayback?.player && !handoffWaiting) {
    const seconds = handoffPlayback.player.currentTime;
    if (seconds > 0) {
      game.run.handoffCheckpoint = seconds;
      save();
    }
  }
  if (endingScene?.replay) rememberArchive(endingScene);
  else if (endingScene?.beat === 'announce' && !endingScene.paused) {
    const seconds = endingScene.announcementPlayer?.currentTime ?? 0;
    if (seconds > 0) {
      endingScene.announcementSeconds = Math.min(seconds, WINNER_ANNOUNCEMENTS[endingScene.kind].duration);
      checkpointEnding(endingScene);
      save();
    }
  }
}
window.addEventListener('pagehide', rememberListeningPositions);
// 뒤로 가기로 되살아난 화면이 저장된 기록과 다르면 다시 연다.
// 공용 기기에서 2화의 '처음부터 다시'나 다른 탭이 기록을 바꾼 뒤 이전 학생의 화면이 보이지 않게 한다.
// 저장소를 못 쓰는 기기에서는 화면에 있는 진행이 유일한 기록이므로 다시 열지 않는다.
window.addEventListener('pageshow', (event) => {
  if (!event.persisted || saveFailed) return;
  let stored;
  try { stored = localStorage.getItem(SAVE_KEY); } catch { return; }
  if (stored !== JSON.stringify(game)) location.reload();
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') rememberListeningPositions();
});
mobileClock.addEventListener('change', render);
if (mobileActions && typeof ResizeObserver === 'function') new ResizeObserver(updateDockHeight).observe(mobileActions);
if (game.run.endingCheckpoint && $('ending-resume')) {
  const checkpoint = game.run.endingCheckpoint;
  endingScene = { kind: game.run.outcome, ...checkpoint, timers: [], paused: checkpoint.beat !== 'winnerReaction' };
  if (checkpoint.beat === 'announce') {
    endingScene.winnerNameSpoken = (checkpoint.announcementSeconds ?? 0) >= WINNER_ANNOUNCEMENTS[endingScene.kind].nameAt;
  }
  render();
  if (endingScene.paused) $('ending-resume').focus();
  else {
    revealPanel($('ending'), true);
    $('ending-title').focus({ preventScroll: true });
  }
} else if (game.run.outcome === 'backup' && game.run.backupGradePending) {
  const run = game.run;
  const aired = run.log.some((entry) => entry.text === 'backupClip');
  const beat = run.checked ? 'winnerReady' : run.classroomAnswersReady ? 'answers'
    : run.backupQuestionDelivered ? 'classrooms' : aired ? 'question' : 'explain';
  const minute = ['classrooms', 'question', 'explain'].includes(beat) ? LIMIT - 1 : LIMIT;
  endingScene = { kind: 'backup', beat, minute, timers: [] };
  if (beat === 'classrooms') startClassrooms('backup');
  else {
    render();
    if (beat === 'explain') playBackupExplanation(endingScene);
  }
} else if (game.run.archiveCheckpoint?.open) {
  replayWinnerAnnouncement();
} else if (game.run.queued && !game.run.outcome && !game.run.answersClosed && game.run.questionDelivered && !game.run.classroomAnswersReady) {
  startClassrooms('clean');
} else {
  if (awaitingAnnouncementCheck(game.run)) startAnnouncementSignals(game.run);
  render();
}
if (showingAnnouncementPrep(game.run)) revealPanel($('announcement-check'), true);
window.addEventListener('pageshow', () => {
  if (lateQueueInspection()) revealPanel($('scene'));
});
save();
