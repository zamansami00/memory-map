// Shared PNG icon component. Keep icon filenames in public/icons/.
// Reusable PNG icon loader. Add your named PNG files to public/icons/.
function AppIcon({ name, alt = "", className = "app-icon", tone = "default" }) {
  const iconBase = tone === "green" ? `${name}-green` : name;

  return (
    <span
      className={`app-icon-wrap ${tone === "green" ? "app-icon-green" : ""}`}
      role={alt ? "img" : undefined}
      aria-label={alt || undefined}
    >
      <img
        className={`${className} app-icon-default`}
        src={`/icons/${iconBase}.png`}
        alt=""
        aria-hidden="true"
      />
      <img
        className={`${className} app-icon-hover`}
        src={`/icons/${iconBase}-hover.png`}
        alt=""
        aria-hidden="true"
      />
    </span>
  );
}


export default AppIcon;
