import type { ReactNode } from "react";

export default function Page({ children }: { children: ReactNode }) {
  return <div className="py-10 flex flex-col gap-6 flex-1">{children}</div>;
}
