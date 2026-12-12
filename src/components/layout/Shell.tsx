import { Outlet, useParams } from "react-router";
import { Sidebar } from "./Sidebar";

export function Shell() {
  const { wid } = useParams();
  return (
    <div className="flex h-screen">
      <Sidebar />
      <main className="flex-1 overflow-auto bg-[var(--color-bg)] p-6">
        <Outlet key={wid} />
      </main>
    </div>
  );
}
