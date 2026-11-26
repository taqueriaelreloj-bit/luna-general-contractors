(() => {
  const directory = document.getElementById('directorio-luna');
  const input = directory.querySelector('input');
  const status = directory.querySelector('output');
  const groups = [...directory.querySelectorAll('.directory-group')];
  let previous = null;
  directory.querySelector('.directory-search').hidden = false;

  input.addEventListener('input', () => {
    const words = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (words.length && !previous) previous = groups.map(group => group.open);
    let total = 0;
    groups.forEach((group, index) => {
      const city = group.querySelector('summary span').textContent.toLowerCase();
      let count = 0;
      group.querySelectorAll('li').forEach(item => {
        const text = city + ' ' + item.textContent.toLowerCase();
        item.hidden = !words.every(word => text.includes(word));
        if (!item.hidden) count++;
      });
      total += count;
      group.hidden = count === 0;
      group.querySelector('small').textContent = count;
      if (words.length) group.open = count > 0;
      else if (previous) group.open = previous[index];
    });
    if (!words.length) previous = null;
    status.textContent = words.length ? (total === 1 ? '1 page' : total + ' pages') : '';
  });
})();
