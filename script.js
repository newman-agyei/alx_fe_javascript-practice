// ══════════════════════════════════════════════════════════════
//  Dynamic Quote Generator — script.js
//  Task 3: Dynamic Content Filtering + Web Storage Persistence
// ══════════════════════════════════════════════════════════════

// ── Storage Keys ──────────────────────────────────────────────
const STORAGE_KEY          = "dqg_quotes";          // localStorage  — quote array
const FILTER_KEY           = "dqg_activeFilter";    // localStorage  — last selected filter  ← NEW
const SESSION_LAST_KEY     = "dqg_lastQuote";       // sessionStorage — last viewed quote
const SESSION_CATEGORY_KEY = "dqg_lastCategory";    // sessionStorage — category at time of view

// ── Seed Quotes ───────────────────────────────────────────────
const DEFAULT_QUOTES = [
  { text: "The only way to do great work is to love what you do.", category: "Inspiration",  author: "Steve Jobs" },
  { text: "In the middle of every difficulty lies opportunity.",   category: "Inspiration",  author: "Albert Einstein" },
  { text: "It does not matter how slowly you go as long as you do not stop.", category: "Perseverance", author: "Confucius" },
  { text: "Our greatest glory is not in never falling, but in rising every time we fall.", category: "Perseverance", author: "Confucius" },
  { text: "The science of today is the technology of tomorrow.",   category: "Science",      author: "Edward Teller" },
  { text: "Somewhere, something incredible is waiting to be known.", category: "Science",   author: "Carl Sagan" },
  { text: "An unexamined life is not worth living.",               category: "Philosophy",   author: "Socrates" },
  { text: "To be is to do.",                                       category: "Philosophy",   author: "Immanuel Kant" },
  { text: "Creativity is intelligence having fun.",                category: "Creativity",   author: "Albert Einstein" },
  { text: "Every artist was first an amateur.",                    category: "Creativity",   author: "Ralph Waldo Emerson" },
];

// ── Runtime State ─────────────────────────────────────────────
let quotes         = [];          // live quote array (loaded from localStorage)
let activeCategory = "All";       // currently selected filter
let lastShownIndex = -1;          // prevents showing the same card twice in a row


// ══════════════════════════════════════════════════════════════
//  SECTION 1 — LOCAL STORAGE  (quotes + filter preference)
// ══════════════════════════════════════════════════════════════

/**
 * saveQuotes()
 * Write the full quotes array to localStorage as JSON.
 * Called after every mutation (add, import, reset, delete).
 */
function saveQuotes() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(quotes));
  } catch (e) {
    console.warn("localStorage write failed:", e);
    showToast("Warning: could not persist to local storage.");
  }
}

/**
 * loadQuotes()
 * Read quotes from localStorage.
 * Falls back to DEFAULT_QUOTES on first visit or data corruption
 * and immediately saves the defaults so the next load succeeds.
 */
function loadQuotes() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        quotes = parsed;
        return;
      }
    }
  } catch (e) {
    console.warn("Failed to parse stored quotes:", e);
  }
  quotes = [...DEFAULT_QUOTES];
  saveQuotes();
}

/**
 * saveFilterPreference(category)
 * Persist the user's last chosen filter so it survives
 * a full browser-close/reopen cycle (localStorage, not session).
 */
function saveFilterPreference(category) {
  try {
    localStorage.setItem(FILTER_KEY, category);
  } catch (e) {
    console.warn("Could not save filter preference:", e);
  }
}

/**
 * loadFilterPreference()
 * Return the last-saved filter, or "All" if none exists.
 * Validates that the stored category still exists in the
 * current quotes array to handle stale data gracefully.
 */
function loadFilterPreference() {
  try {
    const saved = localStorage.getItem(FILTER_KEY);
    if (saved) {
      // "All" is always valid; named categories need a matching quote
      if (saved === "All" || quotes.some(q => q.category === saved)) {
        return saved;
      }
    }
  } catch (e) {
    console.warn("Could not read filter preference:", e);
  }
  return "All";
}


// ══════════════════════════════════════════════════════════════
//  SECTION 2 — SESSION STORAGE  (last-viewed quote in this tab)
// ══════════════════════════════════════════════════════════════

function saveSessionState(quote) {
  try {
    sessionStorage.setItem(SESSION_LAST_KEY,     JSON.stringify(quote));
    sessionStorage.setItem(SESSION_CATEGORY_KEY, activeCategory);
  } catch (e) {
    console.warn("sessionStorage write failed:", e);
  }
}

