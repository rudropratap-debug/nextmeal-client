
import { useEffect, useState } from "react";
import {
    createBrowserRouter,
    RouterProvider,
    Navigate
} from "react-router";

import { onAuthStateChanged } from "firebase/auth";
import { auth } from "./firebase";

import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";

import DonorDashboard from "./pages/dashboards/DonorDashboard";
import OrganizationDashboard from "./pages/dashboards/OrganizationDashboard";
import AdminDashboard from "./pages/dashboards/AdminDashboard";

// Protected Route
function ProtectedRoute({ allowedRole, children }) {
    const [loading, setLoading] = useState(true);
    const [role, setRole] = useState(null);

    useEffect(() => {
        let active = true;

        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (!user) {
                if (active) {
                    setRole(null);
                    setLoading(false);
                }
                return;
            }

            try {
                const token = await user.getIdToken();

                const response = await fetch(
                    "https://nextmeal-server-wjba.onrender.com/api/auth/me",
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error("Could not verify user role");
                }

                if (active) {
                    setRole(data.user.role);
                }

            } catch (error) {
                console.error("Route protection error:", error);

                if (active) {
                    setRole(null);
                }

            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        });

        return () => {
            active = false;
            unsubscribe();
        };
    }, []);

    if (loading) {
        return <div style={{ padding: "40px", textAlign: "center" }}>
            Loading...
        </div>;
    }

    if (!role) {
        return <Navigate to="/" replace />;
    }

    if (role !== allowedRole) {
        const dashboardRoutes = {
            donor: "/donor-dashboard",
            organization: "/organization-dashboard",
            admin: "/admin-dashboard"
        };

        return (
            <Navigate
                to={dashboardRoutes[role] || "/"}
                replace
            />
        );
    }

    return children;
}

// Application Routes
const router = createBrowserRouter([
    {
        path: "/",
        Component: Login
    },
    {
        path: "/register",
        Component: Register
    },
    {
        path: "/donor-dashboard",
        element: (
            <ProtectedRoute allowedRole="donor">
                <DonorDashboard />
            </ProtectedRoute>
        )
    },
    {
        path: "/organization-dashboard",
        element: (
            <ProtectedRoute allowedRole="organization">
                <OrganizationDashboard />
            </ProtectedRoute>
        )
    },
    {
        path: "/admin-dashboard",
        element: (
            <ProtectedRoute allowedRole="admin">
                <AdminDashboard />
            </ProtectedRoute>
        )
    }
]);

function App() {
    return <RouterProvider router={router} />;
}

export default App;
