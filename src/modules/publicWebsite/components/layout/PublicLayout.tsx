import React from "react";
import { Outlet } from "react-router-dom";
import { PublicNavbar } from "./PublicNavbar";
import { PublicFooter } from "./PublicFooter";

export const PublicLayout: React.FC = () => {
  return (
    <div className="h-full w-full overflow-y-auto flex flex-col bg-[#FAFAF8] custom-scrollbar selection:bg-[#285F49]/15 selection:text-[#17372A]">
      <PublicNavbar />
      <main className="flex-1 w-full animate-page-enter">
        <Outlet />
      </main>
      <PublicFooter />
    </div>
  );
};

