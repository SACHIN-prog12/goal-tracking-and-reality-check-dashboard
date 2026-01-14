import React, { useState, useEffect } from 'react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const WeeklyReport = () => {
    const [weekNumber, setWeekNumber] = useState(getCurrentWeek());
    const [year, setYear] = useState(new Date().getFullYear());
    const [reportData, setReportData] = useState(null);
    const [loading, setLoading] = useState(true);

    function getCurrentWeek() {
        const now = new Date();
        const start = new Date(now.getFullYear(), 0, 1);
        const diff = now - start;
        const oneWeek = 1000 * 60 * 60 * 24 * 7;
        return Math.ceil(diff / oneWeek);
    }

    useEffect(() => {
        fetchWeeklyReport();
    }, [weekNumber, year]);

    const fetchWeeklyReport = async () => {
        setLoading(true);
        try {
            const res = await fetch(`http://localhost:5000/api/reports/weekly/${weekNumber}/${year}`);
            const data = await res.json();
            setReportData(data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return <div className="p-6 text-center">Loading report...</div>;
    }

    if (!reportData) {
        return <div className="p-6 text-center text-slate-400">No data available</div>;
    }

    const { summary, dailyLogs, recurringTasks } = reportData;

    // Prepare chart data
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    const dailyTimeData = dailyLogs.map((log, index) => ({
        day: dayNames[new Date(log.date).getDay()],
        'Time Spent': Math.round((log.timeSpent || 0) / 60 * 10) / 10
    }));

    const dailyTasksData = dailyLogs.map((log, index) => ({
        day: dayNames[new Date(log.date).getDay()],
        Completed: log.tasksCompleted || 0
    }));

    const plannedVsActualData = dailyLogs.map((log, index) => ({
        day: dayNames[new Date(log.date).getDay()],
        Planned: Math.round((log.plannedTime || 0) / 60 * 10) / 10,
        Actual: Math.round((log.timeSpent || 0) / 60 * 10) / 10
    }));

    return (
        <div className="max-w-7xl mx-auto p-6">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-3xl font-bold text-slate-900">Weekly Report</h2>
                <div className="flex gap-2">
                    <input
                        type="number"
                        value={weekNumber}
                        onChange={(e) => setWeekNumber(parseInt(e.target.value))}
                        className="px-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 w-24"
                        min="1"
                        max="53"
                        placeholder="Week"
                    />
                    <input
                        type="number"
                        value={year}
                        onChange={(e) => setYear(parseInt(e.target.value))}
                        className="px-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 w-28"
                        placeholder="Year"
                    />
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-white p-6 rounded-xl border border-slate-100">
                    <div className="text-sm text-slate-500 mb-1">Tasks Completed</div>
                    <div className="text-3xl font-black text-indigo-600">
                        {summary.tasksCompleted}/{summary.tasksPlanned}
                    </div>
                    <div className="text-xs text-slate-400 mt-1">
                        {summary.completionRate}% completion rate
                    </div>
                </div>

                <div className="bg-white p-6 rounded-xl border border-slate-100">
                    <div className="text-sm text-slate-500 mb-1">On-Time Rate</div>
                    <div className="text-3xl font-black text-emerald-600">
                        {summary.onTimeRate}%
                    </div>
                    <div className="text-xs text-slate-400 mt-1">
                        Tasks completed on schedule
                    </div>
                </div>

                <div className="bg-white p-6 rounded-xl border border-slate-100">
                    <div className="text-sm text-slate-500 mb-1">Consistency Score</div>
                    <div className="text-3xl font-black text-amber-600">
                        {summary.consistencyScore}%
                    </div>
                    <div className="text-xs text-slate-400 mt-1">
                        {summary.activeDays}/7 active days
                    </div>
                </div>

                <div className="bg-white p-6 rounded-xl border border-slate-100">
                    <div className="text-sm text-slate-500 mb-1">Hours Worked</div>
                    <div className="text-3xl font-black text-rose-600">
                        {summary.actualHours}h
                    </div>
                    <div className="text-xs text-slate-400 mt-1">
                        Planned: {summary.plannedHours}h
                    </div>
                </div>
            </div>

            {/* Charts Row 1 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                {/* Daily Time Spent Line Graph */}
                <div className="bg-white p-6 rounded-xl border border-slate-100">
                    <h3 className="text-lg font-bold mb-4">Daily Time Spent (hours)</h3>
                    <ResponsiveContainer width="100%" height={250}>
                        <LineChart data={dailyTimeData}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="day" />
                            <YAxis />
                            <Tooltip />
                            <Legend />
                            <Line type="monotone" dataKey="Time Spent" stroke="#6366f1" strokeWidth={2} />
                        </LineChart>
                    </ResponsiveContainer>
                </div>

                {/* Tasks Completed Per Day Bar Graph */}
                <div className="bg-white p-6 rounded-xl border border-slate-100">
                    <h3 className="text-lg font-bold mb-4">Tasks Completed Per Day</h3>
                    <ResponsiveContainer width="100%" height={250}>
                        <BarChart data={dailyTasksData}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="day" />
                            <YAxis />
                            <Tooltip />
                            <Legend />
                            <Bar dataKey="Completed" fill="#10b981" />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Charts Row 2 */}
            <div className="grid grid-cols-1 gap-6 mb-6">
                {/* Planned vs Actual Time Per Day */}
                <div className="bg-white p-6 rounded-xl border border-slate-100">
                    <h3 className="text-lg font-bold mb-4">Planned vs Actual Time Per Day (hours)</h3>
                    <ResponsiveContainer width="100%" height={250}>
                        <BarChart data={plannedVsActualData}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="day" />
                            <YAxis />
                            <Tooltip />
                            <Legend />
                            <Bar dataKey="Planned" fill="#f59e0b" />
                            <Bar dataKey="Actual" fill="#3b82f6" />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Recurring Tasks Progress */}
            {recurringTasks && recurringTasks.length > 0 && (
                <div className="bg-white p-6 rounded-xl border border-slate-100 mb-6">
                    <h3 className="text-lg font-bold mb-4">Daily Recurring Tasks Progress</h3>
                    <div className="space-y-4">
                        {recurringTasks.map((task, index) => (
                            <div key={index}>
                                <div className="flex justify-between items-center mb-2">
                                    <div>
                                        <span className="font-semibold text-slate-900">{task.name}</span>
                                        {task.goal && (
                                            <span className="ml-2 text-xs text-slate-500">({task.goal})</span>
                                        )}
                                    </div>
                                    <div className="text-sm font-bold text-slate-700">
                                        {task.completed}/{task.expected} days ({task.rate}%)
                                    </div>
                                </div>
                                <div className="w-full bg-slate-200 rounded-full h-3">
                                    <div
                                        className={`h-3 rounded-full transition-all ${task.rate >= 80 ? 'bg-emerald-500' :
                                                task.rate >= 60 ? 'bg-amber-500' :
                                                    'bg-rose-500'
                                            }`}
                                        style={{ width: `${task.rate}%` }}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Active Days Heatmap */}
            <div className="bg-white p-6 rounded-xl border border-slate-100">
                <h3 className="text-lg font-bold mb-4">Active Days This Week</h3>
                <div className="flex gap-2 justify-center">
                    {dailyLogs.map((log, index) => (
                        <div key={index} className="flex flex-col items-center">
                            <div className={`w-16 h-16 rounded-lg flex items-center justify-center font-bold ${log.active
                                    ? 'bg-emerald-500 text-white'
                                    : 'bg-slate-100 text-slate-300'
                                }`}>
                                {dayNames[new Date(log.date).getDay()]}
                            </div>
                            <div className="text-xs text-slate-500 mt-1">
                                {log.tasksCompleted || 0} tasks
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Insights Section */}
            <div className="bg-gradient-to-r from-indigo-50 to-purple-50 p-6 rounded-xl border border-indigo-100 mt-6">
                <h3 className="text-lg font-bold mb-3 text-indigo-900">Weekly Insights</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                    <div>
                        <div className="font-semibold text-indigo-700">Completion Rate</div>
                        <div className="text-slate-700">
                            {summary.completionRate >= 80 ? '🎉 Excellent week!' :
                                summary.completionRate >= 60 ? '👍 Good progress' :
                                    '⚠️ Needs improvement'}
                        </div>
                    </div>
                    <div>
                        <div className="font-semibold text-indigo-700">Consistency</div>
                        <div className="text-slate-700">
                            {summary.activeDays >= 6 ? '🔥 Very consistent!' :
                                summary.activeDays >= 4 ? '✓ Fairly consistent' :
                                    '⚡ Build more consistency'}
                        </div>
                    </div>
                    <div>
                        <div className="font-semibold text-indigo-700">Tasks Missed</div>
                        <div className="text-slate-700">
                            {summary.tasksMissed === 0 ? '✨ Perfect execution!' :
                                summary.tasksMissed <= 3 ? `${summary.tasksMissed} tasks missed` :
                                    `⚠️ ${summary.tasksMissed} tasks missed`}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default WeeklyReport;