/**
 * restoreSessionState()
 * If this tab was refreshed mid-session, put the last quote
 * back on screen with a "restored" badge.
 * Returns true when a quote is successfully restored.
 */
function restoreSessionState() {
  try {
    const raw = sessionStorage.getItem(SESSION_LAST_KEY);
    const cat = sessionStorage.getItem(SESSION_CATEGORY_KEY);
    if (raw && cat) {
      const quote = JSON.parse(raw);
      activeCategory = cat;
      renderQuoteCard(quote, true);
      return true;
    }
  } catch (e) {
    console.warn("sessionStorage read failed:", e);
  }
  return false;
}


// ══════════════════════════════════════════════════════════════
//  SECTION 3 — CATEGORY HELPERS
// ══════════════════════════════════════════════════════════════

/** Returns ["All", ...uniqueCategories] derived from quotes[]. */
function getCategories() {
  return ["All", ...new Set(quotes.map(q => q.category))];
}

/** Returns the subset of quotes matching activeCategory. */
function getFilteredQuotes() {
  return activeCategory === "All"
    ? quotes
    : quotes.filter(q => q.category === activeCategory);
}


// ══════════════════════════════════════════════════════════════
//  SECTION 4 — populateCategories()  ← TASK 3 SPEC FUNCTION
//
//  Rebuilds BOTH the <select> dropdown AND the pill buttons
//  from the live quotes array. Preserves the currently active
//  selection in both controls.
// ══════════════════════════════════════════════════════════════

function populateCategories() {
  const categories = getCategories();

  // ── 4a. Rebuild <select> dropdown (spec element) ──────────
  const select = document.getElementById("categoryFilter");
  const previousValue = select.value;   // preserve selection across re-renders

  // Remove all options except the placeholder, then re-populate
  select.innerHTML = '<option value="all">All Categories</option>';

  categories.forEach(cat => {
    if (cat === "All") return;  // already added as placeholder above
    const option   = document.createElement("option");
    option.value   = cat;
    option.textContent = cat;
    if (cat === activeCategory) option.selected = true;
    select.appendChild(option);
  });

  // If the active filter is "All", reset the dropdown to the placeholder
  if (activeCategory === "All") select.value = "all";

  // ── 4b. Rebuild pill buttons ──────────────────────────────
  const pillContainer = document.getElementById("pillButtons");
  pillContainer.innerHTML = "";

  categories.forEach(cat => {
    const btn       = document.createElement("button");
    btn.className   = "cat-btn" + (cat === activeCategory ? " active" : "");
    btn.textContent = cat;
    btn.dataset.cat = cat;

    btn.addEventListener("click", () => {
      // Clicking a pill syncs the dropdown and runs filterQuotes
      const selectEl = document.getElementById("categoryFilter");
      selectEl.value = cat === "All" ? "all" : cat;
      activeCategory = cat;
      filterQuotes(/* fromPill = */ true);
    });

    pillContainer.appendChild(btn);
  });
}


// ══════════════════════════════════════════════════════════════
//  SECTION 5 — filterQuotes()  ← TASK 3 SPEC FUNCTION
//
//  Called by:
//    • <select onchange="filterQuotes()">
//    • pill button click (via populateCategories handler)
//    • init() when restoring a saved filter
//
//  Reads the <select> value, sets activeCategory, persists
//  the preference, re-syncs pill active states, refreshes
//  the quote count, scrollable list, category chips, and
//  triggers a new random quote for the chosen category.
// ══════════════════════════════════════════════════════════════

function filterQuotes(fromPill = false) {
  // Read selected value from the dropdown (unless called from a pill,
  // in which case activeCategory was already set by the pill handler)
  if (!fromPill) {
    const select   = document.getElementById("categoryFilter");
    activeCategory = select.value === "all" ? "All" : select.value;
  }

  // Persist the user's filter choice to localStorage
  saveFilterPreference(activeCategory);

  // Keep pill buttons and dropdown in sync
  syncFilterControls();

  // Refresh dynamic UI sections
  updateQuoteCount();
  renderQuoteList();
  renderCategoryChips();

  // Show a random quote from the now-filtered set
  showRandomQuote();
}

/**
 * syncFilterControls()
 * Makes pill button active states and <select> value match
 * the current activeCategory without fully re-rendering.
 */
