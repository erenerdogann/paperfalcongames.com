const root = document.documentElement;

const THEME_COLORS = { dark: '#1b2024', light: '#dee3e4' };
const toggle = document.querySelector('.theme-toggle');
const themeColor = document.querySelector('meta[name="theme-color"]');

function describeTheme() {
  const theme = root.dataset.theme;
  toggle.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  themeColor.content = THEME_COLORS[theme];
}

if (toggle) {
  toggle.hidden = false;
  describeTheme();
  toggle.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem('theme', root.dataset.theme);
    } catch (error) {
    }
    describeTheme();
  });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) describeTheme();
  });
}
const topbar = document.querySelector('.topbar');
const side = document.querySelector('.side');
const facts = document.querySelector('.facts');
const wide = window.matchMedia('(min-width: 52.0625rem)');

function pin() {
  const bar = topbar.offsetHeight;
  if (side) {
    const art = side.firstElementChild.offsetHeight;
    side.classList.toggle('side--pinned', wide.matches && side.offsetHeight - art + bar <= window.innerHeight);
  }
  if (facts) facts.classList.toggle('facts--pinned', facts.scrollHeight + bar + 40 <= window.innerHeight);
}

if (topbar && (side || facts)) {
  window.addEventListener('resize', pin);
  window.addEventListener('load', pin);
  pin();
}
const marks = [];
for (const link of document.querySelectorAll('.sidenav a[href^="#"]')) {
  const section = document.getElementById(link.hash.slice(1));
  if (section) marks.push({ section, link });
}

if (marks.length) {
  let marked = null;
  let queued = false;
  let chosen = null;
  let chosenAt = null;
  const topOf = (section) =>
    (section.classList.contains('facts--pinned') ? section.parentElement : section).getBoundingClientRect().top;

  const reading = () => {
    const line = window.innerHeight * 0.4;
    let current = marks[0];
    let currentTop = topOf(current.section);
    for (const mark of marks.slice(1)) {
      const top = topOf(mark.section);
      if (top <= line && top > currentTop + 8) {
        current = mark;
        currentTop = top;
      }
    }
    if (window.innerHeight + window.scrollY >= root.scrollHeight - 2) current = marks.at(-1);
    return current;
  };

  const update = () => {
    queued = false;
    if (chosen) {
      if (chosenAt === null) chosenAt = window.scrollY;
      if (Math.abs(window.scrollY - chosenAt) > 2) chosen = null;
    }
    const current = chosen ?? reading();
    if (current === marked) return;
    if (marked) marked.link.removeAttribute('aria-current');
    current.link.setAttribute('aria-current', 'true');
    marked = current;
  };

  const queue = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  };

  for (const mark of marks) {
    mark.link.addEventListener('click', () => {
      chosen = mark;
      chosenAt = null;
      queue();
    });
  }
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  update();
}
const clips = document.querySelectorAll('video.clip');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const savingData = Boolean(navigator.connection && navigator.connection.saveData);

if (clips.length && !reducedMotion && !savingData && 'IntersectionObserver' in window) {
  const onScreen = new WeakSet();
  const pausedByReader = new WeakSet();

  const watcher = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const clip = entry.target;
        if (entry.isIntersecting) {
          onScreen.add(clip);
          if (!pausedByReader.has(clip)) clip.play().catch(() => {});
        } else {
          onScreen.delete(clip);
          clip.pause();
        }
      }
    },
    { threshold: 0.4 },
  );

  for (const clip of clips) {
    clip.addEventListener('pause', () => {
      if (onScreen.has(clip)) pausedByReader.add(clip);
    });
    clip.addEventListener('play', () => pausedByReader.delete(clip));
    watcher.observe(clip);
  }
}
const viewer = document.querySelector('.lightbox');
const shots = [...document.querySelectorAll('.shots a')];

if (viewer && shots.length && typeof viewer.showModal === 'function') {
  const stage = viewer.querySelector('.lightbox-stage');
  const count = viewer.querySelector('.lightbox-count');
  const caption = viewer.querySelector('.lightbox-caption');
  const original = viewer.querySelector('.lightbox-original');
  const image = document.createElement('img');
  stage.append(image);
  let current = 0;

  const show = (index) => {
    current = (index + shots.length) % shots.length;
    const shot = shots[current];
    image.src = shot.href;
    image.alt = shot.querySelector('img').alt;
    count.textContent = `${current + 1} / ${shots.length}`;
    caption.textContent = shot.dataset.caption;
    original.href = shot.dataset.original;
  };

  shots.forEach((shot, index) => {
    shot.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      show(index);
      viewer.showModal();
    });
  });

  viewer.addEventListener('click', (event) => {
    const step = event.target.closest('[data-step]');
    if (step) show(current + Number(step.dataset.step));
    else if (event.target.closest('[data-close]') || event.target === stage) viewer.close();
  });

  viewer.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') show(current - 1);
    if (event.key === 'ArrowRight') show(current + 1);
  });

  viewer.addEventListener('close', () => {
    image.removeAttribute('src');
  });
}
