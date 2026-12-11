const tabs = [...document.querySelectorAll('.terminal-tabs a')];
const sectionLabel = document.querySelector('#terminal-section');
let activeTab = tabs[0];

function updateSection() {
  let hash;
  try {
    hash = decodeURIComponent(location.hash);
  } catch {
    hash = '';
  }
  const selectedTab = tabs.find(tab => tab.hash === hash) ?? tabs[0];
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
