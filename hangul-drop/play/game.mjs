import {composeBlock} from './hangul.mjs';
import {worldFor,surfaceBelow,hazardPositions,newGame,jump,releaseJump,move,location,cardSpot,useWord,chapter} from './logic.mjs';

import {drawCourier,drawWordCard,drawBird,drawCart,drawContactShadow} from './pixel-art.mjs';
import {createSound} from './sound.mjs';
import {chapters,prompts,episodes,letterCards} from './story.mjs';
import {marketStages,marketStage,marketEncounter,marketObjective} from './market.mjs';
import {setupTutorial} from './tutorial.mjs';
import {workshop,workshopSlots,placeWorkshopTile,claimWorkshopPlaque} from './workshop.mjs';
import {backdrop,town,marketTown,workshopTown,drawObstacle,drawTerrace} from './scenery.mjs';

const sound=createSound(window.AudioContext || window.webkitAudioContext);
const soundButton=document.querySelector('#sound');
soundButton.addEventListener('click',async () => {
  const enabled=await sound.toggle();
  soundButton.setAttribute('aria-pressed',String(enabled));
  soundButton.textContent=enabled?'소리 끄기':'소리 켜기';
});
function playJump(game) {
  if (jump(game)) sound.play('jump');
}

const canvas = document.querySelector('#world');
const ctx = canvas.getContext('2d');
const labelCanvas=document.querySelector('#world-labels');
const labelCtx=labelCanvas.getContext('2d');
const bag=document.querySelector('#bag');
const cardGuide=document.querySelector('#card-guide');
let wordButtons=[];
let visibleCards=[];
const message = document.querySelector('#message');
const hint = document.querySelector('#hint');
const meanings = document.querySelector('#meanings');
const ending = document.querySelector('#ending');
const objective = document.querySelector('#objective');
const originalMessage = message.textContent;
const stampCount = document.querySelector('#stamp-count');
const sprintButton = document.querySelector('#sprint');
const endingDetail = document.querySelector('#ending-detail');
const endingPlace=document.querySelector('#ending-place');
const endingTitle=document.querySelector('#ending-title');
const endingStory=document.querySelector('#ending-story');
const switchEpisode=document.querySelector('#switch-episode');
const mission=document.querySelector('#mission');
const intro=document.querySelector('#intro');
const tutorial=setupTutorial(()=>start('letter'));
const workbench=document.querySelector('#workbench');
const benchInstruction=document.querySelector('#bench-instruction');
const claimPlaque=document.querySelector('#claim-plaque');
const plaqueResult=document.querySelector('#plaque-result');
let selectedTile=null;
const movementButtons=[...document.querySelectorAll('[data-move]')];
const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
let started=false;
let currentChapter='alley';
let camera=0;
const keys = new Set();
const pointers = new Map();
let game = newGame();
let size;
let last;
let currentLocation = 'alley';
let sprintEnabled = false;
let nextStep=0;
let pickupFlash=null;

