import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const MonthlyReport = () => {
    const [month, setMonth] = useState(new Date().getMonth() + 1);
    const [year, setYear] = useState(new Date().getFullYear());
    const [reportData, setReportData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchMonthlyReport();
    }, [month, year]);

    const fetchMonthlyReport = async () => {
        setLoading(true);
        try {
            const res = await fetch(`http://localhost:5000/api/reports/monthly/${month}/${year}`);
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

    const { summary, weeklyData, dailyLogs, goalAllocation } = reportData;

    // Colors for charts
    const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6'];

    // Prepare goal allocation for pie chart
    const goalPieData = goalAllocation.map(goal => ({
        name: goal.name,
        value: goal.timeSpent
    }));

    // Prepare heatmap data (simplified calendar view)
    const monthDays = dailyLogs.length;
    const weeks = Math.ceil(monthDays / 7);

    // Heatmap helper components
    const HeatmapCell = ({ value, max }) => {
        const opacity = max > 0 ? (value / max) * 0.9 + 0.1 : 0.1;
        return (
            <div
                className="w-full h-8 rounded-sm transition-all hover:ring-2 hover:ring-indigo-400"
                style={{
                    backgroundColor: value > 0 ? `rgba(99, 102, 241, ${opacity})` : '#f1f5f9',
                }}
                title={`${value} tasks completed`}
            />
        );
    };

    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const hours = Array.from({ length: 24 }, (_, i) => i);

    // Prepare daily trend data with 7-day rolling average
    const dailyTrendData = dailyLogs.map((log, index) => {
        const rate = log.completionRate || 0;

        // Calculate 7-day rolling average
        const windowSize = 7;
        const startIndex = Math.max(0, index - windowSize + 1);
        const window = dailyLogs.slice(startIndex, index + 1);
        const rollingAvg = window.reduce((sum, l) => sum + (l.completionRate || 0), 0) / window.length;

        return {
            date: format(new Date(log.date), 'MMM d'),
            rate: rate,
            rollingAvg: Math.round(rollingAvg)
        };
    });

    return (
        <div className="max-w-7xl mx-auto p-6">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h2 className="text-3xl font-bold text-slate-900">Monthly Analysis</h2>
                    <p className="text-slate-500">Layer 4: Deep Behavioral Learning</p>
                </div>
                <div className="flex gap-2">
                    <select
                        value={month}
                        onChange={(e) => setMonth(parseInt(e.target.value))}
                        className="px-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                        {[...Array(12)].map((_, i) => (
                            <option key={i} value={i + 1}>
                                {new Date(2000, i, 1).toLocaleString('default', { month: 'long' })}
                            </option>
                        ))}
                    </select>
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
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
                <div className="bg-white p-6 rounded-xl border border-slate-100">
                    <div className="text-sm text-slate-500 mb-1">Total Tasks</div>
                    <div className="text-3xl font-black text-indigo-600">
                        {summary.completedTasks}/{summary.totalTasks}
                    </div>
                    <div className="text-xs text-slate-400 mt-1">
                        {summary.completionRate}% completed
                    </div>
                </div>

                <div className="bg-white p-6 rounded-xl border border-slate-100">
                    <div className="text-sm text-slate-500 mb-1">Avg Weekly Completion</div>
                    <div className="text-3xl font-black text-emerald-600">
                        {summary.avgWeeklyCompletion}%
                    </div>
                    <div className="text-xs text-slate-400 mt-1">
                        Across all weeks
                    </div>
                </div>

                <div className="bg-white p-6 rounded-xl border border-slate-100">
                    <div className="text-sm text-slate-500 mb-1">Monthly Consistency</div>
                    <div className="text-3xl font-black text-amber-600">
                        {summary.monthlyConsistency}%
                    </div>
                    <div className="text-xs text-slate-400 mt-1">
                        {summary.activeDays}/{summary.totalDays} active days
                    </div>
                </div>

                <div className="bg-white p-6 rounded-xl border border-slate-100">
                    <div className="text-sm text-slate-500 mb-1">Performance</div>
                    <div className={`text-3xl font-black ${summary.completionRate >= 80 ? 'text-emerald-600' :
                        summary.completionRate >= 60 ? 'text-amber-600' :
                            'text-rose-600'
                        }`}>
                        {summary.completionRate >= 80 ? 'Excellent' :
                            summary.completionRate >= 60 ? 'Good' :
                                'Fair'}
                    </div>
                </div>
            </div>

            {/* Daily Consistency Trend with Rolling Average */}
            <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 mb-8">
                <h3 className="text-xl font-bold text-slate-900 mb-6">Execution Consistency Trend</h3>
                <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={dailyTrendData}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis dataKey="date" axisLine={false} tickLine={false} style={{ fontSize: '10px' }} />
                            <YAxis axisLine={false} tickLine={false} style={{ fontSize: '10px' }} />
                            <Tooltip
                                contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                            />
                            <Legend iconType="circle" />
                            <Line
                                type="monotone"
                                dataKey="rate"
                                stroke="#e2e8f0"
                                strokeWidth={2}
                                dot={false}
                                name="Daily Rate %"
                            />
                            <Line
                                type="monotone"
                                dataKey="rollingAvg"
                                stroke="#6366f1"
                                strokeWidth={4}
                                dot={false}
                                name="7-Day Rolling Avg"
                            />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Behavioral Deep Dive: Productivity Heatmap */}
            <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 mb-8">
                <div className="flex justify-between items-center mb-6">
                    <div>
                        <h3 className="text-xl font-bold text-slate-900">Productivity Heatmap</h3>
                        <p className="text-sm text-slate-500">Peak performance hours (Day vs Time)</p>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <div className="min-w-[800px]">
                        <div className="flex mb-2">
                            <div className="w-12"></div>
                            {hours.map(h => (
                                <div key={h} className="flex-1 text-[10px] text-slate-400 text-center font-bold">
                                    {h % 4 === 0 ? `${h}:00` : ''}
                                </div>
                            ))}
                        </div>
                        {days.map((day, dIdx) => (
                            <div key={day} className="flex items-center gap-1 mb-1">
                                <div className="w-12 text-xs font-bold text-slate-500">{day}</div>
                                {hours.map(h => (
                                    <div key={h} className="flex-1 h-8">
                                        <HeatmapCell
                                            value={summary.heatmap ? summary.heatmap[dIdx][h] : 0}
                                            max={Math.max(...(summary.heatmap ? summary.heatmap.flat() : [1]))}
                                        />
                                    </div>
                                ))}
                            </div>
                        ))}
                    </div>
                </div>
                <div className="mt-4 flex items-center justify-end gap-2 text-[10px] font-bold text-slate-400">
                    <span>Low Activity</span>
                    <div className="flex gap-1">
                        <div className="w-3 h-3 bg-indigo-50 rounded-sm"></div>
                        <div className="w-3 h-3 bg-indigo-200 rounded-sm"></div>
                        <div className="w-3 h-3 bg-indigo-400 rounded-sm"></div>
                        <div className="w-3 h-3 bg-indigo-600 rounded-sm"></div>
                    </div>
                    <span>Peak Performance</span>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
                {/* Weekly Trend Chart */}
                <div className="lg:col-span-2 bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
                    <h3 className="text-lg font-bold mb-6">Weekly Completion Rate Trend</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <LineChart data={weeklyData}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis dataKey="weekNumber" axisLine={false} tickLine={false} />
                            <YAxis axisLine={false} tickLine={false} />
                            <Tooltip
                                contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                            />
                            <Legend iconType="circle" />
                            <Line
                                type="monotone"
                                dataKey="completionRate"
                                stroke="#6366f1"
                                strokeWidth={4}
                                dot={{ r: 6, fill: '#6366f1', strokeWidth: 2, stroke: '#fff' }}
                                activeDot={{ r: 8 }}
                                name="Completion %"
                            />
                        </LineChart>
                    </ResponsiveContainer>
                </div>

                {/* Goal Allocation */}
                <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
                    <h3 className="text-lg font-bold mb-6">Goal-wise Time Allocation</h3>
                    <div className="h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={goalPieData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={80}
                                    paddingAngle={5}
                                    dataKey="value"
                                >
                                    {goalPieData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>


            {/* Charts Row 2 */}
            <div className="grid grid-cols-1 gap-6 mb-6">
                {/* Weekly Tasks Trend */}
                <div className="bg-white p-6 rounded-xl border border-slate-100">
                    <h3 className="text-lg font-bold mb-4">Tasks Completed Per Week</h3>
                    <ResponsiveContainer width="100%" height={250}>
                        <BarChart data={weeklyData}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="weekNumber" label={{ value: 'Week', position: 'insideBottom', offset: -5 }} />
                            <YAxis />
                            <Tooltip />
                            <Legend />
                            <Bar dataKey="tasksCompleted" fill="#10b981" name="Completed" />
                            <Bar dataKey="tasksPlanned" fill="#94a3b8" name="Planned" />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Calendar Heatmap */}
            <div className="bg-white p-6 rounded-xl border border-slate-100 mb-6">
                <h3 className="text-lg font-bold mb-4">Activity Heatmap</h3>
                <div className="grid grid-cols-7 gap-2">
                    {dailyLogs.map((log, index) => {
                        const date = new Date(log.date);
                        const dayOfMonth = date.getDate();
                        return (
                            <div
                                key={index}
                                className={`aspect-square rounded-lg flex flex-col items-center justify-center text-xs font-semibold ${log.active
                                    ? 'bg-emerald-500 text-white'
                                    : 'bg-slate-100 text-slate-400'
                                    }`}
                                title={`${log.date}: ${log.tasksCompleted || 0} tasks`}
                            >
                                <div>{dayOfMonth}</div>
                                {log.tasksCompleted > 0 && (
                                    <div className="text-[10px]">{log.tasksCompleted}</div>
                                )}
                            </div>
                        );
                    })}
                </div>
                <div className="flex items-center gap-4 mt-4 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                        <div className="w-4 h-4 rounded bg-emerald-500"></div>
                        <span>Active Day</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-4 h-4 rounded bg-slate-100"></div>
                        <span>Idle Day</span>
                    </div>
                </div>
            </div>

            {/* Goal Performance Table */}
            {goalAllocation.length > 0 && (
                <div className="bg-white p-6 rounded-xl border border-slate-100 mb-6">
                    <h3 className="text-lg font-bold mb-4">Goal Performance</h3>
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="border-b border-slate-200">
                                    <th className="text-left py-3 px-4 font-semibold text-slate-700">Goal</th>
                                    <th className="text-left py-3 px-4 font-semibold text-slate-700">Category</th>
                                    <th className="text-center py-3 px-4 font-semibold text-slate-700">Time Spent (hours)</th>
                                    <th className="text-center py-3 px-4 font-semibold text-slate-700">Tasks Completed</th>
                                </tr>
                            </thead>
                            <tbody>
                                {goalAllocation.map((goal, index) => (
                                    <tr key={index} className="border-b border-slate-100 hover:bg-slate-50">
                                        <td className="py-3 px-4 font-medium text-slate-900">{goal.name}</td>
                                        <td className="py-3 px-4">
                                            <span className="px-2 py-1 bg-indigo-100 text-indigo-600 rounded text-xs font-semibold">
                                                {goal.category}
                                            </span>
                                        </td>
                                        <td className="py-3 px-4 text-center text-slate-600">
                                            {(goal.timeSpent / 60).toFixed(1)}h
                                        </td>
                                        <td className="py-3 px-4 text-center text-slate-600">
                                            {goal.tasksCompleted}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Behavioral Insights */}
            <div className="bg-gradient-to-r from-purple-50 to-pink-50 p-6 rounded-xl border border-purple-100">
                <h3 className="text-lg font-bold mb-4 text-purple-900">Behavioral Insights</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div className="bg-white p-4 rounded-lg">
                        <div className="font-semibold text-purple-700 mb-2">Consistency Pattern</div>
                        <div className="text-slate-700">
                            {summary.monthlyConsistency >= 80
                                ? '🔥 Exceptional consistency! You\'re building strong habits.'
                                : summary.monthlyConsistency >= 60
                                    ? '👍 Good consistency. Try to reduce idle days.'
                                    : '⚡ Inconsistent pattern detected. Focus on daily execution.'}
                        </div>
                    </div>
                    <div className="bg-white p-4 rounded-lg">
                        <div className="font-semibold text-purple-700 mb-2">Completion Trend</div>
                        <div className="text-slate-700">
                            {weeklyData.length > 1 && weeklyData[weeklyData.length - 1].completionRate > weeklyData[0].completionRate
                                ? '📈 Improving! Your completion rate is trending upward.'
                                : weeklyData.length > 1 && weeklyData[weeklyData.length - 1].completionRate < weeklyData[0].completionRate
                                    ? '📉 Declining trend. Review your planning approach.'
                                    : '➡️ Stable performance across the month.'}
                        </div>
                    </div>
                    <div className="bg-white p-4 rounded-lg">
                        <div className="font-semibold text-purple-700 mb-2">Goal Focus</div>
                        <div className="text-slate-700">
                            {goalAllocation.length > 0
                                ? `Primary focus: ${goalAllocation[0].name} (${((goalAllocation[0].timeSpent / goalAllocation.reduce((sum, g) => sum + g.timeSpent, 0)) * 100).toFixed(0)}% of time)`
                                : 'No goal data available'}
                        </div>
                    </div>
                    <div className="bg-white p-4 rounded-lg">
                        <div className="font-semibold text-purple-700 mb-2">Recommendation</div>
                        <div className="text-slate-700">
                            {summary.completionRate < 60
                                ? '💡 Reduce planned tasks per day. Quality over quantity.'
                                : summary.monthlyConsistency < 70
                                    ? '💡 Focus on showing up daily, even for small tasks.'
                                    : '💡 Maintain this momentum! Consider stretching your goals.'}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MonthlyReport;
