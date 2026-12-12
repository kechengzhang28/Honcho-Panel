import type { PropsWithChildren } from "react";
import { HonchoProvider } from "@/lib/HonchoProvider";

export function createQueryWrapper() {
  return function Wrapper({ children }: PropsWithChildren) {
    return <HonchoProvider queries={{ retry: false, gcTime: 0 }}>{children}</HonchoProvider>;
  };
}