function announce(text) {message.textContent = text;}
function reset(episode) {
  game = newGame(episode);
  camera=0;
  currentChapter=chapter(game);
  sound.setScene(started?currentChapter:null);
  updateMission();
  keys.clear();
  pointers.clear();
  syncControls();
  currentLocation = 'alley';
  selectedTile=null;
  updateWorkshop();
  sprintEnabled = false;
  sprintButton.setAttribute('aria-pressed','false');
  updateStamps();
  nextStep=0;
  pickupFlash=null;
  ending.hidden = true;
  objective.textContent = scene().task;
  setCards();
  if(game.episode==='workshop'){
    announce('표지판이 망가졌어요! · The sign is broken!');
  }else{
    announce(game.episode==='market'?originalMessage.replace('1–4','1–2'):originalMessage);
  }
}
function updateStamps() {
  stampCount.textContent = game.stamps.size+' / '+worldFor(game).stamps.length;
}
function scene() {
  if(game.episode==='workshop') return workshop;
  return game.episode==='market' ? marketStage(game) : chapters[currentChapter];
}
function updateMission() {
  const stage=scene();
  const number=game.episode==='workshop'?7
    : game.episode==='market'?marketStages.indexOf(stage)+4
    : Object.keys(chapters).indexOf(currentChapter)+1;
  mission.textContent=number+'. '+stage.title;
  canvas.setAttribute('aria-label',stage.title+'. '+stage.task);
}
const cardBadges={stall:'▤',lantern:'✦',fish:'◆','fish-pair':'◆◆',letter:'✉'};
function setCards() {
  visibleCards=game.episode==='workshop'?workshop.world.words
    :game.episode==='market'?marketStage(game).cards:letterCards;
  wordButtons=visibleCards.map(({text,icon})=>{
    const button=document.createElement('button');
    button.dataset.word=text;
    button.disabled=!game.bag.has(text);
    if(icon){
      const badge=document.createElement('span');
      badge.className='word-icon';
      badge.setAttribute('aria-hidden','true');
      badge.textContent=cardBadges[icon]||icon;
      button.append(badge);
    }
    if(game.episode==='workshop'){
      button.dataset.workshop='';
      button.setAttribute('aria-pressed','false');
    }
    button.append(text);
    button.addEventListener('click',()=>applyWord(text));
    return button;
  });
  bag.replaceChildren(...wordButtons);
  const hints=visibleCards.map(({text,meaning})=>{
    const item=document.createElement('span');
    const bold=document.createElement('b');
    bold.textContent=text;
    item.append(bold,' '+meaning);
    return item;
  });
  meanings.replaceChildren(...hints);
}
function updateCardGuide(spot) {
  const state=spot ? (spot.ready?'use':'collect') : '';
  if(bag.dataset.cardAction===state) return;
  bag.dataset.cardAction=state;
  cardGuide.hidden=!state;
  cardGuide.textContent=state==='use'?'↓ 아래 카드를 눌러요 · Use a card below'
    :state==='collect'?'← 필요한 카드를 먼저 주워요 · Collect a card first':'';
}

const responses = {
  far:'쓸 곳에 가까이 가요. · Get closer to use a card.',
  'wrong-bridge':'건너갈 곳이 필요해요. · Look for a path.',
  'wrong-door':'문을 여는 물건은? · What opens a door?',
  'identified-door':'맞아요, 문이에요. 이제 열어 볼까요? · That’s the door. How can you open it?',
  'wrong-delivery':'택배를 건네는 말은? · What do you say when you hand it over?',
};

const slotButtons=workshopSlots.map(slot=>{
  const button=document.createElement('button');
  const glyph=document.createElement('strong');
  glyph.className='workshop-glyph';
  const label=document.createElement('span');
  label.textContent=slot.label+' · '+slot.english;
  button.append(glyph,label);
  button.addEventListener('click',()=>placeTile(slot.id));
  return {slot,button,glyph};
});
document.querySelector('#workshop-slots').replaceChildren(...slotButtons.map(({button})=>button));

function updateWorkshop(instruction) {
  const isOpen=currentLocation==='workshop-bench' && !game.won;
  workbench.hidden=!isOpen;
  if(!isOpen) return;
  benchInstruction.textContent=instruction
    || (game.plaque?'문이 완성됐어요! · 문 is ready!':'카드를 고르고 칸을 눌러요. · Pick a tile, then a slot.');
  for(const {slot,button,glyph} of slotButtons){
    const placed=game.workshopSlots.has(slot.id);
    button.disabled=placed;
    button.dataset.filled=String(placed);
    glyph.textContent=placed?slot.tile:'□';
  }
  for(const button of wordButtons){
    const tile=button.dataset.word;
    const slot=workshopSlots.find(candidate=>candidate.tile===tile);
    button.disabled=!game.bag.has(tile)||game.workshopSlots.has(slot.id);
    button.setAttribute('aria-pressed',String(tile===selectedTile));
  }
  claimPlaque.hidden=!game.plaque;
  plaqueResult.textContent=game.plaque||'';
}

