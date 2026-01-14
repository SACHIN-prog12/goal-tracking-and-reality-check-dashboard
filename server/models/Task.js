const mongoose = require('mongoose');

const TaskSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    linkedGoal: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Goal',
        required: true // Hard rule: Tasks without goals = invalid
    },
    estimatedTime: {
        type: Number, // in minutes
        required: true
    },
    actualTime: {
        type: Number, // in minutes
        default: 0
    },
    status: {
        type: String,
        enum: ['Pending', 'Active', 'Done', 'Missed', 'Skipped'],
        default: 'Pending'
    },
    dueDate: {
        type: Date
    },
    weekNumber: {
        type: Number, // ISO week number or custom project week
        required: true
    },
    // LAYER 1: Planning (Intent)
    plannedStartTime: {
        type: Date,
        required: true
    }, // When user plans to start
    plannedEndTime: {
        type: Date,
        required: true
    }, // When user plans to finish
    plannedDuration: {
        type: Number // in minutes, calculated from start/end
    },

    // LAYER 2: Execution (Reality)
    actualStartTime: { type: Date }, // When user actually started
    actualEndTime: { type: Date }, // When user actually finished
    actualDuration: {
        type: Number, // in minutes, calculated from actual start/end
        default: 0
    },

    // LAYER 3: Comparison (Truth)
    comparisonStatus: {
        type: String,
        enum: ['On time', 'Late start', 'Overran', 'Missed', 'Skipped', 'Not started'],
        default: 'Not started'
    },
    startTimeDiff: {
        type: Number, // minutes difference (negative = early, positive = late)
        default: 0
    },
    durationDiff: {
        type: Number, // minutes difference (negative = under, positive = over)
        default: 0
    },

    // Recurring task support
    isRecurring: {
        type: Boolean,
        default: false
    },
    recurringTaskId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'RecurringTask'
    },

    // Legacy fields (keeping for backward compatibility)
    strictStartTime: { type: Date }, // Alias for plannedStartTime
    strictEndTime: { type: Date }   // Alias for plannedEndTime
}, { timestamps: true });

// Pre-save hook to calculate planned duration
TaskSchema.pre('save', function (next) {
    if (this.plannedStartTime && this.plannedEndTime) {
        this.plannedDuration = Math.round((this.plannedEndTime - this.plannedStartTime) / (1000 * 60));
    }

    // Calculate actual duration if both times are set
    if (this.actualStartTime && this.actualEndTime) {
        this.actualDuration = Math.round((this.actualEndTime - this.actualStartTime) / (1000 * 60));

        // Calculate comparison metrics
        this.startTimeDiff = Math.round((this.actualStartTime - this.plannedStartTime) / (1000 * 60));
        this.durationDiff = this.actualDuration - this.plannedDuration;

        // Determine comparison status
        if (this.status === 'Done') {
            if (this.startTimeDiff <= 5 && this.durationDiff <= 10) {
                this.comparisonStatus = 'On time';
            } else if (this.startTimeDiff > 5) {
                this.comparisonStatus = 'Late start';
            } else if (this.durationDiff > 10) {
                this.comparisonStatus = 'Overran';
            }
        }
    }

    // Auto-mark as missed if past planned end time and not started
    if (this.status === 'Pending' && this.plannedEndTime && new Date() > this.plannedEndTime) {
        this.status = 'Missed';
        this.comparisonStatus = 'Missed';
    }

    next();
});

module.exports = mongoose.model('Task', TaskSchema);
