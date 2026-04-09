// =============================================
// UI Logic & Simulation Controller
// script.js
// =============================================

let processes = [];
let lastGantt = null;
let lastResult = null;
let processCounter = 1;

const SAMPLE_DATA = [
  { pid: 'P1', arrivalTime: 0, burstTime: 5, priority: 2 },
  { pid: 'P2', arrivalTime: 1, burstTime: 3, priority: 1 },
  { pid: 'P3', arrivalTime: 2, burstTime: 8, priority: 3 },
  { pid: 'P4', arrivalTime: 3, burstTime: 6, priority: 2 }
];

// ─── Init ──────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  try {
    // Only call renderProcessTable if the elements exist
    if (document.getElementById('processTableBody')) {
      renderProcessTable();
    }
    
    setupEventListeners();
    
    // Only call updateAlgorithmInfo if the elements exist
    if (document.getElementById('algorithmSelect') && document.getElementById('algoBadge')) {
      updateAlgorithmInfo();
    }
    
    animateDashboard();
    debugElements();
  } catch (error) {
    console.error('Initialization error:', error);
  }
});

function debugElements() {
  console.log('Debug - Checking elements:');
  console.log('menuToggle:', document.getElementById('menuToggle'));
  console.log('homeBtn:', document.getElementById('homeBtn'));
  console.log('exitBtn:', document.getElementById('exitBtn'));
  console.log('addProcessBtn:', document.getElementById('addProcessBtn'));
  console.log('runBtn:', document.getElementById('runBtn'));
}


function animateDashboard() {
  // Animate cards and stat cards if they exist
  const cards = document.querySelectorAll('.card');
  const statCards = document.querySelectorAll('.stat-card');
  
  cards.forEach((el, i) => {
    el.style.animationDelay = `${i * 0.06}s`;
    el.classList.add('fade-in');
  });
  
  statCards.forEach((el, i) => {
    el.style.animationDelay = `${i * 0.06}s`;
    el.classList.add('fade-in');
  });
}

