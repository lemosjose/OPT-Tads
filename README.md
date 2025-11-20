# Server Observability WebSocket Tool

A real-time server monitoring and observability tool built with Socket.IO WebSockets for bi-directional communication between client and server.

## Features

This tool provides real-time monitoring of container processes and system resources through WebSocket connections. The application monitors CPU usage, memory consumption, system uptime, and running processes within the Docker container. Users can view live system statistics and process information through a simple web interface. The tool supports bi-directional communication, allowing clients to query the server and receive real-time updates. Process management capabilities include the ability to terminate processes through WebSocket commands. The application simulates Zabbix-like query patterns for monitoring integration. All data is displayed in real-time without any persistence layer.

## Technology Stack

The frontend uses pure HTML and CSS for styling, with jQuery for WebSocket interaction. The backend is built with Node.js and Express, using Socket.IO for WebSocket communication. System statistics are collected using Node.js built-in `os` module. The application runs in a Docker container with non-root user permissions for security.

## Setup

Install dependencies using pnpm: `pnpm install`. Build the Docker image: `docker build -t server-observability .`. Run the container: `docker run -p 3000:3000 server-observability`. Access the web interface at `http://localhost:3000`. The application exposes port 3000 by default.

## Usage

The web interface displays real-time system statistics including CPU load, memory usage, and system uptime. Process lists are updated automatically through WebSocket connections. Users can interact with the server through Socket.IO events for querying statistics and managing processes. The tool provides a simple interface for server observability without requiring complex setup or configuration.

Run it with 

```
docker build -t server-observability . 
docker run -p 3000:3000 server-observability 
```

That simply check for localhost:3000 for the web interface running and functionally

DO NOT OPEN INDEX.HTML DIRECTLY, THIS WILL NOT WORK 
