// Eye Model Lite - Simplified Physical Model
// Adjusts corrections based on eye physics and gaze position

class EyeModelLite {
    constructor() {
        // Physical parameters (estimated/calibrated)
        this.params = {
            screenDistance: 60,      // cm from screen
            screenWidth: 50,         // cm physical screen width
            screenHeight: 30,        // cm physical screen height
            pupilSize: 4,            // mm average pupil diameter
            eyeSeparation: 6.3,      // cm between eyes
            dominantEye: 'right',    // left, right, or balanced
            visualFieldH: 120,       // horizontal visual field degrees
            visualFieldV: 90,        // vertical visual field degrees
            fovealRadius: 2,         // degrees of sharp central vision
            nearPoint: 25,           // cm minimum focus distance
            accommodationRange: 4    // diopters of focus adjustment
        };

        // Correction model
        this.correction = {
            astigmatismAxis: 0,      // degrees
            astigmatismPower: 0,     // diopters equivalent
            sphericalError: 0,       // myopia (-) or hyperopia (+)
            keratoconusApex: null    // {x, y} if present
        };

        // Current gaze state
        this.gaze = {
            x: 0.5,
            y: 0.5,
            depth: 60,               // estimated focus depth cm
            vergence: 0              // eye convergence angle
        };

        // Derived values (computed)
        this.derived = {
            pixelsPerDegree: 0,
            fovealPixelRadius: 0,
            parallaxOffset: { left: 0, right: 0 }
        };

        this.computeDerived();
    }

    // ==========================================
    // PHYSICAL CALCULATIONS
    // ==========================================

    computeDerived() {
        const p = this.params;
        
        // Pixels per degree of visual angle
        const screenDiagonalCm = Math.sqrt(p.screenWidth ** 2 + p.screenHeight ** 2);
        const viewAngle = 2 * Math.atan(screenDiagonalCm / (2 * p.screenDistance)) * 180 / Math.PI;
        const screenDiagonalPx = Math.sqrt(window.innerWidth ** 2 + window.innerHeight ** 2);
        this.derived.pixelsPerDegree = screenDiagonalPx / viewAngle;
        
        // Foveal region in pixels
        this.derived.fovealPixelRadius = p.fovealRadius * this.derived.pixelsPerDegree;
        
        // Parallax for each eye
        this.updateParallax();
    }

    updateParallax() {
        const p = this.params;
        const halfSep = p.eyeSeparation / 2;
        
        // Parallax offset based on screen distance
        const parallaxAngle = Math.atan(halfSep / p.screenDistance);
        const parallaxPx = Math.tan(parallaxAngle) * this.derived.pixelsPerDegree;
        
        this.derived.parallaxOffset = {
            left: -parallaxPx,
            right: parallaxPx
        };
    }

    // ==========================================
    // GAZE-BASED ADJUSTMENTS
    // ==========================================

    updateGaze(screenX, screenY) {
        this.gaze.x = screenX;
        this.gaze.y = screenY;
        
        // Estimate vergence based on assumed focus depth
        this.gaze.vergence = this.calculateVergence(this.gaze.depth);
        
        return this.getGazeAdjustments();
    }

    calculateVergence(depthCm) {
        // Vergence angle in degrees
        const halfSep = this.params.eyeSeparation / 2;
        return Math.atan(halfSep / depthCm) * 180 / Math.PI * 2;
    }

    getGazeAdjustments() {
        const adjustments = {
            warpIntensity: 1.0,
            sharpenIntensity: 1.0,
            contrastBoost: 1.0,
            fovealCenter: { x: this.gaze.x, y: this.gaze.y },
            peripheralFalloff: this.calculatePeripheralFalloff()
        };

        // Reduce correction intensity in periphery
        adjustments.peripheralFalloff = this.calculatePeripheralFalloff();
        
        // Adjust for eye dominance
        if (this.params.dominantEye !== 'balanced') {
            adjustments.dominanceOffset = this.calculateDominanceOffset();
        }

        // Parallax compensation
        adjustments.parallax = this.calculateParallaxCompensation();

        return adjustments;
    }

    calculatePeripheralFalloff() {
        // Returns a function that gives falloff factor at any screen position
        const fovealRadius = this.derived.fovealPixelRadius / window.innerWidth;
        const gazeX = this.gaze.x;
        const gazeY = this.gaze.y;

        return (x, y) => {
            const dx = x - gazeX;
            const dy = y - gazeY;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            // Gaussian falloff from fovea
            if (dist < fovealRadius) return 1.0;
            
            const falloff = Math.exp(-Math.pow((dist - fovealRadius) / 0.3, 2));
            return Math.max(0.2, falloff); // Minimum 20% correction in periphery
        };
    }

