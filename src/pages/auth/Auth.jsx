import { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, KeyRound, Loader2, Lock, Mail, Phone, ShieldCheck, User } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../store/auth.js";
import * as authApi from "../../api/auth.js";
import { errorMessage } from "../../utils/errors.js";
import ThemeToggle from "../../components/common/ThemeToggle.jsx";

/** Same structure as the admin portal sign-in: art panel on the left, form on the right. */
function AuthLayout({ title, subtitle, children, footer, headline }) {
  useEffect(() => {
    document.title = `${title} | Fauran Mart`;
  }, [title]);
  return (
    <div className="login">
      <section className="login-art">
        <div className="flex items-center gap-3">
          <img src="/logo.png" alt="Fauran Mart" width="40" height="40" className="h-10 w-10 rounded-xl shadow-[0_6px_14px_-6px_rgba(9,90,81,.55)]" />
          <div className="leading-tight">
            <strong className="block text-[17px] font-extrabold tracking-tight">Fauran Mart</strong>
            <small className="block text-[10.5px] font-bold uppercase tracking-[1.4px] text-[#ffc4ad]">Fresh groceries</small>
          </div>
        </div>
        <div>
          <h2>{headline || <>Your neighbourhood store, <em>one walk away.</em></>}</h2>
          <p>Step into a real 3D supermarket, pick your favourites off the shelf and get them delivered in minutes, with live order tracking.</p>
        </div>
        <div className="login-cards">
          <div><strong>3D store</strong><span>Walk the real aisles</span></div>
          <div><strong>Fast</strong><span>Delivered in minutes</span></div>
          <div><strong>Live</strong><span>Track your rider</span></div>
        </div>
      </section>

      <section className="login-panel">
        <div className="absolute right-5 top-5"><ThemeToggle /></div>
        <div className="login-form">
          <img src="/logo.png" alt="Fauran Mart" width="56" height="56" className="mb-4 h-14 w-14 rounded-2xl shadow-[0_10px_22px_-10px_rgba(9,90,81,.6)] min-[1101px]:hidden" />
          <h1>{title}</h1>
          <p>{subtitle}</p>
          {children}
          {footer && <div className="login-switch">{footer}</div>}
          <div className="login-foot"><ShieldCheck size={15} aria-hidden /> Your details are kept private and used only to deliver your orders.</div>
        </div>
      </section>
    </div>
  );
}

function Field({ label, id, icon: Icon, type, ...props }) {
  const [show, setShow] = useState(false);
  const isPassword = type === "password";
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <div className="input-group">
        {Icon && <span className="input-affix"><Icon size={16} aria-hidden /></span>}
        <input id={id} className="input" type={isPassword && show ? "text" : type} {...props} />
        {isPassword && (
          <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"} className="grid w-11 place-items-center text-ink-3 hover:text-ink-2">
            {show ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        )}
      </div>
    </div>
  );
}

function Submit({ busy, busyLabel, children }) {
  return (
    <button className="btn-primary btn-lg w-full" disabled={busy}>
      {busy ? <><Loader2 size={16} className="animate-spin" aria-hidden /> {busyLabel}</> : <>{children} <ArrowRight size={16} aria-hidden /></>}
    </button>
  );
}

function useFinishLogin() {
  const setSession = useAuth((s) => s.setSession);
  const navigate = useNavigate();
  const { from = "/", pendingAdd } = useLocation().state || {};
  return (data) => {
    if (data.user.role !== "customer") {
      toast.error("This portal is for customers. Please use your own app.");
      return;
    }
    setSession(data);
    navigate(from, { replace: true, state: pendingAdd ? { pendingAdd } : undefined });
  };
}

export function LoginPage() {
  const token = useAuth((s) => s.token);
  const finish = useFinishLogin();
  const [form, setForm] = useState({ identifier: "", password: "" });
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  if (token) return <Navigate to="/" replace />;

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      finish(await authApi.login(form.identifier.trim(), form.password));
    } catch (err) {
      const msg = errorMessage(err);
      toast.error(msg);
      if (/verify your email/i.test(msg) && form.identifier.includes("@")) {
        await authApi.resendOtp(form.identifier.trim()).catch(() => {});
        navigate("/verify", { state: { email: form.identifier.trim() } });
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to shop from your neighbourhood store." footer={<>New to Fauran Mart? <Link to="/register">Create an account</Link></>}>
      <form onSubmit={submit}>
        <Field id="identifier" label="Email or phone" icon={Mail} autoComplete="username" required autoFocus placeholder="name@email.com" value={form.identifier} onChange={(e) => setForm({ ...form, identifier: e.target.value })} />
        <Field id="password" label="Password" icon={Lock} type="password" autoComplete="current-password" required placeholder="••••••••" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <div className="-mt-2 text-right"><Link to="/forgot" className="text-[13px] font-semibold text-brand">Forgot password?</Link></div>
        <Submit busy={busy} busyLabel="Signing in...">Sign in</Submit>
      </form>
    </AuthLayout>
  );
}

