const tabs = [...document.querySelectorAll('.terminal-tabs a')];
const sectionLabel = document.querySelector('#terminal-section');
let activeTab = tabs[0];

function updateSection() {
  let id;
  try {
    id = decodeURIComponent(location.hash.slice(1));
  } catch {
    id = '';
  }
  const section = document.getElementById(id)?.closest('main > section');
  const selectedTab = tabs.find(tab => tab.hash === `#${section?.id}`) ?? tabs[0];
  if (selectedTab === activeTab) return;

  activeTab.removeAttribute('aria-current');
  selectedTab.setAttribute('aria-current', 'location');
  sectionLabel.textContent = selectedTab.getAttribute('aria-label');
  activeTab = selectedTab;
}

addEventListener('hashchange', updateSection);
updateSection();

let mouseHover = false;

function updateMouseHover(event) {
  const hovering = event.pointerType === 'mouse';
  if (hovering === mouseHover) return;

  mouseHover = hovering;
  document.documentElement.toggleAttribute('data-mouse-hover', hovering);
}

addEventListener('pointerover', updateMouseHover);
addEventListener('pointermove', updateMouseHover);
addEventListener('pointerdown', updateMouseHover);

function typePrompts() {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  if (reducedMotion.matches) return;

  const prompts = new Set(document.querySelectorAll('main > section > .terminal-prompt:first-child'));
  const ready = new Set();
  const active = new Map();
  let frame = null;
  let checkSkippedOutput = false;

  function finish(prompt) {
    active.get(prompt)?.overlay.remove();
    active.delete(prompt);
    prompt.removeAttribute('data-typing');
    prompts.delete(prompt);
    if (!prompts.size) {
      reducedMotion.removeEventListener('change', stopTyping);
      document.removeEventListener('focusin', revealFocusedOutput);
      removeEventListener('scroll', queueSkippedOutput);
      removeEventListener('resize', queueSkippedOutput);
    }
  }

  function stopTyping() {
    observer.disconnect();
    observer.takeRecords();
    if (frame !== null) cancelAnimationFrame(frame);
    for (const prompt of prompts) finish(prompt);
  }

  function revealWithoutTyping(prompt) {
    observer.unobserve(prompt);
    ready.delete(prompt);
    finish(prompt);
  }

  function revealFocusedOutput(event) {
    const section = event.target.closest('main > section');
    if (!section || section === event.target) return;

    const prompt = section.firstElementChild;
    if (prompts.has(prompt)) revealWithoutTyping(prompt);
  }

  function queueSkippedOutput() {
    checkSkippedOutput = true;
    if (frame === null) frame = requestAnimationFrame(type);
  }

  function type(now) {
    if (checkSkippedOutput) {
      checkSkippedOutput = false;
      for (const prompt of prompts) {
        if (!active.has(prompt)
          && prompt.getBoundingClientRect().bottom <= 0
          && prompt.parentElement.getBoundingClientRect().bottom > 0) {
          revealWithoutTyping(prompt);
        }
      }
    }

    for (const prompt of ready) {
      const { top, bottom } = prompt.getBoundingClientRect();
      observer.unobserve(prompt);
      if (bottom <= 0 || top >= innerHeight) {
        // Refresh the observer's sample if a jump hid the prompt before this frame.
        observer.observe(prompt);
        continue;
      }

      const text = prompt.textContent;
      const overlay = document.createElement('span');
      overlay.className = 'terminal-prompt-typed';
      prompt.append(overlay);
      active.set(prompt, { text, overlay, startedAt: now, count: 0 });
    }
    ready.clear();

    for (const [prompt, state] of active) {
      const count = Math.floor((now - state.startedAt) / 14);
      if (count >= state.text.length) {
        prompt.setAttribute('data-output-fade', '');
        finish(prompt);
      } else if (count !== state.count) {
        state.overlay.textContent = state.text.slice(0, count);
        state.count = count;
      }
    }
    frame = active.size ? requestAnimationFrame(type) : null;
  }

  const observer = new IntersectionObserver(entries => {
    for (const { target, intersectionRatio } of entries) {
      if (!prompts.has(target)) continue;
      if (intersectionRatio >= 0.01) ready.add(target);
      else ready.delete(target);
    }
    if (ready.size && frame === null) frame = requestAnimationFrame(type);
  }, { threshold: 0.01 });

  reducedMotion.addEventListener('change', stopTyping);
  document.addEventListener('focusin', revealFocusedOutput);
  addEventListener('scroll', queueSkippedOutput, { passive: true });
  addEventListener('resize', queueSkippedOutput);
  for (const prompt of prompts) {
    prompt.setAttribute('data-typing', '');
    observer.observe(prompt);
  }
  queueSkippedOutput();
}

typePrompts();