    calculateDominanceOffset() {
        const dom = this.params.dominantEye;
        const offset = this.derived.parallaxOffset[dom] || 0;
        
        return {
            x: offset / window.innerWidth,
            y: 0,
            strength: 0.3 // 30% bias toward dominant eye view
        };
    }

    calculateParallaxCompensation() {
        // Compensate for binocular parallax at current gaze point
        const depth = this.gaze.depth;
        const screenDist = this.params.screenDistance;
        
        // If looking at screen depth, no compensation needed
        if (Math.abs(depth - screenDist) < 5) {
            return { left: 0, right: 0 };
        }
        
        // Calculate disparity
        const disparity = (1 / depth - 1 / screenDist) * this.params.eyeSeparation;
        const disparityPx = disparity * this.derived.pixelsPerDegree;
        
        return {
            left: -disparityPx / 2,
            right: disparityPx / 2
        };
    }


    // ==========================================
    // SCREEN GEOMETRY
    // ==========================================

    screenToVisualAngle(screenX, screenY) {
        const p = this.params;
        const physX = (screenX - 0.5) * p.screenWidth;
        const physY = (screenY - 0.5) * p.screenHeight;
        
        return {
            h: Math.atan(physX / p.screenDistance) * 180 / Math.PI,
            v: Math.atan(physY / p.screenDistance) * 180 / Math.PI
        };
    }

    visualAngleToScreen(angleH, angleV) {
        const p = this.params;
        const physX = Math.tan(angleH * Math.PI / 180) * p.screenDistance;
        const physY = Math.tan(angleV * Math.PI / 180) * p.screenDistance;
        
        return {
            x: physX / p.screenWidth + 0.5,
            y: physY / p.screenHeight + 0.5
        };
    }

    isInVisualField(screenX, screenY) {
        const angle = this.screenToVisualAngle(screenX, screenY);
        return Math.abs(angle.h) <= this.params.visualFieldH / 2 &&
               Math.abs(angle.v) <= this.params.visualFieldV / 2;
    }

    // ==========================================
    // CALIBRATION HELPERS
    // ==========================================

    estimateScreenDistance(knownSizeCm, measuredPixels) {
        const ppi = window.devicePixelRatio * 96;
        const measuredCm = measuredPixels / ppi * 2.54;
        const ratio = knownSizeCm / measuredCm;
        
        this.params.screenDistance = 60 * ratio;
        this.computeDerived();
        
        return this.params.screenDistance;
    }

    setDominantEye(eye) {
        this.params.dominantEye = eye;
        this.updateParallax();
    }

    // ==========================================
    // EXPORT FOR SHADER
    // ==========================================

    getShaderUniforms() {
        const adj = this.getGazeAdjustments();
        
        return {
            u_gazeCenter: [this.gaze.x, this.gaze.y],
            u_fovealRadius: this.derived.fovealPixelRadius / window.innerWidth,
            u_parallaxLeft: adj.parallax.left / window.innerWidth,
            u_parallaxRight: adj.parallax.right / window.innerWidth,
            u_dominanceOffset: adj.dominanceOffset?.x || 0,
            u_astigmatismAxis: this.correction.astigmatismAxis,
            u_astigmatismPower: this.correction.astigmatismPower,
            u_sphericalError: this.correction.sphericalError
        };
    }

    // Generate correction texture based on eye model
    generateCorrectionTexture(size = 64) {
        const data = new Float32Array(size * size * 4);
        
        for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
                const nx = x / size;
                const ny = y / size;
                const correction = this.getCorrectionAtPoint(nx, ny);
                const idx = (y * size + x) * 4;
                
                data[idx + 0] = 0.5 + correction.warpX * 10;
                data[idx + 1] = 0.5 + correction.warpY * 10;
                data[idx + 2] = correction.sharpen;
                data[idx + 3] = correction.contrast - 1;
            }
        }
        
        return data;
    }

    getStats() {
        return {
            screenDistance: this.params.screenDistance,
            pixelsPerDegree: this.derived.pixelsPerDegree,
            fovealRadius: this.derived.fovealPixelRadius,
            dominantEye: this.params.dominantEye,
            sphericalError: this.correction.sphericalError,
            astigmatism: {
                axis: this.correction.astigmatismAxis,
                power: this.correction.astigmatismPower
            }
        };
    }
}

const eyeModel = new EyeModelLite();
