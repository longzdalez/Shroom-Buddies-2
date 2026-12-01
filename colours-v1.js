/* Shroom Buddies: a clearly different colour for every line on the graph (loaded after shared-v1.js)
   Mood, Energy, Focus and Overall keep their colours. Everything else you track gets its own colour
   from a set chosen to stand apart on the dark background, with a matching dot in the Lines list. */
'use strict';

// none of these are close to Overall (cream), Mood (gold), Energy (cyan) or Focus (violet)
const LINE_COLOURS = ['#ff5c5c', '#4ade80', '#ff9f1c', '#f472b6', '#3b82f6', '#d4e157', '#e879f9', '#c08457', '#e5e7eb', '#fb7185'];
function paintLines() {
  S.tracked.filter(isExtra).forEach((m, i) => { EXTRA_MEASURES[m].colour = LINE_COLOURS[i % LINE_COLOURS.length]; });
}
const lineColour = k => SERIES[k] ? SERIES[k].colour : EXTRA_MEASURES[k] ? EXTRA_MEASURES[k].colour : null;
const swatch = k => { const c = lineColour(k); return c ? `<i class="ln-dot" style="background:${c}"></i>` : ''; };

const graphBodyBeforeColours = graphBody;
graphBody = function () { paintLines(); return graphBodyBeforeColours(); };

// the Lines button and list: a colour dot beside each line
linesButton = function () {
  paintLines();
  const on = [...baseLines(), ...extraLines()].filter(([k]) => ui.graph.show[k]);
  return `<button class="ghost wide lines-btn" data-do="graphLines"><span class="lines-on">${on.length ? on.map(([k, i, l]) => `<em>${swatch(k)}${i} ${l}</em>`).join('') : '<em>No lines</em>'}</span><b>✏️ Lines</b></button>`;
};
const graphLinesHTMLBeforeColours = graphLinesHTML;
graphLinesHTML = function () {
  paintLines();
  return graphLinesHTMLBeforeColours().replace(/data-k="([^"]+)"><span>/g, (all, k) => `data-k="${k}"><span>${swatch(k)}`);
};

document.head.insertAdjacentHTML('beforeend', `<style>
  .ln-dot { display: inline-block; width: 10px; height: 10px; margin-right: 6px; border-radius: 50%; vertical-align: 1px; box-shadow: 0 0 6px rgba(255,255,255,.25); }
  .lines-on em .ln-dot { width: 8px; height: 8px; margin-right: 4px; }
</style>`);
