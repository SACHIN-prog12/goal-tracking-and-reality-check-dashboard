const express = require('express');
const router = express.Router();
const Goal = require('../models/Goal');
const Task = require('../models/Task');
const DailyLog = require('../models/DailyLog');
const WeeklySnapshot = require('../models/WeeklySnapshot');
const RecurringTask = require('../models/RecurringTask');

// Helper function to get ISO week number
function getWeekNumber(date) {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
}

// Helper function to format date as YYYY-MM-DD (local time)
function formatDate(date) {
    const d = new Date(date);
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const year = d.getFullYear();
    return `${year}-${month}-${day}`;
}

// Helper function to update DailyLog
async function updateDailyLog(date) {
    const dateStr = formatDate(date);
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    // Get all tasks for this day
    const tasks = await Task.find({
        plannedStartTime: { $gte: startOfDay, $lte: endOfDay }
    });

    const tasksPlanned = tasks.length;
    const tasksCompleted = tasks.filter(t => t.status === 'Done').length;
    const onTimeTasks = tasks.filter(t => t.comparisonStatus === 'On time').length;
    const lateStartTasks = tasks.filter(t => t.comparisonStatus === 'Late start').length;
    const overranTasks = tasks.filter(t => t.comparisonStatus === 'Overran').length;
    const missedTasks = tasks.filter(t => t.status === 'Missed').length;
    const skippedTasks = tasks.filter(t => t.status === 'Skipped').length;

    const plannedTime = tasks.reduce((sum, t) => sum + (t.plannedDuration || 0), 0);
    const timeSpent = tasks.reduce((sum, t) => sum + (t.actualDuration || 0), 0);

    let dailyLog = await DailyLog.findOne({ date: dateStr });

    if (dailyLog) {
        dailyLog.tasksPlanned = tasksPlanned;
        dailyLog.tasksCompleted = tasksCompleted;
        dailyLog.onTimeTasks = onTimeTasks;
        dailyLog.lateStartTasks = lateStartTasks;
        dailyLog.overranTasks = overranTasks;
        dailyLog.missedTasks = missedTasks;
        dailyLog.skippedTasks = skippedTasks;
        dailyLog.plannedTime = plannedTime;
        dailyLog.timeSpent = timeSpent;
    } else {
        dailyLog = new DailyLog({
            date: dateStr,
            tasksPlanned,
            tasksCompleted,
            onTimeTasks,
            lateStartTasks,
            overranTasks,
            missedTasks,
            skippedTasks,
            plannedTime,
            timeSpent
        });
    }

    await dailyLog.save();
    return dailyLog;
}

