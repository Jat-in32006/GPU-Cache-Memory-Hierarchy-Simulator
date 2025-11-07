
import { CircuitBoard } from "lucide-react";
import HelpPopover from "./help-popover";

export default function DashboardHeader() {
  return (
    <header className="sticky top-0 z-10 flex h-16 shrink-0 items-center gap-4 border-b border-white/10 bg-background/80 px-4 backdrop-blur-sm md:px-6">
      <nav className="flex w-full items-center gap-6 text-lg font-medium md:text-sm">
        <a
          href="#"
          className="flex items-center gap-2 font-headline text-lg font-semibold text-primary"
        >
          <CircuitBoard className="h-6 w-6" />
          <span className="">GPU CacheSim Dashboard</span>
        </a>
      </nav>
      <div className="flex items-center gap-4">
        <HelpPopover />
      </div>
    </header>
  );
}
