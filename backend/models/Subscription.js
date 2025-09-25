import mongoose from 'mongoose';

const subscriptionSchema = new mongoose.Schema({
  consumer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  seller: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Ensure a consumer can't subscribe to the same seller twice
subscriptionSchema.index({ consumer: 1, seller: 1 }, { unique: true });

export default mongoose.model('Subscription', subscriptionSchema);