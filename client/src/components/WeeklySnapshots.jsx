import React, { useEffect, useState } from 'react';

const WeeklySnapshots = () => {
    const [snapshots, setSnapshots] = useState([]);

    useEffect(() => {
        fetch('http://localhost:5000/api/weekly-snapshots')
            .then(res => res.json())
            .then(data => setSnapshots(data))
            .catch(console.error);
    }, []);

    return (
        <div className="max-w-6xl mx-auto p-6">
            <h2 className="text-3xl font-bold mb-6 text-slate-900">Weekly History</h2>

            {snapshots.length === 0 ? (
                <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 text-center text-slate-400">
                    No weekly snapshots yet. Generate your first one in the Weekly Review tab!
                </div>
            ) : (
                <div className="space-y-4">
                    {snapshots.map((snapshot) => (
                        <div key={snapshot._id} className="bg-white p-6 rounded-xl border border-slate-100">
                            <div className="flex justify-between items-start mb-4">
                                <div>
                                    <h3 className="text-lg font-bold text-slate-900">
                                        Week {snapshot.weekNumber}, {snapshot.year}
                                    </h3>
                                    <p className="text-sm text-slate-500">
                                        {new Date(snapshot.createdAt).toLocaleDateString()}
                                    </p>
                                </div>
                                <div className="text-right">
                                    <div className="text-2xl font-black text-indigo-600">{snapshot.overallScore}%</div>
                                    <div className="text-xs text-slate-500">Overall Score</div>
                                </div>
                            </div>

                            <div className="grid grid-cols-3 gap-4 mb-4">
                                <div className="text-center">
                                    <div className="text-xl font-bold text-slate-900">{snapshot.tasksCompleted}/{snapshot.tasksPlanned}</div>
                                    <div className="text-xs text-slate-500">Tasks</div>
                                </div>
                                <div className="text-center">
                                    <div className="text-xl font-bold text-slate-900">{snapshot.consistencyScore}%</div>
                                    <div className="text-xs text-slate-500">Consistency</div>
                                </div>
                                <div className="text-center">
                                    <div className={`text-xl font-bold ${snapshot.overallScore >= 70 ? 'text-emerald-600' :
                                            snapshot.overallScore >= 40 ? 'text-amber-600' :
                                                'text-rose-600'
                                        }`}>
                                        {snapshot.overallScore >= 70 ? '✓' : snapshot.overallScore >= 40 ? '~' : '✗'}
                                    </div>
                                    <div className="text-xs text-slate-500">Status</div>
                                </div>
                            </div>

                            {snapshot.reviewNote && (
                                <div className="bg-slate-50 p-4 rounded-lg border-l-4 border-rose-500">
                                    <p className="text-sm font-semibold text-slate-700 mb-1">"This week failed because..."</p>
                                    <p className="text-slate-600 italic">{snapshot.reviewNote}</p>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default WeeklySnapshots;
