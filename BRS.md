# Build Requirements Specification
## `jattac.libs.web.zest-file-upload`

**Document status**: Authoritative — do not deviate without updating this document.  
**Target directory**: `D:\work\nyingi\code\systems\Jattac.Libs.Web.ZestFileUpload\`

---

## 1. Background & Purpose

Two FileUpload components exist in the codebase with a shared ancestor:

- **HerdIQ version** — `savanna-herd-iq\front-end\src\FileUpload\UI\FileUpload.tsx`
- **Downloaded version** — `C:\Users\nying\Downloads\FileUpload\`

A thorough diff was performed. The downloaded version is a **strict superset** of the HerdIQ version and fixes two bugs present in it:

1. **Broken capture flow** — HerdIQ called `stopCamera()` after setting `capturedImage` and `cameraView`, which due to React 18 batched state updates reset both back to their initial values. Photos appeared to be taken but nothing was ever shown.
2. **Non-functional flash** — HerdIQ's `toggleFlash` applied `{ advanced: [] }` (empty) instead of `{ advanced: [{ torch: !flashEnabled }] }`. The torch never actually toggled.

Additionally, the HerdIQ version used `alert()` for validation errors, DOM querying (`document.querySelector`) instead of refs, and left four `console.log` debug statements in production camera code.

**Decision**: The HerdIQ version is discarded entirely. The downloaded version is the sole source of truth.

The goal of this package is to publish `ZestFileUpload` as a standalone framework-agnostic npm package following the exact conventions of `Jattac.Libs.Web.ZestButton` (v1.3.0) and `Jattac.Libs.Web.ZestTextbox` (v0.5.5).

---

## 2. Source Files Inventory

Every file in the package comes from one of three origins: **Downloaded** (verbatim copy), **New** (authored for this package), or **Adapted** (downloaded version with a specific stated change).

| Destination path | Origin | Notes |
|---|---|---|
| `UI/FileUpload.tsx` | **Adapted** from `C:\Users\nying\Downloads\FileUpload\UI\FileUpload.tsx` | Replace `next/dynamic` with `React.lazy`. Detail in §4. |
| `UI/CameraCapture.tsx` | **Downloaded** — `C:\Users\nying\Downloads\FileUpload\UI\CameraCapture.tsx` | Verbatim copy. |
| `UI/index.ts` | **New** | Barrel export. Content specified in §4. |
| `Hooks/useCamera.ts` | **Downloaded** — `C:\Users\nying\Downloads\FileUpload\Hooks\useCamera.ts` | Verbatim copy. |
| `Hooks/useFileValidation.ts` | **Downloaded** — `C:\Users\nying\Downloads\FileUpload\Hooks\useFileValidation.ts` | Verbatim copy. |
| `Hooks/useBrowser.ts` | **Downloaded** — `C:\Users\nying\Downloads\FileUpload\Hooks\useBrowser.ts` | Verbatim copy. |
| `Types/types.ts` | **Downloaded** — `C:\Users\nying\Downloads\FileUpload\Types\types.ts` | Verbatim copy. |
| `Errors/FileUploadErrorBoundary.tsx` | **Downloaded** — `C:\Users\nying\Downloads\FileUpload\Errors\FileUploadErrorBoundary.tsx` | Verbatim copy. |
| `Styles/FileUpload.module.css` | **Downloaded** — `C:\Users\nying\Downloads\FileUpload\Styles\FileUpload.module.css` | Verbatim copy. 460 lines. |
| `package.json` | **New** | Mirrors ZestButton `package.json`. Content specified in §4. |
| `tsconfig.json` | **New** | Mirrors ZestButton `tsconfig.json`. Content specified in §4. |
| `rollup.config.mjs` | **New** | Mirrors ZestButton `rollup.config.mjs`. Content specified in §4. |
| `global.d.ts` | **New** | CSS module type declaration. Content specified in §4. |

---

## 3. Intended Outcome

### 3.1 What the package does

`ZestFileUpload` is a React file upload component with:

- Drag-and-drop file selection with visual feedback
- Click-to-browse file selection
- Real-time upload progress bar (0–100%)
- File type validation (`accept` prop, supports extensions, wildcards, MIME types)
- File size validation (`maxFileSize` prop, in bytes)
- In-app camera capture with:
  - Front/rear camera toggle
  - Flash/torch control (with device capability detection)
  - Loading state while camera initialises
  - Photo capture with canvas-based image compression (max 1920×1920, JPEG 0.85 quality)
  - Image crop step (via `react-easy-crop`) before confirming
  - Retake support
- Mobile-optimised UI: on touch/small-screen devices, shows large "Take Photo" and "Browse Files" buttons; on desktop shows the drop zone
- Configurable i18n labels (all user-facing strings overridable)
- Configurable icons (all icons replaceable with any `ReactNode`)
- Auto-dismissing success message with configurable timeout (`successTimeout`)
- `hideCompletionMessage` prop for suppressing success message entirely
- Inline validation error display (no `alert()`)
- Inline error retry button on upload failure
- Optional React error boundary wrapping (`errorBoundary` prop)
- SSR-safe (no `window`/`navigator` access on server via `useBrowser` hook)
- Full ARIA accessibility (keyboard navigation, `role`, `aria-live`, `tabIndex`)
- Programmatic `clearFile()` via forwarded ref

### 3.2 What the consumer has to do

```bash
npm install jattac.libs.web.zest-file-upload
```

```tsx
import { ZestFileUpload } from 'jattac.libs.web.zest-file-upload';

