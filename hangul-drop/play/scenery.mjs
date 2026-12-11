import {ground,bridge,door,recipient,worldEnd} from './logic.mjs';
import {marketStages,marketWorld} from './market.mjs';
import {workshop} from './workshop.mjs';
import {drawParcel} from './pixel-art.mjs';

function box(ctx,x,y,w,h,color) {
  ctx.fillStyle=color;
  ctx.fillRect(Math.round(x),Math.round(y),w,h);
}

const sky = {
  alley:{air:['#2165ad','#318cc9','#58b7d6','#8ddbcf','#e5efab'], ridges:['#7eaab7','#438e9d','#217070'], light:'#ffe49a'},
  river:{air:['#16579e','#287ebd','#47aace','#77d3cd','#d0eba6'], ridges:['#669fb6','#3d809f','#206d7b'], light:'#ffeda5'},
  hills:{air:['#3f4589','#6068a7','#a383c1','#d39ec5','#ffc5a0'], ridges:['#9d79ae','#685d94','#484b7c'], light:'#ffd590'},
  'market-gate':{air:['#295fb0','#2c83bf','#54aecf','#83d0cb','#ffe2a2'], ridges:['#849db0','#4d8596','#2c7179'], light:'#ffdf83'},
  'fish-stall':{air:['#5a56a4','#7775b9','#b694ca','#e0adc3','#fed39b'], ridges:['#a08fa8','#7b759b','#535879'], light:'#ffce83'},
  'lantern-yard':{air:['#1d2455','#292e6c','#3d427d','#605084','#966f9a'], ridges:['#655981','#49496e','#33395e'], light:'#fff2b0',night:true},
  workshop:{air:['#2b5f9b','#3d80b1','#66a7c1','#9fc3cb','#f3d8a2'], ridges:['#7ea6ac','#597f90','#3a6171'], light:'#ffe0a0'},
};
const windows = ['#ffdf83','#ffe9af','#ffbd78'];
const peaks = [42,106,68,129,82,112,51,91,62,125,74,96];
const roofs = [
  ['#203956','#335b7a','#51859a'], ['#49344f','#844c66','#b56e74'],
  ['#244950','#31686b','#5e938b'], ['#443c60','#66557b','#96809b'],
];
const walls = [
  ['#e9c898','#bc9477','#876852'], ['#e8d2a8','#bc9d7d','#896b56'],
  ['#e1cca0','#b5a27e','#7a7558'], ['#e7bda2','#b68d83','#906c73'],
];
const alleyRoofs=['#455b72','#536a6a','#626471'];
const alleyPostOffice=typeof Image==='undefined'?null:new Image();
if(alleyPostOffice) alleyPostOffice.src=new URL('./assets/wind-alley-post-office-v4.webp',import.meta.url).href;

function cloud(ctx,x,y,shade) {
  box(ctx,x,y+9,77,7,shade);
  box(ctx,x+10,y+1,60,13,'#b6e1e3');
  box(ctx,x+17,y-4,39,12,'#eef9e7');
  box(ctx,x+29,y-9,24,13,'#fffbed');
  box(ctx,x+53,y+1,12,9,'#f6f5d9');
  box(ctx,x+5,y+8,67,4,'#dbf3e6');
  box(ctx,x+76,y+14,18,3,shade);
}

function ridgeline(ctx,view,camera,layer,color) {
  const offset=Math.round(camera*[.16,.27,.43][layer]);
  const segment=112;
  const first=Math.floor(offset/segment)-1;
  const last=Math.ceil((view+offset)/segment)+1;
  const horizon=200+layer*23;
  for(let i=first;i<=last;i++){
    const height=peaks[(i+peaks.length)%peaks.length]*(1-layer*.22);
    const tail=peaks[(i+1+peaks.length)%peaks.length]*(1-layer*.22);
    const base=i*segment-offset;
    for(let step=0;step<segment;step+=4){
      const fraction=step/segment;
      const slant=(height+(tail-height)*fraction)*(.37+.63*Math.abs(2*fraction-1));
      const top=horizon-Math.round(slant/3)*3;
      box(ctx,base+step,top,5,ground-top,color);
    }
  }
}

