import { Toaster } from "@/components/ui/sonner";
import {
  Link,
  Outlet,
  RouterProvider,
  createRootRoute,
  createRoute,
  createRouter,
  useLocation,
} from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";
import { useEmployeeProfile } from "./hooks/useEmployeeProfile";
import { AdminPage } from "./pages/AdminPage";
import { PunchInPage } from "./pages/PunchInPage";

function Navbar() {
  const location = useLocation();
  const isAdmin = location.pathname.startsWith("/admin");
  const { isLoggedIn, profile } = useEmployeeProfile();

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-card/80 backdrop-blur-md">
      <div className="container mx-auto flex h-14 items-center justify-between px-4 md:px-6">
        <Link to="/" className="flex items-center gap-2.5">
          <img
            src="/assets/uploads/talentgrade-logo-1.jpg"
            alt="TalentGrade"
            style={{ height: "28px", objectFit: "contain" }}
          />
        </Link>
        <nav className="flex items-center gap-1">
          {isLoggedIn && profile && (
            <span className="hidden sm:flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-punch-in" />
              {profile.name}
            </span>
          )}
          <Link
            to="/"
            data-ocid="nav.punch_in_link"
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              !isAdmin
                ? "bg-primary/15 text-primary"
                : "text-muted-foreground hover:text-foreground hover:bg-accent"
            }`}
          >
            Punch In
          </Link>
          <Link
            to="/admin"
            data-ocid="nav.admin_link"
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              isAdmin
                ? "bg-primary/15 text-primary"
                : "text-muted-foreground hover:text-foreground hover:bg-accent"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin
          </Link>
        </nav>
      </div>
    </header>
  );
}

function RootLayout() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main>
        <Outlet />
      </main>
      <footer className="mt-16 border-t border-border py-6 text-center text-xs text-muted-foreground">
        <span>
          &copy; {new Date().getFullYear()} TalentGrade. All rights reserved.
        </span>
      </footer>
      <Toaster richColors theme="dark" position="bottom-right" />
    </div>
  );
}

const rootRoute = createRootRoute({
  component: RootLayout,
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: PunchInPage,
});

const adminRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/admin",
  component: AdminPage,
});

const routeTree = rootRoute.addChildren([indexRoute, adminRoute]);

const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

export default function App() {
  return <RouterProvider router={router} />;
}