<ZestFileUpload
  label="Drop your file here or click to browse"
  onFileSelect={async (file) => { /* handle */ }}
/>
```

**That is all.** CSS is automatically injected into `<head>` at runtime. No separate CSS import. No configuration. No peer package to install beyond `react`, `react-dom`, and `react-icons` (which are already present in every Jattac project).

### 3.3 Build outputs

| File | Format | Purpose |
|---|---|---|
| `dist/index.cjs.js` | CommonJS | Node / older bundlers |
| `dist/index.esm.js` | ES Module | Modern bundlers (Vite, Webpack 5, etc.) |
| `dist/index.d.ts` | TypeScript declarations | IDE intellisense and type checking |

### 3.4 Peer dependencies (consumer must have installed)

| Package | Minimum version |
|---|---|
| `react` | `>=16.8.0` |
| `react-dom` | `>=16.8.0` |
| `react-icons` | `^5.0.1` |

### 3.5 Bundled dependencies (consumer does NOT install)

| Package | Reason bundled |
|---|---|
| `react-easy-crop` | Specialised crop UI used only by this component; consumers shouldn't need to know about it |

---

## 4. Step-by-Step Implementation Instructions

### Step 1 — Copy verbatim source files

Copy the following files **exactly as-is**, creating the directory structure as needed:

```
Source: C:\Users\nying\Downloads\FileUpload\UI\CameraCapture.tsx
Dest:   D:\work\nyingi\code\systems\Jattac.Libs.Web.ZestFileUpload\UI\CameraCapture.tsx

Source: C:\Users\nying\Downloads\FileUpload\Hooks\useCamera.ts
Dest:   D:\work\nyingi\code\systems\Jattac.Libs.Web.ZestFileUpload\Hooks\useCamera.ts

Source: C:\Users\nying\Downloads\FileUpload\Hooks\useFileValidation.ts
Dest:   D:\work\nyingi\code\systems\Jattac.Libs.Web.ZestFileUpload\Hooks\useFileValidation.ts

Source: C:\Users\nying\Downloads\FileUpload\Hooks\useBrowser.ts
Dest:   D:\work\nyingi\code\systems\Jattac.Libs.Web.ZestFileUpload\Hooks\useBrowser.ts

Source: C:\Users\nying\Downloads\FileUpload\Types\types.ts
Dest:   D:\work\nyingi\code\systems\Jattac.Libs.Web.ZestFileUpload\Types\types.ts

Source: C:\Users\nying\Downloads\FileUpload\Errors\FileUploadErrorBoundary.tsx
Dest:   D:\work\nyingi\code\systems\Jattac.Libs.Web.ZestFileUpload\Errors\FileUploadErrorBoundary.tsx

