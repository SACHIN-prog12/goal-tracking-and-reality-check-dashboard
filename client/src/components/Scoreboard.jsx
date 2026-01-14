import React, { useEffect, useState } from 'react';

const Scoreboard = () => {
    const [data, setData] = useState({
        overallScore: 0,
        streak: 0,
        worstGoal: null,
        overdueTasks: 0,
        tasksDoneToday: 0,
        tasksPlannedToday: 0,
        nextTask: null,
        currentTask: null,
        todayLog: null
    });

    const fetchScoreboard = () => {
        fetch('http://localhost:5000/api/scoreboard')
            .then(res => res.json())
            .then(setData)
            .catch(console.error);
    };

    useEffect(() => {
        fetchScoreboard();
        const interval = setInterval(fetchScoreboard, 30000); // Update every 30s
        return () => clearInterval(interval);
    }, []);

    const handleStartTask = async (taskId) => {
        try {
            await fetch(`http://localhost:5000/api/tasks/${taskId}/start`, { method: 'PATCH' });
            fetchScoreboard();
        } catch (err) {
            console.error(err);
        }
    };

    const handleFinishTask = async (taskId) => {
        try {
            await fetch(`http://localhost:5000/api/tasks/${taskId}/finish`, { method: 'PATCH' });
            fetchScoreboard();
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <div className="p-6 bg-slate-50 font-sans text-slate-900">
            <header className="mb-8 flex justify-between items-end">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900">Performance Dashboard</h1>
                    <p className="text-slate-500">Intent vs Reality • Layer 3: Comparison</p>
                </div>
                <div className="text-right">
                    <div className="text-sm font-bold text-indigo-600 uppercase tracking-wider">Consistency Streak</div>
                    <div className="text-3xl font-black">{data.streak} 🔥</div>
                </div>
            </header>

            {/* Main Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">

                {/* Card 1: Daily Completion Rate */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-center justify-center min-h-[160px]">
                    <div className="text-5xl font-black text-indigo-600 mb-2">{data.overallScore}%</div>
                    <span className="text-slate-500 font-medium text-center">Daily Completion Rate</span>
                </div>

                {/* Card 2: On-Time Performance */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-center justify-center min-h-[160px]">
                    <div className="text-5xl font-black text-emerald-500 mb-2">
                        {data.todayLog ? data.todayLog.onTimeRate : 0}%
                    </div>
                    <span className="text-slate-500 font-medium text-center">On-Time Execution</span>
                </div>

                {/* Card 3: Tasks Done */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-center justify-center min-h-[160px]">
                    <div className="text-5xl font-black text-amber-500 mb-2">{data.tasksDoneToday}/{data.tasksPlannedToday}</div>
                    <span className="text-slate-500 font-medium text-center">Tasks Done Today</span>
                </div>

                {/* Card 4: Overdue Alert */}
                <div className={`p-6 rounded-2xl shadow-sm flex flex-col justify-between min-h-[160px] text-white transition-all ${data.overdueTasks > 0 ? 'bg-rose-500 scale-[1.02]' : 'bg-slate-800 opacity-90'}`}>
                    <div>
                        <h3 className="text-sm font-bold uppercase tracking-wider mb-1">{data.overdueTasks > 0 ? 'Urgent: Overdue' : 'All Clear'}</h3>
                        <div className="text-5xl font-black">{data.overdueTasks}</div>
                    </div>
                    <div className="flex items-center gap-2 mt-4 bg-white/20 p-2 rounded-lg backdrop-blur-sm text-xs">
                        <span className="font-bold">{data.overdueTasks > 0 ? 'Needs immediate attention' : 'Planning is matched by action'}</span>
                    </div>
                </div>

                {/* Layer 2: Real-time Execution Tracker */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 col-span-1 md:col-span-2 lg:col-span-3 min-h-[220px]">
                    <div className="flex justify-between items-center mb-6">
                        <h3 className="text-xl font-bold">Execution Layer</h3>
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Real-time Reality Input</span>
                    </div>

                    {data.currentTask ? (
                        <div className="bg-blue-50 border border-blue-100 p-6 rounded-2xl flex flex-col md:flex-row justify-between items-center gap-6">
                            <div className="flex-1">
                                <div className="text-xs font-bold text-blue-600 uppercase mb-1">Current Active Task</div>
                                <h4 className="text-2xl font-black text-slate-900">{data.currentTask.name}</h4>
                                <div className="text-sm text-slate-600 mt-1">Goal: {data.currentTask.linkedGoal?.name}</div>
                            </div>
                            <div className="flex flex-col items-center">
                                <button
                                    onClick={() => handleFinishTask(data.currentTask._id)}
                                    className="px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-xl transition-all shadow-lg hover:shadow-blue-200 transform hover:-translate-y-1"
                                >
                                    Finish Now
                                </button>
                                <span className="text-xs text-blue-500 font-bold mt-2 animate-pulse">TIMER ACTIVE</span>
                            </div>
                        </div>
                    ) : data.nextTask ? (
                        <div className="bg-slate-50 border border-slate-200 p-6 rounded-2xl flex flex-col md:flex-row justify-between items-center gap-6">
                            <div className="flex-1">
                                <div className="text-xs font-bold text-slate-500 uppercase mb-1">Next Scheduled Task</div>
                                <h4 className="text-2xl font-black text-slate-900">{data.nextTask.name}</h4>
                                <div className="text-sm text-slate-600 mt-1">
                                    Planned: {new Date(data.nextTask.plannedStartTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </div>
                            </div>
                            <button
                                onClick={() => handleStartTask(data.nextTask._id)}
                                className="px-8 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-xl transition-all shadow-lg hover:shadow-indigo-200 transform hover:-translate-y-1"
                            >
                                Start Task
                            </button>
                        </div>
                    ) : (
                        <div className="bg-slate-50 p-12 rounded-2xl border border-dashed border-slate-200 text-center">
                            <p className="text-slate-400 font-medium italic">No active or upcoming tasks for today.</p>
                            <button className="mt-4 text-indigo-600 font-bold text-sm hover:underline">+ Schedule Tomorrow</button>
                        </div>
                    )}
                </div>

                {/* Score Summary */}
                <div className="bg-indigo-600 p-6 rounded-2xl shadow-xl flex flex-col justify-center items-center text-white text-center">
                    <span className="text-sm font-bold opacity-80 uppercase mb-2">Daily Consistency</span>
                    <div className="text-6xl font-black mb-2">{data.overallScore}%</div>
                    <div className="w-full bg-white/20 h-2 rounded-full overflow-hidden">
                        <div className="bg-white h-full" style={{ width: `${data.overallScore}%` }}></div>
                    </div>
                </div>

            </div>

        </div>
    );
};

export default Scoreboard;
