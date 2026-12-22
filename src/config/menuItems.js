import {
  Bell,
  History,
  Home,
  MessageCircle,
  Search,
  Settings,
  TrendingUp,
  User,
  Users,
} from "lucide-react";

// The navigation menu lives here. To add an item, add one entry:
//   label  - text shown in the menu
//   icon   - a lucide-react icon component
//   path   - a route, or a function that receives the signed-in user
//   drawer - optional; also list it in the mobile account drawer
//            ({ order, label? }, lower order = higher up)
// The route itself still needs to exist in App.jsx.
const MENU_ITEMS = [
  { label: "Home", icon: Home, path: "/home" },
  { label: "Search", icon: Search, path: "/search" },
  { label: "Notification", icon: Bell, path: "/notification" },
  { label: "Yap", icon: MessageCircle, path: "/chat" },
  {
    label: "Yappers",
    icon: Users,
    path: (user) => `/friend/${user.username}/following`,
    drawer: { order: 2 },
  },
  { label: "History", icon: History, path: "/history", drawer: { order: 3, label: "History" } },
  { label: "Trending", icon: TrendingUp, path: "/trend", drawer: { order: 4 } },
  {
    label: "Profile",
    icon: User,
    path: (user) => `/profile/${user.username}`,
    drawer: { order: 1 },
  },
  { label: "Setting", icon: Settings, path: "/setting", drawer: { order: 5, label: "Settings" } },
];

const resolveItem = (item, user, label) => ({
  label,
  icon: item.icon,
  path: typeof item.path === "function" ? item.path(user) : item.path,
});

// Items whose path needs the user are skipped until someone is signed in.
const usable = (item, user) => Boolean(user) || typeof item.path !== "function";

export const getSidebarItems = (user) =>
  MENU_ITEMS.filter((item) => usable(item, user)).map((item) =>
    resolveItem(item, user, item.label),
  );

export const getDrawerItems = (user) =>
  MENU_ITEMS.filter((item) => item.drawer && usable(item, user))
    .sort((a, b) => a.drawer.order - b.drawer.order)
    .map((item) => resolveItem(item, user, item.drawer.label || item.label));
