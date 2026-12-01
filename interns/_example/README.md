# Example Intern Folder

This is a **sample only** — copy this structure into your own folder. Do not edit files here.

## Folder layout

```
interns/your-name/
├── README.md
├── notes.md               ← learning notes & checklists
├── daily-logs/
│   ├── day-01.md          ← daily log
│   └── day-02.md
└── web-js/
    ├── html-basics/
    │   ├── index.html
    │   └── style.css
    ├── js-basics/
    │   ├── basics.js
    │   ├── functions.js
    │   ├── arrays-objects.js
    │   ├── async-basics.js
    │   └── dom/
    ├── react-basics/
    │   └── Counter.jsx
    └── node-basics/
        └── hello.js
└── tasks/
    ├── 01-expense-tracker/
    │   ├── index.html
    │   ├── style.css
    │   └── script.js
    ├── 02-contact-book/
    │   └── ...
    └── 03-study-timer/
        └── ...
    └── 04-posts-feed/
        ├── index.html
        ├── style.css
        ├── script.js
        └── mock-api.js
```

## Sample files

| File | What it shows |
|------|---------------|
| `daily-logs/day-01.md` | Filled-in daily log |
| `daily-logs/day-02.md` | Another daily log |
| `notes.md` | Learning notes (Git, HTML, CSS, JS) |
| `web-js/js-basics/basics.js` | Variables, types — run with `node basics.js` |
| `web-js/js-basics/functions.js` | Regular & arrow functions |
| `web-js/js-basics/arrays-objects.js` | Arrays, objects, map/filter |
| `web-js/js-basics/async-basics.js` | Promises & `async/await` |
| `web-js/js-basics/dom/` | JS in the browser — open `index.html` |
| `web-js/html-basics/` | HTML + CSS page |
| `web-js/react-basics/Counter.jsx` | Simple React component |
| `web-js/node-basics/hello.js` | Node script — run with `node hello.js` |
| `tasks/01-expense-tracker/` | Mini-project layout — `index.html`, `style.css`, `script.js` |
| `tasks/04-posts-feed/mock-api.js` | Example mock API with delay |
| `tasks/07-be-postgres-posts/schema.sql` | Categories + posts FK sample |

## Mini-project & full-stack tasks

Specs live in [tasks/](../../tasks/). Put your work under `interns/<your-name>/tasks/<task-folder>/`.

**Full-stack track (07–09):** Postgres associations → nested API + JWT → React E2E. See [Task 07](../../tasks/07-be-postgres-posts/) and the [example schema](tasks/07-be-postgres-posts/).

## How to run JS examples

**In Node (terminal):**
```bash
cd interns/_example/web-js/js-basics
node basics.js
node functions.js
node arrays-objects.js
node async-basics.js
```

**In browser (DOM example):**
Open `web-js/js-basics/dom/index.html` in Chrome or Firefox.

## How to use this

1. Look at these files to see the expected format
2. Create the same structure under `interns/<your-name>/`
3. Write your own content — don't copy word-for-word
