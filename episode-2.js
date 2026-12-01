'use strict';

const FIELD_SAVE_KEY = 'hallyeo-fm-field-day-v1';
const FIELD_START = 32;
const FIELD_LIMIT = 8;
const NOTICE_TURN = 3;
const LAST_TURN = FIELD_LIMIT - 1;
const FIELD_NOTES = {
  blue: { title: 'blueAction', detail: 'blueDetail', story: 'blueStory', note: 'blueNote', clip: 'field-blue', speaker: 'blue' },
  yellow: { title: 'yellowAction', detail: 'yellowDetail', story: 'yellowStory', note: 'yellowNote', clip: 'field-yellow', speaker: 'yellow' },
  board: { title: 'boardAction', detail: 'boardDetail', story: 'boardStory', note: 'boardNote', evidence: 'boardEvidence' },
  notice: { title: 'noticeAction', detail: 'noticeDetail', story: 'noticeStory', note: 'noticeNote', evidence: 'noticeEvidence' },
};
const FIELD_RESULTS = {
  unified: { title: 'resultUnified', clip: 'field-confirmed-proof' },
  held: { title: 'resultHeld', clip: 'field-hold' },
  split: { title: 'resultSplit', clip: 'field-split' },
};
const FIELD_VENUES = { yard: 'venueYard', gym: 'venueGym' };
const FIELD_SOURCES = ['guess', ...Object.keys(FIELD_NOTES), 'official'];
const FIELD_REPLIES = {
  wrongPlace: { story: 'replyWrongPlace', prompt: 'checkWrongPlace', clip: 'field-wrong-place', speaker: 'blue' },
  missingBoard: { story: 'replyMissingBoard', prompt: 'checkMissingBoard', clip: 'field-missing-board', speaker: 'yellow' },
  missingNotice: { story: 'replyMissingNotice', prompt: 'checkMissingNotice', clip: 'field-missing-notice', speaker: 'blue' },
  oldCall: { story: 'replyOldCall', prompt: 'checkOldCall', clip: 'field-old-call', speaker: 'blue' },
  tentativeCall: { story: 'replyTentativeCall', prompt: 'checkTentativeCall', clip: 'field-tentative-call', speaker: 'yellow' },
};
const FIELD_TIPS = ['tryBoard', 'tryNotice', 'tryMatch', 'tryHold', 'tryExplore'];
const FIELD_GOALS = {
  unified: { label: 'rewindTogether', question: 'goalTogether', first: 'goalBoardFirst' },
  held: { label: 'rewindOnHold', question: 'goalOnHold', first: 'goalHoldFirst' },
  split: { label: 'rewindOriginal', question: 'goalOriginal', first: 'goalBlueFirst' },
};
const fieldElement = (id) => document.getElementById(id);
const fieldTime = (elapsed) => '08:' + (FIELD_START + elapsed);
const freshFieldRun = (goal = '') => ({ elapsed: 0, goal, read: [], hold: false, earlierBroadcasts: [], transmission: null, last: '' });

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
    const last = [...Object.keys(FIELD_NOTES), 'hold', 'send', 'wait', 'finish'];
    if (run.elapsed === FIELD_LIMIT && read.includes('blue') && read.includes('yellow') && !run.hold && !run.transmission) last.push('reconstruct');
    const transmission = normalizeTransmission(run.transmission, run.elapsed);
    const earlierBroadcasts = Array.isArray(run.earlierBroadcasts) && transmission
      ? run.earlierBroadcasts.slice(-LAST_TURN).map((call) => normalizeTransmission(call, transmission.minute)).filter(Boolean) : [];
    fresh.run = {
      elapsed: run.elapsed,
      goal: run.elapsed < FIELD_LIMIT && fresh.endings.length === 2 && Object.hasOwn(FIELD_GOALS, run.goal)
        && !fresh.endings.includes(run.goal) ? run.goal : '',
      read,
      hold: run.hold === true,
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
let fieldAudio;
let fieldAudioError = false;

function fieldNode(tag, text = '', className = '') {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  return element;
}

function saveFieldDay() {
  try { localStorage.setItem(FIELD_SAVE_KEY, JSON.stringify(fieldGame)); } catch { /* play continues in memory */ }
}

const readThisRound = (key) => fieldGame.run.read.includes(key);
const hasFieldProof = () => readThisRound('board') && readThisRound('notice');
const confirmedBroadcast = () => fieldGame.run.transmission?.source === 'official'
  && fieldGame.run.transmission.venue === 'gym' && hasFieldProof();
const fieldFinished = () => fieldGame.run.elapsed === FIELD_LIMIT;
const fieldOutcome = () => !fieldFinished() ? '' : confirmedBroadcast() ? 'unified' : fieldGame.run.hold ? 'held' : 'split';
const missingFieldGoal = () => fieldGame.endings.length === 2
  ? Object.keys(FIELD_GOALS).find((key) => !fieldGame.endings.includes(key)) : '';
const isFieldReconstruction = () => fieldGame.run.goal === 'split' || fieldGame.run.last === 'reconstruct';

function fieldReply(venue, source) {
  if (!venue || !source) return null;
  if (source === 'official') return venue === 'gym' ? null : FIELD_REPLIES.wrongPlace;
  if (source === 'notice') return FIELD_REPLIES.missingBoard;
  if (source === 'board') return FIELD_REPLIES.missingNotice;
  if (source === 'blue') return venue === 'yard' ? FIELD_REPLIES.oldCall
    : { ...FIELD_REPLIES.oldCall, prompt: 'checkBlueMismatch' };
  if (source === 'yellow') return venue === 'gym' ? FIELD_REPLIES.tentativeCall
    : { ...FIELD_REPLIES.tentativeCall, prompt: 'checkYellowMismatch' };
  return venue === 'yard' ? FIELD_REPLIES.oldCall : FIELD_REPLIES.tentativeCall;
}

function renderFieldLanguage() {
  const english = fieldGame.language === 'en';
  document.documentElement.lang = fieldGame.language;
  document.title = fieldCopy('tabTitle');
  for (const label of document.querySelectorAll('[data-field-t]')) label.textContent = fieldCopy(label.dataset.fieldT);
  const language = fieldElement('field-language');
  language.textContent = english ? '한국어' : 'English';
  language.lang = english ? 'ko' : 'en';
  const query = english ? '?lang=en' : '?lang=ko';
  fieldElement('field-back').href = './' + query;
  fieldElement('field-result-back').href = './' + query;
  fieldElement('field-navigation').setAttribute('aria-label', fieldCopy('episodeNav'));
  fieldElement('field-time').setAttribute('aria-label', fieldCopy('clockLabel'));
}

function fieldStory() {
  const run = fieldGame.run;
  if (run.last === 'reconstruct') return { story: 'originalScene' };
  if (run.goal === 'split' && !run.last) return { story: 'originalOpening' };
  if (run.goal && !run.last) return { story: FIELD_GOALS[run.goal].first };
  if (run.last === 'send' && run.transmission) {
    const reply = fieldReply(run.transmission.venue, run.transmission.source);
    if (reply) return reply;
    return { story: 'sentConfirmed', clip: FIELD_RESULTS.unified.clip };
  }
  if (fieldFinished()) {
    if (fieldOutcome() === 'unified') return { story: 'sentConfirmed', clip: FIELD_RESULTS.unified.clip };
    if (fieldOutcome() === 'held') return { story: 'replyOnHold', clip: 'field-hold-reply', speaker: 'yellow' };
    return { story: 'splitVoice', clip: FIELD_RESULTS.split.clip };
  }
  if (FIELD_NOTES[run.last]) return FIELD_NOTES[run.last];
  if (run.last === 'hold') return { story: 'holdStory', clip: FIELD_RESULTS.held.clip };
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
  setFieldText(voice.id, fieldAudio ? 'stop' : fieldAudioError ? 'audioError' : 'listen');
}

function stopFieldAudio() {
  const player = fieldAudio;
  fieldAudio = null;
  player?.pause();
}

function playFieldAudio() {
  const { clip } = fieldStory();
  if (!clip) return;
  stopFieldAudio();
  fieldAudioError = false;
  const player = fieldAudio = new Audio('./audio/' + clip + '.mp3');
  const settle = (error = false) => {
    if (fieldAudio !== player) return;
    fieldAudio = null;
    fieldAudioError = error;
    renderFieldAudio();
  };
  player.addEventListener('ended', () => settle(), { once: true });
  player.addEventListener('error', () => settle(true), { once: true });
  player.play().catch(() => settle(true));
  renderFieldAudio();
}

function renderFieldRooms() {
  const run = fieldGame.run;
  const outcome = fieldOutcome();
  const shared = outcome === 'unified' ? 'bothDeparted' : outcome === 'held' ? 'bothDebrief'
    : confirmedBroadcast() ? 'bothConfirmed' : '';
  setFieldText('field-blue-status', shared || (outcome === 'split' ? 'blueSplit' : run.hold ? 'blueWaiting' : 'blueBefore'));
  setFieldText('field-yellow-status', shared || (outcome === 'split' ? 'yellowSplit' : run.hold ? 'yellowWaiting' : 'yellowBefore'));
  const scene = fieldStory();
  fieldElement('field-rooms').dataset.speaker = scene.speaker ?? '';
  setFieldText('field-story', scene.story, ...(scene.values ?? []));
}

function fieldExperiment() {
  if (fieldGame.endings.length === Object.keys(FIELD_RESULTS).length) return '';
  const outcome = fieldOutcome();
  if (outcome === 'unified') return fieldGame.endings.includes('held') ? 'tryExplore' : 'tryHold';
  if (!readThisRound('board')) return 'tryBoard';
  if (!readThisRound('notice')) return 'tryNotice';
  return 'tryMatch';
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
  if (outcome === 'held') {
    if (hasFieldProof()) return 'resultHeldKnown';
    return readThisRound('notice') ? 'resultHeldPlan' : 'resultHeldUnchecked';
  }
  if (!run.transmission) return 'resultSplitSilent';
  return run.transmission.venue === 'gym' ? 'resultSplitGym' : 'resultSplitYard';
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
  if (run.last === 'board' || run.last === 'notice') {
    choiceText += ' ' + fieldCopy(run.last === 'board' ? 'resultLastBoard' : 'resultLastNotice');
  }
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
  if (run.last === 'reconstruct') setFieldText('field-result-choice', 'originalChoice');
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
  if (fieldFinished()) return;
  stopFieldAudio();
  fieldAudioError = false;
  apply?.();
  const run = fieldGame.run;
  run.elapsed = Math.min(FIELD_LIMIT, run.elapsed + cost);
  run.last = action;
  const outcome = fieldOutcome();
  if (outcome && !fieldGame.endings.includes(outcome)) fieldGame.endings.push(outcome);
  if (outcome) run.goal = '';
  saveFieldDay();
  renderFieldDay();
  if (outcome) {
    fieldElement('field-result-title').focus({ preventScroll: true });
    fieldElement('field-result').scrollIntoView({ block: 'nearest' });
  } else {
    const next = fieldElement('field-action-list').querySelector('.primary');
    next?.focus({ preventScroll: true });
    if (next && next.getBoundingClientRect().bottom > innerHeight) next.scrollIntoView({ block: 'end' });
  }
  if (fieldGame.sound) playFieldAudio();
}

function fieldActions() {
  const run = fieldGame.run;
  const remaining = FIELD_LIMIT - run.elapsed;
  const finish = { id: 'finish', cost: remaining, perform: () => advanceFieldDay('finish', null, remaining),
    title: run.hold && !confirmedBroadcast() ? 'finishWaitAction' : 'finishAction',
    detail: run.hold && !confirmedBroadcast() ? 'finishWaitDetail' : 'finishDetail' };
  if (confirmedBroadcast()) return { primary: 'finish', choices: [finish] };
  const choices = Object.keys(FIELD_NOTES).filter((key) => !readThisRound(key) && (key !== 'notice' || run.elapsed >= NOTICE_TURN))
    .map((key) => ({ id: key, ...FIELD_NOTES[key], cost: 1, perform: () => advanceFieldDay(key, () => {
      run.read.push(key);
      if (!fieldGame.notes.includes(key)) fieldGame.notes.push(key);
    }) }));
  if (isFieldReconstruction()) {
    const next = !readThisRound('blue') ? 'blue' : !readThisRound('yellow') ? 'yellow' : 'reconstruct';
    if (next === 'reconstruct') return { primary: next, choices: [{ id: next, title: 'viewOriginal', detail: 'viewOriginalDetail',
      cost: remaining, perform: () => advanceFieldDay('reconstruct', null, remaining) }] };
    const record = choices.find((choice) => choice.id === next);
    record.title = next === 'blue' ? 'readOriginalBlue' : 'readOriginalYellow';
    return { primary: next, choices: [record] };
  }
  if (!run.hold) choices.push({ id: 'hold', title: 'holdAction', detail: 'holdDetail', cost: 1,
    perform: () => advanceFieldDay('hold', () => { run.hold = true; }) });
  if (run.transmission) choices.push({ id: 'review', title: 'reviewAction', detail: 'reviewDetail', cost: 0,
    perform: () => openFieldNotebook(true) });
  choices.push({ id: 'send', title: run.transmission ? 'correctAction' : 'sendAction', detail: 'sendDetail', cost: 1, perform: openFieldSend });
  choices.push({ id: 'wait', title: 'waitAction', detail: 'waitDetail', cost: 1, perform: () => advanceFieldDay('wait') });
  if (run.hold || run.transmission) choices.push(finish);
  const goal = missingFieldGoal();
  if (run.elapsed === 0 && !run.goal && goal) choices.push({ id: 'chooseGoal', cost: 0, title: FIELD_GOALS[goal].label,
    detail: FIELD_GOALS[goal].question, perform: () => {
      fieldGame.previous = '';
      run.goal = goal;
      saveFieldDay();
      renderFieldDay();
      fieldElement('field-action-list').querySelector('.primary')?.focus();
    } });
  const primary = hasFieldProof() ? run.last === 'send' ? 'review' : 'send'
    : run.elapsed === LAST_TURN ? run.hold ? 'finish' : 'hold'
      : run.transmission && !readThisRound('board') ? 'board'
        : run.elapsed >= NOTICE_TURN && !readThisRound('notice') ? 'notice'
          : run.elapsed >= NOTICE_TURN && !readThisRound('board') ? 'board' : choices[0].id;
  return { primary: fieldRewindAction(choices) || primary, choices };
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
  if (first && (previous === 'tryMatch' || previous === 'tryBoard')) return 'board';
  const waitingForNotice = (run.goal === 'unified' && readThisRound('board')) || (first && previous === 'tryNotice')
    || (previous === 'tryMatch' && run.last === 'board');
  if (waitingForNotice && run.elapsed < NOTICE_TURN) {
    const cost = NOTICE_TURN - run.elapsed;
    choices.push({ id: 'waitForNotice', title: 'untilNoticeAction', detail: 'untilNoticeDetail', cost,
      perform: () => advanceFieldDay('wait', null, cost) });
    return 'waitForNotice';
  }
  return '';
}

function renderFieldActions() {
  fieldElement('field-actions').hidden = fieldFinished();
  if (fieldFinished()) return;
  const run = fieldGame.run;
  const phase = confirmedBroadcast() ? 'phaseSent' : run.elapsed === LAST_TURN ? 'phaseLast'
    : hasFieldProof() ? 'phaseMatch' : run.elapsed >= NOTICE_TURN && !readThisRound('notice') ? 'phaseFinal'
      : run.hold ? 'phaseWait' : 'phaseGather';
  setFieldText('field-phase', phase);
  const { primary, choices } = fieldActions();
  if (isFieldReconstruction()) setFieldText('field-phase', primary === 'blue' ? 'goalBlueFirst'
    : primary === 'yellow' ? 'goalYellowNext' : 'goalViewOriginal');
  const order = [choices.find((choice) => choice.id === primary), ...choices.filter((choice) => choice.id !== primary)];
  fieldElement('field-action-list').replaceChildren(...order.map((choice) => {
    const button = fieldNode('button', '', 'field-action ' + (choice.id === primary ? 'primary' : 'utility'));
    button.type = 'button';
    button.dataset.fieldAction = choice.id;
    button.append(fieldNode('strong', fieldCopy(choice.title)),
      fieldNode('span', fieldCopy(choice.cost ? 'cost' : 'freeReview', choice.cost), 'field-action-cost'), fieldNode('small', fieldCopy(choice.detail)));
    button.addEventListener('click', choice.perform);
    return button;
  }));
}

function renderFieldDay() {
  const minute = fieldGame.run.elapsed;
  document.body.dataset.fieldProgress = String(minute > 0);
  fieldElement('field-clock-label').parentElement.dataset.urgent = String(minute >= LAST_TURN && !fieldFinished());
  const timer = fieldElement('field-time');
  timer.textContent = fieldTime(minute);
  timer.dateTime = timer.textContent;
  setFieldText('field-budget', fieldFinished() ? 'timeEnd' : 'movesLeft', FIELD_LIMIT - minute);
  setFieldText('field-loop', 'round', fieldGame.loop);
  setFieldText('field-goal', fieldGame.run.goal ? FIELD_GOALS[fieldGame.run.goal].question : 'goal');
  if (fieldGame.run.last === 'reconstruct') setFieldText('field-goal', 'goalOriginal');
  setFieldText('field-clock-label', isFieldReconstruction() ? 'originalClock' : 'departure');
  fieldElement('field-count').textContent = fieldGame.notes.length;
  fieldElement('field-track').replaceChildren(...Array.from({ length: FIELD_LIMIT }, (_, index) =>
    fieldNode('i', '', index < minute ? '' : index === LAST_TURN ? 'remaining deadline' : 'remaining')));
  renderFieldRooms();
  renderFieldAudio();
  renderFieldResult();
  renderFieldActions();
}

let fieldNotebookOpener;

function renderFieldComparison() {
  const run = fieldGame.run;
  const lastCall = confirmedBroadcast() ? run.earlierBroadcasts.at(-1) : run.transmission;
  const question = lastCall && fieldReply(lastCall.venue, lastCall.source);
  const questionCard = fieldElement('field-notebook-question');
  questionCard.hidden = !question;
  if (question) {
    questionCard.dataset.speaker = question.speaker;
    setFieldText('field-question-label', 'savedQuestion', fieldTime(lastCall.minute));
    setFieldText('field-question-text', question.story);
  }
  const docs = ['board', 'notice'];
  const cards = docs.map((key) => {
    const current = readThisRound(key);
    const known = current || fieldGame.notes.includes(key);
    const card = fieldNode('div');
    card.dataset.document = key;
    card.dataset.state = current ? 'current' : known ? 'remembered' : 'missing';
    const board = key === 'board';
    card.append(fieldNode('dt', fieldCopy(board ? 'compareBoard' : 'compareNotice')),
      fieldNode('dd', fieldCopy(current ? 'thisRound' : known ? 'previousRound' : 'compareMissing')),
      fieldNode('dd', fieldCopy(known ? FIELD_NOTES[key].evidence : board ? 'compareBoardWhere' : 'compareNoticeWhere')));
    return card;
  });
  fieldElement('field-comparison-docs').replaceChildren(...cards);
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
    hold.hidden = confirmedBroadcast();
    hold.dataset.action = run.hold ? 'finish' : 'hold';
    setFieldText(hold.id, run.hold ? 'lastKeepHold' : 'lastHold');
    hold.className = missing ? 'primary' : 'utility';
  }
  next.className = lastTurn && !missing ? 'primary' : 'utility';
  const actions = fieldElement(lastTurn ? 'field-last-options' : 'field-comparison-action');
  if (lastTurn && !missing) actions.prepend(next);
  else actions.append(next);
  next.hidden = fieldFinished() || confirmedBroadcast() || isFieldReconstruction() || (missing === 'notice' && run.elapsed < NOTICE_TURN);
  if (next.hidden) return;
  next.dataset.action = missing || 'send';
  const label = missing === 'board' ? (lastTurn ? 'lastReadBoard' : 'compareReadBoard')
    : missing === 'notice' ? (lastTurn ? 'lastReadNotice' : 'compareReadNotice')
    : fieldGame.run.transmission ? 'compareCorrect' : 'comparePrepare';
  setFieldText(next.id, label);
}

