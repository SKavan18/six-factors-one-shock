/* BetaShift interactive figures. Data lives in data.js (window.BS), generated from /outputs/*.csv */
(function () {
  const D = window.BS;
  const S = D.sectors;
  const COL = { BusEq: '#2563c9', Shops: '#e0a100', NoDur: '#2a9d5c', Hlth: '#8e44ad', Enrgy: '#c0392b', Money: '#0a9fb0' };
  const LABEL = { BusEq: 'BusEq (Tech / Digital)', Shops: 'Shops (Retail)', NoDur: 'NoDur (Staples)', Hlth: 'Hlth (Healthcare)', Enrgy: 'Enrgy (Oil, Gas, Coal)', Money: 'Money (Finance)' };
  const DASH = { BusEq: [], Shops: [], NoDur: [], Hlth: [6, 3], Enrgy: [6, 3], Money: [2, 3] }; // secondary encoding for colour-vision safety
  const INK = '#4a5568', GRID = '#e8ebf0';
  Chart.defaults.font.family = '-apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, Arial, sans-serif';
  Chart.defaults.font.size = 12;
  Chart.defaults.color = INK;

  const idx = (dates, ym) => dates.indexOf(ym);

  /* plugin: shade the post-2020 stress window and draw event lines on a category axis */
  const regimePlugin = {
    id: 'regime',
    beforeDatasetsDraw(chart, _a, opts) {
      if (!opts || !opts.marks) return;
      const { ctx, chartArea: a, scales: { x } } = chart;
      const labels = chart.data.labels;
      ctx.save();
      opts.marks.forEach(m => {
        const i = labels.indexOf(m.at); if (i < 0) return;
        const px = x.getPixelForValue(i);
        if (m.shadeToEnd) { ctx.fillStyle = 'rgba(178,34,34,.06)'; ctx.fillRect(px, a.top, a.right - px, a.bottom - a.top); }
        ctx.strokeStyle = m.color || '#b22222'; ctx.lineWidth = 1.2; ctx.setLineDash(m.dash || [5, 4]);
        ctx.beginPath(); ctx.moveTo(px, a.top); ctx.lineTo(px, a.bottom); ctx.stroke();
        ctx.setLineDash([]); ctx.fillStyle = m.color || '#b22222'; ctx.font = '11px ' + Chart.defaults.font.family;
        ctx.textAlign = 'left'; ctx.fillText(m.text, px + 5, a.top + 12 + (m.row || 0) * 13);
      });
      ctx.restore();
    }
  };
  Chart.register(regimePlugin);

  const tickEvery = (labels, step) => (v, i) => (labels[i] && labels[i].endsWith('-01') && (+labels[i].slice(0, 4)) % step === 0) ? labels[i].slice(0, 4) : null;

  function chips(el, active, onChange, scale) {
    el.innerHTML = '';
    S.forEach(s => {
      const b = document.createElement('button');
      b.className = 'chip'; b.type = 'button'; b.setAttribute('aria-pressed', 'true');
      b.innerHTML = '<i style="background:' + COL[s] + '"></i>' + LABEL[s];
      b.onclick = () => {
        const on = b.getAttribute('aria-pressed') !== 'true';
        b.setAttribute('aria-pressed', on); on ? active.add(s) : active.delete(s); onChange();
      };
      el.appendChild(b);
    });
  }

  /* ---------- Explorer 1: rolling 60-month coefficients ---------- */
  (function () {
    const cv = document.getElementById('c-roll'); if (!cv) return;
    const R = D.roll, labels = R.dates;
    const active = new Set(S);
    const sel = document.getElementById('roll-param');
    const NAMES = { 'Mkt-RF': 'Market beta (Mkt-RF)', SMB: 'Size loading (SMB)', HML: 'Value loading (HML)', RMW: 'Profitability loading (RMW)', CMA: 'Investment loading (CMA)', const: 'Alpha (monthly intercept)', R2: 'Explanatory power (R²)' };
    const chart = new Chart(cv, {
      type: 'line',
      data: { labels, datasets: [] },
      options: {
        responsive: true, maintainAspectRatio: false, animation: false,
        interaction: { mode: 'index', intersect: false },
        elements: { point: { radius: 0, hoverRadius: 4 }, line: { borderWidth: 2, tension: 0 } },
        scales: {
          x: { grid: { display: false }, ticks: { callback: tickEvery(labels, 1), autoSkip: false, maxRotation: 0 } },
          y: { grid: { color: GRID }, title: { display: true, text: '' } }
        },
        plugins: {
          legend: { display: false },
          regime: { marks: [{ at: '2020-01', text: 'Jan 2020', shadeToEnd: true }, { at: '2022-03', text: 'Mar 2022: Fed tightening', color: '#6b7686', row: 1 }] },
          tooltip: { itemSort: (a, b) => b.parsed.y - a.parsed.y, callbacks: { title: i => 'Window ending ' + i[0].label, label: c => ' ' + LABEL[c.dataset.key] + ': ' + c.parsed.y.toFixed(3) } }
        }
      }
    });
    function draw() {
      const p = sel.value;
      chart.data.datasets = S.filter(s => active.has(s)).map(s => ({ key: s, label: LABEL[s], data: R[p][s], borderColor: COL[s], borderDash: DASH[s], backgroundColor: COL[s] }));
      chart.options.scales.y.title.text = NAMES[p];
      chart.update();
      // table view: value at each January + final month
      const rows = labels.map((l, i) => [l, i]).filter(([l, i]) => l.endsWith('-01') || i === labels.length - 1);
      document.getElementById('roll-table').innerHTML = '<table class="dt"><thead><tr><th>Month</th>' + S.map(s => '<th class="n">' + s + '</th>').join('') + '</tr></thead><tbody>' +
        rows.map(([l, i]) => '<tr><td>' + l + '</td>' + S.map(s => '<td class="n">' + R[p][s][i].toFixed(3) + '</td>').join('') + '</tr>').join('') + '</tbody></table>';
    }
    chips(document.getElementById('roll-chips'), active, draw);
    sel.onchange = draw; draw();
  })();

  /* ---------- Explorer 2: static stage estimates ---------- */
  (function () {
    const cv = document.getElementById('c-stage'); if (!cv) return;
    const sel = document.getElementById('stage-param');
    const SC = ['#6c757d', '#1b365d', '#b22222'], SN = ['Stage 1 (2010–14)', 'Stage 2 (2015–19)', 'Stage 3 (2020–24)'];
    const NAMES = { 'Mkt-RF': 'Market beta', SMB: 'Size loading (SMB)', HML: 'Value loading (HML)', RMW: 'Profitability loading (RMW)', CMA: 'Investment loading (CMA)', R2: 'In-sample R²' };
    const chart = new Chart(cv, {
      type: 'bar',
      data: { labels: S, datasets: [] },
      options: {
        responsive: true, maintainAspectRatio: false, animation: false,
        scales: { x: { grid: { display: false } }, y: { grid: { color: GRID }, title: { display: true, text: '' } } },
        datasets: { bar: { borderRadius: 3, categoryPercentage: .8, barPercentage: .9 } },
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => { const d = c.dataset._raw[c.dataIndex]; const sig = d[1] === null ? '' : (d[1] < .05 ? '  (p = ' + (d[1] < .0001 ? '<0.0001' : d[1].toFixed(4)) + ', significant at 5%)' : '  (p = ' + d[1].toFixed(2) + ', not significant)'); return ' ' + SN[c.datasetIndex] + ': ' + d[0].toFixed(3) + sig; } } } }
      }
    });
    function draw() {
      const p = sel.value;
      chart.data.datasets = [0, 1, 2].map(k => ({ label: SN[k], backgroundColor: SC[k], data: S.map(s => D.stages[p][s][k][0]), _raw: S.map(s => D.stages[p][s][k]) }));
      chart.options.scales.y.title.text = NAMES[p];
      chart.options.scales.y.min = p === 'R2' ? 0 : undefined;
      chart.update();
    }
    sel.onchange = draw; draw();
  })();

  /* ---------- Wealth + volatility ---------- */
  (function () {
    const cw = document.getElementById('c-wealth'), cvv = document.getElementById('c-vol'); if (!cw) return;
    const labels = D.wealth.dates, active = new Set(S);
    const mk = (cv, ytxt, regime) => new Chart(cv, {
      type: 'line', data: { labels, datasets: [] },
      options: {
        responsive: true, maintainAspectRatio: false, animation: false, interaction: { mode: 'index', intersect: false },
        elements: { point: { radius: 0, hoverRadius: 4 }, line: { borderWidth: 2 } },
        scales: { x: { grid: { display: false }, ticks: { callback: tickEvery(labels, 1), autoSkip: false, maxRotation: 0 } }, y: { grid: { color: GRID }, title: { display: true, text: ytxt } } },
        plugins: { legend: { display: false }, regime: { marks: regime }, tooltip: { itemSort: (a, b) => b.parsed.y - a.parsed.y, callbacks: { label: c => ' ' + LABEL[c.dataset.key] + ': ' + c.parsed.y.toFixed(2) } } }
      }
    });
    const w = mk(cw, 'Growth of $1 above T-bills', [{ at: '2015-01', text: 'Stage 2', color: '#1b365d', dash: [2, 3] }, { at: '2020-01', text: 'Stage 3', shadeToEnd: true }]);
    const v = mk(cvv, 'Trailing 12-month annualized volatility', [{ at: '2020-01', text: 'COVID shock', shadeToEnd: true }]);
    function draw() {
      const ds = (src) => S.filter(s => active.has(s)).map(s => ({ key: s, label: LABEL[s], data: src(s), borderColor: COL[s], borderDash: DASH[s], backgroundColor: COL[s], spanGaps: false }));
      w.data.datasets = ds(s => D.wealth[s]); v.data.datasets = ds(s => D.vol[s]); w.update(); v.update();
    }
    chips(document.getElementById('wealth-chips'), active, draw); draw();
  })();

  /* ---------- Out-of-sample model comparison ---------- */
  (function () {
    const cv = document.getElementById('c-oos'); if (!cv) return;
    const sel = document.getElementById('oos-sector'); const metricBtns = document.querySelectorAll('#oos-metric button');
    let metric = 0;
    const models = Object.keys(D.oos.BusEq);
    const chart = new Chart(cv, {
      type: 'bar', data: { labels: models, datasets: [{ data: [], backgroundColor: [] }] },
      options: {
        indexAxis: 'y', responsive: true, maintainAspectRatio: false, animation: false,
        scales: { x: { grid: { color: GRID }, title: { display: true, text: '' }, beginAtZero: true }, y: { grid: { display: false } } },
        datasets: { bar: { borderRadius: 3, barPercentage: .72 } },
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => ' ' + c.parsed.x.toFixed(3) + (metric === 0 ? ' pp' : '') } } }
      }
    });
    function draw() {
      const s = sel.value; const vals = models.map(m => D.oos[s][m][metric === 0 ? 0 : 2]);
      const best = metric === 0 ? Math.min(...vals) : Math.max(...vals);
      chart.data.datasets[0].data = vals;
      chart.data.datasets[0].backgroundColor = vals.map(v => v === best ? '#b22222' : '#8ea3bf');
      chart.options.scales.x.title.text = metric === 0 ? 'Held-out RMSE, 2020–2024 (monthly percentage points; lower is better)' : 'Out-of-sample R² vs. 2015–19 mean (higher is better)';
      chart.update();
      document.getElementById('oos-winner').textContent = models[vals.indexOf(best)];
    }
    sel.onchange = draw;
    metricBtns.forEach((b, i) => b.onclick = () => { metric = i; metricBtns.forEach((o, j) => o.setAttribute('aria-pressed', j === i)); draw(); });
    draw();
  })();

  /* ---------- Hero scorecard is static HTML; lightbox + TOC highlight ---------- */
  const lb = document.getElementById('lb');
  document.querySelectorAll('figure img').forEach(img => img.addEventListener('click', () => { lb.querySelector('img').src = img.src; lb.querySelector('img').alt = img.alt; lb.classList.add('on'); }));
  lb.addEventListener('click', () => lb.classList.remove('on'));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') lb.classList.remove('on'); });

  const links = [...document.querySelectorAll('.toc a')];
  const targets = links.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  function onScroll() {
    let cur = 0; const y = window.scrollY + 120;
    targets.forEach((t, i) => { if (t.offsetTop <= y) cur = i; });
    links.forEach((a, i) => a.classList.toggle('active', i === cur));
  }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  if (window.renderMathInElement) {
    renderMathInElement(document.body, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '\\(', right: '\\)', display: false }], throwOnError: false });
  }
})();
