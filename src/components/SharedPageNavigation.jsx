import AppIcon from "./AppIcon";

// SHARED TOP NAVIGATION FOR CONTENT PAGES (Memory Map keeps its own map navigation)
function SharedPageNavigation({ currentPage, setCurrentPage }) {
  const links = [
    ["home", "Home"],
    ["timeline", "Timeline"],
    ["people", "People"],
    ["tags", "Tags"],
    ["gallery", "Gallery"],
    ["favorites", "Favorites"]
  ];

  return (
    <header className="mm-shared-nav-shell">
      <nav className="mm-homepage-navigation" aria-label="Main navigation">
        <h2 className="mm-homepage-brand-heading mm-homepage-logo">
          <AppIcon name="map" alt="Map" /> Memory Map
        </h2>

        <div>
          {links.map(([page, label]) =>
            currentPage === page ? (
              <span key={page} className="mm-homepage-active-navigation-label" aria-current="page">
                {label}
              </span>
            ) : (
              <button
                key={page}
                type="button"
                className={`mm-homepage-${page}-navigation-button`}
                onClick={() => setCurrentPage(page)}
              >
                {label}
              </button>
            )
          )}
        </div>
      </nav>
    </header>
  );
}


export default SharedPageNavigation;
