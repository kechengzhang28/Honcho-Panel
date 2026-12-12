import { ConnectionError, HonchoError, TimeoutError } from "@honcho-ai/sdk";
import {
  type DefaultOptions,
  QueryCache,
  QueryClient,
  QueryClientProvider,
  type UseQueryOptions,
  useQuery,
} from "@tanstack/react-query";
import { createContext, type PropsWithChildren, useContext, useState } from "react";
import { createPanelClient, useApiAddress } from "./honcho";

type PanelClient = ReturnType<typeof createPanelClient>;
const Context = createContext<{ url: string; client: PanelClient } | null>(null);

function useConnection() {
  const connection = useContext(Context);
  if (!connection) throw new Error("HonchoProvider is missing");
  return connection;
}

export function useHoncho() {
  return useConnection().client;
}

export function isTransient(error: unknown) {
  return (
    error instanceof TimeoutError ||
    error instanceof ConnectionError ||
    (error instanceof HonchoError && [500, 502, 503, 504].includes(error.status))
  );
}

export function usePanelQuery<T>({
  queryFn,
  ...options
}: Omit<UseQueryOptions<T>, "queryFn"> & { queryFn: (client: PanelClient) => Promise<T> }) {
  const { url } = useConnection();
  const query = useQuery({
    ...options,
    queryFn: async ({ client, queryKey, signal }) => {
      // Let an immediate StrictMode unmount cancel before dispatching HTTP.
      await Promise.resolve();
      signal.throwIfAborted();
      // TanStack resets this per fetch, including manual and background refreshes.
      const retry = client.getQueryState(queryKey)?.fetchFailureCount;
      return queryFn(createPanelClient(url, { retry: !!retry, signal }));
    },
  });
  const blockingError = query.isError && !(query.isRefetchError && isTransient(query.error));
  return { ...query, blockingError, data: blockingError ? undefined : query.data };
}

type Props = PropsWithChildren<{ queries?: DefaultOptions["queries"] }>;

export function HonchoProvider(props: Props) {
  const url = useApiAddress();
  // Remount the UI and cache together. Late responses stay in the old cache.
  return <Connection key={url} url={url} {...props} />;
}

function Connection({ url, children, queries }: Props & { url: string }) {
  const [connection] = useState(() => ({ url, client: createPanelClient(url) }));
  const [cache] = useState(
    () =>
      new QueryClient({
        queryCache: new QueryCache({
          onError(error, query) {
            // Keep the error for the UI, but never fall back to rejected data
            // if the next refresh also fails (e.g. 403 followed by 503).
            if (query.state.data !== undefined && !isTransient(error)) {
              query.setState({ data: undefined, dataUpdatedAt: 0 });
            }
          },
        }),
        defaultOptions: {
          queries: {
            staleTime: 30000,
            gcTime: 300000,
            // Local servers can be reachable even when the browser reports offline.
            networkMode: "always",
            refetchOnReconnect: true,
            retry: (count, error) => count === 0 && isTransient(error),
            retryDelay: (_, error) => (error instanceof TimeoutError ? 0 : 1000),
            ...queries,
          },
          mutations: { networkMode: "always", retry: false },
        },
      }),
  );
  return (
    <Context.Provider value={connection}>
      <QueryClientProvider client={cache}>{children}</QueryClientProvider>
    </Context.Provider>
  );
}
