import { useCallback, useRef, useState } from "react";
import { configureApiUrl, testConnection, useApiAddress } from "@/lib/honcho";

export function useApiUrl() {
  return { apiUrl: useApiAddress(), saveApiUrl: configureApiUrl };
}

export function useConnectionTest() {
  const current = useRef(0);
  const [isTesting, setIsTesting] = useState(false);
  const [isConnected, setIsConnected] = useState<boolean | null>(null);

  const test = useCallback(async (url: string): Promise<boolean> => {
    const id = ++current.current;
    setIsTesting(true);
    setIsConnected(null);
    const ok = await testConnection(url);
    if (id === current.current) {
      setIsConnected(ok);
      setIsTesting(false);
    }
    return ok;
  }, []);

  const reset = useCallback(() => {
    current.current++;
    setIsTesting(false);
    setIsConnected(null);
  }, []);

  return { isTesting, isConnected, test, reset };
}
