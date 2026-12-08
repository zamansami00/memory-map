import "./App.css";
import { useState, useEffect } from "react";
import { filterMemoriesByTag, buildMemoryReport } from "./utils/memoryCollections";
import { runMemoryWrite } from "./utils/taskQueue";

import {
  MapContainer,
  Marker,
  Popup,
  useMap,
  useMapEvents
} from "react-leaflet";

import L from "leaflet";

import {
  MaptilerLayer,
  MapStyle,
  Language
} from "@maptiler/leaflet-maptilersdk";

import "leaflet/dist/leaflet.css";

import { supabase } from "./supabaseClient";
import { rowToMemory } from "./adapters/memoryAdapter";
import { InvalidMemoryException, MemoryNotFoundException } from "./errors/MemoryExceptions";
import { subscribeToMemoryChanges, publishMemoryChange } from "./observers/memoryObserver";
import { logInfo, logWarning, logSevere } from "./utils/logger";

// CAMERA MARKER
function makeCameraIcon(color = "#8054D6") {
  return L.divIcon({
  className: "camera-marker",
  html: `
    <div class="camera-marker-bubble" style="--marker-color:${color}"><img src="/assets/camera-pin.png" alt="" class="camera-marker-image" /></div>
  `,
  iconSize: [48, 48],
  iconAnchor: [24, 24],
  popupAnchor: [0, -24]
  });
}
const cameraIcon = makeCameraIcon();


// ENGLISH MAP LAYER
function EnglishMapLayer() {
  const map = useMap();

  useEffect(() => {
    const apiKey = import.meta.env.VITE_MAPTILER_KEY;

    if (!apiKey) {
      console.error("MapTiler API key is missing!");
      return;
    }

    const layer = new MaptilerLayer({
      apiKey,
      style: MapStyle.STREETS,
      language: Language.ENGLISH
    });

    layer.addTo(map);

    return () => {
      map.removeLayer(layer);
    };
  }, [map]);

  return null;
}

// MAP CLICK HANDLER
function MapClickHandler({ addMode, onLocationSelect }) {
  useMapEvents({
    click(e) {
      if (addMode) {
        onLocationSelect(e.latlng);
      }
    }
  });

  return null;
}

