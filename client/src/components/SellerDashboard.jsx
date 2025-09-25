import { useState, useEffect } from "react";
import { createPost, getSellerPosts, getMySubscribers } from "../services/api";

export default function SellerDashboard({ user }) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [posts, setPosts] = useState([]);
  const [subscribers, setSubscribers] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchPosts = async () => {
    try {
      const response = await getSellerPosts(user.id);
      setPosts(response.data.posts || []);
    } catch (error) {
      console.error('Error fetching posts:', error);
      setPosts([]);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      try {
        const [postsResponse, subscribersResponse] = await Promise.all([
          getSellerPosts(user.id),
          getMySubscribers(user.id)
        ]);
        setPosts(postsResponse.data.posts || []);
        setSubscribers(subscribersResponse.data || []);
      } catch (error) {
        console.error('Error loading data:', error);
        setPosts([]);
        setSubscribers([]);
      }
    };
    
    loadData();
  }, [user.id]);

  const handlePost = async () => {
    if (!title.trim() || !content.trim()) {
      alert('Please fill in both title and content');
      return;
    }

    setIsLoading(true);
    try {
      const response = await createPost({
        title,
        content,
        sellerId: user.id
      });
      
      alert(`Post created! Notifications sent to ${response.data.notificationsSent} subscribers.`);
      setTitle("");
      setContent("");
      fetchPosts(); // Refresh posts list
    } catch (error) {
      console.error('Error creating post:', error);
      alert(error.response?.data?.error || 'Error creating post');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Create Post Section */}
      <div className="bg-white p-6 rounded-lg shadow-md">
        <h2 className="font-bold text-xl mb-4">Create New Post</h2>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Title
            </label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter post title"
              className="w-full border border-gray-300 rounded-md p-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Content
            </label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Enter post content"
              rows="4"
              className="w-full border border-gray-300 rounded-md p-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          
          <button
            onClick={handlePost}
            disabled={isLoading}
            className="bg-blue-600 text-white px-6 py-3 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? 'Posting...' : 'Create Post'}
          </button>
        </div>
      </div>

      {/* Subscribers Section */}
      <div className="bg-white p-6 rounded-lg shadow-md">
        <h3 className="font-bold text-lg mb-4">My Subscribers ({Array.isArray(subscribers) ? subscribers.length : 0})</h3>
        
        {!Array.isArray(subscribers) || subscribers.length === 0 ? (
          <p className="text-gray-500">No subscribers yet.</p>
        ) : (
          <div className="space-y-2 max-h-40 overflow-y-auto">
            {subscribers.map((subscription) => (
              <div key={subscription._id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                <span className="font-medium">{subscription.consumer.username}</span>
                <span className="text-sm text-gray-500">
                  {new Date(subscription.createdAt).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Posts Section */}
      <div className="bg-white p-6 rounded-lg shadow-md">
        <h3 className="font-bold text-lg mb-4">My Posts ({Array.isArray(posts) ? posts.length : 0})</h3>
        
        {!Array.isArray(posts) || posts.length === 0 ? (
          <p className="text-gray-500">No posts yet. Create your first post!</p>
        ) : (
          <div className="space-y-4 max-h-60 overflow-y-auto">
            {posts.map((post) => (
              <div key={post._id} className="border border-gray-200 rounded-lg p-4">
                <h4 className="font-semibold text-gray-900">{post.title}</h4>
                <p className="text-gray-700 mt-2">{post.content}</p>
                <p className="text-sm text-gray-500 mt-2">
                  Posted on {new Date(post.createdAt).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
