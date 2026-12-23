import { z } from "zod";
import { createTasksBatchSchema } from "./task-validator.js";

export const loginUserSchema = z.object({
  userName: z.string().trim().min(1).max(50),
});

export const userIdSchema = z.object({
  id: z.coerce.number().int().positive().max(2147483647),
});

export const createUserWithTasksSchema = loginUserSchema.extend({
  tasks: createTasksBatchSchema.shape.tasks,
});

export const userSearchSchema = z.object({
  search: z.string().trim().min(1).max(50),
});

export const minimumTasksSchema = z.object({
  minTasks: z.coerce.number().int().min(1).max(2147483647).default(3),
});
