import React, { useState, useEffect, useMemo } from 'react';
import { Task } from '../../types';
import { generateUniqueId } from '../../services/utils';
import { Input, Button, Select } from '../ui/common';
import { PencilIcon, TrashIcon, CheckIcon, XCircleIcon } from '../ui/Icon';

const Widget: React.FC<{children: React.ReactNode, className?: string, title: string}> = ({ children, className, title }) => (
    <div className={`bg-gray-800/60 border border-cyan-500/20 p-4 rounded-lg shadow-[0_0_15px_rgba(0,255,255,0.1),inset_0_0_10px_rgba(0,255,255,0.05)] backdrop-blur-sm flex flex-col transition-all duration-300 hover:border-cyan-500/40 hover:shadow-[0_0_20px_rgba(0,255,255,0.2)] ${className}`}>
        <h2 className="text-lg font-bold text-cyan-300 tracking-wider mb-3 border-b-2 border-cyan-500/20 pb-2">{title}</h2>
        <div className="flex-grow flex flex-col min-h-0">
            {children}
        </div>
    </div>
);

const priorityConfig: { [key in Task['priority']]: { color: string; label: string } } = {
    low: { color: 'bg-gray-500 hover:bg-gray-400', label: 'Low' },
    medium: { color: 'bg-yellow-500 hover:bg-yellow-400', label: 'Medium' },
    high: { color: 'bg-red-500 hover:bg-red-400', label: 'High' },
};