function syncFilterControls() {
  // Sync pills
  document.querySelectorAll(".cat-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.cat === activeCategory);
  });

  // Sync dropdown
  const select = document.getElementById("categoryFilter");
  select.value = activeCategory === "All" ? "all" : activeCategory;
}


// ══════════════════════════════════════════════════════════════
//  SECTION 6 — QUOTE COUNT
// ══════════════════════════════════════════════════════════════

function updateQuoteCount() {
  const filtered = getFilteredQuotes();
  const label    = activeCategory === "All" ? "all categories" : `"${activeCategory}"`;
  document.getElementById("quoteCount").textContent =
    `${filtered.length} quote${filtered.length !== 1 ? "s" : ""} in ${label}  ·  ${quotes.length} total`;
}


// ══════════════════════════════════════════════════════════════
//  SECTION 7 — RENDER QUOTE CARD  (random quote display)
// ══════════════════════════════════════════════════════════════

function renderQuoteCard(quote, isRestored = false) {
  const display = document.getElementById("quoteDisplay");

  const card     = document.createElement("div");
  card.className = "quote-card";

  const textEl   = document.createElement("p");
  textEl.className = "quote-text";
  textEl.textContent = quote.text;

  const meta     = document.createElement("div");
  meta.className = "quote-meta";

  const authorEl = document.createElement("span");
  authorEl.textContent = quote.author || "Unknown";

  const tag      = document.createElement("span");
  tag.className  = "quote-category-tag";
  tag.textContent = quote.category;

  meta.appendChild(authorEl);
  meta.appendChild(tag);
  card.appendChild(textEl);
  card.appendChild(meta);

  if (isRestored) {
    const badge       = document.createElement("div");
    badge.className   = "session-badge";
    badge.textContent = "↩ Restored from this session";
    card.appendChild(badge);
  }

  display.innerHTML = "";
  display.appendChild(card);
}


// ══════════════════════════════════════════════════════════════
//  SECTION 8 — SHOW RANDOM QUOTE
// ══════════════════════════════════════════════════════════════

function showRandomQuote() {
  const filtered = getFilteredQuotes();
  const display  = document.getElementById("quoteDisplay");

  if (filtered.length === 0) {
    display.innerHTML = `<div class="quote-placeholder">No quotes found for this category.</div>`;
    return;
  }

  let index;
  if (filtered.length === 1) {
    index = 0;
  } else {
    do { index = Math.floor(Math.random() * filtered.length); }
    while (index === lastShownIndex);
  }
  lastShownIndex = index;

  const quote = filtered[index];
  renderQuoteCard(quote);
  saveSessionState(quote);
}


// ══════════════════════════════════════════════════════════════
//  SECTION 9 — FILTERED QUOTE LIST  (Browse panel)
//  Renders a scrollable list of all quotes matching the
//  current filter, with individual delete buttons.
// ══════════════════════════════════════════════════════════════

function renderQuoteList() {
  const filtered  = getFilteredQuotes();
  const list      = document.getElementById("quoteList");
  const countEl   = document.getElementById("listCount");

  countEl.textContent =
    `${filtered.length} quote${filtered.length !== 1 ? "s" : ""}` +
    (activeCategory !== "All" ? ` in "${activeCategory}"` : "");

  list.innerHTML = "";

  if (filtered.length === 0) {
    const empty = document.createElement("li");
    empty.className = "ql-empty";
    empty.textContent = "No quotes match this filter.";
    list.appendChild(empty);
    return;
  }

  filtered.forEach((quote, filteredIndex) => {
    // Map filtered index back to the global quotes[] index for deletion
    const globalIndex = quotes.indexOf(quote);

    const li     = document.createElement("li");
    li.className = "ql-item";

    const body   = document.createElement("div");
    body.className = "ql-body";

    const text   = document.createElement("p");
    text.className = "ql-text";
    text.textContent = quote.text;

    const author = document.createElement("p");
    author.className = "ql-author";
    author.textContent = (quote.author || "Unknown") + " · " + quote.category;

    body.appendChild(text);
    body.appendChild(author);

    const tag    = document.createElement("span");
    tag.className = "ql-tag";
    tag.textContent = quote.category;

    const del    = document.createElement("button");
    del.className = "ql-delete";
    del.title    = "Delete this quote";
    del.textContent = "✕";
    del.addEventListener("click", () => deleteQuote(globalIndex));

    li.appendChild(body);
    li.appendChild(tag);
    li.appendChild(del);
    list.appendChild(li);
  });
}