export function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await authApi.register(form);
      toast.success("We sent a code to your email.");
      navigate("/verify", { state: { email: form.email } });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join Fauran Mart and get groceries in minutes."
      headline={<>Groceries in minutes, <em>from the shelf to your door.</em></>}
      footer={<>Already registered? <Link to="/login">Sign in</Link></>}
    >
      <form onSubmit={submit}>
        <Field id="name" label="Full name" icon={User} required value={form.name} onChange={set("name")} autoComplete="name" placeholder="Your name" />
        <Field id="email" label="Email" icon={Mail} type="email" required value={form.email} onChange={set("email")} autoComplete="email" placeholder="name@email.com" />
        <Field id="phone" label="Phone" icon={Phone} type="tel" required value={form.phone} onChange={set("phone")} autoComplete="tel" placeholder="03xx xxxxxxx" />
        <Field id="password" label="Password (min 6 characters)" icon={Lock} type="password" required minLength={6} value={form.password} onChange={set("password")} autoComplete="new-password" placeholder="••••••••" />
        <Submit busy={busy} busyLabel="Creating account...">Create account</Submit>
      </form>
    </AuthLayout>
  );
}

export function VerifyPage() {
  const email = useLocation().state?.email || "";
  const finish = useFinishLogin();
  const [value, setValue] = useState({ email, otp: "" });
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      finish(await authApi.verifyOtp(value.email.trim(), value.otp.trim()));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Verify your email"
      subtitle="Enter the code we emailed you."
      headline={<>One quick step, <em>then you are in.</em></>}
      footer={<>Did not get it? <button type="button" onClick={() => authApi.resendOtp(value.email).then(() => toast.success("Code sent")).catch((err) => toast.error(errorMessage(err)))}>Resend code</button></>}
    >
      <form onSubmit={submit}>
        <Field id="email" label="Email" icon={Mail} type="email" required value={value.email} onChange={(e) => setValue({ ...value, email: e.target.value })} />
        <Field id="otp" label="Verification code" icon={KeyRound} required inputMode="numeric" autoComplete="one-time-code" placeholder="123456" value={value.otp} onChange={(e) => setValue({ ...value, otp: e.target.value })} />
        <Submit busy={busy} busyLabel="Verifying...">Verify and continue</Submit>
      </form>
    </AuthLayout>
  );
}

export function ForgotPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({ email: "", otp: "", newPassword: "" });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      if (step === 1) {
        await authApi.forgotPassword(form.email);
        toast.success("Code sent to your email");
        setStep(2);
      } else {
        await authApi.resetPassword(form);
        toast.success("Password updated. Please sign in.");
        navigate("/login");
      }
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Reset your password"
      subtitle={step === 1 ? "Enter your email and we will send you a code." : "Enter the code and choose a new password."}
      headline={<>Locked out? <em>We have got you.</em></>}
      footer={<Link to="/login">Back to sign in</Link>}
    >
      <form onSubmit={submit}>
        <Field id="email" label="Email" icon={Mail} type="email" required value={form.email} onChange={set("email")} disabled={step === 2} placeholder="name@email.com" />
        {step === 2 && (
          <>
            <Field id="otp" label="Verification code" icon={KeyRound} required value={form.otp} onChange={set("otp")} placeholder="123456" />
            <Field id="newPassword" label="New password" icon={Lock} type="password" minLength={6} required value={form.newPassword} onChange={set("newPassword")} autoComplete="new-password" placeholder="••••••••" />
          </>
        )}
        <Submit busy={busy} busyLabel="Please wait...">{step === 1 ? "Send code" : "Reset password"}</Submit>
      </form>
    </AuthLayout>
  );
}
