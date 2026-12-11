// Letter, Korean name, romanization cue, and a spoken example.
export const consonants = [
  ['ㄱ','기역','g / k','가방'],
  ['ㄴ','니은','n','나무'],
  ['ㄷ','디귿','d / t','다리'],
  ['ㄹ','리을','r / l','라면'],
  ['ㅁ','미음','m','모자'],
  ['ㅂ','비읍','b / p','바다'],
  ['ㅅ','시옷','s','사과'],
  ['ㅇ','이응','∅ / ng','오이'],
  ['ㅈ','지읒','j','자전거'],
  ['ㅊ','치읓','ch','친구'],
  ['ㅋ','키읔','k','코'],
  ['ㅌ','티읕','t','토끼'],
  ['ㅍ','피읖','p','포도'],
  ['ㅎ','히읗','h','하늘'],
  ['ㄲ','쌍기역','kk','꿈'],
  ['ㄸ','쌍디귿','tt','딸기'],
  ['ㅃ','쌍비읍','pp','빵'],
  ['ㅆ','쌍시옷','ss','쌀'],
  ['ㅉ','쌍지읒','jj','찌개'],
];

// Letter, vowel with silent ㅇ, romanization, and a spoken example.
export const vowels = [
  ['ㅏ','아','a','아이'],
  ['ㅑ','야','ya','야구'],
  ['ㅓ','어','eo','어깨'],
  ['ㅕ','여','yeo','여름'],
  ['ㅗ','오','o','오리'],
  ['ㅛ','요','yo','요리'],
  ['ㅜ','우','u','우유'],
  ['ㅠ','유','yu','유리'],
  ['ㅡ','으','eu','으뜸'],
  ['ㅣ','이','i','이름'],
  ['ㅐ','애','ae','애벌레'],
  ['ㅒ','얘','yae','얘기'],
  ['ㅔ','에','e','에어컨'],
  ['ㅖ','예','ye','예절'],
  ['ㅘ','와','wa','와플'],
  ['ㅙ','왜','wae','왜'],
  ['ㅚ','외','oe','외투'],
  ['ㅝ','워','wo','워터파크'],
  ['ㅞ','웨','we','웨이터'],
  ['ㅟ','위','wi','위'],
  ['ㅢ','의','ui','의자'],
];

export const finalSounds = [
  ['k','ㄱ ㄲ ㅋ','책'],
  ['n','ㄴ','문'],
  ['t','ㄷ ㅅ ㅆ ㅈ ㅊ ㅌ ㅎ','옷'],
  ['l','ㄹ','길'],
  ['m','ㅁ','밤'],
  ['p','ㅂ ㅍ','밥'],
  ['ng','ㅇ','공'],
];

export const pairedFinals = 'ㄳ ㄵ ㄶ ㄺ ㄻ ㄼ ㄽ ㄾ ㄿ ㅀ ㅄ';

const initials = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const medials = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const finals = ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ';

export function composeBlock(initial, vowel, final = '') {
  const first = Array.from(initials).indexOf(initial);
  const middle = Array.from(medials).indexOf(vowel);
  const last = Array.from(finals).indexOf(final || ' ');
  if (first < 0 || middle < 0 || last < 0) return '';
  return String.fromCharCode(0xac00 + (first * 21 + middle) * 28 + last);
}
