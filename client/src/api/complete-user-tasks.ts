import { api } from "./axios/axios-instance";

export const completeUserTasks = async (userId: number) => {
  const response = await api.patch<{ updatedCount: number }>(
    `/api/users/${userId}/tasks/complete`,
  );
  return response.data;
};
