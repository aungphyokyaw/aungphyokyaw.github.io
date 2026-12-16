const buttons = document.querySelectorAll('[data-language]');
function setLanguage(language) {
  document.documentElement.lang = language;
  document.title = language === 'ja' ? 'アウンピョーチョー — ソフトウェアエンジニア' : 'Aung Phyo Kyaw — Software Engineer';
  buttons.forEach(button => button.setAttribute('aria-pressed', button.dataset.language === language));
}
buttons.forEach(button => button.addEventListener('click', () => {
  const language = button.dataset.language;
  setLanguage(language);
  const url = new URL(location.href);
  url.searchParams.set('lang', language);
  history.replaceState(null, '', url);
}));
if (new URLSearchParams(location.search).get('lang') === 'ja') setLanguage('ja');

const clock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Tokyo', hour: '2-digit', minute: '2-digit'
});
function showTime() {
  document.querySelector('time').textContent = clock.format(new Date()) + ' JST';
}
showTime();
setInterval(showTime, 10000);

for (const trigger of document.querySelectorAll('[data-project]')) {
  const dialog = document.getElementById(trigger.dataset.project);
  trigger.addEventListener('click', () => dialog.showModal());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
}

const review = document.getElementById('review');
review.addEventListener('change', () => {
  const ring = document.querySelector('#audit .ring');
  const progress = review.checked ? '100%' : '75%';
  ring.style.setProperty('--reviewed', progress);
  ring.querySelector('strong').textContent = progress;
});

for (const wave of document.querySelectorAll('.wave')) {
  for (let index = 0; index < 74; index++) {
    const bar = document.createElement('i');
    const envelope = Math.abs(Math.sin(index * .174) * Math.sin(index * .065));
    bar.style.height = 8 + envelope * (65 + Math.sin(index * 5) * 27) + '%';
    wave.append(bar);
  }
}

const play = document.getElementById('play');
const call = document.getElementById('call');
const display = call.querySelector('.transcript');
const transcript = {
  en: ['Caller: Hi,', ' I’m calling about my order.', ' Can I change the delivery date?', '\nAgent: Of course.', ' Could I have your order number?', '\nCaller: Yes,', ' it’s 4821.'],
  ja: ['お客様「こんにちは。', '注文の件ですが、', '配達日は変更できますか？」', '\n担当者「はい。', '注文番号を教えていただけますか？」', '\nお客様「はい、', '4821です。」']
};
let timer;
function stopPlayback() {
  clearInterval(timer);
  play.disabled = false;
  call.classList.remove('playing');
}
play.addEventListener('click', () => {
  const lines = transcript[document.documentElement.lang];
  display.textContent = lines[0];
  play.disabled = true;
  call.classList.add('playing');
  const started = performance.now();
  timer = setInterval(() => {
    const elapsed = Math.min(12, (performance.now() - started) / 1000);
    const count = Math.floor(elapsed / 12 * lines.length) + 1;
    display.textContent = lines.slice(0, count).join('');
    call.style.setProperty('--progress', elapsed / 12 * 100 + '%');
    if (elapsed === 12) stopPlayback();
  }, 100);
});
call.addEventListener('close', () => {
  stopPlayback();
  display.textContent = '';
  call.style.removeProperty('--progress');
});
