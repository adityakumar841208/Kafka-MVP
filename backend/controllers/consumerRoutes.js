import express from 'express';
import User from '../models/User.js';
import Post from '../models/Post.js';
import Subscription from '../models/Subscription.js';

const router = express.Router();

// GET /api/consumer/dashboard/:consumerId - Get consumer dashboard data
router.get('/dashboard/:consumerId', async (req, res) => {
  try {
    const { consumerId } = req.params;
    
    // Verify consumer exists
    const consumer = await User.findById(consumerId);
    if (!consumer || consumer.role !== 'consumer') {
      return res.status(404).json({ error: 'Consumer not found' });
    }

    // Get consumer statistics
    const subscriptionsCount = await Subscription.countDocuments({ consumer: consumerId });
    
    // Get subscribed sellers
    const subscriptions = await Subscription.find({ consumer: consumerId })
      .populate('seller', 'username email createdAt')
      .sort({ createdAt: -1 })
      .limit(10);

    // Get recent posts from subscribed sellers
    const subscribedSellerIds = subscriptions.map(sub => sub.seller._id);
    const recentPosts = await Post.find({ seller: { $in: subscribedSellerIds } })
      .populate('seller', 'username email')
      .sort({ createdAt: -1 })
      .limit(10);

    res.json({
      consumer: {
        id: consumer._id,
        username: consumer.username,
        email: consumer.email,
        createdAt: consumer.createdAt
      },
      stats: {
        totalSubscriptions: subscriptionsCount,
        memberSince: consumer.createdAt
      },
      subscriptions: subscriptions.map(sub => ({
        subscriptionId: sub._id,
        seller: sub.seller,
        subscribedAt: sub.createdAt
      })),
      recentPosts
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/consumer/available-sellers/:consumerId - Get sellers available for subscription
router.get('/available-sellers/:consumerId', async (req, res) => {
  try {
    const { consumerId } = req.params;
    const { search = '', page = 1, limit = 20 } = req.query;
    
    // Verify consumer exists
    const consumer = await User.findById(consumerId);
    if (!consumer || consumer.role !== 'consumer') {
      return res.status(404).json({ error: 'Consumer not found' });
    }

    // Get already subscribed seller IDs
    const subscribedSellerIds = await Subscription.find({ consumer: consumerId })
      .distinct('seller');

    // Build search query
    let searchQuery = { 
      role: 'seller',
      _id: { $nin: subscribedSellerIds }
    };

    if (search) {
      searchQuery.$or = [
        { username: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    const skip = (page - 1) * limit;

    // Get available sellers
    const sellers = await User.find(searchQuery)
      .select('username email createdAt')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // Get post count for each seller
    const sellersWithStats = await Promise.all(
      sellers.map(async (seller) => {
        const postsCount = await Post.countDocuments({ seller: seller._id });
        const subscribersCount = await Subscription.countDocuments({ seller: seller._id });
        
        return {
          ...seller.toObject(),
          stats: {
            postsCount,
            subscribersCount
          }
        };
      })
    );

    const totalSellers = await User.countDocuments(searchQuery);
    const totalPages = Math.ceil(totalSellers / limit);

    res.json({
      sellers: sellersWithStats,
      pagination: {
        currentPage: parseInt(page),
        totalPages,
        totalSellers,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/consumer/subscriptions/:consumerId - Get consumer's subscriptions with pagination
router.get('/subscriptions/:consumerId', async (req, res) => {
  try {
    const { consumerId } = req.params;
    const { page = 1, limit = 20 } = req.query;
    
    // Verify consumer exists
    const consumer = await User.findById(consumerId);
    if (!consumer || consumer.role !== 'consumer') {
      return res.status(404).json({ error: 'Consumer not found' });
    }

    const skip = (page - 1) * limit;

    const subscriptions = await Subscription.find({ consumer: consumerId })
      .populate('seller', 'username email createdAt')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // Get post count for each subscribed seller
    const subscriptionsWithStats = await Promise.all(
      subscriptions.map(async (subscription) => {
        const postsCount = await Post.countDocuments({ seller: subscription.seller._id });
        const recentPost = await Post.findOne({ seller: subscription.seller._id })
          .sort({ createdAt: -1 })
          .select('title createdAt');
        
        return {
          subscriptionId: subscription._id,
          seller: subscription.seller,
          subscribedAt: subscription.createdAt,
          stats: {
            postsCount,
            recentPost
          }
        };
      })
    );

    const totalSubscriptions = await Subscription.countDocuments({ consumer: consumerId });
    const totalPages = Math.ceil(totalSubscriptions / limit);

    res.json({
      subscriptions: subscriptionsWithStats,
      pagination: {
        currentPage: parseInt(page),
        totalPages,
        totalSubscriptions,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE /api/consumer/unsubscribe/:consumerId/:sellerId - Unsubscribe from a seller
router.delete('/unsubscribe/:consumerId/:sellerId', async (req, res) => {
  try {
    const { consumerId, sellerId } = req.params;
    
    // Verify consumer exists
    const consumer = await User.findById(consumerId);
    if (!consumer || consumer.role !== 'consumer') {
      return res.status(404).json({ error: 'Consumer not found' });
    }

    // Verify seller exists
    const seller = await User.findById(sellerId);
    if (!seller || seller.role !== 'seller') {
      return res.status(404).json({ error: 'Seller not found' });
    }

    // Find and delete subscription
    const subscription = await Subscription.findOneAndDelete({
      consumer: consumerId,
      seller: sellerId
    });

    if (!subscription) {
      return res.status(404).json({ error: 'Subscription not found' });
    }

    res.json({ 
      message: `Successfully unsubscribed from ${seller.username}`,
      unsubscribedFrom: {
        sellerId: seller._id,
        sellerUsername: seller.username
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/consumer/feed/:consumerId - Get personalized feed from subscribed sellers
router.get('/feed/:consumerId', async (req, res) => {
  try {
    const { consumerId } = req.params;
    const { page = 1, limit = 10 } = req.query;
    
    // Verify consumer exists
    const consumer = await User.findById(consumerId);
    if (!consumer || consumer.role !== 'consumer') {
      return res.status(404).json({ error: 'Consumer not found' });
    }

    // Get subscribed seller IDs
    const subscribedSellerIds = await Subscription.find({ consumer: consumerId })
      .distinct('seller');

    if (subscribedSellerIds.length === 0) {
      return res.json({
        posts: [],
        pagination: {
          currentPage: 1,
          totalPages: 0,
          totalPosts: 0,
          hasNextPage: false,
          hasPrevPage: false
        },
        message: 'No subscriptions found. Subscribe to sellers to see their posts in your feed.'
      });
    }

    const skip = (page - 1) * limit;

    // Get posts from subscribed sellers
    const posts = await Post.find({ seller: { $in: subscribedSellerIds } })
      .populate('seller', 'username email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const totalPosts = await Post.countDocuments({ seller: { $in: subscribedSellerIds } });
    const totalPages = Math.ceil(totalPosts / limit);

    res.json({
      posts,
      pagination: {
        currentPage: parseInt(page),
        totalPages,
        totalPosts,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/consumer/seller-profile/:consumerId/:sellerId - Get seller profile for consumer
router.get('/seller-profile/:consumerId/:sellerId', async (req, res) => {
  try {
    const { consumerId, sellerId } = req.params;
    
    // Verify consumer exists
    const consumer = await User.findById(consumerId);
    if (!consumer || consumer.role !== 'consumer') {
      return res.status(404).json({ error: 'Consumer not found' });
    }

    // Get seller info
    const seller = await User.findById(sellerId).select('-password');
    if (!seller || seller.role !== 'seller') {
      return res.status(404).json({ error: 'Seller not found' });
    }

    // Check if consumer is subscribed to this seller
    const subscription = await Subscription.findOne({
      consumer: consumerId,
      seller: sellerId
    });

    // Get seller stats
    const postsCount = await Post.countDocuments({ seller: sellerId });
    const subscribersCount = await Subscription.countDocuments({ seller: sellerId });

    // Get recent posts
    const recentPosts = await Post.find({ seller: sellerId })
      .sort({ createdAt: -1 })
      .limit(5)
      .select('title content createdAt');

    res.json({
      seller,
      isSubscribed: !!subscription,
      subscriptionDate: subscription?.createdAt || null,
      stats: {
        postsCount,
        subscribersCount,
        memberSince: seller.createdAt
      },
      recentPosts
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;