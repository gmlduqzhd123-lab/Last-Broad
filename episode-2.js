'use strict';

const FIELD_SAVE_KEY = 'hallyeo-fm-field-day-v1';
const FIELD_START = 32;
const FIELD_LIMIT = 8;
const NOTICE_TURN = 3;
const LAST_TURN = FIELD_LIMIT - 1;
const HOLD_CAPTION_MS = 4200;
const FIELD_NOTES = {
  blue: { title: 'blueAction', detail: 'blueDetail', story: 'blueStory', note: 'blueNote',
    clip: 'field-blue', speaker: 'blue', result: 'resultLastBlue' },
  yellow: { title: 'yellowAction', detail: 'yellowDetail', story: 'yellowStory', note: 'yellowNote',
    clip: 'field-yellow', speaker: 'yellow', result: 'resultLastYellow' },
  board: { title: 'boardAction', detail: 'boardDetail', story: 'boardStory', note: 'boardNote',
    evidence: 'boardEvidence', result: 'resultLastBoard' },
  notice: { title: 'noticeAction', detail: 'noticeDetail', story: 'noticeStory', note: 'noticeNote',
    evidence: 'noticeEvidence', result: 'resultLastNotice' },
};
const FIELD_RESULTS = {
  unified: { title: 'resultUnified', clip: 'field-confirmed-proof' },
  held: { title: 'resultHeld', clip: 'field-hold' },
  split: { title: 'resultSplit', clip: 'field-split' },
};
const FIELD_VENUES = { yard: 'venueYard', gym: 'venueGym' };
const FIELD_PREDICTED_PLACES = { ...FIELD_VENUES, wait: 'predictWait' };
const FIELD_ORIGINAL_PLACES = { blue: 'yard', yellow: 'gym' };
const FIELD_SOURCES = ['guess', ...Object.keys(FIELD_NOTES), 'official'];
const FIELD_REPLIES = {
  wrongPlace: { story: 'replyWrongPlace', clip: 'field-wrong-place', speaker: 'blue' },
  missingBoard: { story: 'replyMissingBoard', clip: 'field-missing-board', speaker: 'yellow' },
  missingNotice: { story: 'replyMissingNotice', clip: 'field-missing-notice', speaker: 'blue' },
  oldCall: { story: 'replyOldCall', clip: 'field-old-call', speaker: 'blue' },
  tentativeCall: { story: 'replyTentativeCall', clip: 'field-tentative-call', speaker: 'yellow' },
};
const FIELD_TIPS = ['tryBoard', 'tryNotice', 'tryMatch', 'trySend', 'tryHold', 'tryExplore', 'tryVenue', 'tryIncludeProof'];
const FIELD_LAST_CLUES = { blue: 'lastReadBlue', yellow: 'lastReadYellow', board: 'lastReadBoard', notice: 'lastReadNotice' };
const FIELD_GOALS = {
  unified: { label: 'rewindTogether', question: 'goalTogether', first: 'goalBoardFirst' },
  held: { label: 'rewindOnHold', question: 'goalOnHold', first: 'goalHoldFirst' },
  split: { label: 'rewindOriginal', question: 'goalOriginal', first: 'goalBlueFirst' },
};
const fieldElement = (id) => document.getElementById(id);
const fieldTime = (elapsed) => '08:' + (FIELD_START + elapsed);
const freshFieldRun = (goal = '') => ({
  elapsed: 0, goal, read: [], predictions: {}, hold: false, holdMinute: null, briefing: null,
  earlierBroadcasts: [], transmission: null, last: '',
});

function normalizeNotes(notes) {
  return Array.isArray(notes) ? [...new Set(notes.filter((note) => Object.hasOwn(FIELD_NOTES, note)))] : [];
}

function normalizeTransmission(saved, elapsed) {
  if (!Object.hasOwn(FIELD_VENUES, saved?.venue) || !FIELD_SOURCES.includes(saved.source)
    || !Number.isInteger(saved.minute) || saved.minute < 0 || saved.minute >= elapsed) return null;
  return { venue: saved.venue, source: saved.source, minute: saved.minute };
}

function loadFieldDay() {
  const fresh = { version: 1, language: 'ko', sound: false, loop: 1, previous: '', notes: [], endings: [], run: freshFieldRun() };
  try {
    const saved = JSON.parse(localStorage.getItem(FIELD_SAVE_KEY));
    if (saved?.version !== fresh.version) {
      const earlier = JSON.parse(localStorage.getItem('hallyeo-fm-quiz-final-v1'));
      if (earlier?.language === 'en') fresh.language = 'en';
      return fresh;
    }
    fresh.language = saved.language === 'en' ? 'en' : 'ko';
    fresh.sound = saved.sound === true;
    if (Number.isSafeInteger(saved.loop) && saved.loop > 0) fresh.loop = saved.loop;
    if (FIELD_TIPS.includes(saved.previous)) fresh.previous = saved.previous;
    fresh.notes = normalizeNotes(saved.notes);
    if (Array.isArray(saved.endings)) {
      fresh.endings = [...new Set(saved.endings.filter((ending) => Object.hasOwn(FIELD_RESULTS, ending)))];
    }
    const run = saved.run;
    if (!Number.isInteger(run?.elapsed) || run.elapsed < 0 || run.elapsed > FIELD_LIMIT) return fresh;
    const read = normalizeNotes(run.read);
    const last = [...Object.keys(FIELD_NOTES), 'rooms', 'hold', 'send', 'wait', 'finish'];
    if (run.elapsed === FIELD_LIMIT && read.includes('blue') && read.includes('yellow') && !run.hold && !run.transmission) last.push('reconstruct');
    const transmission = normalizeTransmission(run.transmission, run.elapsed);
    const hold = run.hold === true;
    const holdMinute = hold && Number.isInteger(run.holdMinute) && run.holdMinute >= 0 && run.holdMinute < run.elapsed
      ? run.holdMinute : hold && run.elapsed > 0 && run.last === 'hold' ? run.elapsed - 1 : null;
    const kind = run.briefing?.kind;
    const beat = run.briefing?.beat;
    const readyToLeave = kind === 'proof' && run.elapsed === FIELD_LIMIT && beat === 'ready';
    const canRestoreBriefing = (kind === 'hold' && hold && run.last === 'hold')
      || (kind === 'proof' && (run.last === 'send' || (run.last === 'finish' && readyToLeave)) && transmission?.source === 'official'
        && transmission.venue === 'gym' && read.includes('board') && read.includes('notice'));
    const briefing = canRestoreBriefing && (beat === 'call' || beat === 'reply' || readyToLeave) ? { kind, beat } : null;
    const earlierBroadcasts = Array.isArray(run.earlierBroadcasts) && transmission
      ? run.earlierBroadcasts.slice(-LAST_TURN).map((call) => normalizeTransmission(call, transmission.minute)).filter(Boolean) : [];
    fresh.run = {
      elapsed: run.elapsed,
      goal: (run.elapsed < FIELD_LIMIT || briefing) && fresh.endings.length === 2 && Object.hasOwn(FIELD_GOALS, run.goal)
        && !fresh.endings.includes(run.goal) ? run.goal : '',
      read,
      predictions: Object.fromEntries(Object.keys(FIELD_ORIGINAL_PLACES).flatMap((room) => {
        const place = run.predictions?.[room];
        return Object.hasOwn(FIELD_PREDICTED_PLACES, place) ? [[room, place]] : [];
      })),
      hold,
      holdMinute,
      briefing,
      earlierBroadcasts,
      transmission,
      last: last.includes(run.last) ? run.last : '',
    };
  } catch {
    // A missing or interrupted save still permits a new game.
  }
  return fresh;
}

const fieldGame = loadFieldDay();
const fieldLanguageParam = new URLSearchParams(location.search).get('lang');
if (fieldLanguageParam === 'ko' || fieldLanguageParam === 'en') fieldGame.language = fieldLanguageParam;
const fieldCopy = (key, ...values) => (FIELD_COPY[key]?.[fieldGame.language === 'en' ? 1 : 0] ?? '')
  .replace(/\{(\d+)\}/g, (_, index) => values[index] ?? '');
const setFieldText = (id, key, ...values) => { fieldElement(id).textContent = fieldCopy(key, ...values); };
const fieldDesk = fieldElement('field-notebook');
const fieldSend = fieldElement('field-send');
// 예전에 저장된 화면(HTML)에도 자리가 생기도록 스크립트에서 만든다
const fieldDiscovery = document.createElement('p');
fieldDiscovery.id = 'field-discovery';
fieldDiscovery.className = 'field-discovery';
fieldDiscovery.setAttribute('role', 'status');
fieldElement('field-actions-title').tabIndex = -1;
fieldElement('field-story').closest('.field-story').after(fieldDiscovery);
const fieldCause = document.createElement('p');
fieldCause.id = 'field-result-cause';
fieldCause.className = 'field-discovery';
fieldElement('field-result-story').after(fieldCause);
const fieldOther = fieldElement('field-other-dialog');
const fieldMobile = window.matchMedia('(max-width: 700px), (max-height: 500px) and (pointer: coarse)');
const fieldLandscape = window.matchMedia('(max-height: 500px) and (pointer: coarse)');
let fieldAudio;
let fieldAudioError = false;
let sceneAudioPosition = 0;
let holdReplyTimer;
let notebookVoice;
let notebookVoiceKey = '';
let notebookVoicePosition = 0;
let notebookVoiceEnded = false;
let notebookResume;

