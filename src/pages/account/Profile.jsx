import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Camera, KeyRound, MapPin, Receipt, Save } from "lucide-react";
import { changePassword, getProfile, updateProfile } from "../../api/profile.js";
import { useAuth } from "../../store/auth.js";
import { errorMessage } from "../../utils/errors.js";
import { ErrorState, Spinner } from "../../components/common/States.jsx";
import PageHeader from "../../components/common/PageHeader.jsx";
import Avatar from "../../components/common/Avatar.jsx";

function Stat({ to, Icon, value, label }) {
  return (
    <Link to={to} className="flex items-center gap-3 rounded-2xl bg-surface2 p-3 transition hover:bg-surface3">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand/10 text-brand"><Icon size={19} aria-hidden /></span>
      <span className="leading-tight"><strong className="block text-lg">{value}</strong><span className="text-xs text-ink-2">{label}</span></span>
    </Link>
  );
}

function DetailsForm({ profile }) {
  const qc = useQueryClient();
  const setSession = useAuth((s) => s.setSession);
  const fileRef = useRef(null);
  const [form, setForm] = useState({ name: profile.user.name || "", phone: profile.user.phone || "" });
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const save = useMutation({
    mutationFn: updateProfile,
    onSuccess: (data) => {
      const user = data?.user || data;
      // keep the header (name + picture) in step with what was saved
      setSession({ accessToken: useAuth.getState().token, user: { ...useAuth.getState().user, ...user } });
      qc.invalidateQueries({ queryKey: ["profile"] });
      setImage(null);
      toast.success("Profile updated");
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  function pickImage(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("Please choose an image file");
    if (file.size > 5 * 1024 * 1024) return toast.error("Image must be under 5 MB");
    setImage(file);
    setPreview(URL.createObjectURL(file));
  }

  const changed = form.name.trim() !== (profile.user.name || "") || form.phone.trim() !== (profile.user.phone || "") || image;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const name = form.name.trim();
        const phone = form.phone.trim();
        save.mutate({
          name: name !== profile.user.name ? name : undefined,
          phone: phone !== (profile.user.phone || "") ? phone : undefined,
          profileImage: image || undefined,
        });
      }}
      className="card p-5 sm:p-6"
    >
      <h2 className="mb-5 text-lg">Personal details</h2>
      <div className="mb-6 flex items-center gap-4">
        <div className="relative">
          <Avatar user={{ ...profile.user, profileImage: preview || profile.user.profileImage }} size={84} />
          <button type="button" onClick={() => fileRef.current?.click()} className="absolute -bottom-1 -right-1 grid h-8 w-8 place-items-center rounded-full border-2 border-card bg-brand-solid text-white" aria-label="Change profile picture">
            <Camera size={14} aria-hidden />
          </button>
          <input ref={fileRef} type="file" accept="image/*" onChange={pickImage} className="hidden" />
        </div>
        <div className="min-w-0 leading-tight">
          <strong className="block truncate text-base">{profile.user.name}</strong>
          <span className="block truncate text-sm text-ink-2">{profile.user.email}</span>
          {image && <span className="text-xs font-semibold text-brand">New picture selected. Save to apply.</span>}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="pf-name">Full name</label>
          <input id="pf-name" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required minLength={2} autoComplete="name" />
        </div>
        <div>
          <label className="label" htmlFor="pf-phone">Phone</label>
          <input id="pf-phone" className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} inputMode="tel" autoComplete="tel" placeholder="03xx xxxxxxx" />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="pf-email">Email</label>
          <input id="pf-email" className="input opacity-70" value={profile.user.email || ""} disabled />
          <p className="mt-1 text-xs text-ink-3">Your email is your verified sign-in and cannot be changed here.</p>
        </div>
      </div>
      <div className="mt-6 flex justify-end">
        <button className="btn-primary" disabled={!changed || save.isPending}><Save size={16} aria-hidden /> {save.isPending ? "Saving..." : "Save changes"}</button>
      </div>
    </form>
  );
}

/** Which password field a server message belongs to. */
function passwordErrors(message) {
  if (message === "Current password is incorrect") return { current: message };
  if (message.startsWith("New password must be") || message.startsWith("The new password must be")) return { next: message };
  if (message.startsWith("Missing required field")) {
    return {
      ...(message.includes("currentPassword") && { current: "Enter your current password" }),
      ...(message.includes("newPassword") && { next: "Enter a new password" }),
    };
  }
  return null;
}

function PasswordForm() {
  const [form, setForm] = useState({ current: "", next: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const change = useMutation({
    mutationFn: () => changePassword(form.current, form.next),
    onSuccess: () => {
      toast.success("Password changed");
      setForm({ current: "", next: "", confirm: "" });
    },
    onError: (err) => {
      const message = errorMessage(err);
      const fields = passwordErrors(message);
      if (fields) setErrors(fields);
      else toast.error(message);
    },
  });
  const mismatch = form.confirm && form.next !== form.confirm;
  const field = (key, label, auto) => (
    <div>
      <label className="label" htmlFor={`pw-${key}`}>{label}</label>
      <input id={`pw-${key}`} type="password" className="input" value={form[key]} onChange={(e) => { setForm({ ...form, [key]: e.target.value }); setErrors({ ...errors, [key]: undefined }); }} autoComplete={auto} aria-invalid={!!errors[key]} aria-describedby={errors[key] ? `pw-${key}-error` : undefined} />
      {errors[key] && <p id={`pw-${key}-error`} role="alert" className="mt-1 text-xs font-semibold text-danger">{errors[key]}</p>}
    </div>
  );
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const found = {};
        if (!form.current) found.current = "Enter your current password";
        if (form.next.length < 6) found.next = "New password must be at least 6 characters";
        if (!form.confirm) found.confirm = "Confirm your new password";
        setErrors(found);
        if (!Object.keys(found).length && !mismatch) change.mutate();
      }}
      className="card p-5 sm:p-6"
    >
      <h2 className="mb-5 flex items-center gap-2 text-lg"><KeyRound size={18} className="text-brand" aria-hidden /> Change password</h2>
      <div className="grid gap-4">
        {field("current", "Current password", "current-password")}
        {field("next", "New password (min 6 characters)", "new-password")}
        {field("confirm", "Confirm new password", "new-password")}
        {mismatch && <p role="alert" className="text-xs font-semibold text-danger">The passwords do not match.</p>}
      </div>
      <div className="mt-6 flex justify-end">
        <button className="btn-ghost" disabled={change.isPending || mismatch}>{change.isPending ? "Updating..." : "Update password"}</button>
      </div>
    </form>
  );
}

/** Edit profile: name, phone, picture and password. Email is the verified login and stays read-only. */
export default function ProfilePage() {
  const { data, isLoading, isError, error, refetch } = useQuery({ queryKey: ["profile"], queryFn: getProfile });
  if (isLoading) return <Spinner />;
  if (isError) return <ErrorState message={errorMessage(error)} onRetry={refetch} />;
  return (
    <>
      <PageHeader title="Edit profile" subtitle="Keep your details up to date" />
      <div className="grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
        <DetailsForm profile={data} />
        <div className="space-y-6">
          <section className="card grid gap-3 p-5" aria-label="Account summary">
            <Stat to="/orders" Icon={Receipt} value={data.orderCount} label="Orders placed" />
            <Stat to="/addresses" Icon={MapPin} value={data.addressCount} label="Saved addresses" />
          </section>
          <PasswordForm />
        </div>
      </div>
    </>
  );
}
