let modelResults = [];
let featImportance = [];
let featChart = null;

async function loadData() {
  try {
    const resModels = await fetch("data/model_results.json");
    if (!resModels.ok) {
      console.error("Could not load model_results.json", resModels.status);
      return;
    }
    modelResults = await resModels.json();
    console.log("Loaded modelResults rows:", modelResults.length);

    // feature importance is optional
    try {
      const resFeat = await fetch("data/feature_importance.json");
      if (resFeat.ok) {
        featImportance = await resFeat.json();
        console.log("Loaded featImportance rows:", featImportance.length);
      } else {
        console.warn("feature_importance.json not found, skipping features");
        featImportance = [];
      }
    } catch (e) {
      console.error("Error loading feature_importance.json", e);
      featImportance = [];
    }
  } catch (e) {
    console.error("Error loading model_results.json", e);
  }
}

function formatNumber(x) {
  return x === null || x === undefined
    ? "na"
    : Number(x).toFixed(3);
}

function pickTips(platform, sector) {
  const tips = [];

  if (platform === "Instagram") {
    tips.push("Use short vertical video for fashion and beauty.");
    tips.push("Keep captions medium length with a clear call to action.");
  }
  if (platform.toLowerCase() === "tiktok") {
    tips.push("Post consistently, especially in late afternoon or evening.");
    tips.push("Use two to five focused hashtags, avoid hashtag spam.");
  }
  if (platform === "Facebook") {
    tips.push("Encourage comments and shares, not just likes.");
    tips.push("Explain offers clearly in the caption.");
  }
  if (sector === "retail") {
    tips.push("Show the product clearly and mention price or value.");
  }
  if (sector === "fashion") {
    tips.push("Outfit details and styling ideas increase engagement.");
  }
  if (sector === "beauty") {
    tips.push("Before and after visuals perform strongly.");
  }
  return tips;
}

function updateUI() {
  const platform = document.getElementById("platformSelect").value;
  const country = document.getElementById("countrySelect").value;
  const sector = document.getElementById("sectorSelect").value;

  console.log("Selected", { platform, country, sector });

  // case insensitive match on platform, exact on others
  const subset = modelResults.filter(
    r =>
      r.platform.toLowerCase() === platform.toLowerCase() &&
      r.country === country &&
      r.sector === sector
  );

  console.log("Filtered subset size:", subset.length);

  const metricDiv = document.getElementById("metricCards");
  metricDiv.innerHTML = "";

  if (subset.length === 0) {
    document.getElementById("statusText").textContent =
      "No model results found for this cohort.";
    return;
  }

  document.getElementById("statusText").textContent = "";

  subset.forEach(row => {
    const card = document.createElement("div");
    card.className = "metriccard";
    card.innerHTML = `
      <h3>${row.model}</h3>
      <p>Training posts: ${row.n_train}</p>
      <p>AUC test: ${formatNumber(row.AUC_test)}</p>
      <p>AP test: ${formatNumber(row.AP_test)}</p>
      <p>Top decile lift: ${formatNumber(row.TopDecileLift_test)}</p>
    `;
    metricDiv.appendChild(card);
  });

  // feature importance is optional
  const feats = featImportance
    .filter(
      r =>
        r.platform &&
        r.platform.toLowerCase() === platform.toLowerCase() &&
        r.country === country &&
        r.sector === sector &&
        r.model === "RF-CLS"
    )
    .sort((a, b) => b.importance - a.importance)
    .slice(0, 10);

  const ctxEl = document.getElementById("featChart");
  if (ctxEl) {
    const ctx = ctxEl.getContext("2d");

    if (featChart) {
      featChart.destroy();
    }

    if (feats.length > 0) {
      const labels = feats.map(f => f.feature);
      const values = feats.map(f => f.importance);

      featChart = new Chart(ctx, {
        type: "bar",
        data: {
          labels: labels,
          datasets: [
            {
              label: "Importance",
              data: values
            }
          ]
        },
        options: {
          responsive: true,
          plugins: {
            legend: { display: false },
            title: {
              display: true,
              text: `${platform} ${country} ${sector} feature importance (RF)`
            }
          },
          scales: {
            x: {
              ticks: { font: { size: 10 } }
            }
          }
        }
      });
    } else {
      // clear chart area if no features
      ctx.clearRect(0, 0, ctxEl.width, ctxEl.height);
    }
  }

  const tipsArea = document.getElementById("tipsList");
  tipsArea.innerHTML = "";
  const tips = pickTips(platform, sector);
  tips.forEach(t => {
    const li = document.createElement("li");
    li.textContent = t;
    tipsArea.appendChild(li);
  });
}

document.addEventListener("DOMContentLoaded", async () => {
  await loadData();
  document
    .getElementById("showButton")
    .addEventListener("click", updateUI);
  updateUI();
});
