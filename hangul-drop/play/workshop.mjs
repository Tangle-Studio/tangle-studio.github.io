import {ground} from './market.mjs';

export const workshopSlots = [
  {id:'initial', tile:'ㅁ', label:'첫소리', english:'Initial', code:'ᄆ'},
  {id:'vowel', tile:'ㅜ', label:'가운데소리', english:'Vowel', code:'ᅮ'},
  {id:'final', tile:'ㄴ', label:'받침', english:'Final', code:'ᆫ'},
];

export const workshop = {
  id:'workshop',
  title:'글자 공방',
  task:'ㅁ·ㅜ·ㄴ 패를 찾아 작업대로 가요. · Carry the letter tiles to the workbench.',
  prompt:'“문을 만들어 봐요.” · Let’s build 문.',
  bench:1030,
  world:{
    end:1170,
    words:workshopSlots.map((slot,index)=>({
      text:slot.tile, meaning:slot.english.toLowerCase(), icon:null,
      x:[220,480,836][index], y:ground-23,
    })),
    barriers:[{x:328,width:51,height:28},{x:706,width:65,height:44}],
    terraces:[{x:113,width:72,height:44},{x:189,width:93,height:89},{x:471,width:65,height:133},{x:883,width:66,height:103}],
    stamps:[{x:353,y:ground-60},{x:739,y:ground-77},{x:240,y:ground-115},{x:919,y:ground-129}],
    hazards:[{x:573,range:27,rate:2.2,kind:'cart'}],
    checkpoints:[65,400,636],
  },
};

export function atWorkshopBench(game) {
  return game.episode==='workshop' && game.x>=workshop.bench-89;
}

export function placeWorkshopTile(game,slotId,tile) {
  if(!atWorkshopBench(game) || game.won) return 'unavailable';
  const slot=workshopSlots.find(item=>item.id===slotId);
  if(!slot || !game.bag.has(tile) || game.workshopSlots.has(slotId)) return 'unavailable';
  if(slot.tile!==tile) return 'workshop-retry';
  game.workshopSlots.add(slot.id);
  if(game.workshopSlots.size<workshopSlots.length) return 'workshop-placed';
  game.plaque=workshopSlots.map(item=>item.code).join('').normalize('NFC');
  return 'workshop-ready';
}

export function claimWorkshopPlaque(game) {
  if(!atWorkshopBench(game) || !game.plaque || game.won) return false;
  game.won=true;
  game.walking=false;
  game.running=false;
  return true;
}
