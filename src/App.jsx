import "./App.css";
import AppIcon from "./components/AppIcon";
import SharedPageNavigation from "./components/SharedPageNavigation";
import PeoplePage from "./pages/PeoplePage";
import TimelineView from "./pages/TimelineView";
import GalleryView from "./pages/GalleryView";
import FavoritesPage from "./pages/FavoritesPage";
import { initialsForName } from "./utils/personUtils";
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
import cameraPin from "./assets/camera-pin.png";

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
    <div class="camera-marker-bubble" style="--marker-color:${color}"><img src="${cameraPin}" alt="" class="camera-marker-image" /></div>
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
    <div className="mm-map-location-search-panel" >

      <form className="mm-map-location-search-form" onSubmit={searchLocation} >
        <input className="mm-map-location-search-input"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search places..."
          
        />

        <button className="mm-map-location-search-submit-button" type="submit" disabled={loading} >
          {loading ? "..." : <AppIcon name="search" alt="Search" />}
        </button>
      </form>

      {error && (
        <div className="mm-map-location-search-results" >
          {error}
        </div>
      )}

      {results.length > 0 && (
        <div className="mm-map-location-search-suggestions" >
          {results.map(place => (
            <button className="mm-map-location-search-suggestion-button"
              key={place.id}
              onClick={() => selectLocationFromSearch(place)}
              
            >
              <AppIcon name="pin" alt="Location" /> {place.place_name}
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
    <div className="mm-authentication-page" >
      <form className="mm-authentication-form" onSubmit={submit} >
        <h2 className="mm-authentication-heading" >
          <AppIcon name="pin" alt="Location" /> {mode === "login" ? "Welcome back" : "Create your account"}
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

        <label className="mm-authentication-field-label" >
          Password
          <input className="memory-field-style"
            type="password"
            required
            minLength={6}
            value={password}
            onChange={e => setPassword(e.target.value)}
            
          />
        </label>

        {error && <p className="mm-authentication-error-message" >{error}</p>}
        {message && <p className="mm-authentication-success-message" >{message}</p>}

        <button className="mm-authentication-submit-button" type="submit" disabled={loading} >
          {loading ? "Please wait..." : mode === "login" ? "Log In" : "Sign Up"}
        </button>

        <p className="mm-authentication-switch-prompt" >
          {mode === "login" ? "New here? " : "Already have an account? "}
          <span className="mm-authentication-switch-link"
            onClick={() => {
              setMode(mode === "login" ? "signup" : "login");
              setError("");
              setMessage("");
            }}
            
          >
            {mode === "login" ? "Sign up" : "Log in"}
          </span>
        </p>

        <p className="mm-authentication-footer-note"
          onClick={onBack}
          
        >
          ← Back to home
        </p>
      </form>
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
    <div className="mm-memory-form-overlay"
      onMouseDown={e => {
        if (e.target === e.currentTarget) onClose();
      }}
      
    >

      {/* OUTER POPUP CONTAINER */}
      <div
        className="memory-modal-shell mm-memory-form-modal"
        
      >

        {/* SCROLLABLE FORM */}
        <form
          className="memory-form-scroll mm-memory-form-scroll-area"
          onSubmit={submitMemoryForm}
          
        >

          {/* CLOSE BUTTON */}
          <button className="mm-memory-form-close-button"
            type="button"
            onClick={onClose}
            title="Close form"
            
          >
            ×
          </button>

          <h2 className="mm-memory-form-heading" >
            {existing ? <><AppIcon name="edit" alt="Edit" /> Edit Memory</> : <><AppIcon name="camera" alt="Camera" /> Add a Memory</>}
          </h2>

          <p className="mm-memory-form-intro-text" >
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

          <label className="mm-memory-title-field-label" >
            Description
            <textarea className="mm-memory-description-textarea memory-field-style"
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Write about this beautiful moment..."
              rows="3"
              
            />
          </label>

          <label className="mm-memory-date-field-label" >
            Memory Date
            <input className="memory-field-style"
              type="date"
              value={date}
              onChange={e => setDate(e.target.value)}
              
            />
          </label>

          <label className="mm-memory-category-field-label" >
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

          <label className="mm-memory-tag-field-label" >
            Custom Tag (choose one)
            <select className="memory-field-style" value={tagId} onChange={e => setTagId(e.target.value)} >
              <option value="">Untagged</option>
              {tags.map(tag => <option key={tag.id} value={tag.id}>{tag.name}</option>)}
            </select>
          </label>

          <div className="mm-memory-people-picker" >
            <strong>People in this memory</strong>
            <div className="mm-memory-selected-people-list" >
              {selectedPeople.map(name => <span className="mm-memory-selected-person-chip" key={name} ><b>{initialsForName(name)}</b>{name}<button className="mm-memory-remove-person-button" type="button" onClick={() => setSelectedPeople(list => list.filter(item => item !== name))} >×</button></span>)}
            </div>
            <div className="mm-memory-add-person-row" >
              <input className="mm-memory-person-name-input memory-field-style" value={personInput} onChange={e => setPersonInput(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); const clean = personInput.trim().replace(/\s+/g, " "); if (clean && !selectedPeople.some(name => name.toLowerCase() === clean.toLowerCase())) setSelectedPeople(list => [...list, clean]); setPersonInput(""); } }} list="memory-people-suggestions" placeholder="Enter a person's name"  />
              <datalist id="memory-people-suggestions">{people.map(person => <option key={person.id} value={person.name} />)}</datalist>
              <button className="mm-memory-add-person-button" type="button" onClick={() => { const clean = personInput.trim().replace(/\s+/g, " "); if (clean && !selectedPeople.some(name => name.toLowerCase() === clean.toLowerCase())) setSelectedPeople(list => [...list, clean]); setPersonInput(""); }} >＋ Add</button>
            </div>
            <p className="mm-memory-people-helper-text" >Press Enter or Add. Previously used names appear as suggestions.</p>
          </div>

          <label className="mm-memory-photo-upload-label" >
            Upload Photos (you can select multiple)
            <input className="mm-memory-photo-upload-input memory-field-style"
              type="file"
              accept="image/*"
              multiple
              onChange={handlePhotoUpload}
              
            />
          </label>

          {photoPreviews.length > 0 && (
            <div className="mm-memory-photo-preview-grid" >
              {photoPreviews.map((preview, index) => (
                <img className="mm-memory-photo-preview-image"
                  key={`${index}-${preview}`}
                  src={preview}
                  alt={`Memory preview ${index + 1}`}
                  
                />
              ))}
            </div>
          )}
          <p className="mm-memory-photo-upload-helper-text" >
            Each photo must be 5 MB or smaller. New photos are added to existing ones.
          </p>

          <div className="mm-memory-form-validation-area" >
            <AppIcon name="pin" alt="Location" /> Selected coordinates:
            <br />
            {location.lat.toFixed(5)}, {location.lng.toFixed(5)}
          </div>

          {error && (
            <p className="mm-memory-form-error-message" >
              {error}
            </p>
          )}

          <button className="mm-memory-form-save-button" type="submit" disabled={saving} style={{ "--save-opacity": saving ? 0.7 : 1 }}>
            {saving
              ? "Saving..."
              : existing ? "Update Memory" : "Save Memory"}
          </button>

        </form>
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
  const [selectedMapMemory, setSelectedMapMemory] = useState(null);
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
      <div className="mm-tags-page-wrapper" >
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
      <>
      <SharedPageNavigation currentPage={currentPage} setCurrentPage={setCurrentPage} />
      <div className="mm-tags-page" >
        <button className="mm-tags-back-to-map-button" onClick={() => setCurrentPage("map")} >← Back to Map</button>
        <h1 className="mm-tags-page-heading" ><AppIcon name="tag" alt="Tags" /> Your Custom Tags</h1>
        <p>Create labels for your memories. Each memory can have one tag.</p>
        <form className="mm-tags-create-form" onSubmit={createTag} >
          <input className="mm-tags-name-input" value={tagName} onChange={e => setTagName(e.target.value)} placeholder="Tag name (e.g. Adventure)" maxLength={30} required  />
          <input className="mm-tags-color-picker" type="color" value={tagColor} onChange={e => setTagColor(e.target.value)} title="Choose tag color"  />
          <button className="mm-tags-create-button" type="submit" >＋ Create Tag</button>
        </form>
        <div className="mm-tags-list" >
          {tags.map(tag => <div className="mm-tag-list-item" key={tag.id} ><span className="mm-tag-color-swatch" style={{ "--tag-color": tag.color }} /><strong className="mm-tag-name-label" >{tag.name}</strong><button className="mm-tag-delete-button" onClick={() => deleteTag(tag)} title="Delete tag" ><AppIcon name="trash" alt="Delete" /></button></div>)}
        </div>
        {!tags.length && <p className="mm-tags-empty-state" >No custom tags yet. Create your first one above.</p>}
      </div>
      </>
    );
  }

  // PEOPLE PAGE
  if (currentPage === "people") {
    return (
      <>
        <SharedPageNavigation currentPage={currentPage} setCurrentPage={setCurrentPage} />
        <PeoplePage
          people={people}
          memories={memories}
          onBack={() => setCurrentPage("map")}
        />
      </>
    );
  }

  // PHOTO GALLERY PAGE
  if (currentPage === "gallery") {
    return (
      <>
      <SharedPageNavigation currentPage={currentPage} setCurrentPage={setCurrentPage} />
      <GalleryView
        memories={memories}
        onBack={() => setCurrentPage("home")}
        onToggleFavorite={toggleFavorite}
        onOpenMemory={memory => {
          setMapCenter([memory.location.lat, memory.location.lng]);
          setCurrentPage("map");
        }}
      />
      </>
    );
  }

  // TIMELINE PAGE
  if (currentPage === "timeline") {
    return (
      <>
      <SharedPageNavigation currentPage={currentPage} setCurrentPage={setCurrentPage} />
      <TimelineView
        memories={memories}
        onBack={() => setCurrentPage("home")}
        onOpenMap={location => {
          setMapCenter([location.lat, location.lng]);
          setCurrentPage("map");
        }}
      />
      </>
    );
  }

  // FAVORITES PAGE
  if (currentPage === "favorites") {
    return (
      <>
      <SharedPageNavigation currentPage={currentPage} setCurrentPage={setCurrentPage} />
      <FavoritesPage
        memories={memories}
        onBack={() => setCurrentPage("home")}
        onToggleFavorite={toggleFavorite}
        onOpenMap={location => {
          setMapCenter([location.lat, location.lng]);
          setCurrentPage("map");
        }}
      />
      </>
    );
  }

  // FULL SCREEN MAP
  if (currentPage === "map") {
    return (
      <div className="mm-map-page" >

        <MapContainer className="mm-map-canvas"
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
          <div className="mm-map-filter-legend-panel" >
            <strong className="mm-map-filter-heading" >Filter map</strong>
            <select className="mm-map-filter-select"
              value={selectedTagFilter}
              onChange={e => setSelectedTagFilter(e.target.value)}
              
            >
              <option value="all">All memories</option>
              <option value="untagged">Untagged</option>
              {tags.map(tag => <option key={tag.id} value={tag.id}>{tag.name}</option>)}
            </select>
            <strong className="mm-map-legend-heading" >Map legend</strong>
            <div className="mm-map-legend-list" >
              <span className="mm-map-untagged-color-dot"  />
              Untagged
            </div>
            {tags.map(tag => (
              <div className="mm-map-tag-legend-item" key={tag.id} >
                <span className="mm-map-tag-color-dot" style={{ "--tag-color": tag.color }} />
                {tag.name}
              </div>
            ))}
            <div className="mm-map-memory-count" >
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
            
              eventHandlers={{
                click: () => setSelectedMapMemory(memory)
              }}
            />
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
        <div className="mm-map-top-toolbar" >

          <button className="mm-map-back-button"
            onClick={() => {
              cancelAdding();
              setCurrentPage("home");
            }}
            
          >
            ← Back
          </button>

          <div className="mm-map-navigation-bar" >
            <button className="mm-map-people-navigation-button" onClick={() => setCurrentPage("people")} ><AppIcon name="people" alt="People" /> People</button>
            <button className="mm-map-tags-navigation-button" onClick={() => setCurrentPage("tags")} ><AppIcon name="tag" alt="Tags" /> Tags</button>
            <button className="mm-map-favorites-navigation-button"
              onClick={() => setCurrentPage("favorites")}
              
            >
              <><AppIcon name="heart" alt="Favorites" /> Favorites</>
            </button>
            <button className="mm-map-export-json-button mm-map-timeline-navigation-button"
              onClick={() => setCurrentPage("timeline")}
              
            >
              <><AppIcon name="map-nav-timeline" alt="Timeline" /> Timeline</>
            </button>

            <button className="mm-map-export-json-button mm-map-download-json-button" onClick={exportMemoriesAsJson} title="Download a JSON backup">
              <><AppIcon name="download-json" alt="Download JSON" /> Export JSON</>
            </button>

            <button className="mm-map-logout-button"
              onClick={logoutUser}
              
            >
              Log out
            </button>
          </div>

        </div>

        {/* SIDE ADD MEMORY BUTTON */}
        <button className="mm-map-add-memory-button"
          onClick={() => {
            setSelectedLocation(null);
            setShowMemoryForm(false);
            setAddMode(!addMode);
          }}
          
        >
          {addMode ? "✕ Cancel" : "＋ Add Memory"}
        </button>

        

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

        {/* MAP MEMORY PREVIEW — centered modal with blurred background */}
        {selectedMapMemory && (
          <div
            className="mm-map-memory-preview-overlay"
            role="presentation"
            onMouseDown={event => {
              if (event.target === event.currentTarget) setSelectedMapMemory(null);
            }}
          >
            <section
              className="mm-map-memory-preview-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="mm-map-memory-preview-title"
            >
              <button
                type="button"
                className="mm-map-memory-preview-close"
                onClick={() => setSelectedMapMemory(null)}
                aria-label="Close memory preview"
              >
                ×
              </button>

              <div className="mm-map-memory-preview-content">
                <p className="mm-map-memory-preview-eyebrow">MEMORY</p>
                <h2 id="mm-map-memory-preview-title">{selectedMapMemory.title}</h2>

                {(() => {
                  const photos = selectedMapMemory.photos?.length
                    ? selectedMapMemory.photos
                    : (selectedMapMemory.photo ? [{ photo_url: selectedMapMemory.photo }] : []);
                  const validPhotos = photos.filter(photo => photo?.photo_url || photo?.url);

                  return validPhotos.length ? (
                    <div className="mm-map-memory-preview-gallery" aria-label="Memory photos">
                      {validPhotos.map((photo, index) => (
                        <img
                          key={photo.id || `${selectedMapMemory.id}-preview-${index}`}
                          src={photo.photo_url || photo.url}
                          alt={`${selectedMapMemory.title || "Memory"} photo ${index + 1}`}
                          loading="lazy"
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="mm-map-memory-preview-empty">No photos added to this memory.</div>
                  );
                })()}

                {selectedMapMemory.description && (
                  <p className="mm-map-memory-preview-description">{selectedMapMemory.description}</p>
                )}

                <div className="mm-map-memory-preview-details">
                  <span><AppIcon name="calendar" alt="Date" /> {selectedMapMemory.date}</span>
                  <span><AppIcon name="tag" alt="Tag" /> {tags.find(tag => tag.id === selectedMapMemory.tag_id)?.name || "Untagged"}</span>
                </div>

                <div className="mm-map-memory-preview-actions">
                  <button
                    type="button"
                    className="mm-map-memory-preview-edit"
                    onClick={() => {
                      const memoryToEdit = selectedMapMemory;
                      setSelectedMapMemory(null);
                      setEditingMemory(memoryToEdit);
                    }}
                  >
                    <AppIcon name="map-preview-edit" alt="Edit" /> Edit Memory
                  </button>
                  <button
                    type="button"
                    className="mm-map-memory-preview-delete"
                    onClick={() => {
                      const memoryId = selectedMapMemory.id;
                      setSelectedMapMemory(null);
                      deleteMemory(memoryId);
                    }}
                  >
                    <AppIcon name="map-preview-delete" alt="Delete" /> Delete Memory
                  </button>
                </div>
              </div>
            </section>
          </div>
        )}

      </div>
    );
  }

  // HOMEPAGE
  return (
    <div className="mm-homepage-page" >

      <nav className="mm-homepage-navigation" >

        <h2 className="mm-homepage-brand-heading mm-homepage-logo" >
          <AppIcon name="map" alt="Map" /> Memory Map
        </h2>

        <div>
          <span className="mm-homepage-active-navigation-label" >Home</span>
          <button className="mm-homepage-timeline-navigation-button"
            onClick={() => setCurrentPage("timeline")}
            
          >
            Timeline
          </button>
          <button className="mm-homepage-people-navigation-button" onClick={() => setCurrentPage("people")} >People</button>
          <button className="mm-homepage-tags-navigation-button" onClick={() => setCurrentPage("tags")} >Tags</button>
          <button className="mm-homepage-gallery-navigation-button"
            onClick={() => setCurrentPage("gallery")}
            
          >
            Gallery
          </button>
          <button className="mm-homepage-favorites-navigation-button" onClick={() => setCurrentPage("favorites")} >Favorites</button>
        </div>

        <div className="mm-homepage-action-button-row" >
          {session && (
            <button className="mm-homepage-logout-button"
              onClick={logoutUser}
              
            >
              Log out
            </button>
          )}

          <button className="mm-homepage-timeline-action-button"
            onClick={() => setCurrentPage("timeline")}
            
          >
            <><AppIcon name="home-timeline" alt="Timeline" /> Timeline</>
          </button>

          <button className="mm-homepage-gallery-action-button"
            onClick={() => setCurrentPage("gallery")}
            
          >
            <><AppIcon name="home-gallery" alt="Gallery" /> Gallery</>
          </button>

          <button className="mm-homepage-favorites-action-button mm-favorites-contrast" onClick={() => setCurrentPage("favorites")} ><><AppIcon name="home-favorites" alt="Favorites" /> Favorites</></button>

          <button className="mm-homepage-open-map-action-button"
            onClick={() => setCurrentPage("map")}
            
          >
            <><AppIcon name="map" alt="Map" /> Open Memory Map</>
          </button>
        </div>

      </nav>

      <section className="mm-homepage-hero-section" >

        <h1 className="mm-homepage-hero-heading" >
          TOO GOOD TO {" "}
          <span className="mm-homepage-hero-highlight" >
            FORGET.
          </span>
        </h1>

        <p className="mm-homepage-hero-description" >
          Your memories deserve a place on the map.
        </p>

        <button className="mm-homepage-explore-memories-button"
          onClick={() => setCurrentPage("map")}
          
        >
          Explore My Memories →
        </button>

      </section>

      

    </div>
  );
}

export default App;