import { useCallback, useEffect, useRef, useState } from "react";
import { type ConnectionProbeResult, probeConnection } from "@/lib/honcho";

export type ConnectionFailure = Exclude<ConnectionProbeResult, { ok: true }>;

export function useConnectionTest() {
  const current = useRef<AbortController | null>(null);
  useEffect(() => () => current.current?.abort(), []);
  const [isTesting, setIsTesting] = useState(false);
  const [isConnected, setIsConnected] = useState<boolean | null>(null);
  const [failure, setFailure] = useState<ConnectionFailure | null>(null);

  const test = useCallback(async (url: string): Promise<boolean> => {
    current.current?.abort();
    const controller = new AbortController();
    current.current = controller;
    setIsTesting(true);
    setIsConnected(null);
    setFailure(null);
    const result = await probeConnection(url, controller.signal);
    if (!controller.signal.aborted) {
      current.current = null;
      setIsConnected(result.ok);
      setFailure(result.ok ? null : result);
      setIsTesting(false);
    }
    return result.ok;
  }, []);

  const reset = useCallback(() => {
    current.current?.abort();
    current.current = null;
    setIsTesting(false);
    setIsConnected(null);
    setFailure(null);
  }, []);

  return { isTesting, isConnected, failure, test, reset };
}
