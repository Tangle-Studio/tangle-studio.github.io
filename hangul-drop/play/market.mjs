export const ground = 258;

const card = (text, meaning, icon, x) => ({text,meaning,icon,x,y:ground-23});

export const marketStages = [
  {
    id:'market-gate', title:'시장 입구', start:65, gate:690, sign:'시장',
    task:'붕어빵을 사러 시장으로 가요. · Find the market.',
    prompt:'아래 카드에서 시장으로 가는 말을 골라요. · Choose the market card below.',
    needsCard:'왼쪽으로 돌아가 시장 카드를 주워요. · Go left and collect 시장.',
    answer:'시장', feedback:'무대는 공연하는 곳이에요. 아래에서 시장 카드를 눌러요. · Choose 시장 below.',
    success:'길이 열렸어요! 오른쪽으로 가면 붕어빵 가게예요. · Go right to the pastry stall.', effect:'gate',
    cards:[card('시장','market','stall',208),card('무대','stage','lantern',565)],
  },
  {
    id:'fish-stall', title:'붕어빵 가게', start:725, gate:1455, sign:'붕어빵',
    task:'붕어빵 한 개를 사요. · Buy one fish-shaped pastry.',
    prompt:'“몇 개 드릴까요?” 아래에서 주문 카드를 골라요. · Choose an order card below.',
    needsCard:'왼쪽에서 주문 카드를 주워요. · Go left and collect an order card.',
    answer:'하나 주세요', feedback:'“한 개면 돼요.” · We need just one.',
    success:'“하나 나왔어요!” 오른쪽 등불 마당으로 가요. · Take it to the yard on the right.', effect:'order',
    cards:[card('하나 주세요','one, please','fish',1190),card('두 개 주세요','two, please','fish-pair',1365)],
  },
  {
    id:'lantern-yard', title:'등불 마당', start:1490, gate:2170, sign:'축제 마당',
    task:'친구와 붕어빵을 나눠요. · Share the pastry with your friend.',
    prompt:'친구에게 건넬 말을 아래에서 골라요. · Choose what to say below.',
    needsCard:'왼쪽에서 친구에게 건넬 말 카드를 주워요. · Go left and collect a phrase.',
    answer:'같이 먹어요', alternative:'여기요', effect:'delivered',
    success:'“좋아요! 같이 먹어요.” · Yes, let’s share!',
    cards:[card('같이 먹어요','let’s eat together','fish-pair',1945),card('여기요','here you go','letter',2130)],
  },
];

export const marketWorld = {
  end:2300,
  words:marketStages.flatMap(stage=>stage.cards),
  barriers:[
    {x:320,width:49,height:28},
    {x:922,width:58,height:40},
    {x:1262,width:57,height:43},
    {x:1630,width:54,height:35},
    {x:2010,width:50,height:36},
  ],
  terraces:[
    {x:99,width:70,height:46},{x:173,width:91,height:81},
    {x:785,width:92,height:83},{x:1159,width:85,height:124},
    {x:1521,width:74,height:58},{x:1855,width:91,height:121},
  ],
  stamps:[
    {x:344,y:ground-63},{x:617,y:ground-24},{x:951,y:ground-69},
    {x:1290,y:ground-72},{x:1657,y:ground-67},{x:2034,y:ground-68},
    {x:203,y:ground-107},{x:853,y:ground-109},{x:1904,y:ground-147},
  ],
  hazards:[
    {x:461,range:26,rate:1.8,kind:'cart'},
    {x:1090,range:31,rate:2.15,kind:'cart'},
    {x:1815,range:31,rate:2.3,kind:'bird'},
  ],
  checkpoints:[65,395,725,998,1490,1706],
};

export function marketStage(game) {
  return marketStages.findLast(stage=>game.x>=stage.start)||marketStages[0];
}

export function marketLimit(game) {
  return marketStages[game.marketProgress].gate-17;
}

export function marketEncounter(game) {
  if(game.episode!=='market') return null;
  const stage=marketStages[game.marketProgress];
  return stage && game.x>=stage.gate-100 ? stage : null;
}

export function marketWord(game,word) {
  const scene=marketEncounter(game);
  if(!scene) return 'far';
  if(word!==scene.answer && word!==scene.alternative) return 'market-retry';
  game.marketProgress++;
  if(game.marketProgress===marketStages.length) {
    game.won=true;
    game.walking=false;
    return 'market-finished';
  }
  return 'market-advanced';
}

export function marketObjective(game) {
  const stage=marketStage(game);
  const encounter=marketEncounter(game);
  if(encounter){
    const hasPhrase=game.bag.has(encounter.answer)||game.bag.has(encounter.alternative);
    return hasPhrase?encounter.prompt:encounter.needsCard;
  }
  return marketStages.indexOf(stage)<game.marketProgress?stage.success:stage.task;
}
