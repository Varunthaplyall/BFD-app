"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { validateSignup } from "@/lib/auth/validation.js";

export default function SignupForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    // Same validation the API route enforces; fail fast before the network.
    const validation = validateSignup({ name, email, password });
    if (!validation.ok) {
      setFieldErrors(validation.errors);
      return;
    }
    setFieldErrors({});

    setPending(true);
    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setError(data.message || "Unable to create your account.");
        return;
      }

      const signInResult = await signIn("credentials", { email, password, redirect: false });
      if (signInResult?.error) {
        setError("Account created — please log in with your email and password.");
        return;
      }
      router.push("/account");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    // noValidate: the browser's native email/password validation would block
    // submission before our inline validation can show consistent errors.
    <form
      onSubmit={handleSubmit}
      noValidate
      className="mx-auto flex max-w-sm flex-col gap-4"
    >
      <h1 className="text-2xl font-semibold">Create your account</h1>
      <label className="flex flex-col gap-1">
        Name
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="border border-black/20 px-3 py-2"
          autoComplete="name"
        />
      </label>
      {fieldErrors.name && <p className="text-sm text-red-600">{fieldErrors.name}</p>}
      <label className="flex flex-col gap-1">
        Email
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="border border-black/20 px-3 py-2"
          autoComplete="email"
        />
      </label>
      {fieldErrors.email && <p className="text-sm text-red-600">{fieldErrors.email}</p>}
      <label className="flex flex-col gap-1">
        Password
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="border border-black/20 px-3 py-2"
          autoComplete="new-password"
        />
      </label>
      {fieldErrors.password && <p className="text-sm text-red-600">{fieldErrors.password}</p>}
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="bg-black px-4 py-2 text-white disabled:opacity-50"
      >
        Create account
      </button>
      <p className="text-sm">
        Already have an account?{" "}
        <Link href="/login" className="underline">Log in</Link>
      </p>
    </form>
  );
}
