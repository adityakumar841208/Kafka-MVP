import axios from "axios";

const API = axios.create({
  baseURL: "http://localhost:3000/api",
  withCredentials: true,
});

// Auth API calls
export const registerUser = (userData) => API.post("/auth/register", userData);
export const loginUser = (credentials) => API.post("/auth/login", credentials);

// User Management API calls
export const getUserProfile = (userId) => API.get(`/user/profile/${userId}`);
export const updateUserProfile = (userId, userData) => API.put(`/user/profile/${userId}`, userData);
export const changePassword = (userId, passwordData) => API.put(`/user/change-password/${userId}`, passwordData);
export const deleteAccount = (userId, passwordData) => API.delete(`/user/account/${userId}`, { data: passwordData });
export const getUserStats = (userId) => API.get(`/user/stats/${userId}`);

// Seller Management API calls
export const getSellerDashboard = (sellerId) => API.get(`/seller/dashboard/${sellerId}`);
export const getSellerPosts = (sellerId, params = {}) => API.get(`/seller/posts/${sellerId}`, { params });
export const getSellerSubscribers = (sellerId, params = {}) => API.get(`/seller/subscribers/${sellerId}`, { params });
export const deleteSellerPost = (sellerId, postId) => API.delete(`/seller/post/${sellerId}/${postId}`);
export const updateSellerPost = (sellerId, postId, postData) => API.put(`/seller/post/${sellerId}/${postId}`, postData);
export const getSellerAnalytics = (sellerId, timeRange = '30d') => API.get(`/seller/analytics/${sellerId}`, { params: { timeRange } });

// Consumer Management API calls
export const getConsumerDashboard = (consumerId) => API.get(`/consumer/dashboard/${consumerId}`);
export const getAvailableSellers = (consumerId, params = {}) => API.get(`/consumer/available-sellers/${consumerId}`, { params });
export const getConsumerSubscriptions = (consumerId, params = {}) => API.get(`/consumer/subscriptions/${consumerId}`, { params });
export const unsubscribeFromSeller = (consumerId, sellerId) => API.delete(`/consumer/unsubscribe/${consumerId}/${sellerId}`);
export const getConsumerFeed = (consumerId, params = {}) => API.get(`/consumer/feed/${consumerId}`, { params });
export const getSellerProfileForConsumer = (consumerId, sellerId) => API.get(`/consumer/seller-profile/${consumerId}/${sellerId}`);

// Legacy Subscription API calls (keeping for backward compatibility)
export const getAllSellers = () => API.get("/subscriptions/sellers");
export const subscribeToSeller = (consumerId, sellerId) => 
  API.post("/subscriptions/subscribe", { consumerId, sellerId });
export const getMySubscriptions = (consumerId) => 
  API.get(`/subscriptions/my-subscriptions/${consumerId}`);
export const getMySubscribers = (sellerId) => 
  API.get(`/subscriptions/my-subscribers/${sellerId}`);

// Post API calls
export const createPost = (postData) => API.post("/posts/create", postData);
export const getAllPosts = () => API.get("/posts/all");