// --- SCOREBOARD DATA ---
router.get('/scoreboard', async (req, res) => {
    try {
        const today = new Date();
        const todayStr = formatDate(today);
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date();
        endOfDay.setHours(23, 59, 59, 999);

        // Get today's daily log
        const todayLog = await DailyLog.findOne({ date: todayStr });

        // Calculate overall score from today's completion rate
        const overallScore = todayLog ? todayLog.completionRate : 0;

        // Current Streak
        const allLogs = await DailyLog.find().sort({ date: -1 });
        let streak = 0;
        for (let log of allLogs) {
            if (log.active) {
                streak++;
            } else {
                break;
            }
        }

        // Tasks Done Today
        const tasksDoneToday = await Task.countDocuments({
            status: 'Done',
            actualEndTime: { $gte: startOfDay }
        });

        // Tasks Planned Today
        const tasksPlannedToday = await Task.countDocuments({
            plannedStartTime: { $gte: startOfDay, $lte: endOfDay }
        });

        // Lagging Tasks: Should have started by now but are still Pending or already Missed
        const overdueTasks = await Task.countDocuments({
            status: { $in: ['Pending', 'Missed'] },
            plannedStartTime: { $lt: new Date() },
            plannedEndTime: { $gte: startOfDay } // Only count tasks from today or earlier that are lagging
        });

        // Worst Performing Goal
        const worstGoal = await Goal.findOne({ status: 'Behind' });

        // Next upcoming task (Include tasks for the rest of today)
        const nextTask = await Task.findOne({
            status: 'Pending',
            plannedStartTime: { $gte: new Date(), $lte: endOfDay }
        }).sort({ plannedStartTime: 1 }).populate('linkedGoal');

        // Current active task
        const currentTask = await Task.findOne({
            status: 'Active'
        }).populate('linkedGoal');

        res.json({
            overallScore,
            streak,
            overdueTasks,
            worstGoal,
            tasksDoneToday,
            tasksPlannedToday,
            nextTask,
            currentTask,
            todayLog
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// --- ADVANCED ANALYTICS ---

// Behavioral Analytics (Productivity Heatmap & Trends)
router.get('/analytics/behavioral', async (req, res) => {
    try {
        const ninetyDaysAgo = new Date();
        ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

        const tasks = await Task.find({
            status: 'Done',
            actualEndTime: { $gte: ninetyDaysAgo }
        });

        // Calculate Heatmap: Day of Week (0-6) vs Hour of Day (0-23)
        const heatmap = Array.from({ length: 7 }, () => Array(24).fill(0));

        tasks.forEach(task => {
            if (task.actualEndTime) {
                const date = new Date(task.actualEndTime);
                const day = date.getDay();
                const hour = date.getHours();
                heatmap[day][hour]++;
            }
        });

        // Consistency Trend (Last 30 days)
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        const logs = await DailyLog.find({
            date: { $gte: formatDate(thirtyDaysAgo) }
        }).sort({ date: 1 });

        const consistencyTrend = logs.map(log => ({
            date: log.date,
            rate: log.completionRate
        }));

        res.json({
            heatmap,
            consistencyTrend
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Create or update Weekly Snapshot (Weekly Ritual persistence)
router.post('/weekly-snapshots', async (req, res) => {
    try {
        const { weekNumber, year, reflections, reviewNote } = req.body;

        // Get stats for the week
        const logs = await DailyLog.find({
            date: {
                // Simple week filtering based on Date objects would be better, 
                // but for now we'll assume the client sends the correct stats or we fetch them here
            }
        });

        // In a real app, we'd calculate these server-side for security/accuracy
        // For this MVP, we'll allow client to provide summaries for the snapshot
        const { plannedTasks, completedTasks, onTimeRate, consistencyScore, overallScore } = req.body;

        let snapshot = await WeeklySnapshot.findOne({ weekNumber, year });

        if (snapshot) {
            snapshot.plannedTasks = plannedTasks;
            snapshot.completedTasks = completedTasks;
            snapshot.onTimeRate = onTimeRate;
            snapshot.consistencyScore = consistencyScore;
            snapshot.overallScore = overallScore;
            snapshot.reflections = reflections;
            snapshot.reviewNote = reviewNote;
        } else {
            snapshot = new WeeklySnapshot(req.body);
        }

        await snapshot.save();
        res.status(201).json(snapshot);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});


// --- GOALS CRUD ---
router.get('/goals', async (req, res) => {
    try {
        const goals = await Goal.find().sort({ createdAt: -1 });
        res.json(goals);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.post('/goals', async (req, res) => {
    try {
        const goal = new Goal(req.body);
        await goal.save();
        res.status(201).json(goal);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// --- TASKS CRUD ---
router.get('/tasks', async (req, res) => {
    try {
        const tasks = await Task.find().populate('linkedGoal').sort({ plannedStartTime: 1 });
        res.json(tasks);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get tasks for today
router.get('/tasks/today', async (req, res) => {
    try {
        const today = new Date();
        const startOfDay = new Date(today.setHours(0, 0, 0, 0));
        const endOfDay = new Date(today.setHours(23, 59, 59, 999));

        const tasks = await Task.find({
            plannedStartTime: { $gte: startOfDay, $lte: endOfDay }
        }).populate('linkedGoal').sort({ plannedStartTime: 1 });

        res.json(tasks);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get tasks for a specific week
router.get('/tasks/week/:weekNumber/:year', async (req, res) => {
    try {
        const { weekNumber, year } = req.params;
        const tasks = await Task.find({
            weekNumber: parseInt(weekNumber)
        }).populate('linkedGoal').sort({ plannedStartTime: 1 });

        res.json(tasks);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Create/Schedule a task
router.post('/tasks', async (req, res) => {
    try {
        const taskData = req.body;

        // Calculate week number from plannedStartTime
        if (taskData.plannedStartTime) {
            const startDate = new Date(taskData.plannedStartTime);
            taskData.weekNumber = getWeekNumber(startDate);
        }

        const task = new Task(taskData);
        await task.save();

        // Update daily log for the task's date
        if (task.plannedStartTime) {
            await updateDailyLog(new Date(task.plannedStartTime));
        }

        res.status(201).json(task);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// Start a task
router.patch('/tasks/:id/start', async (req, res) => {
    try {
        const task = await Task.findById(req.params.id);
        if (!task) {
            return res.status(404).json({ error: 'Task not found' });
        }

        task.status = 'Active';
        task.actualStartTime = new Date();
        await task.save();

        res.json(task);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// Finish a task
router.patch('/tasks/:id/finish', async (req, res) => {
    try {
        const task = await Task.findById(req.params.id);
        if (!task) {
            return res.status(404).json({ error: 'Task not found' });
        }

        task.status = 'Done';
        task.actualEndTime = new Date();

        // If no actual start time, use current time minus estimated time
        if (!task.actualStartTime) {
            task.actualStartTime = new Date(task.actualEndTime - (task.estimatedTime * 60 * 1000));
        }

        await task.save();

        // Update daily log
        if (task.plannedStartTime) {
            await updateDailyLog(new Date(task.plannedStartTime));
        }

        // Update recurring task consistency if applicable
        if (task.isRecurring && task.recurringTaskId) {
            const recurringTask = await RecurringTask.findById(task.recurringTaskId);
            if (recurringTask) {
                await recurringTask.updateConsistency();
            }
        }

        res.json(task);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// Skip a task
router.patch('/tasks/:id/skip', async (req, res) => {
    try {
        const task = await Task.findById(req.params.id);
        if (!task) {
            return res.status(404).json({ error: 'Task not found' });
        }

        task.status = 'Skipped';
        task.comparisonStatus = 'Skipped';
        await task.save();

        // Update daily log
        if (task.plannedStartTime) {
            await updateDailyLog(new Date(task.plannedStartTime));
        }

        res.json(task);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// Update a task (generic edit/reschedule)
router.patch('/tasks/:id', async (req, res) => {
    try {
        const oldTask = await Task.findById(req.params.id);
        if (!oldTask) return res.status(404).json({ error: 'Task not found' });

        const oldDate = oldTask.plannedStartTime;
        const task = await Task.findByIdAndUpdate(req.params.id, req.body, { new: true });

        // Update logs for both old and new dates if they differ
        if (oldDate) await updateDailyLog(new Date(oldDate));
        if (task.plannedStartTime) await updateDailyLog(new Date(task.plannedStartTime));

        res.json(task);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// Delete a task
router.delete('/tasks/:id', async (req, res) => {
    try {
        const task = await Task.findById(req.params.id);
        if (!task) return res.status(404).json({ error: 'Task not found' });

        const plannedDate = task.plannedStartTime;
        await Task.findByIdAndDelete(req.params.id);

        if (plannedDate) {
            await updateDailyLog(new Date(plannedDate));
        }

        res.json({ message: 'Task deleted' });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// Legacy complete endpoint (for backward compatibility)
router.patch('/tasks/:id/complete', async (req, res) => {
    try {
        const task = await Task.findById(req.params.id);
        if (!task) {
            return res.status(404).json({ error: 'Task not found' });
        }

        task.status = 'Done';
        task.actualEndTime = new Date();
        task.actualTime = task.estimatedTime;
        await task.save();

        const today = new Date().toISOString().split('T')[0];
        let dailyLog = await DailyLog.findOne({ date: today });

        if (dailyLog) {
            dailyLog.tasksCompleted += 1;
            dailyLog.timeSpent += task.actualTime;
            dailyLog.active = true;
        } else {
            dailyLog = new DailyLog({
                date: today,
                tasksCompleted: 1,
                timeSpent: task.actualTime,
                active: true
            });
        }

        await dailyLog.save();
        res.json({ task, dailyLog });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// --- RECURRING TASKS ---
router.get('/recurring-tasks', async (req, res) => {
    try {
        const recurringTasks = await RecurringTask.find().populate('linkedGoal').sort({ createdAt: -1 });
        res.json(recurringTasks);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.post('/recurring-tasks', async (req, res) => {
    try {
        const recurringTask = new RecurringTask(req.body);
        await recurringTask.save();
        res.status(201).json(recurringTask);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

router.patch('/recurring-tasks/:id', async (req, res) => {
    try {
        const recurringTask = await RecurringTask.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true }
        );
        res.json(recurringTask);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

router.delete('/recurring-tasks/:id', async (req, res) => {
    try {
        await RecurringTask.findByIdAndDelete(req.params.id);
        res.json({ message: 'Recurring task deleted' });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// Generate task instances from recurring tasks
router.post('/recurring-tasks/generate-instances', async (req, res) => {
    try {
        const { startDate, endDate } = req.body;
        const start = new Date(startDate);
        const end = new Date(endDate);

        const recurringTasks = await RecurringTask.find({ isActive: true });
        const generatedTasks = [];

        for (let recurringTask of recurringTasks) {
            const currentDate = new Date(start);

            while (currentDate <= end) {
                const dayOfWeek = currentDate.getDay();

                if (recurringTask.activeDays.includes(dayOfWeek)) {
                    // Parse time strings
                    const [startHour, startMin] = recurringTask.plannedStartTime.split(':');
                    const [endHour, endMin] = recurringTask.plannedEndTime.split(':');

                    const plannedStart = new Date(currentDate);
                    plannedStart.setHours(parseInt(startHour), parseInt(startMin), 0, 0);

                    const plannedEnd = new Date(currentDate);
                    plannedEnd.setHours(parseInt(endHour), parseInt(endMin), 0, 0);

                    // Check if task already exists for this date
                    const existingTask = await Task.findOne({
                        recurringTaskId: recurringTask._id,
                        plannedStartTime: plannedStart
                    });

                    if (!existingTask) {
                        const task = new Task({
                            name: recurringTask.name,
                            linkedGoal: recurringTask.linkedGoal,
                            estimatedTime: recurringTask.estimatedTime,
                            plannedStartTime: plannedStart,
                            plannedEndTime: plannedEnd,
                            weekNumber: getWeekNumber(currentDate),
                            isRecurring: true,
                            recurringTaskId: recurringTask._id
                        });

                        await task.save();
                        generatedTasks.push(task);

                        // Update daily log
                        await updateDailyLog(currentDate);
                    }
                }

                currentDate.setDate(currentDate.getDate() + 1);
            }
        }

        res.json({ message: `Generated ${generatedTasks.length} task instances`, tasks: generatedTasks });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// --- DAILY LOGS ---
router.get('/daily-logs', async (req, res) => {
    try {
        const logs = await DailyLog.find().sort({ date: -1 }).limit(30);
        res.json(logs);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.post('/daily-logs', async (req, res) => {
    try {
        const log = new DailyLog(req.body);
        await log.save();
        res.status(201).json(log);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// --- REPORTS ---
// Daily Report
router.get('/reports/daily/:date', async (req, res) => {
    try {
        const { date } = req.params;
        const targetDate = new Date(date);
        const startOfDay = new Date(targetDate);
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(targetDate);
        endOfDay.setHours(23, 59, 59, 999);

        // Get daily log
        const dailyLog = await DailyLog.findOne({ date: formatDate(targetDate) });

        // Get all tasks for this day
        const tasks = await Task.find({
            plannedStartTime: { $gte: startOfDay, $lte: endOfDay }
        }).populate('linkedGoal').sort({ plannedStartTime: 1 });

        // Calculate metrics
        const tasksScheduled = tasks.length;
        const tasksCompleted = tasks.filter(t => t.status === 'Done').length;
        const plannedTime = tasks.reduce((sum, t) => sum + (t.plannedDuration || 0), 0);
        const actualTime = tasks.reduce((sum, t) => sum + (t.actualDuration || 0), 0);
        // Standardized: Rate relative to TOTAL planned
        const onTimeCompletionRate = tasksScheduled > 0
            ? Math.round((tasks.filter(t => t.comparisonStatus === 'On time').length / tasksScheduled) * 100)
            : 0;

        res.json({
            date,
            dailyLog,
            tasks,
            summary: {
                tasksScheduled,
                tasksCompleted,
                plannedTime,
                actualTime,
                onTimeCompletionRate,
                completionRate: tasksScheduled > 0 ? Math.round((tasksCompleted / tasksScheduled) * 100) : 0
            }
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Weekly Report
router.get('/reports/weekly/:weekNumber/:year', async (req, res) => {
    try {
        const { weekNumber, year } = req.params;

        // Get all tasks for this week
        const tasks = await Task.find({
            weekNumber: parseInt(weekNumber)
        }).populate('linkedGoal');

        // Get daily logs for this week
        // Calculate start and end dates of the week
        const firstDayOfYear = new Date(year, 0, 1);
        const daysOffset = (parseInt(weekNumber) - 1) * 7;
        const weekStart = new Date(firstDayOfYear.setDate(firstDayOfYear.getDate() + daysOffset));
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekEnd.getDate() + 6);

        const dailyLogs = [];
        for (let i = 0; i < 7; i++) {
            const currentDate = new Date(weekStart);
            currentDate.setDate(currentDate.getDate() + i);
            const dateStr = formatDate(currentDate);
            const log = await DailyLog.findOne({ date: dateStr });
            dailyLogs.push(log || { date: dateStr, active: false, tasksCompleted: 0, timeSpent: 0 });
        }

        // Calculate weekly metrics
        const totalTasks = tasks.length;
        const completedTasks = tasks.filter(t => t.status === 'Done').length;
        const onTimeTasks = tasks.filter(t => t.comparisonStatus === 'On time').length;
        // Standardized: Rate relative to TOTAL planned
        const onTimeRate = totalTasks > 0 ? Math.round((onTimeTasks / totalTasks) * 100) : 0;
        const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
        const tasksMissed = tasks.filter(t => t.status === 'Missed').length;
        const plannedHours = tasks.reduce((sum, t) => sum + (t.plannedDuration || 0), 0) / 60;
        const actualHours = tasks.reduce((sum, t) => sum + (t.actualDuration || 0), 0) / 60;
        const activeDays = dailyLogs.filter(log => log.active).length;
        const consistencyScore = Math.round((activeDays / 7) * 100);

        // Get recurring tasks consistency
        const recurringTasks = await RecurringTask.find({ isActive: true }).populate('linkedGoal');
        const recurringTasksData = await Promise.all(recurringTasks.map(async (rt) => {
            const instances = await Task.find({
                recurringTaskId: rt._id,
                weekNumber: parseInt(weekNumber)
            });
            const completed = instances.filter(t => t.status === 'Done').length;
            const expected = instances.length;
            return {
                name: rt.name,
                goal: rt.linkedGoal?.name,
                completed,
                expected,
                rate: expected > 0 ? Math.round((completed / expected) * 100) : 0
            };
        }));

        res.json({
            weekNumber,
            year,
            summary: {
                tasksPlanned,
                tasksCompleted,
                completionRate: tasksPlanned > 0 ? Math.round((tasksCompleted / tasksPlanned) * 100) : 0,
                onTimeRate: tasksCompleted > 0 ? Math.round((tasksOnTime / tasksCompleted) * 100) : 0,
                tasksMissed,
                plannedHours: Math.round(plannedHours * 10) / 10,
                actualHours: Math.round(actualHours * 10) / 10,
                consistencyScore,
                activeDays
            },
            dailyLogs,
            recurringTasks: recurringTasksData,
            tasks
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Monthly Report
router.get('/reports/monthly/:month/:year', async (req, res) => {
    try {
        const { month, year } = req.params;
        const monthInt = parseInt(month);
        const yearInt = parseInt(year);

        // Get first and last day of month
        const firstDay = new Date(yearInt, monthInt - 1, 1);
        const lastDay = new Date(yearInt, monthInt, 0);

        // Get all tasks for this month
        const tasks = await Task.find({
            plannedStartTime: { $gte: firstDay, $lte: lastDay }
        }).populate('linkedGoal');

        // Get daily logs for the month
        const dailyLogs = [];
        const currentDate = new Date(firstDay);
        while (currentDate <= lastDay) {
            const dateStr = formatDate(currentDate);
            const log = await DailyLog.findOne({ date: dateStr });
            dailyLogs.push(log || { date: dateStr, active: false });
            currentDate.setDate(currentDate.getDate() + 1);
        }

        // Calculate weekly data
        const weeklyData = [];
        let currentWeek = getWeekNumber(firstDay);
        const lastWeek = getWeekNumber(lastDay);

        while (currentWeek <= lastWeek) {
            const weekTasks = tasks.filter(t => t.weekNumber === currentWeek);
            const weekCompleted = weekTasks.filter(t => t.status === 'Done').length;
            const weekPlanned = weekTasks.length;

            weeklyData.push({
                weekNumber: currentWeek,
                completionRate: weekPlanned > 0 ? Math.round((weekCompleted / weekPlanned) * 100) : 0,
                tasksPlanned: weekPlanned,
                tasksCompleted: weekCompleted
            });

            currentWeek++;
        }

        // Goal-wise time allocation
        const goalTimeMap = {};
        tasks.forEach(task => {
            if (task.linkedGoal) {
                const goalName = task.linkedGoal.name;
                if (!goalTimeMap[goalName]) {
                    goalTimeMap[goalName] = {
                        name: goalName,
                        category: task.linkedGoal.category,
                        timeSpent: 0,
                        tasksCompleted: 0
                    };
                }
                goalTimeMap[goalName].timeSpent += task.actualDuration || 0;
                if (task.status === 'Done') {
                    goalTimeMap[goalName].tasksCompleted++;
                }
            }
        });

        const goalAllocation = Object.values(goalTimeMap);

        // Calculate Heatmap for this month (Day of Week vs Hour)
        const heatmap = Array.from({ length: 7 }, () => Array(24).fill(0));
        tasks.forEach(task => {
            if (task.status === 'Done' && task.actualEndTime) {
                const date = new Date(task.actualEndTime);
                const day = date.getDay();
                const hour = date.getHours();
                heatmap[day][hour]++;
            }
        });

        // Calculate monthly summary
        const totalTasks = tasks.length;
        const completedTasks = tasks.filter(t => t.status === 'Done').length;
        const avgWeeklyCompletion = weeklyData.length > 0
            ? Math.round(weeklyData.reduce((sum, w) => sum + w.completionRate, 0) / weeklyData.length)
            : 0;
        const activeDays = dailyLogs.filter(log => log.active).length;
        const totalDays = dailyLogs.length;
        const monthlyConsistency = Math.round((activeDays / totalDays) * 100);

        res.json({
            month,
            year,
            summary: {
                totalTasks,
                completedTasks,
                completionRate: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
                avgWeeklyCompletion,
                monthlyConsistency,
                activeDays,
                totalDays,
                heatmap
            },
            weeklyData,
            dailyLogs,
            goalAllocation
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Consistency Analytics
router.get('/analytics/consistency', async (req, res) => {
    try {
        const logs = await DailyLog.find().sort({ date: -1 }).limit(90);

        const activeDays = logs.filter(log => log.active).length;
        const totalDays = logs.length;
        const consistencyRate = totalDays > 0 ? Math.round((activeDays / totalDays) * 100) : 0;

        // Calculate variance in daily work hours
        const workHours = logs.map(log => log.timeSpent / 60);
        const avgHours = workHours.reduce((sum, h) => sum + h, 0) / workHours.length;
        const variance = workHours.reduce((sum, h) => sum + Math.pow(h - avgHours, 2), 0) / workHours.length;

        // Day of week analysis
        const dayStats = [0, 0, 0, 0, 0, 0, 0]; // Sun-Sat
        logs.forEach(log => {
            const date = new Date(log.date);
            const day = date.getDay();
            if (!log.active) {
                dayStats[day]++;
            }
        });

        const worstDay = dayStats.indexOf(Math.max(...dayStats));
        const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

        res.json({
            consistencyRate,
            activeDays,
            totalDays,
            avgDailyHours: Math.round(avgHours * 10) / 10,
            variance: Math.round(variance * 10) / 10,
            worstDay: dayNames[worstDay],
            dayMissCount: dayStats
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- WEEKLY SNAPSHOTS ---
router.get('/weekly-snapshots', async (req, res) => {
    try {
        const snapshots = await WeeklySnapshot.find().sort({ year: -1, weekNumber: -1 });
        res.json(snapshots);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.post('/weekly-snapshots', async (req, res) => {
    try {
        const { weekNumber, year } = req.body;

        let snapshot = await WeeklySnapshot.findOne({ weekNumber, year });

        if (snapshot) {
            return res.status(400).json({ error: 'Snapshot for this week already exists' });
        }

        const tasksForWeek = await Task.find({ weekNumber });
        const tasksPlanned = tasksForWeek.length;
        const tasksCompleted = tasksForWeek.filter(t => t.status === 'Done').length;

        const consistencyScore = 0;
        const overallScore = tasksPlanned > 0 ? Math.round((tasksCompleted / tasksPlanned) * 100) : 0;

        snapshot = new WeeklySnapshot({
            weekNumber,
            year,
            tasksPlanned,
            tasksCompleted,
            consistencyScore,
            overallScore,
            reviewNote: ''
        });

        await snapshot.save();
        res.status(201).json(snapshot);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

router.patch('/weekly-snapshots/:id/review', async (req, res) => {
    try {
        const { reviewNote } = req.body;
        const snapshot = await WeeklySnapshot.findByIdAndUpdate(
            req.params.id,
            { reviewNote },
            { new: true }
        );
        res.json(snapshot);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

module.exports = router;
