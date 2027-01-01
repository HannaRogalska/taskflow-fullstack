import type { Request, Response } from "express";
import { db } from "../db/index.js";
import { tasks as tasksTable, users as usersTable } from "../db/schema.js";
import { eq, asc, desc, and, ilike, count, gt, inArray } from "drizzle-orm";
import {
  taskIdSchema,
  taskLookupSchema,
  updateTasksBatchSchema,
  createTaskSchema,
  createTasksBatchSchema,
  updateTaskSchema,
  paginationSchema,
  taskFilterSchema,
  taskSearchSchema,
  recentTasksSchema,
  taskCursorSchema,
} from "../validators/task-validator.js";

export const updateTasksBatch = async (req: Request, res: Response) => {
  const { id } = taskIdSchema.parse(req.params);
  const { taskIds, completed } = updateTasksBatchSchema.parse(req.body);
  const [user] = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(eq(usersTable.id, id));

  if (!user) {
    res.status(404).json({ message: "User not found" });
    return;
  }

  const tasks = await db
    .update(tasksTable)
    .set({ completed })
    .where(and(eq(tasksTable.userId, id), inArray(tasksTable.id, taskIds)))
    .returning();

  res.json({ tasks, updatedCount: tasks.length });
};

export const lookupUserTasks = async (req: Request, res: Response) => {
  const { id } = taskIdSchema.parse(req.params);
  const { taskIds } = taskLookupSchema.parse(req.body);
  const [user] = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(eq(usersTable.id, id));

  if (!user) {
    res.status(404).json({ message: "User not found" });
    return;
  }

  const tasks = await db
    .select()
    .from(tasksTable)
    .where(and(eq(tasksTable.userId, id), inArray(tasksTable.id, taskIds)))
    .orderBy(asc(tasksTable.id));

  res.json(tasks);
};

export const getTaskWithUser = async (req: Request, res: Response) => {
  const { id } = taskIdSchema.parse(req.params);
  const task = await db.query.tasks.findFirst({
    where: eq(tasksTable.id, id),
    with: {
      user: {
        columns: { id: true, name: true },
      },
    },
  });

  if (!task) {
    res.status(404).json({ message: "Task not found" });
    return;
  }

  res.json(task);
};

export const getDuplicateTaskTitles = async (req: Request, res: Response) => {
  const { id } = taskIdSchema.parse(req.params);
  const [user] = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(eq(usersTable.id, id));

  if (!user) {
    res.status(404).json({ message: "User not found" });
    return;
  }

  const titles = await db
    .select({ title: tasksTable.title, total: count() })
    .from(tasksTable)
    .where(eq(tasksTable.userId, id))
    .groupBy(tasksTable.title)
    .having(gt(count(), 1))
    .orderBy(asc(tasksTable.title));

  res.json(titles);
};

export const getUserTasksByCursor = async (req: Request, res: Response) => {
  const { id } = taskIdSchema.parse(req.params);
  const { afterId, limit } = taskCursorSchema.parse(req.query);
  const [user] = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(eq(usersTable.id, id));

  if (!user) {
    res.status(404).json({ message: "User not found" });
    return;
  }

  const rows = await db
    .select()
    .from(tasksTable)
    .where(and(eq(tasksTable.userId, id), gt(tasksTable.id, afterId)))
    .orderBy(asc(tasksTable.id))
    .limit(limit + 1);

  const tasks = rows.slice(0, limit);
  const nextCursor = rows.length > limit ? tasks[tasks.length - 1]!.id : null;
  res.json({ tasks, nextCursor });
};

export const createTasksBatch = async (req: Request, res: Response) => {
  const { id } = taskIdSchema.parse(req.params);
  const { tasks } = createTasksBatchSchema.parse(req.body);
  const [user] = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(eq(usersTable.id, id));

  if (!user) {
    res.status(404).json({ message: "User not found" });
    return;
  }

  const createdTasks = await db
    .insert(tasksTable)
    .values(tasks.map(({ title }) => ({ title, userId: id })))
    .returning();

  res.status(201).json(createdTasks);
};