const currentFieldBriefing = () => fieldGame.run.briefing;

function fieldNode(tag, text = '', className = '') {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  return element;
}

let fieldResetting = false;
let fieldSaveFailed = false;
function saveFieldDay() {
  if (fieldResetting) return;
  try {
    localStorage.setItem(FIELD_SAVE_KEY, JSON.stringify(fieldGame));
    fieldSaveFailed = false;
  } catch {
    fieldSaveFailed = true; // play continues in memory
  }
}

const readThisRound = (key) => fieldGame.run.read.includes(key);
const firstFieldChoice = () => fieldGame.loop === 1 && fieldGame.run.elapsed === 0 && !fieldGame.run.goal;
const earlyFieldScene = () => firstFieldChoice() || (fieldGame.loop === 1 && fieldGame.run.elapsed <= 2
  && ['hold', 'rooms'].includes(fieldGame.run.last));
const canCheckBothOpeningReports = () => fieldGame.loop === 1 && fieldGame.run.elapsed === 1 && fieldGame.run.last === 'hold';
const isHoldCall = (briefing) => briefing?.kind === 'hold' && briefing.beat === 'call';
const canCheckReportsFromReply = () => currentFieldBriefing()?.kind === 'hold' && currentFieldBriefing().beat === 'reply'
  && canCheckBothOpeningReports();
const hasFieldProof = () => readThisRound('board') && readThisRound('notice');
const confirmedBroadcast = () => fieldGame.run.transmission?.source === 'official'
  && fieldGame.run.transmission.venue === 'gym' && hasFieldProof();
const fieldFinished = () => fieldGame.run.elapsed === FIELD_LIMIT;
const fieldOutcome = () => !fieldFinished() || currentFieldBriefing() ? '' : confirmedBroadcast() ? 'unified' : fieldGame.run.hold ? 'held' : 'split';
const missingFieldGoal = () => fieldGame.endings.length === 2
  ? Object.keys(FIELD_GOALS).find((key) => !fieldGame.endings.includes(key)) : '';
const isFieldReconstruction = () => fieldGame.run.goal === 'split' || fieldGame.run.last === 'reconstruct';
const confirmedOriginalDirections = () => Object.keys(FIELD_ORIGINAL_PLACES).filter(readThisRound).length;
const canPredictDeparture = () => !fieldFinished() && fieldGame.run.goal === 'split' && confirmedOriginalDirections() === 2;
const hasPredictedBoth = () => Object.keys(FIELD_ORIGINAL_PLACES).every((room) =>
  Object.hasOwn(FIELD_PREDICTED_PLACES, fieldGame.run.predictions[room]));

function fieldReply(venue, source) {
  if (!venue || !source) return null;
  if (source === 'official') return venue === 'gym' ? null : FIELD_REPLIES.wrongPlace;
  if (source === 'notice') return FIELD_REPLIES.missingBoard;
  if (source === 'board') return FIELD_REPLIES.missingNotice;
  if (source === 'blue') return FIELD_REPLIES.oldCall;
  if (source === 'yellow') return FIELD_REPLIES.tentativeCall;
  return venue === 'yard' ? FIELD_REPLIES.oldCall : FIELD_REPLIES.tentativeCall;
}

function renderFieldLanguage() {
  const english = fieldGame.language === 'en';
  document.documentElement.lang = fieldGame.language;
  document.title = fieldCopy('tabTitle');
  for (const label of document.querySelectorAll('[data-field-t]')) label.textContent = fieldCopy(label.dataset.fieldT);
  for (const element of document.querySelectorAll('[data-field-label]')) element.setAttribute('aria-label', fieldCopy(element.dataset.fieldLabel));
  const language = fieldElement('field-language');
  language.textContent = english ? '한국어' : 'English';
  language.lang = english ? 'ko' : 'en';
  const query = english ? '?lang=en' : '?lang=ko';
  fieldElement('field-back').href = './' + query;
  fieldElement('field-result-back').href = './' + query;
  fieldElement('field-navigation').setAttribute('aria-label', fieldCopy('episodeNav'));
  fieldElement('field-time').setAttribute('aria-label', fieldCopy('clockLabel'));
  fieldElement('field-rewind-timeline').setAttribute('aria-label', fieldCopy('rewindTimelineLabel'));
  fieldElement('field-steps').setAttribute('aria-label', fieldCopy('storyStepsLabel'));
}

function fieldStory() {
  const run = fieldGame.run;
  const briefing = currentFieldBriefing();
  if (briefing?.kind === 'hold') return briefing.beat === 'call'
    ? { story: 'holdStory', clip: FIELD_RESULTS.held.clip }
    : { story: 'replyOnHold', clip: 'field-hold-reply', speaker: 'yellow' };
  if (briefing?.kind === 'proof') {
    if (briefing.beat === 'call') return { story: 'sentConfirmed', clip: FIELD_RESULTS.unified.clip };
    if (briefing.beat === 'ready') return { story: 'confirmedReadyScene', speaker: 'both' };
    return { story: 'confirmedReply', clip: 'field-confirmed-reply', speaker: 'both' };
  }
  if (run.last === 'reconstruct') return { story: 'originalScene', clip: 'field-original-yellow', speaker: 'yellow' };
  if (run.goal === 'split' && !run.last) return { story: 'originalOpening' };
  if (run.goal && !run.last) return { story: FIELD_GOALS[run.goal].first };
  if (firstFieldChoice()) return { story: 'fieldOpeningStory', speaker: 'both' };
  if (run.last === 'send' && run.transmission) {
    const reply = fieldReply(run.transmission.venue, run.transmission.source);
    if (reply) return reply;
    return { story: 'confirmedReply' };
  }
  if (fieldFinished()) {
    if (fieldOutcome() === 'unified') return { story: 'confirmedReply' };
    if (fieldOutcome() === 'held') return { story: 'replyOnHold', speaker: 'yellow' };
    return { story: 'splitVoice', clip: FIELD_RESULTS.split.clip };
  }
  if (FIELD_NOTES[run.last]) return FIELD_NOTES[run.last];
  if (run.last === 'rooms') return { story: 'fieldOpeningHearReaction', speaker: 'both' };
  if (run.last === 'hold') return { story: 'replyOnHold', speaker: 'yellow' };
  if (run.last === 'wait') return { story: run.hold ? 'phaseWait' : 'waitStory' };
  if (fieldGame.previous) return { story: 'rewindStory', values: [fieldCopy(fieldGame.previous)] };
  return { story: 'startStory' };
}

function renderFieldAudio() {
  const sound = fieldElement('field-sound');
  setFieldText(sound.id, fieldGame.sound ? 'soundOn' : 'soundOff');
  sound.setAttribute('aria-pressed', String(fieldGame.sound));
  const voice = fieldElement('field-voice');
  voice.hidden = !fieldStory().clip;
  setFieldText(voice.id, fieldAudio ? 'pauseVoice' : fieldAudioError ? 'audioError' : sceneAudioPosition ? 'resumeVoice' : 'listen');
  const live = currentFieldBriefing();
  const checkReports = canCheckReportsFromReply();
  fieldElement('field-live-actions').hidden = !live;
  fieldElement('field-live-check').hidden = !checkReports;
  const next = fieldElement('field-live-advance');
  next.className = checkReports ? 'utility' : 'primary';
  if (live) {
    const label = live.beat === 'ready' ? 'finishAction' : live.beat === 'call' ? fieldAudio ? 'liveSkipCall' : 'liveNext'
      : checkReports ? 'liveOtherActions'
        : fieldAudio ? 'liveSkipReply' : fieldFinished() && live.kind === 'hold' ? 'liveToResult' : 'liveReadReply';
    setFieldText(next.id, label);
  }
  if (checkReports) setFieldText('field-live-check-cost', 'cost', 1);
  scheduleHoldReply();
}

function scheduleHoldReply() {
  clearTimeout(holdReplyTimer);
  const briefing = currentFieldBriefing();
  if (!isHoldCall(briefing) || fieldAudio || sceneAudioPosition || fieldDesk.open || document.hidden) return;
  holdReplyTimer = setTimeout(() => {
    if (currentFieldBriefing() === briefing) advanceFieldBriefing();
  }, HOLD_CAPTION_MS);
}

function stopFieldAudio(resume = false) {
  const player = fieldAudio;
  fieldAudio = null;
  sceneAudioPosition = resume ? player?.currentTime || sceneAudioPosition : 0;
  player?.pause();
}

