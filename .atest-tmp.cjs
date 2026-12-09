const { chromium } = require('playwright');
(async () => {
  const mode = process.argv[2] || 'quick';
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e));
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ' ' + m.text()); });
  await p.goto('file:///tmp/claude-1000/s/440058403130/scratchpad/audio-harness.html');
  const cats = process.argv[3] ? process.argv[3].split(',') : null;
  if (mode === 'quick') {
    const r = await p.evaluate(async (cats) => {
      const out = [];
      for (const c of (cats || IM.CATS)) {
        const t = performance.now(); const s = IM.composeTrack(c, 'qa0001'); const ms = performance.now() - t;
        const ch = await __renderTest(c, 'qa0001', { seconds: 12, section: 'chorus' });
        const ve = await __renderTest(c, 'qa0001', { seconds: 12, section: 'verse' });
        out.push([c, s.title, s.bpm, s.key.label, s.sceneId, ms.toFixed(1)+'ms', 'CH pk', ch.peakDb, 'rms', ch.rmsDb, 'mid', ch.midShare, 'sil', ch.silentRatio, 'V rms', ve.rmsDb, 'vox', ch.voices, ch.nan ? 'NAN' : '', ch.ms+'ms'].join(' '));
      }
      return out;
    }, cats);
    console.log(r.join('\n'));
  } else if (mode === 'all') {
    const rows = await p.evaluate(() => __renderAll());
    const by = {};
    for (const r of rows) { (by[r.cat] = by[r.cat] || []).push(r); }
    for (const c in by) {
      const ch = by[c].filter(r => r.section === 'chorus'), ve = by[c].filter(r => r.section === 'verse');
      const f = (a, k, fn) => fn(...a.map(r => r[k])).toFixed(1);
      console.log(c.padEnd(10), 'chorus peak max', f(ch, 'peakDb', Math.max), 'rms', f(ch, 'rmsDb', Math.min), '..', f(ch, 'rmsDb', Math.max), '| verse rms', f(ve, 'rmsDb', Math.min), '..', f(ve, 'rmsDb', Math.max), '| midShare min', Math.min(...rows.filter(r=>r.cat===c).map(r => r.midShare)).toFixed(2), '| sil max', Math.max(...ch.map(r => r.silentRatio)), '| dc max', Math.max(...rows.filter(r=>r.cat===c).map(r => Math.abs(r.dc))), '| nan', rows.some(r => r.cat===c && r.nan), '| voices', Math.max(...rows.filter(r=>r.cat===c).map(r => r.voices)));
    }
    require('fs').writeFileSync('/tmp/claude-1000/s/440058403130/scratchpad/renderAll.json', JSON.stringify(rows, null, 1));
  } else if (mode === 'live') {
    const r = await p.evaluate(async () => {
      const log = [];
      const ctx = IM.audio.unlock(); await ctx.resume();
      const s1 = IM.composeTrack('gym', 'abc123'), s2 = IM.composeTrack('desi', 'xyz789');
      IM.player.play(s1);
      await new Promise(r => setTimeout(r, 3000));
      let st = IM.player.state(); log.push('s1 pos ' + st.pos.toFixed(2) + ' bar ' + st.bar + ' sec ' + st.section + ' q ' + IM.visQueue.length + ' voices ' + st.voices + ' state ' + ctx.state);
      IM.player.play(s2);
      await new Promise(r => setTimeout(r, 2500));
      st = IM.player.state(); log.push('s2 pos ' + st.pos.toFixed(2) + ' ' + st.song.id + ' q ' + IM.visQueue.length + ' types ' + [...new Set(IM.visQueue.map(e => e.type))].join(','));
      IM.player.seekBar(20); await new Promise(r => setTimeout(r, 800)); st = IM.player.state(); log.push('seek bar ' + st.bar + ' ' + st.section);
      IM.player.pause(); await new Promise(r => setTimeout(r, 300)); const p1 = IM.player.state().pos; await new Promise(r => setTimeout(r, 500)); log.push('paused moved ' + (IM.player.state().pos - p1).toFixed(3));
      IM.player.resume();
      const h1 = __eventHash('trap', 'aa11bb'), h2 = __eventHash('trap', 'aa11bb'), h3 = __eventHash('trap', 'cc22dd');
      log.push('hash ' + h1 + ' ' + h2 + ' ' + h3 + ' same=' + (h1 === h2) + ' diff=' + (h1 !== h3));
      const song = IM.composeTrack('lofi', 'full01'); const t = performance.now();
      const buf = await IM.renderOffline(song, { onProgress: () => {} });
      const blob = IM.encodeWav(buf);
      log.push('full render ' + song.duration.toFixed(1) + 's in ' + ((performance.now() - t) / 1000).toFixed(1) + 's, wav ' + (blob.size / 1e6).toFixed(1) + 'MB, stats ' + JSON.stringify(IM.audio.stats));
      return log;
    });
    console.log(r.join('\n'));
  }
  console.log('ERRORS:', errs.length ? errs.slice(0, 20).join('\n') : 'none');
  await b.close();
})();
