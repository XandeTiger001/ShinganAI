# VisionAid - Project Structure

## Directory Organization

```
VisionAid/
│
├── index.html                      # Main application entry point
├── styles.css                      # Complete application styling
├── README.md                       # Project documentation (English)
├── SYSTEM-OVERVIEW.md              # Technical documentation
├── PROJECT-STRUCTURE.md            # This file
│
├── src/                            # Source code directory
│   │
│   ├── core/                       # Core system modules
│   │   ├── script.js               # Main application controller
│   │   ├── calibration.js          # Initial visual calibration tests
│   │   ├── eye-tracking.js         # MediaPipe Face Mesh integration
│   │   └── enhanced-tracking.js    # Smoothed gaze tracking
│   │
│   ├── correction/                 # Optical correction systems
│   │   ├── psf-correction.js       # PSF deconvolution (optical)
│   │   ├── frequency-sharpen.js    # Edge-aware sharpening (Sobel)
│   │   ├── csf-sharpen.js          # Frequency-selective enhancement
│   │   ├── anisotropic-sharpen.js  # Directional kernels
│   │   └── webgl-lens.js           # GPU-accelerated rendering
│   │
│   ├── adaptive/                   # Adaptive & ML systems
│   │   ├── digital-lens.js         # 8x8 grid-based correction
│   │   ├── digital-lens-ui.js      # Digital lens UI controls
│   │   ├── adaptive-grid.js        # QuadTree dynamic subdivision
│   │   ├── adaptive-ai.js          # AI parameter adjustment
│   │   ├── eye-model.js            # Physical eye model
│   │   ├── smart-feedback.js       # Structured feedback + learning
│   │   ├── ml-optimizer.js         # ML-based optimization
│   │   └── advanced-calibration.js # Extended calibration tests
│   │
│   ├── validation/                 # Testing & validation
│   │   ├── clinical-test.js        # Clinical test mode (3 tests)
│   │   ├── debug-visualizer.js     # Debug visualization overlays
│   │   └── metrics-logger.js       # Analytics and metrics
│   │
│   └── utils/                      # Utility modules
│       └── visual-stabilizer.js    # Visual smoothing & stability
│
├── docs/                           # Documentation
│   └── SYSTEM-OVERVIEW.md          # Complete technical docs
│
└── .kiro/                          # Kiro framework configuration
    └── steering/                   # AI steering documents
        ├── visionaid.md            # Project vision
        ├── product.md              # Product overview
        ├── tech.md                 # Technology stack
        └── structure.md            # Structure guidelines
```

## File Descriptions

### Root Files

- **index.html** - Main HTML entry point with UI structure
- **styles.css** - Complete CSS styling for all components
- **README.md** - Project documentation and quick start guide
- **SYSTEM-OVERVIEW.md** - Detailed technical documentation

### Core Modules (`src/core/`)

| File | Purpose | Key Features |
|------|---------|--------------|
| `script.js` | Main controller | Event binding, filter management, initialization |
| `calibration.js` | Visual tests | Acuity, contrast, astigmatism, eye dominance |
| `eye-tracking.js` | Eye tracking | MediaPipe integration, gaze detection |
| `enhanced-tracking.js` | Tracking enhancement | Smoothing, prediction, moving average |

### Correction Systems (`src/correction/`)

| File | Purpose | Algorithm |
|------|---------|-----------|
| `psf-correction.js` | Optical correction | PSF deconvolution, Wiener filter |
| `frequency-sharpen.js` | Edge sharpening | Sobel detection, directional kernels |
| `csf-sharpen.js` | Frequency-selective | SVG filters, bandpass enhancement |
| `anisotropic-sharpen.js` | Directional sharpening | Asymmetric 5x5 kernels |
| `webgl-lens.js` | GPU rendering | Fragment shaders, real-time processing |

### Adaptive Systems (`src/adaptive/`)

