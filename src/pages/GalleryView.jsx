import { useState } from "react";
import AppIcon from "../components/AppIcon";

// PINTEREST-STYLE PHOTO GALLERY
function GalleryView({ memories, onBack, onOpenMemory, onToggleFavorite }) {
  const [selectedMemory, setSelectedMemory] = useState(null);
  const [search, setSearch] = useState("");

  const photos = memories.flatMap(memory => {
    const memoryPhotos = memory.photos?.length
      ? memory.photos
      : (memory.photo ? [{ photo_url: memory.photo }] : []);
    return memoryPhotos
      .filter(photo => photo.photo_url)
      .map((photo, index) => ({
        ...photo,
        memory,
        key: `${memory.id}-${photo.id || index}`
      }));
  }).filter(item => {
    const term = search.trim().toLowerCase();
    return !term || item.memory.title?.toLowerCase().includes(term) ||
      item.memory.description?.toLowerCase().includes(term);
  });

  return (
    <div className="mm-gallery-page" >
      <div className="mm-gallery-page-content" >
        <button className="mm-gallery-back-button" onClick={onBack} >← Back</button>
      </div>

      <header className="mm-gallery-page-header" >
        <h1 className="mm-gallery-page-heading" >Your Memory Gallery</h1>
        <p className="mm-gallery-page-subtitle" >A beautiful collection of moments, places, and people.</p>
        <input className="mm-gallery-search-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search memories..."  />
      </header>

      {photos.length === 0 ? (
        <div className="mm-gallery-empty-state" >
          <div className="mm-gallery-empty-state-icon" ><AppIcon name="gallery" alt="Gallery" /></div>
          <h2 className="mm-gallery-empty-state-heading" >{memories.length ? "No photos found" : "Your gallery is waiting"}</h2>
          <p>{memories.length ? "Try another search." : "Add photos to your memories and they will appear here."}</p>
        </div>
      ) : (
        <main className="mm-gallery-photo-grid" >
          {photos.map(item => (
            <article className="mm-gallery-photo-card" key={item.key} onClick={() => setSelectedMemory(item.memory)} >
              <img className="mm-gallery-photo-image" src={item.photo_url} alt={item.memory.title || "Memory photo"} loading="lazy"  />
              <div className="mm-gallery-photo-card-details" >
                <div className="mm-gallery-photo-card-heading-row" >
                  <div className="mm-gallery-photo-title" >{item.memory.title || "Untitled memory"}</div>
                  <button className="mm-gallery-favorite-toggle-button" aria-label="Toggle favorite" onClick={e => { e.stopPropagation(); onToggleFavorite(item.memory, item); }} style={{ "--favorite-color": item.is_favorite ? "#D6336C" : "#8B8198" }}><AppIcon name={item.is_favorite ? "heart-red" : "heart"} alt={item.is_favorite ? "Favorited" : "Not favorited"} /></button>
                </div>
                <div className="mm-gallery-photo-date" ><AppIcon name="calendar" alt="Date" /> {item.memory.date || "Date not available"}</div>
              </div>
            </article>
          ))}
        </main>
      )}
      <p className="mm-gallery-photo-count" >{photos.length} photos</p>

      {selectedMemory && (
        <div className="mm-gallery-memory-lightbox-overlay" onClick={() => setSelectedMemory(null)} >
          <div className="mm-gallery-memory-lightbox-content" onClick={e => e.stopPropagation()} >
            <button className="mm-gallery-memory-lightbox-close-button" onClick={() => setSelectedMemory(null)} >×</button>
            <h2 className="mm-gallery-memory-lightbox-title" >{selectedMemory.title}</h2>
            <p className="mm-gallery-memory-lightbox-metadata" ><AppIcon name="calendar" alt="Date" /> {selectedMemory.date} · {selectedMemory.category}</p>
            <p className="mm-gallery-memory-lightbox-description" >{selectedMemory.description || "A moment worth remembering."}</p>
            <button className="mm-gallery-memory-lightbox-map-button" onClick={() => onOpenMemory(selectedMemory)} ><AppIcon name="pin" alt="Location" /> View on map</button>
          </div>
        </div>
      )}
    </div>
  );
}


export default GalleryView;
