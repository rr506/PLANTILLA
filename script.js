// Shared modal controller used by all pages
class ModalController {
  constructor(root) {
    this.root = root;
    this.active = false;
    this.bindEvents();
  }

  bindEvents() {
    this.root.addEventListener('click', (event) => {
      if (event.target === this.root) {
        this.close();
      }
    });
    this.root.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => this.close());
    });
  }

  open(onOpen) {
    if (typeof onOpen === 'function') {
      onOpen();
    }
    this.root.classList.add('active');
    this.active = true;
  }

  close() {
    if (!this.active) {
      return;
    }
    const iframe = this.root.querySelector('iframe[data-reset-on-close="true"]');
    if (iframe) {
      iframe.src = iframe.dataset.src || '';
    }
    this.root.classList.remove('active');
    this.active = false;
  }
}

const modalRegistry = {};

function initModals() {
  document.querySelectorAll('[data-modal]').forEach((modalElement) => {
    const id = modalElement.getAttribute('data-modal');
    modalRegistry[id] = new ModalController(modalElement);
  });

  document.querySelectorAll('[data-open-modal]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const target = trigger.getAttribute('data-open-modal');
      const controller = modalRegistry[target];
      if (!controller) {
        return;
      }

      if (target === 'videoModal') {
        const iframe = controller.root.querySelector('iframe');
        const url = trigger.dataset.videoUrl || iframe.dataset.src;
        if (iframe && url) {
          iframe.dataset.src = url;
          controller.open(() => {
            iframe.src = url;
          });
          return;
        }
      }

      if (target === 'imageModal') {
        const img = controller.root.querySelector('[data-modal-image]');
        if (img && trigger.dataset.fullsize) {
          img.src = trigger.dataset.fullsize;
          img.alt = trigger.dataset.imageAlt || 'Memory photo';
        }
        const captionEl = controller.root.querySelector('[data-modal-caption]');
        if (captionEl) {
          captionEl.textContent = trigger.dataset.caption || '';
        }
      }

      controller.open();
    });
  });
}

function initLoginFlow() {
  const loginForm = document.getElementById('loginForm');
  if (!loginForm) {
    return;
  }
  const feedback = document.getElementById('loginFeedback');

  loginForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const formData = new FormData(loginForm);
    const email = formData.get('email');
    const password = formData.get('password');

    if (!email || !password) {
      if (feedback) {
        feedback.textContent = 'Please fill in both fields to continue the surprise.';
      }
      return;
    }

    if (feedback) {
      feedback.textContent = '';
    }
    window.location.href = 'home.html';
  });
}

function initGalleryModule() {
  const gallery = document.querySelector('[data-gallery]');
  if (!gallery) {
    return;
  }

  const commentState = new Map();
  let activeImageId = null;
  const imageModal = modalRegistry.imageModal;
  const modalLog = document.querySelector('#imageModalComments');
  const modalForm = document.querySelector('#imageModalForm');
  const modalTextarea = document.querySelector('#imageModalNote');

  function renderComments(container, comments) {
    if (!container) {
      return;
    }
    container.innerHTML = '';
    if (!comments || comments.length === 0) {
      container.innerHTML = '<p>Add your first sweet note for this memory. <3</p>';
      return;
    }
    comments.forEach((comment) => {
      const p = document.createElement('p');
      p.textContent = `• ${comment}`;
      container.appendChild(p);
    });
  }

  function getComments(id) {
    if (!commentState.has(id)) {
      commentState.set(id, []);
    }
    return commentState.get(id);
  }

  gallery.querySelectorAll('.gallery-card').forEach((card, index) => {
    const id = card.dataset.memoryId || `memory-${index}`;
    card.dataset.memoryId = id;
    const log = card.querySelector('.comment-log');
    renderComments(log, getComments(id));

    const trigger = card.querySelector('[data-open-modal="imageModal"]');
    if (trigger && imageModal) {
      trigger.addEventListener('click', () => {
        activeImageId = id;
        const comments = getComments(id);
        renderComments(modalLog, comments);
        if (modalTextarea) {
          modalTextarea.value = '';
        }
      }, { capture: true });
    }
  });

  if (modalForm && modalTextarea && imageModal) {
    modalForm.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!activeImageId) {
        return;
      }
      const note = modalTextarea.value.trim();
      if (!note) {
        return;
      }
      const comments = getComments(activeImageId);
      comments.push(note);
      const relatedCard = gallery.querySelector(`[data-memory-id="${activeImageId}"]`);
      if (relatedCard) {
        const cardLog = relatedCard.querySelector('.comment-log');
        renderComments(cardLog, comments);
      }
      renderComments(modalLog, comments);
      modalTextarea.value = '';
    });
  }
}

function initMusicModule() {
  const player = document.getElementById('audioPlayer');
  if (!player) {
    return;
  }
  const playBtn = document.querySelector('[data-player-action="toggle"]');
  const nextBtn = document.querySelector('[data-player-action="next"]');
  const prevBtn = document.querySelector('[data-player-action="prev"]');
  const volumeSlider = document.querySelector('[data-player-volume]');
  const trackCards = Array.from(document.querySelectorAll('[data-track-index]'));

  if (!playBtn || trackCards.length === 0) {
    return;
  }

  const playlist = trackCards.map((card) => ({
    src: card.dataset.audioSrc,
    title: card.querySelector('[data-track-title]')?.textContent || 'Untitled',
    message: card.querySelector('[data-track-message]')?.textContent || ''
  }));

  let currentIndex = 0;
  let isPlaying = false;

  function highlightActiveCard() {
    trackCards.forEach((card, cardIndex) => {
      if (cardIndex === currentIndex) {
        card.classList.add('active');
      } else {
        card.classList.remove('active');
      }
    });
  }

  function loadTrack(index) {
    const track = playlist[index];
    if (!track || !track.src) {
      return;
    }
    player.src = track.src;
    currentIndex = index;
    highlightActiveCard();
  }

  function togglePlayback() {
    if (!player.src) {
      loadTrack(currentIndex);
    }
    if (player.paused) {
      player.play().catch(() => undefined);
      isPlaying = true;
      playBtn.textContent = 'Pause';
    } else {
      player.pause();
      isPlaying = false;
      playBtn.textContent = 'Play';
    }
  }

  function step(delta) {
    const nextIndex = (currentIndex + delta + playlist.length) % playlist.length;
    loadTrack(nextIndex);
    if (isPlaying) {
      player.play().catch(() => undefined);
    }
  }

  playBtn.addEventListener('click', togglePlayback);
  nextBtn?.addEventListener('click', () => step(1));
  prevBtn?.addEventListener('click', () => step(-1));
  player.addEventListener('ended', () => step(1));

  volumeSlider?.addEventListener('input', (event) => {
    const value = Number(event.target.value);
    player.volume = Number.isFinite(value) ? value : 1;
  });

  trackCards.forEach((card, index) => {
    card.addEventListener('click', () => {
      loadTrack(index);
      if (isPlaying) {
        player.play().catch(() => undefined);
      }
    });
  });

  loadTrack(0);
  highlightActiveCard();
}

function bootstrap() {
  initModals();
  initLoginFlow();
  initGalleryModule();
  initMusicModule();
}

document.addEventListener('DOMContentLoaded', bootstrap);