function playFieldAudio() {
  const { clip } = fieldStory();
  if (!clip) return;
  const resume = sceneAudioPosition;
  stopFieldAudio();
  fieldAudioError = false;
  const player = fieldAudio = new Audio('./audio/' + clip + '.mp3');
  const settle = (error = false) => {
    if (fieldAudio !== player) return;
    fieldAudio = null;
    fieldAudioError = error;
    renderFieldAudio();
  };
  if (resume) player.currentTime = resume;
  player.addEventListener('ended', () => {
    if (fieldAudio !== player) return;
    settle();
    const briefing = currentFieldBriefing();
    if (briefing && (briefing.kind !== 'hold' || isHoldCall(briefing))) advanceFieldBriefing();
  }, { once: true });
  player.addEventListener('error', () => settle(true), { once: true });
  player.play().catch(() => settle(true));
  renderFieldAudio();
}

function renderFieldRooms() {
  const run = fieldGame.run;
  const outcome = fieldOutcome();
  const briefing = currentFieldBriefing();
  const call = briefing?.beat === 'call';
  const ready = briefing?.beat === 'ready';
  const shared = outcome === 'unified' ? 'bothDeparted' : outcome === 'held' ? 'bothDebrief'
    : call ? briefing.kind === 'hold' ? 'liveWaitReply' : 'liveAwaiting' : confirmedBroadcast() ? 'bothConfirmed' : '';
  let blue = shared || (outcome === 'split' ? 'blueSplit' : run.hold ? 'blueWaiting' : 'blueBefore');
  let yellow = shared || (outcome === 'split' ? 'yellowSplit' : run.hold ? 'yellowWaiting' : 'yellowBefore');
  const opening = firstFieldChoice();
  let states = [];
  if (outcome === 'unified') states = ['fieldStateGymDeparted', 'fieldStateGymDeparted'];
  else if (outcome === 'held') states = ['fieldStateWaiting', 'fieldStateWaiting'];
  else if (outcome === 'split') states = ['fieldStateYardLine', 'fieldStateGymLine'];
  else if (call) states = ['fieldStateListening', 'fieldStateListening'];
  else if (ready) states = ['fieldStateGymLined', 'fieldStateGymLined'];
  else if (confirmedBroadcast()) states = ['fieldStateGymReady', 'fieldStateGymReady'];
  else if (run.hold) states = ['fieldStateStopped', 'fieldStateWaiting'];
  else if (run.transmission) states = ['fieldStateChecking', 'fieldStateChecking'];
  setFieldText('field-blue-label', states.length ? 'fieldRoomState' : 'fieldOpeningBlueRoute', fieldCopy('blue'), fieldCopy(states[0]));
  setFieldText('field-yellow-label', states.length ? 'fieldRoomState' : 'fieldOpeningYellowRoute', fieldCopy('yellow'), fieldCopy(states[1]));
  if (opening) {
    blue = 'fieldOpeningBlue';
    yellow = 'fieldOpeningYellow';
  } else if (run.last === 'rooms' && !outcome) {
    blue = run.hold ? 'fieldOpeningBlueHeardHeld' : 'fieldOpeningBlueHeard';
    yellow = run.hold ? 'fieldOpeningYellowHeardHeld' : 'fieldOpeningYellowHeard';
  } else if (briefing?.beat === 'reply') {
    blue = briefing.kind === 'hold' ? 'blueHoldReply' : 'blueProofReply';
    yellow = briefing.kind === 'hold' ? 'yellowHoldReply' : 'yellowProofReply';
  } else if (ready) {
    blue = 'blueDepartureReady';
    yellow = 'yellowDepartureReady';
  }
  setFieldText('field-blue-status', blue);
  setFieldText('field-yellow-status', yellow);
  const scene = fieldStory();
  fieldElement('field-rooms').dataset.speaker = scene.speaker ?? '';
  const status = fieldElement('field-live-status');
  status.hidden = !briefing;
  if (briefing) {
    const label = briefing.beat === 'ready' ? 'liveDepartureReady' : !call ? 'liveReply' : briefing.kind === 'hold' ? 'liveHold'
      : run.earlierBroadcasts.length ? 'liveCorrection' : 'liveProof';
    const minute = !call ? run.elapsed
      : briefing.kind === 'hold' ? run.holdMinute ?? run.elapsed - 1 : run.transmission.minute;
    status.textContent = call ? fieldCopy('liveSentAt', fieldTime(minute), fieldCopy(label))
      : fieldTime(minute) + ' · ' + fieldCopy(label);
  }
  setFieldText('field-story', scene.story, ...(scene.values ?? []));
  fieldDiscovery.hidden = Boolean(outcome || briefing) || !['blue', 'rooms'].includes(run.last);
  if (!fieldDiscovery.hidden) setFieldText(fieldDiscovery.id, 'blueDiscovery');
}

function fieldExperiment() {
  const call = fieldGame.run.transmission;
  if (call?.venue === 'yard' && call.source === 'official' && hasFieldProof()) return 'tryVenue';
  if (call?.venue === 'gym' && call.source !== 'official' && hasFieldProof()) return 'tryIncludeProof';
  if (fieldGame.endings.length === Object.keys(FIELD_RESULTS).length) return '';
  const outcome = fieldOutcome();
  if (outcome === 'unified') return fieldGame.endings.includes('held') ? 'tryExplore' : 'tryHold';
  if (!readThisRound('board')) return 'tryBoard';
  if (!readThisRound('notice')) return 'tryNotice';
  return call ? 'tryMatch' : 'trySend';
}

function fieldEndingStory(outcome) {
  const run = fieldGame.run;
  if (run.last === 'reconstruct') return 'originalOutcome';
  if (outcome === 'unified') {
    if (run.earlierBroadcasts.some((call) => call.venue === 'yard')) return 'resultCorrectedVenue';
    if (run.earlierBroadcasts.length) return 'resultCorrectedProof';
    if (run.hold) return 'resultReleasedTogether';
    return 'resultUnifiedStory';
  }
  const wrongPlace = run.transmission?.source === 'official' && run.transmission.venue === 'yard';
  if (outcome === 'held') {
    if (wrongPlace) return 'resultHeldWrongPlace';
    if (run.transmission) return 'resultHeldUnconfirmed';
    if (hasFieldProof()) return 'resultHeldKnown';
    return readThisRound('notice') ? 'resultHeldPlan' : 'resultHeldUnchecked';
  }
  if (wrongPlace) return 'resultSplitWrongPlace';
  if (!run.transmission) return 'resultSplitSilent';
  return run.transmission.venue === 'gym' ? 'resultSplitGym' : 'resultSplitYard';
}

function fieldSentEvidence(source) {
  if (source === 'official') return ['board', 'notice'];
  return Object.hasOwn(FIELD_NOTES, source) ? [source] : [];
}

function renderFieldBroadcastReview(call) {
  fieldElement('field-broadcast-review').hidden = !call;
  if (!call) return;
  setFieldText('field-result-venue-check', call.venue === 'gym' ? 'resultVenueRight' : 'resultVenueWrong',
    fieldCopy(FIELD_VENUES[call.venue]));
  const evidence = fieldSentEvidence(call.source);
  const board = evidence.includes('board');
  const notice = evidence.includes('notice');
  const review = board && notice ? 'resultProofComplete' : board ? 'resultProofMissingNotice'
    : notice ? 'resultProofMissingBoard' : 'resultProofMissingBoth';
  setFieldText('field-result-proof-check', review);
}

