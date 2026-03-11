import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { UserProfile } from "../backend.d";
import { useActor } from "./useActor";
import { useInternetIdentity } from "./useInternetIdentity";

export function useEmployeeProfile() {
  const { login, clear, identity, loginStatus, isInitializing } =
    useInternetIdentity();
  const { actor, isFetching } = useActor();
  const queryClient = useQueryClient();

  const isLoggedIn = !!identity;
  const isLoggingIn = loginStatus === "logging-in";

  const profileQuery = useQuery<UserProfile | null>({
    queryKey: ["employeeProfile"],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getCallerUserProfile();
    },
    enabled: isLoggedIn && !!actor && !isFetching,
  });

  const saveMutation = useMutation({
    mutationFn: async (profile: UserProfile) => {
      if (!actor) throw new Error("Not connected");
      await actor.saveCallerUserProfile(profile);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employeeProfile"] });
    },
  });

  const saveProfile = (name: string, employeeId: string) => {
    saveMutation.mutate({ name, employeeId });
  };

  return {
    isLoggedIn,
    isInitializing,
    isLoggingIn,
    isLoadingProfile: profileQuery.isLoading,
    profile: profileQuery.data ?? null,
    login,
    logout: clear,
    saveProfile,
    isSavingProfile: saveMutation.isPending,
    saveProfileError: saveMutation.error,
  };
}