Source: C:\Users\nying\Downloads\FileUpload\Styles\FileUpload.module.css
Dest:   D:\work\nyingi\code\systems\Jattac.Libs.Web.ZestFileUpload\Styles\FileUpload.module.css
```

Do not modify any of these files.

---

### Step 2 — Create `UI/FileUpload.tsx` (adapted)

Copy `C:\Users\nying\Downloads\FileUpload\UI\FileUpload.tsx` to `UI/FileUpload.tsx`, then apply **exactly one change**: replace the Next.js dynamic import with `React.lazy`.

**Remove** these two lines (lines 10–11 in the downloaded file):

```tsx
import dynamic from "next/dynamic";
```

```tsx
const CameraCapture = dynamic(() => import("./CameraCapture"), {
  ssr: false,
});
```

**Replace** with:

```tsx
const CameraCapture = React.lazy(() => import("./CameraCapture"));
```

Note: `React` is already imported at the top of the file (`import React, { ... } from "react"`), so no new import is needed.

Then find the render site where `<CameraCapture ... />` is used. It currently reads:

```tsx
{camera.cameraView !== "none" && (
  <CameraCapture
    ...all props...
  />
)}
```

Wrap the `CameraCapture` usage in `React.Suspense` and guard it with `isBrowser`:

```tsx
{isBrowser && camera.cameraView !== "none" && (
  <React.Suspense fallback={null}>
    <CameraCapture
      ...all props...
    />
  </React.Suspense>
)}
```

`isBrowser` is already destructured from `useBrowser()` earlier in the component. No other changes.

---

### Step 3 — Create `UI/index.ts`

Create `D:\work\nyingi\code\systems\Jattac.Libs.Web.ZestFileUpload\UI\index.ts` with the following content:

```ts
export { default as ZestFileUpload } from "./FileUpload";
export { default } from "./FileUpload";
export type {
  FileUploadProps,
  FileUploadRef,
  FileUploadLabels,
  FileUploadIcons,
} from "../Types/types";
```

Both the named export (`ZestFileUpload`) and the default export are provided so consumers can use either style:

```tsx
import ZestFileUpload from 'jattac.libs.web.zest-file-upload';         // default
import { ZestFileUpload } from 'jattac.libs.web.zest-file-upload';     // named
```

---

### Step 4 — Create `package.json`

Create `D:\work\nyingi\code\systems\Jattac.Libs.Web.ZestFileUpload\package.json`:

```json
{
  "name": "jattac.libs.web.zest-file-upload",
  "version": "0.1.0",
  "description": "A production-ready React file upload component with drag-drop, camera capture, image crop, compression, progress tracking, and mobile-optimised UI. CSS is auto-injected — no separate import required.",
  "main": "dist/index.cjs.js",
  "module": "dist/index.esm.js",
  "types": "dist/index.d.ts",
  "files": [
    "dist",
    "README.md"
  ],
  "scripts": {
    "build": "rollup -c rollup.config.mjs",
    "dev": "rollup -c rollup.config.mjs -w",
    "test": "echo \"No tests specified\" && exit 0"
  },
  "keywords": [
    "react",
    "file-upload",
    "drag-drop",
    "camera",
    "image-crop",
    "image-compression",
    "mobile",
    "ui",
    "component",
    "zest",
    "jattac"
  ],
  "author": "Jattac",
  "license": "MIT",
  "peerDependencies": {
    "react": ">=16.8.0",
    "react-dom": ">=16.8.0",
    "react-icons": "^5.0.1"
  },
  "dependencies": {
    "react-easy-crop": "^5.0.0"
  },
  "devDependencies": {
    "@rollup/plugin-commonjs": "^25.0.7",
    "@rollup/plugin-node-resolve": "^15.2.3",
    "@rollup/plugin-typescript": "^11.1.6",
    "@types/node": "^25.1.0",
    "@types/react": "^18.2.67",
    "@types/react-dom": "^18.2.22",
    "postcss": "^8.4.38",
    "postcss-modules": "6.0.1",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "rollup": "^4.13.0",
    "rollup-plugin-dts": "^6.1.0",
    "rollup-plugin-postcss": "^4.0.2",
    "tslib": "^2.6.2",
    "typescript": "^5.4.2"
  }
}
```

**Why `react-easy-crop` is in `dependencies` not `devDependencies`**: It is a runtime dependency. Rollup will inline its compiled code into our bundle, but npm still needs to resolve and install it to run the build. Listing it in `dependencies` also correctly documents that our package consumes it at runtime (inside the bundle), which matters if the package is ever used in a non-bundled context.

---

### Step 5 — Create `tsconfig.json`

Create `D:\work\nyingi\code\systems\Jattac.Libs.Web.ZestFileUpload\tsconfig.json`, mirroring ZestButton exactly:

```json
{
  "compilerOptions": {
    "outDir": "./dist",
    "module": "ESNext",
    "target": "ESNext",
    "lib": ["DOM", "DOM.Iterable", "ESNext"],
    "declaration": true,
    "jsx": "react-jsx",
    "moduleResolution": "node",
    "allowSyntheticDefaultImports": true,
    "esModuleInterop": true,
    "forceConsistentCasingInFileNames": true,
    "strict": true,
    "skipLibCheck": true
  },
  "include": [
    "UI/**/*.ts",
    "UI/**/*.tsx",
    "Hooks/**/*.ts",
    "Types/**/*.ts",
    "Errors/**/*.tsx",
    "Styles/**/*.css",
    "global.d.ts"
  ],
  "exclude": ["node_modules", "dist"]
}
```

Note the `include` is broader than ZestButton's because our source spans more directories (`Hooks/`, `Types/`, `Errors/`).

---

### Step 6 — Create `rollup.config.mjs`

Create `D:\work\nyingi\code\systems\Jattac.Libs.Web.ZestFileUpload\rollup.config.mjs`:

```mjs
import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import typescript from '@rollup/plugin-typescript';
import postcss from 'rollup-plugin-postcss';
import dts from 'rollup-plugin-dts';
import { readFileSync } from 'fs';