// PLACE SEARCH
function PlaceSearch() {
  const map = useMap();

  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function searchLocation(e) {
    e.preventDefault();

    if (!query.trim()) return;

    const key = import.meta.env.VITE_MAPTILER_KEY;

    try {
      setLoading(true);
      setError("");
      setResults([]);

      const response = await fetch(
        `https://api.maptiler.com/geocoding/${encodeURIComponent(query)}.json?key=${key}&language=en&limit=5`
      );

      if (!response.ok) {
        throw new Error("Place search failed.");
      }

      const data = await response.json();

      if (!data.features?.length) {
        setError("No places found. Try another search.");
        return;
      }

      setResults(data.features);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function selectLocationFromSearch(place) {
    const [lng, lat] = place.center;

    map.flyTo([lat, lng], 14);

    setQuery(place.place_name);
    setResults([]);
  }

  return (
    <div className="mm-style-001" >

      <form className="mm-style-002" onSubmit={searchLocation} >
        <input className="mm-style-003"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search places..."
          
        />

        <button className="mm-style-004" type="submit" disabled={loading} >
          {loading ? "..." : "🔎"}
        </button>
      </form>

      {error && (
        <div className="mm-style-005" >
          {error}
        </div>
      )}

      {results.length > 0 && (
        <div className="mm-style-006" >
          {results.map(place => (
            <button className="mm-style-007"
              key={place.id}
              onClick={() => selectLocationFromSearch(place)}
              
            >
              📍 {place.place_name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// LOGIN / SIGN UP PAGE
function LoginView({ onBack }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");

    if (mode === "signup") {
      const { data, error } = await supabase.auth.signUp({ email, password });

      if (error) {
        setError(error.message);
      } else if (!data.session) {
        setMessage("Account created! Check your email to confirm it, then log in.");
        setMode("login");
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });

      if (error) setError(error.message);
    }

    setLoading(false);
  }

  return (
    <div className="mm-style-008" >
      <form className="mm-style-009" onSubmit={submit} >
        <h2 className="mm-style-010" >
          📍 {mode === "login" ? "Welcome back" : "Create your account"}
        </h2>

        <label>
          Email
          <input className="memory-field-style"
            type="email"
            required
            value={email}
            onChange={e => setEmail(e.target.value)}
            
          />
        </label>

        <label className="mm-style-011" >
          Password
          <input className="memory-field-style"
            type="password"
            required
            minLength={6}
            value={password}
            onChange={e => setPassword(e.target.value)}
            
          />
        </label>

        {error && <p className="mm-style-012" >{error}</p>}
        {message && <p className="mm-style-013" >{message}</p>}

        <button className="mm-style-014" type="submit" disabled={loading} >
          {loading ? "Please wait..." : mode === "login" ? "Log In" : "Sign Up"}
        </button>

        <p className="mm-style-015" >
          {mode === "login" ? "New here? " : "Already have an account? "}
          <span className="mm-style-016"
            onClick={() => {
              setMode(mode === "login" ? "signup" : "login");
              setError("");
              setMessage("");
            }}
            
          >
            {mode === "login" ? "Sign up" : "Log in"}
          </span>
        </p>

        <p className="mm-style-017"
          onClick={onBack}
          
        >
          ← Back to home
        </p>
      </form>
    </div>
  );
}

function initialsForName(name) {
  return name.trim().split(/\s+/).slice(0, 2).map(part => part[0]?.toUpperCase() || "").join("");
}

const peopleColors = ["#8054D6", "#2F9E84", "#E28A45", "#D65D86", "#4386C7", "#9A6B43"];
function colorForPerson(name) {
  return peopleColors[[...name].reduce((sum, char) => sum + char.charCodeAt(0), 0) % peopleColors.length];
}

function PeoplePage({ people, memories, onBack, onDeletePerson }) {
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
    <div className="mm-style-018" >
      {!selectedPerson ? (
        <>
          <div className="mm-style-019" >
            <button className="mm-style-020" onClick={onBack} >← Back</button>
            <h1 className="mm-style-021" >People</h1>
            <input className="mm-style-022" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search people..."  />
            <div className="mm-style-023" >
              {filtered.map(person => (
                <button className="mm-style-024" key={person.id} onClick={() => setSelectedPerson(person)} >
                  <span className="mm-style-025" style={{ "--person-color": colorForPerson(person.name) }}>{initialsForName(person.name)}</span>
                  <strong>{person.name}</strong>
                </button>
              ))}
            </div>
            {!filtered.length && <p className="mm-style-026" >{people.length ? "No people match your search." : "No people added yet. Add names while creating or editing a memory."}</p>}
          </div>
        </>
      ) : (
        <>
          <div className="mm-style-027" >
            <div className="mm-style-028" >
              <button className="mm-style-029" onClick={() => setSelectedPerson(null)} >← People</button>
              <h1 className="mm-style-030" >{selectedPerson.name}</h1>
            </div>
            {personPhotos.length ? (
              <main className="mm-style-031" >
                {personPhotos.map(photo => (
                  <button className="mm-style-032" key={photo.key} onClick={() => setLightboxPhoto(photo.url)} >
                    <img className="mm-style-033" src={photo.url} alt="" loading="lazy"  />
                  </button>
                ))}
              </main>
            ) : (
              <div className="mm-style-034" >No photos for this person yet.</div>
            )}
          </div>
          {lightboxPhoto && (
            <div className="mm-style-035" onClick={() => setLightboxPhoto(null)} >
              <button className="mm-style-036" onClick={() => setLightboxPhoto(null)} >×</button>
              <img className="mm-style-037" src={lightboxPhoto} alt=""  />
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ADD / EDIT MEMORY FORM
// FACTORY PATTERN: creates a consistent form-data object for new and existing memories.
function createMemoryDraft(existing = null, location = null) {
  return {
    id: existing?.id ?? null,
    title: existing?.title ?? "",
    description: existing?.description ?? "",
    date: existing?.date ?? new Date().toISOString().split("T")[0],
    category: existing?.category ?? "Travel",
    tagId: existing?.tag_id ?? "",
    selectedPeople: (existing?.people || []).map(person => person.name),
    photo: existing?.photo ?? "",
    photoPreviews: existing?.photos?.length
      ? existing.photos.map(photo => photo.photo_url || photo.url || photo)
      : existing?.photo ? [existing.photo] : [],
    location: location ?? existing?.location ?? null
  };
}

function MemoryForm({ location, existing, onSave, onClose, tags = [], people = [] }) {
  const initialDraft = createMemoryDraft(existing, location);
  const [title, setTitle] = useState(initialDraft.title);
  const [description, setDescription] = useState(initialDraft.description);
  const [date, setDate] = useState(initialDraft.date);
  const [category, setCategory] = useState(initialDraft.category);
  const [tagId, setTagId] = useState(initialDraft.tagId);
  const [selectedPeople, setSelectedPeople] = useState(initialDraft.selectedPeople);
  const [personInput, setPersonInput] = useState("");
  const [photoFiles, setPhotoFiles] = useState([]);
  const [photoPreviews, setPhotoPreviews] = useState(initialDraft.photoPreviews);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const fieldStyle = {
    width: "100%",
    padding: "12px",
    border: "1px solid #E5DCEF",
    borderRadius: "10px",
    boxSizing: "border-box",
    fontSize: "14px",
    marginTop: "7px"
  };

  function handlePhotoUpload(e) {
    const selectedFiles = Array.from(e.target.files || []);
    if (!selectedFiles.length) return;

    if (selectedFiles.some(file => !file.type.startsWith("image/"))) {
      setError("Please select image files only.");
      e.target.value = "";
      return;
    }
    if (selectedFiles.some(file => file.size > 5 * 1024 * 1024)) {
      setError("Each image must be smaller than 5 MB.");
      e.target.value = "";
      return;
    }

    setError("");
    setPhotoFiles(previous => [...previous, ...selectedFiles]);
    setPhotoPreviews(previous => [
      ...previous,
      ...selectedFiles.map(file => URL.createObjectURL(file))
    ]);
    e.target.value = "";
  }

  /**
   * METHOD SPECIFICATION — submitMemoryForm
   * Preconditions: the form event exists; a non-empty title and a selected
   * location with finite latitude/longitude are required before saving.
   * Postconditions: on success, onSave completes and closes the form; on
   * failure, the error is shown and the form remains available for correction.
   * Invariant: a submitted memory always has a trimmed, non-empty title and
   * valid coordinates; the form never submits while a save is already running.
   */
  async function submitMemoryForm(e) {
    e.preventDefault();

    if (saving) return;

    if (!title.trim()) {
      logWarning("Memory form submission blocked: title is empty.");
      setError("Please enter a memory title.");
      return;
    }

    if (!location || !Number.isFinite(Number(location.lat)) || !Number.isFinite(Number(location.lng))) {
      logWarning("Memory form submission blocked: location is invalid.");
      setError("Please select a valid location on the map.");
      return;
    }

    setSaving(true);
    setError("");

    const errorMessage = await onSave(
      {
        id: initialDraft.id,
        title: title.trim(),
        description,
        date,
        category,
        tag_id: tagId || null,
        people: selectedPeople,
        photo: initialDraft.photo,
        location
      },
      photoFiles
    );

    // On success the form closes itself, so we only handle failure here
    if (errorMessage) {
      setError(errorMessage);
      setSaving(false);
    }
  }

  return (
    <div className="mm-style-038"
      onMouseDown={e => {
        if (e.target === e.currentTarget) onClose();
      }}
      
    >

      {/* OUTER POPUP CONTAINER */}
      <div
        className="memory-modal-shell mm-style-039"
        
      >

        {/* SCROLLABLE FORM */}
        <form
          className="memory-form-scroll mm-style-040"
          onSubmit={submitMemoryForm}
          
        >

          {/* CLOSE BUTTON */}
          <button className="mm-style-041"
            type="button"
            onClick={onClose}
            title="Close form"
            
          >
            ×
          </button>

          <h2 className="mm-style-042" >
            {existing ? "✏️ Edit Memory" : "📸 Add a Memory"}
          </h2>

          <p className="mm-style-043" >
            {existing
              ? "Update the details of this memory."
              : "Save a special moment at this location."}
          </p>

          <label>
            Memory Title *
            <input className="memory-field-style"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="e.g. My trip to Swat"
              
            />
          </label>

          <label className="mm-style-044" >
            Description
            <textarea className="mm-style-045 memory-field-style"
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Write about this beautiful moment..."
              rows="3"
              
            />
          </label>

          <label className="mm-style-046" >
            Memory Date
            <input className="memory-field-style"
              type="date"
              value={date}
              onChange={e => setDate(e.target.value)}
              
            />
          </label>

          <label className="mm-style-047" >
            Category
            <select className="memory-field-style"
              value={category}
              onChange={e => setCategory(e.target.value)}
              
            >
              <option>Travel</option>
              <option>Family</option>
              <option>Friends</option>
              <option>University</option>
              <option>Other</option>
            </select>
          </label>

          <label className="mm-style-048" >
            Custom Tag (choose one)
            <select className="memory-field-style" value={tagId} onChange={e => setTagId(e.target.value)} >
              <option value="">Untagged</option>
              {tags.map(tag => <option key={tag.id} value={tag.id}>{tag.name}</option>)}
            </select>
          </label>

          <div className="mm-style-049" >
            <strong>People in this memory</strong>
            <div className="mm-style-050" >
              {selectedPeople.map(name => <span className="mm-style-051" key={name} ><b>{initialsForName(name)}</b>{name}<button className="mm-style-052" type="button" onClick={() => setSelectedPeople(list => list.filter(item => item !== name))} >×</button></span>)}
            </div>
            <div className="mm-style-053" >
              <input className="mm-style-054 memory-field-style" value={personInput} onChange={e => setPersonInput(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); const clean = personInput.trim().replace(/\s+/g, " "); if (clean && !selectedPeople.some(name => name.toLowerCase() === clean.toLowerCase())) setSelectedPeople(list => [...list, clean]); setPersonInput(""); } }} list="memory-people-suggestions" placeholder="Enter a person's name"  />
              <datalist id="memory-people-suggestions">{people.map(person => <option key={person.id} value={person.name} />)}</datalist>
              <button className="mm-style-055" type="button" onClick={() => { const clean = personInput.trim().replace(/\s+/g, " "); if (clean && !selectedPeople.some(name => name.toLowerCase() === clean.toLowerCase())) setSelectedPeople(list => [...list, clean]); setPersonInput(""); }} >＋ Add</button>
            </div>
            <p className="mm-style-056" >Press Enter or Add. Previously used names appear as suggestions.</p>
          </div>

          <label className="mm-style-057" >
            Upload Photos (you can select multiple)
            <input className="mm-style-058 memory-field-style"
              type="file"
              accept="image/*"
              multiple
              onChange={handlePhotoUpload}
              
            />
          </label>

          {photoPreviews.length > 0 && (
            <div className="mm-style-059" >
              {photoPreviews.map((preview, index) => (
                <img className="mm-style-060"
                  key={`${index}-${preview}`}
                  src={preview}
                  alt={`Memory preview ${index + 1}`}
                  
                />
              ))}
            </div>
          )}
          <p className="mm-style-061" >
            Each photo must be 5 MB or smaller. New photos are added to existing ones.
          </p>

          <div className="mm-style-062" >
            📍 Selected coordinates:
            <br />
            {location.lat.toFixed(5)}, {location.lng.toFixed(5)}
          </div>

          {error && (
            <p className="mm-style-063" >
              {error}
            </p>
          )}

          <button className="mm-style-064" type="submit" disabled={saving} style={{ "--save-opacity": saving ? 0.7 : 1 }}>
            {saving
              ? "Saving..."
              : existing ? "Update Memory ✅" : "Save Memory ❤️"}
          </button>

        </form>
      </div>
    </div>
  );
}

// TIMELINE PAGE
function TimelineView({ memories, onBack, onOpenMap }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  const categories = ["All", "Travel", "Family", "Friends", "University", "Other"];
  const filtered = memories
    .filter(memory => {
      const term = search.trim().toLowerCase();
      const matchesSearch =
        !term ||
        memory.title?.toLowerCase().includes(term) ||
        memory.description?.toLowerCase().includes(term);
      const matchesCategory = category === "All" || memory.category === category;
      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  const grouped = filtered.reduce((years, memory) => {
    const date = new Date(`${memory.date}T00:00:00`);
    const year = Number.isNaN(date.getTime()) ? "Undated" : String(date.getFullYear());
    const month = Number.isNaN(date.getTime())
      ? "Date not available"
      : date.toLocaleDateString("en-US", { month: "long" });
    years[year] ??= {};
    years[year][month] ??= [];
    years[year][month].push(memory);
    return years;
  }, {});

  return (
    <div className="timeline-page" >
      <div className="mm-style-065" >
        <button className="mm-style-066" onClick={onBack} >← Back</button>
        <div className="mm-style-067" >📍 Memory Map</div>
      </div>

      <header className="mm-style-068" >
        <div className="mm-style-069" >🕰️</div>
        <h1 className="mm-style-070" >Your Memory Timeline</h1>
        <p className="mm-style-071" >
          Every memory has a date. Revisit your story, one moment at a time.
        </p>
      </header>

      <div className="mm-style-072" >
        <input className="mm-style-073"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search memories..."
          
        />
        <select className="mm-style-074"
          value={category}
          onChange={e => setCategory(e.target.value)}
          
        >
          {categories.map(item => <option key={item}>{item}</option>)}
        </select>
      </div>

      <main className="mm-style-075" >
        {filtered.length === 0 ? (
          <div className="mm-style-076" >
            <div className="mm-style-077" >📷</div>
            <h2 className="mm-style-078" >
              {memories.length === 0 ? "No memories yet" : "No matching memories"}
            </h2>
            <p>
              {memories.length === 0
                ? "Save your first memory on the map and it will appear here."
                : "Try another search or category."}
            </p>
          </div>
        ) : (
          Object.entries(grouped)
            .sort(([a], [b]) => {
              if (a === "Undated") return 1;
              if (b === "Undated") return -1;
              return Number(b) - Number(a);
            })
            .map(([year, months]) => (
              <section className="mm-style-079" key={year} >
                <h2 className="mm-style-080" >{year}</h2>

                {Object.entries(months).map(([month, monthMemories]) => (
                  <div className="mm-style-081" key={month} >
                    <h3 className="mm-style-082" >{month}</h3>
                    <div className="mm-style-083" >
                      {monthMemories.map(memory => (
                        <article className="mm-style-084" key={memory.id} style={{ "--memory-grid-columns": (memory.photos?.length || memory.photo) ? "minmax(110px, 190px) 1fr" : "1fr" }}>
                          {(memory.photos?.[0]?.photo_url || memory.photo) && (
                            <img className="mm-style-085" src={memory.photos?.[0]?.photo_url || memory.photo} alt={memory.title} />
                          )}
                          <div className="mm-style-086" >
                            <div className="mm-style-087" >
                              📅 {memory.date} {memory.category ? ` · ${memory.category}` : ""}
                            </div>
                            <h3 className="mm-style-088" >
                              {memory.title}
                            </h3>
                            <p className="mm-style-089" >
                              {memory.description || "A moment worth remembering."}
                            </p>
                            <div className="mm-style-090" >
                            <button className="mm-style-091" onClick={() => onOpenMap(memory.location)} >📍 View on map</button>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  </div>
                ))}
              </section>
            ))
        )}
      </main>
      <p className="mm-style-092" >
        {filtered.length} of {memories.length} memories
      </p>
    </div>
  );
}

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
    <div className="mm-style-093" >
      <div className="mm-style-094" >
        <button className="mm-style-095" onClick={onBack} >← Back</button>
        <div className="mm-style-096" >📍 Memory Map</div>
      </div>

      <header className="mm-style-097" >
        <div className="mm-style-098" ><img src="/assets/camera-pin.png" alt="" className="camera-marker-image" /></div>
        <h1 className="mm-style-099" >Your Memory Gallery</h1>
        <p className="mm-style-100" >A beautiful collection of moments, places, and people.</p>
        <input className="mm-style-101" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search memories..."  />
      </header>

      {photos.length === 0 ? (
        <div className="mm-style-102" >
          <div className="mm-style-103" >🖼️</div>
          <h2 className="mm-style-104" >{memories.length ? "No photos found" : "Your gallery is waiting"}</h2>
          <p>{memories.length ? "Try another search." : "Add photos to your memories and they will appear here."}</p>
        </div>
      ) : (
        <main className="mm-style-105" >
          {photos.map(item => (
            <article className="mm-style-106" key={item.key} onClick={() => setSelectedMemory(item.memory)} >
              <img className="mm-style-107" src={item.photo_url} alt={item.memory.title || "Memory photo"} loading="lazy"  />
              <div className="mm-style-108" >
                <div className="mm-style-109" >
                  <div className="mm-style-110" >{item.memory.title || "Untitled memory"}</div>
                  <button className="mm-style-111" aria-label="Toggle favorite" onClick={e => { e.stopPropagation(); onToggleFavorite(item.memory, item); }} style={{ "--favorite-color": item.is_favorite ? "#D6336C" : "#8B8198" }}>{item.is_favorite ? "♥" : "♡"}</button>
                </div>
                <div className="mm-style-112" >📅 {item.memory.date || "Date not available"}</div>
              </div>
            </article>
          ))}
        </main>
      )}
      <p className="mm-style-113" >{photos.length} photos</p>

      {selectedMemory && (
        <div className="mm-style-114" onClick={() => setSelectedMemory(null)} >
          <div className="mm-style-115" onClick={e => e.stopPropagation()} >
            <button className="mm-style-116" onClick={() => setSelectedMemory(null)} >×</button>
            <h2 className="mm-style-117" >{selectedMemory.title}</h2>
            <p className="mm-style-118" >📅 {selectedMemory.date} · {selectedMemory.category}</p>
            <p className="mm-style-119" >{selectedMemory.description || "A moment worth remembering."}</p>
            <button className="mm-style-120" onClick={() => onOpenMemory(selectedMemory)} >📍 View on map</button>
          </div>
        </div>
      )}
    </div>
  );
}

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
    <div className="mm-style-121" >
      <div className="mm-style-122" >
        <button className="mm-style-123" onClick={onBack} >← Back</button>
        <header className="mm-style-124" >
          <div className="mm-style-125" >❤️</div>
          <h1 className="mm-style-126" >Your Favorite Photos</h1>
          <p className="mm-style-127" >Only the individual photos you have hearted appear here.</p>
        </header>
        {favoritePhotos.length === 0 ? (
          <div className="mm-style-128" >
            <h2 className="mm-style-129" >No favorite photos yet</h2>
            <p>Open Gallery and tap the heart on any individual photo.</p>
          </div>
        ) : (
          <main className="mm-style-130" >
            {favoritePhotos.map(item => (
              <article className="mm-style-131" key={item.key} >
                <img className="mm-style-132" src={item.photo_url} alt={item.memory.title || "Favorite photo"} loading="lazy"  />
                <div className="mm-style-133" >
                  <div className="mm-style-134" >
                    <div className="mm-style-135" >{item.memory.title || "Untitled memory"}</div>
                    <button className="mm-style-136" onClick={() => onToggleFavorite(item.memory, item)} aria-label="Remove photo from favorites" >♥</button>
                  </div>
                  <div className="mm-style-137" >📅 {item.memory.date || "Date not available"}</div>
                  <button className="mm-style-138" onClick={() => onOpenMap(item.memory.location)} >📍 View memory on map</button>
                </div>
              </article>
            ))}
          </main>
        )}
        <p className="mm-style-139" >{favoritePhotos.length} favorite photos</p>
      </div>
    </div>
  );
}

// MAIN APPLICATION
function App() {
  const [currentPage, setCurrentPage] = useState("home");
  const [addMode, setAddMode] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [showMemoryForm, setShowMemoryForm] = useState(false);
  const [editingMemory, setEditingMemory] = useState(null);
  const [memories, setMemories] = useState([]);
  const [tags, setTags] = useState([]);
  const [people, setPeople] = useState([]);
  const [tagName, setTagName] = useState("");
  const [tagColor, setTagColor] = useState("#8054D6");
  const [selectedTagFilter, setSelectedTagFilter] = useState("all");
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [mapCenter, setMapCenter] = useState([30.3753, 69.3451]);

  const userId = session?.user?.id;

  // OBSERVER: react to memory changes published by the memory workflow.
  useEffect(() => {
    const unsubscribe = subscribeToMemoryChanges((event) => {
      if (event.type === "created") {
        setMemories(previous => [...previous, event.memory]);
      } else if (event.type === "updated") {
        setMemories(previous => previous.map(item =>
          item.id === event.memory.id ? event.memory : item
        ));
      } else if (event.type === "deleted") {
        setMemories(previous => previous.filter(item => item.id !== event.memoryId));
      }
    });

    return unsubscribe;
  }, []);

  // TRACK LOGIN STATE
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, newSession) => setSession(newSession)
    );

    return () => subscription.unsubscribe();
  }, []);

  // LOAD THIS USER'S MEMORIES FROM THE DATABASE
  useEffect(() => {
    if (!userId) {
      setMemories([]);
      setPeople([]);
      return;
    }

    async function getMemories() {
      setLoadError("");
      const { data: tagRows, error: tagError } = await supabase.from("memory_tags").select("*").order("name");
      if (tagError) { setLoadError("Could not load tags: " + tagError.message); return; }
      setTags(tagRows || []);

      const { data: peopleRows, error: peopleError } = await supabase.from("people").select("*").order("name");
      if (peopleError) { setLoadError("Could not load people: " + peopleError.message); return; }
      setPeople(peopleRows || []);

      const { data, error } = await supabase
        .from("memories")
        .select("*")
        .order("date", { ascending: false });

      if (error) {
        setLoadError("Could not load memories: " + error.message);
        return;
      }

      const memoryIds = data.map(memory => memory.id);
      let peopleByMemory = {};
      if (memoryIds.length > 0) {
        const { data: links, error: linksError } = await supabase.from("memory_people").select("memory_id, person_id").in("memory_id", memoryIds);
        if (linksError) { setLoadError("Could not load memory people: " + linksError.message); return; }
        const personLookup = new Map((peopleRows || []).map(person => [person.id, person]));
        (links || []).forEach(link => {
          const person = personLookup.get(link.person_id);
          if (person) (peopleByMemory[link.memory_id] ||= []).push(person);
        });
      }
      let photosByMemory = {};

      if (memoryIds.length > 0) {
        const { data: photoRows, error: photosError } = await supabase
          .from("memory_photos")
          .select("*")
          .in("memory_id", memoryIds)
          .order("sort_order", { ascending: true })
          .order("created_at", { ascending: true });

        if (photosError) {
          setLoadError("Could not load memory photos: " + photosError.message);
          return;
        }

        photosByMemory = (photoRows || []).reduce((groups, photo) => {
          if (!groups[photo.memory_id]) groups[photo.memory_id] = [];
          groups[photo.memory_id].push({ ...photo, is_favorite: photo.is_favorite ?? false });
          return groups;
        }, {});
      }

      setMemories(data.map(row => {
        const memory = rowToMemory(row);
        const savedPhotos = photosByMemory[row.id] || [];
        memory.people = peopleByMemory[row.id] || [];
        memory.photos = savedPhotos.length
          ? savedPhotos
          : (row.photo_url ? [{ photo_url: row.photo_url, storage_path: null }] : []);
        return memory;
      }));
    }

    getMemories();
  }, [userId]);

  async function createTag(e) {
    e.preventDefault();
    const cleanName = tagName.trim();
    if (!cleanName) return;
    const { data, error } = await supabase.from("memory_tags").insert({
      user_id: userId, name: cleanName, color: tagColor
    }).select().single();
    if (error) { alert("Could not create tag: " + error.message); return; }
    setTags(previous => [...previous, data].sort((a, b) => a.name.localeCompare(b.name)));
    setTagName("");
  }

  async function deleteTag(tag) {
    if (!window.confirm(`Delete the tag “${tag.name}”? Memories using it will become untagged.`)) return;
    const { error } = await supabase.from("memory_tags").delete().eq("id", tag.id);
    if (error) { alert("Could not delete tag: " + error.message); return; }
    setTags(previous => previous.filter(item => item.id !== tag.id));
    setMemories(previous => previous.map(memory => memory.tag_id === tag.id ? { ...memory, tag_id: null } : memory));
  }

  function cancelAdding() {
    setShowMemoryForm(false);
    setSelectedLocation(null);
    setEditingMemory(null);
    setAddMode(false);
  }

  /**
   * METHOD SPECIFICATION — createOrUpdateMemory
   * Preconditions: memory is an object with a non-empty title, date, category,
   * and a location containing finite lat/lng values; an existing id means
   * update, while a missing id means create. photoFiles must be an array.
   * Postconditions: returns null only after the database record and related
   * data are saved and a created/updated event is published; otherwise it
   * returns an explanatory error string and does not publish success.
   * Invariant: the database id is never changed by an update, and every
   * successfully published app memory has the normalized app data shape.
   */
  async function performCreateOrUpdateMemory(memory, photoFiles = []) {
    try {
    if (!memory || typeof memory !== "object") throw new InvalidMemoryException("Invalid memory data.");
    if (!memory.title?.trim()) throw new InvalidMemoryException("Please enter a memory title.");
    if (!memory.date || !memory.category) throw new InvalidMemoryException("Please provide a date and category.");
    if (!memory.location || !Number.isFinite(Number(memory.location.lat)) || !Number.isFinite(Number(memory.location.lng))) {
      throw new InvalidMemoryException("Please select a valid location on the map.");
    }
    if (!Array.isArray(photoFiles)) throw new InvalidMemoryException("Invalid photo selection.");

    const row = {
      title: memory.title,
      description: memory.description,
      date: memory.date,
      category: memory.category,
      tag_id: memory.tag_id || null,
      photo_url: memory.photo || null,
      lat: memory.location.lat,
      lng: memory.location.lng
    };

    let savedMemory;
    if (memory.id) {
      const { data, error } = await supabase.from("memories")
        .update(row).eq("id", memory.id).select().single();
      if (error) { logSevere("Could not update memory in Supabase.", error); return "Could not update memory: " + error.message; }
      if (!data) throw new MemoryNotFoundException("The memory you are trying to update could not be found.");
      savedMemory = data;
    } else {
      const { data, error } = await supabase.from("memories")
        .insert(row).select().single();
      if (error) { logSevere("Could not save memory in Supabase.", error); return "Could not save memory: " + error.message; }
      savedMemory = data;
    }

    // Save/reuse people and replace this memory's person links.
    const personIds = [];
    for (const rawName of (memory.people || [])) {
      const cleanName = rawName.trim().replace(/\s+/g, " ");
      if (!cleanName) continue;
      let person = people.find(item => item.name.toLowerCase() === cleanName.toLowerCase());
      if (!person) {
        const { data: newPerson, error: personError } = await supabase.from("people")
          .insert({ user_id: userId, name: cleanName }).select().single();
        if (personError) {
          if (personError.code === "23505") {
            const { data: existingPerson, error: lookupError } = await supabase.from("people").select("*").eq("user_id", userId).ilike("name", cleanName).single();
            if (lookupError) { logSevere("Could not find an existing person in Supabase.", lookupError); return "Could not find existing person: " + lookupError.message; }
            person = existingPerson;
          } else { logSevere("Could not save person in Supabase.", personError); return "Could not save person: " + personError.message; }
        } else person = newPerson;
      }
      if (!personIds.includes(person.id)) personIds.push(person.id);
    }
    const { error: unlinkError } = await supabase.from("memory_people").delete().eq("memory_id", savedMemory.id);
    if (unlinkError) { logSevere("Could not update memory-person links.", unlinkError); return "Could not update people for this memory: " + unlinkError.message; }
    if (personIds.length) {
      const { error: linkError } = await supabase.from("memory_people").insert(personIds.map(person_id => ({ memory_id: savedMemory.id, person_id })));
      if (linkError) { logSevere("Could not link people to memory.", linkError); return "Could not link people to memory: " + linkError.message; }
    }
    const { data: refreshedPeople, error: refreshedPeopleError } = await supabase.from("people").select("*").order("name");
    if (refreshedPeopleError) { logSevere("Memory saved, but people could not be refreshed.", refreshedPeopleError); return "Memory saved, but people could not be refreshed: " + refreshedPeopleError.message; }
    setPeople(refreshedPeople || []);

    // Preserve a legacy single photo in the new table before appending photos.
    if (memory.id && memory.photo) {
      const { data: oldRows, error } = await supabase
        .from("memory_photos").select("id")
        .eq("memory_id", savedMemory.id).limit(1);
      if (error) { logSevere("Could not check existing memory photos.", error); return "Could not check existing photos: " + error.message; }

      if (!oldRows?.length) {
        const { error: insertError } = await supabase.from("memory_photos").insert({
          memory_id: savedMemory.id,
          photo_url: memory.photo,
          storage_path: null,
          sort_order: 0
        });
        if (insertError) { logSevere("Could not preserve the original memory photo.", insertError); return "Could not preserve the original photo: " + insertError.message; }
      }
    }

    const photoRowsToInsert = [];
    for (const [index, file] of photoFiles.entries()) {
      const extension = file.name.includes(".") ? file.name.split(".").pop().toLowerCase() : "jpg";
      const path = `${userId}/${crypto.randomUUID()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("memory-photos").upload(path, file);
      if (uploadError) { logSevere("Memory photo upload failed.", uploadError); return "Photo upload failed: " + uploadError.message; }

      const url = supabase.storage.from("memory-photos").getPublicUrl(path).data.publicUrl;
      photoRowsToInsert.push({
        memory_id: savedMemory.id,
        photo_url: url,
        storage_path: path,
        sort_order: index + 1
      });
    }

    if (photoRowsToInsert.length) {
      const { error } = await supabase.from("memory_photos").insert(photoRowsToInsert);
      if (error) { logSevere("Photo files uploaded, but photo records could not be saved.", error); return "Photos uploaded, but their records could not be saved: " + error.message; }

      if (!savedMemory.photo_url) {
        const { error: updateError } = await supabase.from("memories")
          .update({ photo_url: photoRowsToInsert[0].photo_url })
          .eq("id", savedMemory.id);
        if (updateError) { logSevere("Photos saved, but the main memory photo could not be updated.", updateError); return "Photos saved, but the main photo could not be updated: " + updateError.message; }
        savedMemory.photo_url = photoRowsToInsert[0].photo_url;
      }
    }

    const { data: allPhotos, error: photoLoadError } = await supabase
      .from("memory_photos").select("*").eq("memory_id", savedMemory.id)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });
    if (photoLoadError) { logSevere("Memory saved, but its photos could not be reloaded.", photoLoadError); return "Memory saved, but photos could not be reloaded: " + photoLoadError.message; }

    const appMemory = {
      ...rowToMemory(savedMemory),
      people: (refreshedPeople || []).filter(person => personIds.includes(person.id)),
      photos: allPhotos?.length ? allPhotos :
        (savedMemory.photo_url ? [{ photo_url: savedMemory.photo_url, storage_path: null }] : [])
    };

    publishMemoryChange({
      type: memory.id ? "updated" : "created",
      memory: appMemory
    });

    logInfo(memory.id ? "Memory updated successfully." : "Memory created successfully.");
    cancelAdding();
    return null;
    } catch (error) {
      if (error instanceof InvalidMemoryException || error instanceof MemoryNotFoundException) {
        logWarning("Memory save rejected: " + error.message);
        return error.message;
      }
      logSevere("Unexpected memory save failure.", error);
      return error?.message || "An unexpected error occurred while saving the memory.";
    }
  }

  // Serialize writes so two rapid save/delete actions cannot interleave database updates.
  function createOrUpdateMemory(memory, photoFiles = []) {
    return runMemoryWrite(() => performCreateOrUpdateMemory(memory, photoFiles));
  }

  async function toggleFavorite(memory, photo) {
    if (!photo?.id) {
      alert("This older photo does not have an individual photo record yet. Please edit and save this memory once, then try again.");
      return;
    }

    const nextValue = !photo.is_favorite;
    const { error } = await supabase
      .from("memory_photos")
      .update({ is_favorite: nextValue })
      .eq("id", photo.id);

    if (error) {
      alert("Could not update photo favorite: " + error.message);
      return;
    }

    setMemories(previous => previous.map(item => {
      if (item.id !== memory.id) return item;
      return {
        ...item,
        photos: (item.photos || []).map(savedPhoto =>
          savedPhoto.id === photo.id
            ? { ...savedPhoto, is_favorite: nextValue }
            : savedPhoto
        )
      };
    }));
  }

  /**
   * METHOD SPECIFICATION — deleteMemory
   * Preconditions: id must identify an existing memory owned by the signed-in
   * user; the user must confirm the deletion.
   * Postconditions: after a successful database deletion, a deleted event is
   * published so the UI removes that memory; on database failure, the UI is
   * left unchanged and an error is shown.
   * Invariant: the UI never announces/removes a memory before Supabase confirms
   * the deletion, and unrelated memories remain untouched.
   */
  async function performDeleteMemory(id) {
    try {
      if (id === null || id === undefined || id === "") {
        throw new MemoryNotFoundException("Cannot delete a memory without a valid ID.");
      }
      if (!window.confirm("Delete this memory? This can't be undone.")) return;

      const { data, error } = await supabase.from("memories")
        .delete().eq("id", id).select("id").maybeSingle();

      if (error) throw error;
      if (!data) throw new MemoryNotFoundException("The memory could not be found or may already have been deleted.");

      publishMemoryChange({ type: "deleted", memoryId: id });
      logInfo("Memory deleted successfully.");
    } catch (error) {
      if (error instanceof MemoryNotFoundException) {
        logWarning("Memory deletion could not be completed: " + error.message);
        alert(error.message);
      } else {
        logSevere("Unexpected memory deletion failure.", error);
        alert("Could not delete memory: " + (error?.message || "Unknown error."));
      }
    }
  }

  function deleteMemory(id) {
    return runMemoryWrite(() => performDeleteMemory(id));
  }

  function exportMemoriesAsJson() {
    const report = buildMemoryReport(memories);
    const backup = {
      format: "memory-map-backup",
      version: 1,
      exportedAt: new Date().toISOString(),
      memories,
      report
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `memory-map-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    logInfo("Memory backup exported as JSON.");
  }

  async function logoutUser() {
    await supabase.auth.signOut();
    cancelAdding();
    setCurrentPage("home");
  }

  function selectLocation(location) {
    setSelectedLocation(location);
    setShowMemoryForm(true);
  }

  // WAIT FOR LOGIN CHECK
  if (authLoading) {
    return (
      <div className="mm-style-140" >
        Loading...
      </div>
    );
  }

  // MAP AND TIMELINE REQUIRE LOGIN
  if ((currentPage === "map" || currentPage === "timeline" || currentPage === "gallery" || currentPage === "favorites" || currentPage === "tags" || currentPage === "people") && !session) {
    return <LoginView onBack={() => setCurrentPage("home")} />;
  }

  // CUSTOM TAGS PAGE
  if (currentPage === "tags") {
    return (
      <div className="mm-style-141" >
        <button className="mm-style-142" onClick={() => setCurrentPage("map")} >← Back to Map</button>
        <h1 className="mm-style-143" >🏷️ Your Custom Tags</h1>
        <p>Create labels for your memories. Each memory can have one tag.</p>
        <form className="mm-style-144" onSubmit={createTag} >
          <input className="mm-style-145" value={tagName} onChange={e => setTagName(e.target.value)} placeholder="Tag name (e.g. Adventure)" maxLength={30} required  />
          <input className="mm-style-146" type="color" value={tagColor} onChange={e => setTagColor(e.target.value)} title="Choose tag color"  />
          <button className="mm-style-147" type="submit" >＋ Create Tag</button>
        </form>
        <div className="mm-style-148" >
          {tags.map(tag => <div className="mm-style-149" key={tag.id} ><span className="mm-style-150" style={{ "--tag-color": tag.color }} /><strong className="mm-style-151" >{tag.name}</strong><button className="mm-style-152" onClick={() => deleteTag(tag)} title="Delete tag" >🗑️</button></div>)}
        </div>
        {!tags.length && <p className="mm-style-153" >No custom tags yet. Create your first one above.</p>}
      </div>
    );
  }

  // PEOPLE PAGE
  if (currentPage === "people") {
    return <PeoplePage
      people={people}
      memories={memories}
      onBack={() => setCurrentPage("map")}
    />;
  }

  // PHOTO GALLERY PAGE
  if (currentPage === "gallery") {
    return (
      <GalleryView
        memories={memories}
        onBack={() => setCurrentPage("home")}
        onToggleFavorite={toggleFavorite}
        onOpenMemory={memory => {
          setMapCenter([memory.location.lat, memory.location.lng]);
          setCurrentPage("map");
        }}
      />
    );
  }

  // TIMELINE PAGE
  if (currentPage === "timeline") {
    return (
      <TimelineView
        memories={memories}
        onBack={() => setCurrentPage("home")}
        onOpenMap={location => {
          setMapCenter([location.lat, location.lng]);
          setCurrentPage("map");
        }}
      />
    );
  }

  // FAVORITES PAGE
  if (currentPage === "favorites") {
    return (
      <FavoritesPage
        memories={memories}
        onBack={() => setCurrentPage("home")}
        onToggleFavorite={toggleFavorite}
        onOpenMap={location => {
          setMapCenter([location.lat, location.lng]);
          setCurrentPage("map");
        }}
      />
    );
  }

  // FULL SCREEN MAP
  if (currentPage === "map") {
    return (
      <div className="mm-style-154" >

        <MapContainer className="mm-style-155"
          center={mapCenter}
          zoom={5}
          
        >

          <EnglishMapLayer />

          <PlaceSearch />

          <MapClickHandler
            addMode={addMode}
            onLocationSelect={selectLocation}
          />

          {/* TAG FILTER AND MAP LEGEND */}
          <div className="mm-style-156" >
            <strong className="mm-style-157" >Filter map</strong>
            <select className="mm-style-158"
              value={selectedTagFilter}
              onChange={e => setSelectedTagFilter(e.target.value)}
              
            >
              <option value="all">All memories</option>
              <option value="untagged">Untagged</option>
              {tags.map(tag => <option key={tag.id} value={tag.id}>{tag.name}</option>)}
            </select>
            <strong className="mm-style-159" >Map legend</strong>
            <div className="mm-style-160" >
              <span className="mm-style-161"  />
              Untagged
            </div>
            {tags.map(tag => (
              <div className="mm-style-162" key={tag.id} >
                <span className="mm-style-163" style={{ "--tag-color": tag.color }} />
                {tag.name}
              </div>
            ))}
            <div className="mm-style-164" >
              Showing {filterMemoriesByTag(memories, selectedTagFilter).length} memories
            </div>
          </div>

          {filterMemoriesByTag(memories, selectedTagFilter).map(memory => (
            <Marker
              key={memory.id}
              position={[
                memory.location.lat,
                memory.location.lng
              ]}
              icon={makeCameraIcon(tags.find(tag => tag.id === memory.tag_id)?.color || "#A7A0B2")}
            >
              <Popup>
                <div className="mm-style-165" >
                  <strong>{memory.title}</strong>

                  {(memory.photos?.[0]?.photo_url || memory.photo) && (
                    <img className="mm-style-166"
                      src={memory.photos?.[0]?.photo_url || memory.photo}
                      alt={memory.title}
                      
                    />
                  )}

                  <p>{memory.description}</p>
                  <p>📅 {memory.date}</p>
                  <p>🏷️ {tags.find(tag => tag.id === memory.tag_id)?.name || "Untagged"}</p>

                  <div className="mm-style-167" >
                    <button className="mm-style-168"
                      onClick={() => setEditingMemory(memory)}
                      
                    >
                      ✏️ Edit
                    </button>
                    <button className="mm-style-169"
                      onClick={() => deleteMemory(memory.id)}
                      
                    >
                      🗑️ Delete
                    </button>
                  </div>
                </div>
              </Popup>
            </Marker>
          ))}

          {selectedLocation && showMemoryForm && (
            <Marker
              position={[
                selectedLocation.lat,
                selectedLocation.lng
              ]}
              icon={cameraIcon}
            >
              <Popup>New memory location</Popup>
            </Marker>
          )}

        </MapContainer>

        {/* TOP BAR */}
        <div className="mm-style-170" >

          <button className="mm-style-171"
            onClick={() => {
              cancelAdding();
              setCurrentPage("home");
            }}
            
          >
            ← Back
          </button>

          <div className="mm-style-172" >
            <button className="mm-style-173" onClick={() => setCurrentPage("people")} >👥 People</button>
            <button className="mm-style-174" onClick={() => setCurrentPage("tags")} >🏷️ Tags</button>
            <button className="mm-style-175"
              onClick={() => setCurrentPage("favorites")}
              
            >
              ❤️ Favorites
            </button>
            <button className="mm-style-176"
              onClick={() => setCurrentPage("timeline")}
              
            >
              🕰️ Timeline
            </button>

            <div className="mm-style-177" >
              📍 Memory Map
            </div>
            <button className="mm-style-176" onClick={exportMemoriesAsJson} title="Download a JSON backup">
              ⬇️ Export JSON
            </button>

            <button className="mm-style-178"
              onClick={logoutUser}
              
            >
              Log out
            </button>
          </div>

        </div>

        {/* SIDE ADD MEMORY BUTTON */}
        <button className="mm-style-179"
          onClick={() => {
            setSelectedLocation(null);
            setShowMemoryForm(false);
            setAddMode(!addMode);
          }}
          style={{ "--add-mode-color": addMode ? "#F28C72" : "#8054D6" }}
        >
          {addMode ? "✕ Cancel" : "＋ Add Memory"}
        </button>

        {/* BOTTOM INSTRUCTIONS */}
        <div className="mm-style-180" >

          {addMode ? (
            <>
              <strong>📍 Choose a memory location</strong>
              <p className="mm-style-181" >
                Click anywhere on the map to continue.
              </p>
            </>
          ) : (
            <>
              <strong>Explore your memories 🌍</strong>
              <p className="mm-style-182" >
                Browse freely. Click Add Memory to save a moment, or open a marker to edit or delete it.
              </p>
            </>
          )}

          {loadError && (
            <p className="mm-style-183" >
              {loadError}
            </p>
          )}

          <p className="mm-style-184" >
            {memories.length} memories saved · {buildMemoryReport(memories).uniqueCategories} categories
          </p>

        </div>

        {/* ADD MEMORY FORM */}
        {showMemoryForm && selectedLocation && (
          <MemoryForm
            location={selectedLocation}
            onSave={createOrUpdateMemory}
            onClose={cancelAdding}
            tags={tags}
            people={people}
          />
        )}

        {/* EDIT MEMORY FORM */}
        {editingMemory && (
          <MemoryForm
            key={editingMemory.id}
            location={editingMemory.location}
            existing={editingMemory}
            onSave={createOrUpdateMemory}
            onClose={cancelAdding}
            tags={tags}
            people={people}
          />
        )}

      </div>
    );
  }

  // HOMEPAGE
  return (
    <div className="mm-style-185" >

      <nav className="mm-style-186" >

        <h2 className="mm-style-187" >
          📍 Memory Map
        </h2>

        <div>
          <span className="mm-style-188" >Home</span>
          <button className="mm-style-189"
            onClick={() => setCurrentPage("timeline")}
            
          >
            Timeline
          </button>
          <button className="mm-style-190" onClick={() => setCurrentPage("people")} >People</button>
          <button className="mm-style-191" onClick={() => setCurrentPage("tags")} >Tags</button>
          <button className="mm-style-192"
            onClick={() => setCurrentPage("gallery")}
            
          >
            Gallery
          </button>
          <button className="mm-style-193" onClick={() => setCurrentPage("favorites")} >Favorites</button>
          <span>About</span>
        </div>

        <div className="mm-style-194" >
          {session && (
            <button className="mm-style-195"
              onClick={logoutUser}
              
            >
              Log out
            </button>
          )}

          <button className="mm-style-196"
            onClick={() => setCurrentPage("timeline")}
            
          >
            🕰️ Timeline
          </button>

          <button className="mm-style-197"
            onClick={() => setCurrentPage("gallery")}
            
          >
            📸 Gallery
          </button>

          <button className="mm-style-198" onClick={() => setCurrentPage("favorites")} >❤️ Favorites</button>

          <button className="mm-style-199"
            onClick={() => setCurrentPage("map")}
            
          >
            🗺️ Open Memory Map
          </button>
        </div>

      </nav>

      <section className="mm-style-200" >

        <h1 className="mm-style-201" >
          Every Place Has a{" "}
          <span className="mm-style-202" >
            Story.
          </span>
        </h1>

        <p className="mm-style-203" >
          Your memories deserve a place on the map.
        </p>

        <button className="mm-style-204"
          onClick={() => setCurrentPage("map")}
          
        >
          Explore My Memories →
        </button>

      </section>

      <section className="mm-style-205" >

        {[
          ["EXPLORE"],
          ["CAPTURE"],
          ["RELIVE"]
        ].map((item, index) => (
          <div className="mm-style-206" key={index} style={{ "--feature-card-color": ["#e3f11e", "#3ec71c", "#cc4848"][index] }}>
            <h2>{item[0]}</h2>
            <h3>{item[1]}</h3>
            <p>{item[2]}</p>
          </div>
        ))}

      </section>

    </div>
  );
}

export default App;
