import express from 'express';
import User from '../models/User.js';
import Subscription from '../models/Subscription.js';

const router = express.Router();

// GET /api/subscriptions/sellers - Get all sellers for consumers to subscribe to
router.get('/sellers', async (req, res) => {
  try {
    const sellers = await User.find({ role: 'seller' })
      .select('username email createdAt');
    
    res.json(sellers);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/subscriptions/subscribe - Consumer subscribes to a seller
router.post('/subscribe', async (req, res) => {
  try {
    const { consumerId, sellerId } = req.body;

    // Verify consumer exists and is a consumer
    const consumer = await User.findById(consumerId);
    if (!consumer || consumer.role !== 'consumer') {
      return res.status(400).json({ error: 'Invalid consumer' });
    }

    // Verify seller exists and is a seller
    const seller = await User.findById(sellerId);
    if (!seller || seller.role !== 'seller') {
      return res.status(400).json({ error: 'Invalid seller' });
    }

    // Create subscription
    const subscription = new Subscription({
      consumer: consumerId,
      seller: sellerId
    });

    await subscription.save();

    res.status(201).json({ 
      message: 'Subscribed successfully',
      subscription: {
        consumer: consumer.username,
        seller: seller.username
      }
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ error: 'Already subscribed to this seller' });
    }
    res.status(500).json({ error: error.message });
  }
});

// GET /api/subscriptions/my-subscriptions/:consumerId - Get consumer's subscriptions
router.get('/my-subscriptions/:consumerId', async (req, res) => {
  try {
    const { consumerId } = req.params;
    
    const subscriptions = await Subscription.find({ consumer: consumerId })
      .populate('seller', 'username email')
      .select('seller createdAt');
    
    res.json(subscriptions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/subscriptions/my-subscribers/:sellerId - Get seller's subscribers
router.get('/my-subscribers/:sellerId', async (req, res) => {
  try {
    const { sellerId } = req.params;
    
    const subscriptions = await Subscription.find({ seller: sellerId })
      .populate('consumer', 'username email')
      .select('consumer createdAt');
    
    res.json(subscriptions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
