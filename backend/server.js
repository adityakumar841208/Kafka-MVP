import express from 'express';
import http from 'http';
import cors from 'cors';
import connectDB from './config/db.js';
import { setupWebSocket } from './utils/websocket.js';
import notificationService from './services/notificationService.js';

// Import routes
import authRoutes from './controllers/authRoutes.js';
import subscriptionRoutes from './controllers/subscriptionRoutes.js';
import productRoutes from './controllers/productRoutes.js';
import userRoutes from './controllers/userRoutes.js';
import sellerRoutes from './controllers/sellerRoutes.js';
import consumerRoutes from './controllers/consumerRoutes.js';

const app = express();
const server = http.createServer(app);

// Middlewares
app.use(cors({
    origin: 'http://localhost:5173',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type'],
    credentials: true,
}));
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/subscriptions', subscriptionRoutes);
app.use('/api/posts', productRoutes);
app.use('/api/user', userRoutes);
app.use('/api/seller', sellerRoutes);
app.use('/api/consumer', consumerRoutes);

app.get('/', (req, res) => {
    res.json({ 
        message: 'Kafka Demo Server is running!',
        endpoints: {
            auth: '/api/auth',
            subscriptions: '/api/subscriptions',
            posts: '/api/posts',
            user: '/api/user',
            seller: '/api/seller',
            consumer: '/api/consumer'
        }
    });
});

// Setup WebSocket server
setupWebSocket(server);

// Start the server
const PORT = process.env.PORT || 3000;

async function startServer() {
    try {
        // Connect to MongoDB
        await connectDB();
        
        // Start Kafka consumer for notifications
        await notificationService.startConsumer();
        
        // Start HTTP server
        server.listen(PORT, () => {
            console.log(`Server started on port ${PORT}`);
            console.log(`WebSocket server is ready for connections`);
        });
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
}

startServer();



