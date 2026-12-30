<a id="top"></a>

<div align="center">

  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./public/brand/logo-dark.svg" />
    <img src="./public/brand/logo.svg" alt="HaarLine logo" width="420" />
  </picture>

  <h1>🎯 HaarLine</h1>

  <h3>Find the face in a photo and change everything around it, with OpenCV and a NumPy package that run in the browser through Pyodide.</h3>

  <p>
    <a href="https://nitzanm23.github.io/haarline/">
      <img src="https://img.shields.io/badge/🌐_Live_Demo-Visit-4CAF50?style=for-the-badge" alt="Open the live demo" />
    </a>
    <a href="https://colab.research.google.com/github/nitzanm23/haarline/blob/main/notebook/haarline.ipynb">
      <img src="https://img.shields.io/badge/📓_Notebook-Open_in_Colab-F9AB00?style=for-the-badge" alt="Open the notebook in Colab" />
    </a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/Python-3776AB?logo=python&logoColor=white" alt="Python" />
    <img src="https://img.shields.io/badge/NumPy-013243?logo=numpy&logoColor=white" alt="NumPy" />
    <img src="https://img.shields.io/badge/OpenCV-5C3EE8?logo=opencv&logoColor=white" alt="OpenCV" />
    <img src="https://img.shields.io/badge/Pillow-3776AB?logo=python&logoColor=white" alt="Pillow" />
    <img src="https://img.shields.io/badge/Jupyter-F37626?logo=jupyter&logoColor=white" alt="Jupyter" />
    <img src="https://img.shields.io/badge/Pyodide-654FF0?logo=webassembly&logoColor=white" alt="Pyodide" />
    <img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white" alt="Vite" />
    <img src="https://img.shields.io/badge/Tests-pytest_+_Vitest-0A9EDC?logo=pytest&logoColor=white" alt="Tested with pytest and Vitest" />
    <a href="https://github.com/nitzanm23/haarline/actions/workflows/ci.yml">
      <img src="https://github.com/nitzanm23/haarline/actions/workflows/ci.yml/badge.svg" alt="CI status" />
    </a>
  </p>

</div>

<p align="center">
  <img src="./docs/demo.gif" alt="HaarLine demo on desktop: choosing the cat makes the corner marks hunt over the photo while four cascades are tried, the before and after line is dragged, the background is pixelated, the portrait gets a negative background, and the loupe shows single pixels before and after" width="640" />
</p>

---

## 🎯 Overview

**HaarLine** keeps the face in a photo sharp and changes everything around it, or the other way around. OpenCV's Haar cascades find the face. Four effects, written by hand with NumPy and with no blur or pixelate function from a library, change the pixels: blur, pixelate, negative, and brightness.

