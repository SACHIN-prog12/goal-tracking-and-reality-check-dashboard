const mongoose = require('mongoose');

const DailyLogSchema = new mongoose.Schema({
    date: {
        type: String, // Format: YYYY-MM-DD to ensure uniqueness per day
        required: true,
        unique: true
    },
    // LAYER 1: Planning metrics
    tasksPlanned: {
        type: Number,
        default: 0
    },
    plannedTime: {
        type: Number, // Total minutes planned for the day
        default: 0
    },

    // LAYER 2: Execution metrics
    tasksCompleted: {
        type: Number,
        default: 0
    },
    timeSpent: {
        type: Number, // Total minutes actually spent working (actualTime)
        default: 0
    },
    actualTime: {
        type: Number, // Alias for timeSpent
        default: 0
    },

    // LAYER 3: Comparison metrics
    onTimeTasks: {
        type: Number, // Tasks completed on schedule
        default: 0
    },
    lateStartTasks: {
        type: Number, // Tasks started late
        default: 0
    },
    overranTasks: {
        type: Number, // Tasks that took longer than planned
        default: 0
    },
    missedTasks: {
        type: Number, // Tasks not started at all
        default: 0
    },
    skippedTasks: {
        type: Number, // Tasks manually skipped
        default: 0
    },

    // Time analysis
    idleTime: {
        type: Number, // Minutes of gaps between tasks
        default: 0
    },
    focusedTime: {
        type: Number, // Minutes of actual focused work
        default: 0
    },

    // Overall metrics
    completionRate: {
        type: Number, // Percentage (0-100)
        default: 0
    },
    onTimeRate: {
        type: Number, // Percentage of tasks completed on time (0-100)
        default: 0
    },
    active: {
        type: Boolean, // Binary: Active / Idle (True if meaningful work happened)
        default: false
    }
}, { timestamps: true });

// Pre-save hook to calculate rates
DailyLogSchema.pre('save', function (next) {
    // Calculate completion rate
    this.completionRate = this.tasksPlanned > 0
        ? Math.round((this.tasksCompleted / this.tasksPlanned) * 100)
        : 0;

    // Calculate on-time rate (Progress towards perfect execution)
    // We use total planned tasks as denominator so it shows progress throughout the day
    this.onTimeRate = this.tasksPlanned > 0
        ? Math.round((this.onTimeTasks / this.tasksPlanned) * 100)
        : 0;

    // Sync actualTime with timeSpent
    this.actualTime = this.timeSpent;

    // Calculate focused time (exclude idle time)
    this.focusedTime = this.timeSpent - this.idleTime;

    // Mark as active if any tasks were completed
    this.active = this.tasksCompleted > 0;

    next();
});

module.exports = mongoose.model('DailyLog', DailyLogSchema);