export function backdrop(ctx,view,camera,scene,time) {
  const {air,ridges,light,night}=sky[scene];
  const skyBands=[0,52,99,134,165,300];
  air.forEach((tone,index)=>box(ctx,0,skyBands[index],view+3,skyBands[index+1]-skyBands[index]+1,tone));

  const sun=Math.round(view*.76-camera*.045);
  box(ctx,sun-15,49,30,46,air[2]);
  box(ctx,sun-23,56,46,32,air[2]);
  box(ctx,sun-12,52,24,40,light);
  box(ctx,sun-17,58,34,27,light);
  box(ctx,sun-10,54,19,4,'#fff8cd');
  if(night) {
    for(let i=0;i<18;i++){
      const x=(i*87+31)%(Math.ceil(view)+1);
      const y=24+(i*39)%115;
      box(ctx,x,y,i%4===0?3:1,2,i%3===0?'#ffe4a8':'#a4a8d3');
    }
  }else{
    const shift=Math.round(camera*.09+(time/240)%44);
    for(let i=Math.floor(shift/198)-1;i<=Math.ceil((view+shift)/198);i++){
      cloud(ctx,i*198-shift,65+((i+9)%3)*26,air[4]);
    }
  }
  ridges.forEach((tone,layer)=>ridgeline(ctx,view,camera,layer,tone));

  // The tree line moves separately from the hills and walking surfaces.
  const drift=Math.round(camera*.60);
  const first=Math.floor(drift/31)-1;
  for(let i=first;i<Math.ceil((view+drift)/31)+1;i++){
    const x=i*31-drift;
    const y=208+((i+31)*17%19);
    const foliage=night?'#293956':'#235b59';
    box(ctx,x+10,y-8,14,ground-y+8,foliage);
    box(ctx,x+5,y,24,ground-y,foliage);
    box(ctx,x,y+9,33,ground-y-9,foliage);
    box(ctx,x+7,y+2,11,4,night?'#37476b':'#327c69');
    box(ctx,x+14,y+18,4,ground-y-18,night?'#202b49':'#214949');
  }
}

function tiledRoof(ctx,x,y,width,colors,rows=7){
  const [shadow,body,light]=colors;
  for(let row=0;row<rows;row++){
    const taper=(rows-1-row)*4;
    const left=x+taper;
    const span=width-2*taper;
    box(ctx,left,y+row*4,span,4,row===0?shadow:body);
    if(row<rows-1){
      for(let tile=left+4;tile<left+span-3;tile+=9){
        box(ctx,tile,y+row*4,1,3,shadow);
        box(ctx,tile+1,y+row*4,4,1,light);
      }
    }
  }
  const edge=y+(rows-1)*4;
  box(ctx,x-2,edge,width+4,2,light);
  box(ctx,x-4,edge+2,width+8,4,shadow);
  box(ctx,x-5,edge-1,6,3,shadow);
  box(ctx,x+width-1,edge-1,6,3,shadow);
}

function lattice(ctx,x,y,w,h,light) {
  box(ctx,x-2,y-2,w+4,h+4,'#563849');
  box(ctx,x,y,w,h,light);
  box(ctx,x,y+h*.68,w,h*.32,'#e49c63');
  for(let line=x+5;line<x+w;line+=5) box(ctx,line,y,1,h,'#87584f');
  for(let line=y+6;line<y+h;line+=6) box(ctx,x,line,w,1,'#87584f');
  box(ctx,x-4,y+h+2,w+8,3,'#754858');
}

function house(ctx,x,y,width,index){
  const [face,shade,dark]=walls[index%walls.length];
  const roof=roofs[index%roofs.length];
  box(ctx,x,y,width,ground-y,dark);
  box(ctx,x+3,y+3,width-13,ground-y-3,face);
  box(ctx,x+width-11,y+5,9,ground-y-5,shade);
  box(ctx,x+4,y+8,width-12,6,shade);
  box(ctx,x+4,y+15,3,ground-y-15,dark);
  box(ctx,x+width-15,y+15,2,ground-y-15,dark);
  tiledRoof(ctx,x-10,y-23,width+18,roof);
  lattice(ctx,x+16,y+27,27,24,windows[index%windows.length]);
  const doorX=x+width-34;
  box(ctx,doorX,y+31,19,ground-y-31,'#5f4956');
  box(ctx,doorX+2,y+34,15,ground-y-35,'#a16b55');
  box(ctx,doorX+3,y+37,2,ground-y-39,'#d99667');
  box(ctx,doorX+12,y+49,2,3,'#ffe77b');
  box(ctx,x,ground-7,width,7,dark);
  for(let row=y+54;row<ground-8;row+=8) box(ctx,x+9,row,7,1,shade);
}

