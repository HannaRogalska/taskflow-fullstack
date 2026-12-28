import type { Request, Response } from "express";
import { db } from "../db/index.js";
import { users as userTable, tasks as tasksTable } from "../db/schema.js";
import { eq, asc, notExists, exists, and, count, ilike, gte } from "drizzle-orm";
import {
  loginUserSchema,
  userIdSchema,
  userSearchSchema,
  minimumTasksSchema,
  createUserWithTasksSchema,
} from "../validators/user-validator.js";

export const getUserWithTasks = async (req: Request, res: Response) => {
  const { id } = userIdSchema.parse(req.params);
  const user = await db.query.users.findFirst({
    where: eq(userTable.id, id),
    with: {
      userTasks: {
        orderBy: asc(tasksTable.id),
      },
    },
  });

  if (!user) {
    res.status(404).json({ message: "User not found" });
    return;
  }

  res.json(user);
};

export const checkUsernameAvailability = async (req: Request, res: Response) => {
  const { userName } = loginUserSchema.parse(req.query);
  const [user] = await db
    .select({ id: userTable.id })
    .from(userTable)
    .where(eq(userTable.name, userName))
    .limit(1);

  res.json({ available: user === undefined });
};

export const getUserById = async (req: Request, res: Response) => {
  const { id } = userIdSchema.parse(req.params);
  const [user] = await db
    .select({ id: userTable.id, name: userTable.name })
    .from(userTable)
    .where(eq(userTable.id, id))
    .limit(1);

  if (!user) {
    res.status(404).json({ message: "User not found" });
    return;
  }

  res.json(user);
};

export const renameUser = async (req: Request, res: Response) => {
  const { id } = userIdSchema.parse(req.params);
  const { userName } = loginUserSchema.parse(req.body);
  const [user] = await db
    .update(userTable)
    .set({ name: userName })
    .where(eq(userTable.id, id))
    .returning();

  if (!user) {
    res.status(404).json({ message: "User not found" });
    return;
  }

  res.json(user);
};

export const createUserWithTasks = async (req: Request, res: Response) => {
  const { userName, tasks } = createUserWithTasksSchema.parse(req.body);
  const result = await db.transaction(async (tx) => {
    const [user] = await tx
      .insert(userTable)
      .values({ name: userName })
      .onConflictDoNothing({ target: userTable.name })
      .returning();

    if (!user) return null;

    const createdTasks = await tx
      .insert(tasksTable)
      .values(tasks.map(({ title }) => ({ title, userId: user.id })))
      .returning();

    return { user, tasks: createdTasks };
  });

  if (!result) {
    res.status(409).json({ message: "User already exists" });
    return;
  }

  res.status(201).json(result);
};

export const getUsersWithMinimumTasks = async (req: Request, res: Response) => {
  const { minTasks } = minimumTasksSchema.parse(req.query);
  const users = await db
    .select({
      id: userTable.id,
      name: userTable.name,
      taskCount: count(tasksTable.id),
    })
    .from(userTable)
    .innerJoin(tasksTable, eq(tasksTable.userId, userTable.id))
    .groupBy(userTable.id)
    .having(gte(count(tasksTable.id), minTasks))
    .orderBy(asc(userTable.id));

  res.json(users);
};

export const searchUsers = async (req: Request, res: Response) => {
  const { search } = userSearchSchema.parse(req.query);
  const escapedSearch = search.replace(/[\\%_]/g, "\\$&");
  const users = await db
    .select({ id: userTable.id, name: userTable.name })
    .from(userTable)
    .where(ilike(userTable.name, `%${escapedSearch}%`))
    .orderBy(asc(userTable.id))
    .limit(50);

  res.json(users);
};

export const getUsersWithAllTasksCompleted = async (req: Request, res: Response) => {
  const userTasks = db
    .select({ id: tasksTable.id })
    .from(tasksTable)
    .where(eq(tasksTable.userId, userTable.id));
  const activeTasks = db
    .select({ id: tasksTable.id })
    .from(tasksTable)
    .where(
      and(eq(tasksTable.userId, userTable.id), eq(tasksTable.completed, false)),
    );

  const users = await db
    .select()
    .from(userTable)
    .where(and(exists(userTasks), notExists(activeTasks)))
    .orderBy(asc(userTable.id));

  res.json(users);
};

export const getUsersTaskCounts = async (req: Request, res: Response) => {
  const users = await db
    .select({
      id: userTable.id,
      name: userTable.name,
      taskCount: count(tasksTable.id),
    })
    .from(userTable)
    .leftJoin(tasksTable, eq(tasksTable.userId, userTable.id))
    .groupBy(userTable.id)
    .orderBy(asc(userTable.id));

  res.json(users);
};

export const getUsersWithoutTasks = async (req: Request, res: Response) => {
  const userTasks = db
    .select({ id: tasksTable.id })
    .from(tasksTable)
    .where(eq(tasksTable.userId, userTable.id));

  const users = await db
    .select()
    .from(userTable)
    .where(notExists(userTasks))
    .orderBy(asc(userTable.id));

  res.json(users);
};

export const loginUser = async (req: Request, res: Response) => {
  const { userName } = loginUserSchema.parse(req.body);
  const [getUser] = await db
    .select()
    .from(userTable)
    .where(eq(userTable.name, userName));
  if (getUser) {
    res.json(getUser);
    return;
  }
  if (!getUser) {
    const [newUser] = await db
      .insert(userTable)
      .values({ name: userName })
      .onConflictDoNothing({ target: userTable.name })
      .returning();
    if (!newUser) {
      res.status(409).json({
        message: "User already exists",
      });
      return;
    }
    res.status(201).json(newUser);
  }
};
