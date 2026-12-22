import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { ArrowLeft, Bookmark, Heart } from "lucide-react";

const tabs = [
  { to: "favorites", label: "Favorites", Icon: Bookmark },
  { to: "likes", label: "Likes", Icon: Heart },
];

export default function History() {
  const navigate = useNavigate();

  return (
    <div className="w-full">
      <div className="sticky top-0 z-10 border-b border-black/10 bg-white/70 backdrop-blur-xl dark:border-white/10 dark:bg-[#050508]/70">
        <div className="flex h-[53px] items-center gap-6 px-4">
          <button
            onClick={() => navigate(-1)}
            aria-label="Go back"
            className="rounded-full p-2 transition-colors hover:bg-black/5 dark:hover:bg-white/10"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="text-lg font-bold text-neutral-900 dark:text-neutral-100">History</h1>
        </div>

        <div className="flex" role="tablist">
          {tabs.map(({ to, label, Icon }) => {
            return (
              <NavLink
                key={to}
                to={to}
                replace
                className={({ isActive }) =>
                  `relative flex flex-1 items-center justify-center gap-2 py-3.5 text-sm transition-colors hover:bg-black/5 dark:hover:bg-white/5 ${
                    isActive
                      ? "font-bold text-neutral-900 dark:text-neutral-100"
                      : "font-medium text-neutral-500 dark:text-neutral-400"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className={`h-4 w-4 ${isActive ? "fill-current" : ""}`} />
                    {label}
                    {isActive && (
                      <span className="absolute bottom-0 h-1 w-16 rounded-full bg-indigo-500" />
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </div>
      <Outlet />
    </div>
  );
}