function alleyHouse(ctx,x,y,width,index){
  if(index===0 && alleyPostOffice?.naturalWidth){
    ctx.drawImage(alleyPostOffice,x-8,ground-alleyPostOffice.naturalHeight);
    return;
  }
  const [face,shade,dark]=walls[index%walls.length];
  const top=y-5-(index%3)*3;
  const roof=alleyRoofs[index%alleyRoofs.length];
  box(ctx,x,top,width,ground-top,dark);
  box(ctx,x+3,top+5,width-6,ground-top-8,face);
  box(ctx,x-4,top-9,width+8,13,roof);
  box(ctx,x-2,top-10,width+4,3,'#798895');
  box(ctx,x+2,ground-5,width-4,5,shade);
  box(ctx,x+14,top+22,28,21,dark);
  box(ctx,x+17,top+25,10,15,'#ddcea0');
  box(ctx,x+29,top+25,10,15,'#ebdcbc');
  box(ctx,x+width-31,ground-44,19,42,dark);
  box(ctx,x+width-28,ground-40,13,38,'#8c766c');
}

function garden(ctx,x,edge){
  for(let i=0;i<4;i++){
    const y=edge-5-i%2*5;
    box(ctx,x+i*7,y,2,edge-y,'#387855');
    box(ctx,x+i*7-2,y+3,4,2,'#59ab55');
    box(ctx,x+i*7-2,y-2,5,4,i%2?'#e75a68':'#ffcd4b');
    box(ctx,x+i*7,y-1,1,1,'#fff6b3');
  }
}

function sign(ctx,ink,x,y,width,text,color='#fff3bf',post=true){
  if(post) box(ctx,x+width*.47,y+14,4,ground-y-14,'#636279');
  box(ctx,x,y,width,18,'#49415d');
  box(ctx,x+2,y+2,width-4,14,color);
  ink.font='800 11px system-ui,sans-serif';
  ink.textAlign='center';
  ink.fillStyle='#29243d';
  ink.fillText(text,x+width/2,y+13,width-6);
}

const terrainColors={
  grass:['#b9e758','#5f9f39','#25674e','#394c50','#283748'],
  market:['#f7bc6b','#bb7758','#905153','#653b54','#49304b'],
  night:['#d88dac','#96668c','#694865','#473956','#352b47'],
  wood:['#ffc679','#cc884e','#955343','#694153','#483146'],
};

function terrain(ctx,start,end,camera,view,material) {
  const [light,edge,top,base,dark]=terrainColors[material];
  const left=Math.max(start,Math.floor(camera/22)*22-22);
  const right=Math.min(end,camera+view+22);
  if(right<=left) return;
  box(ctx,left,ground,right-left,5,light);
  box(ctx,left,ground+5,right-left,7,edge);
  box(ctx,left,ground+12,right-left,14,top);
  box(ctx,left,ground+26,right-left,16,base);
  for(let x=start+Math.floor((left-start)/22)*22;x<right-3;x+=22){
    const stagger=Math.floor((x-start)/22)%3;
    box(ctx,x,ground+6,17+stagger,2,light);
    box(ctx,x+3,ground+10,5,4,edge);
    box(ctx,x+stagger,ground+16,14,3,base);
    box(ctx,x+5,ground+20+stagger,13,2,edge);
    box(ctx,x+4,ground+27,16,2,dark);
    box(ctx,x+9,ground+31+stagger,8,2,top);
    if(stagger===0){
      box(ctx,x+8,ground+35,26,7,dark);
      box(ctx,x+4,ground+39,37,3,dark);
    }
  }
}