const TaskList: React.FC = () => {
    const [tasks, setTasks] = useState<Task[]>([]);
    const [newTaskText, setNewTaskText] = useState('');
    const [newTaskPriority, setNewTaskPriority] = useState<Task['priority']>('medium');
    const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
    const [editingTaskText, setEditingTaskText] = useState('');
    const [justChangedPriorityTaskId, setJustChangedPriorityTaskId] = useState<string | null>(null);

    // Load tasks from localStorage on initial render
    useEffect(() => {
        try {
            const savedTasks = localStorage.getItem('tasks');
            if (savedTasks) {
                const parsedTasks = JSON.parse(savedTasks);
                 // Add default priority for tasks that don't have one (for backward compatibility)
                const tasksWithDefaults = parsedTasks.map((task: any) => ({
                    ...task,
                    priority: task.priority || 'medium'
                }));
                setTasks(tasksWithDefaults);
            }
        } catch (error) {
            console.error("Failed to parse tasks from localStorage", error);
        }
    }, []);

    // Save tasks to localStorage whenever they change
    useEffect(() => {
        localStorage.setItem('tasks', JSON.stringify(tasks));
    }, [tasks]);

    const handleAddTask = (e: React.FormEvent) => {
        e.preventDefault();
        if (newTaskText.trim() === '') return;
        const newTask: Task = {
            id: generateUniqueId(),
            text: newTaskText,
            completed: false,
            priority: newTaskPriority,
        };
        setTasks([newTask, ...tasks]);
        setNewTaskText('');
        setNewTaskPriority('medium');
    };

    const handleToggleComplete = (taskId: string) => {
        setTasks(
            tasks.map(task =>
                task.id === taskId ? { ...task, completed: !task.completed } : task
            )
        );
    };

    const handleDeleteTask = (taskId: string) => {
        setTasks(tasks.filter(task => task.id !== taskId));
    };

    const handleStartEditing = (task: Task) => {
        setEditingTaskId(task.id);
        setEditingTaskText(task.text);
    };

    const handleSaveEdit = () => {
        if (editingTaskText.trim() === '' || editingTaskId === null) {
            handleCancelEditing();
            return;
        };
        setTasks(
            tasks.map(task =>
                task.id === editingTaskId ? { ...task, text: editingTaskText } : task
            )
        );
        setEditingTaskId(null);
        setEditingTaskText('');
    };
    
    const handleCancelEditing = () => {
        setEditingTaskId(null);
        setEditingTaskText('');
    }
    
    const handleCyclePriority = (taskId: string) => {
        const priorities: Task['priority'][] = ['low', 'medium', 'high'];
        setTasks(tasks.map(task => {
            if (task.id === taskId) {
                const currentIndex = priorities.indexOf(task.priority);
                const nextIndex = (currentIndex + 1) % priorities.length;
                return { ...task, priority: priorities[nextIndex] };
            }
            return task;
        }));
        // Add visual feedback
        setJustChangedPriorityTaskId(taskId);
        setTimeout(() => setJustChangedPriorityTaskId(null), 500); // Duration matches animation
    };

    const sortedTasks = useMemo(() => {
        const priorityOrder: { [key in Task['priority']]: number } = { high: 0, medium: 1, low: 2 };
        return [...tasks].sort((a, b) => {
            if (a.completed !== b.completed) {
                return a.completed ? 1 : -1;
            }
            return priorityOrder[a.priority] - priorityOrder[b.priority];
        });
    }, [tasks]);

    return (
        <Widget title="To-Do List" className="col-span-1 md:col-span-2 lg:col-span-2">
            <form onSubmit={handleAddTask} className="flex gap-2 mb-4 shrink-0">
                <Input
                    type="text"
                    value={newTaskText}
                    onChange={e => setNewTaskText(e.target.value)}
                    placeholder="Add a new task..."
                    className="flex-grow"
                    aria-label="New task input"
                />
                <Select
                    value={newTaskPriority}
                    onChange={e => setNewTaskPriority(e.target.value as Task['priority'])}
                    className="w-28"
                    aria-label="New task priority"
                >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                </Select>
                <Button type="submit" className="px-3">Add</Button>
            </form>
            <ul className="space-y-2 flex-grow overflow-y-auto min-h-0 pr-2">
                {sortedTasks.length > 0 ? sortedTasks.map(task => (
                    <li key={task.id} className={`flex items-center p-2 bg-gray-900/50 rounded-md group transition-colors ${justChangedPriorityTaskId === task.id ? 'animate-flash-bg' : ''}`}>
                        <input
                            type="checkbox"
                            checked={task.completed}
                            onChange={() => handleToggleComplete(task.id)}
                            className="h-5 w-5 rounded bg-gray-700 border-gray-500 text-cyan-500 focus:ring-cyan-500 mr-3 shrink-0"
                            aria-label={`Mark task ${task.text} as ${task.completed ? 'incomplete' : 'complete'}`}
                        />
                         <button
                            onClick={() => handleCyclePriority(task.id)}
                            className={`w-3 h-3 rounded-full mr-3 shrink-0 transition-colors ${priorityConfig[task.priority].color}`}
                            title={`Priority: ${priorityConfig[task.priority].label}. Click to change.`}
                            aria-label={`Change priority for task ${task.text}`}
                        />
                        {editingTaskId === task.id ? (
                            <Input
                                type="text"
                                value={editingTaskText}
                                onChange={e => setEditingTaskText(e.target.value)}
                                className="flex-grow py-1"
                                autoFocus
                                onBlur={handleSaveEdit}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleSaveEdit();
                                    if (e.key === 'Escape') handleCancelEditing();
                                }}
                            />
                        ) : (
                            <span className={`flex-grow transition-colors ${task.completed ? 'line-through text-gray-500' : 'text-gray-200'}`}>
                                {task.text}
                            </span>
                        )}
                        <div className="flex items-center ml-auto pl-2 shrink-0">
                            {editingTaskId === task.id ? (
                                <>
                                    <button onClick={handleSaveEdit} className="text-gray-400 hover:text-green-400 p-1" title="Save">
                                        <CheckIcon className="w-5 h-5"/>
                                    </button>
                                     <button onClick={handleCancelEditing} className="text-gray-400 hover:text-red-400 p-1" title="Cancel">
                                        <XCircleIcon className="w-5 h-5"/>
                                    </button>
                                </>
                            ) : (
                                <>
                                    <button onClick={() => handleStartEditing(task)} className="text-gray-400 hover:text-cyan-300 p-1 opacity-0 group-hover:opacity-100 transition-opacity" title="Edit">
                                        <PencilIcon className="w-5 h-5" />
                                    </button>
                                    <button onClick={() => handleDeleteTask(task.id)} className="text-gray-400 hover:text-red-400 p-1 opacity-0 group-hover:opacity-100 transition-opacity" title="Delete">
                                        <TrashIcon className="w-5 h-5" />
                                    </button>
                                </>
                            )}
                        </div>
                    </li>
                )) : (
                    <div className="text-center text-gray-500 py-8 h-full flex items-center justify-center">
                        <p>No tasks yet. Add one above!</p>
                    </div>
                )}
            </ul>
        </Widget>
    );
};

export default TaskList;