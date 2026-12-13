import { useState } from "react";
import AppIcon from "../components/AppIcon";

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
      <div className="mm-timeline-page" >
        <button className="mm-timeline-back-button" onClick={onBack} >← Back</button>
      </div>

      <header className="mm-timeline-page-header" >
        {/* <div className="mm-timeline-heading-icon" ><AppIcon name="clock" alt="Timeline" /></div> */}
        <h1 className="mm-timeline-page-heading" >Your Memory Timeline</h1>
        <p className="mm-timeline-page-subtitle" >
          Every memory has a date. Revisit your story, one moment at a time.
        </p>
      </header>

      <div className="mm-timeline-filter-toolbar" >
        <input className="mm-timeline-search-input"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search memories..."
          
        />
        <select className="mm-timeline-category-filter"
          value={category}
          onChange={e => setCategory(e.target.value)}
          
        >
          {categories.map(item => <option key={item}>{item}</option>)}
        </select>
      </div>

      <main className="mm-timeline-content" >
        {filtered.length === 0 ? (
          <div className="mm-timeline-empty-state" >
            <div className="mm-timeline-empty-state-icon" ><AppIcon name="camera" alt="Camera" /></div>
            <h2 className="mm-timeline-empty-state-heading" >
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
              <section className="mm-timeline-year-section" key={year} >
                <h2 className="mm-timeline-year-heading" >{year}</h2>

                {Object.entries(months).map(([month, monthMemories]) => (
                  <div className="mm-timeline-month-section" key={month} >
                    <h3 className="mm-timeline-month-heading" >{month}</h3>
                    <div className="mm-timeline-memory-list" >
                      {monthMemories.map(memory => (
                        <article className="mm-timeline-memory-card" key={memory.id} style={{ "--memory-grid-columns": (memory.photos?.length || memory.photo) ? "minmax(110px, 190px) 1fr" : "1fr" }}>
                          {(memory.photos?.[0]?.photo_url || memory.photo) && (
                            <img className="mm-timeline-memory-thumbnail" src={memory.photos?.[0]?.photo_url || memory.photo} alt={memory.title} />
                          )}
                          <div className="mm-timeline-memory-details" >
                            <div className="mm-timeline-memory-metadata" >
                              <AppIcon name="calendar" alt="Date" /> {memory.date} {memory.category ? ` · ${memory.category}` : ""}
                            </div>
                            <h3 className="mm-timeline-memory-title" >
                              {memory.title}
                            </h3>
                            <p className="mm-timeline-memory-description" >
                              {memory.description || "A moment worth remembering."}
                            </p>
                            <div className="mm-timeline-memory-actions" >
                            <button className="mm-timeline-view-on-map-button" onClick={() => onOpenMap(memory.location)} ><AppIcon name="pin" alt="Location" /> View on map</button>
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
      <p className="mm-timeline-no-results-message" >
        {filtered.length} of {memories.length} memories
      </p>
    </div>
  );
}


export default TimelineView;
