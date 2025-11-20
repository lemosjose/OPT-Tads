const { getAllStats, getProcessList } = require('./stats');
const { execSync } = require('child_process');

function setupSocketHandlers(io) {
  io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);
    
    const statsInterval = setInterval(() => {
      try {
        const stats = getAllStats();
        socket.emit('stats', stats);
      } catch (error) {
        console.error('Error getting stats:', error);
      }
    }, 2000);

    const processesInterval = setInterval(() => {
      try {
        const processes = getProcessList();
        socket.emit('processes', processes);
      } catch (error) {
        console.error('Error getting processes:', error);
      }
    }, 3000);

    socket.on('killProcess', (data) => {
      const pid = data.pid;
      if (!pid || isNaN(pid)) {
        socket.emit('killProcessResult', { success: false, error: 'Invalid PID' });
        return;
      }

      try {
        execSync(`kill ${pid}`, { timeout: 1000 });
        socket.emit('killProcessResult', { success: true, pid: pid });
      } catch (error) {
        socket.emit('killProcessResult', { success: false, error: error.message, pid: pid });
      }
    });

    socket.on('zabbixQuery', (data) => {
      const queryType = data.query;
      let response = { query: queryType, timestamp: Date.now() };

      switch (queryType) {
        case 'cpu':
          response.data = getAllStats().cpu;
          break;
        case 'memory':
          response.data = getAllStats().memory;
          break;
        case 'uptime':
          response.data = { uptime: getAllStats().uptime };
          break;
        case 'processes':
          response.data = getProcessList();
          break;
        default:
          response.data = getAllStats();
      }

      socket.emit('zabbixResponse', response);
    });

    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id);
      clearInterval(statsInterval);
      clearInterval(processesInterval);
    });
  });
}

module.exports = { setupSocketHandlers };

