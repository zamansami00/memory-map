import { useState } from "react";
import AppIcon from "../components/AppIcon";
import { initialsForName } from "../utils/personUtils";


const peopleColors = ["#8054D6", "#2F9E84", "#E28A45", "#D65D86", "#4386C7", "#9A6B43"];
function colorForPerson(name) {
  return peopleColors[[...name].reduce((sum, char) => sum + char.charCodeAt(0), 0) % peopleColors.length];
}

function PeoplePage({ people, memories, onBack }) {
  const [query, setQuery] = useState("");
  const [selectedPerson, setSelectedPerson] = useState(null);
  const [lightboxPhoto, setLightboxPhoto] = useState(null);

  const filtered = people.filter(person =>
    person.name.toLowerCase().includes(query.toLowerCase())
  );

  const personPhotos = selectedPerson
    ? memories
        .filter(memory => (memory.people || []).some(person => person.id === selectedPerson.id))
        .flatMap(memory => {
          const photos = memory.photos?.length
            ? memory.photos
            : (memory.photo ? [{ photo_url: memory.photo }] : []);
          return photos
            .filter(photo => photo.photo_url || photo.url)
            .map((photo, index) => ({
              url: photo.photo_url || photo.url,
              key: `${memory.id}-${photo.id || index}`
            }));
        })
    : [];

  return (
    <div className="mm-people-page" >
      {!selectedPerson ? (
        <>
          <div className="mm-people-page-content" >
            <button className="mm-people-back-button" onClick={onBack} >← Back</button>
            <h1 className="mm-people-page-heading" ><AppIcon name="people" alt="People" /> People</h1>
            <input className="mm-people-search-input" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search people..."  />
            <div className="mm-people-card-grid" >
              {filtered.map(person => (
                <button className="mm-people-card-button" key={person.id} onClick={() => setSelectedPerson(person)} >
                  <span className="mm-people-avatar" style={{ "--person-color": colorForPerson(person.name) }}>{initialsForName(person.name)}</span>
                  <strong>{person.name}</strong>
                </button>
              ))}
            </div>
            {!filtered.length && <p className="mm-people-empty-state" >{people.length ? "No people match your search." : "No people added yet. Add names while creating or editing a memory."}</p>}
          </div>
        </>
      ) : (
        <>
          <div className="mm-person-detail-page" >
            <div className="mm-person-detail-header" >
              <button className="mm-person-detail-back-button" onClick={() => setSelectedPerson(null)} >← People</button>
              <h1 className="mm-person-detail-heading" >{selectedPerson.name}</h1>
            </div>
            {personPhotos.length ? (
              <main className="mm-person-photo-gallery" >
                {personPhotos.map(photo => (
                  <button className="mm-person-photo-button" key={photo.key} onClick={() => setLightboxPhoto(photo.url)} >
                    <img className="mm-person-photo-image" src={photo.url} alt="" loading="lazy"  />
                  </button>
                ))}
              </main>
            ) : (
              <div className="mm-person-photo-empty-state" >No photos for this person yet.</div>
            )}
          </div>
          {lightboxPhoto && (
            <div className="mm-photo-lightbox-overlay" onClick={() => setLightboxPhoto(null)} >
              <button className="mm-photo-lightbox-close-button" onClick={() => setLightboxPhoto(null)} >×</button>
              <img className="mm-photo-lightbox-image" src={lightboxPhoto} alt=""  />
            </div>
          )}
        </>
      )}
    </div>
  );
}


export default PeoplePage;
