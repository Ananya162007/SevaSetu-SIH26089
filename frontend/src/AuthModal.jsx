import { useState } from "react";
import {
  X,
  ShieldCheck,
  UserRound,
  BriefcaseBusiness,
} from "lucide-react";

import "./AuthModal.css";

const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
const WORKER_SKILLS = [
  "AC Technician",
  "Electrician",
  "Plumber",
  "Carpenter",
  "Painter",
  "Cleaner",
  "Gardener",
];

export default function AuthModal({ role, onClose, onSuccess }) {
  const [isRegister, setIsRegister] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    password: "",
    city: "",
    skills: [],
  });

  const roleName = role.toLowerCase();

  function updateField(event) {
    setForm((previous) => ({
      ...previous,
      [event.target.name]: event.target.value,
    }));
  }

  function toggleSkill(skill) {
    setForm((previous) => ({
      ...previous,
      skills: previous.skills.includes(skill)
        ? previous.skills.filter((item) => item !== skill)
        : [...previous.skills, skill],
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (
      isRegister &&
      roleName === "worker" &&
      form.skills.length === 0
    ) {
      setError("Please select at least one professional skill.");
      return;
    }

    setLoading(true);

    const endpoint = isRegister
      ? "/auth/register"
      : "/auth/login";

    const payload = isRegister
      ? {
          full_name: form.full_name,
          email: form.email,
          phone: form.phone || null,
          password: form.password,
          role: roleName,
          ...(roleName === "worker"
            ? {
                city: form.city,
                skills: form.skills,
              }
            : {}),
        }
      : {
          email: form.email,
          password: form.password,
        };

    try {
      const response = await fetch(`${API}${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : "Authentication failed."
        );
      }

      if (data.user.role.toLowerCase() !== roleName) {
        throw new Error(
          `This account is not registered as ${roleName}.`
        );
      }

      localStorage.setItem(
        "sevasetu_token",
        data.access_token
      );

      localStorage.setItem(
        "sevasetu_user",
        JSON.stringify(data.user)
      );

      onSuccess(data.user);
    } catch (err) {
      setError(
        err.message || "Unable to connect to the server."
      );
    } finally {
      setLoading(false);
    }
  }

  const RoleIcon =
    roleName === "worker"
      ? BriefcaseBusiness
      : roleName === "admin"
      ? ShieldCheck
      : UserRound;

  return (
    <div className="auth-overlay" onMouseDown={onClose}>
      <div
        className="auth-modal"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button className="auth-close" onClick={onClose}>
          <X size={21} />
        </button>

        <div className="auth-logo">
          <RoleIcon size={29} />
        </div>

        <span className="auth-eyebrow">
          WELCOME TO SEVASETU
        </span>

        <h2>
          {isRegister
            ? "Create Your Account"
            : "Welcome Back"}
        </h2>

        <p className="auth-description">
          {isRegister
            ? `Join SevaSetu as a ${roleName}.`
            : `Sign in to your ${roleName} account.`}
        </p>

        <div className="auth-tabs">
          <button
            type="button"
            className={!isRegister ? "active" : ""}
            onClick={() => {
              setIsRegister(false);
              setError("");
            }}
          >
            Login
          </button>

          {roleName !== "admin" && (
            <button
              type="button"
              className={isRegister ? "active" : ""}
              onClick={() => {
                setIsRegister(true);
                setError("");
              }}
            >
              Register
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          {isRegister && (
            <>
              <label>Full Name</label>

              <input
                name="full_name"
                placeholder="Enter your full name"
                value={form.full_name}
                onChange={updateField}
                minLength={2}
                required
              />

              {roleName === "worker" && (
                <>
                  <label>City</label>

                  <input
                    name="city"
                    placeholder="Enter your city"
                    value={form.city}
                    onChange={updateField}
                    required
                  />
                </>
              )}

              {roleName === "worker" && (
                <div className="worker-skills-section">
                  <label>
                    Professional Skills
                  </label>

                  <p>
                    Select all services you can provide.
                  </p>

                  <div className="worker-skills-grid">
                    {WORKER_SKILLS.map((skill) => (
                      <label
                        key={skill}
                        className={`worker-skill-option ${
                          form.skills.includes(skill)
                            ? "selected"
                            : ""
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={form.skills.includes(skill)}
                          onChange={() => toggleSkill(skill)}
                        />

                        <span>{skill}</span>
                      </label>
                    ))}
                  </div>

                  <small>
                    {form.skills.length} skill(s) selected
                  </small>
                </div>
              )}

              <label>Phone Number</label>

              <input
                name="phone"
                placeholder="Enter phone number"
                value={form.phone}
                onChange={updateField}
              />
            </>
          )}

          <label>Email Address</label>

          <input
            type="email"
            name="email"
            placeholder="Enter your email"
            value={form.email}
            onChange={updateField}
            required
          />

          <label>Password</label>

          <input
            type="password"
            name="password"
            placeholder="Minimum 8 characters"
            value={form.password}
            onChange={updateField}
            minLength={8}
            required
          />

          {error && (
            <div className="auth-error">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="auth-submit"
            disabled={loading}
          >
            {loading
              ? "Please wait..."
              : isRegister
              ? "Create Account"
              : "Login to SevaSetu"}
          </button>
        </form>

        <div className="auth-security">
          <ShieldCheck size={16} />
          Secure authentication powered by SevaSetu
        </div>
      </div>
    </div>
  );
}