function renderFieldResult() {
  const outcome = fieldOutcome();
  fieldElement('field-result').hidden = !outcome;
  if (!outcome) return;
  const run = fieldGame.run;
  const transmission = run.transmission;
  setFieldText('field-result-title', FIELD_RESULTS[outcome].title);
  setFieldText('field-result-story', fieldEndingStory(outcome));
  setFieldText('field-cleared', 'cleared', fieldGame.endings.length);
  fieldCause.hidden = outcome !== 'unified';
  if (!fieldCause.hidden) setFieldText(fieldCause.id, readThisRound('blue') ? 'resultCauseKnown' : 'resultCause');
  renderFieldBroadcastReview(transmission);
  const choice = run.hold && outcome !== 'unified' ? transmission ? 'resultSentHeld' : 'resultWaited'
    : transmission ? 'resultSent' : 'resultNoCall';
  const previous = run.earlierBroadcasts.at(-1);
  let choiceText = previous && transmission
    ? fieldCopy('resultChangedCall', fieldTime(previous.minute), fieldCopy(FIELD_VENUES[previous.venue]),
      fieldTime(transmission.minute), fieldCopy(FIELD_VENUES[transmission.venue]))
    : fieldCopy(choice, fieldTime(transmission?.minute ?? 0), fieldCopy(FIELD_VENUES[transmission?.venue]));
  if (outcome === 'unified' && previous) {
    const firstWrongVenue = run.earlierBroadcasts.find((call) => call.venue === 'yard');
    const added = { board: 'resultAddedNotice', notice: 'resultAddedBoard' };
    const change = firstWrongVenue ? 'resultFixedPlace' : added[previous.source] || 'resultAddedBoth';
    choiceText = fieldCopy(change, fieldTime((firstWrongVenue || previous).minute), fieldTime(transmission.minute));
  }
  if (outcome === 'held' && Number.isInteger(run.holdMinute)) {
    const holdAt = fieldTime(run.holdMinute);
    if (!transmission) choiceText = fieldCopy('resultHoldAt', holdAt);
    else {
      const sendAt = fieldTime(transmission.minute);
      const venue = fieldCopy(FIELD_VENUES[transmission.venue]);
      choiceText = transmission.minute < run.holdMinute ? fieldCopy('resultHoldAfterSent', sendAt, venue, holdAt)
        : fieldCopy('resultHoldBeforeSent', holdAt, sendAt, venue);
    }
  }
  const lastClue = FIELD_NOTES[run.last]?.result;
  fieldElement('field-result-clue').hidden = !lastClue;
  if (lastClue) setFieldText('field-result-clue-text', lastClue);
  fieldElement('field-result-choice').textContent = choiceText;
  const next = fieldExperiment();
  setFieldText('field-result-next-label', next ? 'tryNext' : 'fieldWrapLabel');
  setFieldText('field-result-next', next || 'fieldWrapStory');
  const goal = missingFieldGoal();
  const goalStart = fieldElement('field-goal-start');
  goalStart.hidden = !goal;
  if (goal) {
    setFieldText(goalStart.id, FIELD_GOALS[goal].label);
    setFieldText('field-result-next-label', 'unseenGoal');
    setFieldText('field-result-next', FIELD_GOALS[goal].question);
  }
  const comparison = fieldElement('field-reconstructed-predictions');
  comparison.hidden = run.last !== 'reconstruct' || !hasPredictedBoth();
  if (!comparison.hidden) {
    comparison.setAttribute('aria-label', fieldCopy('predictedResults'));
    comparison.replaceChildren(...Object.entries(FIELD_ORIGINAL_PLACES).map(([room, place]) => {
      const item = fieldNode('li');
      item.dataset.room = room;
      item.append(
        fieldNode('strong', fieldCopy(room)),
        fieldNode('span', fieldCopy('predictedSummary', fieldCopy(FIELD_PREDICTED_PLACES[run.predictions[room]]), fieldCopy(FIELD_VENUES[place]))),
      );
      return item;
    }));
  }
  if (run.last === 'reconstruct') {
    setFieldText('field-result-choice', comparison.hidden ? 'originalPastChoice' : 'originalChoice');
  }
  fieldElement('field-rewind').className = goal ? 'utility' : 'primary';
  setFieldText('field-rewind', goal ? 'freeRewind' : 'rewind');
  fieldElement('field-outcomes').replaceChildren(...Object.entries(FIELD_RESULTS).map(([kind, ending]) => {
    const entry = fieldNode('li', fieldCopy(ending.title));
    const seen = fieldGame.endings.includes(kind);
    entry.dataset.seen = String(seen);
    entry.setAttribute('aria-label', fieldCopy(ending.title) + ' · ' + fieldCopy(seen ? 'seen' : 'unseen'));
    return entry;
  }));
}

function advanceFieldDay(action, apply = null, cost = 1) {
  if (fieldFinished() || currentFieldBriefing()) return;
  stopFieldAudio();
  fieldAudioError = false;
  apply?.();
  const run = fieldGame.run;
  run.elapsed = Math.min(FIELD_LIMIT, run.elapsed + cost);
  run.last = action;
  displayFieldTurn();
}

function advanceFieldBriefing() {
  const briefing = currentFieldBriefing();
  if (!briefing) return;
  stopFieldAudio();
  fieldAudioError = false;
  const next = briefing.beat === 'call' ? 'reply'
    : briefing.beat === 'reply' && briefing.kind === 'proof' && fieldFinished() ? 'ready' : '';
  fieldGame.run.briefing = next ? { kind: briefing.kind, beat: next } : null;
  displayFieldTurn();
}

// 화면 위에 붙어 있는 시계에 가리지 않게 보여 준다
function revealFieldPanel(panel, last = panel) {
  const clock = document.querySelector('.field-clock').getBoundingClientRect().height + 8;
  const docks = [...document.querySelectorAll('.field-action-dock')]
    .filter((dock) => dock.getClientRects().length && getComputedStyle(dock).position === 'fixed');
  const limit = Math.min(innerHeight, ...docks.map((dock) => dock.getBoundingClientRect().top)) - 6;
  const { top } = panel.getBoundingClientRect();
  const { bottom } = last.getBoundingClientRect();
  if (top >= clock && bottom <= limit) return;
  // 큰 화면에서는 옆 칸의 버튼이 함께 보이도록 필요한 만큼만 내린다
  window.scrollBy(0, fieldMobile.matches || top < clock ? top - clock : Math.min(top - clock, bottom - limit));
}

// 스스로 고르는 때에는 특정 버튼이 아니라 ‘지금 할 행동’ 제목으로 보낸다
function focusFieldAction() {
  const next = document.querySelector('#field-quick-actions .primary, #field-action-list .primary, #field-predict-form:not([hidden]) input')
    ?? fieldElement('field-actions-title');
  next.focus({ preventScroll: true });
  return next;
}

function displayFieldTurn() {
  const run = fieldGame.run;
  const outcome = fieldOutcome();
  if (outcome && !fieldGame.endings.includes(outcome)) fieldGame.endings.push(outcome);
  if (outcome) run.goal = '';
  saveFieldDay();
  renderFieldDay();
  if (outcome) {
    fieldElement('field-result-title').focus({ preventScroll: true });
    fieldElement('field-result').scrollIntoView({ block: 'nearest' });
    revealFieldPanel(fieldElement('field-result-title'));
  } else {
    const live = currentFieldBriefing() ? fieldElement(canCheckReportsFromReply() ? 'field-live-check' : 'field-live-advance') : null;
    live?.focus({ preventScroll: true });
    const next = live ?? focusFieldAction();
    if (next.matches('button, input') && next.getBoundingClientRect().bottom > innerHeight) next.scrollIntoView({ block: 'end' });
    // 방금 알아낸 내용을 먼저 읽을 수 있게 한다
    const story = fieldElement('field-story').closest('.field-story');
    if (!fieldDiscovery.hidden) revealFieldPanel(story, fieldDiscovery);
    else if (fieldMobile.matches) revealFieldPanel(story);
  }
  if (fieldGame.sound) playFieldAudio();
}

function readFieldClues(action, clues) {
  advanceFieldDay(action, () => {
    for (const clue of clues) {
      if (!readThisRound(clue)) fieldGame.run.read.push(clue);
      if (!fieldGame.notes.includes(clue)) fieldGame.notes.push(clue);
    }
  });
}

function fieldDecision(id) {
  const run = fieldGame.run;
  if (run.elapsed !== LAST_TURN || isFieldReconstruction()) return null;
  if (id === 'send') return hasFieldProof()
    ? { title: 'decisionSend', effect: 'decisionSendEffect', pinned: true }
    : { title: 'decisionGuess', effect: 'decisionGuessEffect', pinned: true };
  if (id === 'hold') return { title: 'decisionHold', effect: 'decisionHoldEffect', pinned: true };
  if (id === 'finish' && confirmedBroadcast()) return { effect: 'decisionTogetherEffect', pinned: true };
  if (id === 'finish' && run.hold) return { title: 'lastKeepHold', effect: 'decisionHoldEffect', pinned: true };
  if (id === 'wait' || id === 'finish') return { title: 'decisionSeeDeparture', effect: 'decisionSplitEffect' };
  if (Object.hasOwn(FIELD_LAST_CLUES, id)) {
    return { title: FIELD_LAST_CLUES[id], effect: run.hold ? 'decisionClueHeldEffect' : 'decisionClueEffect' };
  }
  return null;
}

function fieldLastGuidance() {
  const run = fieldGame.run;
  if (hasFieldProof() && run.goal !== 'held') return { step: 'stepLastSend', phase: 'phaseLastSend' };
  if (run.hold) return { step: 'stepLastKeep', phase: 'phaseLastKeep' };
  return { step: 'stepLastHold', phase: 'phaseLastHold' };
}

