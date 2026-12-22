import { useDeleteMe } from "@strengthbase/api-client";
import { useCallback, useSyncExternalStore } from "react";
import { useAuth0 } from "react-native-auth0";
import { useSWRConfig } from "swr";
import { clearTimerNotifications } from "./TimerCountdownProvider";

// True while an account is being deleted. Deleting clears the cached user
// before the session is gone, which AuthenticatedRouter would otherwise read as
// a new user and show "Finish your account" for.
let deletingAccount = false;
const listeners = new Set<() => void>();
const setDeletingAccount = (value: boolean) => {
  deletingAccount = value;
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useDeletingAccount = () =>
  useSyncExternalStore(subscribe, () => deletingAccount);

export const useDeleteAccount = () => {
  const { clearCredentials, clearSession } = useAuth0();
  const { mutate } = useSWRConfig();
  const { send: deleteMe, isLoading } = useDeleteMe();

  const deleteAccount = useCallback(async () => {
    setDeletingAccount(true);
    try {
      await deleteMe();
    } catch (err) {
      setDeletingAccount(false);
      throw err;
    }
    try {
      await clearTimerNotifications();
      await clearCredentials().catch(() => clearSession());
      await mutate(() => true, undefined, { revalidate: false });
    } finally {
      setDeletingAccount(false);
    }
  }, [clearCredentials, clearSession, deleteMe, mutate]);

  return { deleteAccount, deleting: isLoading };
};
