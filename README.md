# Math & AI Visualizations

Interactive visual explanations of ideas in mathematics and machine learning.
Adjust parameters, move data points, and compare models to build intuition
through experimentation.

## Explore the visualizations

### Fitting a Line: MSE vs. MAE

See how mean squared error and mean absolute error lead gradient descent to
behave differently—even when both optimizers start from the same line and use
the same learning rate.

### Tiny GPS Model

Explore how linear softmax models classify landmarks by city. Compare a
one-dimensional model that uses longitude with a two-dimensional model that
uses both longitude and latitude, then move the probe to inspect logits,
probabilities, and decision regions.

### ReLU Folds and Decision Regions

Edit a Figure 4.18 geometry-matched two-hidden-layer ReLU network and compare
per-neuron activation surfaces, each layer's maximal linear regions, the two
output-score surfaces, and the resulting decision boundary as every parameter
changes.

More visualizations will be added as the collection grows.

## Run locally

No installation or build step is required. Clone or download the repository,
then open `index.html` in a browser. You can also serve the folder with any
static web server.

The gallery lets you search the collection and filter or group visualizations
by topic and source.

## For contributors

Each visualization is a small, self-contained web app:

```text
├── index.html              Gallery page
├── apps.js                 Visualization metadata
├── shared/
│   ├── style.css           Shared gallery and app styles
│   └── gallery.js          Gallery rendering and filtering
└── apps/
    └── <slug>/
        ├── index.html      Visualization entry point
        └── ...             Optional scripts, styles, and assets
```

### Add a visualization

1. Create `apps/<slug>/index.html`. Treat the slug as a permanent identifier so
   existing links remain stable.
2. Add its title, description, topics, sources, and date to `APPS` in
   `apps.js`. The gallery and its filters update automatically.
3. Link `../../shared/style.css` and reuse the shared shell classes where
   practical to keep navigation and layout consistent.
4. Include an **About the math** section that explains the model, formulas, and
   useful experiments to try.

### Project conventions

- Apps should remain self-contained and require no build step or package
  manager. External libraries may be loaded from a CDN.
- Use folders for stable app identities and metadata for changing
  relationships such as topics, books, and courses.
- A single HTML file is fine for a small visualization. Larger apps can add
  their own scripts, styles, and assets within their app folder.

## Deployment

The repository is a static site and can be deployed directly with GitHub
Pages, Netlify, Vercel, or another static host. Use the repository root as the
site root.
