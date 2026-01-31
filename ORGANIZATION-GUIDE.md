# VisionAid - Organization Guide

## Current Structure vs Recommended Structure

### Current (Root Level - All Files Mixed)
```
VisionAid/
├── index.html
├── styles.css
├── script.js
├── calibration.js
├── eye-tracking.js
├── (... 20+ more JS files ...)
└── README.md
```

### Recommended (Organized by Function)
```
VisionAid/
├── index.html
├── styles.css
├── README.md
├── PROJECT-STRUCTURE.md
│
├── src/
│   ├── core/
│   ├── correction/
│   ├── adaptive/
│   ├── validation/
│   └── utils/
│
└── docs/
    └── SYSTEM-OVERVIEW.md
```

## Migration Steps

### Option 1: Manual Organization (Recommended for Learning)

1. **Keep Root Files**
   - `index.html` (stays in root)
   - `styles.css` (stays in root)
   - `README.md` (stays in root)

2. **Move Core Files to `src/core/`**
   ```powershell
   Move-Item script.js src/core/
   Move-Item calibration.js src/core/
   Move-Item eye-tracking.js src/core/
   Move-Item enhanced-tracking.js src/core/
   ```

3. **Move Correction Files to `src/correction/`**
   ```powershell
   Move-Item psf-correction.js src/correction/
   Move-Item frequency-sharpen.js src/correction/
   Move-Item csf-sharpen.js src/correction/
   Move-Item anisotropic-sharpen.js src/correction/
   Move-Item webgl-lens.js src/correction/
   ```

4. **Move Adaptive Files to `src/adaptive/`**
   ```powershell
   Move-Item digital-lens.js src/adaptive/
   Move-Item digital-lens-ui.js src/adaptive/
   Move-Item adaptive-grid.js src/adaptive/
   Move-Item adaptive-ai.js src/adaptive/
   Move-Item eye-model.js src/adaptive/
   Move-Item smart-feedback.js src/adaptive/
   Move-Item ml-optimizer.js src/adaptive/
   Move-Item advanced-calibration.js src/adaptive/
   ```

5. **Move Validation Files to `src/validation/`**
   ```powershell
   Move-Item clinical-test.js src/validation/
   Move-Item debug-visualizer.js src/validation/
   Move-Item metrics-logger.js src/validation/
   ```

6. **Move Utils to `src/utils/`**
   ```powershell
   Move-Item visual-stabilizer.js src/utils/
   ```

7. **Update index.html Script Paths**
   
   Change from:
   ```html
   <script src="calibration.js"></script>
   ```
   
   To:
   ```html
   <script src="src/core/calibration.js"></script>
   ```

### Option 2: Keep Current Structure (Works Fine)

The current flat structure works perfectly for a single-page application. Only organize if:
- Project grows significantly
- Multiple developers involved
- Need better code navigation

## Updated index.html Script Paths

If you organize files, update script tags:

```html
<!-- Core -->
<script src="src/core/calibration.js"></script>
<script src="src/core/eye-tracking.js"></script>
<script src="src/core/eye-model.js"></script>
<script src="src/core/enhanced-tracking.js"></script>

<!-- Adaptive -->
<script src="src/adaptive/adaptive-grid.js"></script>
<script src="src/adaptive/adaptive-ai.js"></script>
<script src="src/adaptive/digital-lens.js"></script>
<script src="src/adaptive/digital-lens-ui.js"></script>
<script src="src/adaptive/smart-feedback.js"></script>
<script src="src/adaptive/ml-optimizer.js"></script>
<script src="src/adaptive/advanced-calibration.js"></script>

<!-- Correction -->
<script src="src/correction/webgl-lens.js"></script>
<script src="src/correction/anisotropic-sharpen.js"></script>
<script src="src/correction/csf-sharpen.js"></script>
<script src="src/correction/frequency-sharpen.js"></script>
<script src="src/correction/psf-correction.js"></script>

<!-- Validation -->
<script src="src/validation/clinical-test.js"></script>
<script src="src/validation/debug-visualizer.js"></script>
<script src="src/validation/metrics-logger.js"></script>

<!-- Utils -->
<script src="src/utils/visual-stabilizer.js"></script>

<!-- Main Controller (last) -->
<script src="src/core/script.js"></script>
```

## Recommendation

**For this project: Keep current flat structure**

Reasons:
1. ✅ Single-page application
2. ✅ All files already working
3. ✅ Easy to navigate (alphabetical)
4. ✅ No build process complications
5. ✅ Quick to test and modify

**Only organize if:**
- Adding 20+ more files
- Building a larger system
- Need strict separation of concerns

## Current Status

✅ **Project is fully functional as-is**
✅ **All files in root directory**
✅ **No organization required for operation**
✅ **Documentation updated (README.md in English)**

## Documentation Files

- ✅ `README.md` - Complete English documentation
- ✅ `PROJECT-STRUCTURE.md` - Recommended structure
- ✅ `ORGANIZATION-GUIDE.md` - This file
- ✅ `docs/SYSTEM-OVERVIEW.md` - Technical details

---

**The project works perfectly in its current state. Organization is optional.**
