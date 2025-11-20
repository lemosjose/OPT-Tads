const os = require('os');
const { execSync } = require('child_process');

function getCpuInfo() {
  const cpus = os.cpus();
  const loadAvg = os.loadavg();
  return {
    count: cpus.length,
    loadAverage: loadAvg,
    model: cpus[0].model
  };
}

function getMemoryInfo() {
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const usedMem = totalMem - freeMem;
  return {
    total: totalMem,
    free: freeMem,
    used: usedMem,
    usagePercent: Math.round((usedMem / totalMem) * 100)
  };
}

function getSystemUptime() {
  return os.uptime();
}

function getProcessList() {
  try {
    const psOutput = execSync('ps aux', { encoding: 'utf8', timeout: 2000 });
    const lines = psOutput.trim().split('\n').slice(1);
    const processes = lines.map(line => {
      const parts = line.trim().split(/\s+/);
      if (parts.length < 11) {
        return null;
      }
      return {
        pid: parseInt(parts[1]) || 0,
        cpu: parseFloat(parts[2]) || 0,
        mem: parseFloat(parts[3]) || 0,
        command: parts.slice(10).join(' ').substring(0, 100)
      };
    }).filter(p => p !== null && p.pid > 0);
    return processes;
  } catch (error) {
    console.error('Error getting process list:', error.message);
    return [];
  }
}

function getAllStats() {
  return {
    cpu: getCpuInfo(),
    memory: getMemoryInfo(),
    uptime: getSystemUptime(),
    processes: getProcessList()
  };
}

module.exports = {
  getCpuInfo,
  getMemoryInfo,
  getSystemUptime,
  getProcessList,
  getAllStats
};

