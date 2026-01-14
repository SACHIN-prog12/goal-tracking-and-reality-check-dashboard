const mongoose = require('mongoose');

const GoalSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  category: {
    type: String, // e.g., 'Business', 'Health', 'Learning'
    required: true
  },
  timeHorizon: {
    type: String,
    enum: ['Short-term', 'Medium-term', 'Long-term'],
    required: true
  },
  priority: {
    type: String,
    enum: ['High', 'Medium', 'Low'],
    default: 'Medium'
  },
  startDate: {
    type: Date,
    default: Date.now
  },
  endDate: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['Ahead', 'On track', 'Behind'],
    default: 'On track'
  }
}, { timestamps: true });

module.exports = mongoose.model('Goal', GoalSchema);
