(function(root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SavedGames = factory();
})(globalThis, function() {
  const copy = value => JSON.parse(JSON.stringify(value));
  function create(state, {approved = false, title, parentId = null, decks = state.decks} = {}) {
    const entry = {
      id: globalThis.crypto.randomUUID(), createdAt: new Date().toISOString(),
      title: title || [...new Set(state.levels.flatMap(l => l.questions.map(q => state.decks.find(d => d.id === q.source.deckId)?.name || 'Study game')))].join(' + '),
      levels: copy(state.levels), settings: copy(state.settings),
      decks: copy(decks.filter(d => state.levels.some(l => l.questions.some(q => q.source.deckId === d.id))).map(d => ({...d, slides: d.slides.filter(s => state.levels.some(l => l.questions.some(q => q.source.deckId === d.id && q.source.slideNumber === s.number))).map(s => ({...s, images: []}))}))),
      session: null, approved, completed: false, parentId,
    };
    state.games ||= [];
    state.games.unshift(entry);
    state.activeGameId = entry.id;
    state.session = null;
    return entry;
  }
  function active(state) { return state.games?.find(g => g.id === state.activeGameId); }
  function migrate(state) {
    state.games ||= [];
    if (!state.activeGameId && state.levels.length) {
      const session = state.session;
      const entry = create(state, {approved: !!session});
      entry.session = copy(session);
      state.session = session;
    }
    return state;
  }
  function activate(state, id) {
    const entry = state.games.find(g => g.id === id);
    if (!entry) throw Error('This saved game is unavailable.');
    state.activeGameId = id;
    state.levels = copy(entry.levels);
    state.settings = copy(entry.settings);
    state.session = copy(entry.session);
    return entry;
  }
  function checkpoint(state, session) {
    state.session = copy(session);
    const entry = active(state);
    if (entry) { entry.session = copy(session); entry.settings = copy(state.settings); entry.updatedAt = new Date().toISOString(); }
  }
  function retryLevels(entry, mistakes) {
    const keys = new Set(mistakes.filter(m => Number.isInteger(m.levelIndex) && Number.isInteger(m.questionIndex)).map(m => `${m.levelIndex}:${m.questionIndex}`));
    return entry.levels.map((l, li) => ({...copy(l), questions: l.questions.filter((q, qi) => keys.has(`${li}:${qi}`)).map(copy)})).filter(l => l.questions.length);
  }
  return {create, active, migrate, activate, checkpoint, retryLevels};
});
