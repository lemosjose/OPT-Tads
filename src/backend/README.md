# Socket Events Documentation

## stats
Server emits system statistics including CPU information, memory usage, and system uptime every 2 seconds. This event provides real-time monitoring data for observability purposes.

## processes
Server emits the current list of running processes within the container every 3 seconds. Each process entry includes PID, CPU usage, memory usage, and command information.

## killProcess
Client sends a process PID to terminate, and server responds with a result indicating success or failure. The operation respects container permissions and can only kill processes accessible to the non-root user.

## zabbixQuery
Bi-directional query pattern simulating Zabbix monitoring communication. Client sends query type (cpu, memory, uptime, processes) and server responds with corresponding data, enabling integration with monitoring systems.

