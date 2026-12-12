import { useCallback, useEffect, useRef, useState } from "react";
import { configureApiUrl, testConnection, useApiAddress } from "@/lib/honcho";

export function useApiUrl() {
  return { apiUrl: useApiAddress(), saveApiUrl: configureApiUrl };
}

export function useConnectionTest() {
  const current = useRef<AbortController | null>(null);
  useEffect(() => () => current.current?.abort(), []);
  const [isTesting, setIsTesting] = useState(false);
  const [isConnected, setIsConnected] = useState<boolean | null>(null);

  const test = useCallback(async (url: string): Promise<boolean> => {
    current.current?.abort();
    const controller = new AbortController();
    current.current = controller;
    setIsTesting(true);
    setIsConnected(null);
    const ok = await testConnection(url, controller.signal);
    if (!controller.signal.aborted) {
      current.current = null;
      setIsConnected(ok);
      setIsTesting(false);
    }
    return ok;
  }, []);

  const reset = useCallback(() => {
    current.current?.abort();
    current.current = null;
    setIsTesting(false);
    setIsConnected(null);
  }, []);

  return { isTesting, isConnected, test, reset };
}
