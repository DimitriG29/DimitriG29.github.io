const nav = document.querySelector('.nav-wrap');
const year = document.querySelector('#year');
year.textContent = new Date().getFullYear();

addEventListener('scroll', () => nav.classList.toggle('scrolled', scrollY > 16), { passive: true });

const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });

document.querySelectorAll('.reveal').forEach((element, index) => {
  element.style.transitionDelay = `${Math.min(index % 4, 2) * 80}ms`;
  observer.observe(element);
});

const emailStatus = document.querySelector('#email-status');

function copyEmailAddress(email) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(email);
  }

  const fallback = document.createElement('textarea');
  fallback.value = email;
  fallback.setAttribute('readonly', '');
  fallback.style.position = 'fixed';
  fallback.style.opacity = '0';
  document.body.append(fallback);
  fallback.select();
  document.execCommand('copy');
  fallback.remove();
  return Promise.resolve();
}

document.querySelectorAll('[data-copy-email]').forEach((action) => {
  action.addEventListener('click', () => {
    copyEmailAddress(action.dataset.copyEmail)
      .then(() => { emailStatus.textContent = 'Email copied — paste it into any mail app.'; })
      .catch(() => { emailStatus.textContent = 'Email: DimitriGunawan2029@gmail.com'; });
  });
});

// A dependency-free image viewer keeps CAD, Altium, and simulation visuals
// inspectable without sending visitors away from the portfolio.
const lightbox = document.querySelector('#image-lightbox');
const lightboxImage = lightbox?.querySelector('.lightbox-image');
const lightboxCaption = lightbox?.querySelector('.lightbox-caption');
const closeLightbox = lightbox?.querySelector('.lightbox-close');
let lightboxTrigger = null;

function closeImageLightbox() {
  if (!lightbox || lightbox.hidden) return;
  lightbox.hidden = true;
  document.body.classList.remove('lightbox-open');
  lightboxImage.removeAttribute('src');
  lightboxTrigger?.focus();
}

document.querySelectorAll('.zoomable').forEach((figure) => {
  const image = figure.querySelector('img');
  if (!image || !lightbox) return;

  figure.tabIndex = 0;
  figure.setAttribute('role', 'button');
  figure.setAttribute('aria-label', `Expand image: ${image.alt}`);

  const open = () => {
    lightboxTrigger = figure;
    lightboxImage.src = image.currentSrc || image.src;
    lightboxImage.alt = image.alt;
    lightboxCaption.textContent = figure.querySelector('figcaption')?.textContent.trim() || image.alt;
    lightbox.hidden = false;
    document.body.classList.add('lightbox-open');
    closeLightbox.focus();
  };

  figure.addEventListener('click', open);
  figure.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      open();
    }
  });
});

closeLightbox?.addEventListener('click', closeImageLightbox);
lightbox?.addEventListener('click', (event) => {
  if (event.target === lightbox) closeImageLightbox();
});
addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeImageLightbox();
});
