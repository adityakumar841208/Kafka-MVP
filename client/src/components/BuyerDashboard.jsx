import { useState, useEffect } from "react";
import { 
  getConsumerDashboard, 
  getAvailableSellers, 
  subscribeToSeller, 
  unsubscribeFromSeller,
  getConsumerFeed 
} from "../services/api";

export default function BuyerDashboard({ user }) {
  const [dashboardData, setDashboardData] = useState(null);
  const [availableSellers, setAvailableSellers] = useState([]);
  const [feed, setFeed] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadDashboardData();
    loadAvailableSellers();
    loadFeed();
  }, [user.id]);

  const loadDashboardData = async () => {
    try {
      const response = await getConsumerDashboard(user.id);
      setDashboardData(response.data);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    }
  };

  const loadAvailableSellers = async () => {
    try {
      const response = await getAvailableSellers(user.id, { 
        search: searchTerm,
        limit: 10 
      });
      setAvailableSellers(response.data.sellers);
    } catch (error) {
      console.error('Error loading available sellers:', error);
    }
  };

  const loadFeed = async () => {
    try {
      const response = await getConsumerFeed(user.id, { limit: 10 });
      setFeed(response.data.posts);
    } catch (error) {
      console.error('Error loading feed:', error);
    }
  };

  useEffect(() => {
    const delayedSearch = setTimeout(() => {
      if (activeTab === 'sellers') {
        loadAvailableSellers();
      }
    }, 300);

    return () => clearTimeout(delayedSearch);
  }, [searchTerm, activeTab]);

  const handleSubscribe = async (sellerId) => {
    setIsLoading(true);
    try {
      await subscribeToSeller(user.id, sellerId);
      alert("Successfully subscribed!");
      
      // Refresh data
      loadDashboardData();
      loadAvailableSellers();
    } catch (error) {
      console.error('Error subscribing:', error);
      alert(error.response?.data?.error || 'Error subscribing to seller');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUnsubscribe = async (sellerId) => {
    setIsLoading(true);
    try {
      await unsubscribeFromSeller(user.id, sellerId);
      alert("Successfully unsubscribed!");
      
      // Refresh data
      loadDashboardData();
      loadAvailableSellers();
      loadFeed();
    } catch (error) {
      console.error('Error unsubscribing:', error);
      alert(error.response?.data?.error || 'Error unsubscribing from seller');
    } finally {
      setIsLoading(false);
    }
  };

  if (!dashboardData) {
    return (
      <div className="bg-white p-6 rounded-lg shadow-md">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="space-y-3">
            <div className="h-3 bg-gray-200 rounded"></div>
            <div className="h-3 bg-gray-200 rounded w-5/6"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Navigation Tabs */}
      <div className="bg-white rounded-lg shadow-md">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8 px-6">
            {['dashboard', 'sellers', 'feed'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`py-4 px-1 border-b-2 font-medium text-sm capitalize ${
                  activeTab === tab
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Dashboard Tab */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          {/* Stats Section */}
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="font-bold text-xl mb-4">Dashboard Overview</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-blue-50 p-4 rounded-lg">
                <h3 className="font-medium text-blue-900">Total Subscriptions</h3>
                <p className="text-2xl font-bold text-blue-600">{dashboardData.stats.totalSubscriptions}</p>
              </div>
              <div className="bg-green-50 p-4 rounded-lg">
                <h3 className="font-medium text-green-900">Member Since</h3>
                <p className="text-sm text-green-600">
                  {new Date(dashboardData.stats.memberSince).toLocaleDateString()}
                </p>
              </div>
            </div>
          </div>

          {/* Recent Posts from Subscriptions */}
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h3 className="font-bold text-lg mb-4">Recent Posts from Your Subscriptions</h3>
            {dashboardData.recentPosts.length === 0 ? (
              <p className="text-gray-500">No recent posts. Subscribe to sellers to see their content here.</p>
            ) : (
              <div className="space-y-4">
                {dashboardData.recentPosts.slice(0, 3).map((post) => (
                  <div key={post._id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-semibold text-gray-900">{post.title}</h4>
                      <span className="text-sm text-gray-500">by {post.seller.username}</span>
                    </div>
                    <p className="text-gray-700 text-sm">{post.content}</p>
                    <p className="text-xs text-gray-500 mt-2">
                      {new Date(post.createdAt).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Current Subscriptions */}
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h3 className="font-bold text-lg mb-4">Your Subscriptions ({dashboardData.subscriptions.length})</h3>
            {dashboardData.subscriptions.length === 0 ? (
              <p className="text-gray-500">You haven't subscribed to any sellers yet.</p>
            ) : (
              <div className="space-y-3">
                {dashboardData.subscriptions.map((subscription) => (
                  <div
                    key={subscription.subscriptionId}
                    className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg"
                  >
                    <div>
                      <h4 className="font-medium text-green-900">{subscription.seller.username}</h4>
                      <p className="text-sm text-green-700">{subscription.seller.email}</p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-xs text-green-600">
                        Since {new Date(subscription.subscribedAt).toLocaleDateString()}
                      </span>
                      <button
                        onClick={() => handleUnsubscribe(subscription.seller._id)}
                        disabled={isLoading}
                        className="px-3 py-1 bg-red-600 text-white text-xs rounded hover:bg-red-700 disabled:opacity-50"
                      >
                        Unsubscribe
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Available Sellers Tab */}
      {activeTab === 'sellers' && (
        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-xl">Available Sellers</h2>
            <input
              type="text"
              placeholder="Search sellers..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          
          {availableSellers.length === 0 ? (
            <p className="text-gray-500">No sellers available at the moment.</p>
          ) : (
            <div className="space-y-3">
              {availableSellers.map((seller) => (
                <div
                  key={seller._id}
                  className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50"
                >
                  <div>
                    <h3 className="font-semibold text-gray-900">{seller.username}</h3>
                    <p className="text-sm text-gray-500">{seller.email}</p>
                    <div className="flex items-center space-x-4 mt-1">
                      <span className="text-xs text-gray-400">
                        {seller.stats.postsCount} posts
                      </span>
                      <span className="text-xs text-gray-400">
                        {seller.stats.subscribersCount} subscribers
                      </span>
                      <span className="text-xs text-gray-400">
                        Joined {new Date(seller.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  
                  <button
                    onClick={() => handleSubscribe(seller._id)}
                    disabled={isLoading}
                    className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50"
                  >
                    Subscribe
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Feed Tab */}
      {activeTab === 'feed' && (
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h2 className="font-bold text-xl mb-4">Your Feed</h2>
          
          {feed.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500 mb-4">Your feed is empty.</p>
              <p className="text-sm text-gray-400">Subscribe to sellers to see their posts here.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {feed.map((post) => (
                <div key={post._id} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-2">
                      <h4 className="font-semibold text-gray-900">{post.title}</h4>
                      <span className="text-sm text-blue-600">by {post.seller.username}</span>
                    </div>
                    <span className="text-xs text-gray-500">
                      {new Date(post.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-gray-700">{post.content}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Info Section */}
      <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
        <h4 className="font-medium text-blue-900 mb-2">How it works:</h4>
        <ul className="text-sm text-blue-700 space-y-1">
          <li>• Browse and subscribe to sellers you want to follow</li>
          <li>• Get real-time notifications when they post new content</li>
          <li>• View all posts from your subscriptions in your personalized feed</li>
          <li>• Manage your subscriptions from the dashboard</li>
        </ul>
      </div>
    </div>
  );
}
