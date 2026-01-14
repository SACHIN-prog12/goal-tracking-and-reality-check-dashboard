import React, { useState, useEffect } from 'react';

const RecurringTaskManager = () => {
    const [goals, setGoals] = useState([]);
    const [recurringTasks, setRecurringTasks] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        linkedGoal: '',
        estimatedTime: '',
        plannedStartTime: '',
        plannedEndTime: '',
        activeDays: []
    });

    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    useEffect(() => {
        fetchGoals();
        fetchRecurringTasks();
    }, []);

    const fetchGoals = () => {
        fetch('http://localhost:5000/api/goals')
            .then(res => res.json())
            .then(data => setGoals(data))
            .catch(console.error);
    };

    const fetchRecurringTasks = () => {
        fetch('http://localhost:5000/api/recurring-tasks')
            .then(res => res.json())
            .then(data => setRecurringTasks(data))
            .catch(console.error);
    };

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const toggleDay = (dayIndex) => {
        const newActiveDays = formData.activeDays.includes(dayIndex)
            ? formData.activeDays.filter(d => d !== dayIndex)
            : [...formData.activeDays, dayIndex];
        setFormData({ ...formData, activeDays: newActiveDays });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (formData.activeDays.length === 0) {
            alert('Please select at least one day!');
            return;
        }

        try {
            const res = await fetch('http://localhost:5000/api/recurring-tasks', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...formData,
                    estimatedTime: parseInt(formData.estimatedTime)
                })
            });

            if (res.ok) {
                fetchRecurringTasks();
                setShowForm(false);
                setFormData({
                    name: '',
                    linkedGoal: '',
                    estimatedTime: '',
                    plannedStartTime: '',
                    plannedEndTime: '',
                    activeDays: []
                });
            }
        } catch (err) {
            console.error(err);
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('Delete this recurring task?')) return;

        try {
            await fetch(`http://localhost:5000/api/recurring-tasks/${id}`, {
                method: 'DELETE'
            });
            fetchRecurringTasks();
        } catch (err) {
            console.error(err);
        }
    };

    const toggleActive = async (task) => {
        try {
            await fetch(`http://localhost:5000/api/recurring-tasks/${task._id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ isActive: !task.isActive })
            });
            fetchRecurringTasks();
        } catch (err) {
            console.error(err);
        }
    };

    const generateInstances = async () => {
        const today = new Date();
        const nextWeek = new Date(today);
        nextWeek.setDate(nextWeek.getDate() + 7);

        try {
            const res = await fetch('http://localhost:5000/api/recurring-tasks/generate-instances', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    startDate: today.toISOString(),
                    endDate: nextWeek.toISOString()
                })
            });

            const data = await res.json();
            alert(data.message);
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <div className="max-w-6xl mx-auto p-6">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-3xl font-bold text-slate-900">Daily Recurring Tasks</h2>
                <div className="flex gap-2">
                    <button
                        onClick={generateInstances}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg transition-colors"
                    >
                        Generate Next Week
                    </button>
                    <button
                        onClick={() => setShowForm(!showForm)}
                        className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg transition-colors"
                    >
                        {showForm ? 'Cancel' : '+ New Recurring Task'}
                    </button>
                </div>
            </div>

            {showForm && (
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 mb-6">
                    <h3 className="text-xl font-bold mb-4">Create Recurring Task</h3>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Task Name</label>
                            <input
                                type="text"
                                name="name"
                                value={formData.name}
                                onChange={handleChange}
                                className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                placeholder="e.g. Morning Gym"
                                required
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Linked Goal</label>
                                <select
                                    name="linkedGoal"
                                    value={formData.linkedGoal}
                                    onChange={handleChange}
                                    className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    required
                                >
                                    <option value="">Select a goal...</option>
                                    {goals.map(goal => (
                                        <option key={goal._id} value={goal._id}>
                                            {goal.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Duration (min)</label>
                                <input
                                    type="number"
                                    name="estimatedTime"
                                    value={formData.estimatedTime}
                                    onChange={handleChange}
                                    className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    placeholder="60"
                                    required
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Start Time</label>
                                <input
                                    type="time"
                                    name="plannedStartTime"
                                    value={formData.plannedStartTime}
                                    onChange={handleChange}
                                    className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">End Time</label>
                                <input
                                    type="time"
                                    name="plannedEndTime"
                                    value={formData.plannedEndTime}
                                    onChange={handleChange}
                                    className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    required
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-2">Active Days</label>
                            <div className="flex gap-2">
                                {dayNames.map((day, index) => (
                                    <button
                                        key={index}
                                        type="button"
                                        onClick={() => toggleDay(index)}
                                        className={`flex-1 py-2 px-3 rounded-lg font-semibold transition-colors ${formData.activeDays.includes(index)
                                                ? 'bg-indigo-600 text-white'
                                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                            }`}
                                    >
                                        {day}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <button
                            type="submit"
                            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded-lg transition-colors"
                        >
                            Create Recurring Task
                        </button>
                    </form>
                </div>
            )}

            <div className="space-y-4">
                {recurringTasks.map(task => (
                    <div key={task._id} className="bg-white p-6 rounded-xl border border-slate-100">
                        <div className="flex justify-between items-start">
                            <div className="flex-1">
                                <div className="flex items-center gap-3 mb-2">
                                    <h3 className="text-lg font-bold text-slate-900">{task.name}</h3>
                                    {task.linkedGoal && (
                                        <span className="px-2 py-0.5 bg-indigo-100 text-indigo-600 rounded text-xs font-semibold">
                                            {task.linkedGoal.name}
                                        </span>
                                    )}
                                    <span className={`px-2 py-0.5 rounded text-xs font-semibold ${task.isActive
                                            ? 'bg-emerald-100 text-emerald-600'
                                            : 'bg-slate-100 text-slate-600'
                                        }`}>
                                        {task.isActive ? 'Active' : 'Inactive'}
                                    </span>
                                </div>

                                <div className="flex items-center gap-4 text-sm text-slate-600 mb-3">
                                    <span>{task.plannedStartTime} - {task.plannedEndTime}</span>
                                    <span>•</span>
                                    <span>{task.estimatedTime} min</span>
                                </div>

                                <div className="flex gap-1 mb-3">
                                    {dayNames.map((day, index) => (
                                        <div
                                            key={index}
                                            className={`w-10 h-10 rounded-lg flex items-center justify-center text-xs font-bold ${task.activeDays.includes(index)
                                                    ? 'bg-indigo-600 text-white'
                                                    : 'bg-slate-100 text-slate-300'
                                                }`}
                                        >
                                            {day}
                                        </div>
                                    ))}
                                </div>

                                {task.consistencyRate !== undefined && (
                                    <div>
                                        <div className="flex justify-between text-xs text-slate-600 mb-1">
                                            <span>Consistency</span>
                                            <span>{task.totalCompletedInstances}/{task.totalExpectedInstances} ({task.consistencyRate}%)</span>
                                        </div>
                                        <div className="w-full bg-slate-200 rounded-full h-2">
                                            <div
                                                className="bg-indigo-600 h-2 rounded-full transition-all"
                                                style={{ width: `${task.consistencyRate}%` }}
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="flex gap-2 ml-4">
                                <button
                                    onClick={() => toggleActive(task)}
                                    className="px-3 py-1 bg-amber-100 hover:bg-amber-200 text-amber-700 text-xs font-bold rounded transition-colors"
                                >
                                    {task.isActive ? 'Pause' : 'Activate'}
                                </button>
                                <button
                                    onClick={() => handleDelete(task._id)}
                                    className="px-3 py-1 bg-rose-100 hover:bg-rose-200 text-rose-700 text-xs font-bold rounded transition-colors"
                                >
                                    Delete
                                </button>
                            </div>
                        </div>
                    </div>
                ))}

                {recurringTasks.length === 0 && (
                    <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 text-center text-slate-400">
                        No recurring tasks yet. Create one to track daily habits!
                    </div>
                )}
            </div>
        </div>
    );
};

export default RecurringTaskManager;
