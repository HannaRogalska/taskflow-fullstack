import { z } from "zod";
export const taskIdSchema = z.object({
  id: z.coerce.number().int().positive().max(2147483647),
});

export const taskLookupSchema = z.object({
  taskIds: z.array(z.number().int().positive().max(2147483647)).min(1).max(50),
});

export const updateTasksBatchSchema = taskLookupSchema.extend({
  completed: z.boolean(),
});

export const createTaskSchema = z.object({
  title: z.string().trim().min(3),
});
export const createTasksBatchSchema = z.object({
  tasks: z.array(createTaskSchema).min(1).max(20),
});
export const updateTaskSchema = z.object({
  completed: z.boolean(),
});
export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
});

export const taskFilterSchema = z.object({
  completed: z.enum(["true", "false"]).optional(),
  search: z.string().trim().min(1).optional(),
  sort: z.enum(["id", "title"]).default("id"),
  order: z.enum(["asc", "desc"]).default("asc"),
});
export const taskSearchSchema = z.object({
  search: z.string().trim().min(1),
});

export const recentTasksSchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(5),
});

export const taskCursorSchema = z.object({
  afterId: z.coerce.number().int().min(0).max(2147483647).default(0),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});
