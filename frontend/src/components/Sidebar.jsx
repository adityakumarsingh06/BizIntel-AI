// import { NavLink } from "react-router-dom";

// import {
//   LayoutDashboard,
//   Users,
//   Package,
//   ShoppingCart,
//   ChartNoAxesCombined
// } from "lucide-react";

// const menuItems = [
//   {
//     name: "Dashboard",
//     path: "/",
//     icon: LayoutDashboard
//   },
//   {
//     name: "Customers",
//     path: "/customers",
//     icon: Users
//   },
//   {
//     name: "Products",
//     path: "/products",
//     icon: Package
//   },
//   {
//     name: "Sales",
//     path: "/sales",
//     icon: ShoppingCart
//   }
// ];

// export default function Sidebar() {
//   return (
//     <aside className="w-full md:w-64 bg-slate-900 text-white p-6 md:min-h-screen">

//       <div className="flex items-center gap-3 mb-10">
//         <ChartNoAxesCombined
//           size={30}
//           className="text-indigo-400"
//         />

//         <h1 className="text-2xl font-bold">
//           BizIntel AI
//         </h1>
//       </div>

//       <p className="text-xs text-slate-400 mb-4">
//         WORKSPACE
//       </p>

//       <nav className="space-y-3">

//         {menuItems.map((item) => {
//           const Icon = item.icon;

//           return (
//             <NavLink
//               key={item.path}
//               to={item.path}
//               end={item.path === "/"}
//               className={({ isActive }) =>
//                 `flex items-center gap-3 p-3 rounded-lg transition ${
//                   isActive
//                     ? "bg-indigo-600 text-white"
//                     : "text-slate-300 hover:bg-slate-800"
//                 }`
//               }
//             >
//               <Icon size={20} />
//               {item.name}
//             </NavLink>
//           );
//         })}

//       </nav>

//     </aside>
//   );
// }

import { useState } from "react";
import { Bot } from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";
import { Brain } from "lucide-react";
import { Network } from "lucide-react";
import { Sparkles } from "lucide-react";
import { Database } from "lucide-react";
import {
    LayoutDashboard,
    Users,
    Package,
    ShoppingCart,
    ChartNoAxesCombined,
    LogOut,
    CircleUser,
    UploadCloud,
    BarChart3
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

const menuItems = [
    {
        name: "Dashboard",
        path: "/",
        icon: LayoutDashboard
    },
    {
        name: "Customers",
        path: "/customers",
        icon: Users
    },
    {
        name: "Products",
        path: "/products",
        icon: Package
    },
    {
        name: "Sales",
        path: "/sales",
        icon: ShoppingCart
    },
    {
        name: "Upload Dataset",
        path: "/upload",
        icon: UploadCloud
    },
    {
        name: "Analytics",
        path: "/analytics",
        icon: BarChart3
    },
    {
    name: "AI Assistant",
    path: "/ai-chat",
    icon: Bot
    },
    {
    name: "Machine Learning",
    path: "/ml-dashboard",
    icon: Brain
    },
    {
    name: "Deep Learning",
    path: "/dl-dashboard",
    icon: Network
    },
    {
    name: "AI Predictions",
    path: "/predictions",
    icon: Sparkles
    },
    {
    name: "Dataset AI Analysis",
    path: "/dataset-ai",
    icon: Database
    }


];

export default function Sidebar() {

    const { user, logout } = useAuth();

    const navigate = useNavigate();

    const [error, setError] = useState("");

    const handleLogout = async () => {

        setError("");

        try {

            await logout();

            navigate("/login", { replace: true });

        } catch (err) {

            setError("Logout failed. Please try again.");

        }
    };

    return (

        <aside className="w-full md:w-64 bg-slate-900 text-white p-6 md:min-h-screen flex flex-col">

            <div className="flex items-center gap-3 mb-10">

                <ChartNoAxesCombined
                    size={30}
                    className="text-indigo-400"
                />

                <h1 className="text-2xl font-bold">
                    BizIntel AI
                </h1>

            </div>

            <p className="text-xs text-slate-400 mb-4">
                WORKSPACE
            </p>

            <nav className="space-y-3 flex-1">

                {menuItems.map((item) => {

                    const Icon = item.icon;

                    return (

                        <NavLink
                            key={item.path}
                            to={item.path}
                            end={item.path === "/"}
                            className={({ isActive }) =>
                                `flex items-center gap-3 p-3 rounded-lg transition ${
                                    isActive
                                        ? "bg-indigo-600 text-white"
                                        : "text-slate-300 hover:bg-slate-800"
                                }`
                            }
                        >

                            <Icon size={20} />
                            {item.name}

                        </NavLink>

                    );

                })}

            </nav>

            <div className="border-t border-slate-700 pt-5 mt-8">

                <div className="flex items-center gap-3 mb-5">

                    <CircleUser size={32} />

                    <div className="min-w-0">

                        <p className="font-medium truncate">
                            {user?.name}
                        </p>

                        <p className="text-xs text-slate-400 truncate">
                            {user?.email}
                        </p>

                    </div>

                </div>

                <button
                    onClick={handleLogout}
                    className="flex items-center gap-3 text-red-400 hover:bg-slate-800 p-3 rounded-lg w-full"
                >

                    <LogOut size={20} />
                    Logout

                </button>

                {error && (
                    <p className="text-xs text-red-400 mt-2">
                        {error}
                    </p>
                )}

            </div>

        </aside>

    );
}