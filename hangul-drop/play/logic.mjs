import {ground,marketWorld,marketLimit,marketEncounter,marketWord,marketStage} from './market.mjs';
import {workshop,workshopSlots,atWorkshopBench} from './workshop.mjs';
export {ground};
export const bridge = {start:755,end:905};
export const door = 1690;
export const recipient = 2260;
export const worldEnd = 2380;
export const words = [
  {text:'길', x:205, y:ground-23},
  {text:'열쇠', x:1125, y:ground-83},
  {text:'문', x:1560, y:ground-23},
  {text:'여기요', x:2080, y:ground-70},
];
export const barriers = [
  {x:355,width:50,height:33},
  {x:600,width:54,height:45},
  {x:980,width:52,height:35},
  {x:1370,width:58,height:55},
  {x:1845,width:54,height:38},
  {x:2030,width:62,height:51},
];
export const stamps = [
  {x:287,y:ground-27},{x:379,y:ground-64},{x:625,y:ground-75},
  {x:830,y:ground-26},{x:1005,y:ground-65},{x:1400,y:ground-86},
  {x:1872,y:ground-76},{x:2190,y:ground-26},
  {x:244,y:ground-108},{x:543,y:ground-131},
  {x:1191,y:ground-158},{x:2154,y:ground-147},
];
const terraces = [
  {x:124,width:66,height:43}, {x:190,width:83,height:82},
  {x:505,width:67,height:105}, {x:1040,width:61,height:71},
  {x:1147,width:89,height:132}, {x:2107,width:83,height:121},
];
const birds = [{x:495,range:35,rate:2.4},{x:1270,range:43,rate:2.1},{x:1956,range:26,rate:2.7}];
const gravity = 1120;
const jumpSpeed = 520;

const letterWorld={end:worldEnd,words,barriers,terraces,stamps,hazards:birds,checkpoints:[65,425,bridge.end+27,door+105]};

export function worldFor(game) {
  if(game.episode==='workshop') return workshop.world;
  return game.episode==='market' ? marketWorld : letterWorld;
}

export function newGame(episode='letter') {
  return {
    episode,marketProgress:0,workshopSlots:new Set(),plaque:null,x:65,y:ground,vy:0,grounded:true,facing:1,bag:new Set(),stamps:new Set(),
    bridgeOpen:false,doorOpen:false,won:false,walking:false,running:false,time:0,recoverUntil:0,
    checkpoint:65,jumpUntil:-1,coyoteUntil:-1,
  };
}

export function hazardPositions(time,hazards=birds) {
  return hazards.map(({x,range,rate,kind='bird'})=>({
    x:x+Math.sin(time*rate)*range,
    y:kind==='cart'?ground-18:ground-31-Math.sin(time*rate*2)*5,
    kind,
  }));
}

export function birdPositions(time) {
  return hazardPositions(time).map(({x,y})=>({x,y}));
}

function startJump(game) {
  game.vy=-jumpSpeed;
  game.grounded=false;
  game.jumpUntil=-1;
  game.coyoteUntil=-1;
}

export function jump(game) {
  if (game.won) return false;
  if (game.grounded || game.time<=game.coyoteUntil) {
    startJump(game);
    return true;
  }
  game.jumpUntil=game.time+.13;
  return false;
}

export function releaseJump(game) {
  if (game.vy < -295) game.vy=-295;
}

function touchesSurface(surface,x) {
  return x+12>surface.x && x-12<surface.x+surface.width;
}

export function surfaceBelow(world,x,y) {
  let floor=ground;
  for(const surface of [...world.barriers,...world.terraces]) {
    const top=ground-surface.height;
    if(y<=top+0.1 && touchesSurface(surface,x)) floor=Math.min(floor,top);
  }
  return floor;
}

