const root = document.documentElement;
const theme = document.querySelector('.theme');
function setTheme(value) {
  root.dataset.theme = value;
  theme.setAttribute('aria-pressed', value === 'dark');
  document.querySelector('[name=theme-color]').content = value === 'dark' ? '#111319' : '#ffffff';
}
theme.hidden = false;
try { if (localStorage.getItem('vb-c-theme') === 'dark') setTheme('dark'); } catch {}
theme.addEventListener('click', () => {
  setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');
  try { localStorage.setItem('vb-c-theme', root.dataset.theme); } catch {}
});

// The same anchors serve the full navigation and the mobile menu.
const bar = document.querySelector('.bar');
const menu = bar.querySelector('.menu');
const navigation = [...bar.querySelectorAll('nav a')];
const sections = [...document.querySelectorAll('main > section[id]')].filter(section => section.id !== 'role');
function toggleMenu(open) {
  bar.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', open);
}
bar.classList.add('has-menu');
menu.hidden = false;
menu.addEventListener('click', () => {
  const opening = !bar.classList.contains('open');
  toggleMenu(opening);
  if (opening) navigation[0].focus({preventScroll:true});
});
document.addEventListener('click', e => {
  if (bar.classList.contains('open') && !menu.contains(e.target)) toggleMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && bar.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});
bar.addEventListener('focusout', e => {
  if (e.relatedTarget && !bar.contains(e.relatedTarget)) toggleMenu(false);
});

let activeLink;
function markSection() {
  const anchor = Math.min(180, window.innerHeight * .32);
  let section;
  for (const item of sections) {
    if (item.getBoundingClientRect().top > anchor) break;
    section = item;
  }
  if (window.scrollY + window.innerHeight >= root.scrollHeight - 2) section = sections[sections.length - 1];
  const next = section && navigation.find(link => link.hash === '#' + section.id);
  if (activeLink === next) return;
  activeLink?.removeAttribute('aria-current');
  next?.setAttribute('aria-current', 'location');
  activeLink = next;
}
window.addEventListener('scroll', markSection, {passive:true});
window.addEventListener('resize', markSection);
window.addEventListener('load', markSection);

const cards = [...document.querySelectorAll('.gallery article')];
const filters = document.querySelector('.filters');
const buttons = [...filters.querySelectorAll('button')];
const dialog = document.querySelector('dialog');
const story = dialog.querySelector('.story');
const announcement = document.querySelector('.work [role=status]');
const closeButton = dialog.querySelector('.close');
const work = document.querySelector('#work');
const nextButton = dialog.querySelector('.next');
const copyButton = dialog.querySelector('.copy');
const canOpen = typeof dialog.showModal === 'function';
const browseAll = work.querySelector('.browse-all');
const matches = (card, value) => value === 'featured' ? card.hasAttribute('data-featured') :
  value === 'all' || card.dataset.category === value;
let current, category = 'featured', returnFocus;
const visible = () => cards.filter(card => !card.hidden);
const galleryHash = () => category === 'featured' ? '#work' : '#work-' + category;
function filter(value) {
  category = value;
  for (const button of buttons) button.setAttribute('aria-pressed', button.dataset.category === value);
  for (const card of cards) card.hidden = !matches(card, value);
  browseAll.hidden = value !== 'featured';
  const total = visible().length;
  announcement.textContent = total + (total === 1 ? ' project' : ' projects') + ' shown';
}
function setHash(hash, push = false, state = null) {
  try {
    history[push ? 'pushState' : 'replaceState'](state, '', hash);
  } catch { location.hash = hash; }
}
const compact = work.querySelector('.compact');
compact.hidden = false;
compact.addEventListener('click', () => {
  const condensed = work.querySelector('.gallery').classList.toggle('condensed');
  compact.setAttribute('aria-pressed', condensed);
  work.scrollIntoView({block:'start'});
});
for (const button of buttons) {
  const badge = document.createElement('span');
  badge.textContent = cards.filter(card => matches(card, button.dataset.category)).length;
  badge.setAttribute('aria-hidden', 'true');
  button.append(badge);
  button.addEventListener('click', () => {
    filter(button.dataset.category);
    setHash(galleryHash());
    work.scrollIntoView({block:'start'});
  });
}

browseAll.addEventListener('click', () => {
  const firstExtra = cards.find(card => card.hidden);
  filter('all');
  setHash(galleryHash());
  if (firstExtra) {
    firstExtra.querySelector('.read,summary').focus({preventScroll:true});
    firstExtra.scrollIntoView({block:'start'});
  }
});

function setupCheck(panel) {
  panel.hidden = false;
  const choices = panel.querySelectorAll('button');
  choices.forEach((choice, i) => choice.onclick = () => {
    choices.forEach(b => b.setAttribute('aria-pressed', b === choice));
    panel.querySelector('[role=status]').textContent =
      (i ? 'Good catch. ' : 'Check the platform first. ') +
      'The release affected the Android app, but the drop was on mobile web. Timing alone cannot establish a cause. I would check which mobile web channels lost traffic next.';
  });
}
function setupComparison(figure) {
  const chart = figure.querySelector('.bars');
  const choices = figure.querySelector('.choices');
  // Source all values and units from the accessible table below.
  for (const row of story.querySelectorAll('tbody tr')) {
    const [metric, before, after] = Array.from(row.cells, c => c.textContent);
    const limit = Math.max(parseFloat(before), parseFloat(after));
    const button = document.createElement('button');
    button.textContent = metric;
    choices.append(button);
    button.onclick = () => {
      for (const b of choices.children) b.setAttribute('aria-pressed', b === button);
      chart.replaceChildren();
      for (const [label, value] of [['Baseline', before], ['Revised', after]]) {
        const bar = document.createElement('div');
        const fill = document.createElement('i');
        fill.style.setProperty('--size', (100 * parseFloat(value) / limit) + '%');
        const number = document.createElement('strong');
        number.textContent = value;
        bar.append(label, fill, number);
        chart.append(bar);
      }
      figure.querySelector('figcaption').textContent = metric + ' fell ' +
        (100 * (1 - parseFloat(after) / parseFloat(before))).toFixed(1) + '%';
    };
  }
  choices.firstElementChild.click();
  figure.hidden = false;
}

