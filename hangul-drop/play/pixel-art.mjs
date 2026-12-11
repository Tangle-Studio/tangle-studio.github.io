// The small profile preserves the cap, envelope badge and hair from the approved illustration.
const courierHead = [
  '.....oooooooo......',
  '....olllbbbbto.....',
  '...ollbbbbbbbto....',
  '..olbbbyyybbtto....',
  '..obbbygybbttoo....',
  '..ottttttttttoooo..',
  '...ohhhhhhhottlto..',
  '...ohsssaaaaoooo...',
  '...ohsaaaaeaao.....',
  '....osaaaaeaaao....',
  '....osaaaaaaapao...',
  '.....osaaaaaaoo....',
  '.....oossspoo......',
  '.......oooo........',
];
const palette = {
  o:'#202439', l:'#7dacc9', b:'#466988', t:'#2c4266', h:'#503440',
  s:'#e8a279', a:'#ffd1a0', e:'#302337', p:'#b96d64',
  y:'#fff0b6', g:'#d78d48',
};
const icons = {
  길:['....o..','...og..','..ogg..','.ogg...','.ogg...','ogg....','ogg....'],
  열쇠:['.ooo...','oyyyo..','oyooy..','oyyyo..','.ooyy..','...oyy.','....oyo'],
  문:['oooooo.','oddddo.','odlddo.','odlddo.','odldyo.','oddddo.','oooooo.'],
  여기요:['ooooooo','odyyydo','oddydlo','oddydlo','oddydlo','ooooooo','.......'],
};
icons.letter=['ooooooo','oyyyyyo','ooyyyoo','oyooyyo','oyyyyyo','ooooooo','.......'];
icons.stall=['.ooooo.','oyyyyyo','ooooooo','.odddo.','.olllo.','.odddo.','.ooooo.'];
icons.lantern=['..ooo..','.oyyyo.','oyyyyyo','oyyyyyo','oyyyyyo','.oyyyo.','..ooo..'];
icons.fish=['..ooo..','.oyyyo.','oyyyyoo','oyyyyyy','oyyyyoo','.oyyyo.','..ooo..'];
icons['fish-pair']=['.oo....','oyyo.o.','oyyyyoo','.oooyyy','..oyyyo','...ooo.','.......'];
const iconPalette = {o:'#313a59',g:'#81c578',y:'#ffca54',d:'#c57a67',l:'#ea9a70'};

function pixels(ctx, sprite, colors, x, y, unit) {
  for (const [row,line] of sprite.entries()) {
    for (const [column,code] of [...line].entries()) {
      if (code==='.') continue;
      ctx.fillStyle=colors[code];
      ctx.fillRect(x+column*unit,y+row*unit,unit,unit);
    }
  }
}

function rimSilhouette(sprite) {
  return sprite.flatMap((line,row)=>Array.from(line.matchAll(/[^.]+/g),run=>({row,start:run.index,length:run[0].length})));
}

function drawRim(ctx,silhouette,x,y,unit) {
  ctx.fillStyle='#fff0b8';
  for(const {row,start,length} of silhouette) {
    ctx.fillRect(x+start*unit-1,y+row*unit-1,length*unit+2,unit+2);
  }
}

export function drawContactShadow(ctx,x,feetY,surfaceY,width) {
  const height=Math.max(0,surfaceY-feetY);
  const half=Math.max(4,Math.round(width/2-height/12));
  const left=Math.round(x)-half;
  ctx.fillStyle=height>18?'#18162b55':'#18162b83';
  ctx.fillRect(left,surfaceY+1,half*2,2);
  ctx.fillRect(left+3,surfaceY,half*2-6,4);
}

// Poses are drawn facing right. The same complete silhouette is mirrored to face left.
const runGait=[
  {arm:[-2,3,5,5],leg:[1,-5,-4,-2],rise:1},
  {arm:[-4,5,0,8],leg:[3,-8,1,-9],rise:0},
  {arm:[-8,5,-11,2],leg:[7,-7,11,-2],rise:2},
  {arm:[-9,5,-13,2],leg:[9,-5,16,-3],rise:1},
  {arm:[-6,6,-8,4],leg:[5,-6,9,-6],rise:0},
  {arm:[-3,4,3,4],leg:[-3,-7,-8,-6],rise:2},
];
const walkCycle = 34;
const walkStance = 19;
const heelContactX = 8;