export function move(game, direction, dt, sprint=false) {
  if (game.won) return [];
  game.time += dt;
  const world=worldFor(game);
  const letterLimit=game.doorOpen ? recipient+12 : game.bridgeOpen ? door-18 : bridge.start-16;
  const limits={letter:letterLimit,workshop:workshop.bench-18};
  const limit=game.episode==='market'?marketLimit(game):limits[game.episode];
  const speed = sprint ? 328 : 205;
  const nextX = Math.max(20, Math.min(limit,game.x+direction*speed*dt));
  const blocked = world.barriers.some(barrier => (
    touchesSurface(barrier,nextX) && game.y>ground-barrier.height+0.1
  ));
  game.walking = Boolean(direction && nextX!==game.x && !blocked);
  game.running = game.walking && sprint;
  if (!blocked) game.x = nextX;
  if (direction) game.facing = direction;
  const oldY = game.y;
  const wasGrounded=game.grounded;
  game.vy += gravity*dt;
  game.y += game.vy*dt;
  // Overhead ledges only catch the courier on the way down.
  const floor=game.vy>=0?surfaceBelow(world,game.x,oldY):ground;
  game.grounded = game.y>=floor;
  if (game.grounded) {
    game.y=floor;
    game.vy=0;
  }
  const events = [];
  if (wasGrounded && !game.grounded) game.coyoteUntil=game.time+.085;
  if (game.grounded && game.time<=game.jumpUntil) {
    startJump(game);
    events.push({type:'jump'});
  }
  for(const point of world.checkpoints) {
    if(game.x>=point) game.checkpoint=Math.max(game.checkpoint,point);
  }
  for (const word of world.words) {
    if (!game.bag.has(word.text) && Math.abs(game.x-word.x)<30 && Math.abs(game.y-21-word.y)<26) {
      game.bag.add(word.text);
      events.push({type:'word',text:word.text});
    }
  }
  for (const [id,stamp] of world.stamps.entries()) {
    if (!game.stamps.has(id) && Math.abs(game.x-stamp.x)<20 && Math.abs(game.y-23-stamp.y)<23) {
      game.stamps.add(id);
      events.push({type:'stamp'});
    }
  }
  const caught = game.time>=game.recoverUntil && hazardPositions(game.time,world.hazards).find(bird => (
    Math.abs(game.x-bird.x)<23 && Math.abs(game.y-21-bird.y)<22
  ));
  if (caught) {
    game.x=game.checkpoint;
    game.y=ground;
    game.vy=0;
    game.grounded=true;
    game.recoverUntil=game.time+1;
    events.push(caught.kind==='cart'?{type:'bump',kind:'cart'}:{type:'bump'});
  }
  return events;
}

export function location(game) {
  if(game.episode==='workshop') return atWorkshopBench(game)?'workshop-bench':'alley';
  if(game.episode==='market') return marketEncounter(game)?.id||'alley';
  if (game.doorOpen && game.x>=recipient-88) return 'delivery';
  if (game.doorOpen) return 'alley';
  if (game.x>=door-112) return 'door';
  if (!game.bridgeOpen && game.x>=bridge.start-94) return 'bridge';
  return 'alley';
}

const letterCardSpots = {
  bridge:{x:bridge.start-34,y:170,words:['길']},
  door:{x:door+25,y:123,words:['문','열쇠']},
  delivery:{x:recipient,y:154,words:['여기요']},
};

export function cardSpot(game) {
  if(game.won) return null;
  const spot=location(game);
  if(spot==='alley') return null;
  if(game.episode==='market') {
    const {gate,answer,alternative}=marketEncounter(game);
    return {x:gate-34,y:137,ready:game.bag.has(answer)||game.bag.has(alternative)};
  }
  if(spot==='workshop-bench') {
    if(game.plaque) return null;
    return {x:workshop.bench-50,y:120,ready:workshopSlots.some(slot=>game.bag.has(slot.tile) && !game.workshopSlots.has(slot.id))};
  }
  const {x,y,words}=letterCardSpots[spot];
  return {x,y,ready:words.some(word=>game.bag.has(word))};
}

export function useWord(game, word) {
  if (game.won || !game.bag.has(word)) return 'unavailable';
  if(game.episode==='market') return marketWord(game,word);
  const spot=location(game);
  if (spot==='alley') return 'far';
  if (spot==='delivery') {
    if (word!=='여기요') return 'wrong-delivery';
    game.won=true;
    game.walking=false;
    return 'delivered';
  }
  if (spot==='bridge' && word==='길') {
    game.bridgeOpen=true;
    return 'bridged';
  }
  if (spot==='door' && word==='열쇠') {
    game.doorOpen=true;
    return 'opened';
  }
  if (spot==='door' && word==='문') return 'identified-door';
  return spot==='door' ? 'wrong-door' : 'wrong-bridge';
}

export function chapter(game) {
  if(game.episode==='workshop') return workshop.id;
  if(game.episode==='market') return marketStage(game).id;
  if (game.x>=door+45) return 'hills';
  if (game.x>=bridge.start) return 'river';
  return 'alley';
}
