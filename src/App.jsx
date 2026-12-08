import "./App.css";
import { useState, useEffect } from "react";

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

// CAMERA MARKER
function makeCameraIcon(color = "#8054D6") {
  return L.divIcon({
  className: "camera-marker",
  html: `
    <div style="
      background: ${color};
      width: 42px;
      height: 42px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 3px solid white;
      box-shadow: 0 3px 10px #0004;
      font-size: 23px;
    "><img src="/assets/camera-pin.png" alt="" style="width:28px;height:28px;object-fit:contain" /></div>
  `,
  iconSize: [48, 48],
  iconAnchor: [24, 24],
  popupAnchor: [0, -24]
  });
}
const cameraIcon = makeCameraIcon();

// DATABASE ROW -> APP MEMORY
function rowToMemory(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? "",
    date: row.date,
    category: row.category,
    tag_id: row.tag_id ?? "",
    photo: row.photo_url ?? "",
    photos: row.photos ?? [],
    location: { lat: row.lat, lng: row.lng }
  };
}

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

  async function searchPlace(e) {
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

  function selectPlace(place) {
    const [lng, lat] = place.center;

    map.flyTo([lat, lng], 14);

    setQuery(place.place_name);
    setResults([]);
  }

  return (
    <div style={{
      position: "absolute",
      top: "82px",
      left: "15px",
      zIndex: 1000,
      width: "min(350px, 85vw)"
    }}>

      <form onSubmit={searchPlace} style={{
        display: "flex",
        background: "white",
        padding: "8px",
        borderRadius: "14px",
        boxShadow: "0 3px 12px #0003"
      }}>
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search places..."
          style={{
            flex: 1,
            minWidth: 0,
            border: "none",
            outline: "none",
            padding: "10px",
            fontSize: "14px"
          }}
        />

        <button type="submit" disabled={loading} style={{
          background: "#8054D6",
          color: "white",
          border: "none",
          borderRadius: "10px",
          padding: "10px 15px",
          cursor: "pointer"
        }}>
          {loading ? "..." : "🔎"}
        </button>
      </form>

      {error && (
        <div style={{
          background: "white",
          padding: "12px",
          marginTop: "8px",
          borderRadius: "10px",
          color: "#D9534F"
        }}>
          {error}
        </div>
      )}

      {results.length > 0 && (
        <div style={{
          background: "white",
          marginTop: "8px",
          borderRadius: "12px",
          overflow: "hidden",
          boxShadow: "0 3px 12px #0003"
        }}>
          {results.map(place => (
            <button
              key={place.id}
              onClick={() => selectPlace(place)}
              style={{
                display: "block",
                width: "100%",
                padding: "13px",
                textAlign: "left",
                background: "white",
                border: "none",
                borderBottom: "1px solid #eee",
                cursor: "pointer"
              }}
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
function AuthPage({ onBack }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const fieldStyle = {
    width: "100%",
    padding: "12px",
    border: "1px solid #E5DCEF",
    borderRadius: "10px",
    boxSizing: "border-box",
    fontSize: "14px",
    marginTop: "7px"
  };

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
    <div style={{
      minHeight: "100vh",
      background: "#FFF8F0",
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      padding: "20px",
      fontFamily: "Arial, sans-serif",
      color: "#30264A"
    }}>
      <form onSubmit={submit} style={{
        background: "white",
        width: "100%",
        maxWidth: "400px",
        padding: "30px",
        borderRadius: "22px",
        boxShadow: "0 10px 40px #0002",
        boxSizing: "border-box"
      }}>
        <h2 style={{ color: "#8054D6", marginTop: 0 }}>
          📍 {mode === "login" ? "Welcome back" : "Create your account"}
        </h2>

        <label>
          Email
          <input
            type="email"
            required
            value={email}
            onChange={e => setEmail(e.target.value)}
            style={fieldStyle}
          />
        </label>

        <label style={{ display: "block", marginTop: "17px" }}>
          Password
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={e => setPassword(e.target.value)}
            style={fieldStyle}
          />
        </label>

        {error && <p style={{ color: "#D9534F", fontSize: "13px" }}>{error}</p>}
        {message && <p style={{ color: "#2E8B57", fontSize: "13px" }}>{message}</p>}

        <button type="submit" disabled={loading} style={{
          width: "100%",
          background: "#8054D6",
          color: "white",
          border: "none",
          borderRadius: "12px",
          padding: "15px",
          marginTop: "18px",
          fontSize: "16px",
          fontWeight: "bold",
          cursor: "pointer"
        }}>
          {loading ? "Please wait..." : mode === "login" ? "Log In" : "Sign Up"}
        </button>

        <p style={{ textAlign: "center", fontSize: "14px" }}>
          {mode === "login" ? "New here? " : "Already have an account? "}
          <span
            onClick={() => {
              setMode(mode === "login" ? "signup" : "login");
              setError("");
              setMessage("");
            }}
            style={{ color: "#8054D6", cursor: "pointer", fontWeight: "bold" }}
          >
            {mode === "login" ? "Sign up" : "Log in"}
          </span>
        </p>

        <p
          onClick={onBack}
          style={{
            textAlign: "center",
            fontSize: "13px",
            color: "#756B83",
            cursor: "pointer",
            marginBottom: 0
          }}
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
    <div style={{ minHeight: "100vh", background: "#FFF8F0", padding: "28px 5%", fontFamily: "Arial, sans-serif", color: "#30264A", boxSizing: "border-box" }}>
      {!selectedPerson ? (
        <>
          <div style={{ maxWidth: 1250, margin: "0 auto" }}>
            <button onClick={onBack} style={{ border: 0, background: "#F0E8FF", color: "#8054D6", padding: "11px 17px", borderRadius: 20, cursor: "pointer", fontWeight: "bold" }}>← Back</button>
            <h1 style={{ color: "#8054D6", margin: "24px 0 18px" }}>People</h1>
            <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search people..." style={{ width: "100%", maxWidth: 420, padding: 13, border: "1px solid #E5DCEF", borderRadius: 10, marginBottom: 24, boxSizing: "border-box" }} />
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(180px,1fr))", gap: 16 }}>
              {filtered.map(person => (
                <button key={person.id} onClick={() => setSelectedPerson(person)} style={{ border: "none", background: "white", borderRadius: 16, padding: "22px 16px", display: "flex", alignItems: "center", gap: 13, boxShadow: "0 3px 12px #00000008", cursor: "pointer", textAlign: "left", color: "#30264A" }}>
                  <span style={{ width: 48, height: 48, borderRadius: "50%", background: colorForPerson(person.name), color: "white", display: "grid", placeItems: "center", fontWeight: "bold", flexShrink: 0 }}>{initialsForName(person.name)}</span>
                  <strong>{person.name}</strong>
                </button>
              ))}
            </div>
            {!filtered.length && <p style={{ color: "#81788D" }}>{people.length ? "No people match your search." : "No people added yet. Add names while creating or editing a memory."}</p>}
          </div>
        </>
      ) : (
        <>
          <div style={{ maxWidth: 1250, margin: "0 auto" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 28 }}>
              <button onClick={() => setSelectedPerson(null)} style={{ border: 0, background: "#F0E8FF", color: "#8054D6", padding: "11px 17px", borderRadius: 20, cursor: "pointer", fontWeight: "bold" }}>← People</button>
              <h1 style={{ color: "#8054D6", margin: 0 }}>{selectedPerson.name}</h1>
            </div>
            {personPhotos.length ? (
              <main style={{ columns: "4 220px", columnGap: 16 }}>
                {personPhotos.map(photo => (
                  <button key={photo.key} onClick={() => setLightboxPhoto(photo.url)} style={{ display: "block", width: "100%", padding: 0, border: 0, background: "transparent", margin: "0 0 16px", breakInside: "avoid", borderRadius: 15, overflow: "hidden", cursor: "zoom-in" }}>
                    <img src={photo.url} alt="" loading="lazy" style={{ display: "block", width: "100%", height: "auto", borderRadius: 15 }} />
                  </button>
                ))}
              </main>
            ) : (
              <div style={{ background: "white", borderRadius: 18, padding: 42, textAlign: "center", color: "#81788D" }}>No photos for this person yet.</div>
            )}
          </div>
          {lightboxPhoto && (
            <div onClick={() => setLightboxPhoto(null)} style={{ position: "fixed", inset: 0, zIndex: 5000, background: "#171020E8", display: "flex", alignItems: "center", justifyContent: "center", padding: 20, cursor: "zoom-out" }}>
              <button onClick={() => setLightboxPhoto(null)} style={{ position: "absolute", top: 20, right: 22, border: 0, background: "#FFFFFFE8", color: "#30264A", borderRadius: "50%", width: 40, height: 40, fontSize: 24, cursor: "pointer" }}>×</button>
              <img src={lightboxPhoto} alt="" style={{ maxWidth: "95vw", maxHeight: "88vh", objectFit: "contain", borderRadius: 10 }} />
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ADD / EDIT MEMORY FORM
function MemoryForm({ location, existing, onSave, onClose, tags = [], people = [] }) {
  const [title, setTitle] = useState(existing?.title ?? "");
  const [description, setDescription] = useState(existing?.description ?? "");
  const [date, setDate] = useState(
    existing?.date ?? new Date().toISOString().split("T")[0]
  );
  const [category, setCategory] = useState(existing?.category ?? "Travel");
  const [tagId, setTagId] = useState(existing?.tag_id ?? "");
  const [selectedPeople, setSelectedPeople] = useState((existing?.people || []).map(person => person.name));
  const [personInput, setPersonInput] = useState("");
  const [photoFiles, setPhotoFiles] = useState([]);
  const [photoPreviews, setPhotoPreviews] = useState(
    existing?.photos?.length
      ? existing.photos.map(photo => photo.photo_url || photo.url || photo)
      : existing?.photo ? [existing.photo] : []
  );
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

  function handlePhotos(e) {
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

  async function submitMemory(e) {
    e.preventDefault();

    if (!title.trim()) {
      setError("Please enter a memory title.");
      return;
    }

    setSaving(true);
    setError("");

    const errorMessage = await onSave(
      {
        id: existing?.id,
        title: title.trim(),
        description,
        date,
        category,
        tag_id: tagId || null,
        people: selectedPeople,
        photo: existing?.photo ?? "",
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
    <div
      onMouseDown={e => {
        if (e.target === e.currentTarget) onClose();
      }}
      style={{
        position: "fixed",
        inset: 0,
        background: "#0007",
        zIndex: 3000,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        padding: "15px"
      }}
    >

      {/* OUTER POPUP CONTAINER */}
      <div
        className="memory-modal-shell"
        style={{
          position: "relative",
          background: "#FFFDFB",
          width: "100%",
          maxWidth: "460px",
          maxHeight: "90vh",
          overflow: "hidden",
          borderRadius: "22px",
          boxShadow: "0 10px 40px #0003"
        }}
      >

        {/* SCROLLABLE FORM */}
        <form
          className="memory-form-scroll"
          onSubmit={submitMemory}
          style={{
            position: "relative",
            width: "100%",
            maxHeight: "90vh",
            overflowY: "auto",
            padding: "25px",
            paddingRight: "30px",
            boxSizing: "border-box",
            margin: 0
          }}
        >

          {/* CLOSE BUTTON */}
          <button
            type="button"
            onClick={onClose}
            title="Close form"
            style={{
              position: "absolute",
              top: "15px",
              right: "15px",
              width: "35px",
              height: "35px",
              borderRadius: "50%",
              border: "none",
              background: "#F0E8FF",
              color: "#8054D6",
              fontSize: "23px",
              cursor: "pointer",
              zIndex: 2
            }}
          >
            ×
          </button>

          <h2 style={{
            color: "#8054D6",
            marginTop: 0,
            paddingRight: "35px"
          }}>
            {existing ? "✏️ Edit Memory" : "📸 Add a Memory"}
          </h2>

          <p style={{ color: "#777", fontSize: "13px" }}>
            {existing
              ? "Update the details of this memory."
              : "Save a special moment at this location."}
          </p>

          <label>
            Memory Title *
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="e.g. My trip to Swat"
              style={fieldStyle}
            />
          </label>

          <label style={{ display: "block", marginTop: "17px" }}>
            Description
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Write about this beautiful moment..."
              rows="3"
              style={{
                ...fieldStyle,
                resize: "vertical"
              }}
            />
          </label>

          <label style={{ display: "block", marginTop: "17px" }}>
            Memory Date
            <input
              type="date"
              value={date}
              onChange={e => setDate(e.target.value)}
              style={fieldStyle}
            />
          </label>

          <label style={{ display: "block", marginTop: "17px" }}>
            Category
            <select
              value={category}
              onChange={e => setCategory(e.target.value)}
              style={fieldStyle}
            >
              <option>Travel</option>
              <option>Family</option>
              <option>Friends</option>
              <option>University</option>
              <option>Other</option>
            </select>
          </label>

          <label style={{ display: "block", marginTop: "17px" }}>
            Custom Tag (choose one)
            <select value={tagId} onChange={e => setTagId(e.target.value)} style={fieldStyle}>
              <option value="">Untagged</option>
              {tags.map(tag => <option key={tag.id} value={tag.id}>{tag.name}</option>)}
            </select>
          </label>

          <div style={{ marginTop: "17px" }}>
            <strong>People in this memory</strong>
            <div style={{ display: "flex", gap: 7, flexWrap: "wrap", marginTop: 9 }}>
              {selectedPeople.map(name => <span key={name} style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "#F0E8FF", color: "#60439A", borderRadius: 18, padding: "6px 10px", fontSize: 13 }}><b>{initialsForName(name)}</b>{name}<button type="button" onClick={() => setSelectedPeople(list => list.filter(item => item !== name))} style={{ border: 0, background: "transparent", color: "#8054D6", cursor: "pointer", padding: 0 }}>×</button></span>)}
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 9 }}>
              <input value={personInput} onChange={e => setPersonInput(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); const clean = personInput.trim().replace(/\s+/g, " "); if (clean && !selectedPeople.some(name => name.toLowerCase() === clean.toLowerCase())) setSelectedPeople(list => [...list, clean]); setPersonInput(""); } }} list="memory-people-suggestions" placeholder="Enter a person's name" style={{ ...fieldStyle, marginTop: 0, flex: 1, minWidth: 0 }} />
              <datalist id="memory-people-suggestions">{people.map(person => <option key={person.id} value={person.name} />)}</datalist>
              <button type="button" onClick={() => { const clean = personInput.trim().replace(/\s+/g, " "); if (clean && !selectedPeople.some(name => name.toLowerCase() === clean.toLowerCase())) setSelectedPeople(list => [...list, clean]); setPersonInput(""); }} style={{ border: 0, borderRadius: 9, padding: "0 14px", background: "#8054D6", color: "white", cursor: "pointer" }}>＋ Add</button>
            </div>
            <p style={{ color: "#81788D", fontSize: 12, margin: "6px 0 0" }}>Press Enter or Add. Previously used names appear as suggestions.</p>
          </div>

          <label style={{ display: "block", marginTop: "17px" }}>
            Upload Photos (you can select multiple)
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handlePhotos}
              style={{ ...fieldStyle, background: "white" }}
            />
          </label>

          {photoPreviews.length > 0 && (
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(90px, 1fr))",
              gap: "9px",
              marginTop: "12px"
            }}>
              {photoPreviews.map((preview, index) => (
                <img
                  key={`${index}-${preview}`}
                  src={preview}
                  alt={`Memory preview ${index + 1}`}
                  style={{
                    width: "100%",
                    height: "95px",
                    objectFit: "cover",
                    borderRadius: "10px"
                  }}
                />
              ))}
            </div>
          )}
          <p style={{ color: "#756B83", fontSize: "12px", marginTop: "7px" }}>
            Each photo must be 5 MB or smaller. New photos are added to existing ones.
          </p>

          <div style={{
            background: "#F0E8FF",
            padding: "12px",
            borderRadius: "10px",
            marginTop: "17px",
            fontSize: "13px"
          }}>
            📍 Selected coordinates:
            <br />
            {location.lat.toFixed(5)}, {location.lng.toFixed(5)}
          </div>

          {error && (
            <p style={{
              color: "#D9534F",
              fontSize: "13px"
            }}>
              {error}
            </p>
          )}

          <button type="submit" disabled={saving} style={{
            width: "100%",
            background: "#8054D6",
            color: "white",
            border: "none",
            borderRadius: "12px",
            padding: "15px",
            marginTop: "18px",
            fontSize: "16px",
            fontWeight: "bold",
            cursor: "pointer",
            opacity: saving ? 0.7 : 1
          }}>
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
function TimelinePage({ memories, onBack, onOpenMap }) {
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

  const pageStyle = {
    minHeight: "100vh",
    background: "#FFF8F0",
    color: "#30264A",
    fontFamily: "Arial, sans-serif",
    padding: "24px",
    boxSizing: "border-box"
  };

  return (
    <div style={pageStyle}>
      <div style={{
        maxWidth: "1050px",
        margin: "0 auto",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: "12px",
        flexWrap: "wrap"
      }}>
        <button onClick={onBack} style={{
          background: "white", border: "none", borderRadius: "12px",
          padding: "12px 18px", cursor: "pointer", fontWeight: "bold"
        }}>← Back</button>
        <div style={{ color: "#8054D6", fontWeight: "bold" }}>📍 Memory Map</div>
      </div>

      <header style={{ maxWidth: "850px", margin: "45px auto 30px", textAlign: "center" }}>
        <div style={{ fontSize: "42px" }}>🕰️</div>
        <h1 style={{ color: "#8054D6", margin: "10px 0" }}>Your Memory Timeline</h1>
        <p style={{ color: "#756B83", margin: 0 }}>
          Every memory has a date. Revisit your story, one moment at a time.
        </p>
      </header>

      <div style={{
        maxWidth: "850px", margin: "0 auto 30px", display: "flex",
        gap: "10px", flexWrap: "wrap"
      }}>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search memories..."
          style={{
            flex: "1 1 220px", minWidth: 0, padding: "13px 15px",
            border: "1px solid #E5DCEF", borderRadius: "12px", fontSize: "14px"
          }}
        />
        <select
          value={category}
          onChange={e => setCategory(e.target.value)}
          style={{
            flex: "0 1 180px", padding: "13px 15px",
            border: "1px solid #E5DCEF", borderRadius: "12px",
            background: "white", fontSize: "14px"
          }}
        >
          {categories.map(item => <option key={item}>{item}</option>)}
        </select>
      </div>

      <main style={{ maxWidth: "850px", margin: "0 auto" }}>
        {filtered.length === 0 ? (
          <div style={{
            background: "white", padding: "45px 20px", borderRadius: "20px",
            textAlign: "center", color: "#756B83"
          }}>
            <div style={{ fontSize: "38px" }}>📷</div>
            <h2 style={{ color: "#8054D6" }}>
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
              <section key={year} style={{ marginBottom: "38px" }}>
                <h2 style={{
                  color: "#8054D6", fontSize: "28px", margin: "0 0 18px",
                  borderBottom: "2px solid #E9DDFB", paddingBottom: "10px"
                }}>{year}</h2>

                {Object.entries(months).map(([month, monthMemories]) => (
                  <div key={month} style={{ marginBottom: "25px" }}>
                    <h3 style={{ color: "#756B83", margin: "0 0 12px" }}>{month}</h3>
                    <div style={{ display: "grid", gap: "14px" }}>
                      {monthMemories.map(memory => (
                        <article key={memory.id} style={{
                          display: "grid",
                          gridTemplateColumns: (memory.photos?.length || memory.photo) ? "minmax(110px, 190px) 1fr" : "1fr",
                          background: "white", borderRadius: "18px",
                          overflow: "hidden", boxShadow: "0 4px 16px #30264A10"
                        }}>
                          {(memory.photos?.[0]?.photo_url || memory.photo) && (
                            <img src={memory.photos?.[0]?.photo_url || memory.photo} alt={memory.title} style={{
                              width: "100%", height: "100%", minHeight: "155px",
                              maxHeight: "220px", objectFit: "cover"
                            }}/>
                          )}
                          <div style={{ padding: "18px" }}>
                            <div style={{
                              color: "#F28C72", fontSize: "12px",
                              fontWeight: "bold", marginBottom: "7px"
                            }}>
                              📅 {memory.date} {memory.category ? ` · ${memory.category}` : ""}
                            </div>
                            <h3 style={{ margin: "0 0 8px", color: "#30264A" }}>
                              {memory.title}
                            </h3>
                            <p style={{
                              color: "#756B83", fontSize: "14px", lineHeight: 1.5,
                              margin: "0 0 14px", whiteSpace: "pre-wrap"
                            }}>
                              {memory.description || "A moment worth remembering."}
                            </p>
                            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                            <button onClick={() => onOpenMap(memory.location)} style={{
                              background: "#F0E8FF", color: "#8054D6",
                              border: "none", borderRadius: "10px",
                              padding: "9px 13px", cursor: "pointer", fontWeight: "bold"
                            }}>📍 View on map</button>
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
      <p style={{ textAlign: "center", color: "#9A91A6", fontSize: "13px", marginTop: "35px" }}>
        {filtered.length} of {memories.length} memories
      </p>
    </div>
  );
}


// PINTEREST-STYLE PHOTO GALLERY
function GalleryPage({ memories, onBack, onOpenMemory, onToggleFavorite }) {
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
    <div style={{ minHeight: "100vh", background: "#FFF8F0", color: "#30264A", fontFamily: "Arial, sans-serif", padding: "24px", boxSizing: "border-box" }}>
      <div style={{ maxWidth: "1250px", margin: "0 auto", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
        <button onClick={onBack} style={{ background: "white", border: "none", borderRadius: "12px", padding: "12px 18px", cursor: "pointer", fontWeight: "bold" }}>← Back</button>
        <div style={{ color: "#8054D6", fontWeight: "bold" }}>📍 Memory Map</div>
      </div>

      <header style={{ textAlign: "center", margin: "38px auto 28px" }}>
        <div style={{ fontSize: "42px" }}><img src="/assets/camera-pin.png" alt="" style="width:28px;height:28px;object-fit:contain" /></div>
        <h1 style={{ color: "#8054D6", margin: "10px 0" }}>Your Memory Gallery</h1>
        <p style={{ color: "#756B83", margin: "0 0 20px" }}>A beautiful collection of moments, places, and people.</p>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search memories..." style={{ width: "min(420px, 90%)", padding: "13px 16px", border: "1px solid #E5DCEF", borderRadius: "24px", fontSize: "14px", boxSizing: "border-box" }} />
      </header>

      {photos.length === 0 ? (
        <div style={{ maxWidth: "600px", margin: "30px auto", background: "white", padding: "45px 20px", borderRadius: "20px", textAlign: "center", color: "#756B83" }}>
          <div style={{ fontSize: "42px" }}>🖼️</div>
          <h2 style={{ color: "#8054D6" }}>{memories.length ? "No photos found" : "Your gallery is waiting"}</h2>
          <p>{memories.length ? "Try another search." : "Add photos to your memories and they will appear here."}</p>
        </div>
      ) : (
        <main style={{ maxWidth: "1250px", margin: "0 auto", columns: "4 220px", columnGap: "16px" }}>
          {photos.map(item => (
            <article key={item.key} onClick={() => setSelectedMemory(item.memory)} style={{ breakInside: "avoid", marginBottom: "16px", background: "white", borderRadius: "16px", overflow: "hidden", boxShadow: "0 4px 16px #30264A12", cursor: "pointer" }}>
              <img src={item.photo_url} alt={item.memory.title || "Memory photo"} loading="lazy" style={{ display: "block", width: "100%", height: "auto", maxHeight: "520px", objectFit: "cover" }} />
              <div style={{ padding: "12px 14px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                  <div style={{ fontWeight: "bold", color: "#30264A", marginBottom: "5px" }}>{item.memory.title || "Untitled memory"}</div>
                  <button aria-label="Toggle favorite" onClick={e => { e.stopPropagation(); onToggleFavorite(item.memory, item); }} style={{ border: "none", background: "#FFF0F3", color: item.is_favorite ? "#D6336C" : "#8B8198", borderRadius: "50%", width: "34px", height: "34px", cursor: "pointer", fontSize: "19px", flexShrink: 0 }}>{item.is_favorite ? "♥" : "♡"}</button>
                </div>
                <div style={{ fontSize: "12px", color: "#8B8198" }}>📅 {item.memory.date || "Date not available"}</div>
              </div>
            </article>
          ))}
        </main>
      )}
      <p style={{ textAlign: "center", color: "#9A91A6", fontSize: "13px", margin: "30px 0 5px" }}>{photos.length} photos</p>

      {selectedMemory && (
        <div onClick={() => setSelectedMemory(null)} style={{ position: "fixed", inset: 0, zIndex: 2000, background: "#171020A8", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
          <div onClick={e => e.stopPropagation()} style={{ width: "min(520px, 100%)", maxHeight: "85vh", overflowY: "auto", background: "white", borderRadius: "20px", padding: "24px", boxSizing: "border-box" }}>
            <button onClick={() => setSelectedMemory(null)} style={{ float: "right", border: "none", background: "#F0E8FF", color: "#8054D6", borderRadius: "50%", width: "34px", height: "34px", cursor: "pointer", fontSize: "18px" }}>×</button>
            <h2 style={{ color: "#8054D6", marginTop: "4px" }}>{selectedMemory.title}</h2>
            <p style={{ color: "#8B8198", fontSize: "13px" }}>📅 {selectedMemory.date} · {selectedMemory.category}</p>
            <p style={{ color: "#756B83", lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{selectedMemory.description || "A moment worth remembering."}</p>
            <button onClick={() => onOpenMemory(selectedMemory)} style={{ background: "#8054D6", color: "white", border: "none", borderRadius: "10px", padding: "11px 16px", cursor: "pointer", fontWeight: "bold" }}>📍 View on map</button>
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
    <div style={{ minHeight: "100vh", background: "#FFF8F0", color: "#30264A", fontFamily: "Arial, sans-serif", padding: "24px", boxSizing: "border-box" }}>
      <div style={{ maxWidth: "1250px", margin: "0 auto" }}>
        <button onClick={onBack} style={{ background: "white", border: "none", borderRadius: "12px", padding: "12px 18px", cursor: "pointer", fontWeight: "bold" }}>← Back</button>
        <header style={{ textAlign: "center", margin: "38px auto 30px" }}>
          <div style={{ fontSize: "42px" }}>❤️</div>
          <h1 style={{ color: "#8054D6", margin: "10px 0" }}>Your Favorite Photos</h1>
          <p style={{ color: "#756B83" }}>Only the individual photos you have hearted appear here.</p>
        </header>
        {favoritePhotos.length === 0 ? (
          <div style={{ background: "white", padding: "45px 20px", borderRadius: "20px", textAlign: "center", color: "#756B83" }}>
            <h2 style={{ color: "#8054D6" }}>No favorite photos yet</h2>
            <p>Open Gallery and tap the heart on any individual photo.</p>
          </div>
        ) : (
          <main style={{ columns: "4 220px", columnGap: "16px" }}>
            {favoritePhotos.map(item => (
              <article key={item.key} style={{ breakInside: "avoid", marginBottom: "16px", background: "white", borderRadius: "16px", overflow: "hidden", boxShadow: "0 4px 16px #30264A12" }}>
                <img src={item.photo_url} alt={item.memory.title || "Favorite photo"} loading="lazy" style={{ display: "block", width: "100%", height: "auto", maxHeight: "520px", objectFit: "cover" }} />
                <div style={{ padding: "12px 14px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                    <div style={{ fontWeight: "bold", color: "#30264A" }}>{item.memory.title || "Untitled memory"}</div>
                    <button onClick={() => onToggleFavorite(item.memory, item)} aria-label="Remove photo from favorites" style={{ border: "none", background: "#FFF0F3", color: "#D6336C", borderRadius: "50%", width: "34px", height: "34px", cursor: "pointer", fontSize: "19px", flexShrink: 0 }}>♥</button>
                  </div>
                  <div style={{ fontSize: "12px", color: "#8B8198", marginTop: "5px" }}>📅 {item.memory.date || "Date not available"}</div>
                  <button onClick={() => onOpenMap(item.memory.location)} style={{ marginTop: "10px", background: "#F0E8FF", color: "#8054D6", border: "none", borderRadius: "10px", padding: "8px 12px", cursor: "pointer", fontWeight: "bold" }}>📍 View memory on map</button>
                </div>
              </article>
            ))}
          </main>
        )}
        <p style={{ textAlign: "center", color: "#9A91A6", fontSize: "13px", marginTop: "30px" }}>{favoritePhotos.length} favorite photos</p>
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

    async function loadMemories() {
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

    loadMemories();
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

  // SAVE (ADD OR EDIT). Returns an error message, or null on success.
  async function saveMemory(memory, photoFiles = []) {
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
      if (error) return "Could not update memory: " + error.message;
      savedMemory = data;
    } else {
      const { data, error } = await supabase.from("memories")
        .insert(row).select().single();
      if (error) return "Could not save memory: " + error.message;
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
            if (lookupError) return "Could not find existing person: " + lookupError.message;
            person = existingPerson;
          } else return "Could not save person: " + personError.message;
        } else person = newPerson;
      }
      if (!personIds.includes(person.id)) personIds.push(person.id);
    }
    const { error: unlinkError } = await supabase.from("memory_people").delete().eq("memory_id", savedMemory.id);
    if (unlinkError) return "Could not update people for this memory: " + unlinkError.message;
    if (personIds.length) {
      const { error: linkError } = await supabase.from("memory_people").insert(personIds.map(person_id => ({ memory_id: savedMemory.id, person_id })));
      if (linkError) return "Could not link people to memory: " + linkError.message;
    }
    const { data: refreshedPeople, error: refreshedPeopleError } = await supabase.from("people").select("*").order("name");
    if (refreshedPeopleError) return "Memory saved, but people could not be refreshed: " + refreshedPeopleError.message;
    setPeople(refreshedPeople || []);

    // Preserve a legacy single photo in the new table before appending photos.
    if (memory.id && memory.photo) {
      const { data: oldRows, error } = await supabase
        .from("memory_photos").select("id")
        .eq("memory_id", savedMemory.id).limit(1);
      if (error) return "Could not check existing photos: " + error.message;

      if (!oldRows?.length) {
        const { error: insertError } = await supabase.from("memory_photos").insert({
          memory_id: savedMemory.id,
          photo_url: memory.photo,
          storage_path: null,
          sort_order: 0
        });
        if (insertError) return "Could not preserve the original photo: " + insertError.message;
      }
    }

    const photoRowsToInsert = [];
    for (const [index, file] of photoFiles.entries()) {
      const extension = file.name.includes(".") ? file.name.split(".").pop().toLowerCase() : "jpg";
      const path = `${userId}/${crypto.randomUUID()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("memory-photos").upload(path, file);
      if (uploadError) return "Photo upload failed: " + uploadError.message;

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
      if (error) return "Photos uploaded, but their records could not be saved: " + error.message;

      if (!savedMemory.photo_url) {
        const { error: updateError } = await supabase.from("memories")
          .update({ photo_url: photoRowsToInsert[0].photo_url })
          .eq("id", savedMemory.id);
        if (updateError) return "Photos saved, but the main photo could not be updated: " + updateError.message;
        savedMemory.photo_url = photoRowsToInsert[0].photo_url;
      }
    }

    const { data: allPhotos, error: photoLoadError } = await supabase
      .from("memory_photos").select("*").eq("memory_id", savedMemory.id)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });
    if (photoLoadError) return "Memory saved, but photos could not be reloaded: " + photoLoadError.message;

    const appMemory = {
      ...rowToMemory(savedMemory),
      people: (refreshedPeople || []).filter(person => personIds.includes(person.id)),
      photos: allPhotos?.length ? allPhotos :
        (savedMemory.photo_url ? [{ photo_url: savedMemory.photo_url, storage_path: null }] : [])
    };

    if (memory.id) {
      setMemories(previous => previous.map(item => item.id === memory.id ? appMemory : item));
    } else {
      setMemories(previous => [...previous, appMemory]);
    }

    cancelAdding();
    return null;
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

  async function deleteMemory(id) {
    if (!window.confirm("Delete this memory? This can't be undone.")) return;

    const { error } = await supabase.from("memories").delete().eq("id", id);

    if (error) {
      alert("Could not delete memory: " + error.message);
      return;
    }

    setMemories(previous => previous.filter(m => m.id !== id));
  }

  async function logout() {
    await supabase.auth.signOut();
    cancelAdding();
    setCurrentPage("home");
  }

  function selectMemoryLocation(location) {
    setSelectedLocation(location);
    setShowMemoryForm(true);
  }

  // WAIT FOR LOGIN CHECK
  if (authLoading) {
    return (
      <div style={{ padding: "40px", fontFamily: "Arial, sans-serif" }}>
        Loading...
      </div>
    );
  }

  // MAP AND TIMELINE REQUIRE LOGIN
  if ((currentPage === "map" || currentPage === "timeline" || currentPage === "gallery" || currentPage === "favorites" || currentPage === "tags" || currentPage === "people") && !session) {
    return <AuthPage onBack={() => setCurrentPage("home")} />;
  }

  // CUSTOM TAGS PAGE
  if (currentPage === "tags") {
    return (
      <div style={{ minHeight: "100vh", background: "#FFF8F0", padding: "35px 6%", fontFamily: "Arial, sans-serif", color: "#30264A" }}>
        <button onClick={() => setCurrentPage("map")} style={{ border: 0, background: "#F0E8FF", color: "#8054D6", padding: "11px 17px", borderRadius: 20, cursor: "pointer" }}>← Back to Map</button>
        <h1 style={{ color: "#8054D6" }}>🏷️ Your Custom Tags</h1>
        <p>Create labels for your memories. Each memory can have one tag.</p>
        <form onSubmit={createTag} style={{ display: "flex", gap: 10, flexWrap: "wrap", background: "white", padding: 18, borderRadius: 16, maxWidth: 650 }}>
          <input value={tagName} onChange={e => setTagName(e.target.value)} placeholder="Tag name (e.g. Adventure)" maxLength={30} required style={{ flex: 1, minWidth: 180, padding: 12, border: "1px solid #ddd", borderRadius: 9 }} />
          <input type="color" value={tagColor} onChange={e => setTagColor(e.target.value)} title="Choose tag color" style={{ width: 55, height: 44, border: 0, background: "transparent" }} />
          <button type="submit" style={{ background: "#8054D6", color: "white", border: 0, borderRadius: 9, padding: "12px 18px", cursor: "pointer" }}>＋ Create Tag</button>
        </form>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(190px,1fr))", gap: 14, marginTop: 25, maxWidth: 850 }}>
          {tags.map(tag => <div key={tag.id} style={{ background: "white", padding: 17, borderRadius: 14, display: "flex", alignItems: "center", gap: 10 }}><span style={{ width: 18, height: 18, borderRadius: "50%", background: tag.color, flexShrink: 0 }} /><strong style={{ flex: 1 }}>{tag.name}</strong><button onClick={() => deleteTag(tag)} title="Delete tag" style={{ border: 0, background: "#FFF0F0", color: "#C44", borderRadius: 8, padding: 7, cursor: "pointer" }}>🗑️</button></div>)}
        </div>
        {!tags.length && <p style={{ color: "#81788D", marginTop: 25 }}>No custom tags yet. Create your first one above.</p>}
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
      <GalleryPage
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
      <TimelinePage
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
      <div style={{
        position: "fixed",
        inset: 0,
        width: "100%",
        height: "100vh"
      }}>

        <MapContainer
          center={mapCenter}
          zoom={5}
          style={{ height: "100%", width: "100%" }}
        >

          <EnglishMapLayer />

          <PlaceSearch />

          <MapClickHandler
            addMode={addMode}
            onLocationSelect={selectMemoryLocation}
          />

          {/* TAG FILTER AND MAP LEGEND */}
          <div style={{
            position: "absolute",
            right: "15px",
            top: "75px",
            zIndex: 1000,
            width: "min(230px, 45vw)",
            maxHeight: "55vh",
            overflowY: "auto",
            background: "white",
            padding: "14px",
            borderRadius: "14px",
            boxShadow: "0 3px 14px #0003",
            fontFamily: "Arial, sans-serif"
          }}>
            <strong style={{ display: "block", marginBottom: "10px", color: "#30264A" }}>Filter map</strong>
            <select
              value={selectedTagFilter}
              onChange={e => setSelectedTagFilter(e.target.value)}
              style={{ width: "100%", padding: "9px", border: "1px solid #ddd", borderRadius: "8px", marginBottom: "12px" }}
            >
              <option value="all">All memories</option>
              <option value="untagged">Untagged</option>
              {tags.map(tag => <option key={tag.id} value={tag.id}>{tag.name}</option>)}
            </select>
            <strong style={{ display: "block", fontSize: "13px", marginBottom: "8px", color: "#514765" }}>Map legend</strong>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "7px", fontSize: "13px" }}>
              <span style={{ width: 13, height: 13, borderRadius: "50%", background: "#A7A0B2" }} />
              Untagged
            </div>
            {tags.map(tag => (
              <div key={tag.id} style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "7px", fontSize: "13px" }}>
                <span style={{ width: 13, height: 13, borderRadius: "50%", background: tag.color }} />
                {tag.name}
              </div>
            ))}
            <div style={{ fontSize: "11px", color: "#81788D", marginTop: "8px" }}>
              Showing {memories.filter(memory => selectedTagFilter === "all" || (selectedTagFilter === "untagged" ? !memory.tag_id : memory.tag_id === selectedTagFilter)).length} memories
            </div>
          </div>

          {memories.filter(memory => selectedTagFilter === "all" || (selectedTagFilter === "untagged" ? !memory.tag_id : memory.tag_id === selectedTagFilter)).map(memory => (
            <Marker
              key={memory.id}
              position={[
                memory.location.lat,
                memory.location.lng
              ]}
              icon={makeCameraIcon(tags.find(tag => tag.id === memory.tag_id)?.color || "#A7A0B2")}
            >
              <Popup>
                <div style={{ minWidth: "160px" }}>
                  <strong>{memory.title}</strong>

                  {(memory.photos?.[0]?.photo_url || memory.photo) && (
                    <img
                      src={memory.photos?.[0]?.photo_url || memory.photo}
                      alt={memory.title}
                      style={{
                        width: "100%",
                        marginTop: "8px",
                        borderRadius: "8px"
                      }}
                    />
                  )}

                  <p>{memory.description}</p>
                  <p>📅 {memory.date}</p>
                  <p>🏷️ {tags.find(tag => tag.id === memory.tag_id)?.name || "Untagged"}</p>

                  <div style={{ display: "flex", gap: "8px", marginTop: "8px", flexWrap: "wrap" }}>
                    <button
                      onClick={() => setEditingMemory(memory)}
                      style={{
                        flex: 1,
                        background: "#8054D6",
                        color: "white",
                        border: "none",
                        borderRadius: "8px",
                        padding: "8px",
                        cursor: "pointer"
                      }}
                    >
                      ✏️ Edit
                    </button>
                    <button
                      onClick={() => deleteMemory(memory.id)}
                      style={{
                        flex: 1,
                        background: "#D9534F",
                        color: "white",
                        border: "none",
                        borderRadius: "8px",
                        padding: "8px",
                        cursor: "pointer"
                      }}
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
        <div style={{
          position: "absolute",
          top: "15px",
          left: "15px",
          right: "15px",
          zIndex: 1000,
          display: "flex",
          justifyContent: "space-between",
          pointerEvents: "none"
        }}>

          <button
            onClick={() => {
              cancelAdding();
              setCurrentPage("home");
            }}
            style={{
              pointerEvents: "auto",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              background: "#FFFEFA",
              color: "#28233A",
              border: "1px solid #E9E2D8",
              borderRadius: "14px",
              padding: "14px 20px",
              minHeight: "54px",
              fontSize: "15px",
              fontWeight: "700",
              lineHeight: 1,
              cursor: "pointer",
              boxShadow: "0 3px 12px rgba(40, 35, 58, 0.14)"
            }}
          >
            ← Back
          </button>

          <div style={{ display: "flex", gap: "10px" }}>
            <button onClick={() => setCurrentPage("people")} style={{ pointerEvents: "auto", background: "#E9F7F3", border: "none", borderRadius: "14px", padding: "14px 20px", color: "#23866D", fontWeight: "bold", cursor: "pointer", boxShadow: "0 3px 12px #0002" }}>👥 People</button>
            <button onClick={() => setCurrentPage("tags")} style={{ pointerEvents: "auto", background: "#F0E8FF", border: "none", borderRadius: "14px", padding: "14px 20px", color: "#8054D6", fontWeight: "bold", cursor: "pointer", boxShadow: "0 3px 12px #0002" }}>🏷️ Tags</button>
            <button
              onClick={() => setCurrentPage("favorites")}
              style={{ pointerEvents: "auto", background: "#FFF0F3", border: "none", borderRadius: "14px", padding: "14px 20px", color: "#D6336C", fontWeight: "bold", cursor: "pointer", boxShadow: "0 3px 12px #0002" }}
            >
              ❤️ Favorites
            </button>
            <button
              onClick={() => setCurrentPage("timeline")}
              style={{
                pointerEvents: "auto",
                background: "white",
                border: "none",
                borderRadius: "14px",
                padding: "14px 20px",
                color: "#8054D6",
                fontWeight: "bold",
                cursor: "pointer",
                boxShadow: "0 3px 12px #0002"
              }}
            >
              🕰️ Timeline
            </button>

            <div style={{
              pointerEvents: "auto",
              background: "white",
              padding: "14px 22px",
              borderRadius: "14px",
              color: "#8054D6",
              fontWeight: "bold",
              boxShadow: "0 3px 12px #0002"
            }}>
              📍 Memory Map
            </div>

            <button
              onClick={logout}
              style={{
                pointerEvents: "auto",
                background: "white",
                border: "none",
                borderRadius: "14px",
                padding: "14px 20px",
                fontWeight: "bold",
                color: "#D9534F",
                cursor: "pointer",
                boxShadow: "0 3px 12px #0002"
              }}
            >
              Log out
            </button>
          </div>

        </div>

        {/* SIDE ADD MEMORY BUTTON */}
        <button
          onClick={() => {
            setSelectedLocation(null);
            setShowMemoryForm(false);
            setAddMode(!addMode);
          }}
          style={{
            position: "absolute",
            right: "22px",
            top: "50%",
            transform: "translateY(-50%)",
            zIndex: 1500,
            background: addMode ? "#F28C72" : "#8054D6",
            color: "white",
            border: "none",
            borderRadius: "18px",
            padding: "17px 20px",
            fontSize: "15px",
            fontWeight: "bold",
            cursor: "pointer",
            boxShadow: "0 4px 15px #0003"
          }}
        >
          {addMode ? "✕ Cancel" : "＋ Add Memory"}
        </button>

        {/* BOTTOM INSTRUCTIONS */}
        <div style={{
          position: "absolute",
          bottom: "20px",
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: 1000,
          background: "white",
          padding: "15px 22px",
          borderRadius: "16px",
          width: "min(340px, 85vw)",
          textAlign: "center",
          boxShadow: "0 3px 15px #0002"
        }}>

          {addMode ? (
            <>
              <strong>📍 Choose a memory location</strong>
              <p style={{
                fontSize: "13px",
                color: "#777",
                marginBottom: 0
              }}>
                Click anywhere on the map to continue.
              </p>
            </>
          ) : (
            <>
              <strong>Explore your memories 🌍</strong>
              <p style={{
                fontSize: "13px",
                color: "#777",
                marginBottom: 0
              }}>
                Browse freely. Click Add Memory to save a moment, or open a marker to edit or delete it.
              </p>
            </>
          )}

          {loadError && (
            <p style={{ fontSize: "12px", color: "#D9534F", marginBottom: 0 }}>
              {loadError}
            </p>
          )}

          <p style={{
            fontSize: "12px",
            color: "#888",
            marginBottom: 0
          }}>
            {memories.length} memories saved
          </p>

        </div>

        {/* ADD MEMORY FORM */}
        {showMemoryForm && selectedLocation && (
          <MemoryForm
            location={selectedLocation}
            onSave={saveMemory}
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
            onSave={saveMemory}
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
    <div style={{
      minHeight: "100vh",
      background: "#FFF8F0",
      fontFamily: "Arial, sans-serif",
      color: "#30264A"
    }}>

      <nav style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "20px 7%",
        background: "white",
        flexWrap: "wrap",
        gap: "15px"
      }}>

        <h2 style={{ color: "#8054D6" }}>
          📍 Memory Map
        </h2>

        <div>
          <span style={{ marginRight: "20px" }}>Home</span>
          <button
            onClick={() => setCurrentPage("timeline")}
            style={{
              background: "transparent", border: "none", color: "#8054D6",
              fontWeight: "bold", cursor: "pointer", fontSize: "14px",
              marginRight: "20px"
            }}
          >
            Timeline
          </button>
          <button onClick={() => setCurrentPage("people")} style={{ background: "transparent", border: "none", color: "#23866D", fontWeight: "bold", cursor: "pointer", fontSize: "14px", marginRight: "20px" }}>People</button>
          <button onClick={() => setCurrentPage("tags")} style={{ background: "transparent", border: "none", color: "#8054D6", fontWeight: "bold", cursor: "pointer", fontSize: "14px", marginRight: "20px" }}>Tags</button>
          <button
            onClick={() => setCurrentPage("gallery")}
            style={{ background: "transparent", border: "none", color: "#8054D6", fontWeight: "bold", cursor: "pointer", fontSize: "14px", marginRight: "20px" }}
          >
            Gallery
          </button>
          <button onClick={() => setCurrentPage("favorites")} style={{ background: "transparent", border: "none", color: "#D6336C", fontWeight: "bold", cursor: "pointer", fontSize: "14px", marginRight: "20px" }}>Favorites</button>
          <span>About</span>
        </div>

        <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
          {session && (
            <button
              onClick={logout}
              style={{
                background: "white",
                color: "#D9534F",
                border: "1px solid #D9534F",
                padding: "12px 18px",
                borderRadius: "25px",
                cursor: "pointer",
                fontWeight: "bold"
              }}
            >
              Log out
            </button>
          )}

          <button
            onClick={() => setCurrentPage("timeline")}
            style={{
              background: "#F0E8FF",
              color: "#8054D6",
              border: "none",
              padding: "13px 18px",
              borderRadius: "25px",
              cursor: "pointer",
              fontWeight: "bold"
            }}
          >
            🕰️ Timeline
          </button>

          <button
            onClick={() => setCurrentPage("gallery")}
            style={{ background: "#FFF0E9", color: "#D8795F", border: "none", padding: "13px 18px", borderRadius: "25px", cursor: "pointer", fontWeight: "bold" }}
          >
            📸 Gallery
          </button>

          <button onClick={() => setCurrentPage("favorites")} style={{ background: "#FFF0F3", color: "#D6336C", border: "none", padding: "13px 18px", borderRadius: "25px", cursor: "pointer", fontWeight: "bold" }}>❤️ Favorites</button>

          <button
            onClick={() => setCurrentPage("map")}
            style={{
              background: "#8054D6",
              color: "white",
              border: "none",
              padding: "13px 22px",
              borderRadius: "25px",
              cursor: "pointer",
              fontWeight: "bold"
            }}
          >
            🗺️ Open Memory Map
          </button>
        </div>

      </nav>

      <section style={{
        textAlign: "center",
        padding: "90px 20px"
      }}>

        <h1 style={{ fontSize: "48px" }}>
          Every Place Has a{" "}
          <span style={{ color: "#8054D6" }}>
            Story.
          </span>
        </h1>

        <p style={{
          fontSize: "18px",
          color: "#756B83"
        }}>
          Your memories deserve a place on the map.
        </p>

        <button
          onClick={() => setCurrentPage("map")}
          style={{
            background: "#F28C72",
            color: "white",
            border: "none",
            padding: "16px 28px",
            borderRadius: "25px",
            fontSize: "16px",
            marginTop: "20px",
            cursor: "pointer"
          }}
        >
          Explore My Memories →
        </button>

      </section>

      <section style={{
        display: "flex",
        justifyContent: "center",
        gap: "25px",
        flexWrap: "wrap",
        padding: "20px"
      }}>

        {[
          ["EXPLORE"],
          ["CAPTURE"],
          ["RELIVE"]
        ].map((item, index) => (
          <div key={index} style={{
            background: ["#e3f11e", "#3ec71c", "#cc4848"][index],
            padding: "30px",
            borderRadius: "20px",
            width: "230px"
          }}>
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