function openFieldNotebook(compare = false) {
  if (fieldDesk.open || fieldSend.open) return;
  fieldNotebookOpener = document.activeElement;
  renderFieldComparison();
  const comparison = fieldElement('field-comparison');
  comparison.open = compare === true || !fieldElement('field-last-turn').hidden || fieldGame.notes.some((key) => key === 'board' || key === 'notice');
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
  fieldDesk.querySelector('.dialog-body').scrollTop = 0;
  (compare === true ? comparison.querySelector('summary') : fieldElement('field-notebook-close')).focus({ preventScroll: true });
}

function fieldSendSources() {
  return ['guess', ...fieldGame.run.read, ...(hasFieldProof() ? ['official'] : [])];
}

function updateFieldSend() {
  const source = fieldElement('field-reference').value;
  const venue = fieldSend.querySelector('[name="field-venue"]:checked')?.value;
  fieldElement('field-send-go').disabled = !source || !venue;
  const reply = fieldReply(venue, source);
  setFieldText('field-send-message', reply?.prompt || (source === 'official' && venue === 'gym' ? 'checkConfirmed'
    : hasFieldProof() ? 'sendVerify' : fieldGame.run.elapsed < NOTICE_TURN ? 'noProofYet' : ''));
  const evidence = source === 'official' ? ['board', 'notice'] : Object.hasOwn(FIELD_NOTES, source) ? [source] : [];
  const list = fieldElement('field-send-evidence');
  list.hidden = !evidence.length;
  list.replaceChildren(...evidence.flatMap((key) => {
    const note = FIELD_NOTES[key];
    return [fieldNode('dt', fieldCopy(note.title)), fieldNode('dd', fieldCopy(note.evidence ?? note.note))];
  }));
}

