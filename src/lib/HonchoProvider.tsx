import { type DefaultOptions, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createContext, type PropsWithChildren, useContext, useState } from "react";
import { createPanelClient, getBaseUrl, useApiAddress } from "./honcho";

const Context = createContext<ReturnType<typeof createPanelClient> | null>(null);

export function useHoncho() {
  const client = useContext(Context);
  if (!client) throw new Error("HonchoProvider is missing");
  return client;
}

type Props = PropsWithChildren<{ queries?: DefaultOptions["queries"] }>;

export function HonchoProvider(props: Props) {
  const url = getBaseUrl(useApiAddress());
  // Remount local UI state and both clients together. Late responses stay in the old cache.
  return <Connection key={url} url={url} {...props} />;
}

function Connection({ url, children, queries }: Props & { url: string }) {
  const [client] = useState(() => createPanelClient(url));
  const [cache] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30000,
            gcTime: 300000,
            retry: (count, error) => {
              if (
                "status" in error &&
                typeof error.status === "number" &&
                error.status >= 400 &&
                error.status < 500
              )
                return false;
              return count < 3;
            },
            ...queries,
          },
        },
      }),
  );
  return (
    <Context.Provider value={client}>
      <QueryClientProvider client={cache}>{children}</QueryClientProvider>
    </Context.Provider>
  );
}