export const getRecentUserTasks = async (req: Request, res: Response) => {
  const { id } = taskIdSchema.parse(req.params);
  const { limit } = recentTasksSchema.parse(req.query);
  const [user] = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(eq(usersTable.id, id));

  if (!user) {
    res.status(404).json({ message: "User not found" });
    return;
  }

  const tasks = await db
    .select()
    .from(tasksTable)
    .where(eq(tasksTable.userId, id))
    .orderBy(desc(tasksTable.id))
    .limit(limit);

  res.json(tasks);
};

export const getUserTaskStats = async (req: Request, res: Response) => {
  const { id } = taskIdSchema.parse(req.params);
  const [user] = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(eq(usersTable.id, id));

  if (!user) {
    res.status(404).json({ message: "User not found" });
    return;
  }

  const counts = await db
    .select({ completed: tasksTable.completed, total: count() })
    .from(tasksTable)
    .where(eq(tasksTable.userId, id))
    .groupBy(tasksTable.completed);

  const active = counts.find((row) => !row.completed)?.total ?? 0;
  const completed = counts.find((row) => row.completed)?.total ?? 0;
  const total = active + completed;
  const completionRate = total === 0 ? 0 : Math.round((completed / total) * 100);

  res.json({ total, active, completed, completionRate });
};

export const getTaskById = async (req: Request, res: Response) => {
  const { id } = taskIdSchema.parse(req.params);
  const [task] = await db
    .select()
    .from(tasksTable)
    .where(eq(tasksTable.id, id))
    .limit(1);

  if (!task) {
    res.status(404).json({ message: "Task not found" });
    return;
  }

  res.json(task);
};

export const duplicateTask = async (req: Request, res: Response) => {
  const { id } = taskIdSchema.parse(req.params);
  const [sourceTask] = await db
    .select()
    .from(tasksTable)
    .where(eq(tasksTable.id, id))
    .limit(1);

  if (!sourceTask) {
    res.status(404).json({ message: "Task not found" });
    return;
  }

  const [copy] = await db
    .insert(tasksTable)
    .values({
      title: sourceTask.title,
      userId: sourceTask.userId,
      completed: false,
    })
    .returning();

  res.status(201).json(copy);
};

export const renameTask = async (req: Request, res: Response) => {
  const { id } = taskIdSchema.parse(req.params);
  const { title } = createTaskSchema.parse(req.body);
  const [task] = await db
    .update(tasksTable)
    .set({ title })
    .where(eq(tasksTable.id, id))
    .returning();

  if (!task) {
    res.status(404).json({ message: "Task not found" });
    return;
  }

  res.json(task);
};

export const deleteTask = async (req: Request, res: Response) => {
  const { id } = taskIdSchema.parse(req.params);
  const [deletedTask] = await db
    .delete(tasksTable)
    .where(eq(tasksTable.id, id))
    .returning({ id: tasksTable.id });

  if (!deletedTask) {
    res.status(404).json({ message: "Task not found" });
    return;
  }
  res.json({
    message: "Task deleted successfully",
  });
};
export const createTask = async (req: Request, res: Response) => {
  const { id } = taskIdSchema.parse(req.params);

  const { title } = createTaskSchema.parse(req.body);
  const [user] = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(eq(usersTable.id, id));

  if (!user) {
    res.status(404).json({ message: "User not found" });
    return;
  }

  const [result] = await db
    .insert(tasksTable)
    .values({ userId: id, title })
    .returning();
  res.status(201).json(result);
};
export const updateTask = async (req: Request, res: Response) => {
  const { id } = taskIdSchema.parse(req.params);
  const { completed } = updateTaskSchema.parse(req.body);
  const [result] = await db
    .update(tasksTable)
    .set({ completed })
    .where(eq(tasksTable.id, id))
    .returning();
  if (!result) {
    res.status(404).json({ message: "Task not found" });
    return;
  }
  res.json(result);
};

