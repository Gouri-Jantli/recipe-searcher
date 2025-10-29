import React, { useState } from "react";

export default function App() {
  const [query, setQuery] = useState("");
  const [exclude, setExclude] = useState("");
  const [meals, setMeals] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedMeal, setSelectedMeal] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  async function searchByIngredient(ingredient) {
    if (!ingredient || ingredient.trim() === "") {
      setError("Please enter an ingredient to search.");
      setMeals([]);
      return;
    }

    setLoading(true);
    setError(null);
    setSelectedMeal(null);
    try {
      const resp = await fetch(
        `https://www.themealdb.com/api/json/v1/1/filter.php?i=${encodeURIComponent(
          ingredient.trim()
        )}`
      );
      if (!resp.ok) throw new Error("Network response was not ok");
      const data = await resp.json();
      if (!data.meals) {
        setMeals([]);
        setError("No results found for that ingredient.");
      } else {
        setMeals(data.meals);
      }
    } catch (err) {
      setError("Failed to fetch meals. Try again later.");
      setMeals([]);
    } finally {
      setLoading(false);
    }
  }

  async function loadMealDetails(id) {
    setDetailsLoading(true);
    setError(null);
    try {
      const resp = await fetch(
        `https://www.themealdb.com/api/json/v1/1/lookup.php?i=${id}`
      );
      if (!resp.ok) throw new Error("Network response was not ok");
      const data = await resp.json();
      if (data.meals && data.meals[0]) {
        const meal = data.meals[0];
        const ingredients = [];
        for (let i = 1; i <= 20; i++) {
          const ing = meal[`strIngredient${i}`];
          const measure = meal[`strMeasure${i}`];
          if (ing && ing.trim() !== "") {
            ingredients.push({
              name: ing.trim(),
              measure: measure ? measure.trim() : ""
            });
          }
        }
        setSelectedMeal({ ...meal, ingredients });
      } else {
        setError("Could not load meal details.");
      }
    } catch (err) {
      setError("Failed to fetch meal details.");
    } finally {
      setDetailsLoading(false);
    }
  }

  async function handleMealClick(meal) {
    if (exclude && exclude.trim() !== "") {
      setDetailsLoading(true);
      try {
        const resp = await fetch(
          `https://www.themealdb.com/api/json/v1/1/lookup.php?i=${meal.idMeal}`
        );
        const data = await resp.json();
        if (data.meals && data.meals[0]) {
          const mealDetails = data.meals[0];
          const names = [];
          for (let i = 1; i <= 20; i++) {
            const ing = mealDetails[`strIngredient${i}`];
            if (ing && ing.trim() !== "") names.push(ing.toLowerCase());
          }
          if (
            names.some((n) => n.includes(exclude.trim().toLowerCase()))
          ) {
            setError(`This recipe contains "${exclude}" and was excluded.`);
            setSelectedMeal(null);
            setDetailsLoading(false);
            return;
          }
        }
      } catch (err) {
        // continue to fetch details below if this fails
      }
      setDetailsLoading(false);
    }

    await loadMealDetails(meal.idMeal);
  }

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <header style={styles.header}>
          <h1 style={styles.title}>Recipe Ideas</h1>
          <p style={styles.subtitle}>Search recipes by the ingredients you have.</p>
        </header>

        <section style={styles.card}>
          <div style={styles.row}>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && searchByIngredient(query)}
              placeholder="Enter an ingredient (e.g., chicken, egg, rice)"
              style={styles.input}
            />
            <button onClick={() => searchByIngredient(query)} style={styles.button}>
              Search
            </button>
          </div>

          <div style={{ marginTop: 12, display: "flex", gap: 8, alignItems: "center" }}>
            <label style={{ fontSize: 14, color: "#374151" }}>Exclude ingredient (optional):</label>
            <input
              value={exclude}
              onChange={(e) => setExclude(e.target.value)}
              placeholder="e.g., peanuts, mushrooms"
              style={styles.input}
            />
          </div>

          <div style={{ marginTop: 8, fontSize: 13, color: "#6b7280" }}>
            Tip: press Enter to search. If you exclude an ingredient, selected recipe details will be checked and blocked if they contain it.
          </div>
        </section>

        {error && <div style={styles.error}>{error}</div>}

        {loading ? (
          <div style={{ textAlign: "center", padding: 24 }}>Loading results...</div>
        ) : (
          <section style={styles.grid}>
            {meals.map((m) => (
              <article key={m.idMeal} style={styles.cardItem}>
                <img src={m.strMealThumb} alt={m.strMeal} style={styles.thumb} />
                <div style={{ padding: 12 }}>
                  <h3 style={{ margin: 0 }}>{m.strMeal}</h3>
                  <div style={{ marginTop: 8, display: "flex", gap: 8 }}>
                    <button onClick={() => handleMealClick(m)} style={styles.cta}>
                      View Recipe
                    </button>
                    <a
                      href={`https://www.google.com/search?q=${encodeURIComponent(m.strMeal + " recipe")}`}
                      target="_blank"
                      rel="noreferrer"
                      style={styles.link}
                    >
                      More
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </section>
        )}

        {detailsLoading && <div style={{ marginTop: 12, padding: 12 }}>Loading recipe details...</div>}

        {selectedMeal && (
          <aside style={styles.card}>
            <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
              <img src={selectedMeal.strMealThumb} alt={selectedMeal.strMeal} style={{ width: 200, height: 200, objectFit: "cover", borderRadius: 8 }} />
              <div style={{ flex: 1 }}>
                <h2 style={{ marginTop: 0 }}>{selectedMeal.strMeal}</h2>
                <p style={{ margin: "4px 0", color: "#6b7280" }}>{selectedMeal.strArea} • {selectedMeal.strCategory}</p>

                <h3>Ingredients</h3>
                <ul>
                  {selectedMeal.ingredients.map((it, idx) => (
                    <li key={idx}>{it.measure} {it.name}</li>
                  ))}
                </ul>

                <h3>Instructions</h3>
                <p style={{ whiteSpace: "pre-line" }}>{selectedMeal.strInstructions}</p>

                {selectedMeal.strYoutube && (
                  <div style={{ marginTop: 8 }}>
                    <a href={selectedMeal.strYoutube} target="_blank" rel="noreferrer">Watch on YouTube</a>
                  </div>
                )}
              </div>
            </div>

            <div style={{ marginTop: 12, textAlign: "right" }}>
              <button onClick={() => setSelectedMeal(null)} style={{ padding: "6px 10px" }}>Close</button>
            </div>
          </aside>
        )}

        <footer style={{ marginTop: 24, textAlign: "center", color: "#6b7280" }}>
          Recipe Ideas • Data from TheMealDB
        </footer>
      </div>
    </div>
  );
}

const styles = {
  page: { minHeight: "100vh", background: "#f9fafb", padding: 20, fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial" },
  container: { maxWidth: 1000, margin: "0 auto" },
  header: { marginBottom: 16 },
  title: { fontSize: 28, margin: 0 },
  subtitle: { color: "#6b7280", marginTop: 6 },
  card: { background: "#fff", padding: 14, borderRadius: 8, boxShadow: "0 1px 3px rgba(0,0,0,0.06)" },
  row: { display: "flex", gap: 8 },
  input: { flex: 1, padding: 8, borderRadius: 6, border: "1px solid #e5e7eb" },
  button: { padding: "8px 12px", background: "#2563eb", color: "#fff", borderRadius: 6, border: "none" },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 12, marginTop: 12 },
  cardItem: { background: "#fff", borderRadius: 8, overflow: "hidden", boxShadow: "0 1px 3px rgba(0,0,0,0.06)" },
  thumb: { width: "100%", height: 140, objectFit: "cover" },
  cta: { padding: "6px 10px", background: "#16a34a", color: "#fff", borderRadius: 6, border: "none" },
  link: { padding: "6px 10px", background: "#e5e7eb", borderRadius: 6, textDecoration: "none", color: "#111827", display: "inline-block" },
  error: { marginTop: 12, padding: 10, background: "#fee2e2", color: "#991b1b", borderRadius: 6 }
};