function openProject(card) {
  if (!canOpen) {
    if (card.hidden) filter('all');
    card.querySelector('details').open = true;
    card.scrollIntoView();
    return;
  }
  if (!dialog.open) returnFocus = document.activeElement;
  if (card.hidden) filter('all');
  current = card;
  const details = card.querySelector('details').cloneNode(true);
  details.querySelector('summary').remove();
  const title = document.createElement('h2');
  title.textContent = card.querySelector('h3').textContent;
  title.id = 'project-name';
  dialog.querySelector('.modal-top span').textContent = Array.from(card.querySelector('.meta').childNodes, node => node.textContent.trim()).join(' · ');
  story.replaceChildren(title,
    card.querySelector('h3 + p').cloneNode(true), ...[...card.querySelectorAll('.stack')].map(el => el.cloneNode(true)), ...details.childNodes);
  const check = story.querySelector('.check');
  const compare = story.querySelector('.compare');
  if (check) setupCheck(check);
  if (compare) setupComparison(compare);
  const list = visible();
  const next = list[(list.indexOf(card) + 1) % list.length];
  nextButton.hidden = list.length < 2;
  nextButton.textContent = 'Next · ' + next.querySelector('.meta').firstChild.textContent.trim() + ' →';
  nextButton.onclick = () => { setHash('#' + next.id, false, history.state); openProject(next); };
  copyButton.hidden = location.protocol === 'file:';
  copyButton.textContent = 'Copy link';
  dialog.querySelector(':scope > [role=status]').textContent = '';
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  closeButton.focus({preventScroll:true});
}
function dismiss() {
  if (!dialog.open) return;
  dialog.close();
  story.replaceChildren();
  if (returnFocus && returnFocus !== document.body) returnFocus.focus({preventScroll:true});
  current = null;
}
function closeProject() {
  if (history.state?.project) history.back();
  else {
    setHash(galleryHash());
    const trigger = current.querySelector('.read');
    dismiss();
    trigger.focus({preventScroll:true});
    trigger.closest('article').scrollIntoView({block:'center'});
  }
}
closeButton.onclick = closeProject;
dialog.addEventListener('cancel', e => { e.preventDefault(); closeProject(); });
dialog.addEventListener('click', e => {
  if (e.target !== dialog) return;
  const r = dialog.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeProject();
});
copyButton.onclick = async () => {
  const url = location.origin + location.pathname + location.hash;
  try {
    await navigator.clipboard.writeText(url);
    copyButton.textContent = 'Copied ✓';
    dialog.querySelector(':scope > [role=status]').textContent = 'Project link copied';
  } catch { window.prompt('Copy this project link', url); }
};
function visit(card) {
  if (!location.hash.startsWith('#card-') && location.hash !== galleryHash()) setHash(galleryHash());
  setHash('#' + card.id, true, {project:true, category});
  openProject(card);
}

// Card links reveal the poster in context. Existing case study URLs still open the dialog.
function showCard(brief) {
  const card = brief.closest('article');
  filter(card.dataset.category);
  work.querySelector('.gallery').classList.remove('condensed');
  compact.setAttribute('aria-pressed', 'false');
  brief.focus({preventScroll:true});
  brief.scrollIntoView({block:'start'});
  const tint = getComputedStyle(root).getPropertyValue('--wash').trim();
  const highlight = {backgroundColor:tint, boxShadow:'0 0 0 9px ' + tint};
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  brief.animate?.(reduced ? [highlight, highlight] : [
    highlight, {...highlight, offset:.72}, {backgroundColor:'transparent', boxShadow:'0 0 0 9px transparent'}
  ], reduced ? 1200 : 2200);
}
for (const link of document.querySelectorAll('[data-project]')) {
  link.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    if (location.hash !== link.hash) setHash(link.hash, true);
    showCard(document.querySelector(link.hash));
  });
}
if (canOpen) {
  for (const card of cards) {
    const details = card.querySelector('details');
    const trigger = document.createElement('button');
    trigger.className = 'read';
    trigger.textContent = details.querySelector('summary').textContent;
    trigger.setAttribute('aria-label', trigger.textContent + ' – ' + card.querySelector('h3').textContent);
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.addEventListener('click', () => visit(card));
    details.before(trigger);
    details.hidden = true;
  }
}
function followLink() {
  const hash = location.hash.slice(1);
  const card = cards.find(item => item.id === hash);
  const group = buttons.find(button => 'work-' + button.dataset.category === hash);
  if (card) {
    if (history.state?.category) filter(history.state.category);
    openProject(card);
  } else {
    const wasOpen = dialog.open;
    dismiss();
    const brief = hash.startsWith('card-') && document.getElementById(hash);
    if (brief && !wasOpen) {
      showCard(brief);
    } else if (group || hash === 'work') {
      filter(group ? group.dataset.category : 'featured');
      if (group && !wasOpen) work.scrollIntoView();
    }
  }
}
filters.hidden = false;
filter('featured');
window.addEventListener('hashchange', followLink);
followLink();
