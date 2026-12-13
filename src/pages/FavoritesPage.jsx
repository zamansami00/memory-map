import AppIcon from "../components/AppIcon";

// FAVORITES PAGE — INDIVIDUAL PHOTOS, NOT WHOLE MEMORIES
function FavoritesPage({ memories, onBack, onToggleFavorite, onOpenMap }) {
  const favoritePhotos = memories.flatMap(memory => {
    const memoryPhotos = memory.photos?.length
      ? memory.photos
      : (memory.photo ? [{ photo_url: memory.photo }] : []);
    return memoryPhotos
      .filter(photo => photo.photo_url && photo.is_favorite)
      .map((photo, index) => ({
        ...photo,
        memory,
        key: `${memory.id}-${photo.id || index}`
      }));
  });

  return (
    <div className="mm-favorites-page" >
      <div className="mm-favorites-page-content" >
        <button className="mm-favorites-back-button" onClick={onBack} >← Back</button>
        <header className="mm-favorites-page-header" >
          <h1 className="mm-favorites-page-heading" >Your Favorite Photos</h1>
          <p className="mm-favorites-page-subtitle" >Only the individual photos you have hearted appear here.</p>
        </header>
        {favoritePhotos.length === 0 ? (
          <div className="mm-favorites-empty-state" >
            <h2 className="mm-favorites-empty-state-heading" >No favorite photos yet</h2>
            <p>Open Gallery and tap the heart on any individual photo.</p>
          </div>
        ) : (
          <main className="mm-favorites-photo-grid" >
            {favoritePhotos.map(item => (
              <article className="mm-favorites-photo-card" key={item.key} >
                <img className="mm-favorites-photo-image" src={item.photo_url} alt={item.memory.title || "Favorite photo"} loading="lazy"  />
                <div className="mm-favorites-photo-card-details" >
                  <div className="mm-favorites-photo-card-heading-row" >
                    <div className="mm-favorites-photo-title" >{item.memory.title || "Untitled memory"}</div>
                    <button className="mm-favorites-remove-toggle-button" onClick={() => onToggleFavorite(item.memory, item)} aria-label="Remove photo from favorites" ><AppIcon name="heart-red" alt="Remove from favorites" /></button>
                  </div>
                  <div className="mm-favorites-photo-date" ><AppIcon name="calendar" alt="Date" /> {item.memory.date || "Date not available"}</div>
                  <button className="mm-favorites-view-on-map-button favorites-map-icon-button" onClick={() => onOpenMap(item.memory.location)} aria-label="View memory on map" title="View memory on map"><AppIcon name="favorites-map" alt="View memory on map" /></button>
                </div>
              </article>
            ))}
          </main>
        )}
        <p className="mm-favorites-photo-count" >{favoritePhotos.length} favorite photos</p>
      </div>
    </div>
  );
}


export default FavoritesPage;
