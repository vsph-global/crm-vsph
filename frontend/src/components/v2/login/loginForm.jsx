import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Loader2, AlertCircle, ArrowRight } from 'lucide-react'
import { api } from "../../../utils/api"
import { isLoginResponse } from "./loginResponse.js"

const LOGIN_TIMEOUT_MS = 20000;

const fieldError = (input) => {
    if (input.validity.valueMissing) return input.name === 'email' ? 'Enter your work email.' : 'Enter your password.';
    if (input.validity.typeMismatch) return 'Enter a valid email address.';
    return '';
};

const LoginForm = ({ title = "Welcome back", subtitle = "Sign in to your CRM workspace." }) => {
    const [showPassword, setShowPassword] = useState(false);
    const [capsLock, setCapsLock] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [fieldErrors, setFieldErrors] = useState({});
    const activeRequest = useRef(null);
    const navigate = useNavigate();

    useEffect(() => () => {
        const request = activeRequest.current;
        activeRequest.current = null;
        request?.abort();
    }, []);

    const handleFieldInput = (event) => {
        const input = event.currentTarget;
        if (fieldErrors[input.name]) {
            const message = fieldError(input);
            setFieldErrors(previous => ({ ...previous, [input.name]: message }));
        }
        setError(null);
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        if (activeRequest.current) return;
        const form = e.currentTarget;
        const email = form.elements.namedItem('email');
        const password = form.elements.namedItem('password');
        const errors = { email: fieldError(email), password: fieldError(password) };
        setFieldErrors(errors);
        setError(null);
        if (errors.email || errors.password) {
            (errors.email ? email : password).focus();
            return;
        }

        // Read actual browser values, including password-manager autofill.
        const credentials = new FormData(form);
        const controller = new AbortController();
        activeRequest.current = controller;
        const timeout = setTimeout(() => controller.abort(), LOGIN_TIMEOUT_MS);
        setIsLoading(true);
        setShowPassword(false);
        try {
            const res = await api.post("/api/auth/login", {
                email: credentials.get('email'),
                password: credentials.get('password'),
            }, { signal: controller.signal, authenticated: false });
            if (activeRequest.current !== controller) return;
            if (controller.signal.aborted) throw new DOMException('Login timed out', 'AbortError');

            if (res?.success === true) {
                if (!isLoginResponse(res)) {
                    setError("The service returned an invalid sign-in response. Contact your administrator.");
                    return;
                }
                const user = res.user;
                localStorage.setItem("vsph_user_id", user.id);
                localStorage.setItem("vsph_user_role", user.role);
                localStorage.setItem("vsph_user_name", user.name);
                localStorage.setItem("vsph_user_email", user.email);
                localStorage.setItem("vsph_user_owner", user.isTenantOwner ? "true" : "false");
                localStorage.setItem("vsph_org_role", user.orgRole || "");
                localStorage.setItem("vsph_tenant_id", user.tenantId || "");
                localStorage.setItem("vsph_tenant_name", user.tenantName || "");
                localStorage.setItem("vsph_tenant_code", user.tenantCode || "");
                localStorage.setItem("vsph_user_modules", JSON.stringify(user.modules ?? null));
                localStorage.setItem("vsph_user_actions", JSON.stringify(user.moduleActions ?? null));
                // Publish the token only after its associated metadata has been written.
                localStorage.setItem("vsph_auth_token", res.token);

                if (user.role === "SUPER_ADMIN") {
                    navigate("/superadmin");
                } else {
                    navigate("/v2/dashboard");
                }
            } else if (res?.success === false) {
                setError("Unable to sign in. Check your details or contact your administrator.");
            } else {
                setError("The service returned an invalid sign-in response. Contact your administrator.");
            }
        } catch (err) {
            if (activeRequest.current !== controller) return;
            if (controller.signal.aborted) {
                setError("Sign-in timed out. Check your connection and try again.");
            } else if (err.code === "API_NOT_CONFIGURED") {
                setError("Sign-in is not configured. Contact your administrator.");
            } else if (err.code === "INVALID_API_RESPONSE") {
                setError("The service returned an invalid sign-in response. Contact your administrator.");
            } else if (err.status === 400) {
                setError("Check your email and password, then try again.");
            } else if (err.status === 401 || err.status === 404) {
                setError("Unable to sign in. Check your email and password, or contact your administrator.");
            } else if (err.status === 403) {
                setError("Access is unavailable. Check your invitation or contact your administrator.");
            } else if (err.status === 429) {
                setError("Too many attempts. Try again later.");
            } else if (err.status >= 500) {
                setError("The service is temporarily unavailable. Try again shortly.");
            } else {
                setError("Unable to connect. Check your connection and try again.");
            }
        } finally {
            clearTimeout(timeout);
            if (activeRequest.current === controller) {
                activeRequest.current = null;
                setIsLoading(false);
            }
        }
    }

    const updateCapsLock = (event) => setCapsLock(event.getModifierState("CapsLock"));

    return (
        <section className="crm-login-form" aria-labelledby="login-title">
            <div className="crm-login-heading">
                <h1 id="login-title">{title}</h1>
                <p>{subtitle}</p>
            </div>

            <form method="post" noValidate onSubmit={handleLogin} aria-busy={isLoading}>
                <div className="crm-login-field">
                    <label htmlFor="email">Work email</label>
                    <input
                        id="email"
                        name="email"
                        type="email"
                        autoComplete="username"
                        autoCapitalize="none"
                        spellCheck={false}
                        aria-invalid={!!fieldErrors.email}
                        aria-describedby={fieldErrors.email ? "login-email-error" : undefined}
                        placeholder="you@company.com"
                        readOnly={isLoading}
                        onInput={handleFieldInput}
                        required
                    />
                    {fieldErrors.email && <p id="login-email-error" className="crm-login-field-error" role="alert">{fieldErrors.email}</p>}
                </div>

                <div className="crm-login-field">
                    <div className="crm-login-field-heading">
                        <label htmlFor="password">Password</label>
                        {capsLock && <span id="login-caps-lock" role="status" className="crm-login-caps-lock">Caps Lock is on</span>}
                    </div>
                    <div className="crm-login-password">
                        <input
                            id="password"
                            name="password"
                            type={showPassword ? "text" : "password"}
                            autoComplete="current-password"
                            aria-invalid={!!fieldErrors.password}
                            aria-describedby={[fieldErrors.password && "login-password-error", capsLock && "login-caps-lock"].filter(Boolean).join(" ") || undefined}
                            onKeyDown={updateCapsLock}
                            onKeyUp={updateCapsLock}
                            onBlur={() => setCapsLock(false)}
                            placeholder="Enter your password"
                            readOnly={isLoading}
                            onInput={handleFieldInput}
                            required
                        />
                        <button
                            type="button"
                            className="crm-login-password-toggle"
                            disabled={isLoading}
                            onClick={() => setShowPassword(visible => !visible)}
                            aria-label={showPassword ? "Hide password" : "Show password"}
                        >
                            <span className="crm-login-toggle-icon" data-visible={!showPassword} aria-hidden="true"><Eye size={19} /></span>
                            <span className="crm-login-toggle-icon" data-visible={showPassword} aria-hidden="true"><EyeOff size={19} /></span>
                        </button>
                    </div>
                    {fieldErrors.password && <p id="login-password-error" className="crm-login-field-error" role="alert">{fieldErrors.password}</p>}
                </div>

                <button type="submit" disabled={isLoading} className="crm-login-submit" data-loading={isLoading}>
                    <span>{isLoading ? "Signing in…" : "Sign in"}</span>
                    <span className="crm-login-submit-icon" aria-hidden="true">
                        <span className="crm-login-arrow-layer"><ArrowRight size={18} /></span>
                        {isLoading && <span className="crm-login-loading-layer"><Loader2 size={18} className="crm-login-spinner" /></span>}
                    </span>
                </button>
            </form>
            <span className="sr-only" role="status">{isLoading ? "Signing in…" : ""}</span>

            <div className="crm-login-feedback">
                <p className="crm-login-help">Need access? Contact your administrator.</p>
                <div role="alert" aria-atomic="true">
                    {error && (
                        <div className="crm-login-error">
                            <AlertCircle size={18} aria-hidden="true" />
                            <span>{error}</span>
                        </div>
                    )}
                </div>
            </div>
        </section>
    )
}

export default LoginForm
