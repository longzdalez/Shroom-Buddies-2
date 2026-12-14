/* Shroom Buddies: the Graph remembers the time range you picked (1 week, 2 weeks, 30 days, 3 months).
   First time ever it opens on 1 week; after that it stays on whatever you last chose. Loaded after habits-v1.js. */
'use strict';

(function () {
  const OK = [7, 14, 30, 90];
  const saved = +(S.prefs || {}).graphRange;
  if (OK.includes(saved)) ui.graph.range = saved;

  const prev = actions.graphRange;
  actions.graphRange = function (d, el) {
    const r = prev ? prev(d, el) : undefined;
    if (OK.includes(ui.graph.range)) { S.prefs.graphRange = ui.graph.range; save('prefs'); }
    return r;
  };
})();
