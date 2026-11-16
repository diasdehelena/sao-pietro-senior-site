/* Feed do Instagram @saopietrosenior
   Cole abaixo a URL do feed JSON gerada no Behold (behold.so).
   Enquanto estiver vazia, a grade mostra as fotos provisórias. */
(function () {
  var FEED_URL = 'https://feeds.behold.so/6UM7aGioCREmpe102Zxn';
  var tries = 0;
  function run() {
    var grid = document.querySelector('[data-ig-grid]');
    if (!grid) { if (++tries < 50) setTimeout(run, 100); return; }
    if (!FEED_URL) return;
    fetch(FEED_URL).then(function (r) { return r.json(); }).then(function (d) {
      var posts = (d && d.posts) || (Array.isArray(d) ? d : []);
      var tiles = grid.querySelectorAll('a.sp-ig');
      posts.slice(0, tiles.length).forEach(function (p, i) {
        var a = tiles[i], img = a.querySelector('img');
        var src = (p.sizes && p.sizes.medium && p.sizes.medium.mediaUrl) || p.thumbnailUrl || p.mediaUrl;
        if (p.permalink) a.href = p.permalink;
        if (src && img) img.src = src;
        var cap = String(p.prunedCaption || p.caption || '').slice(0, 120);
        a.setAttribute('aria-label', 'Ver post no Instagram' + (cap ? ': ' + cap : ''));
      });
    }).catch(function () {});
  }
  run();
})();
