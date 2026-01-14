const mongoose = require('mongoose');

const RecurringTaskSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    linkedGoal: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Goal',
        required: true
    },
    estimatedTime: {
        type: Number, // in minutes
        required: true
    },
    plannedStartTime: {
        type: String, // HH:MM format (e.g., "14:00")
        required: true
    },
    plannedEndTime: {
        type: String, // HH:MM format (e.g., "15:00")
        required: true
    },
    activeDays: {
        type: [Number], // Array of day numbers: 0=Sunday, 1=Monday, ..., 6=Saturday
        required: true,
        validate: {
            validator: function (days) {
                return days.every(day => day >= 0 && day <= 6);
            },
            message: 'Active days must be between 0 (Sunday) and 6 (Saturday)'
        }
    },
    isActive: {
        type: Boolean,
        default: true
    },
    // Consistency tracking
    totalExpectedInstances: {
        type: Number,
        default: 0
    },
    totalCompletedInstances: {
        type: Number,
        default: 0
    },
    consistencyRate: {
        type: Number, // Percentage (0-100)
        default: 0
    }
}, { timestamps: true });

// Method to calculate consistency
RecurringTaskSchema.methods.updateConsistency = async function () {
    const Task = mongoose.model('Task');
    const completedCount = await Task.countDocuments({
        recurringTaskId: this._id,
        status: 'Done'
    });

    const totalCount = await Task.countDocuments({
        recurringTaskId: this._id
    });

    this.totalCompletedInstances = completedCount;
    this.totalExpectedInstances = totalCount;
    this.consistencyRate = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

    await this.save();
};

module.exports = mongoose.model('RecurringTask', RecurringTaskSchema);
