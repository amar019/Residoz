import React, { useEffect, useRef } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { PublicNavbar } from "./PublicNavbar";
import { PublicFooter } from "./PublicFooter";

export const PublicLayout: React.FC = () => {
  const location = useLocation();
  const scrollRef = useRef<HTMLDivElement>(null);
  const hideFooter = location.pathname.startsWith("/list-your-pg");

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [location.pathname]);

  return (
    <div
      id="public-scroll-container"
      ref={scrollRef}
      className="h-full w-full overflow-y-auto overflow-x-hidden flex flex-col bg-[#FDFCF8] custom-scrollbar selection:bg-[#28513D]/15 selection:text-[#19382A]"
    >
      <PublicNavbar />
      <main className="flex-1 w-full relative z-0 animate-page-enter">
        <Outlet />
      </main>
      {!hideFooter && <PublicFooter />}
    </div>
  );
};

