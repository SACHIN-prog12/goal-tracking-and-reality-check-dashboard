import React, { useEffect, useState } from 'react';

const TaskTracker = () => {
    const [dailyLogs, setDailyLogs] = useState([]);
    const [tasks, setTasks] = useState([]);

    useEffect(() => {
        // Fetch daily logs
        fetch('http://localhost:5000/api/daily-logs')
            .then(res => res.json())
            .then(data => setDailyLogs(data.slice(0, 7).reverse())) // Last 7 days, oldest first
            .catch(console.error);

        // Fetch tasks
        fetch('http://localhost:5000/api/tasks')
            .then(res => res.json())
            .then(data => setTasks(data))
            .catch(console.error);
    }, []);

    // Calculate max values for scaling
    const maxTasks = Math.max(...dailyLogs.map(log => log.tasksCompleted), 1);
    const maxTime = Math.max(...dailyLogs.map(log => log.timeSpent), 1);

    // Task status breakdown
    const taskStats = {
        done: tasks.filter(t => t.status === 'Done').length,
        pending: tasks.filter(t => t.status === 'Pending').length,
        missed: tasks.filter(t => t.status === 'Missed').length
    };

    return (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
            <h3 className="text-xl font-bold mb-6 text-slate-900">Activity Tracking</h3>

            {/* Task Status Breakdown */}
            <div className="mb-8">
                <h4 className="text-sm font-semibold text-slate-600 mb-3">Task Status</h4>
                <div className="grid grid-cols-3 gap-4">
                    <div className="text-center p-4 bg-emerald-50 rounded-lg">
                        <div className="text-2xl font-bold text-emerald-600">{taskStats.done}</div>
                        <div className="text-xs text-slate-600 mt-1">Done</div>
                    </div>
                    <div className="text-center p-4 bg-amber-50 rounded-lg">
                        <div className="text-2xl font-bold text-amber-600">{taskStats.pending}</div>
                        <div className="text-xs text-slate-600 mt-1">Pending</div>
                    </div>
                    <div className="text-center p-4 bg-rose-50 rounded-lg">
                        <div className="text-2xl font-bold text-rose-600">{taskStats.missed}</div>
                        <div className="text-xs text-slate-600 mt-1">Missed</div>
                    </div>
                </div>
            </div>

            {/* Last 7 Days - Tasks Completed */}
            <div className="mb-8">
                <h4 className="text-sm font-semibold text-slate-600 mb-3">Tasks Completed (Last 7 Days)</h4>
                <div className="flex items-end justify-between gap-2 h-32">
                    {dailyLogs.map((log, index) => {
                        const height = (log.tasksCompleted / maxTasks) * 100;
                        return (
                            <div key={index} className="flex-1 flex flex-col items-center">
                                <div className="w-full bg-indigo-100 rounded-t relative" style={{ height: `${height}%`, minHeight: '4px' }}>
                                    <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 text-xs font-bold text-slate-700">
                                        {log.tasksCompleted}
                                    </div>
                                </div>
                                <div className="text-xs text-slate-500 mt-2">
                                    {new Date(log.date).toLocaleDateString('en-US', { weekday: 'short' })}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Last 7 Days - Time Spent */}
            <div>
                <h4 className="text-sm font-semibold text-slate-600 mb-3">Time Spent (Last 7 Days)</h4>
                <div className="flex items-end justify-between gap-2 h-32">
                    {dailyLogs.map((log, index) => {
                        const height = (log.timeSpent / maxTime) * 100;
                        const hours = Math.floor(log.timeSpent / 60);
                        const mins = log.timeSpent % 60;
                        return (
                            <div key={index} className="flex-1 flex flex-col items-center">
                                <div className="w-full bg-emerald-100 rounded-t relative" style={{ height: `${height}%`, minHeight: '4px' }}>
                                    <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 text-xs font-bold text-slate-700">
                                        {hours > 0 ? `${hours}h` : `${mins}m`}
                                    </div>
                                </div>
                                <div className="text-xs text-slate-500 mt-2">
                                    {new Date(log.date).toLocaleDateString('en-US', { weekday: 'short' })}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {dailyLogs.length === 0 && (
                <div className="text-center py-8 text-slate-400">
                    No activity data yet. Complete some tasks to see your tracking graphs!
                </div>
            )}
        </div>
    );
};

export default TaskTracker;