function walkLeg(phase) {
  const swinging = phase >= walkStance;
  const swing = swinging ? (phase - walkStance + 1) / (walkCycle - walkStance + 1) : 0;
  const reach = swing * swing * (3 - 2 * swing);
  const lift = swinging ? Math.sin(Math.PI * swing) * (1.2 - .4 * swing) : 0;
  // Keep the planted boot fixed in world space. Lift the trailing boot before bringing it forward.
  const foot = swinging ? heelContactX - walkStance + 1 + (walkStance - 1) * reach : heelContactX - phase;
  const knee = foot * .42 + 5 * lift + (phase >= walkStance - 3 && !swinging ? 2 : 0);
  const tilt = swinging ? 0 : phase < 2 ? -1 : phase >= walkStance - 3 ? 1 : 0;
  const arm = Math.round(-foot * .45);
  return {
    leg:[Math.round(knee), -7 - Math.round(lift * 3), Math.round(foot), -2 - Math.round(lift * 6), tilt],
    arm:[Math.round(arm * .5), 4, arm, 7],
  };
}

export function sampleCourierWalk(worldX, facing) {
  const distance = Math.round(worldX) * facing;
  const phase = (distance % walkCycle + walkCycle) % walkCycle;
  const half = walkCycle / 2;
  const overSupport = Math.sin(Math.PI * (phase % half) / half) ** 2;
  return {
    phase,
    near:walkLeg(phase),
    far:walkLeg((phase + half) % walkCycle),
    rise:Math.round(2 * overSupport),
    pelvis:Math.round(overSupport),
  };
}

const idleNear={arm:[0,5,4,8],leg:[2,-5,5,-2],rise:0};
const idleFar={arm:[-1,5,1,8],leg:[-3,-5,-5,-2],rise:0};
const jumpRise=[
  {arm:[2,2,10,-3],leg:[9,-9,12,-6],rise:1},
  {arm:[-7,4,-10,0],leg:[-5,-8,-7,-4],rise:1},
];
const jumpFall=[
  {arm:[1,3,8,0],leg:[5,-5,7,-2],rise:0},
  {arm:[-9,2,-12,-2],leg:[-5,-6,-3,-3],rise:0},
];
const courierFrames=new Map();
const frameWidth=112;
const frameHeight=126;
const outlineOffsets=[[-2,0],[2,0],[0,-2],[0,2],[-1,-1],[-1,1],[1,-1],[1,1]];

function strokePixels(ctx,x0,y0,x1,y1,width,color) {
  const steps=Math.max(Math.abs(x1-x0),Math.abs(y1-y0),1);
  const radius=Math.floor(width/2);
  ctx.fillStyle=color;
  for(let step=0;step<=steps;step++){
    const x=Math.round(x0+(x1-x0)*step/steps);
    const y=Math.round(y0+(y1-y0)*step/steps);
    ctx.fillRect(x-radius,y-radius,width,width);
  }
}

function drawLeg(ctx,[knee,kneeY,foot,footY,tilt=0],rise,near,pelvis=0,compact=false) {
  const hip=(near?0:-4)+pelvis;
  const fabric=near?'#4c5066':'#35354b';
  strokePixels(ctx,hip,-12-rise,knee,kneeY,7,palette.o);
  strokePixels(ctx,knee,kneeY,foot,footY-1,6,palette.o);
  strokePixels(ctx,hip,-12-rise,knee,kneeY,4,fabric);
  strokePixels(ctx,knee,kneeY,foot,footY-1,3,fabric);
  if(near) strokePixels(ctx,knee-1,kneeY-1,foot-1,footY-2,1,'#728198');
  // Keep the heel down on contact, then raise it while the toe pushes off.
  const heelY=footY-(tilt===1 ? 2 : 0);
  const toeY=footY-(tilt===-1 ? 2 : 0);
  ctx.fillStyle=palette.o;
  ctx.fillRect(foot-3,heelY-3,4,5);
  ctx.fillRect(foot+1,toeY-3,compact?4:5,5);
  ctx.fillStyle=near?'#c97b53':'#855247';
  ctx.fillRect(foot-2,heelY-2,3,2);
  ctx.fillRect(foot+1,toeY-2,compact?3:4,2);
  ctx.fillStyle=near?'#f2aa72':'#ab7359';
  ctx.fillRect(foot,heelY-3,1,1);
  ctx.fillRect(foot+1,toeY-3,compact?2:3,1);
}