export function drawTerrace(ctx,{x,width,height},material) {
  const y=ground-height;
  const [light,edge,top,base,dark]=terrainColors[material];
  box(ctx,x+6,y+9,width-12,6,dark);
  for(let support=x+11;support<x+width-8;support+=25){
    box(ctx,support,y+10,5,9,base);
    box(ctx,support,y+11,2,5,edge);
  }
  box(ctx,x-1,y+1,width+2,11,'#29243a');
  box(ctx,x,y,width,11,dark);
  box(ctx,x,y,width,2,'#fff3ba');
  box(ctx,x,y+2,width,1,light);
  box(ctx,x+1,y+3,width-2,3,edge);
  box(ctx,x+1,y+6,width-2,3,top);
  for(let tile=x+10;tile<x+width-6;tile+=14){
    box(ctx,tile,y+3,1,3,dark);
    box(ctx,tile+2,y+6,5,1,edge);
  }
}

export function town(ctx,ink,game,time,camera,view){
  for(let i=0;i<23;i++){
    if(i===7||i===8||i===16||i===17||i===21) continue;
    const x=i*105-5;
    if(x+115<camera||x-15>camera+view) continue;
    const drawHouse=x<bridge.start?alleyHouse:house;
    drawHouse(ctx,x,166+(i%3)*14,91,i);
    if(i%2===0) garden(ctx,x+45,ground);
  }
  terrain(ctx,0,bridge.start,camera,view,'grass');
  terrain(ctx,bridge.end,worldEnd,camera,view,'grass');
  box(ctx,bridge.start,ground+8,bridge.end-bridge.start,34,'#186dad');
  box(ctx,bridge.start,ground+8,bridge.end-bridge.start,4,'#58e5df');
  for(let i=0;i<6;i++){
    const x=bridge.start+6+i*23+Math.round(Math.sin(time/820+i)*4);
    box(ctx,x,ground+19+(i%3)*6,13,2,'#9af0df');
  }
  if(game.bridgeOpen){
    box(ctx,bridge.start,ground,bridge.end-bridge.start,14,'#594262');
    for(let x=bridge.start;x<bridge.end-4;x+=12){
      box(ctx,x,ground,10,7,'#f7c45a');
      box(ctx,x+1,ground+2,8,2,'#ffec9b');
    }
  }else{
    sign(ctx,ink,bridge.start-67,ground-55,66,'끊긴 길','#f8d292');
  }
  sign(ctx,ink,21,ground-71,52,'택배소');
  sign(ctx,ink,914,ground-53,45,'쉼터');
  observatory(ctx,ink,game,time);
}

export function drawObstacle(ctx,{x,width,height},index,near,time){
  const y=ground-height;
  box(ctx,x-2,ground,width+9,4,'#25243b9c');
  box(ctx,x,y,width,height,'#26253d');
  box(ctx,x+3,y+3,width-6,height-6,'#453c67');
  box(ctx,x+6,y+12,width-12,height-18,'#5b507b');
  box(ctx,x,y,width,9,'#252339');
  box(ctx,x,y,width,1,'#fff0b8');
  box(ctx,x+3,y+2,width-6,5,'#ffe276');
  for(let xStripe=x+7;xStripe<x+width-4;xStripe+=10) box(ctx,xStripe,y+3,3,4,'#c78e42');
  box(ctx,x+4,y+13,4,4,'#e8d1aa');
  box(ctx,x+width-8,y+13,4,4,'#e8d1aa');
  box(ctx,x+8,ground-7,width-16,3,'#302947');
  if(index===0 && near){
    const b=y-21+(Math.floor(time/280)%2)*2;
    const center=Math.round(x+width/2);
    box(ctx,center-9,b,18,15,'#28243c');
    box(ctx,center-2,b+3,4,10,'#ffe378');
    box(ctx,center-4,b+5,8,3,'#ffe378');
  }
}