const packageJson = JSON.parse(readFileSync('./package.json', 'utf8'));

export default [
  // ── Build 1: CJS + ESM bundles ──────────────────────────────────────────
  {
    input: 'UI/index.ts',
    output: [
      {
        file: packageJson.main,
        format: 'cjs',
        sourcemap: true,
      },
      {
        file: packageJson.module,
        format: 'esm',
        sourcemap: true,
      },
    ],
    plugins: [
      resolve(),
      commonjs(),
      typescript({ tsconfig: './tsconfig.json' }),
      postcss({
        modules: true,
        extract: false,
        inject: true,
      }),
    ],
    // Peer deps are external — consumer provides them.
    // react-easy-crop is NOT listed here so it gets bundled into our output.
    external: ['react', 'react-dom', 'react/jsx-runtime', /^react-icons/],
  },

  // ── Build 2: TypeScript declarations ────────────────────────────────────
  {
    input: 'UI/index.ts',
    output: [{ file: 'dist/index.d.ts', format: 'esm' }],
    plugins: [
      postcss({ modules: true }),
      dts({ respectExternal: true }),
    ],
    external: ['react', 'react-dom', /^react-icons/, /^react-easy-crop/, /\.css$/],
  },
];
```

**Key decisions in this config:**

- `postcss({ modules: true, extract: false, inject: true })` — CSS modules are hashed and the resulting styles are compiled into a `styleInject()` call inside the JS bundle. When any consumer imports `ZestFileUpload`, the styles are automatically appended to `<head>`. No CSS file is emitted and no separate import is needed.
- `external: ['react', 'react-dom', 'react/jsx-runtime', /^react-icons/]` — All react and react-icons imports reference the consumer's copies, preventing duplicate React instances.
- `react-easy-crop` is absent from externals — Rollup resolves and inlines its compiled output into our bundle.
- The DTS build externals `react-easy-crop` via regex to prevent its types from being inlined into `dist/index.d.ts` (they're not part of our public API).
- Both builds are in a single `rollup.config.mjs` array export, matching the ZestButton pattern exactly.

---

### Step 7 — Create `global.d.ts`

Create `D:\work\nyingi\code\systems\Jattac.Libs.Web.ZestFileUpload\global.d.ts`:

```ts
declare module '*.module.css' {
  const classes: { [key: string]: string };
  export default classes;
}
```

This tells TypeScript how to interpret `import styles from '../Styles/FileUpload.module.css'` during type checking. Rollup's PostCSS plugin handles the actual transformation at build time.

---

### Step 8 — Install dependencies

In `D:\work\nyingi\code\systems\Jattac.Libs.Web.ZestFileUpload\`, run:

```bash
npm install
```

This installs:
- All `devDependencies` (rollup, plugins, typescript, type definitions)
- `react-easy-crop` from `dependencies` (needed at build time for bundling)

---

### Step 9 — Build the package

```bash
npm run build
```

Rollup will execute two sequential builds:

1. **CJS + ESM build** — compiles all TypeScript, resolves all imports, inlines `react-easy-crop`, hashes CSS module class names, injects CSS as a JS side-effect function, outputs:
   - `dist/index.cjs.js` + `dist/index.cjs.js.map`
   - `dist/index.esm.js` + `dist/index.esm.js.map`

2. **DTS build** — generates a single consolidated type declaration file:
   - `dist/index.d.ts`

---

## 5. Verification Checklist

After `npm run build` completes, verify the following:

### 5.1 Output files exist

```
dist/index.cjs.js
dist/index.cjs.js.map
dist/index.esm.js
dist/index.esm.js.map
dist/index.d.ts
```

### 5.2 CSS is injected (not extracted)

Open `dist/index.cjs.js` and search for `styleInject`. You should find a function definition and calls to it containing the hashed CSS class names (e.g., `fileUploadContainer`, `mobileButton`, `cameraPreview`). There must be **no** `.css` file in the `dist/` directory.

### 5.3 Types are correct

Open `dist/index.d.ts` and confirm it exports:
- `ZestFileUpload` (named)
- `default` (default export)
- `FileUploadProps`
- `FileUploadRef`
- `FileUploadLabels`
- `FileUploadIcons`

### 5.4 Peer deps are not bundled

In `dist/index.cjs.js`, search for `require('react')` — it must exist as an external require, not inlined code. Search for `react-easy-crop` — it must NOT appear as a bare string import (its code is inlined).

### 5.5 Integration test against HerdIQ

Add to `savanna-herd-iq/front-end/package.json`:

```json
"jattac.libs.web.zest-file-upload": "file:../../../Jattac.Libs.Web.ZestFileUpload"
```

Run `npm install` in the HerdIQ front-end. Update `ContactImportPane.tsx`:

```tsx
// Before:
import FileUpload, { FileUploadRef } from "@/FileUpload/UI/FileUpload";