export const completeUserTasks = async (req: Request, res: Response) => {
  const { id } = taskIdSchema.parse(req.params);
  const [user] = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(eq(usersTable.id, id));

  if (!user) {
    res.status(404).json({ message: "User not found" });
    return;
  }

  const updatedTasks = await db
    .update(tasksTable)
    .set({ completed: true })
    .where(
      and(eq(tasksTable.userId, id), eq(tasksTable.completed, false)),
    )
    .returning({ id: tasksTable.id });

  res.json({ updatedCount: updatedTasks.length });
};

export const getTaskPagination = async (req: Request, res: Response) => {
  const { page } = paginationSchema.parse(req.query);
  const { id } = taskIdSchema.parse(req.params);
  const result = await db
    .select()
    .from(tasksTable)
    .where(eq(tasksTable.userId, id))
    .orderBy(asc(tasksTable.id))
    .limit(10)
    .offset((page - 1) * 10);
  const countTasks = await db
    .select({
      completed: tasksTable.completed,
      total: count(),
    })
    .from(tasksTable)
    .where(eq(tasksTable.userId, id))
    .groupBy(tasksTable.completed);

  const totalCompleted =
    countTasks.find((i) => i.completed === true)?.total ?? 0;
  const totalActive = countTasks.find((i) => i.completed === false)?.total ?? 0;
  const allCountTasks = totalCompleted + totalActive;

  res.json({
    result,
    countTasks,
    allCountTasks,
  });
};

export const getUserTasks = async (req: Request, res: Response) => {
  const { id } = taskIdSchema.parse(req.params);

  const { completed, search, sort, order } = taskFilterSchema.parse(req.query);
  const direction = order === "desc" ? desc : asc;
  const escapedSearch = search?.replace(/[\\%_]/g, "\\$&");
  const [user] = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(eq(usersTable.id, id));

  if (!user) {
    res.status(404).json({ message: "User not found" });
    return;
  }

  const result = await db
    .select()
    .from(tasksTable)
    .where(
      and(
        eq(tasksTable.userId, id),

        completed !== undefined
          ? eq(tasksTable.completed, completed === "true")
          : undefined,
        escapedSearch !== undefined
          ? ilike(tasksTable.title, `%${escapedSearch}%`)
          : undefined,
      ),
    )
    .orderBy(
      ...(sort === "title" ? [direction(tasksTable.title)] : []),
      direction(tasksTable.id),
    );
  res.json(result);
};

export const getUserTasksByFilter = async (req: Request, res: Response) => {
  const { search } = taskSearchSchema.parse(req.query);
  const { id } = taskIdSchema.parse(req.params);

  const result = await db
    .select()
    .from(tasksTable)
    .where(
      and(eq(tasksTable.userId, id), ilike(tasksTable.title, `%${search}%`)),
    )
    .orderBy(asc(tasksTable.id));
  res.json(result);
};

export const statisticActiveTask = async (req: Request, res: Response) => {
  const result = await db
    .select({
      userId: tasksTable.userId,
      total: count(),
      name: usersTable.name,
    })
    .from(tasksTable)
    .innerJoin(usersTable, eq(tasksTable.userId, usersTable.id))
    .where(eq(tasksTable.completed, false))
    .groupBy(tasksTable.userId, usersTable.id)
    .having(gt(count(), 2));
  res.json(result);
};

export const getTasksFromActiveUsers = async (req: Request, res: Response) => {
  const id = db
    .select({ id: tasksTable.userId })
    .from(tasksTable)
    .where(eq(tasksTable.completed, false));
  const tasks = await db
    .select()
    .from(tasksTable)
    .where(inArray(tasksTable.userId, id))
    .orderBy(asc(tasksTable.id));
  res.json(tasks);
};