// ─── Event Listeners ──────────────────────────────────────────────────────
function setupEventListeners() {
  // Basic functionality
  const addProcessBtn = document.getElementById('addProcessBtn');
  if (addProcessBtn) addProcessBtn.addEventListener('click', addProcess);
  
  const clearBtn = document.getElementById('clearBtn');
  if (clearBtn) clearBtn.addEventListener('click', clearData);
  
  const loadSampleBtn = document.getElementById('loadSampleBtn');
  if (loadSampleBtn) loadSampleBtn.addEventListener('click', loadSampleData);
  
  const runBtn = document.getElementById('runBtn');
  if (runBtn) runBtn.addEventListener('click', runSimulation);
  
  const themeToggle = document.getElementById('themeToggle');
  if (themeToggle) themeToggle.addEventListener('click', toggleTheme);
  
  const algorithmSelect = document.getElementById('algorithmSelect');
  if (algorithmSelect) algorithmSelect.addEventListener('change', updateAlgorithmInfo);
  
  // Menu toggle
  const menuToggle = document.getElementById('menuToggle');
  if (menuToggle) menuToggle.addEventListener('click', toggleSidebar);

  // Navigation buttons
  const homeBtn = document.getElementById('homeBtn');
  if (homeBtn) {
    homeBtn.addEventListener('click', () => {
      console.log('Home button clicked');
      // Scroll to top of current page
      window.scrollTo({ top: 0, behavior: 'smooth' });
      // Reset to dashboard section
      document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
      const dashboardItem = document.querySelector('[data-section="dashboardSection"]');
      if (dashboardItem) dashboardItem.classList.add('active');
      document.querySelectorAll('.section').forEach(s => s.classList.remove('active-section'));
      const dashboardSection = document.getElementById('dashboardSection');
      if (dashboardSection) dashboardSection.classList.add('active-section');
    });
  }
  
  const exitBtn = document.getElementById('exitBtn');
  if (exitBtn) {
    exitBtn.addEventListener('click', () => {
      console.log('Exit button clicked');
      window.location.href = 'landing.html';
    });
  }

  // Algorithm card clicks
  const algorithmCards = document.querySelectorAll('.algorithm-card');
  console.log('Found algorithm cards:', algorithmCards.length);
  
  algorithmCards.forEach((card, index) => {
    console.log(`Card ${index}:`, card.getAttribute('data-algorithm'));
    
    // Add click listener to the entire card
    card.addEventListener('click', (e) => {
      // Check if the click is on the simulate button
      if (e.target.classList.contains('simulate-btn')) {
        e.stopPropagation(); // Prevent card click
        const algorithm = card.getAttribute('data-algorithm');
        console.log('Simulate button clicked for algorithm:', algorithm);
        
        // Navigate to upload page with algorithm parameter
        const uploadUrl = `upload.html?algorithm=${algorithm}`;
        console.log('Navigating to:', uploadUrl);
        window.location.href = uploadUrl;
      } else {
        // Card click (not button) - you can add different behavior if needed
        const algorithm = card.getAttribute('data-algorithm');
        console.log('Card clicked (not button) for algorithm:', algorithm);
        
        // Navigate to upload page with algorithm parameter
        const uploadUrl = `upload.html?algorithm=${algorithm}`;
        console.log('Navigating to:', uploadUrl);
        window.location.href = uploadUrl;
      }
    });
  });

  // Also add direct listeners for simulate buttons
  document.querySelectorAll('.simulate-btn').forEach((btn, index) => {
    console.log(`Found simulate button ${index}`);
    btn.addEventListener('click', (e) => {
      e.stopPropagation(); // Prevent card click event
      const card = btn.closest('.algorithm-card');
      const algorithm = card.getAttribute('data-algorithm');
      console.log('Simulate button directly clicked for algorithm:', algorithm);
      
      // Navigate to upload page with algorithm parameter
      const uploadUrl = `upload.html?algorithm=${algorithm}`;
      console.log('Navigating to:', uploadUrl);
      window.location.href = uploadUrl;
    });
  });

  // Sidebar nav
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', () => {
      document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
      item.classList.add('active');
      const target = item.getAttribute('data-section');
      document.querySelectorAll('.section').forEach(s => s.classList.remove('active-section'));
      const targetEl = document.getElementById(target);
      if (targetEl) {
        targetEl.classList.add('active-section');
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  // Validate numeric inputs
  ['arrivalTime', 'burstTime', 'priority', 'quantum'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', () => {
      if (el.value < 0) el.value = 0;
    });
  });

  window.addEventListener('resize', () => {
    if (lastGantt && lastResult) {
      Charts.renderGanttChart(lastGantt, lastResult);
    }
  });
}

// ─── Algorithm Selection ───────────────────────────────────────────────────
function selectAlgorithm(algorithm) {
  // Update the hidden select element
  document.getElementById('algorithmSelect').value = algorithm;
  
  // Update algorithm info
  updateAlgorithmInfo();
  
  // Show visual feedback
  document.querySelectorAll('.algorithm-card').forEach(card => {
    card.classList.remove('selected');
  });
  
  const selectedCard = document.querySelector(`[data-algorithm="${algorithm}"]`);
  if (selectedCard) {
    selectedCard.classList.add('selected');
  }
  
  // Show toast notification
  const algoInfo = ALGO_INFO[algorithm];
  showToast(`✓ ${algoInfo.name} selected`, 'success');
}

// ─── Algorithm Info ────────────────────────────────────────────────────────
const ALGO_INFO = {
  fcfs: { name: 'First Come First Serve', type: 'Non-Preemptive', desc: 'Processes are executed in arrival order. Simple but can cause convoy effect.' },
  sjf: { name: 'Shortest Job First', type: 'Non-Preemptive', desc: 'Selects the process with the smallest burst time. Optimal average waiting time.' },
  nonPreemptivePriority: { name: 'Non-Preemptive Priority', type: 'Non-Preemptive', desc: 'Executes based on priority (lower number = higher priority). No preemption.' },
  roundRobin: { name: 'Round Robin', type: 'Preemptive', desc: 'Each process gets a fixed time quantum cyclically. Fair and prevents starvation.' },
  srtf: { name: 'Shortest Remaining Time First', type: 'Preemptive', desc: 'Preemptive version of SJF. Always runs the process closest to completion.' },
  preemptivePriority: { name: 'Preemptive Priority', type: 'Preemptive', desc: 'Higher-priority arriving processes preempt the current process immediately.' },
  priorityRR: { name: 'Priority with Round Robin', type: 'Preemptive', desc: 'Combines priority scheduling with round robin for processes at the same priority level.' }
};

