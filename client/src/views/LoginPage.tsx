import React, { useState } from "react";
import { useNavigate, useLocation, Link } from "react-router";
import { useAuth } from "@/auth/useAuth";
import { UserRole } from "@/auth/types";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { FormField } from "@/components/ui/FormField";
import { CaliperDivider } from "@/components/ui/CaliperDivider";
import { Eye, EyeOff, KeyRound, ArrowLeft, Zap, Lock } from "lucide-react";

export function LoginPage() {
  const { login, status, error } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("Admin");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});

  const from = (location.state as { from?: { pathname: string } })?.from?.pathname || "/app";

  const handle1ClickLogin = async (seedEmail: string, seedRole: UserRole) => {
    try {
      const seedPassword = seedEmail === "admin@lifelink.com" ? "admin123" : seedEmail === "staff@lifelink.com" ? "staff123" : "hospital123";
      await login({ email: seedEmail, password: seedPassword, role: seedRole });
      navigate(from, { replace: true });
    } catch {
      // Handled by AuthContext error state
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const errors: { email?: string; password?: string } = {};
    if (!email.trim()) errors.email = "Email address is required.";
    if (!password) errors.password = "Password is required.";

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    try {
      await login({ email, password, role });
      navigate(from, { replace: true });
    } catch {
      // Handled by AuthContext error state
    }
  };

  const isLoading = status === "AUTHENTICATING";

  return (
    <div className="gateway min-h-screen bg-quartz text-primary-text flex flex-col justify-between p-4 sm:p-6 selection:bg-arterial-crimson selection:text-white select-none">
      {/* Top Header */}
      <header className="max-w-xl mx-auto w-full flex items-center justify-between pb-6 border-b border-structural-line font-mono text-xs text-secondary-text">
        <Link
          to="/"
          className="flex items-center gap-1.5 hover:text-primary-text transition-colors font-body text-xs"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to the journey</span>
        </Link>
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-laser-emerald" />
          <span>Life Link</span>
        </div>
      </header>

      {/* Main Clinical Authentication Stage */}
      <main className="max-w-xl mx-auto w-full my-auto py-8">
        <div className="border border-structural-line rounded-xl bg-chamber p-6 sm:p-8 space-y-6 shadow-2xl">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-mono text-secondary-text">
              <span className="uppercase tracking-widest text-[10px]">Workstation access</span>
              <span className="text-laser-emerald font-semibold"></span>
            </div>
            <h1 className="font-display font-black text-2xl sm:text-3xl text-primary-text tracking-tight uppercase">
              Sign in
            </h1>
            <p className="font-body text-xs sm:text-sm text-secondary-text leading-relaxed">
              Choose a demo role or sign in with your account.
            </p>
          </div>

          {/* 1-Click Role Gateway */}
          <div className="space-y-2.5">
            <div className="text-[11px] font-mono text-secondary-text uppercase tracking-wider flex items-center gap-1.5">
              <Zap className="w-3 h-3 text-laser-emerald" /> Demo access
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono">
              <button
                type="button"
                disabled={isLoading}
                onClick={() => handle1ClickLogin("admin@lifelink.com", "Admin")}
                className="p-3 rounded-lg border border-structural-line bg-quartz/60 hover:border-laser-emerald hover:bg-quartz transition-all text-left flex flex-col justify-between min-h-[68px] cursor-pointer disabled:opacity-50 group shadow-sm"
              >
                <span className="text-[10px] text-laser-emerald font-semibold uppercase">Admin Lead</span>
                <span className="font-display font-bold text-xs text-primary-text group-hover:text-laser-emerald transition-colors">Administrator</span>
              </button>

              <button
                type="button"
                disabled={isLoading}
                onClick={() => handle1ClickLogin("staff@lifelink.com", "Staff")}
                className="p-3 rounded-lg border border-structural-line bg-quartz/60 hover:border-arterial-crimson hover:bg-quartz transition-all text-left flex flex-col justify-between min-h-[68px] cursor-pointer disabled:opacity-50 group shadow-sm"
              >
                <span className="text-[10px] text-arterial-crimson font-semibold uppercase">Staff Lead</span>
                <span className="font-display font-bold text-xs text-primary-text group-hover:text-arterial-crimson transition-colors">Phlebotomy / Lab</span>
              </button>

              <button
                type="button"
                disabled={isLoading}
                onClick={() => handle1ClickLogin("hospital@lifelink.com", "Hospital")}
                className="p-3 rounded-lg border border-structural-line bg-quartz/60 hover:border-cryo-cobalt hover:bg-quartz transition-all text-left flex flex-col justify-between min-h-[68px] cursor-pointer disabled:opacity-50 group shadow-sm"
              >
                <span className="text-[10px] text-cryo-cobalt font-semibold uppercase">ICU Lead</span>
                <span className="font-display font-bold text-xs text-primary-text group-hover:text-cryo-cobalt transition-colors">Hospital Portal (ICU Requester)</span>
              </button>
            </div>
          </div>

          <CaliperDivider label="OR SIGN IN WITH CREDENTIALS" showTicks />

          {/* Form Error Alert */}
          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-lg border border-arterial-crimson/50 bg-arterial-crimson/10 text-arterial-crimson text-xs font-body flex items-start gap-2.5"
            >
              <Lock className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Authentication Failure: </span>
                <span>{error}</span>
              </div>
            </div>
          )}

          {/* Manual Login Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField
              label="Email Address"
              error={fieldErrors.email}
              required
            >
              {({ id }) => (
                <Input
                  id={id}
                  type="email"
                  placeholder="admin@lifelink.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isLoading}
                  autoComplete="email"
                />
              )}
            </FormField>

            <FormField
              label="Password"
              error={fieldErrors.password}
              required
            >
              {({ id }) => (
                <div className="relative">
                  <Input
                    id={id}
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={isLoading}
                    autoComplete="current-password"
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-secondary-text hover:text-primary-text p-1 min-h-[32px] min-w-[32px] flex items-center justify-center cursor-pointer"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              )}
            </FormField>

            <div className="space-y-1.5">
              <label htmlFor="login-role" className="block font-body text-xs font-medium text-secondary-text">
                Role
              </label>
              <select
                id="login-role"
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                disabled={isLoading}
                className="w-full bg-quartz border border-structural-line rounded-lg px-3 py-2 font-mono text-xs text-primary-text focus:outline-none focus:ring-1 focus:ring-arterial-crimson min-h-[40px]"
              >
                <option value="Admin">Admin (System Governance)</option>
                <option value="Staff">Staff (Clinical Workstations)</option>
                <option value="Hospital">Hospital (ICU Orders)</option>
              </select>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full mt-2 font-body font-semibold"
              isLoading={isLoading}
              leftIcon={<KeyRound className="w-4 h-4" />}
            >
              Authorize Gate Login
            </Button>
          </form>
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-xl mx-auto w-full text-center font-mono text-xs text-secondary-text pt-4 border-t border-structural-line">
        <span>Life Link · Blood bank management</span>
      </footer>
    </div>
  );
}
