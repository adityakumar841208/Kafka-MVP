import { WebSocketServer } from 'ws';
import notificationService from '../services/notificationService.js';
import url from 'url';

export function setupWebSocket(server) {
  const wss = new WebSocketServer({ server });

  wss.on('connection', (ws, request) => {
    // Parse query parameters to get userId
    const query = url.parse(request.url, true).query;
    const userId = query.userId;

    if (!userId) {
      console.log('WebSocket connection rejected: No userId provided');
      ws.close(1008, 'userId is required');
      return;
    }

    console.log(`WebSocket connection established for user: ${userId}`);

    // Add connection to notification service
    notificationService.addConnection(userId, ws);

    // Send welcome message
    ws.send(JSON.stringify({
      type: 'connection_established',
      message: 'Connected to notification service',
      userId: userId,
      timestamp: new Date().toISOString()
    }));

    // Handle incoming messages from client
    ws.on('message', (data) => {
      try {
        const message = JSON.parse(data.toString());
        console.log(`Message from user ${userId}:`, message);

        // Handle different message types if needed
        switch (message.type) {
          case 'ping':
            ws.send(JSON.stringify({
              type: 'pong',
              timestamp: new Date().toISOString()
            }));
            break;
          default:
            console.log('Unknown message type:', message.type);
        }
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    });
  });

  console.log('WebSocket server setup complete');
  return wss;
}
