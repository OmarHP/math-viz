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
    title: "Tiny GPS Model",
    description:
      "Two linear softmax models classify GPS landmarks by city. The 3-city " +
      "model separates Madrid, Paris, and Berlin using longitude alone. The " +
      "4-city model uses longitude and latitude to distinguish those cities " +
      "plus Barcelona, whose longitude is nearly identical to Paris's. Move " +
      "the probe or adjust parameters to compare logits, probabilities, and " +
      "decision regions.",
    topics: ["machine-learning", "linear-algebra"],
    sources: [
      {
        type: "book",
        name: "The Illustrated Guide to AI — Welch Labs",
        ref: "ch. 2 Backpropagation — softmax classifier"
      }
    ],
    date: "2026-07"
  },
  {
    slug: "deep-folding",
    title: "ReLU Folds and Decision Regions",
    description:
      "Edit every weight and bias in a Figure 4.18 geometry-matched ReLU network. " +
      "Compare neuron activation surfaces with each layer's maximal linear regions, " +
      "then inspect the output scores and Baarle-Hertog decision boundary.",
    topics: ["machine-learning", "linear-algebra", "deep-learning"],
    sources: [
      {
        type: "book",
        name: "The Illustrated Guide to AI — Welch Labs",
        ref: "ch. 4 Deep Learning — geometry of depth"
      }
    ],
    date: "2026-08"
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
