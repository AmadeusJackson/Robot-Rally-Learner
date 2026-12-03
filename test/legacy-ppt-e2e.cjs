const {test}=require('node:test');
const assert=require('node:assert/strict');
const {_electron:electron}=require('playwright');
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const fixture=require('./fixtures/deck.cjs');
test('native picker imports real PPT and PPTX together and saves a mixed study game',{timeout:60000},async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'rally-legacy-e2e-'));let app;
 try {
  const files=[path.join(__dirname,'fixtures/legacy-physics.ppt'),fixture(path.join(dir,'Modern.pptx'))];
  app=await electron.launch({...process.env.RALLY_TEST_EXECUTABLE?{executablePath:process.env.RALLY_TEST_EXECUTABLE,args:[]}:{args:[path.resolve(__dirname,'..')]},env:{...process.env,ROBOT_RALLY_USER_DATA:path.join(dir,'profile')}});
  const page=await app.firstWindow();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.waitForFunction(()=>typeof state!=='undefined' && !document.querySelector('#home').hidden);
  await app.evaluate(({dialog},files)=>{dialog.showOpenDialog=async(_win,options)=>{if(!options.filters[0].extensions.includes('ppt')) throw Error('PPT missing from chooser');return {canceled:false,filePaths:files};};},files);
  await page.locator('#home-import').click();
  await page.waitForFunction(()=>state.decks.length===2);
  const slides=await page.evaluate(()=>state.decks.find(d=>d.name.endsWith('.ppt')).slides);
  assert.equal(slides.length,4);assert.match(slides[1].notes,/Notes for slide 2/);
  await page.locator('[data-page="configure"]').click();
  await page.locator('[data-setting="levelCount"]').fill('1');await page.locator('[data-setting="questionsPerLevel"]').fill('4');
  await page.locator('[data-setting="distractors"]').fill('1');await page.locator('#mode').selectOption('offline');await page.locator('#generate').click();
  await page.waitForFunction(()=>!busy && state.games.length===1);
  assert.equal(await page.evaluate(()=>new Set(state.levels.flatMap(l=>l.questions.map(q=>q.source.deckId))).size),2);
  await page.locator('#approved').check();await page.locator('#play').click();await page.locator('#game').waitFor({state:'visible'});
  assert.deepEqual(errors,[]);
 } finally {if(app)await app.close();await fs.rm(dir,{recursive:true,force:true});}
});
