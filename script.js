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

if (false && pdfButton) {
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

/* Direct PDF composition avoids browser canvas capture entirely. The content
   and figures still come from the live portfolio, but jsPDF writes them into
   the document itself instead of screenshotting an HTML clone. */
const directPdfButton = document.querySelector('[data-portfolio-pdf]');

if (directPdfButton) {
  const defaultLabel = directPdfButton.textContent;
  const note = document.querySelector('#portfolio-pdf-note');
  const libraryUrl = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';

  const loadJsPdf = () => window.jspdf?.jsPDF ? Promise.resolve(window.jspdf.jsPDF) : new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = libraryUrl;
    script.async = true;
    script.onload = () => window.jspdf?.jsPDF ? resolve(window.jspdf.jsPDF) : reject(new Error('PDF library unavailable'));
    script.onerror = () => reject(new Error('PDF library could not load'));
    document.head.appendChild(script);
  });

  const clean = (value) => value?.replace(/\s+/g, ' ').trim() || '';
  const loadPortfolioFonts = async (doc) => {
    const fonts = [
      ['IBMPlexSans-Regular.ttf', 'normal'],
      ['IBMPlexSans-SemiBold.ttf', 'bold']
    ];
    try {
      await Promise.all(fonts.map(async ([file, style]) => {
        const response = await fetch(`https://github.com/IBM/plex/raw/main/packages/plex-sans/fonts/complete/ttf/${file}`);
        if (!response.ok) throw new Error(`Could not load ${file}`);
        const bytes = new Uint8Array(await response.arrayBuffer());
        let binary = '';
        bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
        doc.addFileToVFS(file, btoa(binary));
        doc.addFont(file, 'IBMPlexSans', style);
      }));
      return 'IBMPlexSans';
    } catch (error) {
      console.warn('Using PDF font fallback', error);
      return 'helvetica';
    }
  };
  const figureSource = (container) => {
    const image = container?.querySelector('img');
    const video = container?.querySelector('video[poster]');
    const asset = image || video;
    const source = asset?.currentSrc || asset?.getAttribute(image ? 'src' : 'poster');
    return source ? new URL(source, window.location.href).href : '';
  };
  const imageData = async (container) => {
    const source = figureSource(container);
    if (!source) return null;
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.src = source;
    await (image.decode ? image.decode() : new Promise((resolve, reject) => { image.onload = resolve; image.onerror = reject; }));
    const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    const context = canvas.getContext('2d');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return { data: canvas.toDataURL('image/jpeg', .9), ratio: canvas.width / canvas.height };
  };

  directPdfButton.addEventListener('click', async () => {
    directPdfButton.disabled = true;
    directPdfButton.textContent = 'Building PDF…';
    note.textContent = 'Building a formatted PDF from the current portfolio content.';

    try {
      const JsPdf = await loadJsPdf();
      const doc = new JsPdf({ unit: 'mm', format: 'a4', orientation: 'portrait' });
      const fontFamily = await loadPortfolioFonts(doc);
      const margin = 14;
      const width = 182;
      const bottom = 282;
      const ink = [28, 28, 26];
      const muted = [98, 98, 93];
      const accent = [36, 76, 98];
      const wash = [236, 241, 243];
      let y = 18;
      const newPage = () => {
        doc.addPage();
        doc.setDrawColor(...accent);
        doc.setLineWidth(.65);
        doc.line(margin, 12, margin + width, 12);
        y = 19;
      };
      const ensure = (height) => { if (y + height > bottom) newPage(); };
      const write = (value, size = 10, style = 'normal', color = [28, 28, 26], gap = 4) => {
        const text = clean(value);
        if (!text) return;
        doc.setFont(fontFamily, style);
        doc.setFontSize(size);
        doc.setTextColor(...color);
        const lines = doc.splitTextToSize(text, width);
        const lineHeight = size * .43;
        ensure(lines.length * lineHeight + gap);
        doc.text(lines, margin, y);
        y += lines.length * lineHeight + gap;
      };
      const rule = () => { ensure(5); doc.setDrawColor(212, 212, 208); doc.setLineWidth(.25); doc.line(margin, y, margin + width, y); y += 5; };
      const addFigure = async (container) => {
        try {
          const asset = await imageData(container);
          if (!asset) return;
          const maxHeight = 78;
          let height = width / asset.ratio;
          let imageWidth = width;
          if (height > maxHeight) {
            height = maxHeight;
            imageWidth = height * asset.ratio;
          }
          ensure(height + 10);
          doc.setFillColor(247, 247, 245);
          doc.rect(margin, y, width, height, 'F');
          doc.addImage(asset.data, 'JPEG', margin + (width - imageWidth) / 2, y, imageWidth, height, undefined, 'FAST');
          doc.setDrawColor(212, 212, 208);
          doc.rect(margin, y, width, height);
          y += height + 6;
          write(container?.querySelector('figcaption')?.textContent, 8, 'normal', muted, 8);
        } catch (error) {
          console.warn('Skipped PDF image', error);
        }
      };
      const heading = (text) => {
        rule();
        ensure(17);
        doc.setFillColor(...wash);
        doc.roundedRect(margin, y, width, 13, 1.5, 1.5, 'F');
        doc.setFont(fontFamily, 'bold');
        doc.setFontSize(16);
        doc.setTextColor(...accent);
        doc.text(clean(text), margin + 5, y + 8.5);
        y += 17;
      };
      const projectTitle = (title, specification) => {
        ensure(18);
        doc.setFillColor(248, 248, 246);
        doc.roundedRect(margin, y, width, 14, 1.5, 1.5, 'F');
        doc.setFont(fontFamily, 'bold');
        doc.setFontSize(13);
        doc.setTextColor(...ink);
        doc.text(clean(title), margin + 4, y + 5.7);
        doc.setFont(fontFamily, 'normal');
        doc.setFontSize(8);
        doc.setTextColor(...muted);
        doc.text(doc.splitTextToSize(clean(specification), width - 8), margin + 4, y + 10);
        y += 18;
      };

      write('Dimitri Gunawan', 26, 'bold', ink, 2);
      write('Mechanical Engineering Portfolio', 10, 'normal', muted, 8);
      const hero = document.querySelector('.hero');
      hero?.querySelectorAll('.hero-copy > p:not(.hero-links)').forEach((paragraph) => write(paragraph.textContent, 11, 'normal', [58, 58, 53], 5));
      await addFigure(hero?.querySelector('.hero-figure'));

      const work = document.querySelector('#work');
      heading(work?.querySelector('.section-heading h2')?.textContent || 'Selected Work');
      for (const project of work?.querySelectorAll(':scope > .project') || []) {
        projectTitle(project.querySelector('h3')?.textContent, project.querySelector('.spec-line')?.textContent);
        project.querySelectorAll('.project-copy p').forEach((paragraph) => write(paragraph.textContent, 10, 'normal', [58, 58, 53], 4));
        await addFigure(project.querySelector('.project-layout'));
      }

      const analysis = document.querySelector('#analysis');
      heading(analysis?.querySelector('.section-heading h2')?.textContent || 'CAD & Thermal Analysis');
      for (const figure of analysis?.querySelectorAll('.analysis-grid figure') || []) await addFigure(figure);

      const experience = document.querySelector('#experience');
      heading(experience?.querySelector('.section-heading h2')?.textContent || 'Experience');
      for (const item of experience?.querySelectorAll('.experience-list > article') || []) {
        write(item.querySelector('h3')?.textContent, 12, 'bold', [28, 28, 26], 2);
        write(item.querySelector('p')?.textContent, 10, 'normal', [58, 58, 53], 5);
        await addFigure(item);
      }

      const contact = document.querySelector('#contact');
      ensure(50);
      heading(contact?.querySelector('.section-heading h2')?.textContent || 'Contact');
      write(contact?.querySelector('.contact-content p')?.textContent, 10, 'normal', [58, 58, 53], 7);
      const links = Array.from(contact?.querySelectorAll('.contact-content a') || []);
      const cardHeight = Math.max(20, links.length * 10 + 8);
      ensure(cardHeight + 4);
      doc.setFillColor(...wash);
      doc.roundedRect(margin, y, width, cardHeight, 1.5, 1.5, 'F');
      links.forEach((link, index) => {
        const linkY = y + 7 + index * 10;
        doc.setFont(fontFamily, 'bold');
        doc.setFontSize(10);
        doc.setTextColor(...accent);
        doc.textWithLink(clean(link.textContent), margin + 5, linkY, { url: link.href });
        doc.setDrawColor(...accent);
        doc.setLineWidth(.2);
        const textWidth = doc.getTextWidth(clean(link.textContent));
        doc.line(margin + 5, linkY + 1.1, margin + 5 + textWidth, linkY + 1.1);
      });
      y += cardHeight + 7;

      const pages = doc.getNumberOfPages();
      for (let page = 1; page <= pages; page += 1) {
        doc.setPage(page);
        doc.setFont(fontFamily, 'normal');
        doc.setFontSize(8);
        doc.setTextColor(98, 98, 93);
        doc.text(`Dimitri Gunawan · Portfolio · ${page}/${pages}`, margin, 290);
      }
      doc.save('dimitri-gunawan-portfolio.pdf');
      note.textContent = 'Downloaded a formatted PDF made from the current portfolio content.';
    } catch (error) {
      console.error('Unable to create portfolio PDF', error);
      note.textContent = 'The PDF could not be created. Check your connection and try again.';
      directPdfButton.textContent = 'Try PDF download again';
    } finally {
      directPdfButton.disabled = false;
      if (directPdfButton.textContent !== 'Try PDF download again') directPdfButton.textContent = defaultLabel;
    }
  });
}
