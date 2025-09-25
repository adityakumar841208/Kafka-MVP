import { consumer } from '../config/kafka.js';

class NotificationService {
  constructor() {
    this.connectedClients = new Map(); // Map userId to WebSocket connection
  }

  // Add WebSocket connection for a user
  addConnection(userId, ws) {
    this.connectedClients.set(userId, ws);
    console.log(`User ${userId} connected via WebSocket`);

    // Handle connection close
    ws.on('close', () => {
      this.connectedClients.delete(userId);
      console.log(`User ${userId} disconnected`);
    });

    ws.on('error', (error) => {
      console.error(`WebSocket error for user ${userId}:`, error);
      this.connectedClients.delete(userId);
    });
  }

  // Send notification to a specific user
  sendNotificationToUser(userId, notification) {
    const ws = this.connectedClients.get(userId);
    if (ws && ws.readyState === 1) { // WebSocket.OPEN
      try {
        ws.send(JSON.stringify(notification));
        console.log(`Notification sent to user ${userId}`);
      } catch (error) {
        console.error(`Error sending notification to user ${userId}:`, error);
        this.connectedClients.delete(userId);
      }
    } else {
      console.log(`User ${userId} not connected or connection closed`);
    }
  }

  // Start consuming Kafka notifications
  async startConsumer() {
    try {
      await consumer.connect();
      await consumer.subscribe({ topic: 'notifications' });

      await consumer.run({
        eachMessage: async ({ topic, partition, message }) => {
          try {
            const notification = JSON.parse(message.value.toString());
            console.log('Received notification from Kafka:', notification);

            // Send notification to the specific consumer via WebSocket
            this.sendNotificationToUser(notification.consumerId, notification);
          } catch (error) {
            console.error('Error processing Kafka message:', error);
          }
        },
      });

      console.log('Kafka consumer started successfully');
    } catch (error) {
      console.error('Error starting Kafka consumer:', error);
    }
  }

  // Get all connected users (for debugging)
  getConnectedUsers() {
    return Array.from(this.connectedClients.keys());
  }
}

export default new NotificationService();
