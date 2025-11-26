import { useState, type FormEvent } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function Login() {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError("");
        setIsLoading(true);

        try {
            await login({ username, password });
            navigate("/");
        } catch (err: any) {
            setError(
                err.response?.data?.detail || "Invalid username or password"
            );
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div
            style={{ maxWidth: "400px", margin: "2rem auto", padding: "2rem" }}
        >
            <h1>Login</h1>

            <form
                onSubmit={handleSubmit}
                style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "1rem",
                }}
            >
                {error && (
                    <div
                        style={{
                            padding: "0.75rem",
                            backgroundColor: "#fee",
                            color: "#c00",
                            borderRadius: "4px",
                        }}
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
                    {isLoading ? "Logging in..." : "Login"}
                </button>
            </form>

            <p style={{ marginTop: "1rem", textAlign: "center" }}>
                Don't have an account? <Link to="/signup">Sign up</Link>
            </p>
        </div>
    );
}
