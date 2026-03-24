"use client";

import { ADMIN_TOKEN_STORAGE_KEY } from "@/lib/admin-auth/storage";
import { PATHS } from "@/lib/paths";
import { type UserRole } from "@/types/roles";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Menu, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Sidebar } from "./sidebar";

const ADMIN_ROLE: UserRole = "admin";

export function AdminDashboardShell({
  email,
  children,
}: {
  email: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  function handleSignOut() {
    if (typeof window !== "undefined") {
      localStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
    }
    router.push(PATHS.admin.login);
    router.refresh();
  }

  return (
    <div className="flex min-h-screen w-full bg-gradient-to-br from-muted/40 via-background to-muted/30 dark:from-background dark:via-background dark:to-primary/[0.03]">
      <Sidebar
        scope="admin"
        role={ADMIN_ROLE}
        userEmail={email}
        className="sticky top-0 hidden h-screen md:flex"
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-14 items-center justify-end gap-2 border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/80 md:px-6">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="md:hidden"
                aria-label="Open navigation"
              >
                <Menu className="h-4 w-4" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 p-0">
              <SheetHeader className="sr-only">
                <SheetTitle>Navigation</SheetTitle>
              </SheetHeader>
              <Sidebar
                scope="admin"
                role={ADMIN_ROLE}
                userEmail={email}
                className="w-full border-0"
                collapsible={false}
                onNavigate={() => setOpen(false)}
              />
            </SheetContent>
          </Sheet>

          <ThemeToggle />
          <Button variant="outline" size="sm" onClick={handleSignOut}>
            <LogOut className="mr-2 h-4 w-4" />
            Sign out
          </Button>
        </header>
        <main className="flex-1 overflow-auto bg-gradient-to-b from-transparent to-muted/10 p-4 dark:to-transparent md:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
