import express from 'express';
import User from '../models/User.js';
import Post from '../models/Post.js';
import Subscription from '../models/Subscription.js';

const router = express.Router();

// GET /api/seller/dashboard/:sellerId - Get seller dashboard data
router.get('/dashboard/:sellerId', async (req, res) => {
  try {
    const { sellerId } = req.params;
    
    // Verify seller exists
    const seller = await User.findById(sellerId);
    if (!seller || seller.role !== 'seller') {
      return res.status(404).json({ error: 'Seller not found' });
    }

    // Get seller statistics
    const postsCount = await Post.countDocuments({ seller: sellerId });
    const subscribersCount = await Subscription.countDocuments({ seller: sellerId });
    
    // Get recent posts
    const recentPosts = await Post.find({ seller: sellerId })
      .sort({ createdAt: -1 })
      .limit(5)
      .select('title content createdAt');

    // Get recent subscribers
    const recentSubscribers = await Subscription.find({ seller: sellerId })
      .populate('consumer', 'username email')
      .sort({ createdAt: -1 })
      .limit(5)
      .select('consumer createdAt');

    res.json({
      seller: {
        id: seller._id,
        username: seller.username,
        email: seller.email,
        createdAt: seller.createdAt
      },
      stats: {
        totalPosts: postsCount,
        totalSubscribers: subscribersCount,
        memberSince: seller.createdAt
      },
      recentPosts,
      recentSubscribers
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/seller/posts/:sellerId - Get all posts by seller with pagination
router.get('/posts/:sellerId', async (req, res) => {
  try {
    const { sellerId } = req.params;
    const { page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;
    
    // Verify seller exists
    const seller = await User.findById(sellerId);
    if (!seller || seller.role !== 'seller') {
      return res.status(404).json({ error: 'Seller not found' });
    }

    const skip = (page - 1) * limit;
    const sort = { [sortBy]: sortOrder === 'desc' ? -1 : 1 };

    const posts = await Post.find({ seller: sellerId })
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));

    const totalPosts = await Post.countDocuments({ seller: sellerId });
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

// GET /api/seller/subscribers/:sellerId - Get all subscribers with pagination
router.get('/subscribers/:sellerId', async (req, res) => {
  try {
    const { sellerId } = req.params;
    const { page = 1, limit = 20 } = req.query;
    
    // Verify seller exists
    const seller = await User.findById(sellerId);
    if (!seller || seller.role !== 'seller') {
      return res.status(404).json({ error: 'Seller not found' });
    }

    const skip = (page - 1) * limit;

    const subscriptions = await Subscription.find({ seller: sellerId })
      .populate('consumer', 'username email createdAt')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const totalSubscribers = await Subscription.countDocuments({ seller: sellerId });
    const totalPages = Math.ceil(totalSubscribers / limit);

    res.json({
      subscribers: subscriptions.map(sub => ({
        subscriptionId: sub._id,
        consumer: sub.consumer,
        subscribedAt: sub.createdAt
      })),
      pagination: {
        currentPage: parseInt(page),
        totalPages,
        totalSubscribers,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE /api/seller/post/:sellerId/:postId - Delete a post
router.delete('/post/:sellerId/:postId', async (req, res) => {
  try {
    const { sellerId, postId } = req.params;
    
    // Verify seller exists
    const seller = await User.findById(sellerId);
    if (!seller || seller.role !== 'seller') {
      return res.status(404).json({ error: 'Seller not found' });
    }

    // Find and verify post belongs to seller
    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    if (post.seller.toString() !== sellerId) {
      return res.status(403).json({ error: 'You can only delete your own posts' });
    }

    // Delete post
    await Post.findByIdAndDelete(postId);

    res.json({ message: 'Post deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT /api/seller/post/:sellerId/:postId - Update a post
router.put('/post/:sellerId/:postId', async (req, res) => {
  try {
    const { sellerId, postId } = req.params;
    const { title, content } = req.body;
    
    // Verify seller exists
    const seller = await User.findById(sellerId);
    if (!seller || seller.role !== 'seller') {
      return res.status(404).json({ error: 'Seller not found' });
    }

    // Find and verify post belongs to seller
    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    if (post.seller.toString() !== sellerId) {
      return res.status(403).json({ error: 'You can only update your own posts' });
    }

    // Update post
    const updatedPost = await Post.findByIdAndUpdate(
      postId,
      { 
        ...(title && { title }),
        ...(content && { content })
      },
      { new: true, runValidators: true }
    ).populate('seller', 'username email');

    res.json({
      message: 'Post updated successfully',
      post: updatedPost
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/seller/analytics/:sellerId - Get seller analytics
router.get('/analytics/:sellerId', async (req, res) => {
  try {
    const { sellerId } = req.params;
    const { timeRange = '30d' } = req.query;
    
    // Verify seller exists
    const seller = await User.findById(sellerId);
    if (!seller || seller.role !== 'seller') {
      return res.status(404).json({ error: 'Seller not found' });
    }

    // Calculate date range
    const now = new Date();
    let startDate;
    
    switch (timeRange) {
      case '7d':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case '90d':
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    // Get analytics data
    const postsInPeriod = await Post.countDocuments({
      seller: sellerId,
      createdAt: { $gte: startDate }
    });

    const subscribersInPeriod = await Subscription.countDocuments({
      seller: sellerId,
      createdAt: { $gte: startDate }
    });

    const totalPosts = await Post.countDocuments({ seller: sellerId });
    const totalSubscribers = await Subscription.countDocuments({ seller: sellerId });

    // Get daily post creation data for chart
    const dailyPosts = await Post.aggregate([
      {
        $match: {
          seller: seller._id,
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$createdAt" }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.json({
      timeRange,
      analytics: {
        totalPosts,
        totalSubscribers,
        postsInPeriod,
        subscribersInPeriod,
        dailyPosts
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;