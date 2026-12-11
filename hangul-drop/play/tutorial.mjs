import {composeBlock,consonants,finalSounds,pairedFinals,vowels} from './hangul.mjs';
import {help} from './hangul-help.mjs';

const fullChoices = [
  consonants.map(([letter])=>letter),
  vowels.map(([letter])=>letter),
  ['', ...finalSounds.flatMap(([,letters])=>letters.split(' ')), ...pairedFinals.split(' ')],
];

const mixedVowels = {
  ㅘ:['ㅗ','ㅏ'], ㅙ:['ㅗ','ㅐ'], ㅚ:['ㅗ','ㅣ'],
  ㅝ:['ㅜ','ㅓ'], ㅞ:['ㅜ','ㅔ'], ㅟ:['ㅜ','ㅣ'], ㅢ:['ㅡ','ㅣ'],
};

const presets = {
  가:['ㄱ','ㅏ',''],
  고:['ㄱ','ㅗ',''],
  문:['ㅁ','ㅜ','ㄴ'],
  아:['ㅇ','ㅏ',''],
};
const partChoices = [
  {part:'initial', label:'첫소리', letters:['ㄱ','ㅁ','ㅇ']},
  {part:'vowel', label:'모음', letters:['ㅏ','ㅗ','ㅜ']},
  {part:'final', label:'받침', letters:['','ㄴ','ㅇ']},
];

function tile(label, detail, example, sound, hear) {
  const button = document.createElement('button');
  button.type = 'button';
  const glyph = document.createElement('strong');
  glyph.textContent = label;
  const caption = document.createElement('span');
  caption.textContent = detail;
  const sample = document.createElement('span');
  sample.textContent = example;
  const audio = document.createElement('span');
  audio.className = 'tutorial-audio-icon';
  audio.setAttribute('aria-hidden','true');
  audio.textContent = '♪';
  button.append(glyph,caption,sample,audio);
  button.addEventListener('click',()=>hear(sound));
  return button;
}

