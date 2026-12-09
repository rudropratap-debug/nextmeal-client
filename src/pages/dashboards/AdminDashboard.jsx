
import { useState, useEffect } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { useNavigate } from "react-router";
import { auth } from "../../firebase";
import "../../styles/dashboard.css";

function AdminDashboard() {
    const navigate = useNavigate();

    const [activePage, setActivePage] = useState("Overview");
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [updatingId, setUpdatingId] = useState(null);
    const [error, setError] = useState("");
    const [selectedAction, setSelectedAction] = useState(null);

    // Fetch all requests from backend
    const fetchRequests = async (user) => {
        try {
            const token = await user.getIdToken();

            const response = await fetch(
                "https://nextmeal-server-wjba.onrender.com/api/admin/requests",
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Could not load requests.");
            }

            const formattedRequests = data.requests.map(request => ({
                id: request.request_id,
                foodId: request.food_id,
                food: request.food_name,
                category: request.category,
                quantity: `${request.quantity} ${request.unit}`,
                donor: request.donor_name,
                organization: request.organization_name,
                date: String(request.requested_at).slice(0, 10),
                status: request.status
            }));

            setRequests(formattedRequests);
            setError("");

        } catch (error) {
            console.error("Fetch requests error:", error);
            setError(error.message);
        }
    };

    // Restore Firebase login before loading requests
    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (!user) {
                navigate("/");
                return;
            }

            setLoading(true);
            await fetchRequests(user);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [navigate]);

    // Ask for confirmation before updating
    const confirmAction = (id, newStatus) => {
        setSelectedAction({
            id,
            status: newStatus
        });
    };

    // Update request status
    const handleRequest = async () => {
        if (!selectedAction) return;

        const { id, status: newStatus } = selectedAction;

        try {
            setUpdatingId(id);
            setError("");

            const user = auth.currentUser;

            if (!user) {
                throw new Error("Please log in again.");
            }

            const token = await user.getIdToken();

            const response = await fetch(
                `https://nextmeal-server-wjba.onrender.com/api/admin/requests/${id}/status`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        status: newStatus
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Could not update request.");
            }

            setSelectedAction(null);
            await fetchRequests(user);

        } catch (error) {
            console.error("Update request error:", error);
            setError(error.message);

        } finally {
            setUpdatingId(null);
        }
    };

    // Sign out
    const handleLogout = async () => {
        await signOut(auth);
        navigate("/");
    };

    // Request statistics
    const pendingRequests = requests.filter(
        request => request.status === "pending"
    );

    const approvedRequests = requests.filter(
        request => request.status === "approved"
    );

    const rejectedRequests = requests.filter(
        request => request.status === "rejected"
    );

    const distributedRequests = requests.filter(
        request => request.status === "distributed"
    );

    // Confirmation popup content
    const confirmationDetails = {
        approved: {
            title: "Approve Request?",
            message: "Are you sure you want to approve this food request?",
            button: "Yes, Approve"
        },
        rejected: {
            title: "Reject Request?",
            message: "Are you sure you want to reject this food request? The food will become available again if it has not expired.",
            button: "Yes, Reject"
        },
        distributed: {
            title: "Confirm Distribution?",
            message: "Have you confirmed that this food has been distributed to the organization?",
            button: "Yes, Mark Distributed"
        }
    };

    const currentConfirmation = selectedAction
        ? confirmationDetails[selectedAction.status]
        : null;

    // Request table
    const renderRequests = (requestList, showActions = false) => {
        if (requestList.length === 0) {
            return <p className="empty-message">No requests found.</p>;
        }

        return (
            <div className="table-container">
                <table className="dashboard-table">
                    <thead>
                        <tr>
                            <th>Food</th>
                            <th>Quantity</th>
                            <th>Donor</th>
                            <th>Organization</th>
                            <th>Date</th>
                            <th>Status</th>
                            {showActions && <th>Actions</th>}
                        </tr>
                    </thead>

                    <tbody>
                        {requestList.map(request => (
                            <tr key={request.id}>
                                <td>
                                    <strong>{request.food}</strong>
                                    <small>{request.category}</small>
                                </td>

                                <td>{request.quantity}</td>
                                <td>{request.donor}</td>
                                <td>{request.organization}</td>
                                <td>{request.date}</td>

                                <td>
                                    <span className={`status-badge ${request.status}`}>
                                        {request.status}
                                    </span>
                                </td>

                                {showActions && (
                                    <td>
                                        {request.status === "pending" && (
                                            <div className="action-buttons">
                                                <button
                                                    className="approve-btn"
                                                    disabled={updatingId === request.id}
                                                    onClick={() => confirmAction(request.id, "approved")}
                                                >
                                                    Approve
                                                </button>

                                                <button
                                                    className="reject-btn"
                                                    disabled={updatingId === request.id}
                                                    onClick={() => confirmAction(request.id, "rejected")}
                                                >
                                                    Reject
                                                </button>
                                            </div>
                                        )}

                                        {request.status === "approved" && (
                                            <button
                                                className="approve-btn"
                                                disabled={updatingId === request.id}
                                                onClick={() => confirmAction(request.id, "distributed")}
                                            >
                                                Mark Distributed
                                            </button>
                                        )}

                                        {updatingId === request.id && (
                                            <small>Updating...</small>
                                        )}
                                    </td>
                                )}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        );
    };

    return (
        <div className="dashboard-layout">

            {/* Sidebar */}
            <aside className="dashboard-sidebar">
                <h2 className="dashboard-logo">NextMeal</h2>
                <p className="sidebar-role">ADMIN PANEL</p>

                <nav className="sidebar-nav">
                    {["Overview", "Food Requests", "Distributed Food"].map(page => (
                        <button
                            key={page}
                            className={activePage === page ? "active" : ""}
                            onClick={() => setActivePage(page)}
                        >
                            {page}
                        </button>
                    ))}
                </nav>

                <button className="logout-btn" onClick={handleLogout}>
                    Sign Out
                </button>
            </aside>

            {/* Main Content */}
            <main className="dashboard-main">

                <header className="dashboard-header">
                    <div>
                        <h1>
                            {activePage === "Overview"
                                ? "Admin Overview"
                                : activePage}
                        </h1>

                        <p>Manage food redistribution activities.</p>
                    </div>

                    <div className="dashboard-user">
                        <strong>Admin</strong>
                        <span>Administrator</span>
                    </div>
                </header>

                {error && (
                    <p className="error-message">{error}</p>
                )}

                {loading ? (
                    <p>Loading dashboard...</p>
                ) : (
                    <>
                        {/* Overview */}
                        {activePage === "Overview" && (
                            <>
                                <section className="dashboard-stats">

                                    <div className="stat-card">
                                        <p>Total Requests</p>
                                        <h2>{requests.length}</h2>
                                    </div>

                                    <div className="stat-card">
                                        <p>Pending Requests</p>
                                        <h2>{pendingRequests.length}</h2>
                                    </div>

                                    <div className="stat-card">
                                        <p>Approved Requests</p>
                                        <h2>{approvedRequests.length}</h2>
                                    </div>

                                    <div className="stat-card">
                                        <p>Distributed Food</p>
                                        <h2>{distributedRequests.length}</h2>
                                    </div>

                                </section>

                                <section className="dashboard-section">
                                    <div className="section-heading">
                                        <h2>Recent Food Requests</h2>

                                        <button
                                            className="view-all-btn"
                                            onClick={() => setActivePage("Food Requests")}
                                        >
                                            View All
                                        </button>
                                    </div>

                                    {renderRequests(requests.slice(0, 5), true)}
                                </section>
                            </>
                        )}

                        {/* All Food Requests */}
                        {activePage === "Food Requests" && (
                            <section className="dashboard-section">
                                <h2>Manage Food Requests</h2>
                                {renderRequests(requests, true)}
                            </section>
                        )}

                        {/* Distributed Food */}
                        {activePage === "Distributed Food" && (
                            <section className="dashboard-section">
                                <h2>Distributed Food</h2>
                                {renderRequests(distributedRequests)}
                            </section>
                        )}
                    </>
                )}

            </main>

            {/* Confirmation Popup */}
            {selectedAction && (
                <div
                    style={{
                        position: "fixed",
                        inset: 0,
                        background: "rgba(0, 0, 0, 0.55)",
                        display: "flex",
                        justifyContent: "center",
                        alignItems: "center",
                        zIndex: 1000,
                        padding: "20px"
                    }}
                >
                    <div
                        style={{
                            background: "#ffffff",
                            padding: "30px",
                            borderRadius: "14px",
                            width: "100%",
                            maxWidth: "420px",
                            boxShadow: "0 15px 40px rgba(0,0,0,0.2)"
                        }}
                    >
                        <h2 style={{ color: "#1b4332", marginBottom: "12px" }}>
                            {currentConfirmation.title}
                        </h2>

                        <p style={{ color: "#666", lineHeight: "1.6" }}>
                            {currentConfirmation.message}
                        </p>

                        <div
                            style={{
                                display: "flex",
                                gap: "12px",
                                marginTop: "25px"
                            }}
                        >
                            <button
                                onClick={() => setSelectedAction(null)}
                                disabled={updatingId !== null}
                                style={{
                                    flex: 1,
                                    padding: "12px",
                                    border: "1px solid #ddd",
                                    borderRadius: "8px",
                                    background: "#fff",
                                    cursor: "pointer"
                                }}
                            >
                                Cancel
                            </button>

                            <button
                                onClick={handleRequest}
                                disabled={updatingId !== null}
                                style={{
                                    flex: 1,
                                    padding: "12px",
                                    border: "none",
                                    borderRadius: "8px",
                                    background: selectedAction.status === "rejected"
                                        ? "#c0392b"
                                        : "#247a45",
                                    color: "#fff",
                                    fontWeight: "600",
                                    cursor: "pointer"
                                }}
                            >
                                {updatingId !== null
                                    ? "Updating..."
                                    : currentConfirmation.button}
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}

export default AdminDashboard;