The project is a Python package with a notebook at its heart. The [notebook](notebook/haarline.ipynb) walks through every step on a photo of a dog: loading it with Pillow, finding the face, writing each effect as plain loops over the pixels, then making them fast with array math and checking that every pixel matches. The `haarline` package holds the fast versions, and the [website](https://nitzanm23.github.io/haarline/) runs that same package in the browser through Pyodide, OpenCV included, on the samples and on your own photos.

> **Scope:** A portfolio demonstration. A box around a face is a rectangle, not the outline of the face. Haar cascades expect an upright face looking at the camera. Photos you open or take in the website stay on your device.

---

## 🧭 How It Works

1. Choose one of the four sample photos, **Upload a photo**, or **Use the camera**. Python starts in the page while the photo loads.
2. OpenCV searches the photo. The magenta corners hunt over it like a camera finding focus, and the list under **Faces** shows all four cascades: how many hits the strongest face of each collected, and how long it took. The face with the most hits wins.
3. When no cascade finds a face, the page says so and puts a dashed box in the middle. Drag on the photo to draw a box, drag a box to move it, or drag its corner to resize it. **Add a box** adds another one, and the **×** on a box, or Delete, removes it.
4. Under **Change**, choose the background or the face, then choose an **Effect** and its strength. Drag the white line, or the **Before and after** slider, to compare. **Download PNG** saves the result.
5. Turn on **Loupe** and point at the photo to see 21 by 21 pixels, before and after, with the color values of the pixel under the pointer and why it changed.
6. Below, **The call that just ran** shows the Python that made the picture, and **Race them** runs the loop version against the array version on a small copy and checks that every pixel matches.

---

## ✨ Features

- **The notebook first:** Every step explained in order, with its outputs saved, so it reads on GitHub without running. One click opens it in Colab, where it installs the package and downloads the photo itself.
- **Live face detection in the page:** OpenCV 4.11 runs in WebAssembly beside NumPy. It loads once, the first time faces are searched for, and every photo is searched the same way, samples and uploads alike.
- **Four cascades, the strongest wins:** Cat face, cat face extended, human face, and human profile all run on every photo. A real face collects many hits (overlapping windows that look like a face) and a false match only a few, so a person is never labeled a cat. The page lists every cascade with its result, hits, and time, from the same `Detection.attempts` the package returns.
- **Upload or camera:** Open a photo from your device or take one with the camera. A clear message says whether a face was found, and a dashed box takes its place when none was.
- **Four effects by hand:** A box blur, block pixelation, a negative, and a brightness shift, each written twice: as plain loops that are easy to follow, and as NumPy array math that runs many times faster.
- **Face or background:** The same mask, flipped. Pixelating the face instead of the background is the classic way to hide who is in a photo.
- **The loupe:** Single pixels, magnified before and after, with the square the blur averages or the block the pixelation fills outlined around them.
- **Loops against arrays, raced:** Both versions run on your photo in your browser. The bars grow at the same speed, so the arrays bar stops early, and the result says how many times faster it was.
- **A command line:** `haarline dog.jpg out.png --effect pixelate` finds the face and saves the result.
- **Private by design:** The website reads your photo on your device. Nothing is uploaded.
- **English and Hebrew:** The whole site and studio in both languages, with a Hebrew page at [`/he/`](https://nitzanm23.github.io/haarline/he/) laid out right to left. A first visit follows the browser's language, and a language picked in the masthead is remembered. The notebook stays in English.
- **Accessible controls:** Real radio buttons and sliders, boxes you can move, resize, and remove with the keyboard, visible focus, and reduced motion respected.

---

## 🧠 Technical Highlights

- **A summed-area table for the blur:** Each cell holds the total of every pixel above it and to its left, so the total of any square is four lookups, whatever its size. A 61 pixel blur costs the same as a 3 pixel one.
- **`np.add.reduceat` for pixelation:** Adds up every block in two calls, one along the rows and one along the columns. Blocks cut short by the edge divide by their real pixel count.
- **No wrap-around:** `uint8` values wrap past 255, so brightness adds in `int16` and clips back, and the blur and pixelation sum in `int64`.
- **The loops are the reference:** `reference.py` keeps the loop versions, and the tests check that the array versions give exactly the same pixels, for every effect, inside and outside the box, on a crop of a real photo.
- **OpenCV only when it is needed:** NumPy is the package's only requirement. The page starts with NumPy, then loads Pyodide's own OpenCV build (10.7 MB, with the Haar cascades inside) in the background, so the effects work before detection is ready.
- **Hits decide between cascades:** `detectMultiScale2` returns the number of hits for each face. In the portrait, the cat face cascade finds a weak match (9 hits) and the human face cascade a strong one (124), so the human cascade wins. The tests check the winning cascade for every sample, natively and inside Pyodide.
- **A minimum face size:** `detect.py` ignores anything smaller than a tenth of the photo's short side. That removes a false match in the fur of the cat sample without missing a real face.
- **One working size:** Photos are scaled to 1280 pixels on the long side in the notebook, the command line, and the page, so all three find the same faces.
- **Haar cascades need OpenCV 4:** OpenCV 5 removed `CascadeClassifier`, so `haarline[full]` pins OpenCV below 5.
- **Self-hosted Python:** Pyodide comes from npm, and the NumPy and OpenCV wheels are checked against the SHA-256 in Pyodide's lock file, then served from the site itself.
- **Never a queue:** One job runs in the worker at a time. Changes made while it runs merge into the next job, so a dragged slider always shows the latest setting.
- **Testable without a browser:** `startApp` receives its document, its Python, and its photo loader as arguments, so the page tests drive the real studio in happy-dom with a fake Python.
- **One page source, two languages:** `index.html` is the English page and marks its text with `data-i18n` keys. A Vite plugin (`scripts/hebrew-page.ts`) builds `/he/` from the finished English page with the Hebrew from `src/i18n/page-he.ts`, sets it right to left, and fails the build if a key has no Hebrew. Both pages carry `hreflang` links, and the sitemap lists both. What the studio writes while it runs comes from typed message catalogs, so TypeScript checks that both languages take the same values.
- **Right to left without a second stylesheet:** Sides are logical (`inset-inline-start`, `text-align: end`), so the Hebrew page mirrors on its own. The photo frame and the before and after slider stay left to right, because boxes are placed in image pixels, and code always reads left to right. IBM Plex Sans Hebrew follows Schibsted Grotesk in the font stack and downloads only on a page that shows Hebrew.
- **A quiet console:** Pyodide makes a shared memory as it loads, for a sleep this project never uses, and browsers warn about that on any site that isn't cross-origin isolated, which GitHub Pages can't be. The build changes that one line so the memory is made on first use (`scripts/lazy-memory.mjs`, with a test).

---

## 🏗️ Architecture

```mermaid
flowchart LR
    notebook["notebook/haarline.ipynb<br/>the walkthrough"] --> package
    package["python/src/haarline<br/>effects, masks, detection"] --> cli["haarline<br/>command line"]
    package --> worker["src/python/worker.ts<br/>Pyodide, NumPy, OpenCV"]
    worker --> app["src/app.ts<br/>photo, faces, controls"]
    app --> studio["src/studio/<br/>stage, pickers, cascades, loupe, race"]
```

| Part          | Responsibility                                                                    | Runs on                |
| ------------- | --------------------------------------------------------------------------------- | ---------------------- |
| `notebook/`   | The step by step walkthrough, from loading the photo to the fast effects          | Jupyter, Colab         |
| `python/`     | The `haarline` package, its command line, and its pytest tests                    | Python 3.12+, the page |
| `src/python/` | The Web Worker that starts Pyodide and runs the package, and the page's client    | Browser                |
| `src/i18n/`   | The page language, the Hebrew page text, and the messages the studio writes       | Browser, build         |
| `src/app.ts`  | Wires the photo, the face search, the controls, the loupe, and the race           | Browser                |
| `src/studio/` | The boxes, the effect and sample pickers, the cascade list, the loupe, the race   | Browser                |
| `scripts/`    | The Hebrew page, the Python runtime for the page, the sample photos, build checks | Node.js, Python        |

### Why the page has no UI framework

The website is one page: the photo, drawn on canvases with its boxes over it, a loupe, the race bars, and a handful of controls. Plain TypeScript keeps it light and starts it fast, and a framework such as React would add weight without making anything simpler. An app with many screens, forms, and shared state is where React pays off, as in [MaskLight](https://github.com/nitzanm23/masklight#moving-the-editor-to-react-130) from 1.3.0.

---

## 🧪 Testing

**44 Python tests** with pytest, and **51 TypeScript tests** with Vitest:

```bash
cd python && pytest    # the package
npm test               # the page, and the package inside Pyodide
```

| File                                  | What it checks                                                                                                                                                      |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `python/tests/test_filters.py`        | Each array effect matches its loop version pixel for pixel, inside and outside a box. Untouched pixels, bad settings                                                |
| `python/tests/test_regions.py`        | Boxes, clipping at the edges, overlapping boxes, inside and outside masks                                                                                           |
| `python/tests/test_detect_and_cli.py` | The cascade and the face found in each sample, no face where there is none, all four attempts, the command line                                                     |
| `tests/python.test.ts`                | The package inside Pyodide, in Node, with the page's own NumPy and OpenCV wheels: the right cascade for each sample. The client                                     |
| `tests/lazy-memory.test.ts`           | The change to Pyodide's shared memory, made against the real Pyodide file                                                                                           |
| `tests/page.test.ts`                  | The real studio in happy-dom with a fake Python: detection, an upload with no face, removing a box, the call, links                                                 |
| `tests/i18n.test.ts`                  | The Hebrew page: every key translated, right to left, canonical and `hreflang`, links one folder up. The first visit script, the Hebrew messages, the font preloads |
| `tests/menu.test.ts`                  | The Menu button on narrow screens: hidden without the script, opens with focus on the first link, closes on Escape, a link, or a click outside                      |
| `tests/studio.test.ts`                | The cascade order matches `detect.py`, the cascade rows, the loupe text, the race bars and verdict                                                                  |
| `tests/geometry.test.ts`              | Drawing, moving, resizing, and scaling boxes                                                                                                                        |
| `tests/settings.test.ts`              | The page's settings match the package's, and the sample photos                                                                                                      |

CI also runs Ruff, mypy in strict mode, and the whole notebook from top to bottom.

---

## 🧰 Tech Stack

- **Python 3.12+** with **NumPy** for the effects, **OpenCV** (Haar cascades) for detection, **Pillow** for files, and **Matplotlib** in the notebook
- **Jupyter** notebook, ready for **Google Colab**
- **pytest**, **Ruff**, and **mypy** (strict)
- **Pyodide 314** (Python 3.14 in WebAssembly) with **NumPy 2.4** and **OpenCV 4.11**, in a Web Worker
- **TypeScript 6.0 (strict)** and **Vite 8**, with no UI framework
- **Fonts:** Schibsted Grotesk, IBM Plex Sans Hebrew, and JetBrains Mono, self-hosted with Fontsource
- **Vitest** with **happy-dom**, **ESLint 10 + typescript-eslint**, **Prettier**
- **GitHub Actions:** Python checks, the notebook run, site checks, HTML validation, Lighthouse CI, and GitHub Pages deployment

---

## 📁 Project Structure

```text
haarline/
├── notebook/
│   └── haarline.ipynb      # the walkthrough, with its outputs
├── python/
│   ├── src/haarline/       # filters, reference loops, regions, detect, images, canvas, CLI
│   ├── tests/              # pytest tests and their photos
│   └── pyproject.toml      # package, Ruff, mypy, pytest settings
├── samples/                # the original sample photos
├── index.html              # the page: masthead, studio, the call that ran, loops or arrays
├── src/
│   ├── main.ts             # entry point: starts the worker, the studio, and the menu
│   ├── menu.ts             # the Menu button on narrow screens
│   ├── app.ts              # the studio: photo, faces, controls, loupe, race
│   ├── i18n/               # the page language, the Hebrew page text, the studio's messages
│   ├── python/             # the Pyodide worker, its messages, and the client
│   ├── studio/             # stage, effect and sample pickers, cascades, loupe, race, camera, settings, photos
│   ├── styles/             # tokens, base, studio
│   └── samples.json        # the sample photos and their sizes (generated)
├── scripts/                # hebrew-page.ts, prepare-python.mjs, lazy-memory.mjs, prepare_samples.py, verify-build.mjs
├── tests/                  # Vitest tests
├── docs/                   # demo GIF, screenshots, signatures
├── public/                 # logo, icons, sample photos, social preview, manifest, sitemap
└── .github/                # CI workflow, Dependabot, html-validate, and Lighthouse settings
```

---

## 🚀 Getting Started

### The notebook

Open it in [Colab](https://colab.research.google.com/github/nitzanm23/haarline/blob/main/notebook/haarline.ipynb) and choose **Runtime → Run all**. To run it locally:

```bash
cd python
python -m venv .venv && source .venv/bin/activate
pip install -e ".[dev]"
jupyter lab ../notebook/haarline.ipynb
```

### The command line

```bash
pip install "./python[full]"
haarline samples/dog.jpg out.png --effect pixelate
haarline samples/cat.jpg out.png --effect blur --box 320,260,220,220
```

### The website

Requires Node.js 24 (see `.nvmrc`) or 22.13+:

```bash
npm ci
npm run dev
```

The first run downloads Pyodide's NumPy and OpenCV wheels from jsDelivr into `public/python/` and checks each against its SHA-256. Then open the address Vite prints (usually `http://localhost:5173`).

| Command                             | Purpose                                                         |
| ----------------------------------- | --------------------------------------------------------------- |
| `npm run dev`                       | Development server with hot reload                              |
| `npm test`                          | Run the TypeScript tests, and the package inside Pyodide        |
| `npm run check`                     | Type check, ESLint, Prettier check, and tests                   |
| `npm run build`                     | Type check, production build to `dist/`, and build verification |
| `npm run preview`                   | Serve the production build                                      |
| `python scripts/prepare_samples.py` | Remake the web copies and thumbnails of the sample photos       |

### CI & deployment

Every push and pull request runs [`ci.yml`](.github/workflows/ci.yml) with two jobs. The Python job runs Ruff, mypy, pytest, and the notebook from top to bottom, and checks that `src/samples.json` matches the photos in `samples/`. The site job runs `npm run check`, the production build with `DEPLOY_BASE=/haarline/`, `html-validate`, and Lighthouse CI, which fails the run if Accessibility, Best Practices, or SEO drop below 95, if Performance drops below 80 on the median of three runs, or if a page's JavaScript outgrows its budget. Pushes to `main` that pass both publish that same `dist/` folder to GitHub Pages. Dependabot opens grouped quarterly updates for npm, pip, and the workflow's actions.

---

## 📸 Screenshots

<table>
  <tr>
    <td width="64%" valign="top"><img src="./docs/screenshots/desktop.png" alt="HaarLine on desktop: the dog's face inside magenta corner marks, the background blurred right of the before and after line, and the cascade list showing the extended cat face cascade found it" width="100%" /></td>
    <td width="18%" valign="top"><img src="./docs/screenshots/mobile.png" alt="HaarLine on mobile with the dog photo, its face marked and the background blurred" width="100%" /></td>
    <td width="18%" valign="top"><img src="./docs/screenshots/mobile-cascades.png" alt="The controls on mobile: the four sample photos, upload and camera buttons, and the cascade list after the astronaut was searched" width="100%" /></td>
  </tr>
</table>

<details>
  <summary>More views (loupe, portrait, no face found, the call, the race, three places)</summary>
  <br />
  <img src="./docs/screenshots/page-loupe.jpg" alt="The loupe over the dog: 21 by 21 pixels before and after, with the color values of one pixel" width="49%" />
  <img src="./docs/screenshots/page-portrait.jpg" alt="The portrait with the background pixelated and the face kept" width="49%" />
  <img src="./docs/screenshots/page-no-face.jpg" alt="An uploaded photo of paws: every cascade found nothing and a dashed box waits in the middle" width="49%" />
  <img src="./docs/screenshots/page-call.jpg" alt="The Python call that made the picture, with the box OpenCV found" width="49%" />
  <img src="./docs/screenshots/page-race.jpg" alt="Loops against arrays: the arrays were more than a hundred times faster and every pixel matches" width="49%" />
  <img src="./docs/screenshots/page-places.jpg" alt="One package in three places: the notebook, the command line, and the page" width="49%" />
</details>

<details>
  <summary>Mobile: the race</summary>
  <br />
  <img src="./docs/screenshots/mobile-race.png" alt="The race between loops and arrays on mobile" width="24%" />
</details>

---

## 🔭 Possible Improvements

- A soft edge around the box, so an effect fades in instead of stopping at a hard line.
- Browser end-to-end tests (for example Playwright) that run the real worker and OpenCV in CI.
- A detector trained on dogs, or segmentation that follows the outline of the face instead of a box.

---

## 🙏 Credits & License

- **Artwork:** The logo and icons are my own design.
- **Sample photos:** The dog, the cat, the portrait, and the astronaut are AI-generated images of my own, made for this project. No real person is shown.
- **Libraries:** NumPy (BSD), OpenCV and its Haar cascades (Apache 2.0 and BSD, loaded from the OpenCV package, not copied here), Pillow (MIT-CMU), Pyodide and its NumPy and OpenCV builds (MPL 2.0, with each package's own license). One line of Pyodide is changed at build time by `scripts/lazy-memory.mjs`.
- **Fonts:** Schibsted Grotesk, IBM Plex Sans Hebrew, and JetBrains Mono (OFL 1.1, self-hosted with [Fontsource](https://fontsource.org/)).
- **License:** My own code is released under the [MIT License](LICENSE). Third-party assets above keep their own terms.

---

## 👤 About Me

<div align="center">

  <h3>NM Dev · Nitzan Mizrachi</h3>

  <p>
    <a href="https://nm-dev.com">
      <img src="https://img.shields.io/badge/Portfolio-Visit-FF5722?style=for-the-badge&logo=google-chrome&logoColor=white" alt="Visit my portfolio" />
    </a>
    <a href="https://www.linkedin.com/in/nitzan-mizrachi/">
      <img src="https://img.shields.io/badge/LinkedIn-Connect-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white" alt="Connect on LinkedIn" />
    </a>
    <a href="mailto:nitzanm23@gmail.com">
      <img src="https://img.shields.io/badge/Email-Contact-D14836?style=for-the-badge&logo=gmail&logoColor=white" alt="Contact by email" />
    </a>
    <a href="https://github.com/nitzanm23">
      <img src="https://img.shields.io/badge/GitHub-Profile-181717?style=for-the-badge&logo=github&logoColor=white" alt="View my GitHub profile" />
    </a>
  </p>

  <table align="center">
    <tr>
      <td align="center">
        <img src="./docs/branding/ascii-signature.png" alt="NM Dev ASCII signature" width="250" />
      </td>
      <td align="center">
        <img src="./docs/branding/handwritten-signature.png" alt="Nitzan Mizrachi handwritten signature" width="250" />
      </td>
    </tr>
  </table>

  <p><a href="#top">⬆ Back to top</a></p>

</div>
