import React, { useEffect, useState } from 'react';
import { format } from 'date-fns';

const TaskList = ({ onTaskCompleted }) => {
    const [tasks, setTasks] = useState([]);
    const [groupedTasks, setGroupedTasks] = useState({});

    const fetchTasks = () => {
        fetch('http://localhost:5000/api/tasks')
            .then(res => res.json())
            .then(data => {
                setTasks(data);
                groupTasksByDate(data);
            })
            .catch(console.error);
    };

    const groupTasksByDate = (tasks) => {
        const grouped = {};
        tasks.forEach(task => {
            if (task.plannedStartTime) {
                const date = format(new Date(task.plannedStartTime), 'yyyy-MM-dd');
                if (!grouped[date]) {
                    grouped[date] = [];
                }
                grouped[date].push(task);
            }
        });
        setGroupedTasks(grouped);
    };

    useEffect(() => {
        fetchTasks();
        // Refresh every 30 seconds to check for missed tasks
        const interval = setInterval(fetchTasks, 30000);
        return () => clearInterval(interval);
    }, []);

    const handleStart = async (taskId) => {
        try {
            const res = await fetch(`http://localhost:5000/api/tasks/${taskId}/start`, {
                method: 'PATCH'
            });
            if (res.ok) {
                fetchTasks();
                if (onTaskCompleted) onTaskCompleted();
            }
        } catch (err) {
            console.error(err);
        }
    };

    const handleFinish = async (taskId) => {
        try {
            const res = await fetch(`http://localhost:5000/api/tasks/${taskId}/finish`, {
                method: 'PATCH'
            });
            if (res.ok) {
                fetchTasks();
                if (onTaskCompleted) onTaskCompleted();
            }
        } catch (err) {
            console.error(err);
        }
    };

    const handleSkip = async (taskId) => {
        try {
            const res = await fetch(`http://localhost:5000/api/tasks/${taskId}/skip`, {
                method: 'PATCH'
            });
            if (res.ok) {
                fetchTasks();
                if (onTaskCompleted) onTaskCompleted();
            }
        } catch (err) {
            console.error(err);
        }
    };

    const getComparisonBadge = (task) => {
        if (!task.actualStartTime) return null;

        const now = new Date();
        const plannedEnd = new Date(task.plannedEndTime);

        if (task.status === 'Active') {
            // Check if running over
            if (now > plannedEnd) {
                const overMinutes = Math.round((now - plannedEnd) / (1000 * 60));
                return (
                    <span className="text-xs font-semibold text-rose-600 bg-rose-50 px-2 py-1 rounded">
                        Running {overMinutes} min over
                    </span>
                );
            }
        }

        if (task.comparisonStatus === 'On time') {
            return <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-1 rounded">On track ✓</span>;
        } else if (task.comparisonStatus === 'Late start') {
            return <span className="text-xs font-semibold text-amber-600 bg-amber-50 px-2 py-1 rounded">Started {task.startTimeDiff} min late</span>;
        } else if (task.comparisonStatus === 'Overran') {
            return <span className="text-xs font-semibold text-rose-600 bg-rose-50 px-2 py-1 rounded">Overran by {task.durationDiff} min</span>;
        }

        return null;
    };

    const formatTime = (dateStr) => {
        return format(new Date(dateStr), 'h:mm a');
    };

    return (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
            <h3 className="text-xl font-bold mb-4">Scheduled Tasks</h3>

            {Object.keys(groupedTasks).length === 0 ? (
                <p className="text-slate-400 text-center py-4">No tasks scheduled. Create one to get started!</p>
            ) : (
                <div className="space-y-6">
                    {Object.entries(groupedTasks).sort().map(([date, dateTasks]) => (
                        <div key={date}>
                            <h4 className="text-sm font-bold text-slate-600 mb-3 uppercase tracking-wide">
                                {format(new Date(date), 'EEEE, MMMM d, yyyy')}
                            </h4>
                            <div className="space-y-3">
                                {dateTasks.map(task => (
                                    <div
                                        key={task._id}
                                        className={`p-4 rounded-xl border flex justify-between items-start ${task.status === 'Done' ? 'bg-emerald-50 border-emerald-200' :
                                                task.status === 'Active' ? 'bg-blue-50 border-blue-200' :
                                                    task.status === 'Missed' ? 'bg-rose-50 border-rose-200' :
                                                        task.status === 'Skipped' ? 'bg-slate-50 border-slate-200' :
                                                            'bg-white border-slate-200'
                                            }`}
                                    >
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2 mb-1">
                                                <h4 className={`font-bold ${task.status === 'Done' || task.status === 'Skipped'
                                                        ? 'line-through text-slate-400'
                                                        : 'text-slate-900'
                                                    }`}>
                                                    {task.name}
                                                </h4>
                                                {task.isRecurring && (
                                                    <span className="text-xs bg-purple-100 text-purple-600 px-2 py-0.5 rounded font-semibold">
                                                        Recurring
                                                    </span>
                                                )}
                                            </div>

                                            <div className="flex items-center gap-3 text-xs text-slate-600 mb-2">
                                                {task.linkedGoal && (
                                                    <span className="px-2 py-0.5 bg-indigo-100 text-indigo-600 rounded font-semibold">
                                                        {task.linkedGoal.name}
                                                    </span>
                                                )}
                                                <span className="font-medium">
                                                    {formatTime(task.plannedStartTime)} - {formatTime(task.plannedEndTime)}
                                                </span>
                                                <span className="text-slate-400">
                                                    ({task.plannedDuration} min)
                                                </span>
                                            </div>

                                            {getComparisonBadge(task)}

                                            {task.status === 'Done' && task.actualDuration && (
                                                <div className="text-xs text-slate-500 mt-1">
                                                    Actual time: {task.actualDuration} min
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex items-center gap-2 ml-4">
                                            <span className={`px-2 py-1 rounded text-xs font-bold ${task.status === 'Done' ? 'bg-emerald-100 text-emerald-600' :
                                                    task.status === 'Active' ? 'bg-blue-100 text-blue-600' :
                                                        task.status === 'Missed' ? 'bg-rose-100 text-rose-600' :
                                                            task.status === 'Skipped' ? 'bg-slate-100 text-slate-600' :
                                                                'bg-amber-100 text-amber-600'
                                                }`}>
                                                {task.status}
                                            </span>

                                            {task.status === 'Pending' && (
                                                <>
                                                    <button
                                                        onClick={() => handleStart(task._id)}
                                                        className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded transition-colors"
                                                    >
                                                        Start
                                                    </button>
                                                    <button
                                                        onClick={() => handleSkip(task._id)}
                                                        className="px-3 py-1 bg-slate-400 hover:bg-slate-500 text-white text-xs font-bold rounded transition-colors"
                                                    >
                                                        Skip
                                                    </button>
                                                </>
                                            )}

                                            {task.status === 'Active' && (
                                                <button
                                                    onClick={() => handleFinish(task._id)}
                                                    className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded transition-colors animate-pulse"
                                                >
                                                    Finish
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default TaskList;
