# VisionAid System Overview

## Browser-Based Visual Assistance for Myopia and Astigmatism

### Core Philosophy
**Optical correction, not cosmetic filtering**
- PSF-based deconvolution (inverse of eye's blur function)
- Frequency-selective enhancement (targets text edges, suppresses noise)
- Content-adaptive processing (aggressive on text, gentle on smooth regions)

---

## System Architecture

### 1. **Calibration System** (`calibration.js`)
- Visual acuity test (letter sizes)
- Contrast sensitivity measurement
- Astigmatism detection (radial lines)
- Eye dominance test
- Generates personalized visual profile

### 2. **Eye Tracking** (`eye-tracking.js`, `enhanced-tracking.js`)
- MediaPipe Face Mesh integration
- Real-time gaze position detection
- Smoothed tracking (moving average, 5-frame window)
- Gaze prediction (linear extrapolation)
- Head pose estimation

### 3. **Optical Correction Systems**

#### A. **PSF Correction** (`psf-correction.js`)
**Point Spread Function based vision correction**
- Elliptical PSF model: `PSF(x,y) = exp(-(x'²/2σₓ² + y'²/2σᵧ²))`
- Parameters: σₓ (major axis), σᵧ (minor axis), θ (angle)
- Wiener deconvolution with regularization
- Anti-ringing via gain limiting
- Content-adaptive: text boost, smooth region preservation

#### B. **Frequency Sharpening** (`frequency-sharpen.js`)
**Canvas-based with edge detection**
- Sobel edge detection (identifies text)
- Box blur frequency separation (low-pass filter)
- Directional sharpening kernel (anisotropic)
- Edge-aware intensity scaling
- Inverse mode (flip compensation direction)

#### C. **CSF Sharpening** (`csf-sharpen.js`)
**Contrast Sensitivity Function inspired**
- SVG filter-based frequency decomposition
- Low freq: pass through
- Mid freq: enhance (text edges)
- High freq: suppress (noise)
- Anisotropic application

#### D. **Anisotropic Sharpening** (`anisotropic-sharpen.js`)
**Strongly asymmetric directional kernels**
- 5x5 kernel with directional bias
- Strong along astigmatism axis (0.35 weight)
- Weak perpendicular (0.03 weight)
- Test pattern with small text and lines

### 4. **Adaptive Systems**

#### **Digital Lens** (`digital-lens.js`, `digital-lens-ui.js`)
- 8x8 screen region grid
- Per-region correction parameters
- Calibration-to-data conversion
- Human feedback loop (better/worse)
- Profile versioning

#### **Adaptive Grid** (`adaptive-grid.js`)
- QuadTree-based dynamic subdivision
- 8x8 base → up to 64x64 resolution
- Subdivides based on:
  - Gaze heatmap
  - Distortion map
  - Feedback sensitivity

#### **Eye Model** (`eye-model.js`)
- Physical parameters (screen distance, pupil size)
- Visual field calculation
- Foveal radius estimation
- Parallax compensation
- Peripheral falloff

### 5. **AI & Machine Learning**

#### **Adaptive AI** (`adaptive-ai.js`)
- Anisotropic sharpening adjustment
- Geometric warp for keratoconus
- Local contrast modification
- Text edge enhancement
- Feedback loop with versioning

#### **Smart Feedback** (`smart-feedback.js`)
- Structured feedback (quality/location/aspect)
- LocalLearner with hill climbing + momentum
- Region-based parameter optimization
- Gradient estimation and velocity tracking
- Neighbor propagation

#### **ML Optimizer** (`ml-optimizer.js`)
- Lightweight regression for parameter tuning
- Hill climbing optimization
- Feedback history (50 samples)
- Automatic parameter suggestion
- Export training data

### 6. **Validation & Testing**

#### **Clinical Test Mode** (`clinical-test.js`)
**Ophthalmological-style validation**
- **Test A: Acuity** - Letters at 9-12px (myopia)
- **Test B: Astigmatism** - Radial pattern (24 lines)
- **Test C: Ghosting** - High contrast edge clarity
- Lens ON/OFF toggle for direct comparison
- Black background (clinical environment)

#### **Debug Visualizer** (`debug-visualizer.js`)
- Correction map visualization
- Warp field display
- Astigmatic axis overlay
- Adaptive grid structure

#### **Metrics Logger** (`metrics-logger.js`)
- Convergence tracking
- Region sensitivity analysis
- Parameter statistics
- Export to JSON/CSV

### 7. **Stability & Performance**

#### **Visual Stabilizer** (`visual-stabilizer.js`)
- Rate limiting (max changes per frame)
- Temporal easing (smooth transitions)
- Spring-damper smoothing
- Anti-fatigue protection

#### **WebGL Lens** (`webgl-lens.js`)
- GPU-accelerated rendering
- Fragment shader pipeline
- Anisotropic sharpening
- Local warping
- Contrast/gamma adjustment

---

## Key Innovations

### 1. **PSF-Based Correction**
Unlike cosmetic sharpening, this applies the **inverse of the eye's blur function**:
```
Corrected_Image = Deconvolution(Blurred_Image, PSF_of_eye)
```
This is what prescription glasses do optically.

### 2. **Content-Adaptive Processing**
- **Text**: Aggressive correction (high frequency enhancement)
- **Faces**: Gentle treatment (preserve smooth regions)
- **Background**: Minimal processing
Real glasses can't do this - digital advantage!

### 3. **Frequency-Selective Enhancement**
Not global sharpening. Targets specific frequency bands:
- Low freq (< 2 cpd): Pass through
- Mid freq (2-12 cpd): Enhance (text edges live here)
- High freq (> 12 cpd): Suppress (noise reduction)

### 4. **Clinical Validation**
Inspired by ophthalmological exams:
- Objective measurements (acuity, astigmatism, ghosting)
- Direct ON/OFF comparison
- Perceptual validation, not aesthetic

### 5. **ML-Based Optimization**
- Learns from user feedback
- Automatic parameter adjustment
- Hill climbing with momentum
- Converges to optimal settings

---

## Technical Stack

- **Frontend**: Pure JavaScript (no frameworks)
- **Eye Tracking**: MediaPipe Face Mesh
- **Rendering**: Canvas 2D, SVG Filters, WebGL
- **ML**: Lightweight regression (no TensorFlow.js dependency)
- **Storage**: LocalStorage for profiles and training data

---

## Usage Workflow

1. **Initial Calibration** → Visual profile generation
2. **Enable Eye Tracking** (optional) → Gaze-based adaptation
3. **Choose Correction Mode**:
   - PSF Correction (optical)
   - Frequency Sharpening (edge-aware)
   - CSF Sharpening (frequency-selective)
4. **Adjust Parameters**:
   - Astigmatism axis (0-180°)
   - Strength/eccentricity
   - Text aggressiveness
5. **Validate with Clinical Tests**:
   - Toggle lens ON/OFF
   - Observe acuity, astigmatism, ghosting
6. **Provide Feedback** → ML optimization
7. **Save Profile** → Reuse settings

---

## Validation Criteria

**Not "Does it look nice?" but:**
- Has ghosting decreased or changed direction?
- Are letters M, N, E more stable?
- Do parallel lines stop duplicating?
- Is there less visual strain after use?
- Can you read smaller text (9-10px)?

---

## File Structure

```
.
├── index.html                    # Main UI
├── styles.css                    # All styles
├── script.js                     # Main controller
│
├── calibration.js                # Initial visual tests
├── eye-tracking.js               # MediaPipe integration
├── enhanced-tracking.js          # Smoothing & prediction
│
├── psf-correction.js             # PSF deconvolution
├── frequency-sharpen.js          # Edge-aware sharpening
├── csf-sharpen.js                # Frequency-selective
├── anisotropic-sharpen.js        # Directional kernels
│
├── digital-lens.js               # Grid-based correction
├── digital-lens-ui.js            # Lens UI controls
├── adaptive-grid.js              # QuadTree subdivision
├── eye-model.js                  # Physical eye model
├── webgl-lens.js                 # GPU rendering
│
├── adaptive-ai.js                # AI parameter adjustment
├── smart-feedback.js             # Structured feedback + learning
├── ml-optimizer.js               # ML-based optimization
│
├── clinical-test.js              # Validation tests
├── debug-visualizer.js           # Debug overlays
├── metrics-logger.js             # Analytics
├── visual-stabilizer.js          # Smoothing & stability
│
└── advanced-calibration.js       # Extended calibration
```

---

## Future Enhancements

1. **Full TensorFlow.js Integration** - Deep learning for parameter optimization
2. **Iris Tracking** - More precise gaze estimation
3. **Blink Detection** - Pause corrections during blinks
4. **Multi-Monitor Support** - Per-screen calibration
5. **Profile Sharing** - Community-sourced optimal settings
6. **WebXR Integration** - VR/AR headset support

---

## Disclaimer

This is an assistive tool for screen readability, not a medical device. It does not replace prescription glasses or professional eye care. No medical or clinical claims are made.

---

**Built with Kiro workflows and documented decision-making.**
