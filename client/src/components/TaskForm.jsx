import React, { useState, useEffect } from 'react';

const TaskForm = ({ onTaskCreated }) => {
    const [goals, setGoals] = useState([]);
    const [formData, setFormData] = useState({
        name: '',
        linkedGoal: '',
        estimatedTime: '',
        taskDate: '',
        plannedStartTime: '',
        plannedEndTime: ''
    });

    useEffect(() => {
        // Fetch available goals
        fetch('http://localhost:5000/api/goals')
            .then(res => res.json())
            .then(data => setGoals(data))
            .catch(console.error);
    }, []);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData({ ...formData, [name]: value });

        // Auto-calculate estimated time when times change
        if (name === 'plannedStartTime' || name === 'plannedEndTime') {
            const newData = { ...formData, [name]: value };
            if (newData.plannedStartTime && newData.plannedEndTime) {
                const start = new Date(`2000-01-01T${newData.plannedStartTime}`);
                const end = new Date(`2000-01-01T${newData.plannedEndTime}`);
                const diffMinutes = (end - start) / (1000 * 60);
                if (diffMinutes > 0) {
                    setFormData({ ...newData, estimatedTime: diffMinutes.toString() });
                }
            }
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.linkedGoal) {
            alert('Tasks must be linked to a Goal!');
            return;
        }

        if (!formData.taskDate || !formData.plannedStartTime || !formData.plannedEndTime) {
            alert('Please provide date and time schedule!');
            return;
        }

        try {
            // Combine date and time into full datetime
            const plannedStartTime = new Date(`${formData.taskDate}T${formData.plannedStartTime}`);
            const plannedEndTime = new Date(`${formData.taskDate}T${formData.plannedEndTime}`);

            const taskData = {
                name: formData.name,
                linkedGoal: formData.linkedGoal,
                estimatedTime: parseInt(formData.estimatedTime),
                plannedStartTime: plannedStartTime.toISOString(),
                plannedEndTime: plannedEndTime.toISOString()
            };

            const res = await fetch('http://localhost:5000/api/tasks', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(taskData)
            });

            if (res.ok) {
                const newTask = await res.json();
                onTaskCreated(newTask);
                setFormData({
                    name: '',
                    linkedGoal: '',
                    estimatedTime: '',
                    taskDate: '',
                    plannedStartTime: '',
                    plannedEndTime: ''
                });
            }
        } catch (err) {
            console.error(err);
        }
    };

    // Calculate planned duration display
    const plannedDuration = formData.estimatedTime ? `${formData.estimatedTime} min` : 'Auto-calculated';

    return (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 mb-6">
            <h3 className="text-xl font-bold mb-4">Schedule New Task</h3>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-slate-700 mb-1">Task Name</label>
                    <input
                        type="text"
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                        className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        placeholder="e.g. Design landing page"
                        required
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                        Linked Goal <span className="text-rose-500">*</span>
                    </label>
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
                                {goal.name} ({goal.category})
                            </option>
                        ))}
                    </select>
                    {goals.length === 0 && (
                        <p className="text-xs text-rose-500 mt-1">Create a goal first!</p>
                    )}
                </div>

                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Task Date</label>
                    <input
                        type="date"
                        name="taskDate"
                        value={formData.taskDate}
                        onChange={handleChange}
                        className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        required
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Planned Start Time</label>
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
                    <label className="block text-sm font-medium text-slate-700 mb-1">Planned End Time</label>
                    <input
                        type="time"
                        name="plannedEndTime"
                        value={formData.plannedEndTime}
                        onChange={handleChange}
                        className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        required
                    />
                </div>

                <div className="flex items-center">
                    <div className="bg-indigo-50 px-4 py-2 rounded-lg border border-indigo-200 w-full">
                        <span className="text-xs text-indigo-600 font-medium">Planned Duration:</span>
                        <div className="text-lg font-bold text-indigo-700">{plannedDuration}</div>
                    </div>
                </div>

                <div className="md:col-span-2">
                    <button
                        type="submit"
                        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        disabled={goals.length === 0}
                    >
                        Schedule Task
                    </button>
                </div>
            </form>
        </div>
    );
};

export default TaskForm;
