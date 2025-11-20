$(document).ready(function() {
  const socket = io();

  socket.on('connect', function() {
    console.log('Connected to server');
    $('#cpuInfo').text('Connected - Waiting for data...');
    $('#memoryInfo').text('Connected - Waiting for data...');
    $('#uptimeInfo').text('Connected - Waiting for data...');
  });

  socket.on('connect_error', function(error) {
    console.error('Connection error:', error);
    $('#cpuInfo').text('Connection error - Check server');
    $('#memoryInfo').text('Connection error - Check server');
    $('#uptimeInfo').text('Connection error - Check server');
  });

  socket.on('disconnect', function() {
    console.log('Disconnected from server');
    $('#cpuInfo').text('Disconnected from server');
    $('#memoryInfo').text('Disconnected from server');
    $('#uptimeInfo').text('Disconnected from server');
  });

  socket.on('stats', function(data) {
    try {
      if (data && data.cpu && data.memory && data.uptime !== undefined) {
        updateCpuInfo(data.cpu);
        updateMemoryInfo(data.memory);
        updateUptimeInfo(data.uptime);
      }
    } catch (error) {
      console.error('Error updating stats:', error);
    }
  });

  socket.on('processes', function(processes) {
    try {
      if (Array.isArray(processes)) {
        updateProcessTable(processes);
      }
    } catch (error) {
      console.error('Error updating processes:', error);
    }
  });

  socket.on('killProcessResult', function(result) {
    displayKillResult(result);
  });

  socket.on('zabbixResponse', function(response) {
    displayZabbixResponse(response);
  });

  function updateCpuInfo(cpuData) {
    const cpuText = `Cores: ${cpuData.count}<br>Load Average: ${cpuData.loadAverage[0].toFixed(2)}, ${cpuData.loadAverage[1].toFixed(2)}, ${cpuData.loadAverage[2].toFixed(2)}<br>Model: ${cpuData.model}`;
    $('#cpuInfo').html(cpuText);
  }

  function updateMemoryInfo(memData) {
    const totalGB = (memData.total / (1024 * 1024 * 1024)).toFixed(2);
    const usedGB = (memData.used / (1024 * 1024 * 1024)).toFixed(2);
    const freeGB = (memData.free / (1024 * 1024 * 1024)).toFixed(2);
    const memText = `Total: ${totalGB} GB<br>Used: ${usedGB} GB (${memData.usagePercent}%)<br>Free: ${freeGB} GB`;
    $('#memoryInfo').html(memText);
  }

  function updateUptimeInfo(uptime) {
    const days = Math.floor(uptime / 86400);
    const hours = Math.floor((uptime % 86400) / 3600);
    const minutes = Math.floor((uptime % 3600) / 60);
    const seconds = Math.floor(uptime % 60);
    const uptimeText = `${days}d ${hours}h ${minutes}m ${seconds}s`;
    $('#uptimeInfo').text(uptimeText);
  }

  function updateProcessTable(processes) {
    const tbody = $('#processTableBody');
    tbody.empty();

    processes.forEach(function(process) {
      const row = $('<tr>');
      row.append($('<td>').text(process.pid));
      row.append($('<td>').text(process.cpu.toFixed(2)));
      row.append($('<td>').text(process.mem.toFixed(2)));
      row.append($('<td>').text(process.command));
      
      const killBtn = $('<button>')
        .text('Kill')
        .addClass('kill-btn')
        .css({
          'padding': '5px 10px',
          'background': '#e74c3c',
          'color': 'white',
          'border': 'none',
          'border-radius': '3px',
          'cursor': 'pointer',
          'font-size': '0.9em'
        })
        .click(function() {
          killProcess(process.pid);
        });
      
      row.append($('<td>').append(killBtn));
      tbody.append(row);
    });
  }

  function killProcess(pid) {
    socket.emit('killProcess', { pid: pid });
  }

  $('#killProcessBtn').click(function() {
    const pid = parseInt($('#killPidInput').val());
    if (pid) {
      killProcess(pid);
      $('#killPidInput').val('');
    }
  });

  function displayKillResult(result) {
    const resultDiv = $('#killResult');
    resultDiv.removeClass('success error');
    
    if (result.success) {
      resultDiv.addClass('success').text(`Process ${result.pid} killed successfully`);
    } else {
      resultDiv.addClass('error').text(`Failed to kill process: ${result.error || 'Unknown error'}`);
    }
    
    setTimeout(function() {
      resultDiv.text('').removeClass('success error');
    }, 5000);
  }

  $('.zabbix-btn').click(function() {
    const query = $(this).data('query');
    socket.emit('zabbixQuery', { query: query });
  });

  function displayZabbixResponse(response) {
    const responseDiv = $('#zabbixResponse');
    const formattedResponse = JSON.stringify(response, null, 2);
    responseDiv.text(formattedResponse);
  }
});

