(function initFancyboxPdfJs() {
  if (typeof Fancybox === 'undefined' || typeof pdfjsLib === 'undefined') return;

  pdfjsLib.GlobalWorkerOptions.workerSrc =
    'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('.js-pdf-modal');
    if (!trigger) return;

    const pdfUrl = trigger.getAttribute('href');
    if (!pdfUrl) return;

    e.preventDefault();

    let pdfDoc = null;
    let observer = null;

    Fancybox.show(
      [
        {
          html: `
              <div class="pdf-viewer-wrap" data-lenis-prevent>
                <div class="pdf-viewer-loader">Загрузка меню...</div>
                <div class="pdf-viewer-pages"></div>
              </div>
            `,
          type: 'html',
        },
      ],
      {
        mainClass: 'fancybox-pdf-custom',
        dragToClose: false,
        wheel: false,
        Panzoom: false,
        Carousel: {
          Navigation: false,
          gestures: false,
        },
        on: {
          init: () => {
            if (typeof lenis !== 'undefined') lenis.stop();
          },
          done: async (fancybox, slide) => {
            const wrap = slide.el.querySelector('.pdf-viewer-wrap');
            const pagesContainer = slide.el.querySelector('.pdf-viewer-pages');
            const loader = slide.el.querySelector('.pdf-viewer-loader');
            if (!wrap || !pagesContainer || pagesContainer.dataset.initialized) return;
            pagesContainer.dataset.initialized = 'true';

            ['wheel', 'touchstart', 'touchmove', 'pointerdown'].forEach((evt) => {
              wrap.addEventListener(evt, (ev) => ev.stopPropagation(), { passive: true });
            });

            try {
              pdfDoc = await pdfjsLib.getDocument(pdfUrl).promise;
              if (loader) loader.remove();

              const firstPage = await pdfDoc.getPage(1);
              const baseViewport = firstPage.getViewport({ scale: 1 });
              const aspectRatio = baseViewport.height / baseViewport.width;
              const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

              const renderSinglePage = async (pageSlot) => {
                if (pageSlot.dataset.rendered || !pdfDoc) return;
                pageSlot.dataset.rendered = 'true';

                // Замеряем актуальную ширину именно самого слота в момент рендера
                const slotWidth = pageSlot.getBoundingClientRect().width || pagesContainer.clientWidth;
                if (!slotWidth) return;

                const pageNum = Number(pageSlot.dataset.pageNum);
                const page = await pdfDoc.getPage(pageNum);
                const unscaled = page.getViewport({ scale: 1 });

                // Точный масштаб под текущую ширину слота
                const scale = (slotWidth / unscaled.width) * dpr;
                const viewport = page.getViewport({ scale });

                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d', { alpha: false });

                canvas.width = Math.floor(viewport.width);
                canvas.height = Math.floor(viewport.height);

                // Жестко задаем CSS-размеры холста под слот, чтобы он никогда не вылезал за края
                canvas.style.width = '100%';
                canvas.style.height = 'auto';

                await page.render({
                  canvasContext: ctx,
                  viewport: viewport,
                }).promise;

                pageSlot.innerHTML = '';
                pageSlot.style.aspectRatio = 'auto';
                pageSlot.appendChild(canvas);
              };

              observer = new IntersectionObserver(
                (entries) => {
                  entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                      renderSinglePage(entry.target);
                      observer.unobserve(entry.target);
                    }
                  });
                },
                {
                  root: wrap,
                  rootMargin: '300px 0px',
                }
              );

              for (let i = 1; i <= pdfDoc.numPages; i++) {
                const slot = document.createElement('div');
                slot.className = 'pdf-viewer-slot';
                slot.dataset.pageNum = i;
                slot.style.width = '100%';
                slot.style.aspectRatio = `1 / ${aspectRatio}`;
                pagesContainer.appendChild(slot);
                observer.observe(slot);
              }
            } catch (error) {
              console.error('Ошибка PDF.js:', error);
              if (loader) {
                loader.textContent = 'Не удалось загрузить файл.';
              }
            }
          },
          destroy: () => {
            if (observer) observer.disconnect();
            if (pdfDoc) {
              pdfDoc.destroy();
              pdfDoc = null;
            }
            if (typeof lenis !== 'undefined') lenis.start();
          },
        },
      }
    );
  });
})();
