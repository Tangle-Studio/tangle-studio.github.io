export const chapters = {
  alley: {title:'바람 골목', short:'길이 끊겼어요!', task:'전망대로 가요 · Head to the observatory.'},
  river: {title:'강 건너 마을', short:'열쇠를 찾아요.', task:'문을 열어요 · Open the gate.'},
  hills: {title:'별빛 언덕', short:'택배를 전해요.', task:'택배를 건네요 · Hand over the parcel.'},
};

export const prompts = {
  bridge:'어떤 말로 건널까요? · Which word makes a path?',
  door:'문을 어떻게 열까요? · What opens the gate?',
  delivery:'택배를 건넬 때? · What do you say when handing it over?',
};

export const episodes = {
  letter: {
    endingPlace:'별빛 전망대 · Observatory',
    endingTitle:'“고마워요!”',
    endingStory:'글자 상자가 도착하고 축제 불빛이 켜졌어요.',
    endingDetail:'Parcel delivered!',
    next:'market',
    nextLabel:'시장으로! · Stages 4–6',
  },
  market: {
    endingPlace:'등불 마당 · Lantern yard',
    endingTitle:'“같이 먹어요!”',
    endingStory:'친구와 붕어빵을 나누고 축제를 즐겼어요.',
    endingDetail:'You shared a market snack!',
    next:'workshop',
    nextLabel:'글자 공방으로 · Stage 7',
  },
  workshop:{
    endingPlace:'글자 공방 · Letter workshop',
    endingTitle:'문',
    endingStory:'문 글자 패를 받았어요. 이제 한옥 골목으로 갈 수 있어요!',
    endingDetail:'You made the sign tile for the gate.',
    next:'letter',
    nextLabel:'택배 배달 · Stages 1–3',
  },
};

export const letterCards = [
  {text:'길',meaning:'path',icon:'▰'},
  {text:'열쇠',meaning:'key',icon:'⚿'},
  {text:'문',meaning:'door',icon:'▣'},
  {text:'여기요',meaning:'here you go',icon:'▣'},
];