function placeTile(slotId) {
  if(!selectedTile){
    updateWorkshop('먼저 자모를 골라요. · Pick a tile first.');
    return;
  }
  const outcome=placeWorkshopTile(game,slotId,selectedTile);
  if(outcome==='workshop-retry'){
    updateWorkshop('이 자리는 아니에요. 다른 칸을 골라요. · Try a different slot.');
    return;
  }
  if(outcome==='unavailable') return;
  selectedTile=null;
  sound.play('carve');
  const needsFinal=game.workshopSlots.size===2 && !game.workshopSlots.has('final');
  if(needsFinal) updateWorkshop('“받침 하나 추가요!” · Add a final consonant!');
  else updateWorkshop(outcome==='workshop-placed'?'잘 맞았어요! · That fits!':undefined);
  if(game.plaque) claimPlaque.focus({preventScroll:true});
  else wordButtons.find(button=>!button.disabled)?.focus({preventScroll:true});
}

claimPlaque.addEventListener('click',()=>{
  if(claimWorkshopPlaque(game)) finish('문 글자 패를 받았어요! · You got the 문 tile!');
});

function finish(message) {
  const details=episodes[game.episode];
  sound.setScene(null);
  sound.play('delivered');
  announce(message);
  endingPlace.textContent=details.endingPlace;
  endingTitle.textContent=details.endingTitle;
  endingStory.textContent=details.endingStory;
  endingDetail.textContent=details.endingDetail+' · 우표 '+game.stamps.size+' / '+worldFor(game).stamps.length;
  switchEpisode.textContent=details.nextLabel;
  updateWorkshop();
  ending.hidden=false;
  movementButtons.forEach(button=>{button.disabled=true;});
  sprintButton.disabled=true;
  switchEpisode.focus({preventScroll:true});
}

function applyWord(word) {
  if(!started || game.won) return;
  if(game.episode==='workshop'){
    if(currentLocation!=='workshop-bench'){
      announce('작업대로 가요. · Take the tiles to the workbench.');
      return;
    }
    const button=wordButtons.find(item=>item.dataset.word===word);
    if(!button || button.disabled) return;
    selectedTile=word;
    updateWorkshop('‘'+word+'’을 놓을 칸을 골라요. · Choose where '+word+' goes.');
    slotButtons.find(({button:slotButton})=>!slotButton.disabled)?.button.focus({preventScroll:true});
    return;
  }
  const encounter=game.episode==='market'?marketEncounter(game):null;
  const outcome=useWord(game,word);
  if(responses[outcome]) announce(responses[outcome]);
  if(outcome==='bridged') {
    sound.play('bridge');
    announce('길이 생겼어요! · The path is open!');
  }
  if(outcome==='opened') {
    sound.play('gate');
    announce('문이 열렸어요! · The gate is open!');
  }
  if(outcome==='market-retry') {
    objective.textContent=encounter.feedback;
    announce(encounter.feedback);
  }
  if(outcome==='market-advanced') {
    sound.play(encounter.effect);
    objective.textContent=encounter.success;
    announce(encounter.success);
  }
  if(outcome==='market-finished') {
    finish(word===encounter.alternative?'“여기요!” “고마워요!” · Here you go! Thank you!':encounter.success);
  }
  if(outcome==='delivered') finish('여기요! · Here you go!');
}

function start(episode) {
  started=true;
  tutorial.dismiss();
  intro.hidden=true;
  movementButtons.forEach(button=>{button.disabled=false;});
  sprintButton.disabled=false;
  reset(episode);
  sound.play('start');
  document.querySelector('[data-move=right]').focus({preventScroll:true});
}