function updateAlgorithmInfo() {
  const val = document.getElementById('algorithmSelect').value;
  const info = ALGO_INFO[val];
  const badge = document.getElementById('algoBadge');
  const desc = document.getElementById('algoDesc');
  const quantumRow = document.getElementById('quantumRow');

  if (badge) badge.textContent = info.type;
  badge.className = 'algo-badge ' + (info.type === 'Preemptive' ? 'preemptive' : 'non-preemptive');
  if (desc) desc.textContent = info.desc;

  const needsQuantum = ['roundRobin', 'priorityRR'].includes(val);
  if (quantumRow) quantumRow.style.display = needsQuantum ? 'flex' : 'none';
}

// ─── Process Management ───────────────────────────────────────────────────
function addProcess() {
  const pid = document.getElementById('processId').value.trim() || `P${processCounter}`;
  const at = parseInt(document.getElementById('arrivalTime').value) || 0;
  const bt = parseInt(document.getElementById('burstTime').value);
  const pr = parseInt(document.getElementById('priority').value) || 1;

  if (!bt || bt <= 0) {
    showToast('⚠ Burst Time must be greater than 0', 'error');
    return;
  }

  if (processes.find(p => p.pid === pid)) {
    showToast(`⚠ Process "${pid}" already exists`, 'error');
    return;
  }

  processes.push({ pid, arrivalTime: at, burstTime: bt, priority: pr });
  processCounter++;

  // Reset form
  document.getElementById('processId').value = `P${processCounter}`;
  document.getElementById('arrivalTime').value = '';
  document.getElementById('burstTime').value = '';
  document.getElementById('priority').value = '';

  renderProcessTable();
  showToast(`✓ Process ${pid} added`, 'success');
}

function removeProcess(pid) {
  processes = processes.filter(p => p.pid !== pid);
  renderProcessTable();
  showToast(`Process ${pid} removed`, 'info');
}

function clearData() {
  processes = [];
  processCounter = 1;
  document.getElementById('processId').value = 'P1';
  renderProcessTable();
  clearResults();
  showToast('Data cleared', 'info');
}

function loadSampleData() {
  processes = SAMPLE_DATA.map(p => ({ ...p }));
  processCounter = processes.length + 1;
  renderProcessTable();
  showToast('✓ Sample data loaded', 'success');
}

function renderProcessTable() {
  const tbody = document.getElementById('processTableBody');
  const empty = document.getElementById('emptyState');
  const processCountEl = document.getElementById('processCount');

  if (processes.length === 0) {
    if (tbody) tbody.innerHTML = '';
    if (empty) empty.style.display = 'flex';
    if (processCountEl) processCountEl.textContent = '0';
    return;
  }
  if (empty) empty.style.display = 'none';

  if (tbody) {
    tbody.innerHTML = processes.map(p => `
      <tr class="process-row" data-pid="${p.pid}">
        <td><span class="pid-badge">${p.pid}</span></td>
        <td>${p.arrivalTime}</td>
        <td>${p.burstTime}</td>
        <td>${p.priority}</td>
        <td>
          <button class="icon-btn delete-btn" onclick="removeProcess('${p.pid}')" title="Remove">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>
          </button>
        </td>
      </tr>
    `).join('');
  }

  if (processCountEl) processCountEl.textContent = processes.length;
}

function updateProcessCount(n) {
  const el = document.getElementById('processCount');
  if (el) el.textContent = n;
}

