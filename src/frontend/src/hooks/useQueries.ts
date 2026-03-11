import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Record_ } from "../backend.d";
import { useActor } from "./useActor";

export function useAllRecords() {
  const { actor, isFetching } = useActor();
  return useQuery<Record_[]>({
    queryKey: ["records", "all"],
    queryFn: async () => {
      if (!actor) return [];
      const records = await actor.getAllRecords();
      return [...records].sort((a, b) => Number(b.timestamp - a.timestamp));
    },
    enabled: !!actor && !isFetching,
  });
}

export function useRecordsByDateRange(
  startTs: bigint | null,
  endTs: bigint | null,
) {
  const { actor, isFetching } = useActor();
  return useQuery<Record_[]>({
    queryKey: ["records", "range", startTs?.toString(), endTs?.toString()],
    queryFn: async () => {
      if (!actor || startTs === null || endTs === null) return [];
      const records = await actor.getRecordsByDateRange(startTs, endTs);
      return [...records].sort((a, b) => Number(b.timestamp - a.timestamp));
    },
    enabled: !!actor && !isFetching && startTs !== null && endTs !== null,
  });
}

export function useIsAdmin() {
  const { actor, isFetching } = useActor();
  return useQuery<boolean>({
    queryKey: ["isAdmin"],
    queryFn: async () => {
      if (!actor) return false;
      return actor.isCallerAdmin();
    },
    enabled: !!actor && !isFetching,
  });
}

export function usePunchStatus(employeeId: string) {
  const { actor, isFetching } = useActor();
  return useQuery<boolean>({
    queryKey: ["punchStatus", employeeId],
    queryFn: async () => {
      if (!actor || !employeeId.trim()) return false;
      return actor.getPunchStatus(employeeId.trim());
    },
    enabled: !!actor && !isFetching && employeeId.trim().length > 0,
  });
}

export function usePunchMutation() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      staffName,
      employeeId,
      photoId,
      punchType,
    }: {
      staffName: string;
      employeeId: string;
      photoId: string;
      punchType: string;
    }) => {
      if (!actor) throw new Error("Not connected");
      await actor.punch(staffName, employeeId, photoId, punchType);
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["records"] });
      queryClient.invalidateQueries({
        queryKey: ["punchStatus", variables.employeeId],
      });
    },
  });
}
