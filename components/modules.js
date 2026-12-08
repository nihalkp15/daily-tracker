import { I } from "./ui";
import Dashboard from "./Dashboard";
import Tasks from "./Tasks";
import Money from "./Money";
import Health from "./Health";
import Log from "./Log";
import Admin from "./Admin";

export const MODULES = [
  { id: "dashboard", label: "Dashboard", icon: I.grid, View: Dashboard },
  { id: "tasks", label: "Tasks", icon: I.check, View: Tasks },
  { id: "money", label: "Money", icon: I.wallet, View: Money },
  { id: "health", label: "Health", icon: I.heart, View: Health },
  { id: "log", label: "Daily log", icon: I.pulse, View: Log },
  { id: "admin", label: "Admin", icon: I.gear, View: Admin },
];