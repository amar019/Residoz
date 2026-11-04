import React from "react";
import { Outlet, useLocation } from "react-router-dom";
import { PublicNavbar } from "./PublicNavbar";
import { PublicFooter } from "./PublicFooter";

export const PublicLayout: React.FC = () => {
  const location = useLocation();
  const hideFooter = location.pathname.startsWith("/list-your-pg");

  return (
    <div className="h-full w-full overflow-y-auto flex flex-col bg-[#FAFAF8] custom-scrollbar selection:bg-[#285F49]/15 selection:text-[#17372A]">
      <PublicNavbar />
      <main className="flex-1 w-full animate-page-enter">
        <Outlet />
      </main>
      {!hideFooter && <PublicFooter />}
    </div>
  );
};

