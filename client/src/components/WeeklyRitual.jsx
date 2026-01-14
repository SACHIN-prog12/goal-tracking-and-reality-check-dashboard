import React, { useState, useEffect } from 'react';
import { format, startOfWeek, endOfWeek, subWeeks } from 'date-fns';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';

const WeeklyRitual = ({ onComplete }) => {
    const [step, setStep] = useState(1);
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [reflections, setReflections] = useState({
        wins: '',
        challenges: '',
        lessons: '',
        nextWeekFocus: ''
    });

    useEffect(() => {
        fetchWeeklyStats();
    }, []);

    const fetchWeeklyStats = async () => {
        const now = new Date();
        const weekNum = getWeekNumber(now);
        const year = now.getFullYear();

        try {
            const res = await fetch(`http://localhost:5000/api/reports/weekly/${weekNum}/${year}`);
            const data = await res.json();
            setStats(data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    function getWeekNumber(date) {
        const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
        const dayNum = d.getUTCDay() || 7;
        d.setUTCDate(d.getUTCDate() + 4 - dayNum);
        const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
        return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
    }

    const handleChange = (e) => {
        setReflections({ ...reflections, [e.target.name]: e.target.value });
    };

    const handleSave = async () => {
        const now = new Date();
        const payload = {
            weekNumber: getWeekNumber(now),
            year: now.getFullYear(),
            plannedTasks: stats.summary.tasksPlanned,
            completedTasks: stats.summary.tasksCompleted,
            onTimeRate: stats.summary.onTimeRate,
            consistencyScore: stats.summary.consistencyScore,
            overallScore: stats.summary.completionRate,
            reflections: {
                wins: reflections.wins.split('\n').filter(s => s.trim()),
                challenges: reflections.challenges.split('\n').filter(s => s.trim()),
                lessons: reflections.lessons.split('\n').filter(s => s.trim()),
                nextWeekFocus: reflections.nextWeekFocus
            },
            reviewNote: `Completed on ${format(now, 'PPP')}`
        };

        try {
            const res = await fetch('http://localhost:5000/api/weekly-snapshots', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            if (res.ok) {
                alert('Weekly Ritual Complete! Focus set for next week.');
                if (onComplete) onComplete();
            }
        } catch (err) {
            console.error(err);
        }
    };

    if (loading) return <div className="p-8 text-center text-slate-500">Preparing your weekly review...</div>;

    return (
        <div className="max-w-4xl mx-auto p-6">
            <div className="bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-100">
                {/* Header */}
                <div className="bg-slate-900 p-8 text-white">
                    <div className="flex justify-between items-center mb-2">
                        <span className="text-indigo-400 font-bold uppercase tracking-widest text-xs">Phase 5: Performance Review</span>
                        <span className="text-slate-400 text-sm">Step {step} of 4</span>
                    </div>
                    <h2 className="text-3xl font-black">Weekly Ritual</h2>
                    <p className="text-slate-400 mt-2">Reflect on the past week to master the next one.</p>
                </div>

                {/* Progress Bar */}
                <div className="h-1 w-full bg-slate-100">
                    <div
                        className="h-full bg-indigo-600 transition-all duration-500"
                        style={{ width: `${(step / 4) * 100}%` }}
                    />
                </div>

                <div className="p-8">
                    {/* Step 1: Data Review */}
                    {step === 1 && (
                        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                            <h3 className="text-xl font-bold text-slate-900">The Hard Truth: Your Stats</h3>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 text-center">
                                    <div className="text-sm text-slate-500">Completion</div>
                                    <div className="text-2xl font-black text-indigo-600">{stats.summary.completionRate}%</div>
                                </div>
                                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 text-center">
                                    <div className="text-sm text-slate-500">On-Time</div>
                                    <div className="text-2xl font-black text-emerald-600">{stats.summary.onTimeRate}%</div>
                                </div>
                                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 text-center">
                                    <div className="text-sm text-slate-500">Consistency</div>
                                    <div className="text-2xl font-black text-amber-600">{stats.summary.consistencyScore}%</div>
                                </div>
                                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 text-center">
                                    <div className="text-sm text-slate-500">Hours</div>
                                    <div className="text-2xl font-black text-rose-600">{stats.summary.actualHours}h</div>
                                </div>
                            </div>
                            <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                                <h4 className="text-sm font-bold text-slate-600 mb-4 uppercase tracking-wider">Weekly Output Trend</h4>
                                <ResponsiveContainer width="100%" height={200}>
                                    <BarChart data={stats.dailyLogs.map(l => ({
                                        day: format(new Date(l.date), 'EEE'),
                                        tasks: l.tasksCompleted
                                    }))}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                                        <XAxis dataKey="day" axisLine={false} tickLine={false} />
                                        <YAxis axisLine={false} tickLine={false} />
                                        <Tooltip
                                            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                                        />
                                        <Bar dataKey="tasks" fill="#6366f1" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    )}

                    {/* Step 2: Reflection */}
                    {step === 2 && (
                        <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
                            <h3 className="text-xl font-bold text-slate-900">Wins & Challenges</h3>
                            <div>
                                <label className="block text-sm font-bold text-slate-700 mb-2">What were your major wins this week?</label>
                                <textarea
                                    name="wins"
                                    value={reflections.wins}
                                    onChange={handleChange}
                                    className="w-full p-4 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:outline-none h-32"
                                    placeholder="One per line..."
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-slate-700 mb-2">What were your biggest challenges?</label>
                                <textarea
                                    name="challenges"
                                    value={reflections.challenges}
                                    onChange={handleChange}
                                    className="w-full p-4 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:outline-none h-32"
                                    placeholder="Be honest about what held you back..."
                                />
                            </div>
                        </div>
                    )}

                    {/* Step 3: Lessons */}
                    {step === 3 && (
                        <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
                            <h3 className="text-xl font-bold text-slate-900">Lessons Learned</h3>
                            <div>
                                <label className="block text-sm font-bold text-slate-700 mb-2">What will you do differently next week?</label>
                                <textarea
                                    name="lessons"
                                    value={reflections.lessons}
                                    onChange={handleChange}
                                    className="w-full p-4 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:outline-none h-32"
                                    placeholder="Turn challenges into protocols..."
                                />
                            </div>
                            <div className="bg-amber-50 p-6 rounded-2xl border border-amber-100">
                                <h4 className="text-amber-800 font-bold mb-2 flex items-center gap-2">
                                    <span>💡</span> Insight Generator
                                </h4>
                                <p className="text-amber-700 text-sm">
                                    {stats.summary.completionRate < 70
                                        ? "Your completion rate was low. Consider reducing your 'Intent' (scheduled tasks) by 20% next week to build momentum."
                                        : "Great execution! Consider taking on more complex goals or tightening your 'Planned vs Actual' drift."}
                                </p>
                            </div>
                        </div>
                    )}

                    {/* Step 4: Next Week Focus */}
                    {step === 4 && (
                        <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
                            <h3 className="text-xl font-bold text-slate-900">Set Your North Star</h3>
                            <div>
                                <label className="block text-sm font-bold text-slate-700 mb-2">Main Focus for Next Week</label>
                                <input
                                    type="text"
                                    name="nextWeekFocus"
                                    value={reflections.nextWeekFocus}
                                    onChange={handleChange}
                                    className="w-full p-4 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:outline-none text-xl font-bold"
                                    placeholder="e.g. Launching the Beta Program"
                                />
                            </div>
                            <div className="p-8 border-2 border-dashed border-slate-200 rounded-3xl text-center">
                                <p className="text-slate-500 italic">"Efficiency is doing things right; effectiveness is doing the right things."</p>
                            </div>
                        </div>
                    )}

                    {/* Navigation */}
                    <div className="flex justify-between mt-12 pt-6 border-t border-slate-100">
                        <button
                            onClick={() => setStep(s => Math.max(1, s - 1))}
                            className={`px-6 py-2 rounded-xl font-bold transition-all ${step === 1 ? 'invisible' : 'text-slate-500 hover:bg-slate-100'}`}
                        >
                            Back
                        </button>
                        {step < 4 ? (
                            <button
                                onClick={() => setStep(s => s + 1)}
                                className="px-8 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-lg shadow-indigo-200 transition-all hover:-translate-y-1"
                            >
                                Continue
                            </button>
                        ) : (
                            <button
                                onClick={handleSave}
                                className="px-10 py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-2xl shadow-xl shadow-emerald-200 transition-all hover:-translate-y-1 transform"
                            >
                                Complete Ritual
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default WeeklyRitual;
