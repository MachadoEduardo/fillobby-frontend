import { useQuery } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";

function isInviteNotFound(error: unknown) {
  return error instanceof ApiError && error.code === "INVITE_NOT_FOUND";
}

export function useInvite(code: string | undefined) {
  const { data, error, isLoading } = useQuery({
    queryKey: queryKeys.invites.detail(code ?? ""),
    queryFn: () => api.groups.getInvite(code ?? ""),
    enabled: Boolean(code),
    retry: (failures, error) => !isInviteNotFound(error) && failures < 1,
  });

  return { groupName: data?.groupName, isLoading, isInvalid: isInviteNotFound(error) };
}