function fieldActions() {
  const run = fieldGame.run;
  const remaining = FIELD_LIMIT - run.elapsed;
  if (confirmedBroadcast()) {
    const prepare = { id: 'finish', cost: remaining, title: 'showDeparturePrep', detail: 'showDeparturePrepDetail',
      perform: () => advanceFieldDay('finish', () => { run.briefing = { kind: 'proof', beat: 'ready' }; }, remaining) };
    return { primary: prepare.id, choices: [prepare] };
  }
  const finish = { id: 'finish', cost: remaining, perform: () => advanceFieldDay('finish', null, remaining),
    title: run.hold ? 'finishWaitAction' : 'finishAction',
    detail: run.hold ? 'finishWaitDetail' : 'finishDetail' };
  const choices = Object.keys(FIELD_NOTES).filter((key) => !readThisRound(key) && (key !== 'notice' || run.elapsed >= NOTICE_TURN))
    .map((key) => ({ id: key, ...FIELD_NOTES[key], cost: 1, perform: () => readFieldClues(key, [key]) }));
  if (isFieldReconstruction()) {
    const next = !readThisRound('blue') ? 'blue' : !readThisRound('yellow') ? 'yellow' : 'reconstruct';
    if (next === 'reconstruct') return { primary: '', choices: [] };
    const record = choices.find((choice) => choice.id === next);
    record.title = next === 'blue' ? 'readOriginalBlue' : 'readOriginalYellow';
    return { primary: next, choices: [record] };
  }
  const hold = { id: 'hold', title: 'holdAction', detail: 'holdDetail', cost: 1,
    perform: () => advanceFieldDay('hold', () => {
      run.hold = true;
      run.holdMinute = run.elapsed;
      run.briefing = { kind: 'hold', beat: 'call' };
    }) };
  const rooms = { id: 'rooms', title: 'fieldOpeningHear', detail: 'fieldOpeningHearDetail', cost: 1,
    perform: () => readFieldClues('rooms', ['blue', 'yellow']) };
  if (firstFieldChoice()) return { primary: 'hold', choices: [hold, rooms] };
  if (!run.hold) choices.push(hold);
  if (canCheckBothOpeningReports()) choices.push(rooms);
  if (run.transmission) choices.push({ id: 'review', title: 'reviewAction', detail: 'reviewDetail', cost: 0,
    perform: () => openFieldNotebook(true) });
  choices.push({ id: 'send', title: run.transmission ? 'correctAction' : 'sendAction', detail: 'sendDetail', cost: 1,
    perform: () => openFieldSend() });
  if (run.elapsed !== LAST_TURN || (!run.hold && !run.transmission)) {
    choices.push({ id: 'wait', title: 'waitAction', detail: 'waitDetail', cost: 1, perform: () => advanceFieldDay('wait') });
  }
  if (run.hold || run.transmission) choices.push(finish);
  const primary = hasFieldProof() ? run.last === 'send' && run.elapsed < LAST_TURN ? 'review' : 'send'
    : run.elapsed === LAST_TURN ? run.hold ? 'finish' : 'hold'
      : run.transmission && !readThisRound('board') ? 'board'
        : run.elapsed >= NOTICE_TURN && !readThisRound('notice') ? 'notice'
          : run.elapsed >= NOTICE_TURN && !readThisRound('board') ? 'board' : choices[0].id;
  const openingNext = choices.includes(rooms) ? 'rooms' : '';
  return { primary: fieldRewindAction(choices) || openingNext || primary, choices };
}

function fieldRewindAction(choices) {
  const { run, previous } = fieldGame;
  if (run.goal === 'held') return run.hold ? 'finish' : 'hold';
  if (run.goal === 'unified' && run.elapsed < LAST_TURN && !readThisRound('board')) return 'board';
  if (run.transmission) return '';
  const first = run.elapsed === 0;
  if (first && previous === 'tryHold') return 'hold';
  if (previous === 'tryHold' && run.last === 'hold') return 'finish';
  if (first && previous === 'tryExplore') return 'blue';
  const matching = previous === 'tryMatch' || previous === 'trySend' || previous === 'tryVenue' || previous === 'tryIncludeProof';
  if (first && (matching || previous === 'tryBoard')) return 'board';
  const waitingForNotice = (readThisRound('board') && (fieldGame.loop > 1 || confirmedOriginalDirections() === 2))
    || (first && previous === 'tryNotice');
  if (waitingForNotice && run.elapsed < NOTICE_TURN) {
    const cost = NOTICE_TURN - run.elapsed;
    choices.push({ id: 'waitForNotice', title: 'untilNoticeAction', detail: 'untilNoticeDetail', cost,
      perform: () => advanceFieldDay('wait', null, cost) });
    return 'waitForNotice';
  }
  return '';
}

const fieldDecisionRooms = fieldElement('field-decision-rooms');

function renderFieldDecisionRooms() {
  const lastAction = fieldGame.run.elapsed === LAST_TURN && !isFieldReconstruction();
  fieldDecisionRooms.hidden = !lastAction && !fieldFinished();
  if (fieldDecisionRooms.hidden) return;

  const host = fieldOutcome() ? fieldElement('field-result-status')
    : currentFieldBriefing() ? fieldElement('field-live-actions')
      : fieldMobile.matches ? fieldElement('field-quick-actions') : fieldElement('field-action-list');
  if (fieldDecisionRooms.parentElement !== host || host.firstElementChild !== fieldDecisionRooms) {
    host.prepend(fieldDecisionRooms);
  }
  for (const [index, room] of ['blue', 'yellow'].entries()) {
    const label = fieldElement('field-' + room + '-label').textContent;
    if (fieldDecisionRooms.children[index].textContent !== label) fieldDecisionRooms.children[index].textContent = label;
  }
}

// 살펴볼 곳을 스스로 고르는 때. 어느 버튼이 먼저인지 색으로 알려 주지 않는다
const choosingFreely = (choices) => !firstFieldChoice() && !isFieldReconstruction() && !confirmedBroadcast()
  && !fieldGame.run.goal && fieldGame.run.elapsed < LAST_TURN && choices.length > 1;

function renderFieldActions() {
  const predict = fieldElement('field-predict-form');
  predict.hidden = !canPredictDeparture();
  document.body.dataset.fieldPredict = String(!predict.hidden);
  const inactive = fieldFinished() || Boolean(currentFieldBriefing());
  const quick = fieldElement('field-quick-actions');
  const list = fieldElement('field-action-list');
  quick.replaceChildren();
  quick.hidden = true;
  fieldElement('field-actions').hidden = inactive;
  if (inactive) {
    if (fieldOther.open) fieldOther.close();
    renderFieldDecisionRooms();
    return;
  }
  const run = fieldGame.run;
  const phase = confirmedBroadcast() ? 'phaseSent' : run.elapsed === LAST_TURN ? fieldLastGuidance().phase
    : hasFieldProof() ? 'phaseMatch' : run.elapsed >= NOTICE_TURN && !readThisRound('notice') ? 'phaseFinal'
      : run.hold ? 'phaseWait' : 'phaseGather';
  setFieldText('field-phase', phase);
  const { primary, choices } = fieldActions();
  if (firstFieldChoice()) setFieldText('field-phase', 'fieldOpeningChoice');
  else if (primary === 'waitForNotice') {
    const reminder = fieldGame.notes.includes('notice') ? 'fieldWaitFreshNotice'
      : readThisRound('board') ? 'fieldWaitNoticeCue' : 'fieldWaitNoticeAtOpening';
    setFieldText('field-phase', reminder);
  }
  if (isFieldReconstruction()) setFieldText('field-phase', primary === 'blue' ? 'goalBlueFirst'
    : primary === 'yellow' ? 'goalYellowNext' : 'goalViewOriginal');
  const free = choosingFreely(choices);
  const order = free ? choices : primary ? [choices.find((choice) => choice.id === primary), ...choices.filter((choice) => choice.id !== primary)] : [];
  const buttons = order.map((choice) => {
    const button = fieldNode('button', '', 'field-action ' + (choice.id === primary && !free ? 'primary' : 'utility'));
    button.type = 'button';
    button.dataset.fieldAction = choice.id;
    const decision = fieldDecision(choice.id);
    if (decision) button.classList.add('decision-card');
    if (decision?.pinned) button.dataset.fieldDock = '';
    button.append(fieldNode('strong', fieldCopy(decision?.title ?? choice.title)));
    if (!isFieldReconstruction()) {
      const costLabel = choice.cost === 0 ? 'freeReview' : 'cost';
      button.append(fieldNode('span', fieldCopy(costLabel, choice.cost), 'field-action-cost'));
    }
    button.append(fieldNode('small', fieldCopy(decision?.effect ?? choice.detail)));
    button.addEventListener('click', () => {
      if (fieldOther.open) fieldOther.close();
      choice.perform();
    });
    return button;
  });
  const lastChoices = buttons.filter((button) => button.hasAttribute('data-field-dock'));
  const alternatives = buttons.filter((button) => !lastChoices.includes(button));
  const useOtherDialog = fieldMobile.matches && lastChoices.length > 0 && alternatives.length > 0;
  fieldElement('field-other-list').replaceChildren(...(useOtherDialog ? alternatives : []));
  if (!useOtherDialog && fieldOther.open) fieldOther.close();
  if (fieldMobile.matches && lastChoices.length) {
    quick.replaceChildren(...lastChoices);
    if (useOtherDialog) {
      const more = fieldNode('button', fieldCopy('otherLastActions'), 'utility');
      more.type = 'button';
      more.id = 'field-other-open';
      more.setAttribute('aria-haspopup', 'dialog');
      more.setAttribute('aria-controls', fieldOther.id);
      more.addEventListener('click', () => fieldOther.showModal());
      quick.append(more);
    }
    quick.hidden = false;
  } else if (primary && !free && fieldMobile.matches && (earlyFieldScene() || (fieldGame.loop > 1 && run.elapsed === 0))) {
    const alternative = earlyFieldScene()
      ? buttons.find((button) => button.dataset.fieldAction === (firstFieldChoice() ? 'rooms' : 'hold')) : null;
    const lead = buttons.find((button) => button.dataset.fieldAction === primary);
    quick.replaceChildren(...[...new Set([alternative, lead])].filter(Boolean));
    quick.hidden = false;
  }
  if (free && fieldLandscape.matches) {
    // 가로로 든 휴대폰에서는 이야기와 버튼이 한 화면에 들어오지 않아 버튼 있는 곳으로 데려다준다
    const go = fieldNode('button', fieldCopy('goToActions'), 'utility');
    go.type = 'button';
    go.id = 'field-go-actions';
    go.addEventListener('click', () => {
      focusFieldAction();
      revealFieldPanel(fieldElement('field-actions'));
    });
    quick.replaceChildren(go);
    quick.hidden = false;
  }
  const pageButtons = useOtherDialog ? lastChoices : [...lastChoices, ...alternatives];
  list.replaceChildren(...pageButtons.filter((button) => !quick.contains(button)));
  if (!predict.hidden) {
    for (const option of predict.querySelectorAll('input')) {
      option.checked = fieldGame.run.predictions[option.name] === option.value;
    }
    fieldElement('field-predict-go').disabled = !hasPredictedBoth();
  }
  renderFieldDecisionRooms();
  if (buttons.length) return { id: primary, title: free ? '' : buttons.find((button) => button.dataset.fieldAction === primary)?.querySelector('strong').textContent };
}

