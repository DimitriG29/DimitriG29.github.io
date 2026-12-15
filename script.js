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

// The PDF is made from a cloned copy of the live portfolio, so it stays in
// sync without maintaining a second, separately uploaded document.
const pdfButton = document.querySelector('[data-portfolio-pdf]');

if (pdfButton) {
  const defaultLabel = pdfButton.textContent;
  const note = document.querySelector('#portfolio-pdf-note');
  const libraryUrl = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';

  function loadPdfLibrary() {
    if (window.html2pdf) return Promise.resolve(window.html2pdf);
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = libraryUrl;
      script.async = true;
      script.onload = () => window.html2pdf ? resolve(window.html2pdf) : reject(new Error('PDF library unavailable'));
      script.onerror = () => reject(new Error('PDF library could not load'));
      document.head.appendChild(script);
    });
  }

  function waitForImages(element) {
    const images = Array.from(element.querySelectorAll('img'));
    images.forEach((image) => {
      const source = image.getAttribute('src');
      image.loading = 'eager';
      image.decoding = 'sync';
      if (source) image.src = new URL(source, window.location.href).href;
    });
    return Promise.all(images.map((image) => image.complete ? Promise.resolve() : new Promise((resolve) => {
      image.addEventListener('load', resolve, { once: true });
      image.addEventListener('error', resolve, { once: true });
    })));
  }

  function buildPdfSource() {
    const source = document.createElement('article');
    source.id = 'portfolio-pdf-source';
    source.setAttribute('aria-hidden', 'true');
    const updated = new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date());
    source.innerHTML = `
      <header class="portfolio-pdf-masthead">
        <div><b>Dimitri Gunawan</b><span>Mechanical Engineering Portfolio</span></div>
        <span>Updated ${updated}</span>
      </header>`;

    const add = (parent, tag, className, text) => {
      const element = document.createElement(tag);
      if (className) element.className = className;
      if (text) element.textContent = text;
      parent.appendChild(element);
      return element;
    };
    const imageFor = (container) => {
      const image = container.querySelector('img');
      const video = container.querySelector('video[poster]');
      const asset = image || video;
      if (!asset) return null;
      const src = asset.currentSrc || asset.getAttribute(image ? 'src' : 'poster');
      if (!src) return null;
      const result = document.createElement('img');
      result.src = new URL(src, window.location.href).href;
      result.alt = image?.alt || 'Portfolio project image';
      return result;
    };
    const addFigure = (parent, container) => {
      const image = imageFor(container);
      if (!image) return;
      const figure = add(parent, 'figure', 'pdf-figure');
      figure.appendChild(image);
      const caption = container.querySelector('figcaption');
      if (caption) add(figure, 'figcaption', '', caption.textContent.trim());
    };
    const addProject = (parent, project) => {
      const card = add(parent, 'article', 'pdf-project');
      add(card, 'h3', '', project.querySelector('h3')?.textContent.trim());
      add(card, 'p', 'pdf-spec-line', project.querySelector('.spec-line')?.textContent.trim());
      project.querySelectorAll('.project-copy p').forEach((paragraph) => add(card, 'p', '', paragraph.textContent.trim()));
      addFigure(card, project.querySelector('.project-layout') || project);
    };

    const hero = document.querySelector('.hero');
    const overview = add(source, 'section', 'pdf-intro');
    add(overview, 'h1', '', hero.querySelector('h1')?.textContent.trim());
    hero.querySelectorAll('.hero-copy > p:not(.hero-links)').forEach((paragraph) => add(overview, 'p', '', paragraph.textContent.trim()));
    addFigure(overview, hero.querySelector('.hero-figure'));

    const work = document.querySelector('#work');
    const workSection = add(source, 'section', 'pdf-section');
    add(workSection, 'h2', '', work.querySelector('.section-heading h2')?.textContent.trim());
    work.querySelectorAll(':scope > .project').forEach((project) => addProject(workSection, project));

    const analysis = document.querySelector('#analysis');
    const analysisSection = add(source, 'section', 'pdf-section');
    add(analysisSection, 'h2', '', analysis.querySelector('.section-heading h2')?.textContent.trim());
    const analysisFigures = add(analysisSection, 'div', 'pdf-figure-grid');
    analysis.querySelectorAll('.analysis-grid figure').forEach((figure) => addFigure(analysisFigures, figure));

    const experience = document.querySelector('#experience');
    const experienceSection = add(source, 'section', 'pdf-section');
    add(experienceSection, 'h2', '', experience.querySelector('.section-heading h2')?.textContent.trim());
    experience.querySelectorAll('.experience-list > article').forEach((item) => {
      const card = add(experienceSection, 'article', 'pdf-experience');
      add(card, 'h3', '', item.querySelector('h3')?.textContent.trim());
      add(card, 'p', '', item.querySelector('p')?.textContent.trim());
      addFigure(card, item);
    });

    const contact = document.querySelector('#contact');
    const contactSection = add(source, 'section', 'pdf-section pdf-contact');
    add(contactSection, 'h2', '', contact.querySelector('.section-heading h2')?.textContent.trim());
    contact.querySelectorAll('.contact-content p, .contact-content a').forEach((item) => add(contactSection, 'p', '', item.textContent.trim()));

    source.insertAdjacentHTML('beforeend', '<footer class="portfolio-pdf-footer"><span>dimitrigunawan.com</span><span>Portfolio</span></footer>');
    document.body.appendChild(source);
    return source;
  }

  pdfButton.addEventListener('click', async () => {
    let source;
    pdfButton.disabled = true;
    pdfButton.textContent = 'Building PDF…';
    note.textContent = 'Building a formatted PDF from the current portfolio content.';

    try {
      const html2pdf = await loadPdfLibrary();
      source = buildPdfSource();
      const fontsReady = document.fonts?.ready || Promise.resolve();
      await Promise.race([
        Promise.all([fontsReady, waitForImages(source)]),
        new Promise((resolve) => window.setTimeout(resolve, 12000))
      ]);
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

      await html2pdf().set({
        margin: [9, 9, 12, 9],
        filename: 'dimitri-gunawan-portfolio.pdf',
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, backgroundColor: '#f7f7f5', logging: false },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
        pagebreak: { mode: ['css', 'legacy'] }
      }).from(source).save();
      note.textContent = 'Downloaded a formatted PDF made from the current portfolio content.';
    } catch (error) {
      console.error('Unable to create portfolio PDF', error);
      note.textContent = 'The PDF could not be created. Check your connection and try again.';
      pdfButton.textContent = 'Try PDF download again';
    } finally {
      source?.remove();
      pdfButton.disabled = false;
      if (pdfButton.textContent !== 'Try PDF download again') pdfButton.textContent = defaultLabel;
    }
  });
}