/**
 * deleteQuote(globalIndex)
 * Removes a quote by its index in the global quotes[] array,
 * persists the change, and refreshes all dynamic UI sections.
 */
function deleteQuote(globalIndex) {
  if (globalIndex < 0 || globalIndex >= quotes.length) return;
  const removed = quotes.splice(globalIndex, 1)[0];
  saveQuotes();

  // If the deleted quote's category no longer exists, reset filter to All
  const catStillExists = quotes.some(q => q.category === activeCategory);
  if (!catStillExists) {
    activeCategory = "All";
    saveFilterPreference("All");
  }

  // Re-render everything
  populateCategories();
  syncFilterControls();
  updateQuoteCount();
  renderQuoteList();
  renderCategoryChips();

  // Clear the card if it was showing the deleted quote (simple heuristic:
  // just show a new random quote from the current filter)
  showRandomQuote();

  showToast(`Deleted: "${removed.text.slice(0, 40)}…"`);
}


// ══════════════════════════════════════════════════════════════
//  SECTION 10 — CATEGORY CHIPS  (Overview panel)
//  Shows each category with a quote count and a quick-filter
//  button, updated whenever quotes or the filter change.
// ══════════════════════════════════════════════════════════════

function renderCategoryChips() {
  const container = document.getElementById("categoryChips");
  container.innerHTML = "";

  const categories = getCategories().filter(c => c !== "All");

  if (categories.length === 0) {
    container.textContent = "No categories yet.";
    return;
  }

  categories.forEach(cat => {
    const count = quotes.filter(q => q.category === cat).length;

    const chip       = document.createElement("div");
    chip.className   = "cat-chip";

    const name       = document.createElement("span");
    name.textContent = cat;

    const countEl    = document.createElement("span");
    countEl.className = "chip-count";
    countEl.textContent = `(${count})`;

    const filterBtn  = document.createElement("button");
    filterBtn.className = "chip-filter";
    filterBtn.textContent = "Filter";
    filterBtn.addEventListener("click", () => {
      const select   = document.getElementById("categoryFilter");
      select.value   = cat;
      activeCategory = cat;
      filterQuotes(true);
      // Scroll to top of page so user sees the result
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    chip.appendChild(name);
    chip.appendChild(countEl);
    chip.appendChild(filterBtn);
    container.appendChild(chip);
  });
}


// ══════════════════════════════════════════════════════════════
//  SECTION 11 — ADD QUOTE
//  Also calls populateCategories() if a new category appears,
//  satisfying the Step 3 requirement.
// ══════════════════════════════════════════════════════════════

function createAddQuoteForm(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = "";

  const fields = [
    { id: "newQuoteText",     placeholder: "Enter a new quote",       type: "text" },
    { id: "newQuoteCategory", placeholder: "Category (e.g. Science)", type: "text" },
    { id: "newQuoteAuthor",   placeholder: "Author (optional)",        type: "text" },
  ];

  fields.forEach(f => {
    const input       = document.createElement("input");
    input.type        = f.type;
    input.id          = f.id;
    input.placeholder = f.placeholder;
    container.appendChild(input);
  });

  const btn       = document.createElement("button");
  btn.className   = "add-btn";
  btn.textContent = "+ Add Quote";
  btn.onclick     = addQuote;
  container.appendChild(btn);
}

function addQuote() {
  const textInput   = document.getElementById("newQuoteText");
  const catInput    = document.getElementById("newQuoteCategory");
  const authorInput = document.getElementById("newQuoteAuthor");

  const text     = textInput.value.trim();
  const category = catInput.value.trim();
  const author   = authorInput ? authorInput.value.trim() : "";

  if (!text)     { showToast("Please enter a quote."); textInput.focus(); return; }
  if (!category) { showToast("Please enter a category."); catInput.focus(); return; }

  const isNewCategory = !quotes.some(q => q.category === category);

  const newQuote = { text, category, author: author || null };
  quotes.push(newQuote);
  saveQuotes();

  textInput.value  = "";
  catInput.value   = "";
  if (authorInput) authorInput.value = "";

  // Switch filter to the newly added quote's category
  activeCategory = category;
  saveFilterPreference(category);
  lastShownIndex = -1;

  // ── Step 3 requirement: update dropdown if new category appeared ──
  populateCategories();    // rebuilds <select> options + pill buttons
  syncFilterControls();
  updateQuoteCount();
  renderQuoteList();
  renderCategoryChips();
  renderQuoteCard(newQuote);
  saveSessionState(newQuote);

  const msg = isNewCategory
    ? `New category "${category}" created and quote saved!`
    : `Quote saved to "${category}"!`;
  showToast(msg);
}


// ══════════════════════════════════════════════════════════════
//  SECTION 12 — JSON EXPORT
// ══════════════════════════════════════════════════════════════

function exportToJsonFile() {
  if (quotes.length === 0) { showToast("Nothing to export yet."); return; }

  const blob   = new Blob([JSON.stringify(quotes, null, 2)], { type: "application/json" });
  const url    = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href  = url;
  anchor.download = `quotes_${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);

  showToast(`Exported ${quotes.length} quotes.`);
}


// ══════════════════════════════════════════════════════════════
//  SECTION 13 — JSON IMPORT
// ══════════════════════════════════════════════════════════════

function importFromJsonFile(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function (e) {
    try {
      const imported = JSON.parse(e.target.result);
      if (!Array.isArray(imported)) { showToast("Invalid file: expected a JSON array."); return; }

      const valid = imported.filter(
        q => q && typeof q.text === "string" && q.text.trim() &&
             typeof q.category === "string" && q.category.trim()
      );
      if (valid.length === 0) { showToast("No valid quotes found in file."); return; }

      const existingTexts = new Set(quotes.map(q => q.text.toLowerCase()));
      const newOnes  = valid.filter(q => !existingTexts.has(q.text.toLowerCase()));
      const dupCount = valid.length - newOnes.length;

      quotes.push(...newOnes);
      saveQuotes();

      activeCategory = "All";
      saveFilterPreference("All");

      populateCategories();
      syncFilterControls();
      updateQuoteCount();
      renderQuoteList();
      renderCategoryChips();

      let msg = `Imported ${newOnes.length} quote${newOnes.length !== 1 ? "s" : ""}.`;
      if (dupCount > 0) msg += ` (${dupCount} dupe${dupCount !== 1 ? "s" : ""} skipped)`;
      showToast(msg);

    } catch (err) {
      showToast("Could not parse JSON file.");
      console.error("Import error:", err);
    }
    event.target.value = "";
  };
  reader.onerror = () => showToast("Error reading file.");
  reader.readAsText(file);
}


// ══════════════════════════════════════════════════════════════
//  SECTION 14 — RESET
// ══════════════════════════════════════════════════════════════

function resetQuotes() {
  if (!confirm("Clear all saved quotes and restore defaults. Continue?")) return;

  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(FILTER_KEY);
  sessionStorage.removeItem(SESSION_LAST_KEY);
  sessionStorage.removeItem(SESSION_CATEGORY_KEY);

  quotes         = [...DEFAULT_QUOTES];
  activeCategory = "All";
  lastShownIndex = -1;
  saveQuotes();

  populateCategories();
  syncFilterControls();
  updateQuoteCount();
  renderQuoteList();
  renderCategoryChips();

  document.getElementById("quoteDisplay").innerHTML =
    `<div class="quote-placeholder">Quotes reset. Press "Show New Quote" to begin.</div>`;
  showToast("Quotes reset to defaults.");
}


// ══════════════════════════════════════════════════════════════
//  SECTION 15 — TOAST
// ══════════════════════════════════════════════════════════════

let toastTimer = null;
function showToast(msg) {
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
}


// ══════════════════════════════════════════════════════════════
//  SECTION 16 — INITIALISATION
// ══════════════════════════════════════════════════════════════

document.getElementById("newQuote").addEventListener("click", showRandomQuote);

(function init() {
  // 1. Load persisted quotes from localStorage (or seed defaults)
  loadQuotes();

  // 2. Restore the last-used filter from localStorage
  //    (survives full browser close — unlike sessionStorage)
  activeCategory = loadFilterPreference();

  // 3. Build <select> dropdown + pill buttons with correct active state
  populateCategories();

  // 4. Sync both controls to reflect the restored filter
  syncFilterControls();

  // 5. Update counts and the scrollable list
  updateQuoteCount();
  renderQuoteList();
  renderCategoryChips();

  // 6. Try to restore the last-viewed quote from sessionStorage
  //    (only works if the page was refreshed, not closed)
  const sessionRestored = restoreSessionState();
  if (sessionRestored) {
    // Re-sync the filter bar to the session-restored category
    populateCategories();
    syncFilterControls();
    updateQuoteCount();
    renderQuoteList();
  }
})();
