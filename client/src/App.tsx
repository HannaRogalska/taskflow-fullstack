import "./App.css";
import { useEffect, useState, type SubmitEventHandler } from "react";
import { type ActiveUserStats, type Task, type TaskFilter } from "./types/task";
import TaskFilters from "./components/TaskFilters";
import TaskItem from "./components/TaskItem";
import LoginForm from "./components/LoginForm";
import AddTaskForm from "./components/AddTaskForm";
import { getTasks } from "./api/get-tasks";
import { deleteTask } from "./api/delete-task";
import { addTask } from "./api/add-task";
import { patchTask } from "./api/patch-task";
import { getUser } from "./api/get-user";
import SearchForm from "./components/SearchForm";
import { getSearchTask } from "./api/get-search-task";
import getStatistic from "./api/get-statistic";
import Statistics from "./components/Statistics";
import getTasksOfUsersWithPendingTasks from "./api/get-tasks-of-users-with-pending-tasks";
import TasksOfActiveUsers from "./components/TasksOfActiveUsers";
import { completeUserTasks } from "./api/complete-user-tasks";

function App() {
  const [newTask, setNewTask] = useState("");
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [completionMessage, setCompletionMessage] = useState<string | null>(null);
  const [username, setUsername] = useState("");
  const [userId, setUserId] = useState<number | null>(null);
  const [statistics, setStatistics] = useState<ActiveUserStats[]>([]);

  const [filter, setFilter] = useState<TaskFilter>(undefined);

  const [search, setSearch] = useState<string>("");
  const [tasksOfActiveUsers, setTasksOfActiveUsers] = useState<Task[]>([]);

  useEffect(() => {
    const statistic = async () => {
      try {
        const result = await getStatistic();
        setStatistics(result);
      } catch (e) {
        console.error(e);
      }
    };
    const fetchTasksOfActiveUsers = async () => {
      try {
        const result = await getTasksOfUsersWithPendingTasks();
        setTasksOfActiveUsers(result);
      } catch (e) {
        console.error(e);
      }
    };
    statistic();
    fetchTasksOfActiveUsers();
  }, []);

  const handleLogout = () => {
    setCompletionMessage(null);
    setUsername("");
    setTasks([]);
    setNewTask("");
    setError(null);
    setUserId(null);
    setSearch("");
    setFilter(undefined);
  };

  const handleCompleteAll = async () => {
    if (userId === null || loading) return;

    setCompletionMessage(null);
    setLoading(true);
    setError(null);
    try {
      const { updatedCount } = await completeUserTasks(userId);
      setCompletionMessage(
        updatedCount === 0
          ? "No active tasks to complete."
          : `Completed ${updatedCount} ${updatedCount === 1 ? "task" : "tasks"}.`,
      );
    } catch {
      setError("Failed to complete tasks. Please try again.");
      setLoading(false);
      return;
    }

    setTasks((prev) =>
      filter === "false" ? [] : prev.map((task) => ({ ...task, completed: true })),
    );
    try {
      const [stats, activeUsersTasks] = await Promise.all([
        getStatistic(),
        getTasksOfUsersWithPendingTasks(),
      ]);
      setStatistics(stats);
      setTasksOfActiveUsers(activeUsersTasks);
    } catch {
      setError("Tasks completed, but statistics could not be refreshed.");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTask = async (id: number) => {
    setError(null);
    try {
      await deleteTask(id);
      setTasks((prev) => prev.filter((task) => task.id !== id));
    } catch {
      setError("Failed to delete task. Please try again.");
    }
  };
  const addNewTask = async () => {
    if (userId === null) {
      throw new Error("Log in before adding a task");
    }
    const newTitle = newTask.trim();
    if (!newTitle) return;

    const createdTask = await addTask(newTitle, userId);
    if (filter === undefined || createdTask.completed === (filter === "true")) {
      setTasks((prev) => [...prev, createdTask]);
    }
    setNewTask("");
  };
  const getMyTasks: SubmitEventHandler<HTMLFormElement> = async (e) => {
    e.preventDefault();
    setCompletionMessage(null);
    setLoading(true);
    setTasks([]);
    setError(null);
    try {
      const user = await getUser(username);
      setUserId(user.id);
      const data: Task[] = await getTasks(user.id, filter);
      setTasks(data);
    } catch (error) {
      setError("Failed to fetch tasks");
      setTasks([]);
    } finally {
      setLoading(false);
    }
  };
  const onToggle = async (id: number) => {
    const task = tasks.find((task) => task.id === id);
    if (!task) return;

    setError(null);
    try {
      const updatedTask = await patchTask(id, !task.completed);

      setTasks((tasks) =>
        tasks
          .map((task) => (task.id === id ? updatedTask : task))
          .filter(
            (task) => filter === undefined || task.completed === (filter === "true"),
          ),
      );
    } catch {
      setError("Failed to update task status. Please try again.");
    }
  };
  const handleChangeFilter = async (data: TaskFilter) => {
    setFilter(data);
    if (userId === null) return;

    setLoading(true);
    setError(null);
    try {
      const result = await getTasks(userId, data);
      setTasks(result);
    } catch {
      setError("Failed to filter tasks");
    } finally {
      setLoading(false);
    }
  };

  const handleClearSearch = async () => {
    if (userId === null) return;

    setLoading(true);
    setError(null);
    try {
      const data = await getTasks(userId, filter);
      setTasks(data);
      setSearch("");
    } catch {
      setError("Failed to clear search");
    } finally {
      setLoading(false);
    }
  };

  const handleSearchTitle: SubmitEventHandler<HTMLFormElement> = async (e) => {
    e.preventDefault();
    if (userId === null) {
      setError("Log in to search tasks");
      return;
    }
    setLoading(true);
    setTasks([]);
    setError(null);
    try {
      const data: Task[] = await getSearchTask(userId, search);
      setTasks(data);
    } catch (error) {
      setError("Failed to fetch tasks");
      setTasks([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main>
      <h1>TaskFlow</h1>
      <Statistics statistics={statistics} />
      <TasksOfActiveUsers tasks={tasksOfActiveUsers} />

      <LoginForm
        username={username}
        onUsernameChange={setUsername}
        onSubmit={getMyTasks}
        onLogout={handleLogout}
        loading={loading}
      />
      <p>My tasks</p>

      <AddTaskForm
        newTask={newTask}
        onTaskChange={setNewTask}
        onAddTask={addNewTask}
      />
      {userId !== null && (
        <SearchForm
          title={search}
          onChangeTitle={setSearch}
          onSubmit={handleSearchTitle}
          onClear={handleClearSearch}
          loading={loading}
        />
      )}
      {loading && <p>Loading ...</p>}
      {error && <p>{error}</p>}

      {userId !== null && (
        <div>
          <button type="button" onClick={handleCompleteAll} disabled={loading}>
            Complete all tasks
          </button>
          {completionMessage && <p role="status">{completionMessage}</p>}
          <TaskFilters
            filter={filter}
            onFilterChange={handleChangeFilter}
            onSubmit={getMyTasks}
          />
          {!loading && !error && tasks.length === 0 && (
            <p role="status">No tasks to display.</p>
          )}
          <ul>
            {tasks.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                onToggle={() => {
                  onToggle(task.id);
                }}
                deleteTask={handleDeleteTask}
              />
            ))}
          </ul>
        </div>
      )}
    </main>
  );
}

export default App;