function renderFieldGuide(early, reconstruction, action) {
  const run = fieldGame.run;
  const timeline = fieldElement('field-rewind-timeline');
  timeline.hidden = fieldGame.loop < 2 || run.elapsed !== 0;
  fieldElement('field-track').hidden = reconstruction || !timeline.hidden;
  fieldElement('field-deadline-reminder').hidden = fieldGame.loop < 2 || run.elapsed === 0 || fieldFinished()
    || reconstruction || confirmedBroadcast();
  const steps = fieldElement('field-steps');
  steps.hidden = early || Boolean(fieldOutcome());
  let labels = ['stepReports', 'stepEvidence', 'stepDeparture'];
  let current = hasFieldProof() ? 2 : run.goal === 'unified' || run.read.length ? 1 : 0;
  const briefing = currentFieldBriefing();
  if (reconstruction) {
    labels = ['stepReports', 'stepPredict'];
    current = canPredictDeparture() ? 1 : 0;
  } else if (briefing) {
    labels = ['stepLiveCall', 'stepReply'];
    if (briefing.kind === 'proof') labels.push('stepLiveReady');
    current = briefing.beat === 'ready' ? 2 : briefing.beat === 'reply' ? 1 : 0;
  } else if (confirmedBroadcast()) {
    labels = ['showDeparturePrep'];
    current = 0;
  } else if (run.elapsed === LAST_TURN) {
    labels = [fieldLastGuidance().step];
    current = 0;
  } else if (run.goal === 'held') {
    labels = ['stepHold', 'stepReply', 'stepWait'];
    current = !run.hold ? 0 : currentFieldBriefing() ? 1 : 2;
  }
  if (action?.id === 'waitForNotice') labels[current + 1] = 'noticeAction';
  steps.replaceChildren(...(!steps.hidden ? labels.map((label, index) => {
    const item = fieldNode('li');
    const state = index === current ? 'current' : index < current ? 'done' : index === current + 1 ? 'next' : 'later';
    item.dataset.state = state;
    if (state === 'current') item.setAttribute('aria-current', 'step');
    if (state === 'current' || state === 'next') item.append(fieldNode('span', fieldCopy(state === 'current' ? 'stepNow' : 'stepNext') + ' '));
    const currentAction = fieldGame.loop > 1 && state === 'current' ? action?.title : '';
    item.append(document.createTextNode(currentAction || fieldCopy(label)));
    return item;
  }) : []));
}

function fieldClockLabel(reconstruction) {
  const outcome = fieldOutcome();
  if (outcome) return { unified: 'clockDeparted', held: 'clockStayed', split: 'clockSplit' }[outcome];
  if (reconstruction) return 'originalClock';
  const briefing = currentFieldBriefing();
  if (briefing?.kind === 'hold') return briefing.beat === 'call' ? 'clockHearingHold' : 'clockHoldReply';
  if (briefing?.beat === 'ready') return 'liveDepartureReady';
  if (briefing?.kind === 'proof') return briefing.beat === 'call' ? 'clockHearingProof' : 'clockPlaceReply';
  if (confirmedBroadcast()) return 'clockPlaceReply';
  return fieldGame.run.hold ? 'clockWaiting' : 'departure';
}

function renderFieldDay() {
  const minute = fieldGame.run.elapsed;
  const opening = firstFieldChoice();
  const early = earlyFieldScene();
  document.body.dataset.fieldOpening = String(opening);
  document.body.dataset.fieldEarly = String(early);
  document.body.dataset.fieldProgress = String(minute > 0);
  const timer = fieldElement('field-time');
  timer.closest('.field-clock').dataset.urgent = String(minute >= LAST_TURN && !fieldFinished());
  timer.textContent = fieldTime(minute);
  timer.dateTime = timer.textContent;
  const reconstruction = isFieldReconstruction();
  setFieldText('field-budget', reconstruction ? 'originalProgress' : fieldFinished() ? 'timeEnd' : 'movesLeft',
    reconstruction ? confirmedOriginalDirections() : FIELD_LIMIT - minute);
  setFieldText('field-loop', 'round', fieldGame.loop);
  setFieldText('field-title', early ? 'fieldOpeningTitle' : 'title');
  setFieldText('field-goal', early ? 'fieldOpeningGoal' : fieldGame.run.goal ? FIELD_GOALS[fieldGame.run.goal].question : 'goal');
  if (fieldGame.run.last === 'reconstruct') setFieldText('field-goal', 'goalOriginal');
  setFieldText('field-clock-label', fieldClockLabel(reconstruction));
  fieldElement('field-goal-open').hidden = fieldFinished() || Boolean(currentFieldBriefing()) || Boolean(fieldGame.run.goal) || !missingFieldGoal();
  fieldElement('field-count').textContent = fieldGame.notes.length;
  fieldElement('field-track').replaceChildren(...Array.from({ length: FIELD_LIMIT }, (_, index) =>
    fieldNode('i', '', index < minute ? '' : index === LAST_TURN ? 'remaining deadline' : 'remaining')));
  renderFieldRooms();
  renderFieldAudio();
  renderFieldResult();
  const action = renderFieldActions();
  renderFieldGuide(early, reconstruction, action);
}

let fieldNotebookOpener;
let fieldSendFromNotebook;
let fieldSendOpener;

function notebookQuestion() {
  const run = fieldGame.run;
  const lastCall = confirmedBroadcast() ? run.earlierBroadcasts.at(-1) : run.transmission;
  const reply = lastCall && fieldReply(lastCall.venue, lastCall.source);
  return reply ? { ...reply, minute: lastCall.minute, key: fieldGame.loop + ':' + lastCall.minute } : null;
}

function pauseNotebookVoice() {
  if (!notebookVoice) return;
  notebookVoicePosition = notebookVoice.currentTime || notebookVoicePosition;
  notebookVoice.pause();
  notebookVoice = null;
}

function renderNotebookVoice() {
  setFieldText('field-question-voice', notebookVoice ? 'pauseVoice'
    : notebookVoicePosition ? 'resumeVoice' : notebookVoiceEnded ? 'replayQuestion' : 'listen');
}

function playNotebookVoice() {
  const question = notebookQuestion();
  if (!fieldDesk.open || !question) return;
  const player = notebookVoice = new Audio('./audio/' + question.clip + '.mp3');
  if (notebookVoicePosition) player.currentTime = notebookVoicePosition;
  const settle = (ended) => {
    if (notebookVoice !== player) return;
    notebookVoice = null;
    if (ended) {
      notebookVoicePosition = 0;
      notebookVoiceEnded = true;
    }
    renderNotebookVoice();
  };
  player.addEventListener('ended', () => settle(true), { once: true });
  player.addEventListener('error', () => settle(false), { once: true });
  player.play().catch(() => settle(false));
  renderNotebookVoice();
}

