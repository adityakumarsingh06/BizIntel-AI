import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { ChartNoAxesCombined } from "lucide-react";

import { useAuth } from "../context/AuthContext";

export default function Register() {

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const { register, user, loading } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {

        e.preventDefault();

        setError("");
        setSubmitting(true);

        try {

            await register(name, email, password);

            navigate("/login", { replace: true });

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Registration failed"
            );

        } finally {

            setSubmitting(false);

        }
    };

    if (loading) return <p>Loading...</p>;

    if (user) return <Navigate to="/" replace />;

    return (

        <div className="min-h-screen flex items-center justify-center bg-slate-100 p-5">

            <div className="bg-white p-8 rounded-2xl shadow-lg w-full max-w-md">

                <div className="text-center mb-8">

                    <ChartNoAxesCombined
                        size={48}
                        className="mx-auto text-indigo-600 mb-3"
                    />

                    <h1 className="text-3xl font-bold">
                        Create Account
                    </h1>

                    <p className="text-slate-500 mt-2">
                        Get started with BizIntel AI
                    </p>

                </div>

                {error && (
                    <p className="bg-red-50 text-red-600 p-3 rounded-lg mb-4">
                        {error}
                    </p>
                )}

                <form
                    onSubmit={handleSubmit}
                    className="space-y-5"
                >

                    <div>
                        <label htmlFor="name" className="block mb-2 text-sm font-medium">
                            Full Name
                        </label>

                        <input
                            id="name"
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            autoComplete="name"
                            maxLength={100}
                            required
                            className="w-full border border-slate-300 rounded-lg p-3"
                            placeholder="Enter full name"
                        />
                    </div>

                    <div>
                        <label htmlFor="email" className="block mb-2 text-sm font-medium">
                            Email
                        </label>

                        <input
                            id="email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            autoComplete="email"
                            required
                            className="w-full border border-slate-300 rounded-lg p-3"
                            placeholder="Enter email"
                        />
                    </div>

                    <div>
                        <label htmlFor="password" className="block mb-2 text-sm font-medium">
                            Password
                        </label>

                        <input
                            id="password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            autoComplete="new-password"
                            minLength={8}
                            required
                            className="w-full border border-slate-300 rounded-lg p-3"
                            placeholder="Minimum 8 characters"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={submitting}
                        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-lg font-semibold disabled:opacity-50"
                    >
                        {submitting
                            ? "Creating account..."
                            : "Create Account"}
                    </button>

                </form>

                <p className="text-center mt-6 text-sm text-slate-600">

                    Already have an account?{" "}

                    <Link
                        to="/login"
                        className="text-indigo-600 font-semibold"
                    >
                        Login
                    </Link>

                </p>

            </div>

        </div>

    );
}