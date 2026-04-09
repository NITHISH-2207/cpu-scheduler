// =============================================
// Chart Rendering
// charts.js
// =============================================

const PROCESS_COLORS = [
  '#00f5d4', '#f72585', '#7209b7', '#3a86ff', '#fb8500',
  '#06d6a0', '#ef233c', '#8338ec', '#ffbe0b', '#43aa8b',
  '#f77f00', '#4cc9f0', '#e63946', '#2dc653', '#9d4edd'
];

const IDLE_COLOR = 'rgba(255,255,255,0.08)';

let ganttChartInstance = null;
let pieChartInstance = null;
let barChartInstance = null;

function getPidColor(pid, pidList) {
  if (pid === 'IDLE') return IDLE_COLOR;
  const idx = pidList.indexOf(pid);
  return PROCESS_COLORS[idx % PROCESS_COLORS.length];
}

/**
 * Render Gantt Chart as a custom canvas drawing (not native Chart.js)
 */
function renderGanttChart(gantt, result) {
  const canvas = document.getElementById('ganttCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const pidList = result.map(r => r.pid);
  const totalTime = gantt.length > 0 ? gantt[gantt.length - 1].end : 1;
  const isDark = document.body.getAttribute('data-theme') !== 'light';

  const padding = { top: 20, bottom: 50, left: 60, right: 20 };
  const barHeight = 50;
  const width = canvas.width = canvas.parentElement.clientWidth || 800;
  const height = canvas.height = barHeight + padding.top + padding.bottom;

  ctx.clearRect(0, 0, width, height);

  const drawWidth = width - padding.left - padding.right;

  gantt.forEach(seg => {
    const x = padding.left + (seg.start / totalTime) * drawWidth;
    const w = Math.max(1, ((seg.end - seg.start) / totalTime) * drawWidth);
    const color = getPidColor(seg.pid, pidList);

    // Draw bar
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, padding.top, w, barHeight, 4);
    ctx.fill();

    // Border
    ctx.strokeStyle = isDark ? 'rgba(0,0,0,0.4)' : 'rgba(0,0,0,0.2)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Label
    if (w > 20) {
      ctx.fillStyle = seg.pid === 'IDLE' ? (isDark ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.3)') : '#fff';
      ctx.font = 'bold 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(seg.pid, x + w / 2, padding.top + barHeight / 2 + 4);
    }
  });

  // Draw time axis
  ctx.fillStyle = isDark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)';
  ctx.font = '10px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';

  // Tick marks at segment boundaries
  const ticks = [...new Set(gantt.flatMap(s => [s.start, s.end]))].sort((a, b) => a - b);
  ticks.forEach(t => {
    const x = padding.left + (t / totalTime) * drawWidth;
    ctx.beginPath();
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.2)';
    ctx.moveTo(x, padding.top + barHeight);
    ctx.lineTo(x, padding.top + barHeight + 6);
    ctx.stroke();
    ctx.fillText(t, x, padding.top + barHeight + 18);
  });

  // Axis label
  ctx.fillStyle = isDark ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.4)';
  ctx.font = '10px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('Time →', padding.left, padding.top + barHeight + 35);
}

/**
 * Render Pie Chart - CPU Time Distribution
 */
function renderPieChart(result) {
  const ctx = document.getElementById('pieChart');
  if (!ctx) return;

  if (pieChartInstance) pieChartInstance.destroy();

  const pidList = result.map(r => r.pid);
  const data = result.map(r => r.burstTime);
  const colors = pidList.map(pid => getPidColor(pid, pidList));
  const isDark = document.body.getAttribute('data-theme') !== 'light';
  const textColor = isDark ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.7)';

  pieChartInstance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: pidList,
      datasets: [{
        data,
        backgroundColor: colors,
        borderColor: isDark ? '#0a0f1e' : '#f0f4ff',
        borderWidth: 3,
        hoverOffset: 8
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      cutout: '60%',
      plugins: {
        legend: {
          position: 'right',
          labels: {
            color: textColor,
            font: { family: "'JetBrains Mono', monospace", size: 11 },
            padding: 12,
            usePointStyle: true,
            pointStyleWidth: 10
          }
        },
        tooltip: {
          backgroundColor: isDark ? 'rgba(15,20,40,0.95)' : 'rgba(255,255,255,0.95)',
          titleColor: isDark ? '#00f5d4' : '#7209b7',
          bodyColor: textColor,
          borderColor: isDark ? 'rgba(0,245,212,0.2)' : 'rgba(114,9,183,0.2)',
          borderWidth: 1,
          callbacks: {
            label: ctx => ` ${ctx.label}: ${ctx.raw} units (${((ctx.raw / ctx.dataset.data.reduce((a, b) => a + b, 0)) * 100).toFixed(1)}%)`
          }
        }
      }
    }
  });
}

/**
 * Render Bar Chart - Waiting Time Comparison
 */
function renderBarChart(result) {
  const ctx = document.getElementById('barChart');
  if (!ctx) return;

  if (barChartInstance) barChartInstance.destroy();

  const pidList = result.map(r => r.pid);
  const colors = pidList.map(pid => getPidColor(pid, pidList));
  const isDark = document.body.getAttribute('data-theme') !== 'light';
  const textColor = isDark ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.7)';
  const gridColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';

  barChartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: pidList,
      datasets: [
        {
          label: 'Waiting Time',
          data: result.map(r => r.waitingTime),
          backgroundColor: colors.map(c => c + 'cc'),
          borderColor: colors,
          borderWidth: 2,
          borderRadius: 6,
          borderSkipped: false
        },
        {
          label: 'Turnaround Time',
          data: result.map(r => r.turnaroundTime),
          backgroundColor: colors.map(c => c + '44'),
          borderColor: colors.map(c => c + '88'),
          borderWidth: 1.5,
          borderRadius: 6,
          borderSkipped: false
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: {
          labels: {
            color: textColor,
            font: { family: "'JetBrains Mono', monospace", size: 11 },
            usePointStyle: true
          }
        },
        tooltip: {
          backgroundColor: isDark ? 'rgba(15,20,40,0.95)' : 'rgba(255,255,255,0.95)',
          titleColor: isDark ? '#00f5d4' : '#7209b7',
          bodyColor: textColor,
          borderColor: isDark ? 'rgba(0,245,212,0.2)' : 'rgba(114,9,183,0.2)',
          borderWidth: 1
        }
      },
      scales: {
        x: {
          ticks: { color: textColor, font: { family: "'JetBrains Mono', monospace", size: 11 } },
          grid: { color: gridColor }
        },
        y: {
          beginAtZero: true,
          ticks: { color: textColor, font: { family: "'JetBrains Mono', monospace", size: 11 } },
          grid: { color: gridColor }
        }
      }
    }
  });
}

/**
 * Refresh all charts with new data
 */
function renderAllCharts(gantt, result) {
  renderGanttChart(gantt, result);
  renderPieChart(result);
  renderBarChart(result);
}

/**
 * Re-render on theme change
 */
function refreshChartsTheme(gantt, result) {
  if (!gantt || !result) return;
  renderAllCharts(gantt, result);
}

window.Charts = {
  renderAllCharts,
  refreshChartsTheme,
  renderGanttChart
};