function renderFieldComparison() {
  const run = fieldGame.run;
  const question = notebookQuestion();
  const questionCard = fieldElement('field-notebook-question');
  questionCard.hidden = !question;
  if (question) {
    questionCard.dataset.speaker = question.speaker;
    setFieldText('field-question-label', 'savedQuestion', fieldTime(question.minute));
    setFieldText('field-question-text', question.story);
    renderNotebookVoice();
  }
  const docs = ['board', 'notice'];
  const cards = docs.map((key) => {
    const current = readThisRound(key);
    const known = current || fieldGame.notes.includes(key);
    const card = fieldNode('div');
    card.dataset.document = key;
    card.dataset.state = current ? 'current' : known ? 'remembered' : 'missing';
    const board = key === 'board';
    const evidence = fieldCopy(known ? FIELD_NOTES[key].evidence : board ? 'compareBoardWhere' : 'compareNoticeWhere');
    card.append(fieldNode('dt', fieldCopy(board ? 'compareBoard' : 'compareNotice')),
      fieldNode('dd', fieldCopy(current ? 'thisRound' : known ? 'previousRound' : 'compareMissing')),
      fieldNode('dd', evidence));
    return card;
  });
  fieldElement('field-comparison-docs').replaceChildren(...cards);
  fieldElement('field-match').hidden = !hasFieldProof() || Boolean(confirmedBroadcast()) || fieldFinished();
  const next = fieldElement('field-compare-next');
  const unchecked = docs.filter((key) => !readThisRound(key));
  const missing = unchecked[0];
  const lastTurn = run.elapsed === LAST_TURN && !isFieldReconstruction();
  fieldElement('field-last-turn').hidden = !lastTurn;
  fieldDesk.classList.toggle('last-turn', lastTurn);
  if (lastTurn) {
    const cost = confirmedBroadcast() ? 'lastAlreadySent' : unchecked.length === 2 ? 'lastBothCost'
      : missing === 'board' ? 'lastBoardCost' : missing === 'notice' ? 'lastNoticeCost' : 'lastSendCost';
    setFieldText('field-last-cost', cost);
    const hold = fieldElement('field-last-hold');
    hold.hidden = confirmedBroadcast() || Boolean(currentFieldBriefing());
    hold.dataset.action = run.hold ? 'finish' : 'hold';
    hold.replaceChildren(fieldNode('strong', fieldCopy(run.hold ? 'lastKeepHold' : 'decisionHold')),
      fieldNode('small', fieldCopy('decisionHoldEffect')));
    hold.className = (missing ? 'primary' : 'utility') + ' decision-card';
  }
  next.className = lastTurn && !missing ? 'primary' : 'utility';
  const actions = fieldElement(lastTurn ? 'field-last-options' : 'field-comparison-action');
  if (lastTurn && !missing) actions.prepend(next);
  else actions.append(next);
  next.hidden = fieldFinished() || Boolean(currentFieldBriefing()) || confirmedBroadcast()
    || isFieldReconstruction() || (missing === 'notice' && run.elapsed < NOTICE_TURN);
  if (next.hidden) return;
  next.dataset.action = missing || 'send';
  const label = missing === 'board' ? (lastTurn ? 'lastReadBoard' : 'compareReadBoard')
    : missing === 'notice' ? (lastTurn ? 'lastReadNotice' : 'compareReadNotice')
    : lastTurn ? 'decisionSend' : fieldGame.run.transmission ? 'compareCorrect' : 'comparePrepare';
  if (lastTurn) {
    next.classList.add('decision-card');
    const effect = missing ? fieldDecision(missing).effect : 'decisionSendEffect';
    next.replaceChildren(fieldNode('strong', fieldCopy(label)), fieldNode('small', fieldCopy(effect)));
  } else setFieldText(next.id, label);
}

function openFieldNotebook(compare = false, view = null) {
  if (fieldDesk.open || fieldSend.open) return;
  fieldNotebookOpener = view?.opener ?? document.activeElement;
  const question = notebookQuestion();
  if (question?.key !== notebookVoiceKey) {
    notebookVoiceKey = question?.key || '';
    notebookVoicePosition = 0;
    notebookVoiceEnded = false;
  }
  const answerQuestion = question && fieldStory().clip === question.clip && (fieldAudio || sceneAudioPosition);
  if (answerQuestion) {
    notebookVoicePosition = fieldAudio?.currentTime ?? sceneAudioPosition;
    stopFieldAudio();
  } else if (fieldAudio) stopFieldAudio(true);
  renderFieldAudio();
  renderFieldComparison();
  const comparison = fieldElement('field-comparison');
  comparison.open = view?.comparison ?? (compare === true || !fieldElement('field-last-turn').hidden
    || fieldGame.notes.some((key) => key === 'board' || key === 'notice'));
  fieldElement('field-notebook-empty').hidden = Boolean(fieldGame.notes.length);
  fieldElement('field-notes').replaceChildren(...fieldGame.notes.map((key) => {
    const item = fieldNode('li');
    const note = FIELD_NOTES[key];
    item.append(fieldNode('h3', fieldCopy(note.title)), fieldNode('p', fieldCopy(readThisRound(key) ? 'thisRound' : 'previousRound'), 'field-note-status'),
      fieldNode('p', fieldCopy(note.note)));
    return item;
  }));
  fieldDesk.returnValue = '';
  fieldDesk.showModal();
  scheduleHoldReply();
  fieldDesk.querySelector('.dialog-body').scrollTop = view?.scroll ?? 0;
  const focusTarget = view ? fieldElement('field-compare-next') : compare === true ? comparison.querySelector('summary')
    : fieldElement('field-notebook-close');
  focusTarget.focus({ preventScroll: true });
}

function fieldSendSources() {
  return ['guess', ...fieldGame.run.read, ...(hasFieldProof() ? ['official'] : [])];
}

function updateFieldSend() {
  const source = fieldElement('field-reference').value;
  const venue = fieldSend.querySelector('[name="field-venue"]:checked')?.value;
  setFieldText('field-send-go', venue ? 'sendVenueGo' : 'sendGo', fieldCopy(FIELD_VENUES[venue]));
  fieldElement('field-send-go').disabled = !source || !venue;
  // 맞고 틀림은 방송한 뒤 두 반의 대답으로 알게 된다. 보내기 전에는 고른 근거의 내용만 보여 준다
  const lastTurn = fieldGame.run.elapsed === LAST_TURN;
  fieldElement('field-send-risk').hidden = !lastTurn;
  setFieldText('field-send-risk', lastTurn ? 'sendLastAction' : '');
  setFieldText('field-send-message', fieldGame.run.elapsed < NOTICE_TURN ? 'noProofYet' : '');
  const evidence = fieldSentEvidence(source);
  const list = fieldElement('field-send-evidence');
  list.hidden = !evidence.length;
  list.replaceChildren(...evidence.flatMap((key) => {
    const note = FIELD_NOTES[key];
    const label = key === 'board' ? 'compareBoard' : key === 'notice' ? 'compareNotice' : note.title;
    return [fieldNode('dt', fieldCopy(label)), fieldNode('dd', fieldCopy(note.evidence ?? note.note))];
  }));
}

function openFieldSend(notebookView = null) {
  if (fieldSend.open || fieldDesk.open || fieldFinished() || currentFieldBriefing() || confirmedBroadcast()) return;
  fieldSendFromNotebook = notebookView;
  fieldSendOpener = document.activeElement;
  fieldElement('field-send-form').reset();
  fieldSend.returnValue = '';
  fieldElement('field-send-deadline').hidden = fieldGame.run.elapsed !== LAST_TURN;
  setFieldText('field-send-help', 'sendHelp');
  setFieldText('field-send-title', fieldGame.run.transmission ? 'correctAction' : 'sendTitle');
  setFieldText('field-send-close', notebookView ? 'sendNotebookBack' : 'sendChoicesBack');
  const labels = { guess: 'referenceGuess', official: 'referenceOfficial' };
  fieldElement('field-reference').replaceChildren(new Option(fieldCopy('referencePrompt'), ''),
    ...fieldSendSources().map((value) => new Option(fieldCopy(labels[value] ?? FIELD_NOTES[value]?.title), value)));
  if (fieldAudio) stopFieldAudio(true);
  renderFieldAudio();
  updateFieldSend();
  fieldSend.showModal();
  fieldSend.querySelector('.dialog-body').scrollTop = 0;
  fieldElement('field-send-title').focus({ preventScroll: true });
}

