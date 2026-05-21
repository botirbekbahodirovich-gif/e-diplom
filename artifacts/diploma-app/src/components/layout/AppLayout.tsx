import * as React from "react";
import { Link, useLocation } from "wouter";
import { LayoutDashboard, FileBadge, CheckCircle, GraduationCap, Building2 } from "lucide-react";
import { cn } from "@/lib/utils";

const navigation = [
  { name: "Bosh sahifa", href: "/", icon: LayoutDashboard },
  { name: "Barcha diplomlar", href: "/diplomas", icon: FileBadge },
  { name: "Diplom berish", href: "/issue", icon: GraduationCap },
  { name: "Diplom tekshirish", href: "/verify", icon: CheckCircle },
];

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <aside className="hidden w-64 overflow-y-auto border-r border-border bg-card md:block">
        <div className="flex h-16 shrink-0 items-center gap-2 border-b border-border px-6">
          <Building2 className="h-6 w-6 text-primary" />
          <span className="text-lg font-serif font-bold text-foreground tracking-tight">DiplomaChain</span>
        </div>
        <nav className="flex flex-1 flex-col px-4 py-4 space-y-1">
          {navigation.map((item) => {
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  "group flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors hover-elevate no-default-hover-elevate",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <item.icon
                  className={cn(
                    "h-5 w-5 shrink-0",
                    isActive ? "text-primary-foreground" : "text-muted-foreground group-hover:text-foreground"
                  )}
                  aria-hidden="true"
                />
                {item.name}
              </Link>
            );
          })}
        </nav>
      </aside>

      <main className="flex flex-1 flex-col overflow-y-auto">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-border bg-card px-8 md:hidden">
          <div className="flex items-center gap-2">
            <Building2 className="h-6 w-6 text-primary" />
            <span className="text-lg font-serif font-bold text-foreground">DiplomaChain</span>
          </div>
        </header>
        <div className="flex-1 p-8">
          <div className="mx-auto max-w-6xl">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