export function setupTutorial(play) {
  const panel = document.querySelector('#hangul-tutorial');
  const intro = document.querySelector('#intro');
  const open = document.querySelector('#open-tutorial');
  const close = document.querySelector('#close-tutorial');
  const title = document.querySelector('#tutorial-title');
  const lessons = [...panel.querySelectorAll('[data-lesson]')];
  const speechStatus = panel.querySelector('#speech-status');
  const language = panel.querySelector('#help-language');
  const helpText = panel.querySelector('#help-text');
  const helpPlay = panel.querySelector('#help-play');
  const synth = window.speechSynthesis;
  const Utterance = window.SpeechSynthesisUtterance;
  let activeLesson = 'blocks';
  const deviceLanguages = navigator.languages.map(value=>value.split('-')[0]);
  language.value = deviceLanguages.find(value=>Object.hasOwn(help,value)) ?? 'en';

  function updateHelp() {
    const copy = help[language.value];
    helpText.lang = language.value;
    helpText.textContent = copy[activeLesson];
    helpPlay.lang = language.value;
    helpPlay.textContent = copy.play;
    if (speechStatus.textContent) showAudioUnavailable();
  }

  function showAudioUnavailable() {
    speechStatus.lang = language.value;
    speechStatus.textContent = help[language.value].audio;
  }

  function hear(text) {
    if (!synth || !Utterance) {
      showAudioUnavailable();
      return;
    }
    const voices = synth.getVoices();
    const korean = voices.find(voice=>/^ko(?:[-_]|$)/i.test(voice.lang));
    if (voices.length && !korean) {
      showAudioUnavailable();
      return;
    }
    synth.cancel();
    const utterance = new Utterance(text);
    utterance.lang = 'ko-KR';
    if (korean) utterance.voice = korean;
    utterance.rate = .85;
    utterance.onerror = event=>{
      if (!panel.hidden && event.error!=='interrupted' && event.error!=='canceled') showAudioUnavailable();
    };
    speechStatus.textContent = '';
    synth.speak(utterance);
  }

  function dismiss() {
    panel.hidden = true;
    synth?.cancel();
    speechStatus.textContent = '';
  }

  function back() {
    dismiss();
    intro.hidden = false;
    open.focus({preventScroll:true});
  }

  open.addEventListener('click',()=>{
    intro.hidden = true;
    panel.hidden = false;
    panel.scrollTop = 0;
    title.focus({preventScroll:true});
  });
  close.addEventListener('click',back);
  panel.addEventListener('keydown',event=>{
    if (event.key==='Escape') back();
  });
  panel.querySelector('#tutorial-play').addEventListener('click',play);
  language.addEventListener('change',updateHelp);
  for (const button of lessons) {
    button.addEventListener('click',()=>{
      activeLesson = button.dataset.lesson;
      for (const lesson of lessons) {
        const selected = lesson===button;
        lesson.setAttribute('aria-pressed',String(selected));
        panel.querySelector('#'+lesson.getAttribute('aria-controls')).hidden = !selected;
      }
      speechStatus.textContent = '';
      synth?.cancel();
      updateHelp();
    });
  }
  updateHelp();

  for (const [id,letters] of [['consonant-cards',consonants],['vowel-cards',vowels]]) {
    panel.querySelector('#'+id).append(...letters.map(([letter,name,roman,example])=>
      tile(letter,name+' · '+roman,example,name===example?name:name+', '+example,hear)));
  }
  panel.querySelector('#final-cards').append(...finalSounds.map(([sound,letters,example])=>
    tile(sound,letters,example,example,hear)));
  panel.querySelector('#paired-finals').textContent = pairedFinals;
  panel.querySelector('#hear-pair').addEventListener('click',()=>hear('닭'));

  const options = panel.querySelector('#block-options');
  const equation = panel.querySelector('#block-equation');
  const result = panel.querySelector('#block-result');
  const finalTerm = panel.querySelector('#block-final');
  const diagram = panel.querySelector('#block-diagram');
  const blockStatus = panel.querySelector('#block-status');
  let selection = [...presets.가];
  const groups = partChoices.map(({part,label,letters},index)=>{
    const group = document.createElement('div');
    group.className = 'tutorial-part';
    group.setAttribute('role','group');
    group.setAttribute('aria-label',label);
    const caption = document.createElement('b');
    caption.textContent = label;
    group.append(caption);
    const buttons = letters.map(letter=>{
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.part = part;
      button.textContent = letter || '–';
      if (!letter) button.setAttribute('aria-label','받침 없음 · No final consonant');
      button.addEventListener('click',()=>{
        selection[index] = letter;
        showBlock(true);
      });
      group.append(button);
      return button;
    });
    options.append(group);
    return buttons;
  });
  const expandedOptions = panel.querySelector('#all-block-options');
  const selects = partChoices.map(({label},index)=>{
    const field = document.createElement('label');
    field.className = 'tutorial-part';
    const select = document.createElement('select');
    field.append(label,select);
    for (const letter of fullChoices[index]) {
      const option = document.createElement('option');
      option.value = letter;
      option.textContent = letter || '없음 · None';
      select.append(option);
    }
    select.addEventListener('change',()=>{
      selection[index] = select.value;
      showBlock(true);
    });
    expandedOptions.append(field);
    return select;
  });
  function showBlock(manual) {
    const [initial,vowel,final] = selection;
    const block = composeBlock(initial,vowel,final);
    groups.forEach((buttons,index)=>{
      buttons.forEach((button,choice)=>{
        button.setAttribute('aria-pressed',String(partChoices[index].letters[choice]===selection[index]));
      });
    });
    for (const [index,{part}] of partChoices.entries()) {
      equation.querySelector('[data-part='+part+']').textContent = selection[index];
      diagram.querySelector('[data-part='+part+']').textContent = selection[index];
    }
    selects.forEach((select,index)=>{select.value = selection[index];});
    finalTerm.hidden = !final;
    const mixed = mixedVowels[vowel];
    const base = diagram.querySelector('[data-part=vowel-base]');
    base.hidden = !mixed;
    if (mixed) {
      base.textContent = mixed[0];
      diagram.querySelector('[data-part=vowel]').textContent = mixed[1];
    }
    diagram.dataset.layout = mixed ? 'mixed' : 'ㅗㅛㅜㅠㅡ'.includes(vowel) ? 'below' : 'right';
    diagram.dataset.final = String(Boolean(final));
    result.textContent = block;
    blockStatus.textContent = manual && block==='문' ? '✓ 문 완성!' : '';
  }

  for (const button of panel.querySelectorAll('[data-block]')) {
    button.addEventListener('click',()=>{
      selection = [...presets[button.dataset.block]];
      showBlock(false);
    });
  }
  panel.querySelector('#hear-block').addEventListener('click',()=>hear(result.textContent));
  showBlock(false);
  return {dismiss};
}
