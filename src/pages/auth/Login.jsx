
import { useState } from "react";
import {
    signInWithEmailAndPassword,
    signOut,
    sendPasswordResetEmail
} from "firebase/auth";
import { Link, useNavigate } from "react-router";
import { auth } from "../../firebase";
import "../../styles/auth.css";

function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [resetLoading, setResetLoading] = useState(false);
    const [error, setError] = useState("");
    const [resetMessage, setResetMessage] = useState("");
    const [welcomeAdmin, setWelcomeAdmin] = useState("");

    const navigate = useNavigate();

    const handleLogin = async (e) => {
        e.preventDefault();
        setError("");
        setResetMessage("");
        setLoading(true);

        try {
            const userCredential = await signInWithEmailAndPassword(
                auth,
                email,
                password
            );

            const user = userCredential.user;
            const token = await user.getIdToken();

            const response = await fetch(
                "https://nextmeal-server-wjba.onrender.com/api/auth/me",
                {
                    method: "GET",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Could not retrieve your account profile"
                );
            }

            const role = data.user.role;
            const fullName = data.user.full_name;

            if (role === "donor") {
                navigate("/donor-dashboard");
            }
            else if (role === "organization") {
                navigate("/organization-dashboard");
            }
            else if (role === "admin") {
                const firstName = fullName
                    ? fullName.trim().split(" ")[0]
                    : "Admin";

                setWelcomeAdmin(firstName);
            }
            else {
                throw new Error("Invalid account role");
            }

        } catch (error) {
            console.error("Login error:", error);

            await signOut(auth).catch(() => {});

            if (
                error.code === "auth/invalid-credential" ||
                error.code === "auth/wrong-password" ||
                error.code === "auth/user-not-found"
            ) {
                setError("Invalid email or password. Please try again.");
            } else {
                setError(
                    error.message || "Something went wrong. Please try again."
                );
            }

        } finally {
            setLoading(false);
        }
    };

    // Forgot Password
    const handleForgotPassword = async () => {
        setError("");
        setResetMessage("");

        if (!email.trim()) {
            setError("Please enter your email address first.");
            return;
        }

        setResetLoading(true);

        try {
            await sendPasswordResetEmail(auth, email.trim());

            setResetMessage(
                "Password reset email sent. Please check your inbox."
            );

        } catch (error) {
            console.error("Password reset error:", error);

            if (error.code === "auth/invalid-email") {
                setError("Please enter a valid email address.");
            } else if (error.code === "auth/too-many-requests") {
                setError("Too many requests. Please try again later.");
            } else {
                setError("Could not send reset email. Please try again.");
            }

        } finally {
            setResetLoading(false);
        }
    };

    const handleContinue = () => {
        navigate("/admin-dashboard");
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
                            FOOD WITH A PURPOSE
                        </span>

                        <h1>
                            Good food.
                            <br />
                            <span>Greater impact.</span>
                        </h1>

                        <p>
                            Every meal deserves a purpose.
                            Join us in turning surplus food into
                            meaningful nourishment for communities.
                        </p>

                        <div className="visual-card">
                            <div className="visual-card-icon">✳</div>
                            <div>
                                <h3>Small actions. Big difference.</h3>
                                <p>
                                    Together, we can reduce food waste
                                    and make every meal count.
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
                                WELCOME BACK
                            </span>

                            <h2>Sign in to your account</h2>

                            <p>
                                Continue making a difference with NextMeal.
                            </p>
                        </div>

                        <form onSubmit={handleLogin}>

                            <div className="form-group">
                                <label>Email address</label>

                                <input
                                    type="email"
                                    placeholder="you@example.com"
                                    value={email}
                                    onChange={(e) => {
                                        setEmail(e.target.value);
                                        setError("");
                                        setResetMessage("");
                                    }}
                                    required
                                />
                            </div>

                            <div className="form-group">

                                <div className="label-row">
                                    <label>Password</label>

                                    <button
                                        type="button"
                                        className="forgot-password"
                                        onClick={handleForgotPassword}
                                        disabled={resetLoading}
                                    >
                                        {resetLoading
                                            ? "Sending..."
                                            : "Forgot password?"}
                                    </button>
                                </div>

                                <div className="password-wrapper">
                                    <input
                                        type={
                                            showPassword ? "text" : "password"
                                        }
                                        placeholder="Enter your password"
                                        value={password}
                                        onChange={(e) =>
                                            setPassword(e.target.value)
                                        }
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

                            {error && (
                                <div className="auth-error">
                                    {error}
                                </div>
                            )}

                            {resetMessage && (
                                <div className="auth-success">
                                    {resetMessage}
                                </div>
                            )}

                            <button
                                type="submit"
                                className="auth-submit"
                                disabled={loading}
                            >
                                {loading ? "Signing in..." : "Sign in"}
                                {!loading && <span>→</span>}
                            </button>

                        </form>

                        <div className="auth-switch">
                            Don't have an account?
                            <Link to="/register">Create account</Link>
                        </div>

                    </div>

                    <div className="form-bottom">
                        © 2026 NextMeal. All rights reserved.
                    </div>

                </div>

            </div>

            {/* ADMIN WELCOME POPUP */}
            {welcomeAdmin && (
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
                            padding: "40px 30px",
                            borderRadius: "16px",
                            width: "100%",
                            maxWidth: "400px",
                            textAlign: "center",
                            boxShadow: "0 15px 40px rgba(0,0,0,0.2)"
                        }}
                    >
                        <div
                            style={{
                                width: "60px",
                                height: "60px",
                                borderRadius: "50%",
                                background: "#e8f5ec",
                                color: "#247a45",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontSize: "28px",
                                margin: "0 auto 20px"
                            }}
                        >
                            ✓
                        </div>

                        <h2 style={{ color: "#1b4332", marginBottom: "10px" }}>
                            Hello Admin, {welcomeAdmin}!
                        </h2>

                        <p style={{ color: "#666", marginBottom: "25px" }}>
                            Welcome back to NextMeal.
                            You're ready to manage the platform.
                        </p>

                        <button
                            onClick={handleContinue}
                            style={{
                                background: "#247a45",
                                color: "#ffffff",
                                border: "none",
                                borderRadius: "8px",
                                padding: "13px 25px",
                                fontSize: "15px",
                                fontWeight: "600",
                                cursor: "pointer",
                                width: "100%"
                            }}
                        >
                            Continue to Dashboard →
                        </button>
                    </div>
                </div>
            )}

        </div>
    );
}

export default Login;