fieldElement('field-other-close').addEventListener('click', () => fieldOther.close());
fieldElement('field-notebook-open').addEventListener('click', openFieldNotebook);
fieldElement('field-notebook-close').addEventListener('click', () => fieldDesk.close());
fieldElement('field-question-voice').addEventListener('click', () => {
  if (!notebookVoice) playNotebookVoice();
  else {
    pauseNotebookVoice();
    renderNotebookVoice();
  }
});
fieldElement('field-compare-next').addEventListener('click', (event) => {
  const action = event.currentTarget.dataset.action;
  if (action === 'send') notebookResume = {
    opener: fieldNotebookOpener,
    comparison: fieldElement('field-comparison').open,
    scroll: fieldDesk.querySelector('.dialog-body').scrollTop,
  };
  fieldDesk.close(action);
});
fieldElement('field-last-hold').addEventListener('click', (event) => {
  fieldDesk.close(event.currentTarget.dataset.action);
});
fieldDesk.addEventListener('close', () => {
  pauseNotebookVoice();
  scheduleHoldReply();
  const question = notebookQuestion();
  if (question && fieldStory().clip === question.clip) {
    sceneAudioPosition = notebookVoicePosition;
    renderFieldAudio();
  }
  const action = fieldDesk.returnValue;
  const view = notebookResume;
  notebookResume = null;
  if (action === 'send' && hasFieldProof() && !fieldFinished() && !confirmedBroadcast()) {
    openFieldSend(view);
  } else if (['board', 'notice', 'hold', 'finish'].includes(action)) {
    fieldActions().choices.find((choice) => choice.id === action)?.perform();
  } else {
    const opener = fieldNotebookOpener?.isConnected && fieldNotebookOpener !== document.body
      ? fieldNotebookOpener : fieldElement('field-notebook-open');
    opener.focus({ preventScroll: true });
  }
});
fieldElement('field-send-close').addEventListener('click', () => fieldSend.close());
fieldSend.addEventListener('close', () => {
  const view = fieldSendFromNotebook;
  const opener = fieldSendOpener;
  fieldSendFromNotebook = null;
  fieldSendOpener = null;
  if (fieldSend.returnValue === 'sent') return;
  if (view) openFieldNotebook(true, view);
  else (opener?.matches('[data-field-action="send"]') && opener.isConnected
    ? opener : document.querySelector('[data-field-action="send"]'))?.focus({ preventScroll: true });
});
fieldElement('field-send-form').addEventListener('change', updateFieldSend);
fieldElement('field-send-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const venue = fieldSend.querySelector('[name="field-venue"]:checked')?.value;
  const source = fieldElement('field-reference').value;
  if (!fieldSend.open || fieldFinished() || confirmedBroadcast()
    || !Object.hasOwn(FIELD_VENUES, venue) || !fieldSendSources().includes(source)) return;
  const run = fieldGame.run;
  fieldSend.close('sent');
  advanceFieldDay('send', () => {
    if (run.transmission) run.earlierBroadcasts.push(run.transmission);
    run.transmission = { venue, source, minute: run.elapsed };
    if (confirmedBroadcast()) run.briefing = { kind: 'proof', beat: 'call' };
  });
});
fieldElement('field-sound').addEventListener('click', () => {
  fieldGame.sound = !fieldGame.sound;
  if (!fieldGame.sound) stopFieldAudio();
  else if (isHoldCall(currentFieldBriefing()) && !fieldAudio) playFieldAudio();
  saveFieldDay();
  renderFieldAudio();
});
fieldElement('field-voice').addEventListener('click', () => {
  if (!fieldAudio) { playFieldAudio(); return; }
  stopFieldAudio(true);
  renderFieldAudio();
});
fieldElement('field-live-advance').addEventListener('click', advanceFieldBriefing);
fieldElement('field-live-check').addEventListener('click', () => {
  if (!canCheckReportsFromReply()) return;
  fieldGame.run.briefing = null;
  readFieldClues('rooms', ['blue', 'yellow']);
});
fieldMobile.addEventListener('change', renderFieldActions);
fieldLandscape.addEventListener('change', renderFieldActions);
document.addEventListener('visibilitychange', scheduleHoldReply);
function rewindFieldDay(goal = '') {
  if (currentFieldBriefing() || (!fieldFinished() && !goal)) return;
  stopFieldAudio();
  fieldAudioError = false;
  fieldGame.previous = goal ? '' : fieldExperiment();
  fieldGame.loop += 1;
  fieldGame.run = freshFieldRun(goal);
  saveFieldDay();
  renderFieldDay();
  window.scrollTo(0, 0);
  focusFieldAction();
}
fieldElement('field-rewind').addEventListener('click', () => rewindFieldDay());
fieldElement('field-goal-start').addEventListener('click', () => {
  const goal = missingFieldGoal();
  if (goal) rewindFieldDay(goal);
});
const fieldGoalDialog = fieldElement('field-goal-dialog');
fieldElement('field-goal-open').addEventListener('click', () => {
  const goal = missingFieldGoal();
  const run = fieldGame.run;
  if (!goal || run.goal || fieldFinished() || currentFieldBriefing()) return;
  if (run.elapsed === 0) {
    stopFieldAudio();
    fieldGame.previous = '';
    run.goal = goal;
    saveFieldDay();
    renderFieldDay();
    focusFieldAction();
    return;
  }
  fieldGoalDialog.returnValue = '';
  setFieldText('field-goal-dialog-question', FIELD_GOALS[goal].question);
  fieldGoalDialog.showModal();
});
fieldGoalDialog.addEventListener('close', () => {
  const goal = missingFieldGoal();
  if (goal && fieldGoalDialog.returnValue === 'rewind') rewindFieldDay(goal);
  else fieldElement('field-goal-open').focus({ preventScroll: true });
});
const fieldPredict = fieldElement('field-predict-form');
fieldPredict.addEventListener('change', (event) => {
  const { name, value } = event.target;
  if (!canPredictDeparture() || !Object.hasOwn(FIELD_ORIGINAL_PLACES, name) || !Object.hasOwn(FIELD_PREDICTED_PLACES, value)) return;
  fieldGame.run.predictions[name] = value;
  fieldElement('field-predict-go').disabled = !hasPredictedBoth();
  saveFieldDay();
});
fieldPredict.addEventListener('submit', (event) => {
  event.preventDefault();
  if (canPredictDeparture() && hasPredictedBoth()) advanceFieldDay('reconstruct', null, FIELD_LIMIT - fieldGame.run.elapsed);
});
fieldElement('field-language').addEventListener('click', () => {
  fieldGame.language = fieldGame.language === 'ko' ? 'en' : 'ko';
  const url = new URL(location.href);
  url.searchParams.set('lang', fieldGame.language);
  history.replaceState(null, '', url);
  const menu = fieldElement('field-menu');
  if (menu) menu.open = false;
  saveFieldDay();
  renderFieldLanguage();
  renderFieldDay();
});
// 교실 공용 기기: 1화와 같은 '처음부터 다시' (두 화의 기록을 모두 지운다, 언어는 주소로 유지)
// 배포 직후에는 브라우저에 남은 예전 HTML(메뉴 없음)과 새 스크립트가 만날 수 있어 메뉴가 없어도 멈추지 않게 한다.
fieldElement('field-menu-reset')?.addEventListener('click', () => {
  fieldElement('field-menu').open = false;
  // 확인 창이 떠 있는 동안 방송이 뒤에서 넘어가지 않게 멈춘다 (닫으면 이어 들을 수 있다)
  stopFieldAudio(true);
  clearTimeout(holdReplyTimer);
  fieldElement('field-reset-dialog').showModal();
});
fieldElement('field-reset-cancel')?.addEventListener('click', () => fieldElement('field-reset-dialog').close());
fieldElement('field-reset-dialog')?.addEventListener('close', () => {
  if (fieldResetting) return;
  renderFieldDay();
  scheduleHoldReply();
  fieldElement('field-menu').querySelector('summary')?.focus({ preventScroll: true });
});
fieldElement('field-reset-confirm')?.addEventListener('click', () => {
  fieldResetting = true;
  try {
    localStorage.removeItem(FIELD_SAVE_KEY);
    localStorage.removeItem('hallyeo-fm-quiz-final-v1');
  } catch { /* 저장소를 못 쓰면 지울 기록도 없다 */ }
  location.replace('./episode-2.html?lang=' + fieldGame.language);
});

// 뒤로 가기로 되살아난 화면이 저장된 기록과 다르면 다시 연다 (1화의 '처음부터 다시' 뒤 이전 화면이 보이지 않게)
// 저장소를 못 쓰는 기기에서는 화면에 있는 진행이 유일한 기록이므로 다시 열지 않는다.
window.addEventListener('pageshow', (event) => {
  if (!event.persisted || fieldSaveFailed) return;
  let stored;
  try { stored = localStorage.getItem(FIELD_SAVE_KEY); } catch { return; }
  if (stored !== JSON.stringify(fieldGame)) location.reload();
});

const existingFieldOutcome = fieldOutcome();
if (existingFieldOutcome && !fieldGame.endings.includes(existingFieldOutcome)) fieldGame.endings.push(existingFieldOutcome);
renderFieldLanguage();
renderFieldDay();
saveFieldDay();
if ('serviceWorker' in navigator) window.addEventListener('load', () => {
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
  navigator.serviceWorker.ready.then((registration) => registration.active?.postMessage({ cacheEpisode: 'field' }));
});
