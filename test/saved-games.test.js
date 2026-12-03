const {test} = require('node:test');
const assert = require('node:assert/strict');
const Saved = require('../src/saved-games');
const initial = () => ({levels:[{id:'l',questions:[{id:'q',source:{deckId:'d',slideNumber:1}},{id:'q2',source:{deckId:'d',slideNumber:1}}]}],decks:[{id:'d',name:'Physics',slides:[{number:1,text:'Evidence',images:['large']}]}],settings:{reward:100},session:{score:50}});
test('migration preserves old progress and independent game snapshots',()=>{
 const s=initial();Saved.migrate(s);const first=s.games[0];assert.equal(first.session.score,50);
 s.levels[0].questions[0].id='changed';s.settings.reward=20;s.decks[0].slides[0].text='changed';
 assert.equal(first.levels[0].questions[0].id,'q');assert.equal(first.settings.reward,100);assert.equal(first.decks[0].slides[0].text,'Evidence');
 Saved.create(s);Saved.activate(s,first.id);assert.equal(s.session.score,50);assert.equal(s.levels[0].questions[0].id,'q');assert.deepEqual(first.decks[0].slides[0].images,[]);
});
test('missed questions are deduplicated by location, including timeouts, without changing source game',()=>{
 const s=initial();const entry=Saved.create(s);
 const retry=Saved.retryLevels(entry,[{levelIndex:0,questionIndex:1},{levelIndex:0,questionIndex:1,timeout:true}]);
 assert.equal(retry[0].questions.length,1);assert.equal(retry[0].questions[0].id,'q2');retry[0].questions[0].id='modified';assert.equal(entry.levels[0].questions[1].id,'q2');
 assert.deepEqual(Saved.retryLevels(entry,[{prompt:'legacy record'}]),[]);
});
