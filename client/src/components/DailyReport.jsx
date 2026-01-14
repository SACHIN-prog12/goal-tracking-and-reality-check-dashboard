import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { format } from 'date-fns';

const DailyReport = () => {
    const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
    const [reportData, setReportData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchDailyReport();
    }, [selectedDate]);

    const fetchDailyReport = async () => {
        setLoading(true);
        try {
            const res = await fetch(`http://localhost:5000/api/reports/daily/${selectedDate}`);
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

    const { summary, tasks, dailyLog } = reportData;

    // Prepare chart data
    const taskCompletionData = [
        {
            name: 'Tasks',
            Scheduled: summary.tasksScheduled,
            Completed: summary.tasksCompleted
        }
    ];

    const timeComparisonData = [
        {
            name: 'Time',
            Planned: Math.round(summary.plannedTime),
            Actual: Math.round(summary.actualTime)
        }
    ];

    return (
        <div className="max-w-7xl mx-auto p-6">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-3xl font-bold text-slate-900">Daily Report</h2>
                <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="px-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-white p-6 rounded-xl border border-slate-100">
                    <div className="text-sm text-slate-500 mb-1">Tasks Completed</div>
                    <div className="text-3xl font-black text-indigo-600">
                        {summary.tasksCompleted}/{summary.tasksScheduled}
                    </div>
                    <div className="text-xs text-slate-400 mt-1">
                        {summary.completionRate}% completion rate
                    </div>
                </div>

                <div className="bg-white p-6 rounded-xl border border-slate-100">
                    <div className="text-sm text-slate-500 mb-1">Time Spent</div>
                    <div className="text-3xl font-black text-emerald-600">
                        {Math.round(summary.actualTime)} min
                    </div>
                    <div className="text-xs text-slate-400 mt-1">
                        Planned: {Math.round(summary.plannedTime)} min
                    </div>
                </div>

                <div className="bg-white p-6 rounded-xl border border-slate-100">
                    <div className="text-sm text-slate-500 mb-1">On-Time Rate</div>
                    <div className="text-3xl font-black text-amber-600">
                        {summary.onTimeCompletionRate}%
                    </div>
                    <div className="text-xs text-slate-400 mt-1">
                        Tasks completed on schedule
                    </div>
                </div>

                <div className="bg-white p-6 rounded-xl border border-slate-100">
                    <div className="text-sm text-slate-500 mb-1">Status</div>
                    <div className={`text-3xl font-black ${summary.completionRate >= 80 ? 'text-emerald-600' :
                            summary.completionRate >= 50 ? 'text-amber-600' :
                                'text-rose-600'
                        }`}>
                        {summary.completionRate >= 80 ? 'Great' :
                            summary.completionRate >= 50 ? 'Good' :
                                'Needs Work'}
                    </div>
                </div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                {/* Tasks Scheduled vs Completed */}
                <div className="bg-white p-6 rounded-xl border border-slate-100">
                    <h3 className="text-lg font-bold mb-4">Tasks Scheduled vs Completed</h3>
                    <ResponsiveContainer width="100%" height={250}>
                        <BarChart data={taskCompletionData}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="name" />
                            <YAxis />
                            <Tooltip />
                            <Legend />
                            <Bar dataKey="Scheduled" fill="#6366f1" />
                            <Bar dataKey="Completed" fill="#10b981" />
                        </BarChart>
                    </ResponsiveContainer>
                </div>

                {/* Planned vs Actual Time */}
                <div className="bg-white p-6 rounded-xl border border-slate-100">
                    <h3 className="text-lg font-bold mb-4">Planned vs Actual Time (minutes)</h3>
                    <ResponsiveContainer width="100%" height={250}>
                        <BarChart data={timeComparisonData}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="name" />
                            <YAxis />
                            <Tooltip />
                            <Legend />
                            <Bar dataKey="Planned" fill="#f59e0b" />
                            <Bar dataKey="Actual" fill="#3b82f6" />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Task Breakdown Table */}
            <div className="bg-white p-6 rounded-xl border border-slate-100">
                <h3 className="text-lg font-bold mb-4">Task Breakdown</h3>
                {tasks.length === 0 ? (
                    <p className="text-slate-400 text-center py-4">No tasks scheduled for this day</p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="border-b border-slate-200">
                                    <th className="text-left py-3 px-4 font-semibold text-slate-700">Task</th>
                                    <th className="text-left py-3 px-4 font-semibold text-slate-700">Goal</th>
                                    <th className="text-center py-3 px-4 font-semibold text-slate-700">Planned Time</th>
                                    <th className="text-center py-3 px-4 font-semibold text-slate-700">Actual Time</th>
                                    <th className="text-center py-3 px-4 font-semibold text-slate-700">Status</th>
                                    <th className="text-center py-3 px-4 font-semibold text-slate-700">Comparison</th>
                                </tr>
                            </thead>
                            <tbody>
                                {tasks.map(task => (
                                    <tr key={task._id} className="border-b border-slate-100 hover:bg-slate-50">
                                        <td className="py-3 px-4">
                                            <div className="font-medium text-slate-900">{task.name}</div>
                                            <div className="text-xs text-slate-500">
                                                {format(new Date(task.plannedStartTime), 'h:mm a')} - {format(new Date(task.plannedEndTime), 'h:mm a')}
                                            </div>
                                        </td>
                                        <td className="py-3 px-4">
                                            {task.linkedGoal && (
                                                <span className="px-2 py-1 bg-indigo-100 text-indigo-600 rounded text-xs font-semibold">
                                                    {task.linkedGoal.name}
                                                </span>
                                            )}
                                        </td>
                                        <td className="py-3 px-4 text-center text-slate-600">
                                            {task.plannedDuration} min
                                        </td>
                                        <td className="py-3 px-4 text-center text-slate-600">
                                            {task.actualDuration || 0} min
                                        </td>
                                        <td className="py-3 px-4 text-center">
                                            <span className={`px-2 py-1 rounded text-xs font-bold ${task.status === 'Done' ? 'bg-emerald-100 text-emerald-600' :
                                                    task.status === 'Active' ? 'bg-blue-100 text-blue-600' :
                                                        task.status === 'Missed' ? 'bg-rose-100 text-rose-600' :
                                                            task.status === 'Skipped' ? 'bg-slate-100 text-slate-600' :
                                                                'bg-amber-100 text-amber-600'
                                                }`}>
                                                {task.status}
                                            </span>
                                        </td>
                                        <td className="py-3 px-4 text-center">
                                            <span className={`px-2 py-1 rounded text-xs font-bold ${task.comparisonStatus === 'On time' ? 'bg-emerald-100 text-emerald-600' :
                                                    task.comparisonStatus === 'Late start' ? 'bg-amber-100 text-amber-600' :
                                                        task.comparisonStatus === 'Overran' ? 'bg-rose-100 text-rose-600' :
                                                            'bg-slate-100 text-slate-600'
                                                }`}>
                                                {task.comparisonStatus || 'Not started'}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};

export default DailyReport;
