const mongoose = require('mongoose');

const WeeklySnapshotSchema = new mongoose.Schema({
    weekNumber: {
        type: Number,
        required: true,
        unique: true // One snapshot per week
    },
    year: {
        type: Number,
        required: true
    },
    tasksPlanned: {
        type: Number,
        default: 0
    },
    tasksCompleted: {
        type: Number,
        default: 0
    },
    consistencyScore: {
        type: Number, // e.g., % of active days (0-100)
        default: 0
    },
    overallScore: {
        type: Number, // Calculated score based on completion & consistency
        default: 0
    },
    reflections: {
        wins: { type: [String], default: [] },
        challenges: { type: [String], default: [] },
        lessons: { type: [String], default: [] },
        nextWeekFocus: { type: String, default: "" }
    },
    reviewNote: {
        type: String,
        default: "" // "This week failed because..."
    }
}, { timestamps: true });

module.exports = mongoose.model('WeeklySnapshot', WeeklySnapshotSchema);
