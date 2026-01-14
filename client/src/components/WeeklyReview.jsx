import React, { useState, useEffect } from 'react';

const WeeklyReview = () => {
    const [currentWeek, setCurrentWeek] = useState(null);
    const [reviewNote, setReviewNote] = useState('');
    const [loading, setLoading] = useState(false);

    // Get current ISO week number
    const getCurrentWeek = () => {
        const now = new Date();
        const start = new Date(now.getFullYear(), 0, 1);
        const diff = now - start;
        const oneWeek = 1000 * 60 * 60 * 24 * 7;
        return Math.ceil(diff / oneWeek);
    };

    const generateSnapshot = async () => {
        setLoading(true);
        try {
            const weekNumber = getCurrentWeek();
            const year = new Date().getFullYear();

            const res = await fetch('http://localhost:5000/api/weekly-snapshots', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ weekNumber, year })
            });

            if (res.ok) {
                const snapshot = await res.json();
                setCurrentWeek(snapshot);
            } else {
                const error = await res.json();
                alert(error.error);
            }
        } catch (err) {
            console.error(err);
        }
        setLoading(false);
    };

    const saveReview = async () => {
        if (!currentWeek || !reviewNote.trim()) return;

        try {
            const res = await fetch(`http://localhost:5000/api/weekly-snapshots/${currentWeek._id}/review`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ reviewNote })
            });

            if (res.ok) {
                alert('Review saved!');
                setReviewNote('');
            }
        } catch (err) {
            console.error(err);
        }
    };

    useEffect(() => {
        // Fetch current week's snapshot if it exists
        const fetchCurrentWeek = async () => {
            const weekNumber = getCurrentWeek();
            const year = new Date().getFullYear();

            try {
                const res = await fetch('http://localhost:5000/api/weekly-snapshots');
                const snapshots = await res.json();
                const current = snapshots.find(s => s.weekNumber === weekNumber && s.year === year);
                if (current) {
                    setCurrentWeek(current);
                    setReviewNote(current.reviewNote || '');
                }
            } catch (err) {
                console.error(err);
            }
        };

        fetchCurrentWeek();
    }, []);

    return (
        <div className="max-w-4xl mx-auto p-6">
            <h2 className="text-3xl font-bold mb-6 text-slate-900">Weekly Review</h2>

            {!currentWeek ? (
                <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 text-center">
                    <p className="text-slate-600 mb-4">No snapshot for this week yet.</p>
                    <button
                        onClick={generateSnapshot}
                        disabled={loading}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-6 rounded-lg transition-colors disabled:opacity-50"
                    >
                        {loading ? 'Generating...' : 'Generate This Week\'s Snapshot'}
                    </button>
                </div>
            ) : (
                <div className="space-y-6">
                    {/* Stats Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div className="bg-white p-6 rounded-xl border border-slate-100 text-center">
                            <div className="text-3xl font-black text-indigo-600">{currentWeek.tasksPlanned}</div>
                            <div className="text-sm text-slate-500 mt-1">Tasks Planned</div>
                        </div>
                        <div className="bg-white p-6 rounded-xl border border-slate-100 text-center">
                            <div className="text-3xl font-black text-emerald-600">{currentWeek.tasksCompleted}</div>
                            <div className="text-sm text-slate-500 mt-1">Tasks Completed</div>
                        </div>
                        <div className="bg-white p-6 rounded-xl border border-slate-100 text-center">
                            <div className="text-3xl font-black text-amber-600">{currentWeek.consistencyScore}%</div>
                            <div className="text-sm text-slate-500 mt-1">Consistency</div>
                        </div>
                        <div className="bg-white p-6 rounded-xl border border-slate-100 text-center">
                            <div className="text-3xl font-black text-rose-600">{currentWeek.overallScore}%</div>
                            <div className="text-sm text-slate-500 mt-1">Overall Score</div>
                        </div>
                    </div>

                    {/* Weekly Review Ritual */}
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                        <h3 className="text-xl font-bold mb-4 text-slate-900">Weekly Review Ritual</h3>
                        <p className="text-slate-600 mb-4 italic">"This week failed because..."</p>
                        <textarea
                            value={reviewNote}
                            onChange={(e) => setReviewNote(e.target.value)}
                            className="w-full px-4 py-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 min-h-[120px]"
                            placeholder="Be honest. What went wrong this week?"
                        />
                        <button
                            onClick={saveReview}
                            className="mt-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-6 rounded-lg transition-colors"
                        >
                            Save Review
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default WeeklyReview;
