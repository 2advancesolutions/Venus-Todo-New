import { useMemo, useState } from 'react';
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  useDroppable,
  useDraggable,
} from '@dnd-kit/core';
import './App.css';

const INITIAL_TASKS = [
  { id: 'task-1', label: 'Sketch wireframes', status: 'active' },
  { id: 'task-2', label: 'Review accessibility checklist', status: 'active' },
  { id: 'task-3', label: 'Write unit test plan', status: 'active' },
  { id: 'task-4', label: 'Celebrate the wins', status: 'completed' },
];

const createTaskId = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `task-${crypto.randomUUID()}`;
  }
  return `task-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
};

function App() {
  const [tasks, setTasks] = useState(INITIAL_TASKS);
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 6,
      },
    })
  );

  const activeTasks = useMemo(
    () => tasks.filter((task) => task.status === 'active'),
    [tasks]
  );
  const completedTasks = useMemo(
    () => tasks.filter((task) => task.status === 'completed'),
    [tasks]
  );

  const handleTaskCreate = (label) => {
    setTasks((prev) => [
      ...prev,
      {
        id: createTaskId(),
        label,
        status: 'active',
      },
    ]);
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;

    if (!over) {
      return;
    }

    const destination = over.id;
    if (destination !== 'active' && destination !== 'completed') {
      return;
    }

    setTasks((prevTasks) => {
      const task = prevTasks.find((item) => item.id === active.id);

      if (!task || task.status === destination) {
        return prevTasks;
      }

      return prevTasks.map((item) =>
        item.id === active.id ? { ...item, status: destination } : item
      );
    });
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1>FlowBoard</h1>
        <p className="app-subtitle">
          Drag active tasks into the complete box when the job is done. Simple.
        </p>
      </header>

      <main className="app-main">
        <TaskComposer onCreate={handleTaskCreate} />

        <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
          <section className="board" aria-label="Task board">
            <TaskSection
              id="active"
              title="In Progress"
              description="These are the tasks still on your radar. Drag to the complete box when you wrap them up."
              tasks={activeTasks}
              emptyMessage="You're all caught up. Time to invent new goals."
            />

            <TaskSection
              id="completed"
              title="Complete Box"
              description="Drop tasks here to mark them as complete. Drag them out if you jumped the gun."
              tasks={completedTasks}
              emptyMessage="Nothing here yet. Finish something and give yourself a pat on the back."
            />
          </section>
        </DndContext>
      </main>
    </div>
  );
}

function TaskComposer({ onCreate }) {
  const [value, setValue] = useState('');
  const trimmed = value.trim();
  const isDisabled = trimmed.length === 0;

  const handleSubmit = (event) => {
    event.preventDefault();
    if (isDisabled) {
      return;
    }
    onCreate(trimmed);
    setValue('');
  };

  return (
    <form className="task-composer" onSubmit={handleSubmit}>
      <label className="composer-label" htmlFor="new-task">
        Add a task
      </label>
      <div className="composer-controls">
        <input
          id="new-task"
          name="new-task"
          type="text"
          autoComplete="off"
          placeholder="Ship drag-and-drop UI"
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
        <button type="submit" disabled={isDisabled} aria-disabled={isDisabled}>
          Add
        </button>
      </div>
    </form>
  );
}

function TaskSection({ id, title, description, tasks, emptyMessage }) {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <section
      className={`task-section${isOver ? ' task-section--over' : ''}`}
      aria-label={title}
    >
      <header className="task-section__header">
        <h2>{title}</h2>
        <p>{description}</p>
      </header>
      <div
        ref={setNodeRef}
        className={`task-section__dropzone${
          tasks.length === 0 ? ' task-section__dropzone--empty' : ''
        }`}
      >
        {tasks.length === 0 ? (
          <p className="task-section__empty">{emptyMessage}</p>
        ) : (
          tasks.map((task) => <TaskCard key={task.id} task={task} />)
        )}
      </div>
    </section>
  );
}

function TaskCard({ task }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: task.id,
    data: { status: task.status },
  });

  const style = transform
    ? {
        transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
      }
    : undefined;

  return (
    <article
      ref={setNodeRef}
      className={`task-card${isDragging ? ' task-card--dragging' : ''}`}
      style={style}
      {...listeners}
      {...attributes}
    >
      <span className="task-card__pill">
        {task.status === 'completed' ? 'Done' : 'Active'}
      </span>
      <p>{task.label}</p>
    </article>
  );
}

export default App;