function drawArm(ctx,[elbow,elbowY,hand,handY],rise,near) {
  const shoulderX=near?-2:-5;
  const shoulder=-20-rise;
  strokePixels(ctx,shoulderX,shoulder,elbow,shoulder+elbowY,7,palette.o);
  strokePixels(ctx,elbow,shoulder+elbowY,hand,shoulder+handY,6,palette.o);
  const sleeve=near?palette.b:palette.t;
  strokePixels(ctx,shoulderX,shoulder,elbow,shoulder+elbowY,4,sleeve);
  strokePixels(ctx,elbow,shoulder+elbowY,hand,shoulder+handY,3,sleeve);
  ctx.fillStyle=near?palette.a:'#c88462';
  ctx.fillRect(hand-2,shoulder+handY-2,5,4);
}

export function drawParcel(ctx,x,y) {
  ctx.fillStyle=palette.o;
  ctx.fillRect(x,y,14,11);
  ctx.fillStyle='#e99650';
  ctx.fillRect(x+1,y+1,12,9);
  ctx.fillStyle=palette.y;
  ctx.fillRect(x+6,y+1,3,9);
  ctx.fillRect(x+3,y+5,7,3);
}

function drawSatchel(ctx,rise,carried) {
  const y=-20-rise;
  ctx.fillStyle=palette.o;
  ctx.fillRect(-19,y+1,13,13);
  if(carried==='parcel') drawParcel(ctx,-20,y-8);
  ctx.fillStyle='#b65a3e';
  ctx.fillRect(-18,y+3,11,9);
  ctx.fillStyle='#ed9661';
  ctx.fillRect(-18,y+2,11,5);
  ctx.fillStyle='#fac17f';
  ctx.fillRect(-17,y+2,8,2);
  ctx.fillStyle='#fff0d5';
  ctx.fillRect(-16,y-1,7,4);
  ctx.fillStyle='#ad674a';
  ctx.fillRect(-14,y+1,3,1);
  ctx.fillStyle='#8c483f';
  ctx.fillRect(-17,y+10,9,2);
  ctx.fillStyle='#ffcf77';
  ctx.fillRect(-14,y+6,3,2);
}

function buildCourierFrame(owner,near,far,carried,walk=null) {
  const body=owner.createElement('canvas');
  body.width=frameWidth;
  body.height=frameHeight;
  const ink=body.getContext('2d');
  ink.setTransform(2,0,0,2,52,112);
  const {rise}=walk??near;
  const pelvis=walk?.pelvis??0;
  ink.save();
  if(pelvis) ink.translate(pelvis,0);
  drawArm(ink,far.arm,rise,false);
  ink.restore();
  drawLeg(ink,far.leg,rise,false,pelvis,Boolean(walk));
  drawLeg(ink,near.leg,rise,true,pelvis,Boolean(walk));
  if(pelvis) ink.translate(pelvis,0);
  // Jacket and cross-body satchel share the torso's rise in every pose.
  ink.fillStyle=palette.o;
  ink.fillRect(-7,-28-rise,15,17);
  ink.fillRect(-8,-25-rise,17,12);
  ink.fillStyle=palette.t;
  ink.fillRect(-7,-25-rise,15,12);
  ink.fillStyle=palette.b;
  ink.fillRect(-5,-26-rise,12,10);
  ink.fillStyle=palette.l;
  ink.fillRect(-5,-26-rise,9,2);
  ink.fillRect(5,-24-rise,1,6);
  ink.fillStyle='#adbece';
  ink.fillRect(3,-20-rise,2,1);
  ink.fillRect(3,-16-rise,2,1);
  strokePixels(ink,6,-26-rise,-12,-15-rise,4,palette.o);
  strokePixels(ink,6,-26-rise,-12,-15-rise,2,'#eb9a4d');
  pixels(ink,courierHead,palette,-13,-49-rise,1.65);
  drawArm(ink,near.arm,rise,true);
  drawSatchel(ink,rise,carried);
  if(carried==='fish'){
    const handX=near.arm[2];
    const handY=-20-rise+near.arm[3];
    pixels(ink,icons.fish,iconPalette,handX+2,handY-5,1.5);
  }

  const frame=owner.createElement('canvas');
  frame.width=frameWidth;
  frame.height=frameHeight;
  const edge=frame.getContext('2d');
  for(const [x,y] of outlineOffsets) edge.drawImage(body,x,y);
  edge.globalCompositeOperation='source-in';
  edge.fillStyle='#fff9ec';
  edge.fillRect(0,0,frameWidth,frameHeight);
  edge.globalCompositeOperation='source-over';
  edge.drawImage(body,0,0);
  return frame;
}

