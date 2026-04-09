// =============================================
// CPU Scheduling Algorithms
// algorithms.js
// =============================================

/**
 * First Come First Serve (FCFS) - Non-Preemptive
 */
function fcfs(processes) {
  const procs = processes.map(p => ({ ...p })).sort((a, b) => a.arrivalTime - b.arrivalTime);
  let currentTime = 0;
  const gantt = [];
  const result = [];

  for (const p of procs) {
    if (currentTime < p.arrivalTime) {
      gantt.push({ pid: 'IDLE', start: currentTime, end: p.arrivalTime });
      currentTime = p.arrivalTime;
    }
    const start = currentTime;
    const end = currentTime + p.burstTime;
    gantt.push({ pid: p.pid, start, end });
    result.push({
      pid: p.pid,
      arrivalTime: p.arrivalTime,
      burstTime: p.burstTime,
      priority: p.priority,
      completionTime: end,
      turnaroundTime: end - p.arrivalTime,
      waitingTime: start - p.arrivalTime,
      responseTime: start - p.arrivalTime
    });
    currentTime = end;
  }
  return { result, gantt };
}

/**
 * Shortest Job First (SJF) - Non-Preemptive
 */
function sjf(processes) {
  const procs = processes.map(p => ({ ...p }));
  let currentTime = 0;
  const gantt = [];
  const result = [];
  const completed = new Set();

  while (completed.size < procs.length) {
    const available = procs.filter(p => !completed.has(p.pid) && p.arrivalTime <= currentTime);
    if (available.length === 0) {
      const nextArrival = Math.min(...procs.filter(p => !completed.has(p.pid)).map(p => p.arrivalTime));
      gantt.push({ pid: 'IDLE', start: currentTime, end: nextArrival });
      currentTime = nextArrival;
      continue;
    }
    available.sort((a, b) => a.burstTime - b.burstTime || a.arrivalTime - b.arrivalTime);
    const p = available[0];
    const start = currentTime;
    const end = currentTime + p.burstTime;
    gantt.push({ pid: p.pid, start, end });
    result.push({
      pid: p.pid,
      arrivalTime: p.arrivalTime,
      burstTime: p.burstTime,
      priority: p.priority,
      completionTime: end,
      turnaroundTime: end - p.arrivalTime,
      waitingTime: start - p.arrivalTime,
      responseTime: start - p.arrivalTime
    });
    completed.add(p.pid);
    currentTime = end;
  }
  return { result, gantt };
}

/**
 * Non-Preemptive Priority
 */
function nonPreemptivePriority(processes) {
  const procs = processes.map(p => ({ ...p }));
  let currentTime = 0;
  const gantt = [];
  const result = [];
  const completed = new Set();

  while (completed.size < procs.length) {
    const available = procs.filter(p => !completed.has(p.pid) && p.arrivalTime <= currentTime);
    if (available.length === 0) {
      const nextArrival = Math.min(...procs.filter(p => !completed.has(p.pid)).map(p => p.arrivalTime));
      gantt.push({ pid: 'IDLE', start: currentTime, end: nextArrival });
      currentTime = nextArrival;
      continue;
    }
    // Lower priority number = higher priority
    available.sort((a, b) => a.priority - b.priority || a.arrivalTime - b.arrivalTime);
    const p = available[0];
    const start = currentTime;
    const end = currentTime + p.burstTime;
    gantt.push({ pid: p.pid, start, end });
    result.push({
      pid: p.pid,
      arrivalTime: p.arrivalTime,
      burstTime: p.burstTime,
      priority: p.priority,
      completionTime: end,
      turnaroundTime: end - p.arrivalTime,
      waitingTime: start - p.arrivalTime,
      responseTime: start - p.arrivalTime
    });
    completed.add(p.pid);
    currentTime = end;
  }
  return { result, gantt };
}

/**
 * Round Robin (RR) - Preemptive
 */
