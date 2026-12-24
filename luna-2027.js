// Enhance the shared navigation after script.js has installed the interior-page header.
(() => {
  const spanish = document.documentElement.lang.startsWith('es');
  const copy = (en, es) => spanish ? es : en;
  const one = (selector, root = document) => root.querySelector(selector);
  const icon = d => '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '"/></svg>';

  function navigation() {
    const header = one('header.site-header');
    if (!header) return;
    const nav = one('.main-nav', header);
    const toggle = one('.menu-toggle', header);
    const services = nav?.querySelector('a[href$="#services"], a[href$="#servicios"]');
    const trades = one('.trade-bar', header);
    const lang = one('.language-link', header);
    const phone = one('.header-call a[href^="tel:"]', header);
    if (!nav || !services || !toggle || !trades || !lang || !phone) return;
    const topbar = nav.parentElement;
    const alternate = one('link[rel="alternate"][hreflang="' + copy('es-US','en-US') + '"]');
    if (alternate) lang.href = new URL(alternate.href).pathname;
    if (one('#espanol[lang="es"]')) lang.href = '#espanol';
    if (spanish && !document.body.classList.contains('luna-home')) {
      const brand = one('.brand', header);
      brand.href = 'es.html';
      brand.setAttribute('aria-label', 'Luna General Contractors · Inicio');
      nav.setAttribute('aria-label', 'Navegación principal');
      lang.lang = 'en';
      lang.textContent = 'English';
      services.href = 'es.html#servicios';
      const links = {
        'projects.html':['Proyectos','es.html#caso-mansfield'],
        'reviews.html':['Reseñas','es.html#reviews'],
        'index.html#about':['Nosotros','es.html#proyectos'],
        'service-areas.html':['Cobertura','service-areas.html'],
        'articles.html':['Recursos','articles.html']
      };
      for (const a of nav.querySelectorAll('a')) {
        const item = links[a.getAttribute('href')];
        if (item) [a.textContent, a.href] = item;
      }
      trades.setAttribute('aria-label','Servicios en inglés');
      const labels = {roofing:'Techos', mitigation:'Daños por agua', 'insurance-claims':'Reclamos de seguro',
        kitchens:'Cocinas', bathrooms:'Baños', flooring:'Pisos', painting:'Pintura', drywall:'Paneles de yeso',
        siding:'Revestimiento exterior', carpentry:'Carpintería', fencing:'Cercas', commercial:'Comercial'};
      for (const a of trades.querySelectorAll('a')) {
        const label = labels[a.getAttribute('href').split('.')[0]];
        if (label) a.textContent = label;
      }
    }
    const group = document.createElement('details');
    group.className = 'luna-trades';
    const summary = document.createElement('summary');
    summary.textContent = copy('Services', 'Servicios');
    group.append(summary, trades);
    services.before(group);
    services.textContent = copy('All services', 'Todos los servicios');
    one('.trade-bar-inner', trades).append(services);
    // Keep the company and city links in the primary row; group the guides with the trades.
    const resources = nav.querySelector('a[href$="articles.html"]');
    if (resources) one('.trade-bar-inner', trades).append(resources);
    nav.querySelector('a[href="index.html"]')?.remove();
    const estimate = nav.querySelector('a[href$="#estimate-form"]') || document.createElement('a');
    estimate.href = one('#estimate-form') ? '#estimate-form' : copy('index.html','es.html') + '#estimate-form';
    estimate.textContent = copy('Free estimate', 'Estimado gratis');
    estimate.className = 'luna-estimate';
    nav.append(estimate);
    const areas = one('a[href$="service-areas.html"]', nav);
    if (areas && !spanish) areas.textContent = 'Service areas';
    nav.id = 'main-nav';
    toggle.setAttribute('aria-controls', nav.id);
    toggle.setAttribute('aria-label', copy('Menu', 'Menú'));
    lang.className = 'luna-language';
    lang.insertAdjacentHTML('afterbegin', icon('M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2c-5 5-5 15 0 20 5-5 5-15 0-20'));
    topbar.insertBefore(lang, phone.parentElement);
    phone.innerHTML = icon('M3 5a2 2 0 0 1 2-2h3l2 5-2.5 2.5a15 15 0 0 0 6 6L16 14l5 2v3a2 2 0 0 1-2 2C10 21 3 14 3 5Z') + '<span>(817) 784-5998</span>';
    phone.setAttribute('aria-label', copy('Call', 'Llamar al') + ' (817) 784-5998');
    phone.parentElement.replaceChildren(phone);
    const close = () => {
      group.open = false;
      nav.classList.remove('open');
      toggle.setAttribute('aria-expanded','false');
    };
    document.addEventListener('click', e => {
      if (!header.contains(e.target) || e.target.closest('a')) close();
      else if (!group.contains(e.target)) group.open = false;
    });
    document.addEventListener('focusin', e => {
      if (!header.contains(e.target)) close();
      else if (!group.contains(e.target)) group.open = false;
    });
    header.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      if (group.open) { group.open = false; summary.focus(); }
      else if (nav.classList.contains('open')) { close(); toggle.focus(); }
    });
    matchMedia('(max-width: 1040px)').addEventListener('change', close);
    header.classList.add('luna-ready');
  }

  // Only use a destination when this city's published directory actually lists it.
  function cityServices() {
    const path = location.pathname;
    if (spanish || !/^\/[a-z0-9-]+\.html$/.test(path)) return;
    const current = one('#directorio-luna a[href="' + path + '"]');
    const group = current?.closest('.directory-group');
    if (!group) return;
    const entries = [...group.querySelectorAll('a[href]')];
    const overview = entries.find(link => / overview$/i.test(link.textContent.trim()));
    if (!overview) return;
    const prefix = overview.pathname.slice(0, -5) + '-';
    if (overview.pathname !== path && !path.startsWith(prefix)) return;
    const city = one('summary span', group)?.textContent.trim();
    const destinations = new Map(entries.filter(link => link.pathname.startsWith(prefix))
      .map(link => [link.pathname.slice(prefix.length, -5), link.pathname]));
    if (!city || !destinations.has('roofing')) return;
    const aliases = {mitigation:'water-damage-restoration', kitchens:'kitchen-remodeling',
      bathrooms:'bathroom-remodeling', commercial:'commercial-construction'};
    const menu = one('.site-header .luna-trades .trade-bar');
    if (menu) {
      menu.setAttribute('aria-label', 'Services in ' + city);
      for (const link of menu.querySelectorAll('a')) {
        if (link.hash === '#services') {
          link.textContent = 'All services in ' + city;
          link.href = overview.pathname + '#services';
          continue;
        }
        const key = link.pathname.slice(1, -5);
        const target = destinations.get(aliases[key] || key);
        if (!target) continue;
        link.href = target;
        if (path === target) link.setAttribute('aria-current', 'page');
      }
    }
    const grid = [...document.querySelectorAll('main .local-services')].find(block =>
      block.querySelectorAll('a[href]').length >= 24);
    if (!grid) return;
    const title = grid.previousElementSibling;
    if (!one('#services')) {
      const target = title?.matches('h2') && !title.id ? title : grid;
      if (!target.id) target.id = 'services';
    }
    if (path === overview.pathname) return;
    const pairs = {
      'backsplash-installation': ['kitchen-remodeling', 'cabinet-installation', 'painting', 'drywall'],
      'bathroom-remodeling': ['shower-remodeling', 'flooring', 'cabinet-installation', 'painting'],
      'cabinet-installation': ['carpentry', 'kitchen-remodeling', 'backsplash-installation', 'painting'],
      'carpentry': ['door-installation', 'cabinet-installation', 'painting', 'siding'],
      'commercial-construction': ['general-contractor', 'drywall', 'painting', 'flooring'],
      'concrete-driveways': ['foundation-repair', 'fencing', 'outdoor-living', 'general-contractor'],
      'door-installation': ['window-replacement', 'carpentry', 'painting', 'siding'],
      'drywall': ['painting', 'carpentry', 'water-damage-restoration', 'room-additions'],
      'fencing': ['outdoor-living', 'pergolas', 'concrete-driveways', 'carpentry'],
      'flooring': ['carpentry', 'painting', 'kitchen-remodeling', 'water-damage-restoration'],
      'foundation-repair': ['concrete-driveways', 'drywall', 'flooring', 'door-installation'],
      'general-contractor': ['roofing', 'whole-home-remodeling', 'commercial-construction', 'room-additions'],
      'insurance-claims': ['roofing', 'water-damage-restoration', 'siding', 'drywall'],
      'kitchen-remodeling': ['cabinet-installation', 'backsplash-installation', 'flooring', 'painting'],
      'outdoor-living': ['patio-covers', 'pergolas', 'fencing', 'concrete-driveways'],
      'painting': ['drywall', 'carpentry', 'siding', 'cabinet-installation'],
      'patio-covers': ['pergolas', 'outdoor-living', 'roofing', 'carpentry'],
      'pergolas': ['patio-covers', 'carpentry', 'fencing', 'outdoor-living'],
      'roofing': ['insurance-claims', 'water-damage-restoration', 'siding', 'window-replacement'],
      'room-additions': ['general-contractor', 'whole-home-remodeling', 'foundation-repair', 'roofing'],
      'shower-remodeling': ['bathroom-remodeling', 'flooring', 'carpentry', 'drywall'],
      'siding': ['window-replacement', 'painting', 'roofing', 'carpentry'],
      'water-damage-restoration': ['insurance-claims', 'drywall', 'flooring', 'roofing'],
      'whole-home-remodeling': ['kitchen-remodeling', 'bathroom-remodeling', 'room-additions', 'general-contractor'],
      'window-replacement': ['door-installation', 'siding', 'carpentry', 'painting']
    };
    const related = pairs[path.slice(prefix.length, -5)];
    if (!related || !title?.matches('h2')) return;
    const links = [...grid.children];
    const featured = related.map(key => links.find(link => link.pathname === destinations.get(key)));
    if (links.length !== 24 || !links.every(link => link.matches('a')) || !featured.every(Boolean)) return;
    const rest = document.createElement('details');
    rest.className = 'luna-more-services';
    const summary = document.createElement('summary');
    const remaining = links.filter(link => !featured.includes(link));
    summary.textContent = remaining.length + ' more services in ' + city;
    const list = document.createElement('div');
    list.className = 'local-services';
    list.append(...remaining);
    rest.append(summary, list);
    grid.replaceChildren(...featured);
    grid.classList.add('luna-related');
    grid.after(rest);
    title.textContent = 'Related services in ' + city;
    title.classList.add('luna-related-title');
  }

  function slideshow() {
    const controls = one('.luna-slides');
    const frame = one('.luna-home .hero-media img');
    const slides = [...document.querySelectorAll('[data-page-owned-gallery-image]')];
    if (!frame || !controls || slides.length < 2) return;
    const firstSet = frame.srcset;
    const fallback = () => { if (frame.srcset) frame.removeAttribute('srcset'); };
    frame.addEventListener('error', fallback);
    if (frame.complete && !frame.naturalWidth) fallback();
    const small = spanish ? [] : [null, '/assets/media/luna-living.webp', '/assets/media/luna-patio.webp'];
    const count = one('.luna-count', controls);
    count.setAttribute('aria-hidden','true');
    count.removeAttribute('aria-live');
    const status = document.createElement('span');
    status.className = 'sr-only';
    status.setAttribute('role', 'status');
    const announce = n => {
      status.textContent = copy('Image ', 'Imagen ') + (n + 1) + copy(' of ', ' de ') + slides.length;
    };
    announce(0);
    controls.append(status);
    slides.forEach(slide => slide.addEventListener('error', () => slide.removeAttribute('srcset'), { once:true }));
    let current = 0;
    let pending = 0;
    function step(shift) {
      current = (current + shift + slides.length) % slides.length;
      const requested = current;
      const token = ++pending;
      const next = new Image();
      const slide = slides[requested];
      if (requested === 0 && firstSet) { next.sizes = '100vw'; next.srcset = firstSet; }
      controls.setAttribute('aria-busy', 'true');
      next.onload = () => {
        if (token !== pending) return;
        frame.srcset = next.srcset;
        frame.src = next.src;
        frame.alt = slide.alt;
        one('b', count).textContent = String(requested + 1).padStart(2, '0');
        count.style.setProperty('--progress', (requested + 1) / slides.length);
        announce(requested);
        controls.removeAttribute('aria-busy');
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
          frame.animate([{opacity:.62},{opacity:1}], {duration:350, easing:'ease-out'});
        }
      };
      next.onerror = () => {
        if (token !== pending) return;
        if (next.srcset) { next.removeAttribute('srcset'); return; }
        if (next.src !== slide.src) { next.src = slide.src; return; }
        current = Number(one('b', count).textContent) - 1;
        controls.removeAttribute('aria-busy');
      };
      next.src = small[requested] || slide.src;
    }
    controls.hidden = false;
    controls.addEventListener('click', e => {
      const button = e.target.closest('button[data-shift]');
      if (button) step(Number(button.dataset.shift));
    });
    controls.addEventListener('keydown', e => {
      if (['ArrowLeft','ArrowRight'].includes(e.key)) {
        e.preventDefault();
        step(e.key === 'ArrowLeft' ? -1 : 1);
      }
    });
  }

  function estimateQuestion() {
    const answer = one('.luna-answer');
    const question = one('#luna-question')?.textContent.trim();
    const form = one('form#estimate-form, #estimate-form form');
    if (!answer || !form || !question) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'luna-ask';
    button.innerHTML = icon('M12 5v14M5 12h14') + copy('Add this question to my estimate request', 'Añadir esta pregunta a mi solicitud');
    answer.append(button);
    button.addEventListener('click', () => {
      let field = one('textarea[name="message"]', form);
      if (!field) {
        // The compact form has no project details field until one is needed.
        const label = document.createElement('label');
        label.textContent = copy('Project details', 'Detalles del proyecto');
        field = document.createElement('textarea');
        field.name = 'message';
        field.rows = 4;
        label.append(field);
        form.insertBefore(label, one('button[type="submit"]', form));
      }
      if (!field.value.includes(question)) {
        field.value += (field.value.trim() ? '\n\n' : '') + question;
        field.dispatchEvent(new Event('input', { bubbles:true }));
      }
      field.focus({preventScroll:true});
      field.setSelectionRange(field.value.length, field.value.length);
      field.scrollIntoView({block:'center'});
    });
  }

  function gallery() {
    const photos = [...document.querySelectorAll('[data-page-owned-gallery-thumbnail] img')];
    if (!photos.length || typeof HTMLDialogElement === 'undefined') return;
    const dialog = document.createElement('dialog');
    dialog.className = 'luna-viewer';
    dialog.setAttribute('aria-label', copy('Image viewer', 'Visor de imágenes'));
    dialog.innerHTML = '<img alt=""><div><button type="button" data-dir="-1">' + icon('M20 12H4m7-7-7 7 7 7') +
      '</button><output aria-live="polite"></output><button type="button" data-dir="1">' + icon('M4 12h16m-7-7 7 7-7 7') +
      '</button><button type="button" autofocus>' + icon('M5 5l14 14M19 5 5 19') + '</button></div>';
    document.body.append(dialog);
    const [prev,next,exit] = dialog.querySelectorAll('button');
    prev.ariaLabel = copy('Previous image','Imagen anterior');
    next.ariaLabel = copy('Next image','Imagen siguiente');
    exit.ariaLabel = copy('Close','Cerrar');
    let index = 0;
    function display(n) {
      index = (n + photos.length) % photos.length;
      const photo = photos[index];
      const full = one('img', dialog);
      full.src = photo.src;
      full.alt = photo.alt;
      const isConcept = photo.closest('[data-representative-generated-illustration="true"]') || photo.src.includes('/illustrations/');
      const caption = isConcept ? copy('Design inspiration', 'Idea de diseño') : (photo.closest('figure')?.querySelector('figcaption')?.textContent || photo.alt);
      const output = one('output', dialog);
      output.textContent = (index + 1) + ' / ' + photos.length + '   ·   ' + caption;
      if (photo.alt && photo.alt !== caption) {
        const description = document.createElement('span');
        description.className = 'sr-only';
        description.textContent = '. ' + photo.alt;
        output.append(description);
      }
    }
    const cover = one('.luna-cover');
    let fromCover = false;
    if (cover) {
      cover.setAttribute('aria-haspopup', 'dialog');
      cover.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        fromCover = true;
        display(0);
        dialog.showModal();
      });
    }
    photos.forEach((photo,n) => {
      const thumb = photo.closest('button');
      thumb.setAttribute('aria-label', copy('Enlarge image ', 'Ampliar imagen ') +
        (n + 1) + copy(' of ', ' de ') + photos.length + ', ' + photo.alt);
      thumb.setAttribute('aria-haspopup', 'dialog');
      thumb.addEventListener('click', () => {
        display(n);
        dialog.showModal();
      });
    });
    dialog.addEventListener('close', () => {
      if (fromCover) {
        fromCover = false;
        cover.focus({preventScroll:true});
        return;
      }
      const selected = photos[index].closest('button');
      selected.focus({preventScroll:true});
      selected.scrollIntoView({block:'nearest',inline:'nearest'});
    });
    prev.onclick = () => display(index - 1);
    next.onclick = () => display(index + 1);
    exit.onclick = () => dialog.close();
    dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') display(index - 1);
      if (e.key === 'ArrowRight') display(index + 1);
    });
  }
  document.addEventListener('DOMContentLoaded', () => {
    const profiles = one('.estimate-reviews-layout .luna-social-panel');
    const footer = one('.site-footer');
    if (profiles && footer) {
      profiles.classList.add('luna-networks');
      footer.before(profiles);
    }
    if (spanish) {
      const directoryTitle = one('#directorio-luna > summary');
      if (directoryTitle) {
        directoryTitle.lang = 'es';
        directoryTitle.textContent = 'Ver ciudades y servicios en inglés';
      }
      const label = one('label[for="directory-query"]');
      if (label) {
        label.lang = 'es';
        label.textContent = 'Busque en inglés por ciudad, servicio o tema';
      }
    }
    navigation();
    cityServices();
    slideshow();
    gallery();
    estimateQuestion();
  });
})();
