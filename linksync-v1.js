/* Shroom Buddies: bring new shared Related Material onto the admin's phone.
   The admin's phone keeps the master copy of Related Material and only sees its own entries.
   When links.json carries a higher "_rev" than this phone has seen, any shared entries it
   doesn't already have are copied in, so sharing again from this phone never loses them. */
'use strict';

const loadSharedBeforeLinkSync = loadShared;
loadShared = async function () {
  await loadSharedBeforeLinkSync();
  const L = ui.sharedLinks || {}, rev = +L._rev || 0;
  if (!isAdmin() || !rev || rev <= (+S.prefs.linksRev || 0)) return;
  let added = 0;
  for (const [cat, list] of Object.entries(L)) {
    if (cat.startsWith('_') || !Array.isArray(list)) continue;
    const mine = S.links[cat] = S.links[cat] || [], seen = new Set(mine.map(linkKey));
    for (const x of list) {
      if (!x || !x.material || seen.has(linkKey(x))) continue;
      mine.push({ id: uid(), material: x.material, author: x.author || '', url: x.url || '', notes: x.notes || '' });
      seen.add(linkKey(x)); added++;
    }
    if (!S.linkFolders.some(f => f.id === cat)) {
      const d = LINK_LISTS.find(f => f.id === cat);
      S.linkFolders.push({ id: cat, title: d ? d.title : 'Other', icon: d ? d.icon : '📁' });
    }
  }
  S.prefs.linksRev = rev; save('prefs');
  if (added) { save('links'); save('linkFolders'); drawAll(ui.sheet ? 'sheet' : ui.page); toast(`📚 ${plural(added, 'new entry', 'new entries')} added to Related Material`); }
};