function openFieldSend() {
  if (fieldSend.open || fieldDesk.open || fieldFinished() || confirmedBroadcast()) return;
  fieldElement('field-send-form').reset();
  fieldSend.returnValue = '';
  const labels = { guess: 'referenceGuess', official: 'referenceOfficial' };
  fieldElement('field-reference').replaceChildren(new Option(fieldCopy('referencePrompt'), ''),
    ...fieldSendSources().map((value) => new Option(fieldCopy(labels[value] ?? FIELD_NOTES[value]?.title), value)));
  if (fieldGame.run.goal === 'unified' && hasFieldProof()) fieldElement('field-reference').value = 'official';
  updateFieldSend();
  fieldSend.showModal();
  fieldSend.querySelector('[name="field-venue"]').focus();
}

fieldElement('field-notebook-open').addEventListener('click', openFieldNotebook);
fieldElement('field-notebook-close').addEventListener('click', () => fieldDesk.close());
fieldElement('field-compare-next').addEventListener('click', (event) => {
  fieldDesk.close(event.currentTarget.dataset.action);
});
fieldElement('field-last-hold').addEventListener('click', (event) => {
  fieldDesk.close(event.currentTarget.dataset.action);
});
fieldDesk.addEventListener('close', () => {
  const action = fieldDesk.returnValue;
  if (action === 'send' && hasFieldProof() && !fieldFinished() && !confirmedBroadcast()) {
    openFieldSend();
    fieldElement('field-reference').value = 'official';
    updateFieldSend();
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
  if (fieldSend.returnValue !== 'sent') fieldElement('field-action-list').querySelector('[data-field-action="send"]')?.focus({ preventScroll: true });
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
  });
});
fieldElement('field-sound').addEventListener('click', () => {
  fieldGame.sound = !fieldGame.sound;
  if (!fieldGame.sound) stopFieldAudio();
  saveFieldDay();
  renderFieldAudio();
});
fieldElement('field-voice').addEventListener('click', () => {
  if (!fieldAudio) { playFieldAudio(); return; }
  stopFieldAudio();
  renderFieldAudio();
});
function rewindFieldDay(goal = '') {
  if (!fieldFinished()) return;
  stopFieldAudio();
  fieldAudioError = false;
  fieldGame.previous = goal ? '' : fieldExperiment();
  fieldGame.loop += 1;
  fieldGame.run = freshFieldRun(goal);
  saveFieldDay();
  renderFieldDay();
  window.scrollTo(0, 0);
  fieldElement('field-action-list').querySelector('.primary')?.focus({ preventScroll: true });
}
fieldElement('field-rewind').addEventListener('click', () => rewindFieldDay());
fieldElement('field-goal-start').addEventListener('click', () => {
  const goal = missingFieldGoal();
  if (goal) rewindFieldDay(goal);
});
fieldElement('field-language').addEventListener('click', () => {
  fieldGame.language = fieldGame.language === 'ko' ? 'en' : 'ko';
  const url = new URL(location.href);
  url.searchParams.set('lang', fieldGame.language);
  history.replaceState(null, '', url);
  saveFieldDay();
  renderFieldLanguage();
  renderFieldDay();
});

const existingFieldOutcome = fieldOutcome();
if (existingFieldOutcome && !fieldGame.endings.includes(existingFieldOutcome)) fieldGame.endings.push(existingFieldOutcome);
renderFieldLanguage();
renderFieldDay();
saveFieldDay();
if ('serviceWorker' in navigator) window.addEventListener('load', () => {
  navigator.serviceWorker.register('./school-sw-v35.js', { updateViaCache: 'none' });
});
