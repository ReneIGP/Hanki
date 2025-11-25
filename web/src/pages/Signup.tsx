import { useState, type FormEvent } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function Signup() {
    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [password, setPassword] = useState("");
    const [password2, setPassword2] = useState("");
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    const { signup } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError("");

        // Validate passwords match
        if (password !== password2) {
            setError("Passwords do not match");
            return;
        }

        // Validate password length
        if (password.length < 8) {
            setError("Password must be at least 8 characters long");
            return;
        }

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            setError("Please enter a valid email address");
            return;
        }

        setIsLoading(true);

        try {
            await signup({
                username,
                email,
                first_name: firstName,
                last_name: lastName,
                password,
                password2,
            });
            navigate("/");
        } catch (err: any) {
            const errorMessage =
                err.response?.data?.username?.[0] ||
                err.response?.data?.email?.[0] ||
                err.response?.data?.first_name?.[0] ||
                err.response?.data?.last_name?.[0] ||
                err.response?.data?.password?.[0] ||
                err.response?.data?.detail ||
                "Failed to create account. Please try again.";
            setError(errorMessage);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div
            style={{ maxWidth: "400px", margin: "2rem auto", padding: "2rem" }}
        >
            <h1>Sign Up</h1>

            <form
                onSubmit={handleSubmit}
            >
                {error && (
                    <div
                    >
                        {error}
                    </div>
                )}

                <div>
                    <label
                        htmlFor="username"
                        style={{ display: "block", marginBottom: "0.5rem" }}
                    >
                        Username
                    </label>
                    <input
                        id="username"
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        required
                    />
                </div>

                <div>
                    <label
                        htmlFor="email"
                        style={{ display: "block", marginBottom: "0.5rem" }}
                    >
                        Email
                    </label>
                    <input
                        id="email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />
                </div>

                <div>
                    <label
                        htmlFor="firstName"
                        style={{ display: "block", marginBottom: "0.5rem" }}
                    >
                        First Name
                    </label>
                    <input
                        id="firstName"
                        type="text"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        required
                        style={{
                            width: "100%",
                            padding: "0.5rem",
                            fontSize: "1rem",
                        }}
                    />
                </div>

                <div>
                    <label
                        htmlFor="lastName"
                        style={{ display: "block", marginBottom: "0.5rem" }}
                    >
                        Last Name
                    </label>
                    <input
                        id="lastName"
                        type="text"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        required
                        style={{
                            width: "100%",
                            padding: "0.5rem",
                            fontSize: "1rem",
                        }}
                    />
                </div>

                <div>
                    <label
                        htmlFor="password"
                        style={{ display: "block", marginBottom: "0.5rem" }}
                    >
                        Password
                    </label>
                    <input
                        id="password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        minLength={8}
                        style={{
                            width: "100%",
                            padding: "0.5rem",
                            fontSize: "1rem",
                        }}
                    />
                </div>

                <div>
                    <label
                        htmlFor="password2"
                        style={{ display: "block", marginBottom: "0.5rem" }}
                    >
                        Confirm Password
                    </label>
                    <input
                        id="password2"
                        type="password"
                        value={password2}
                        onChange={(e) => setPassword2(e.target.value)}
                        required
                        minLength={8}
                        style={{
                            width: "100%",
                            padding: "0.5rem",
                            fontSize: "1rem",
                        }}
                    />
                </div>

                <button
                    type="submit"
                    disabled={isLoading}
                    style={{
                        padding: "0.75rem",
                        fontSize: "1rem",
                        backgroundColor: "#007bff",
                        color: "white",
                        border: "none",
                        borderRadius: "4px",
                        cursor: isLoading ? "not-allowed" : "pointer",
                        opacity: isLoading ? 0.6 : 1,
                    }}
                >
                    {isLoading ? "Creating account..." : "Sign Up"}
                </button>
            </form>

            <p style={{ marginTop: "1rem", textAlign: "center" }}>
                Already have an account? <Link to="/login">Log in</Link>
            </p>
        </div>
    );
}
