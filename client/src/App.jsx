import { useState, useEffect } from 'react';
import SellerDashboard from "./components/SellerDashboard";
import BuyerDashboard from "./components/BuyerDashboard";
import NotificationPanel from "./components/NotificationPanel";
import { registerUser, loginUser } from "./services/api";
import socketService from "./services/socket";

function App() {
  const [user, setUser] = useState(null);
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [notifications, setNotifications] = useState([]);

  // Form states
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    role: 'consumer'
  });

  useEffect(() => {
    // Setup socket event listeners
    socketService.on('new_post', (notification) => {
      setNotifications(prev => [notification, ...prev]);
    });

    socketService.on('connected', (data) => {
      console.log('Socket connected for user:', data.userId);
    });

    return () => {
      socketService.disconnect();
    };
  }, []);

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      let response;
      
      if (isLoginMode) {
        response = await loginUser({
          email: formData.email,
          password: formData.password
        });
      } else {
        response = await registerUser(formData);
      }

      setUser(response.data.user);
      
      // Connect to WebSocket with user ID
      socketService.connect(response.data.user.id);
      
      // Clear form
      setFormData({
        username: '',
        email: '',
        password: '',
        role: 'consumer'
      });
      
    } catch (error) {
      alert(error.response?.data?.error || 'An error occurred');
    }
  };

  const handleLogout = () => {
    setUser(null);
    setNotifications([]);
    socketService.disconnect();
    setFormData({
      username: '',
      email: '',
      password: '',
      role: 'consumer'
    });
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="bg-white p-8 rounded-lg shadow-md w-96">
          <h1 className="text-2xl font-bold mb-6 text-center">
            {isLoginMode ? 'Login' : 'Register'}
          </h1>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLoginMode && (
              <div>
                <label className="block text-sm font-medium text-gray-700">Username</label>
                <input
                  type="text"
                  name="username"
                  value={formData.username}
                  onChange={handleInputChange}
                  required
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2 border"
                />
              </div>
            )}
            
            <div>
              <label className="block text-sm font-medium text-gray-700">Email</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                required
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2 border"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700">Password</label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleInputChange}
                required
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2 border"
              />
            </div>
            
            {!isLoginMode && (
              <div>
                <label className="block text-sm font-medium text-gray-700">Role</label>
                <select
                  name="role"
                  value={formData.role}
                  onChange={handleInputChange}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2 border"
                >
                  <option value="consumer">Consumer</option>
                  <option value="seller">Seller</option>
                </select>
              </div>
            )}
            
            <button
              type="submit"
              className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700"
            >
              {isLoginMode ? 'Login' : 'Register'}
            </button>
          </form>
          
          <p className="mt-4 text-center text-sm text-gray-600">
            {isLoginMode ? "Don't have an account? " : "Already have an account? "}
            <button
              onClick={() => setIsLoginMode(!isLoginMode)}
              className="text-blue-600 hover:text-blue-800"
            >
              {isLoginMode ? 'Register' : 'Login'}
            </button>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <nav className="bg-white shadow-sm border-b p-4">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold">Kafka + WebSocket Demo</h1>
          <div className="flex items-center gap-4">
            <span className="text-gray-600">
              Welcome, {user.username} ({user.role})
            </span>
            <button
              onClick={handleLogout}
              className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700"
            >
              Logout
            </button>
          </div>
        </div>
      </nav>

      <div className="p-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {user.role === 'seller' ? (
            <SellerDashboard user={user} />
          ) : (
            <BuyerDashboard user={user} />
          )}
          <NotificationPanel notifications={notifications} />
        </div>
      </div>
    </div>
  );
}

export default App;