function observatory(ctx,ink,game,time){
  const x=door-22;
  box(ctx,x,ground-108,116,108,'#633f61');
  box(ctx,x+4,ground-104,108,104,'#ecb777');
  for(let i=0;i<9;i++){
    const w=14+i*12;
    box(ctx,x+58-w/2,ground-152+i*5,w,5,i%2?'#aa5269':'#c16977');
  }
  box(ctx,x-5,ground-107,126,5,'#633f61');
  box(ctx,door-2,ground-69,49,69,'#392e55');
  box(ctx,door+3,ground-64,39,64,game.doorOpen?'#735880':'#5a527b');
  if(!game.doorOpen) box(ctx,door+10,ground-32,5,5,'#fff2a6');
  box(ctx,x+82,ground-83,18,27,game.won?'#fff4a4':'#615977');
  box(ctx,x+89,ground-82,3,24,'#af7a62');
  sign(ctx,ink,door-8,ground-98,67,'언덕 입구','#fff3bf',false);
  sign(ctx,ink,recipient-85,ground-73,61,'별빛 전망대');
  box(ctx,recipient+22,ground-100,55,100,'#585274');
  box(ctx,recipient+27,ground-94,45,94,'#c27b8c');
  box(ctx,recipient+38,ground-82,22,28,game.won?'#fff0a7':'#797094');
  box(ctx,recipient+48,ground-82,3,28,'#9b6a7a');
  if(game.doorOpen) person(ctx,recipient,'keeper');
  if(game.won){
    drawParcel(ctx,recipient+9,ground-11);
    for(let i=0;i<8;i++){
      const seed=(i*23+10)%110;
      const y=ground-147-(i*17+Math.floor(time/25))%63;
      box(ctx,recipient-18+seed,y,3,9,'#fff098');
      box(ctx,recipient-21+seed,y+3,9,3,'#fff098');
    }
  }
}

function stall(ctx,ink,x,label,colors) {
  const y=ground-102;
  box(ctx,x+4,y+19,112,83,'#654356');
  box(ctx,x+8,y+31,103,63,'#795950');
  box(ctx,x+14,y+37,92,30,'#523c50');
  box(ctx,x+17,y+38,85,11,'#6a4954');
  for(let tray=0;tray<4;tray++){
    const left=x+18+tray*22;
    const produce=['#fa9b4d','#9fd661','#f26873','#ffe18a'][tray];
    box(ctx,left-2,y+62,20,6,'#c68159');
    for(let item=0;item<3;item++){
      const tx=left+item*5;
      const ty=y+58-(item+tray)%2*3;
      box(ctx,tx,ty,6,6,produce);
      box(ctx,tx+1,ty+1,2,2,'#ffd5a3');
    }
  }
  box(ctx,x+3,y+70,115,32,'#926753');
  box(ctx,x,y+67,121,5,'#c19572');
  box(ctx,x,y+72,121,3,'#513747');
  for(let slat=x+10;slat<x+112;slat+=17){
    box(ctx,slat,y+78,1,20,'#774652');
    box(ctx,slat+2,y+78,9,2,'#a87f63');
  }
  box(ctx,x+3,y+99,115,3,'#654255');
  box(ctx,x,y+13,121,17,'#513b54');
  for(let stripe=0;stripe<10;stripe++){
    const left=x+stripe*12;
    box(ctx,left,y+11,12,15,colors[stripe%2]);
    box(ctx,left,y+24,12,3,stripe%2?'#d89158':'#773f5d');
    box(ctx,left+2,y+12,6,2,stripe%2?'#fff1b5':'#ffd49b');
  }
  box(ctx,x+5,y+27,111,3,'#604458');
  sign(ctx,ink,x+27,y-14,65,label,'#ffecb7',false);
}

function person(ctx,x,role) {
  const outfit={vendor:'#b27175',friend:'#4a7d82',craftsperson:'#646590',keeper:'#906086'}[role];
  const y=ground-36;
  box(ctx,x-9,y-4,19,11,'#483651');
  box(ctx,x-6,y+4,13,10,'#f6c49a');
  box(ctx,x+1,y+7,2,2,'#4c364c');
  box(ctx,x-9,y+14,19,16,outfit);
  const badge=role==='vendor'?'#ffe1a1':role==='craftsperson'?'#ddb183':'#b9e1c1';
  box(ctx,x-4,y+17,8,9,badge);
  box(ctx,x-10,y+16,3,9,outfit);
  box(ctx,x+9,y+16,3,9,outfit);
  if(role==='vendor') box(ctx,x-11,y-4,23,4,'#e4a775');
  if(role==='craftsperson') box(ctx,x-7,y+3,15,3,'#dfb985');
  box(ctx,x-7,y+30,6,6,'#4c435e');
  box(ctx,x+3,y+30,6,6,'#4c435e');
}

