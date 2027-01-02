import express, { type Express } from "express";
import cors from "cors";

import { errorHandler } from "./middleware/error-handler.js";
import { checkDatabaseHealth } from "./controllers/health-controller.js";
import {
  getUserTasks,
  lookupUserTasks,
  updateTasksBatch,
  getRecentUserTasks,
  getUserTasksByCursor,
  getUserTaskStats,
  getDuplicateTaskTitles,
  getTaskById,
  getTaskWithUser,
  renameTask,
  duplicateTask,
  deleteTask,
  createTask,
  createTasksBatch,
  updateTask,
  getTaskPagination,
  getUserTasksByFilter,
  statisticActiveTask,
  getTasksFromActiveUsers,
  completeUserTasks,
} from "./controllers/task-controller.js";
import {
  loginUser,
  getUserById,
  getUserWithTasks,
  checkUsernameAvailability,
  renameUser,
  createUserWithTasks,
  getUsersWithoutTasks,
  getUsersTaskCounts,
  getUsersWithAllTasksCompleted,
  searchUsers,
  getUsersWithMinimumTasks,
} from "./controllers/user-controller.js";

const app: Express = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.get("/api/health/db", checkDatabaseHealth);
app.post("/api/users/with-tasks", createUserWithTasks);
app.patch("/api/users/:id/name", renameUser);
app.get("/api/users/search", searchUsers);
app.get("/api/users/with-minimum-tasks", getUsersWithMinimumTasks);
app.get("/api/users/without-tasks", getUsersWithoutTasks);
app.get("/api/users/task-counts", getUsersTaskCounts);
app.get("/api/users/all-tasks-completed", getUsersWithAllTasksCompleted);
app.get("/api/users/name-availability", checkUsernameAvailability);
app.get("/api/users/:id", getUserById);
app.get("/api/users/:id/with-tasks", getUserWithTasks);

app.delete("/api/tasks/:id", deleteTask);
app.get("/api/tasks/:id", getTaskById);
app.get("/api/tasks/:id/with-user", getTaskWithUser);
app.post("/api/users/:id/tasks/", createTask);
app.post("/api/users/:id/tasks/batch", createTasksBatch);
app.post("/api/users/:id/tasks/lookup", lookupUserTasks);
app.patch("/api/users/:id/tasks/batch", updateTasksBatch);
app.post("/api/tasks/:id/duplicate", duplicateTask);
app.patch("/api/tasks/:id", updateTask);
app.patch("/api/tasks/:id/title", renameTask);
app.patch("/api/users/:id/tasks/complete", completeUserTasks);
app.get("/api/users/:id/tasks", getUserTasks);
app.get("/api/users/:id/tasks/stats", getUserTaskStats);
app.get("/api/users/:id/tasks/duplicate-titles", getDuplicateTaskTitles);
app.get("/api/users/:id/tasks/recent", getRecentUserTasks);
app.get("/api/users/:id/tasks/cursor", getUserTasksByCursor);
app.post("/api/users/login", loginUser);
app.get("/users/:id/tasks", getTaskPagination);
app.get("/api/users/:id/tasks/search", getUserTasksByFilter);
app.get("/api/tasks/stats/active-users", statisticActiveTask);
app.get("/tasks/from-active-users", getTasksFromActiveUsers);
app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});
app.use(errorHandler);
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
