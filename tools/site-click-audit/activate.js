async () => {
  const base = location.href;
  const links = [], ids = new Set(), errors = [];
  const headings = document.querySelector('h1')?.innerText?.trim() || '';
  const dir = document.querySelector('#directorio-luna');
  for (const d of document.querySelectorAll('details')) d.open = true;
  let eventSeen = false, lastEvent = null, observed = '', marked = '', current = null;
  const clickWatch = e => {
    if (!current || !e.composedPath().includes(current)) return;
    eventSeen = true;
    lastEvent = e;
    if (marked) { e.preventDefault(); e.stopImmediatePropagation(); }
  };
  const navWatch = e => {
    if (!current) return;
    observed = e.destination.url;
    if (e.cancelable) e.preventDefault();
  };
  window.addEventListener('click', clickWatch, true);
  navigation.addEventListener('navigate', navWatch);
  function record(el, areaOverride) {
    const anchor = el.matches('a[href], area[href]');
    const raw = anchor ? el.getAttribute('href') : '';
    const effective = anchor ? el.href : '';
    const area = areaOverride || (dir?.contains(el) ? 'Directorio' : el.closest('.seo-service-link') ? 'Servicios de la ciudad' : el.closest('header') ? 'Cabecera' : el.closest('footer') ? 'Pie' : 'Contenido');
    const label = (el.getAttribute('aria-label') || el.innerText || el.textContent || el.querySelector('img')?.alt || '').replace(/\s+/g,' ').trim().slice(0,220);
    const target = el.getAttribute('target');
    current = el; eventSeen = false; lastEvent = null; observed = '';
    marked = anchor && !/^https?:/i.test(effective) ? 'protocolo' : el.hasAttribute('download') ? 'descarga' : '';
    // Observe the browser-computed navigation on this tab even for new-tab links.
    if (target && target !== '_self') el.setAttribute('target','_self');
    try {
      el.click();
    } finally {
      if (target !== null) el.setAttribute('target',target);
      current = null;
    }
    const status = !eventSeen ? 'sin_evento' : marked || (observed ? 'navegacion' : (lastEvent?.defaultPrevented ? 'evento_interceptado' : 'sin_navegacion'));
    links.push([area,label,raw,effective,observed,status]);
  }
  const all='a[href],area[href],[role="link"]';
  const galleryResults=document.querySelector('[data-general-gallery-results]');
  const modal=document.querySelector('[data-general-gallery-lightbox]');
  for (const el of document.querySelectorAll(all)) {
    if (galleryResults?.contains(el) || modal?.contains(el)) continue;
    record(el);
  }
  if (galleryResults) {
    const next=document.querySelector('[data-general-gallery-next]');
    const close=modal?.querySelector('[data-general-gallery-lightbox-close]');
    const galleryStatus=document.querySelector('[data-general-gallery-status]');
    let turn=0;
    do {
      turn++;
      for (const el of galleryResults.querySelectorAll(all)) record(el,'Galería · tarjetas');
      if (modal && close) {
        for (const open of galleryResults.querySelectorAll('[data-general-gallery-open]')) {
          open.click();
          if (modal.open) {
            for (const el of modal.querySelectorAll(all)) record(el,'Galería · visor');
            close.click();
          } else errors.push('Visor sin abrir');
        }
      }
      if (!next || next.disabled || next.closest('[hidden]')) break;
      const prev=galleryStatus?.textContent;
      next.click();
      if (galleryStatus?.textContent === prev || turn>=3000) {errors.push('Paginación sin avance');break;}
    } while (true);
  }
  for (const el of document.querySelectorAll('[id],a[name]')) {
    if(el.id) ids.add(el.id);
    if(el.getAttribute('name')) ids.add(el.getAttribute('name'));
  }
  navigation.removeEventListener('navigate',navWatch);
  window.removeEventListener('click',clickWatch,true);
  return {links,ids:[...ids],headings,title:document.title,errors};
}