function lanterns(ctx,time,lit,start=1575,end=2290) {
  box(ctx,start,153,end-start,2,'#70607b');
  for(let x=start+18;x<end;x+=75){
    const sway=Math.round(Math.sin(time/420+x)*3);
    const y=160+sway;
    box(ctx,x+6,154,2,Math.max(2,y-154),'#6b526e');
    if(lit) box(ctx,x-4,y-4,23,26,'#d4877d');
    box(ctx,x,y,15,17,'#734d69');
    box(ctx,x+2,y+2,11,12,lit?'#ffe384':'#d88b72');
    box(ctx,x+6,y+15,2,5,'#9d6276');
  }
}

export function marketTown(ctx,ink,game,time,camera,view) {
  const yardStart=marketStages[2].start;
  terrain(ctx,0,yardStart,camera,view,'market');
  terrain(ctx,yardStart,marketWorld.end,camera,view,'night');
  const left=Math.max(0,camera-38);
  const right=Math.min(marketWorld.end,camera+view+45);
  const buildings=[
    [22,'떡집',['#e2595a','#ffc778']],
    [190,'과일',['#3a9c80','#ffe9a9']],
    [395,'시장 골목',['#a26399','#ffcb81']],
    [745,'국수',['#318f9b','#ffe7a8']],
    [990,'가판대',['#c15a79','#ffd18a']],
    [1230,'간식',['#44966e','#ffda86']],
    [1440,'붕어빵',['#e3634b','#ffda86']],
  ];
  for(const [x,name,colors] of buildings){
    if(x+130>=left && x<=right) stall(ctx,ink,x,name,colors);
  }
  const shop=marketStages[1].gate;
  if(shop+145>=left&&shop<=right){
    person(ctx,shop+15,'vendor');
    for(let i=0;i<3;i++){
      const rise=Math.floor((time/90+i*7)%18);
      box(ctx,shop+38+i*9,ground-50-rise,3,5,'#fff1ce');
    }
  }
  const yard=marketStages[2].gate;
  if(right>=1540) lanterns(ctx,time,game.won,Math.max(1575,Math.floor(left/75)*75),right);
  if(yard+40>=left&&yard<=right) person(ctx,yard+14,'friend');
  marketStages.forEach((stage,index)=>{
    if(stage.gate+95<left||stage.gate-90>right) return;
    if(index===0){
      sign(ctx,ink,stage.gate-88,ground-86,51,'시장');
      sign(ctx,ink,stage.gate-27,ground-86,49,'무대','#e6d0dc');
    }
    if(index===2) sign(ctx,ink,stage.gate-93,ground-77,70,stage.sign);
    if(game.marketProgress===index){
      box(ctx,stage.gate-2,ground-42,7,42,'#5a466c');
      box(ctx,stage.gate-6,ground-44,15,6,'#ffde6f');
      box(ctx,stage.gate-7,ground-24,16,5,'#eaba59');
    }
  });
}

export function workshopTown(ctx,ink,game,time,camera,view) {
  const bench=workshop.bench;
  for(let i=0;i<10;i++){
    const x=i*119-8;
    if(x+115<camera||x-15>camera+view) continue;
    house(ctx,x,174+(i%3)*11,94,i);
    if(i%2===0) garden(ctx,x+45,ground);
  }
  terrain(ctx,0,workshop.world.end,camera,view,'wood');
  sign(ctx,ink,136,ground-83,74,'목공 골목');
  sign(ctx,ink,bench-86,ground-106,70,'글자 공방','#f9d98d');
  person(ctx,bench+32,'craftsperson');
  box(ctx,bench-10,ground-39,71,9,'#593c55');
  box(ctx,bench-7,ground-36,66,3,'#ffd488');
  box(ctx,bench-3,ground-30,8,30,'#856653');
  box(ctx,bench+43,ground-30,8,30,'#856653');
  for(let i=0;i<3;i++){
    box(ctx,bench+2+i*14,ground-52,10,13,'#af7e59');
    box(ctx,bench+4+i*14,ground-50,6,8,'#ecca88');
  }
  if(game.plaque){
    sign(ctx,ink,bench+14,ground-82,44,game.plaque,'#ffe588',false);
    for(let i=0;i<3;i++){
      const y=ground-84-Math.floor((time/100+i*7)%20);
      box(ctx,bench+i*17,y,4,4,'#fff1a0');
    }
  }
}
