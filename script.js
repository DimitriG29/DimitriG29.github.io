const year = document.querySelector('#year');
if (year) year.textContent = new Date().getFullYear();

const lightbox = document.querySelector('#image-lightbox');
const lightboxImage = lightbox?.querySelector('.lightbox-image');
const lightboxCaption = lightbox?.querySelector('.lightbox-caption');
const closeButton = lightbox?.querySelector('.lightbox-close');
let trigger = null;

function closeLightbox() {
  if (!lightbox || lightbox.hidden) return;
  lightbox.hidden = true;
  document.body.classList.remove('lightbox-open');
  lightboxImage.removeAttribute('src');
  trigger?.focus();
}

document.querySelectorAll('.zoomable').forEach((figure) => {
  const image = figure.querySelector('img');
  if (!image || !lightbox) return;

  figure.tabIndex = 0;
  figure.setAttribute('role', 'button');
  figure.setAttribute('aria-label', 'Expand image: ' + image.alt);

  const openLightbox = () => {
    trigger = figure;
    lightboxImage.src = image.currentSrc || image.src;
    lightboxImage.alt = image.alt;
    lightboxCaption.textContent = figure.querySelector('figcaption')?.textContent.trim() || image.alt;
    lightbox.hidden = false;
    document.body.classList.add('lightbox-open');
    closeButton.focus();
  };

  figure.addEventListener('click', openLightbox);
  figure.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openLightbox();
    }
  });
});

closeButton?.addEventListener('click', closeLightbox);
lightbox?.addEventListener('click', (event) => {
  if (event.target === lightbox) closeLightbox();
});
addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeLightbox();
});

// The PDF is exported from the currently rendered portfolio instead of from a
// separate asset, so its copy, figures, and specifications stay in sync.
const pdfButton = document.querySelector('[data-portfolio-pdf]');

if (pdfButton) {
  const defaultLabel = pdfButton.textContent;
  const waitForImage = (image) => new Promise((resolve) => {
    if (image.complete) return resolve();
    image.addEventListener('load', resolve, { once: true });
    image.addEventListener('error', resolve, { once: true });
  });

  pdfButton.addEventListener('click', async () => {
    pdfButton.disabled = true;
    pdfButton.textContent = 'Preparing PDF';

    const images = Array.from(document.images);
    images.forEach((image) => { image.loading = 'eager'; });
    const fontsReady = document.fonts?.ready || Promise.resolve();
    await Promise.race([
      Promise.all([fontsReady, ...images.map(waitForImage)]),
      new Promise((resolve) => window.setTimeout(resolve, 3000))
    ]);

    window.print();
    pdfButton.disabled = false;
    pdfButton.textContent = defaultLabel;
  });
}
