import React, { useEffect, useState } from 'react';

const GoalList = () => {
    const [goals, setGoals] = useState([]);

    const fetchGoals = () => {
        fetch('http://localhost:5000/api/goals')
            .then(res => res.json())
            .then(data => setGoals(data))
            .catch(console.error);
    };

    useEffect(() => {
        fetchGoals();
        // Optional: Listen for updates if we add a context or event bus later
    }, []);

    return (
        <div className="space-y-4">
            {goals.map(goal => (
                <div key={goal._id} className="bg-white p-4 rounded-xl border border-slate-100 flex justify-between items-center">
                    <div>
                        <h4 className="font-bold text-slate-900">{goal.name}</h4>
                        <div className="flex items-center gap-2 mt-1">
                            <span className="text-xs font-semibold px-2 py-0.5 bg-slate-100 text-slate-600 rounded">{goal.category}</span>
                            <span className={`text-xs font-semibold px-2 py-0.5 rounded ${goal.priority === 'High' ? 'bg-rose-100 text-rose-600' :
                                    goal.priority === 'Medium' ? 'bg-amber-100 text-amber-600' :
                                        'bg-slate-100 text-slate-500'
                                }`}>{goal.priority}</span>
                            <span className="text-xs text-slate-400">{new Date(goal.endDate).toLocaleDateString()}</span>
                        </div>
                    </div>
                    <div className={`px-3 py-1 rounded-full text-xs font-bold 
                        ${goal.status === 'Ahead' ? 'bg-emerald-100 text-emerald-600' :
                            goal.status === 'Behind' ? 'bg-rose-100 text-rose-600' :
                                'bg-amber-100 text-amber-600'}`}>
                        {goal.status}
                    </div>
                </div>
            ))}
            {goals.length === 0 && (
                <p className="text-slate-400 text-center py-4">No goals yet. Create one to get started!</p>
            )}
        </div>
    );
};

export default GoalList;
