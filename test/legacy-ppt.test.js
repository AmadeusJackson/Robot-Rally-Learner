const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const {readPresentation, parseLegacyPpt} = require('../src/extraction');
const {generateOffline,validateLevels} = require('../src/content');
const fixture=path.join(__dirname,'fixtures/legacy-physics.ppt');
test('binary PPT imports ordered slides and notes without conversion software, and generates grounded questions',async()=>{
 const slides=await readPresentation(fixture);
 assert.equal(slides.length,4);assert.equal(slides[0].text,'Physics foundations');assert.equal(slides[0].isTitleSlide,true);
 assert.equal(slides[1].text,'Energy is the capacity to do work.');assert.equal(slides[2].text,'Velocity is the rate of change of position.');assert.equal(slides[3].text,'Force is a push or pull on an object.');
 assert.match(slides[1].notes,/Notes for slide 2/);
 const decks=[{id:'legacy',name:'Physics.ppt',slides}];const levels=generateOffline(decks,{levelCount:1,questionsPerLevel:2,distractors:1});
 assert.equal(validateLevels(levels,decks).valid,true);assert.ok(levels[0].questions.every(q=>q.source.slideNumber>1));
});
test('legacy reader rejects fake or truncated files instead of silently importing garbage',async()=>{
 await assert.rejects(parseLegacyPpt(Buffer.from('not a presentation')),/not a PowerPoint/);
 const bytes=await fs.readFile(fixture);await assert.rejects(parseLegacyPpt(bytes.subarray(0,64)),/Could not read/);
});
