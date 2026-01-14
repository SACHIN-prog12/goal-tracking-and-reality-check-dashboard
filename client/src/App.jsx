import React, { useState, useCallback } from 'react';
import Scoreboard from './components/Scoreboard';
import GoalForm from './components/GoalForm';
import GoalList from './components/GoalList';
import TaskForm from './components/TaskForm';
import TaskList from './components/TaskList';
import TaskTracker from './components/TaskTracker';
import WeeklyReview from './components/WeeklyReview';
import WeeklySnapshots from './components/WeeklySnapshots';
import RecurringTaskManager from './components/RecurringTaskManager';
import DailyReport from './components/DailyReport';
import WeeklyReport from './components/WeeklyReport';
import MonthlyReport from './components/MonthlyReport';
import WeeklyRitual from './components/WeeklyRitual';

function App() {
    const [activeTab, setActiveTab] = useState('dashboard');
    const [refreshTrigger, setRefreshTrigger] = useState(0);

    // Trigger refresh for all components
    const triggerRefresh = useCallback(() => {
        setRefreshTrigger(prev => prev + 1);
    }, []);

    const handleGoalCreated = () => {
        triggerRefresh();
    };

    const handleTaskCreated = () => {
        triggerRefresh();
    };

    const handleTaskCompleted = () => {
        triggerRefresh();
    };

    const tabs = [
        { id: 'dashboard', label: 'Dashboard' },
        { id: 'schedule', label: 'Schedule' },
        { id: 'ritual', label: 'Weekly Ritual' },
        { id: 'recurring', label: 'Recurring Tasks' },
        { id: 'daily-report', label: 'Daily Report' },
        { id: 'weekly-report', label: 'Weekly Report' },
        { id: 'monthly-report', label: 'Monthly Report' },
        { id: 'history', label: 'History' }
    ];

    return (
        <div className="App bg-slate-50 min-h-screen pb-12">
            {/* Tab Navigation */}
            <div className="bg-white border-b border-slate-200 sticky top-0 z-10 shadow-sm">
                <div className="max-w-7xl mx-auto px-6">
                    <div className="flex gap-1 overflow-x-auto">
                        {tabs.map(tab => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`px-6 py-4 font-semibold transition-colors whitespace-nowrap ${activeTab === tab.id
                                    ? 'text-indigo-600 border-b-2 border-indigo-600'
                                    : 'text-slate-500 hover:text-slate-700'
                                    }`}
                            >
                                {tab.label}
                                {tab.id === 'ritual' && (
                                    <span className="ml-2 px-1.5 py-0.5 bg-amber-100 text-amber-600 rounded text-[10px] font-black uppercase">Phase 5</span>
                                )}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Tab Content */}
            {activeTab === 'dashboard' && (
                <>
                    <Scoreboard key={refreshTrigger} />
                    <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
                        <div className="lg:col-span-2 space-y-6">
                            <GoalForm onGoalCreated={handleGoalCreated} />
                            <TaskTracker key={refreshTrigger} />
                        </div>
                        <div className="lg:col-span-1">
                            <h3 className="text-xl font-bold mb-4 text-slate-900">Your Goals</h3>
                            <GoalList key={refreshTrigger} />
                        </div>
                    </div>
                </>
            )}

            {activeTab === 'schedule' && (
                <div className="max-w-7xl mx-auto px-6 mt-6">
                    <TaskForm onTaskCreated={handleTaskCreated} />
                    <TaskList key={refreshTrigger} onTaskCompleted={handleTaskCompleted} />
                </div>
            )}

            {activeTab === 'ritual' && <WeeklyRitual onComplete={() => setActiveTab('weekly-report')} />}
            {activeTab === 'recurring' && <RecurringTaskManager />}
            {activeTab === 'daily-report' && <DailyReport />}
            {activeTab === 'weekly-report' && <WeeklyReport />}
            {activeTab === 'monthly-report' && <MonthlyReport />}
            {activeTab === 'history' && <WeeklySnapshots />}
        </div>
    );
}

export default App;