const buildFirstLetter = intro.querySelector('#build-first-letter');
const playFromIntro = intro.querySelector('#start');
const introLabel = intro.querySelector('#intro-stamp');
const portraitSticker = intro.querySelector('#portrait-sticker');
const introTiles = [...intro.querySelectorAll('[data-intro-tile]')];
intro.querySelector('#first-letter').addEventListener('click',()=>{
  intro.querySelector('#meet-san').hidden = true;
  buildFirstLetter.hidden = false;
  buildFirstLetter.querySelector('h2').focus();
});
for (const tile of introTiles) {
  tile.addEventListener('click',()=>{
    tile.setAttribute('aria-pressed','true');
    if (!introTiles.every(button=>button.getAttribute('aria-pressed')==='true')) return;
    const letter = composeBlock(...introTiles.map(button=>button.dataset.introTile));
    introLabel.value = letter;
    introLabel.parentElement.dataset.ready = 'true';
    portraitSticker.textContent = letter;
    intro.querySelector('#intro-result').hidden = false;
    playFromIntro.firstChild.textContent = '산이와 출발 ';
    playFromIntro.classList.add('prologue-primary');
  });
}
playFromIntro.addEventListener('click',()=>start('letter'));
document.querySelector('#start-market').addEventListener('click',()=>start('market'));
document.querySelector('#start-workshop').addEventListener('click',()=>start('workshop'));
switchEpisode.addEventListener('click',()=>start(episodes[game.episode].next));
sprintButton.addEventListener('click',() => {
  sprintEnabled = !sprintEnabled;
  sprintButton.setAttribute('aria-pressed',String(sprintEnabled));
});
document.querySelector('#restart').addEventListener('click',()=>start(game.episode));
document.querySelector('#again').addEventListener('click',()=>start(game.episode));
hint.addEventListener('click',() => {
  meanings.hidden = !meanings.hidden;
  hint.setAttribute('aria-expanded',String(!meanings.hidden));
});

const keyMoves = {ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'jump',KeyW:'jump',Space:'jump'};
function held(action) {return keys.has(action) || [...pointers.values()].includes(action);}
function syncControls() {
  movementButtons.forEach(button => {
    button.dataset.active = String(held(button.dataset.move));
  });
}
window.addEventListener('keydown',event => {
  if (!started || game.won) return;
  if (event.code === 'Space' && event.target instanceof HTMLButtonElement && event.target.dataset.move === undefined) return;
  const action = keyMoves[event.code];
  if (event.code==='ShiftLeft' || event.code==='ShiftRight') keys.add(event.code);
  if (action) {
    event.preventDefault();
    if (action === 'jump' && !event.repeat) playJump(game);
    keys.add(action);
    syncControls();
  }
  if (/^Digit[1234]$/.test(event.code) && !event.repeat) {
    const selected=visibleCards[Number(event.code.at(-1))-1];
    if(selected) applyWord(selected.text);
  }
});
window.addEventListener('keyup',event => {
  const action=keyMoves[event.code];
  keys.delete(action);
  if(action==='jump' && !held('jump')) releaseJump(game);
  keys.delete(event.code);
  syncControls();
});
window.addEventListener('blur',() => {keys.clear(); pointers.clear(); syncControls();});
for (const button of movementButtons) {
  const action = button.dataset.move;
  button.addEventListener('pointerdown',event => {
    if (!started || game.won || event.button !== 0) return;
    button.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId,action);
    if (action === 'jump') playJump(game);
    syncControls();
  });
  for (const type of ['pointerup','pointercancel','lostpointercapture']) {
    button.addEventListener(type,event => {
      if(pointers.delete(event.pointerId) && action==='jump' && !held('jump')) releaseJump(game);
      syncControls();
    });
  }
  if (action === 'jump') button.addEventListener('click',event => {if (started && !game.won && event.detail === 0) playJump(game);});
}

function resize() {
  const box = canvas.getBoundingClientRect();
  const pixelRows=Math.min(720, Math.max(480, Math.round(box.height*(window.devicePixelRatio||1))));
  const pixelDensity=pixelRows/(box.height||300);
  const textDensity=Math.min(window.devicePixelRatio||1,3);
  canvas.width=Math.round(box.width*pixelDensity);
  canvas.height=Math.round(box.height*pixelDensity);
  labelCanvas.width=Math.round(box.width*textDensity);
  labelCanvas.height=Math.round(box.height*textDensity);
  size={width:box.width,pixelDensity,textDensity,scale:box.height/300};
}
new ResizeObserver(resize).observe(canvas);
resize();

