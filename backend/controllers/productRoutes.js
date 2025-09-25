import express from 'express';
import Post from '../models/Post.js';
import User from '../models/User.js';
import Subscription from '../models/Subscription.js';
import { producer } from '../config/kafka.js';

const router = express.Router();

// POST /api/posts/create - Seller creates a new post
router.post('/create', async (req, res) => {
  try {
    const { title, content, sellerId } = req.body;

    // Verify seller exists and is a seller
    const seller = await User.findById(sellerId);
    if (!seller || seller.role !== 'seller') {
      return res.status(400).json({ error: 'Invalid seller' });
    }

    // Create new post
    const post = new Post({
      title,
      content,
      seller: sellerId
    });

    await post.save();

    // Get all subscribers of this seller
    const subscriptions = await Subscription.find({ seller: sellerId })
      .populate('consumer', 'username email');

    // Send notification to Kafka for each subscriber
    await producer.connect();
    
    for (const subscription of subscriptions) {
      const notification = {
        type: 'new_post',
        consumerId: subscription.consumer._id.toString(),
        consumerUsername: subscription.consumer.username,
        sellerUsername: seller.username,
        postTitle: title,
        postContent: content,
        timestamp: new Date().toISOString()
      };

      await producer.send({
        topic: 'notifications',
        messages: [{
          key: subscription.consumer._id.toString(),
          value: JSON.stringify(notification)
        }]
      });
    }

    await producer.disconnect();

    res.status(201).json({
      message: 'Post created successfully',
      post: {
        id: post._id,
        title: post.title,
        content: post.content,
        seller: seller.username,
        createdAt: post.createdAt
      },
      notificationsSent: subscriptions.length
    });
  } catch (error) {
    console.error('Error creating post:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET /api/posts/seller/:sellerId - Get all posts by a seller
router.get('/seller/:sellerId', async (req, res) => {
  try {
    const { sellerId } = req.params;
    
    const posts = await Post.find({ seller: sellerId })
      .populate('seller', 'username email')
      .sort({ createdAt: -1 });
    
    res.json(posts);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/posts/all - Get all posts (for admin or general viewing)
router.get('/all', async (req, res) => {
  try {
    const posts = await Post.find()
      .populate('seller', 'username email')
      .sort({ createdAt: -1 });
    
    res.json(posts);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
