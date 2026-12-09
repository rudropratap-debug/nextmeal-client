
import { useState, useEffect } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { useNavigate } from "react-router";
import { auth } from "../../firebase";
import "../../styles/dashboard.css";

function DonorDashboard() {
    const navigate = useNavigate();

    const [activePage, setActivePage] = useState("Overview");

    // Food listing form states
    const [foodName, setFoodName] = useState("");
    const [category, setCategory] = useState("Prepared Meals");
    const [quantity, setQuantity] = useState("");
    const [unit, setUnit] = useState("Meals");
    const [expiryDate, setExpiryDate] = useState("");
    const [description, setDescription] = useState("");

    // Loading, error and success states
    const [loading, setLoading] = useState(false);
    const [listingsLoading, setListingsLoading] = useState(true);
    const [error, setError] = useState("");
    const [fetchError, setFetchError] = useState("");
    const [success, setSuccess] = useState("");

    // Food listings from database
    const [listings, setListings] = useState([]);

    // Automatically clear success messages after 4 seconds
    useEffect(() => {
        if (!success) return;

        const timer = setTimeout(() => {
            setSuccess("");
        }, 4000);

        return () => clearTimeout(timer);
    }, [success]);

    // Fetch listings using authenticated Firebase user
    const fetchListings = async (firebaseUser) => {
        try {
            setListingsLoading(true);
            setFetchError("");

            const token = await firebaseUser.getIdToken();

            const response = await fetch(
                "https://nextmeal-server-wjba.onrender.com/api/food/my-listings",
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Could not load listings.");
            }

            const formattedListings = data.listings.map((item) => ({
                food_id: item.food_id,
                name: item.food_name,
                category: item.category,
                quantity: `${item.quantity} ${item.unit.toLowerCase()}`,
                date: new Date(item.created_at).toLocaleDateString("en-US", {
                    month: "short",
                    day: "2-digit",
                    year: "numeric"
                }),
                expiryDate: new Date(
                    item.expiry_date
                ).toLocaleDateString("en-US", {
                    month: "short",
                    day: "2-digit",
                    year: "numeric",
                    timeZone: "UTC"
                }),
                description: item.description || "",
                status: item.status.charAt(0).toUpperCase() +
                    item.status.slice(1)
            }));

            setListings(formattedListings);

        } catch (error) {
            console.error("Fetch listings error:", error);
            setFetchError(error.message);
        } finally {
            setListingsLoading(false);
        }
    };

    // Wait for Firebase to restore authentication
    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
            if (firebaseUser) {
                fetchListings(firebaseUser);
            } else {
                setListings([]);
                setFetchError("Please log in again.");
                setListingsLoading(false);
            }
        });

        return () => unsubscribe();
    }, []);

    // Sign out
    const handleLogout = async () => {
        await signOut(auth);
        navigate("/");
    };

    // Add food listing to database
    const handleAddFood = async (e) => {
        e.preventDefault();

        setLoading(true);
        setError("");
        setSuccess("");

        try {
            const firebaseUser = auth.currentUser;

            if (!firebaseUser) {
                throw new Error("Please log in again.");
            }

            const today = new Date();
            const localToday = [
                today.getFullYear(),
                String(today.getMonth() + 1).padStart(2, "0"),
                String(today.getDate()).padStart(2, "0")
            ].join("-");

            if (expiryDate < localToday) {
                throw new Error("Expiry date cannot be in the past.");
            }

            const token = await firebaseUser.getIdToken();

            const response = await fetch("https://nextmeal-server-wjba.onrender.com/api/food", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    food_name: foodName,
                    category,
                    quantity,
                    unit,
                    expiry_date: expiryDate,
                    description
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Could not add food listing.");
            }

            // Refresh listings from database
            await fetchListings(firebaseUser);

            // Reset form
            setFoodName("");
            setCategory("Prepared Meals");
            setQuantity("");
            setUnit("Meals");
            setExpiryDate("");
            setDescription("");

            // Show success message
            setSuccess("Food listing added successfully!");

            // Navigate to listings
            setActivePage("My Listings");

        } catch (error) {
            console.error("Add food error:", error);
            setError(error.message || "Something went wrong.");
        } finally {
            setLoading(false);
        }
    };

    // Calculate statistics
    const totalListings = listings.length;

    const availableListings = listings.filter(
        (item) => item.status === "Available"
    ).length;

    const requestedListings = listings.filter(
        (item) => item.status === "Requested"
    ).length;

    const distributedListings = listings.filter(
        (item) => item.status === "Distributed"
    ).length;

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

                    {["Overview", "My Listings", "Add Food"].map((item) => (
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
                                    : item === "My Listings"
                                        ? "♧"
                                        : "+"}
                            </span>

                            {item}
                        </button>
                    ))}

                </nav>

                <div className="sidebar-bottom">
                    <button
                        className="nav-item"
                        onClick={handleLogout}
                    >
                        <span>↪</span>
                        Sign out
                    </button>
                </div>

            </aside>

            {/* MAIN CONTENT */}
            <main className="dashboard-main">

                {/* SUCCESS MESSAGE */}
                {success && (
                    <div className="form-success">
                        ✓ {success}
                    </div>
                )}

                <header className="dashboard-header">

                    <div>
                        <p className="dashboard-eyebrow">DONOR PORTAL</p>

                        <h1>{activePage}</h1>

                        <p className="dashboard-subtitle">
                            Manage your surplus food contributions.
                        </p>
                    </div>

                    <div className="dashboard-user">
                        <div className="user-avatar">D</div>

                        <div>
                            <strong>Food Donor</strong>
                            <small>Donor Account</small>
                        </div>
                    </div>

                </header>

                {/* OVERVIEW PAGE */}
                {activePage === "Overview" && (
                    <>

                        <section className="welcome-banner">

                            <div>
                                <span>YOUR IMPACT STARTS HERE</span>

                                <h2>
                                    Good food deserves another chance.
                                </h2>

                                <p>
                                    Share your surplus food and help make
                                    a difference in your community.
                                </p>
                            </div>

                            <div className="welcome-symbol">✳</div>

                        </section>

                        {/* STATISTICS */}
                        <section className="stats-grid">

                            <div className="stat-card">
                                <span>Total Listings</span>
                                <h2>{listingsLoading ? "..." : totalListings}</h2>
                                <small>Food listings created</small>
                            </div>

                            <div className="stat-card">
                                <span>Available</span>
                                <h2>{listingsLoading ? "..." : availableListings}</h2>
                                <small>Waiting for requests</small>
                            </div>

                            <div className="stat-card">
                                <span>Requested</span>
                                <h2>{listingsLoading ? "..." : requestedListings}</h2>
                                <small>Awaiting admin approval</small>
                            </div>

                            <div className="stat-card">
                                <span>Distributed</span>
                                <h2>{listingsLoading ? "..." : distributedListings}</h2>
                                <small>Successfully distributed</small>
                            </div>

                        </section>

                        {/* RECENT LISTINGS */}
                        <section className="listings-section">

                            <div className="section-heading">

                                <div>
                                    <h2>Recent Listings</h2>
                                    <p>Your latest food contributions.</p>
                                </div>

                                <button
                                    className="view-all-btn"
                                    onClick={() => setActivePage("My Listings")}
                                >
                                    View all →
                                </button>

                            </div>

                            {listingsLoading ? (

                                <p className="empty-message">
                                    Loading your food listings...
                                </p>

                            ) : fetchError ? (

                                <p className="form-error">{fetchError}</p>

                            ) : listings.length === 0 ? (

                                <p className="empty-message">
                                    You haven't added any food listings yet.
                                </p>

                            ) : (

                                <div className="listings-table-wrapper">

                                    <table className="listings-table">

                                        <thead>
                                            <tr>
                                                <th>Food item</th>
                                                <th>Quantity</th>
                                                <th>Date added</th>
                                                <th>Status</th>
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {listings.slice(0, 5).map((item) => (
                                                <tr key={item.food_id}>
                                                    <td>{item.name}</td>
                                                    <td>{item.quantity}</td>
                                                    <td>{item.date}</td>
                                                    <td>
                                                        <span className={`status-badge ${item.status.toLowerCase()}`}>
                                                            {item.status}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>

                                    </table>

                                </div>

                            )}

                        </section>

                    </>
                )}

                {/* MY LISTINGS PAGE */}
                {activePage === "My Listings" && (

                    <section className="listings-section">

                        <div className="section-heading">

                            <div>
                                <h2>My Food Listings</h2>
                                <p>
                                    Manage the surplus food you have shared.
                                </p>
                            </div>

                            <button
                                className="view-all-btn"
                                onClick={() => setActivePage("Add Food")}
                            >
                                + Add Food
                            </button>

                        </div>

                        {listingsLoading ? (

                            <p className="empty-message">
                                Loading your food listings...
                            </p>

                        ) : fetchError ? (

                            <p className="form-error">{fetchError}</p>

                        ) : listings.length === 0 ? (

                            <p className="empty-message">
                                You haven't added any food listings yet.
                            </p>

                        ) : (

                            <div className="listings-table-wrapper">

                                <table className="listings-table">

                                    <thead>
                                        <tr>
                                            <th>Food item</th>
                                            <th>Category</th>
                                            <th>Quantity</th>
                                            <th>Expiry date</th>
                                            <th>Status</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {listings.map((item) => (
                                            <tr key={item.food_id}>
                                                <td>{item.name}</td>
                                                <td>{item.category}</td>
                                                <td>{item.quantity}</td>
                                                <td>{item.expiryDate}</td>
                                                <td>
                                                    <span className={`status-badge ${item.status.toLowerCase()}`}>
                                                        {item.status}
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

                {/* ADD FOOD PAGE */}
                {activePage === "Add Food" && (

                    <section className="add-food-page">

                        <div className="add-food-heading">
                            <div>
                                <p className="form-eyebrow">FOOD CONTRIBUTION</p>
                                <h2>Share surplus food</h2>
                                <p>
                                    Provide the details below to make your surplus food
                                    available to receiving organizations.
                                </p>
                            </div>

                            <div className="form-heading-icon">✳</div>
                        </div>

                        <form
                            onSubmit={handleAddFood}
                            className="professional-food-form"
                        >

                            <div className="form-section-title">
                                <span className="form-step">01</span>
                                <div>
                                    <h3>Food information</h3>
                                    <p>Tell us about the food you're contributing.</p>
                                </div>
                            </div>

                            <div className="professional-form-grid">

                                <div className="professional-form-group full-width">
                                    <label>Food name <span>*</span></label>
                                    <input
                                        type="text"
                                        placeholder="e.g. Vegetable Fried Rice"
                                        value={foodName}
                                        onChange={(e) => setFoodName(e.target.value)}
                                        required
                                    />
                                </div>

                                <div className="professional-form-group">
                                    <label>Food category <span>*</span></label>
                                    <select
                                        value={category}
                                        onChange={(e) => setCategory(e.target.value)}
                                        required
                                    >
                                        <option>Prepared Meals</option>
                                        <option>Bakery</option>
                                        <option>Fruits</option>
                                        <option>Vegetables</option>
                                        <option>Dairy</option>
                                        <option>Other</option>
                                    </select>
                                </div>

                                <div className="professional-form-group">
                                    <label>Description</label>
                                    <input
                                        type="text"
                                        placeholder="Brief description of the food"
                                        value={description}
                                        onChange={(e) => setDescription(e.target.value)}
                                    />
                                </div>

                            </div>

                            <div className="form-divider"></div>

                            <div className="form-section-title">
                                <span className="form-step">02</span>
                                <div>
                                    <h3>Quantity and availability</h3>
                                    <p>
                                        Specify how much food is available and its expiry date.
                                    </p>
                                </div>
                            </div>

                            <div className="professional-form-grid">

                                <div className="professional-form-group">
                                    <label>Quantity <span>*</span></label>
                                    <input
                                        type="number"
                                        min="1"
                                        step="0.01"
                                        placeholder="Enter quantity"
                                        value={quantity}
                                        onChange={(e) => setQuantity(e.target.value)}
                                        required
                                    />
                                </div>

                                <div className="professional-form-group">
                                    <label>Measurement unit <span>*</span></label>
                                    <select
                                        value={unit}
                                        onChange={(e) => setUnit(e.target.value)}
                                    >
                                        <option>Meals</option>
                                        <option>Kg</option>
                                        <option>Packets</option>
                                        <option>Pieces</option>
                                        <option>Litres</option>
                                    </select>
                                </div>

                                <div className="professional-form-group full-width">
                                    <label>Expiry date <span>*</span></label>
                                    <input
                                        type="date"
                                        value={expiryDate}
                                        min={new Date().getFullYear() + "-" +
                                            String(new Date().getMonth() + 1).padStart(2, "0") + "-" +
                                            String(new Date().getDate()).padStart(2, "0")}
                                        onChange={(e) => setExpiryDate(e.target.value)}
                                        required
                                    />
                                    <small>
                                        Please ensure the food remains safe for consumption
                                        until the specified date.
                                    </small>
                                </div>

                            </div>

                            <div className="form-footer">

                                <p><span>*</span> Required fields</p>

                                <div>
                                    {error && (
                                        <p className="form-error">{error}</p>
                                    )}

                                    <button
                                        type="submit"
                                        className="professional-submit-btn"
                                        disabled={loading}
                                    >
                                        {loading ? "Publishing..." : "Publish food listing"}
                                        {!loading && <span>→</span>}
                                    </button>
                                </div>

                            </div>

                        </form>

                    </section>
                )}

            </main>

        </div>
    );
}

export default DonorDashboard;
