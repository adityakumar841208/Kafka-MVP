import mongoose from 'mongoose';

const connectDB = async () => {
  try {
    // MongoDB connection for local MongoDB installation (no authentication needed)
    const mongoURI = 'mongodb://127.0.0.1:27017/Kafka';
    
    await mongoose.connect(mongoURI);
    console.log('MongoDB connected successfully (local installation)');
  } catch (error) {
    console.error('MongoDB connection error:', error);
    console.error('Make sure MongoDB service is running locally');
    process.exit(1);
  }
};

export default connectDB;
