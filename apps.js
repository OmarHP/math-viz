/* ============================================================
   App registry — the ONLY file you edit when adding an app.
   Each entry drives the gallery cards, filters, and views.
   The app itself lives at apps/<slug>/index.html.

   - slug:    folder name under apps/  (never rename → stable links)
   - topics:  math subject tags → power the "By topic" view + chips
   - sources: where this came from (book/course/…) → "By source" view;
              an app may appear under several sources
   ============================================================ */

const APPS = [
  {
    slug: "mse-vs-mae",
    title: "Fitting a Line: MSE vs MAE",
    description:
      "Gradient descent on ŷ = mx + b for four collinear points — same start, " +
      "same learning rate, two different losses. Squared error settles " +
      "smoothly; absolute error never stops oscillating.",
    topics: ["optimization", "machine-learning", "calculus"],
    sources: [
      {
        type: "book",
        name: "The Illustrated Guide to AI — Welch Labs",
        ref: "ch. 2 Backpropagation, ex. 3.18 & 3.24"
      }
    ],
    date: "2026-07"
  },
  {
    slug: "city-softmax",
    title: "Classifying European Cities with Softmax",
    description:
      "The Welch Labs city classifier, two ways: Madrid/Paris/Berlin from " +
      "longitude alone (1D), then add Barcelona and latitude (2D). Drag a " +
      "probe across the decision-region map and watch the score lines/planes, " +
      "softmax probabilities, and forward-pass diagram respond; every weight " +
      "and bias is tweakable.",
    topics: ["machine-learning", "linear-algebra"],
    sources: [
      {
        type: "book",
        name: "The Illustrated Guide to AI — Welch Labs",
        ref: "ch. 2 Backpropagation — softmax classifier"
      }
    ],
    date: "2026-07"
  }

  /* Next app? Copy the block above:

  ,{
    slug: "newtons-method",
    title: "Newton's Method",
    description: "...",
    topics: ["calculus", "numerical-methods"],
    sources: [{ type: "course", name: "Numerical Analysis", ref: "week 3" }],
    date: "2026-08"
  }

  */
];