| File | Purpose | Technology |
|------|---------|------------|
| `digital-lens.js` | Regional correction | 8x8 grid, per-region parameters |
| `digital-lens-ui.js` | Lens controls | UI for digital lens system |
| `adaptive-grid.js` | Dynamic grid | QuadTree subdivision |
| `adaptive-ai.js` | AI adjustment | Automatic parameter tuning |
| `eye-model.js` | Eye physics | Distance, pupil, visual field |
| `smart-feedback.js` | Learning system | LocalLearner, hill climbing |
| `ml-optimizer.js` | ML optimization | Regression, feedback loop |
| `advanced-calibration.js` | Extended tests | Detailed calibration |

### Validation (`src/validation/`)

| File | Purpose | Features |
|------|---------|----------|
| `clinical-test.js` | Clinical testing | 3 ophthalmological tests |
| `debug-visualizer.js` | Debug tools | Correction maps, warp fields |
| `metrics-logger.js` | Analytics | Convergence, sensitivity, export |

### Utilities (`src/utils/`)

| File | Purpose | Methods |
|------|---------|---------|
| `visual-stabilizer.js` | Stability | Rate limiting, easing, smoothing |

## Module Dependencies

```
index.html
  ├── styles.css
  └── Scripts (in order):
      ├── calibration.js
      ├── eye-tracking.js
      ├── eye-model.js
      ├── adaptive-grid.js
      ├── adaptive-ai.js
      ├── digital-lens.js
      ├── digital-lens-ui.js
      ├── webgl-lens.js
      ├── advanced-calibration.js
      ├── visual-stabilizer.js
      ├── metrics-logger.js
      ├── smart-feedback.js
      ├── debug-visualizer.js
      ├── anisotropic-sharpen.js
      ├── csf-sharpen.js
      ├── frequency-sharpen.js
      ├── psf-correction.js
      ├── ml-optimizer.js
      ├── enhanced-tracking.js
      ├── clinical-test.js
      └── script.js (main controller)
```

## Data Flow

```
User Input
    ↓
Calibration → Visual Profile
    ↓
Eye Tracking → Gaze Position
    ↓
Correction Systems → Processed Image
    ↓
Adaptive Systems → Parameter Adjustment
    ↓
Validation → Feedback
    ↓
ML Optimizer → Improved Parameters
```

## Key Interfaces

### Global Objects

- `calibration` - Calibration system
- `eyeTracking` - Eye tracking system
- `enhancedTracking` - Enhanced tracking
- `psfCorrection` - PSF correction
- `frequencySharpener` - Frequency sharpening
- `csfSharpener` - CSF sharpening
- `anisotropicSharpener` - Anisotropic sharpening
- `digitalLens` - Digital lens system
- `adaptiveGrid` - Adaptive grid
- `eyeModel` - Eye model
- `smartFeedback` - Smart feedback
- `mlOptimizer` - ML optimizer
- `clinicalTest` - Clinical test mode
- `debugVisualizer` - Debug visualizer
- `metricsLogger` - Metrics logger
- `visualStabilizer` - Visual stabilizer

## Build & Deployment

**No build process required!**

1. All files are vanilla JavaScript
2. No transpilation needed
3. No package manager dependencies
4. Simply open `index.html` in browser

## Development Workflow

1. Edit source files directly
2. Refresh browser to see changes
3. Use browser DevTools for debugging
4. Test with Clinical Test Mode

## Browser Compatibility

- Chrome 90+
- Firefox 88+
- Edge 90+
- Safari 14+ (limited support)

## Performance Considerations

- **Canvas operations**: Optimized for 60 FPS
- **WebGL rendering**: GPU-accelerated
- **Eye tracking**: 30 FPS (MediaPipe)
- **Memory usage**: < 50MB typical

## Future Structure

Potential additions:

```
src/
├── ml/                    # Advanced ML models
│   ├── tensorflow-model.js
│   └── training-data.js
├── export/                # Export functionality
│   ├── profile-export.js
│   └── settings-sync.js
└── tests/                 # Unit tests
    ├── correction.test.js
    └── tracking.test.js
```

---

**Organized structure for maintainability and scalability.**
