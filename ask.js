// Ask Max: a small floating chat that answers questions about Max.
// Questions go to a Google Apps Script web app, which asks Claude and logs the
// question anonymously to a sheet. Paste the web app URL (ends in /exec) below.
(() => {
  const ENDPOINT = 'https://script.google.com/macros/s/AKfycbzGAB-9ZXU-DjnUvDFZc7jVryrKn-Mu2AM2ejog5uKj83vMI5bqtnJAq6TWl_Q6_BTi/exec';
  const EMAIL = 'maxhkessler@gmail.com';
  const SUGGESTIONS = [
    'What does Max do at YouTube?',
    'What has he shipped?',
    'How does he grow teams?',
    'What does he build for fun?'
  ];

  const preview = /[?&]ask=1\b/.test(location.search);
  if (!ENDPOINT && !preview) return;

  const icon = {
    q: '<svg class="q" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5c-4.7 0-8.5 3.2-8.5 7.2 0 2.2 1.1 4.1 2.9 5.4l-.7 3.4 3.6-1.9c.9.2 1.8.3 2.7.3 4.7 0 8.5-3.2 8.5-7.2S16.7 3.5 12 3.5z"/><path d="M12 7.6l.8 1.9 1.9.8-1.9.8-.8 1.9-.8-1.9-1.9-.8 1.9-.8z" fill="currentColor" stroke-width="1"/></svg>',
    x: '<svg class="x" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    send: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
    lock: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/></svg>'
  };

  const root = document.createElement('div');
  root.className = 'ask';
  root.innerHTML = `
    <div class="ask-panel" role="dialog" aria-modal="false" aria-label="Ask about Max" id="askPanel">
      <div class="ask-head">
        <span class="dot" aria-hidden="true">M</span>
        <div><b>Ask about Max</b><small>An AI assistant that knows his work</small></div>
        <button class="ask-close" aria-label="Close">${icon.x.replace('class="x" ', '')}</button>
      </div>
      <div class="ask-log" aria-live="polite">
        <p class="ask-hello">Curious about Max? <span>Ask away.</span></p>
        <div class="ask-sugs">${SUGGESTIONS.map(s => `<button type="button">${s}</button>`).join('')}</div>
      </div>
      <div class="ask-foot">
        <form class="ask-form">
          <textarea rows="1" maxlength="400" placeholder="Ask a question" aria-label="Your question"></textarea>
          <button type="submit" aria-label="Send" disabled>${icon.send}</button>
        </form>
        <p class="ask-note">${icon.lock}<span>Questions are saved anonymously so Max can see what people ask. No names, emails or other personal info are collected, so please leave those out.</span></p>
      </div>
    </div>
    <button class="ask-fab" aria-label="Ask about Max" aria-expanded="false" aria-controls="askPanel">${icon.q}${icon.x}</button>
    <span class="ask-tip" aria-hidden="true">Ask about Max</span>`;
  document.body.appendChild(root);

  const $ = s => root.querySelector(s);
  const fab = $('.ask-fab'), panel = $('.ask-panel'), log = $('.ask-log'), form = $('.ask-form'), input = $('textarea'), send = form.querySelector('button'), sugs = $('.ask-sugs');
  const history = [];
  let busy = false;

  // Keep the site's slide controls (arrows, G, wheel, swipes) from reacting inside the chat.
  ['keydown', 'wheel', 'touchstart', 'touchmove', 'touchend'].forEach(t => root.addEventListener(t, e => e.stopPropagation(), { passive: true }));
  root.addEventListener('click', e => e.stopPropagation());

  const setOpen = open => {
    root.classList.toggle('open', open);
    fab.setAttribute('aria-expanded', open);
    fab.setAttribute('aria-label', open ? 'Close chat' : 'Ask about Max');
    if (open) setTimeout(() => input.focus({ preventScroll: true }), 260);
    else fab.focus({ preventScroll: true });
  };
  fab.onclick = () => setOpen(!root.classList.contains('open'));
  $('.ask-close').onclick = () => setOpen(false);
  root.addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false) });

  const grow = () => { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 100) + 'px'; send.disabled = busy || !input.value.trim() };
  input.addEventListener('input', grow);
  input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit() } });
  form.onsubmit = e => { e.preventDefault(); ask(input.value) };
  sugs.addEventListener('click', e => { const b = e.target.closest('button'); if (b) ask(b.textContent) });

  const add = (cls, text) => {
    const el = document.createElement('div');
    el.className = 'ask-msg ' + cls;
    el.textContent = text;
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
    return el;
  };

  const noDashes = s => s.replace(/\s*[\u2014\u2013\u2012\u2015]\s*/g, ', ').replace(/\s+-\s+/g, ', ').replace(/,\s*,/g, ',').trim();

  const offerEmail = question => {
    const card = document.createElement('div');
    card.className = 'ask-mail';
    const subject = 'A question from maxkessler.com';
    const href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(question + '\n\n')}`;
    card.innerHTML = `<p>Want to send this to Max as an email? It opens in your mail app so you can edit it first.</p><blockquote></blockquote><div class="row"><a href="${href}">Send email</a><button type="button">No thanks</button></div>`;
    card.querySelector('blockquote').textContent = question;
    card.querySelector('a').addEventListener('click', () => { card.classList.add('done'); card.querySelector('p').textContent = 'Opening your email app.' });
    card.querySelector('button').onclick = () => { card.classList.add('done'); card.querySelector('.row').remove(); card.querySelector('p').textContent = 'No problem. Ask anything else.' };
    log.appendChild(card);
    log.scrollTop = log.scrollHeight;
  };

  async function ask(raw) {
    const question = raw.trim().slice(0, 400);
    if (!question || busy) return;
    busy = true;
    input.focus({ preventScroll: true });
    sugs.remove();
    input.value = ''; grow();
    add('me', question);
    const typing = document.createElement('div');
    typing.className = 'ask-msg bot ask-typing';
    typing.setAttribute('aria-label', 'Thinking');
    typing.innerHTML = '<i></i><i></i><i></i>';
    log.appendChild(typing);
    log.scrollTop = log.scrollHeight;

    let answer, email = false;
    try {
      if (!ENDPOINT) {
        await new Promise(r => setTimeout(r, 900));
        answer = 'Preview mode. Once the backend is connected, Max’s assistant answers here.';
        email = /coffee|meet|hire|hiring|chat/i.test(question);
      } else {
        // text/plain keeps this a simple request, so the browser skips a CORS preflight
        const res = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ question, history }) });
        const data = await res.json();
        answer = data.answer; email = !!data.email;
      }
    } catch (err) {
      answer = 'That didn’t go through. Want to send it to Max by email instead?';
      email = true;
    }
    typing.remove();
    answer = noDashes(answer || 'Not sure about that one.');
    add('bot', answer);
    history.push({ role: 'user', text: question }, { role: 'assistant', text: answer });
    if (email) offerEmail(question);
    busy = false; grow();
  }
})();
