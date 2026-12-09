
import { useState } from "react";
import { createUserWithEmailAndPassword, signOut } from "firebase/auth";
import { Link, useNavigate } from "react-router";
import { auth } from "../../firebase";
import "../../styles/auth.css";

function Register() {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [role, setRole] = useState("donor");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const navigate = useNavigate();

    const handleRegister = async (e) => {
        e.preventDefault();

        setLoading(true);
        setError("");

        try {
            // 1. Create Firebase account
            const userCredential = await createUserWithEmailAndPassword(
                auth,
                email,
                password
            );

            const user = userCredential.user;

            // 2. Get Firebase ID token
            const token = await user.getIdToken();

            // 3. Save user profile in MySQL through backend
            const response = await fetch(
                "https://nextmeal-server-wjba.onrender.com/api/auth/register",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        full_name: name,
                        role: role
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Registration failed");
            }

            // 4. Redirect according to registered role
            if (data.user.role === "donor") {
                navigate("/donor-dashboard");
            }
            else if (data.user.role === "organization") {
                navigate("/organization-dashboard");
            }
            else {
                throw new Error("Invalid registration role");
            }

        } catch (error) {
            console.error("Registration error:", error);

            if (auth.currentUser) {
                await signOut(auth).catch(() => {});
            }

            if (error.code === "auth/email-already-in-use") {
                setError("This email is already registered.");
            } else if (error.code === "auth/weak-password") {
                setError("Password should be at least 6 characters.");
            } else {
                setError(
                    error.message || "Registration failed. Please try again."
                );
            }

        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page">

            <div className="auth-container">

                {/* LEFT SIDE */}
                <div className="auth-visual">

                    <div className="brand">
                        <div className="brand-icon">N</div>
                        <span>NextMeal</span>
                    </div>

                    <div className="visual-content">
                        <span className="visual-tag">
                            BE PART OF THE CHANGE
                        </span>

                        <h1>
                            Share more.
                            <br />
                            <span>Waste less.</span>
                        </h1>

                        <p>
                            Connect with a community that believes
                            surplus food should never go to waste.
                            Your journey towards making an impact
                            starts here.
                        </p>

                        <div className="visual-card">
                            <div className="visual-card-icon">✳</div>
                            <div>
                                <h3>Every contribution counts.</h3>
                                <p>
                                    Help transform available food
                                    into opportunities for people in need.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="visual-footer">
                        Making surplus food matter.
                    </div>

                </div>

                {/* RIGHT SIDE */}
                <div className="auth-form-section">

                    <div className="mobile-brand">
                        <div className="brand-icon">N</div>
                        <span>NextMeal</span>
                    </div>

                    <div className="auth-form-wrapper">

                        <div className="form-heading">
                            <span className="form-eyebrow">
                                GET STARTED
                            </span>

                            <h2>Create your account</h2>

                            <p>
                                Join NextMeal and become part of the change.
                            </p>
                        </div>

                        <form onSubmit={handleRegister}>

                            <div className="form-group">
                                <label>Full name</label>

                                <input
                                    type="text"
                                    placeholder="Enter your full name"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label>Email address</label>

                                <input
                                    type="email"
                                    placeholder="you@example.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label>Password</label>

                                <div className="password-wrapper">
                                    <input
                                        type={
                                            showPassword ? "text" : "password"
                                        }
                                        placeholder="Create a password"
                                        value={password}
                                        onChange={(e) =>
                                            setPassword(e.target.value)
                                        }
                                        minLength={6}
                                        required
                                    />

                                    <button
                                        type="button"
                                        className="password-toggle"
                                        onClick={() =>
                                            setShowPassword(!showPassword)
                                        }
                                        aria-label={
                                            showPassword
                                                ? "Hide password"
                                                : "Show password"
                                        }
                                    >
                                        {showPassword ? "Hide" : "Show"}
                                    </button>
                                </div>
                            </div>

                            <div className="form-group">
                                <label>I want to join as</label>

                                <div className="role-options">

                                    <button
                                        type="button"
                                        className={
                                            role === "donor"
                                                ? "role-option active"
                                                : "role-option"
                                        }
                                        onClick={() => setRole("donor")}
                                    >
                                        <span className="role-icon">♧</span>
                                        <span>
                                            <strong>Food Donor</strong>
                                            <small>Share surplus food</small>
                                        </span>
                                        <span className="role-check">
                                            {role === "donor" ? "✓" : ""}
                                        </span>
                                    </button>

                                    <button
                                        type="button"
                                        className={
                                            role === "organization"
                                                ? "role-option active"
                                                : "role-option"
                                        }
                                        onClick={() => setRole("organization")}
                                    >
                                        <span className="role-icon">♡</span>
                                        <span>
                                            <strong>Organization</strong>
                                            <small>Receive available food</small>
                                        </span>
                                        <span className="role-check">
                                            {role === "organization" ? "✓" : ""}
                                        </span>
                                    </button>

                                </div>
                            </div>

                            {error && (
                                <div className="auth-error">{error}</div>
                            )}

                            <button
                                type="submit"
                                className="auth-submit"
                                disabled={loading}
                            >
                                {loading ? "Creating account..." : "Create account"}
                                {!loading && <span>→</span>}
                            </button>

                        </form>

                        <div className="auth-switch">
                            Already have an account?
                            <Link to="/">Sign in</Link>
                        </div>

                    </div>

                    <div className="form-bottom">
                        © 2026 NextMeal. All rights reserved.
                    </div>

                </div>

            </div>

        </div>
    );
}

export default Register;
