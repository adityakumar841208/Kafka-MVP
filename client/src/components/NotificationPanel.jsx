import { useState } from "react";

export default function NotificationPanel({ notifications = [] }) {
  const [filter, setFilter] = useState('all');

  const clearNotifications = () => {
    // This would need to be passed down from parent to actually clear
    console.log('Clear notifications clicked');
  };

  const filteredNotifications = notifications.filter(notification => {
    if (filter === 'all') return true;
    return notification.type === filter;
  });

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'new_post':
        return '📝';
      case 'connection_established':
        return '🔗';
      default:
        return '📢';
    }
  };

  const getTimeAgo = (timestamp) => {
    const now = new Date();
    const notificationTime = new Date(timestamp);
    const diffInMinutes = Math.floor((now - notificationTime) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return `${Math.floor(diffInMinutes / 1440)}d ago`;
  };

  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden">
      {/* Header */}
      <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-xl text-gray-900">
            Notifications
            {notifications.length > 0 && (
              <span className="ml-2 bg-blue-600 text-white text-sm px-2 py-1 rounded-full">
                {notifications.length}
              </span>
            )}
          </h2>
          
          {notifications.length > 0 && (
            <button
              onClick={clearNotifications}
              className="text-sm text-gray-500 hover:text-gray-700"
            >
              Clear all
            </button>
          )}
        </div>
        
        {/* Filter */}
        <div className="mt-3">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="text-sm border border-gray-300 rounded-md px-3 py-1 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="all">All notifications</option>
            <option value="new_post">New posts</option>
            <option value="connection_established">Connections</option>
          </select>
        </div>
      </div>

      {/* Content */}
      <div className="max-h-96 overflow-y-auto">
        {filteredNotifications.length === 0 ? (
          <div className="p-6 text-center text-gray-500">
            <div className="text-4xl mb-2">🔔</div>
            <p>No notifications yet</p>
            <p className="text-sm mt-1">
              {filter === 'all' 
                ? "You'll see notifications here when sellers you subscribe to post new content"
                : `No ${filter.replace('_', ' ')} notifications`
              }
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {filteredNotifications.map((notification, index) => (
              <div
                key={index}
                className="p-4 hover:bg-gray-50 transition-colors duration-150"
              >
                <div className="flex items-start space-x-3">
                  <span className="text-2xl flex-shrink-0">
                    {getNotificationIcon(notification.type)}
                  </span>
                  
                  <div className="flex-1 min-w-0">
                    {notification.type === 'new_post' && (
                      <>
                        <p className="text-sm font-medium text-gray-900">
                          New post from {notification.sellerUsername}
                        </p>
                        <p className="text-lg font-semibold text-gray-800 mt-1">
                          {notification.postTitle}
                        </p>
                        <p className="text-sm text-gray-600 mt-2 line-clamp-3">
                          {notification.postContent}
                        </p>
                      </>
                    )}
                    
                    {notification.type === 'connection_established' && (
                      <>
                        <p className="text-sm font-medium text-gray-900">
                          Connected to notification service
                        </p>
                        <p className="text-sm text-gray-600 mt-1">
                          {notification.message}
                        </p>
                      </>
                    )}
                    
                    <p className="text-xs text-gray-400 mt-2">
                      {getTimeAgo(notification.timestamp)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
