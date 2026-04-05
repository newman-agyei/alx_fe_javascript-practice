// ─────────────────────────────────────────────
//  Dynamic Quote Generator — script.js
// ─────────────────────────────────────────────

// ── 1. Quote Data Store ──────────────────────
const quotes = [
  { text: "The only way to do great work is to love what you do.", category: "Inspiration", author: "Steve Jobs" },
  { text: "In the middle of every difficulty lies opportunity.", category: "Inspiration", author: "Albert Einstein" },
  { text: "It does not matter how slowly you go as long as you do not stop.", category: "Perseverance", author: "Confucius" },
  { text: "Our greatest glory is not in never falling, but in rising every time we fall.", category: "Perseverance", author: "Confucius" },
  { text: "The science of today is the technology of tomorrow.", category: "Science", author: "Edward Teller" },
  { text: "Somewhere, something incredible is waiting to be known.", category: "Science", author: "Carl Sagan" },
  { text: "An unexamined life is not worth living.", category: "Philosophy", author: "Socrates" },
  { text: "To be is to do.", category: "Philosophy", author: "Immanuel Kant" },
  { text: "Creativity is intelligence having fun.", category: "Creativity", author: "Albert Einstein" },
  { text: "Every artist was first an amateur.", category: "Creativity", author: "Ralph Waldo Emerson" },
];

// Track the currently active category filter ("All" means no filter)
let activeCategory = "All";
// Track the last shown quote index to avoid immediate repeats
let lastShownIndex = -1;

// ── 2. Derive Category List ──────────────────
function getCategories() {
  const cats = quotes.map(q => q.category);
  return ["All", ...new Set(cats)];
}

// ── 3. Render Category Filter Buttons ────────
function renderCategoryFilter() {
  const container = document.getElementById("categoryFilter");
  container.innerHTML = ""; // Clear existing buttons

  getCategories().forEach(cat => {
    const btn = document.createElement("button");
    btn.className = "cat-btn" + (cat === activeCategory ? " active" : "");
    btn.textContent = cat;

    btn.addEventListener("click", () => {
      activeCategory = cat;
      renderCategoryFilter();   // Re-render filter to update active state
      updateQuoteCount();
      showRandomQuote();        // Show a quote for the new category
    });

    container.appendChild(btn);
  });
}

// ── 4. Filter Quotes by Active Category ──────
function getFilteredQuotes() {
  if (activeCategory === "All") return quotes;
  return quotes.filter(q => q.category === activeCategory);
}

// ── 5. Update Quote Count Display ────────────
function updateQuoteCount() {
  const filtered = getFilteredQuotes();
  const countEl = document.getElementById("quoteCount");
  const label = activeCategory === "All" ? "all categories" : `"${activeCategory}"`;
  countEl.textContent = `${filtered.length} quote${filtered.length !== 1 ? "s" : ""} in ${label}`;
}

// ── 6. showRandomQuote ────────────────────────
//   Picks a random quote from the filtered set,
//   avoids immediate repeat, and updates the DOM.
function showRandomQuote() {
  const filtered = getFilteredQuotes();
  const display = document.getElementById("quoteDisplay");

  if (filtered.length === 0) {
    display.innerHTML = `<div class="quote-placeholder">No quotes found for this category.</div>`;
    return;
  }

  // Choose a random index different from the last one (when possible)
  let index;
  if (filtered.length === 1) {
    index = 0;
  } else {
    do {
      index = Math.floor(Math.random() * filtered.length);
    } while (index === lastShownIndex);
  }
  lastShownIndex = index;

  const quote = filtered[index];
  renderQuoteCard(quote);
}

// ── 7. Render a Quote Card into #quoteDisplay ─
function renderQuoteCard(quote) {
  const display = document.getElementById("quoteDisplay");

  // Create card container
  const card = document.createElement("div");
  card.className = "quote-card";

  // Quote text
  const textEl = document.createElement("p");
  textEl.className = "quote-text";
  textEl.textContent = quote.text;

  // Meta row (author + category tag)
  const meta = document.createElement("div");
  meta.className = "quote-meta";

  const authorEl = document.createElement("span");
  authorEl.textContent = quote.author ? quote.author : "Unknown";

  const tag = document.createElement("span");
  tag.className = "quote-category-tag";
  tag.textContent = quote.category;

  meta.appendChild(authorEl);
  meta.appendChild(tag);

  card.appendChild(textEl);
  card.appendChild(meta);

  // Replace existing content
  display.innerHTML = "";
  display.appendChild(card);
}

// ── 8. createAddQuoteForm (exists in HTML) ────
//   Per the spec, the form is already in index.html.
//   This function is provided as the programmatic
//   equivalent — it builds and injects the form
//   into a given container element if needed.
function createAddQuoteForm(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  container.innerHTML = ""; // Clear existing content

  const heading = document.createElement("h2");
  heading.textContent = "Contribute a Quote";

  const textInput = document.createElement("input");
  textInput.type = "text";
  textInput.id = "newQuoteText";
  textInput.placeholder = "Enter a new quote";

  const catInput = document.createElement("input");
  catInput.type = "text";
  catInput.id = "newQuoteCategory";
  catInput.placeholder = "Category (e.g. Science)";

  const authorInput = document.createElement("input");
  authorInput.type = "text";
  authorInput.id = "newQuoteAuthor";
  authorInput.placeholder = "Author (optional)";

  const addBtn = document.createElement("button");
  addBtn.className = "add-btn";
  addBtn.textContent = "+ Add Quote";
  addBtn.onclick = addQuote;

  container.appendChild(heading);
  container.appendChild(textInput);
  container.appendChild(catInput);
  container.appendChild(authorInput);
  container.appendChild(addBtn);
}

// ── 9. addQuote ───────────────────────────────
//   Reads the form inputs, validates, pushes a new
//   quote object into the array, updates the UI.
function addQuote() {
  const textInput  = document.getElementById("newQuoteText");
  const catInput   = document.getElementById("newQuoteCategory");
  const authorInput = document.getElementById("newQuoteAuthor");

  const text     = textInput.value.trim();
  const category = catInput.value.trim();
  const author   = authorInput.value.trim();

  // Validation
  if (!text) {
    showToast("Please enter a quote.");
    textInput.focus();
    return;
  }
  if (!category) {
    showToast("Please enter a category.");
    catInput.focus();
    return;
  }

  // Build and push the new quote object
  const newQuote = {
    text,
    category,
    author: author || null,
  };
  quotes.push(newQuote);

  // Clear inputs
  textInput.value  = "";
  catInput.value   = "";
  if (authorInput) authorInput.value = "";

  // Switch to the new quote's category and display it
  activeCategory = category;
  lastShownIndex = -1;              // Reset repeat-guard for new category
  renderCategoryFilter();
  updateQuoteCount();
  renderQuoteCard(newQuote);        // Show the newly added quote immediately

  showToast(`Quote added to "${category}"!`);
}

// ── 10. Toast Notification ────────────────────
function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2800);
}

// ── 11. Wire Up "Show New Quote" Button ───────
document.getElementById("newQuote").addEventListener("click", showRandomQuote);

// ── 12. Initialise App ────────────────────────
(function init() {
  renderCategoryFilter();
  updateQuoteCount();
})();
