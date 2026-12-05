/* Boot + fixed-step loop. */
'use strict';
(function () {
  const loading = document.getElementById('loading');
  loadAssets().then(function () {
    World.S = newGame(randomSeed());
    World.S.phase = 'menu';
    installDebug();
    bindInput();
    loading.hidden = true;
    let last = performance.now(), acc = 0;
    function loop(now) {
      acc += Math.min(C.FRAME_CLAMP_MS, now - last);
      last = now;
      let steps = 0;
      while (acc >= C.DT_MS && steps < C.MAX_STEPS_PER_FRAME) {
        update(World.S, C.DT_MS, Input.held);
        acc -= C.DT_MS; steps++;
      }
      if (acc > C.DT_MS * C.MAX_STEPS_PER_FRAME) acc = 0;
      render(World.S);
      uiSync(World.S);
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }).catch(function (err) {
    loading.textContent = 'ASSET ERROR: ' + err.message;
  });
})();