// After:
import { ZestFileUpload as FileUpload } from "jattac.libs.web.zest-file-upload";
import type { FileUploadRef } from "jattac.libs.web.zest-file-upload";
```

The existing JSX (`<FileUpload ref={...} label={...} accept=".xlsx" hideCompletionMessage onFileSelect={...} />`) must compile and render without any changes. This confirms full backward compatibility.

---

## 6. Final Directory Structure

```
Jattac.Libs.Web.ZestFileUpload\
├── BRS.md                             ← this document
├── package.json
├── tsconfig.json
├── rollup.config.mjs
├── global.d.ts
├── UI\
│   ├── index.ts                       ← barrel export
│   ├── FileUpload.tsx                 ← adapted (next/dynamic removed)
│   └── CameraCapture.tsx              ← verbatim copy
├── Hooks\
│   ├── useCamera.ts                   ← verbatim copy
│   ├── useFileValidation.ts           ← verbatim copy
│   └── useBrowser.ts                  ← verbatim copy
├── Types\
│   └── types.ts                       ← verbatim copy
├── Errors\
│   └── FileUploadErrorBoundary.tsx    ← verbatim copy
└── Styles\
    └── FileUpload.module.css          ← verbatim copy (460 lines)
```

After build:

```
dist\
├── index.cjs.js
├── index.cjs.js.map
├── index.esm.js
├── index.esm.js.map
└── index.d.ts
```

---

## 7. Publishing (when ready)

```bash
npm login    # if not already logged in
npm publish
```

The `files` field in `package.json` ensures only `dist/` and `README.md` are included in the published tarball. Source files, build config, and this BRS are excluded.

Bump the version in `package.json` before each publish following semver:
- `0.x.0` → breaking change or significant new feature
- `0.0.x` → bug fix or non-breaking addition
