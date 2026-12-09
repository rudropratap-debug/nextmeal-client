
import { useState, useEffect } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { useNavigate } from "react-router";
import { auth } from "../../firebase";
import "../../styles/dashboard.css";

function OrganizationDashboard() {
    const navigate = useNavigate();

    const [activePage, setActivePage] = useState("Overview");
    const [selectedCategory, setSelectedCategory] = useState("All");
    const [searchTerm, setSearchTerm] = useState("");

    // Food listings
    const [foodListings, setFoodListings] = useState([]);
    const [loadingFood, setLoadingFood] = useState(true);
    const [foodError, setFoodError] = useState("");

    // Requests from database
    const [myRequests, setMyRequests] = useState([]);
    const [loadingRequests, setLoadingRequests] = useState(true);
    const [requestError, setRequestError] = useState("");

    // Request button states
    const [requestingFood, setRequestingFood] = useState(null);
    const [requestMessage, setRequestMessage] = useState("");

    // Format database food data
    const formatFood = (food) => ({
        id: food.food_id,
        name: food.food_name,
        category: food.category,
        quantity: `${food.quantity} ${food.unit}`,
        donor: food.donor_name,
        expiryDate: new Date(
            `${String(food.expiry_date).slice(0, 10)}T00:00:00`
        ).toLocaleDateString(),
        description: food.description || "No description provided."
    });

    // Fetch available food
    const fetchAvailableFood = async (user) => {
        try {
            setLoadingFood(true);
            setFoodError("");

            const token = await user.getIdToken();

            const response = await fetch(
                "https://nextmeal-server-wjba.onrender.com/api/food/available",
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Could not load food.");
            }

            setFoodListings(data.listings.map(formatFood));

        } catch (error) {
            console.error("Fetch food error:", error);
            setFoodError(error.message);

        } finally {
            setLoadingFood(false);
        }
    };

    // Fetch organization's requests
    const fetchMyRequests = async (user) => {
        try {
            setLoadingRequests(true);
            setRequestError("");

            const token = await user.getIdToken();

            const response = await fetch(
                "https://nextmeal-server-wjba.onrender.com/api/food/my-requests",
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

            setMyRequests(data.requests.map((item) => ({
                id: item.request_id,
                foodId: item.food_id,
                name: item.food_name,
                donor: item.donor_name,
                quantity: `${item.quantity} ${item.unit}`,
                expiryDate: new Date(
                    `${String(item.expiry_date).slice(0, 10)}T00:00:00`
                ).toLocaleDateString(),
                requestStatus: item.status
                    .charAt(0).toUpperCase() + item.status.slice(1),
                requestedAt: item.requested_at
            })));

        } catch (error) {
            console.error("Fetch requests error:", error);
            setRequestError(error.message);

        } finally {
            setLoadingRequests(false);
        }
    };

    // Restore authentication and load dashboard data
    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            if (user) {
                fetchAvailableFood(user);
                fetchMyRequests(user);
            } else {
                setLoadingFood(false);
                setLoadingRequests(false);
                setFoodError("Please log in again.");
                setRequestError("Please log in again.");
            }
        });

        return () => unsubscribe();
    }, []);

    // Submit food request
    const handleRequest = async (food) => {
        try {
            setRequestingFood(food.id);
            setRequestMessage("");

            const user = auth.currentUser;

            if (!user) {
                throw new Error("Please log in again.");
            }

            const token = await user.getIdToken();

            const response = await fetch(
                `https://nextmeal-server-wjba.onrender.com/api/food/${food.id}/request`,
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Request failed.");
            }

            setRequestMessage(data.message);

            // Refresh both database lists
            await Promise.all([
                fetchAvailableFood(user),
                fetchMyRequests(user)
            ]);

        } catch (error) {
            console.error("Request food error:", error);
            setRequestMessage(error.message);

        } finally {
            setRequestingFood(null);
        }
    };

    // Sign out
    const handleSignOut = async () => {
        await signOut(auth);
        navigate("/");
    };

    // Available food
    const availableListings = foodListings;

    // Search and category filtering
    const filteredListings = availableListings.filter((item) => {
        const matchesCategory =
            selectedCategory === "All" ||
            item.category === selectedCategory;

        const matchesSearch =
            item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            item.donor.toLowerCase().includes(searchTerm.toLowerCase());

        return matchesCategory && matchesSearch;
    });

    // Request statistics
    const pendingRequests = myRequests.filter(
        (item) => item.requestStatus === "Pending"
    );

    const approvedRequests = myRequests.filter(
        (item) => item.requestStatus === "Approved"
    );

    return (
        <div className="dashboard-layout">

            {/* SIDEBAR */}
            <aside className="dashboard-sidebar">

                <div className="dashboard-brand">
                    <div className="brand-icon">N</div>
                    <span>NextMeal</span>
                </div>

                <div className="sidebar-label">MENU</div>

                <nav className="sidebar-nav">
                    {["Overview", "Browse Food", "My Requests"].map((item) => (
                        <button
                            key={item}
                            className={
                                activePage === item
                                    ? "nav-item active"
                                    : "nav-item"
                            }
                            onClick={() => setActivePage(item)}
                        >
                            <span>
                                {item === "Overview"
                                    ? "▦"
                                    : item === "Browse Food"
                                        ? "♧"
                                        : "✓"}
                            </span>
                            {item}
                        </button>
                    ))}
                </nav>

                <div className="sidebar-bottom">
                    <button
                        className="nav-item"
                        onClick={handleSignOut}
                    >
                        <span>↪</span>
                        Sign out
                    </button>
                </div>

            </aside>

            {/* MAIN CONTENT */}
            <main className="dashboard-main">

                <header className="dashboard-header">

                    <div>
                        <p className="dashboard-eyebrow">
                            ORGANIZATION PORTAL
                        </p>

                        <h1>{activePage}</h1>

                        <p className="dashboard-subtitle">
                            Find surplus food and help your community.
                        </p>
                    </div>

                    <div className="dashboard-user">
                        <div className="user-avatar">O</div>

                        <div>
                            <strong>Receiving Organization</strong>
                            <small>Organization Account</small>
                        </div>
                    </div>

                </header>

                {/* OVERVIEW */}
                {activePage === "Overview" && (
                    <>

                        <section className="welcome-banner">
                            <div>
                                <span>TOGETHER, WE CAN MAKE A DIFFERENCE</span>

                                <h2>
                                    Every meal saved makes an impact.
                                </h2>

                                <p>
                                    Discover available surplus food and help
                                    bring it to people who need it.
                                </p>

                                <button
                                    className="professional-submit-btn"
                                    onClick={() => setActivePage("Browse Food")}
                                >
                                    Browse available food →
                                </button>
                            </div>

                            <div className="welcome-symbol">✳</div>
                        </section>

                        {/* STATISTICS */}
                        <section className="stats-grid">

                            <div className="stat-card">
                                <span>Available Food</span>
                                <h2>
                                    {loadingFood ? "..." : availableListings.length}
                                </h2>
                                <small>Currently available listings</small>
                            </div>

                            <div className="stat-card">
                                <span>My Requests</span>
                                <h2>
                                    {loadingRequests ? "..." : myRequests.length}
                                </h2>
                                <small>Food requests submitted</small>
                            </div>

                            <div className="stat-card">
                                <span>Pending Requests</span>
                                <h2>
                                    {loadingRequests ? "..." : pendingRequests.length}
                                </h2>
                                <small>Awaiting admin approval</small>
                            </div>

                            <div className="stat-card">
                                <span>Approved Requests</span>
                                <h2>
                                    {loadingRequests ? "..." : approvedRequests.length}
                                </h2>
                                <small>Approved by admin</small>
                            </div>

                        </section>

                        {/* RECENT FOOD */}
                        <section className="listings-section">

                            <div className="section-heading">
                                <div>
                                    <h2>Recently Available Food</h2>
                                    <p>Explore the latest food contributions.</p>
                                </div>

                                <button
                                    className="view-all-btn"
                                    onClick={() => setActivePage("Browse Food")}
                                >
                                    View all →
                                </button>
                            </div>

                            {loadingFood ? (
                                <p>Loading food listings...</p>
                            ) : foodError ? (
                                <p className="error-message">{foodError}</p>
                            ) : availableListings.length === 0 ? (
                                <p className="empty-message">
                                    No available food at the moment.
                                </p>
                            ) : (

                                <div className="listings-table-wrapper">
                                    <table className="listings-table">
                                        <thead>
                                            <tr>
                                                <th>Food item</th>
                                                <th>Donor</th>
                                                <th>Quantity</th>
                                                <th>Expiry date</th>
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {availableListings.slice(0, 5).map((item) => (
                                                <tr key={item.id}>
                                                    <td>{item.name}</td>
                                                    <td>{item.donor}</td>
                                                    <td>{item.quantity}</td>
                                                    <td>{item.expiryDate}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                            )}

                        </section>

                    </>
                )}

                {/* BROWSE FOOD */}
                {activePage === "Browse Food" && (

                    <section className="browse-food-page">

                        <div className="browse-page-heading">
                            <div>
                                <p className="form-eyebrow">FOOD MARKETPLACE</p>
                                <h2>Discover available food</h2>
                                <p>
                                    Find quality surplus food shared by our donor community.
                                </p>
                            </div>

                            <div className="browse-count">
                                <strong>
                                    {loadingFood ? "..." : availableListings.length}
                                </strong>
                                <span>Available listings</span>
                            </div>
                        </div>

                        {/* SEARCH AND FILTER */}
                        <div className="browse-toolbar">

                            <div className="browse-search">
                                <span>⌕</span>
                                <input
                                    type="text"
                                    placeholder="Search food name or donor..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>

                            <div className="browse-filter">
                                <label htmlFor="food-category">Category</label>
                                <select
                                    id="food-category"
                                    value={selectedCategory}
                                    onChange={(e) => setSelectedCategory(e.target.value)}
                                >
                                    <option>All</option>
                                    <option>Prepared Meals</option>
                                    <option>Bakery</option>
                                    <option>Fruits</option>
                                    <option>Vegetables</option>
                                    <option>Dairy</option>
                                    <option>Other</option>
                                </select>
                            </div>

                        </div>

                        <div className="browse-results-heading">
                            <div>
                                <h3>Available food</h3>
                                <p>
                                    Showing {filteredListings.length} food listings
                                </p>
                            </div>
                        </div>

                        {requestMessage && (
                            <p className="request-message">
                                {requestMessage}
                            </p>
                        )}

                        {loadingFood ? (

                            <p>Loading available food...</p>

                        ) : foodError ? (

                            <div className="browse-empty-state">
                                <h3>Unable to load food</h3>
                                <p>{foodError}</p>
                            </div>

                        ) : filteredListings.length === 0 ? (

                            <div className="browse-empty-state">
                                <div className="browse-empty-icon">⌕</div>
                                <h3>No food found</h3>
                                <p>
                                    Try changing your search or selecting another category.
                                </p>
                            </div>

                        ) : (

                            <div className="organization-food-grid">

                                {filteredListings.map((food) => (

                                    <article
                                        className="organization-food-card"
                                        key={food.id}
                                    >

                                        <div className="food-card-top">
                                            <span className="food-category">
                                                {food.category}
                                            </span>

                                            <span className="food-availability">
                                                <span></span>
                                                Available
                                            </span>
                                        </div>

                                        <div className="food-card-main">
                                            <h3>{food.name}</h3>
                                            <p>{food.description}</p>
                                        </div>

                                        <div className="food-donor-info">
                                            <div className="donor-avatar">
                                                {food.donor.charAt(0).toUpperCase()}
                                            </div>

                                            <div>
                                                <span>CONTRIBUTED BY</span>
                                                <strong>{food.donor}</strong>
                                            </div>
                                        </div>

                                        <div className="food-card-meta">

                                            <div>
                                                <span>QUANTITY</span>
                                                <strong>{food.quantity}</strong>
                                            </div>

                                            <div>
                                                <span>BEST BEFORE</span>
                                                <strong>{food.expiryDate}</strong>
                                            </div>

                                        </div>

                                        <div className="food-card-footer">
                                            <button
                                                className="food-request-btn"
                                                onClick={() => handleRequest(food)}
                                                disabled={requestingFood === food.id}
                                            >
                                                {requestingFood === food.id
                                                    ? "Submitting..."
                                                    : "Request this food"}
                                                <span>→</span>
                                            </button>
                                        </div>

                                    </article>

                                ))}

                            </div>

                        )}

                    </section>

                )}

                {/* MY REQUESTS */}
                {activePage === "My Requests" && (

                    <section className="listings-section">

                        <div className="section-heading">
                            <div>
                                <h2>My Food Requests</h2>
                                <p>
                                    View the food listings you have requested.
                                </p>
                            </div>
                        </div>

                        {loadingRequests ? (

                            <p>Loading your requests...</p>

                        ) : requestError ? (

                            <p className="error-message">{requestError}</p>

                        ) : myRequests.length === 0 ? (

                            <p className="empty-message">
                                You haven't requested any food yet.
                            </p>

                        ) : (

                            <div className="listings-table-wrapper">
                                <table className="listings-table">

                                    <thead>
                                        <tr>
                                            <th>Food item</th>
                                            <th>Donor</th>
                                            <th>Quantity</th>
                                            <th>Expiry date</th>
                                            <th>Request status</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {myRequests.map((item) => (
                                            <tr key={item.id}>
                                                <td>{item.name}</td>
                                                <td>{item.donor}</td>
                                                <td>{item.quantity}</td>
                                                <td>{item.expiryDate}</td>
                                                <td>
                                                    <span className="status-badge requested">
                                                        {item.requestStatus}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>

                                </table>
                            </div>

                        )}

                    </section>

                )}

            </main>

        </div>
    );
}

export default OrganizationDashboard;
