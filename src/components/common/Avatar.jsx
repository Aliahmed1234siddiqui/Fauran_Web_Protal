/** Round profile picture, or the first letter of the name when there is no picture. */
export default function Avatar({ user, size = 36, className = "" }) {
  const initial = (user?.name || "?").trim()[0]?.toUpperCase();
  const style = { width: size, height: size, fontSize: size * 0.42 };
  if (user?.profileImage) {
    return <img src={user.profileImage} alt="" style={style} className={`shrink-0 rounded-full object-cover ${className}`} />;
  }
  return (
    <span style={style} aria-hidden className={`grid shrink-0 place-items-center rounded-full bg-brand-amber font-bold text-[#5a2410] ${className}`}>
      {initial}
    </span>
  );
}