// ─── Simulation ───────────────────────────────────────────────────────────
function runSimulation() {
  if (processes.length === 0) {
    showToast('⚠ Please add at least one process', 'error');
    return;
  }

  const algo = document.getElementById('algorithmSelect').value;
  const quantum = parseInt(document.getElementById('quantum').value) || 2;

  // Show loading
  const runBtn = document.getElementById('runBtn');
  runBtn.classList.add('loading');
  runBtn.textContent = 'Running...';

  setTimeout(() => {
    try {
      let output;
      switch (algo) {
        case 'fcfs': output = Algorithms.fcfs(processes); break;
        case 'sjf': output = Algorithms.sjf(processes); break;
        case 'nonPreemptivePriority': output = Algorithms.nonPreemptivePriority(processes); break;
        case 'roundRobin': output = Algorithms.roundRobin(processes, quantum); break;
        case 'srtf': output = Algorithms.srtf(processes); break;
        case 'preemptivePriority': output = Algorithms.preemptivePriority(processes); break;
        case 'priorityRR': output = Algorithms.priorityRoundRobin(processes, quantum); break;
        default: output = Algorithms.fcfs(processes);
      }

      const { result, gantt } = output;
      const totalTime = gantt.length > 0 ? gantt[gantt.length - 1].end : 1;
      const stats = Algorithms.calculateStats(result, totalTime);

      lastGantt = gantt;
      lastResult = result;

      displayResults(result, stats, algo, quantum);
      Charts.renderAllCharts(gantt, result);

      // Scroll to results
      document.getElementById('resultsSection').scrollIntoView({ behavior: 'smooth' });
      showToast(`✓ Simulation complete — ${ALGO_INFO[algo].name}`, 'success');
    } catch (err) {
      showToast('❌ Simulation error: ' + err.message, 'error');
      console.error(err);
    }

    runBtn.classList.remove('loading');
    runBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg> Run Simulation';
  }, 300);
}

function displayResults(result, stats, algo, quantum) {
  const section = document.getElementById('resultsSection');
  section.style.display = 'block';

  // Update algo header
  document.getElementById('resultAlgoName').textContent = ALGO_INFO[algo].name;
  if (['roundRobin', 'priorityRR'].includes(algo)) {
    document.getElementById('resultQuantum').textContent = `Quantum: ${quantum}`;
    document.getElementById('resultQuantum').style.display = 'inline';
  } else {
    document.getElementById('resultQuantum').style.display = 'none';
  }

  // Stats cards
  document.getElementById('statAvgWT').textContent = stats.avgWT;
  document.getElementById('statAvgTAT').textContent = stats.avgTAT;
  document.getElementById('statAvgRT').textContent = stats.avgRT;
  document.getElementById('statCPU').textContent = stats.cpuUtilization + '%';
  document.getElementById('statThroughput').textContent = stats.throughput;

  // Result table
  const tbody = document.getElementById('resultTableBody');
  tbody.innerHTML = result.map((p, i) => `
    <tr style="animation-delay: ${i * 0.05}s" class="result-row">
      <td><span class="pid-badge" style="background: ${getProcessColor(i)}">${p.pid}</span></td>
      <td>${p.arrivalTime}</td>
      <td>${p.burstTime}</td>
      <td>${p.priority}</td>
      <td class="highlight">${p.completionTime}</td>
      <td class="highlight-secondary">${p.waitingTime}</td>
      <td class="highlight-secondary">${p.turnaroundTime}</td>
      <td class="highlight-secondary">${p.responseTime}</td>
    </tr>
  `).join('');
}

function clearResults() {
  document.getElementById('resultsSection').style.display = 'none';
  lastGantt = null;
  lastResult = null;
}

function getProcessColor(index) {
  const colors = ['#00f5d4', '#f72585', '#7209b7', '#3a86ff', '#fb8500', '#06d6a0', '#ef233c', '#8338ec'];
  return colors[index % colors.length] + '33';
}

// ─── Sidebar Toggle ────────────────────────────────────────────────────────
function toggleSidebar() {
  const sidebar = document.querySelector('.sidebar');
  sidebar.classList.toggle('open');
}

// ─── Theme Toggle ─────────────────────────────────────────────────────────
let isDark = true;
function toggleTheme() {
  isDark = !isDark;
  document.body.setAttribute('data-theme', isDark ? 'dark' : 'light');
  const btn = document.getElementById('themeToggle');
  btn.innerHTML = isDark
    ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg> Light Mode'
    : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg> Dark Mode';

  if (lastGantt && lastResult) {
    setTimeout(() => Charts.refreshChartsTheme(lastGantt, lastResult), 100);
  }
}

// ─── Toast Notifications ──────────────────────────────────────────────────
function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  requestAnimationFrame(() => toast.classList.add('show'));
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// Expose removeProcess globally
window.removeProcess = removeProcess;