function rect(x,y,w,h,color) {ctx.fillStyle = color; ctx.fillRect(x,y,w,h);}
function drawCardMarker(x,y,clock,ready) {
  const top=Math.round(y+Math.sin(clock/220)*3);
  rect(x-13,top,26,22,'#30243d');
  rect(x-8,top+22,16,4,'#30243d');
  rect(x-4,top+26,8,4,'#30243d');
  rect(x-10,top+3,20,16,ready?'#ffe178':'#fff4ce');
  rect(x-5,top+19,10,4,ready?'#ffe178':'#fff4ce');
  rect(x-5,top+5,10,12,'#30243d');
  rect(x-3,top+7,6,8,'#fff8de');
  rect(x-2,top+9,4,2,'#a5583a');
}
function draw(time,dt,spot) {
  const {width,scale,pixelDensity,textDensity}=size;
  if (!width || !scale) return;
  const view=width/scale;
  const world=worldFor(game);
  const target=Math.max(0,Math.min(Math.max(0,world.end-view), game.x-view*(game.facing>0?.38:.54)));
  if(reducedMotion.matches || Math.abs(target-camera)>220) camera=target;
  else camera+=(target-camera)*Math.min(1,dt*9);
  const clock=reducedMotion.matches?0:time;
  const cameraX=Math.round(camera);
  labelCtx.setTransform(1,0,0,1,0,0);
  labelCtx.clearRect(0,0,labelCanvas.width,labelCanvas.height);
  const textScale=textDensity*scale;
  labelCtx.setTransform(textScale,0,0,textScale,-cameraX*textScale,0);
  ctx.setTransform(pixelDensity*scale,0,0,pixelDensity*scale,0,0);
  backdrop(ctx,view,camera,currentChapter,clock);
  ctx.save();
  ctx.translate(-cameraX,0);
  if(game.episode==='market') marketTown(ctx,labelCtx,game,clock,cameraX,view);
  else if(game.episode==='workshop') workshopTown(ctx,labelCtx,game,clock,cameraX,view);
  else town(ctx,labelCtx,game,clock,cameraX,view);
  for(const terrace of world.terraces) {
    if(terrace.x+terrace.width<cameraX || terrace.x>cameraX+view) continue;
    const material=game.episode==='letter'?'grass':game.episode==='workshop'?'wood'
      :terrace.x>=marketStages[2].start?'night':'market';
    drawTerrace(ctx,terrace,material);
  }
  world.barriers.forEach((barrier,i)=>drawObstacle(ctx,barrier,i,started && game.x>=barrier.x-120 && game.x<barrier.x,clock));
  for(const [id,stamp] of world.stamps.entries()){
    if(game.stamps.has(id)) continue;
    const y=Math.round(stamp.y+Math.sin(clock/150+id)*3);
    rect(stamp.x-7,y-6,14,12,'#775477');
    rect(stamp.x-5,y-4,10,8,'#f7b54e');
    rect(stamp.x-1,y-3,2,6,'#fff6b0');
    rect(stamp.x-3,y-1,6,2,'#fff6b0');
  }
  const hazards=hazardPositions(game.time,world.hazards).filter(({x})=>x>=cameraX-28 && x<=cameraX+view+28);
  for(const hazard of hazards){
    const feet=hazard.y+(hazard.kind==='cart'?16:11);
    drawContactShadow(ctx,hazard.x,feet,surfaceBelow(world,hazard.x,feet),hazard.kind==='cart'?42:30);
  }
  drawContactShadow(ctx,game.x,game.y,surfaceBelow(world,game.x,game.y),28);
  for(const hazard of hazards){
    if(hazard.kind==='cart') drawCart(ctx,hazard,clock);
    else drawBird(ctx,hazard,clock);
  }
  for(const word of world.words){
    if(game.bag.has(word.text)) continue;
    const y=word.y+Math.sin(clock/245+word.x)*3;
    drawWordCard(ctx,labelCtx,word.text,word.x,y,word.icon);
  }
  drawCourier(ctx,game,clock);
  if(pickupFlash && !reducedMotion.matches){
    const age=(time-pickupFlash.time)/270;
    if(age>=1) pickupFlash=null;
    else for(const [dx,dy] of [[-15,-10],[14,-15],[-8,-25],[4,-29]]){
      const x=Math.round(pickupFlash.x+dx*(.5+age));
      const y=Math.round(pickupFlash.y+dy*age);
      rect(x-2,y,5,1,'#fff2a7');
      rect(x,y-2,1,5,'#fff2a7');
    }
  }
  if(spot) {
    const x=Math.round(Math.max(cameraX+18,Math.min(cameraX+view-18,spot.x)));
    drawCardMarker(x,spot.y,clock,spot.ready);
  }
  ctx.restore();
}