function roundRobin(processes, quantum) {
  const procs = processes.map(p => ({ ...p, remaining: p.burstTime, firstRun: -1 }));
  procs.sort((a, b) => a.arrivalTime - b.arrivalTime);
  let currentTime = 0;
  const gantt = [];
  const queue = [];
  const completed = new Map();
  const inQueue = new Set();
  let idx = 0;

  // Enqueue initially arrived processes
  while (idx < procs.length && procs[idx].arrivalTime <= currentTime) {
    queue.push(procs[idx]);
    inQueue.add(procs[idx].pid);
    idx++;
  }

  while (queue.length > 0 || idx < procs.length) {
    if (queue.length === 0) {
      const nextTime = procs[idx].arrivalTime;
      gantt.push({ pid: 'IDLE', start: currentTime, end: nextTime });
      currentTime = nextTime;
      while (idx < procs.length && procs[idx].arrivalTime <= currentTime) {
        queue.push(procs[idx]);
        inQueue.add(procs[idx].pid);
        idx++;
      }
      continue;
    }

    const p = queue.shift();
    if (p.firstRun === -1) p.firstRun = currentTime;

    const execTime = Math.min(quantum, p.remaining);
    gantt.push({ pid: p.pid, start: currentTime, end: currentTime + execTime });
    currentTime += execTime;
    p.remaining -= execTime;

    // Enqueue newly arrived processes
    while (idx < procs.length && procs[idx].arrivalTime <= currentTime) {
      queue.push(procs[idx]);
      inQueue.add(procs[idx].pid);
      idx++;
    }

    if (p.remaining > 0) {
      queue.push(p);
    } else {
      completed.set(p.pid, {
        pid: p.pid,
        arrivalTime: p.arrivalTime,
        burstTime: p.burstTime,
        priority: p.priority,
        completionTime: currentTime,
        turnaroundTime: currentTime - p.arrivalTime,
        waitingTime: currentTime - p.arrivalTime - p.burstTime,
        responseTime: p.firstRun - p.arrivalTime
      });
    }
  }

  const result = procs.map(p => completed.get(p.pid)).filter(Boolean);
  return { result, gantt };
}

/**
 * Shortest Remaining Time First (SRTF) - Preemptive
 */
function srtf(processes) {
  const procs = processes.map(p => ({ ...p, remaining: p.burstTime, firstRun: -1, completionTime: 0 }));
  const n = procs.length;
  const totalTime = procs.reduce((s, p) => Math.max(s, p.arrivalTime + p.burstTime), 0);
  const gantt = [];
  let currentTime = 0;
  let completed = 0;
  let lastPid = null;
  let segStart = 0;

  while (completed < n) {
    const available = procs.filter(p => p.arrivalTime <= currentTime && p.remaining > 0);
    if (available.length === 0) {
      if (lastPid !== 'IDLE') {
        if (lastPid !== null) gantt.push({ pid: lastPid, start: segStart, end: currentTime });
        segStart = currentTime;
        lastPid = 'IDLE';
      }
      currentTime++;
      continue;
    }

    available.sort((a, b) => a.remaining - b.remaining || a.arrivalTime - b.arrivalTime);
    const p = available[0];

    if (p.pid !== lastPid) {
      if (lastPid !== null) gantt.push({ pid: lastPid, start: segStart, end: currentTime });
      segStart = currentTime;
      lastPid = p.pid;
    }

    if (p.firstRun === -1) p.firstRun = currentTime;
    p.remaining--;
    currentTime++;

    if (p.remaining === 0) {
      p.completionTime = currentTime;
      completed++;
    }
  }

  if (lastPid !== null) gantt.push({ pid: lastPid, start: segStart, end: currentTime });

  const result = procs.map(p => ({
    pid: p.pid,
    arrivalTime: p.arrivalTime,
    burstTime: p.burstTime,
    priority: p.priority,
    completionTime: p.completionTime,
    turnaroundTime: p.completionTime - p.arrivalTime,
    waitingTime: p.completionTime - p.arrivalTime - p.burstTime,
    responseTime: p.firstRun - p.arrivalTime
  }));

  return { result, gantt };
}

/**
 * Preemptive Priority
 */