export function drawCourier(ctx, game, time) {
  const motion=!game.grounded?(game.vy<0?'rise':'fall'):game.running?'run':game.walking?'walk':'idle';
  const carried=game.episode==='letter' && !game.won ? 'parcel'
    : game.episode==='market' && game.marketProgress>=2 ? 'fish' : '';
  const x=Math.round(game.x);
  const walk=motion==='walk'?sampleCourierWalk(time?x:0,game.facing):null;
  const step=walk ? walk.phase
    : motion==='run' ? Math.floor(time/78)%runGait.length : 0;
  const key=motion+':'+step+':'+carried;
  if(!courierFrames.has(key)){
    const [near,far]=motion==='rise'?jumpRise:motion==='fall'?jumpFall
      :motion==='idle'?[idleNear,idleFar]
      :walk?[walk.near,walk.far]
      :[runGait[step],runGait[(step+3)%runGait.length]];
    courierFrames.set(key,buildCourierFrame(ctx.canvas.ownerDocument,near,far,carried,walk));
  }
  ctx.save();
  ctx.translate(x,Math.round(game.y));
  ctx.scale(game.facing,1);
  ctx.imageSmoothingEnabled=false;
  if(game.time<game.recoverUntil && Math.floor(time/85)%2) ctx.globalAlpha=.5;
  ctx.drawImage(courierFrames.get(key),-26,-56,frameWidth/2,frameHeight/2);
  if(game.running && game.grounded && time){
    ctx.fillStyle='#fff0b5';
    ctx.fillRect(-24,-5,5,3);
    ctx.fillRect(-30,-3,4,2);
  }
  ctx.restore();
}

export function drawWordCard(ctx, ink, text, x, y, icon=text) {
  x=Math.round(x);
  y=Math.round(y);
  const width=35+text.length*16;
  const left=Math.round(x-width/2);
  ctx.fillStyle='#3c3857';
  ctx.fillRect(left,y-16,width,31);
  ctx.fillStyle='#faac62';
  ctx.fillRect(left+2,y-14,width-4,27);
  ctx.fillStyle='#fff7cc';
  ctx.fillRect(left+4,y-12,width-8,22);
  if(icon) pixels(ctx,icons[icon],iconPalette,left+7,y-7,2);
  ink.fillStyle='#242743';
  ink.textAlign='center';
  ink.font=icon?'900 17px system-ui,sans-serif':'900 22px system-ui,sans-serif';
  ink.fillText(text,icon?left+21+(width-21)/2:x,y+6,width-(icon?27:8));
}

const bird = [
  '..........ooo....',
  '.........orrr...y',
  '........orersryy.',
  '.o.....orrrrsry..',
  'orr..orrrrssro...',
  '.orrrrrrsssro....',
  '..oorsssssro.....',
  '....ooooooo......',
  '......y.y........',
];
const birdColors = {o:'#482439',r:'#df494d',s:'#ff9b55',e:'#2a2540',y:'#ffe76b'};
const birdRim=rimSilhouette(bird);

export function drawBird(ctx,{x,y},time) {
  x=Math.round(x)-18;
  y=Math.round(y)-11;
  drawRim(ctx,birdRim,x,y,2.5);
  pixels(ctx,bird,birdColors,x,y,2.5);
  const wingY=y+10+Math.round(Math.sin(time/65)*3);
  ctx.fillStyle='#bd4557';
  ctx.fillRect(x+12,wingY,9,5);
  ctx.fillRect(x+9,wingY+4,9,3);
}

export function drawCart(ctx,{x,y},time) {
  x=Math.round(x);
  y=Math.round(y);
  ctx.fillStyle='#fff0b8';
  ctx.fillRect(x-23,y-11,39,23);
  ctx.fillRect(x+14,y-8,12,6);
  ctx.fillStyle='#39263f';
  ctx.fillRect(x-22,y-9,37,20);
  ctx.fillRect(x+13,y-7,12,4);
  ctx.fillStyle='#d6544d';
  ctx.fillRect(x-19,y-6,30,11);
  ctx.fillStyle='#ffe171';
  ctx.fillRect(x-20,y-9,33,3);
  ctx.fillRect(x-16,y-4,3,6);
  ctx.fillRect(x+5,y-4,3,6);
  ctx.fillStyle='#43325d';
  ctx.fillRect(x-16,y+5,9,11);
  ctx.fillRect(x+4,y+5,9,11);
  ctx.fillStyle='#bda5ad';
  const hub=(Math.floor(time/75)%2)*2;
  ctx.fillRect(x-14+hub,y+9,3,3);
  ctx.fillRect(x+6+hub,y+9,3,3);
}
