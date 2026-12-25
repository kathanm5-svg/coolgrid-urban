(() => {
  const COLS = 16, ROWS = 12;
  const MATERIALS = {
    asphalt:   { label: "Dark Asphalt",   albedo: 0.10, etCool: 0.0, perm: 0.05, glyph: "A" },
    roof:      { label: "Standard Roof",  albedo: 0.20, etCool: 0.0, perm: 0.05, glyph: "R" },
    coolroof:  { label: "Cool Roof",      albedo: 0.72, etCool: 1.0, perm: 0.10, glyph: "C" },
    canopy:    { label: "Tree Canopy",    albedo: 0.24, etCool: 11.5, perm: 0.80, glyph: "T" },
    permeable: { label: "Permeable Park", albedo: 0.30, etCool: 8.0, perm: 0.92, glyph: "P" },
  };

  let grid = [];
  let brush = "asphalt";
  let painting = false;
  let baselineAvg = 48.0;

  function makeBaseline() {
    grid = Array.from({ length: ROWS }, (_, r) =>
      Array.from({ length: COLS }, (_, c) => {
        if (r === 5 || r === 6 || c === 7 || c === 8) return "asphalt";
        return (r + c) % 3 === 0 ? "asphalt" : "roof";
      })
    );
  }

  function makeRetrofit() {
    makeBaseline();
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (r === 4 || r === 7) grid[r][c] = "canopy";
        else if (grid[r][c] === "roof") grid[r][c] = "coolroof";
        else if (r <= 2 && c <= 3) grid[r][c] = "permeable";
        else if (r >= 9 && c >= 12) grid[r][c] = "permeable";
      }
    }
  }

  function solveThermalField() {
    const ambient = 32.0;
    let T = Array.from({ length: ROWS }, (_, r) =>
      Array.from({ length: COLS }, (_, c) => {
        const m = MATERIALS[grid[r][c]];
        // Peak summer radiative heating minus evapotranspiration
        return ambient + 24.0 * (1 - m.albedo) - m.etCool;
      })
    );
    // 2D Laplacian lateral advection/diffusion (18 iterations)
    for (let iter = 0; iter < 18; iter++) {
      const next = T.map((row) => [...row]);
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          let sum = 0, cnt = 0;
          if (r > 0) { sum += T[r - 1][c]; cnt++; }
          if (r < ROWS - 1) { sum += T[r + 1][c]; cnt++; }
          if (c > 0) { sum += T[r][c - 1]; cnt++; }
          if (c < COLS - 1) { sum += T[r][c + 1]; cnt++; }
          next[r][c] = 0.78 * T[r][c] + 0.22 * (sum / cnt);
        }
      }
      T = next;
    }
    return T;
  }

  function tempColor(t) {
    const u = Math.max(0, Math.min(1, (t - 26) / 28));
    const stops = [
      [34, 211, 238], [52, 211, 153], [250, 204, 21], [249, 115, 22], [239, 68, 68],
    ];
    const scaled = u * (stops.length - 1);
    const i = Math.min(stops.length - 2, Math.floor(scaled));
    const f = scaled - i;
    const r = Math.round(stops[i][0] + f * (stops[i + 1][0] - stops[i][0]));
    const g = Math.round(stops[i][1] + f * (stops[i + 1][1] - stops[i][1]));
    const b = Math.round(stops[i][2] + f * (stops[i + 1][2] - stops[i][2]));
    return `rgb(${r},${g},${b})`;
  }

  function render() {
    const T = solveThermalField();
    const canvas = document.getElementById("gridCanvas");
    const ctx = canvas.getContext("2d");
    const cw = canvas.width / COLS, ch = canvas.height / ROWS;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    let sumT = 0, sumPerm = 0;
    const counts = { asphalt: 0, roof: 0, coolroof: 0, canopy: 0, permeable: 0 };
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const type = grid[r][c];
        counts[type]++;
        sumT += T[r][c];
        sumPerm += MATERIALS[type].perm;
        ctx.fillStyle = tempColor(T[r][c]);
        ctx.fillRect(c * cw + 1, r * ch + 1, cw - 2, ch - 2);
        ctx.fillStyle = "rgba(6,12,18,0.8)";
        ctx.font = "bold 11px sans-serif";
        ctx.fillText(`${MATERIALS[type].glyph} ${Math.round(T[r][c])}°`, c * cw + 6, r * ch + 24);
      }
    }

    const total = COLS * ROWS;
    const avgT = sumT / total;
    const delta = baselineAvg - avgT;
    const kwhSaved = Math.max(0, Math.round(delta * 420));
    const waterPct = Math.round((sumPerm / total) * 100);

    document.getElementById("kpiAvgT").textContent = `${avgT.toFixed(1)} °C`;
    document.getElementById("kpiDeltaT").textContent = `${delta >= 0 ? "-" : "+"}${Math.abs(delta).toFixed(1)} °C`;
    document.getElementById("kpiKwh").textContent = `${kwhSaved.toLocaleString()} kWh/day`;
    document.getElementById("kpiWater").textContent = `${waterPct}%`;

    document.getElementById("mixSummary").innerHTML = Object.entries(counts)
      .map(([k, v]) => `<div class="mix-row"><span>${MATERIALS[k].label}</span><strong>${v} cells (${Math.round((v / total) * 100)}%)</strong></div>`)
      .join("");
  }

  function paintAt(e) {
    const canvas = document.getElementById("gridCanvas");
    const rect = canvas.getBoundingClientRect();
    const c = Math.floor(((e.clientX - rect.left) / rect.width) * COLS);
    const r = Math.floor(((e.clientY - rect.top) / rect.height) * ROWS);
    if (r >= 0 && r < ROWS && c >= 0 && c < COLS) {
      grid[r][c] = brush;
      render();
    }
  }

  const canvas = document.getElementById("gridCanvas");
  canvas.addEventListener("mousedown", (e) => { painting = true; paintAt(e); });
  window.addEventListener("mouseup", () => { painting = false; });
  canvas.addEventListener("mousemove", (e) => { if (painting) paintAt(e); });

  document.querySelectorAll(".brush").forEach((b) => {
    b.addEventListener("click", () => {
      document.querySelectorAll(".brush").forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      brush = b.dataset.type;
    });
  });

  document.getElementById("presetHeatBtn").addEventListener("click", () => { makeBaseline(); render(); });
  document.getElementById("presetRetrofitBtn").addEventListener("click", () => { makeRetrofit(); render(); });

  document.getElementById("exportBriefBtn").addEventListener("click", () => {
    const md = `# CoolGrid Municipal Retrofit Brief (Simulated)\n\n- Avg Peak Surface Temp: ${document.getElementById("kpiAvgT").textContent}\n- Cooling vs Asphalt Baseline: ${document.getElementById("kpiDeltaT").textContent}\n- Est. Cooling Energy Saved: ${document.getElementById("kpiKwh").textContent}\n- Stormwater Absorbed: ${document.getElementById("kpiWater").textContent}\n`;
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "coolgrid_retrofit_brief.md"; a.click();
    URL.revokeObjectURL(url);
  });

  makeBaseline();
  const baseField = solveThermalField();
  baselineAvg = baseField.flat().reduce((a, b) => a + b, 0) / (COLS * ROWS);
  render();
})();