function frame(time) {
  const dt = last === undefined ? 0 : Math.min((time-last)/1000,0.025);
  last = time;
  const direction = Number(held('right'))-Number(held('left'));
  const sprint = sprintEnabled || keys.has('ShiftLeft') || keys.has('ShiftRight');
  for (const event of started ? move(game,direction,dt,sprint) : []) {
    if (event.type==='jump') sound.play('jump');
    if (event.type==='word') {
      sound.play('word');
      pickupFlash={x:game.x,y:game.y-28,time};
      const button=wordButtons.find(button=>button.dataset.word===event.text);
      if(button) button.disabled=false;
      if(marketEncounter(game)) objective.textContent=marketObjective(game);
      announce('‘'+event.text+'’ 카드를 모았어요. · Word collected.');
    }
    if (event.type==='stamp') {sound.play('stamp');updateStamps();}
    if (event.type==='bump') {
      sound.play(event.kind==='cart'?'cart':'bump');
      announce(event.kind==='cart'?'손수레를 뛰어넘어요! · Jump over the handcart!':'새를 뛰어넘어요! · Jump over the bird!');
    }
  }
  if (game.grounded && game.walking && time>=nextStep) {
    sound.play('step');
    nextStep=time+(game.running?105:175);
  }
  if (started && !game.won) {
    const nextChapter=chapter(game);
    const nextLocation=location(game);
    if(nextChapter!==currentChapter || nextLocation!==currentLocation){
      if(nextChapter!==currentChapter){
        currentChapter=nextChapter;
        updateMission();
        sound.setScene(currentChapter);
        if(game.episode==='market') setCards();
        announce(scene().short||scene().task);
      }
      currentLocation=nextLocation;
      if(currentLocation==='bridge') announce(chapters.alley.short);
      if(game.episode==='workshop'){
        selectedTile=null;
        updateWorkshop();
      }
      objective.textContent=currentLocation==='workshop-bench'?workshop.prompt
        :game.episode==='market'?marketObjective(game)
        :prompts[currentLocation] || scene().task;
    }
    if(game.episode==='letter' && currentLocation==='alley'){
      const [firstObstacle,secondObstacle]=worldFor(game).barriers;
      const first=firstObstacle.x;
      const second=secondObstacle.x;
      if(game.x>=first-85 && game.x<first) objective.textContent='상자 위로 점프! · Jump over the crate!';
      else if(game.x>=second-75 && game.x<second) objective.textContent='점프를 길게 눌러요 · Hold jump to go higher.';
      else if(objective.textContent!==chapters[currentChapter].task) objective.textContent=chapters[currentChapter].task;
    }
  }
  const spot=started && !selectedTile?cardSpot(game):null;
  updateCardGuide(spot);
  draw(time,dt,spot);
  requestAnimationFrame(frame);
}
setCards();
updateStamps();
requestAnimationFrame(frame);