function preemptivePriority(processes) {
  const procs = processes.map(p => ({ ...p, remaining: p.burstTime, firstRun: -1, completionTime: 0 }));
  const n = procs.length;
  let currentTime = 0;
  let completed = 0;
  const gantt = [];
  let lastPid = null;
  let segStart = 0;

  while (completed < n) {
    const available = procs.filter(p => p.arrivalTime <= currentTime && p.remaining > 0);
    if (available.length === 0) {
      if (lastPid !== 'IDLE') {
        if (lastPid !== null) gantt.push({ pid: lastPid, start: segStart, end: currentTime });
        segStart = currentTime;
        lastPid = 'IDLE';
      }
      currentTime++;
      continue;
    }

    available.sort((a, b) => a.priority - b.priority || a.arrivalTime - b.arrivalTime);
    const p = available[0];

    if (p.pid !== lastPid) {
      if (lastPid !== null) gantt.push({ pid: lastPid, start: segStart, end: currentTime });
      segStart = currentTime;
      lastPid = p.pid;
    }

    if (p.firstRun === -1) p.firstRun = currentTime;
    p.remaining--;
    currentTime++;

    if (p.remaining === 0) {
      p.completionTime = currentTime;
      completed++;
    }
  }

  if (lastPid !== null) gantt.push({ pid: lastPid, start: segStart, end: currentTime });

  const result = procs.map(p => ({
    pid: p.pid,
    arrivalTime: p.arrivalTime,
    burstTime: p.burstTime,
    priority: p.priority,
    completionTime: p.completionTime,
    turnaroundTime: p.completionTime - p.arrivalTime,
    waitingTime: p.completionTime - p.arrivalTime - p.burstTime,
    responseTime: p.firstRun - p.arrivalTime
  }));

  return { result, gantt };
}

/**
 * Priority with Round Robin - Preemptive
 * Groups by priority level, applies RR within each group
 */
function priorityRoundRobin(processes, quantum) {
  const procs = processes.map(p => ({ ...p, remaining: p.burstTime, firstRun: -1, completionTime: 0 }));
  const n = procs.length;
  let currentTime = 0;
  let completed = 0;
  const gantt = [];
  const done = new Set();

  while (completed < n) {
    const available = procs.filter(p => p.arrivalTime <= currentTime && p.remaining > 0);
    if (available.length === 0) {
      const next = Math.min(...procs.filter(p => p.remaining > 0).map(p => p.arrivalTime));
      gantt.push({ pid: 'IDLE', start: currentTime, end: next });
      currentTime = next;
      continue;
    }

    const topPriority = Math.min(...available.map(p => p.priority));
    const topGroup = available.filter(p => p.priority === topPriority);
    topGroup.sort((a, b) => a.arrivalTime - b.arrivalTime);

    const p = topGroup[0];
    if (p.firstRun === -1) p.firstRun = currentTime;

    const execTime = Math.min(quantum, p.remaining);
    gantt.push({ pid: p.pid, start: currentTime, end: currentTime + execTime });
    currentTime += execTime;
    p.remaining -= execTime;

    if (p.remaining === 0) {
      p.completionTime = currentTime;
      completed++;
    }
  }

  const result = procs.map(p => ({
    pid: p.pid,
    arrivalTime: p.arrivalTime,
    burstTime: p.burstTime,
    priority: p.priority,
    completionTime: p.completionTime,
    turnaroundTime: p.completionTime - p.arrivalTime,
    waitingTime: p.completionTime - p.arrivalTime - p.burstTime,
    responseTime: p.firstRun - p.arrivalTime
  }));

  return { result, gantt };
}

/**
 * Calculate aggregate statistics
 */
function calculateStats(result, totalTime) {
  const n = result.length;
  const avgWT = result.reduce((s, p) => s + p.waitingTime, 0) / n;
  const avgTAT = result.reduce((s, p) => s + p.turnaroundTime, 0) / n;
  const avgRT = result.reduce((s, p) => s + p.responseTime, 0) / n;
  const totalBurst = result.reduce((s, p) => s + p.burstTime, 0);
  const cpuUtilization = totalTime > 0 ? (totalBurst / totalTime) * 100 : 0;
  const throughput = totalTime > 0 ? n / totalTime : 0;

  return {
    avgWT: avgWT.toFixed(2),
    avgTAT: avgTAT.toFixed(2),
    avgRT: avgRT.toFixed(2),
    cpuUtilization: cpuUtilization.toFixed(2),
    throughput: throughput.toFixed(4)
  };
}

// Export for use in script.js
window.Algorithms = {
  fcfs,
  sjf,
  nonPreemptivePriority,
  roundRobin,
  srtf,
  preemptivePriority,
  priorityRoundRobin,
  calculateStats
};
