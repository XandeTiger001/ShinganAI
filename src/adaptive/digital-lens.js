// Digital Lens System
// 2D correction map with per-region parameters for blur, sharpening, warping, contrast

class DigitalLens {
    constructor(gridSize = 8) {
        this.gridSize = gridSize; // 8x8 grid = 64 regions
        this.canvas = null;
        this.ctx = null;
        this.correctionMap = null;
        this.isActive = false;
        this.profileVersion = 1;
        this.profileHistory = [];
        
        // Mathematical correction object from calibration
        this.visualCorrectionModel = {
            astigmatism: {
                axis: 0,           // degrees (0-180)
                magnitude: 0,      // diopters equivalent (0-3)
                asymmetry: 0       // left-right difference
            },
            blur: {
                tolerance: 1.0,    // blur level user can tolerate
                gradient: 'uniform' // uniform, radial, or custom
            },
            contrast: {
                gamma: 1.0,        // light response curve
                threshold: 0.5,    // minimum visible contrast
                curve: []          // response curve points
            },
            distortion: {
                type: 'none',      // none, keratoconus, irregular
                center: { x: 0.5, y: 0.5 },
                magnitude: 0,
                direction: 0
            }
        };
        
        this.init();
    }

    init() {
        this.createCorrectionMap();
        this.createCanvas();
    }

    // Initialize neutral correction map
    createCorrectionMap() {
        this.correctionMap = [];
        
        for (let y = 0; y < this.gridSize; y++) {
            this.correctionMap[y] = [];
            for (let x = 0; x < this.gridSize; x++) {
                this.correctionMap[y][x] = {
                    // Blur parameters
                    blur: {
                        amount: 0,
                        radius: 0
                    },
                    // Directional sharpening (anisotropic)
                    sharpening: {
                        intensity: 0,
                        angle: 0,        // direction in degrees
                        anisotropy: 0    // 0 = isotropic, 1 = fully directional
                    },
                    // Local warping/displacement
                    warp: {
                        dx: 0,           // x displacement
                        dy: 0,           // y displacement
                        scale: 1.0       // local scale factor
                    },
                    // Local contrast
                    contrast: {
                        multiplier: 1.0,
                        gamma: 1.0,
                        brightness: 0
                    },
                    // Metadata
                    weight: 1.0,         // blend weight
                    locked: false        // prevent auto-adjustment
                };
            }
        }
    }

    createCanvas() {
        // Create offscreen canvas for filter processing
        this.canvas = document.createElement('canvas');
        this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
    }


    // ==========================================
    // CALIBRATION TO DATA CONVERSION
    // ==========================================

    // Convert radial test results to astigmatism axis
    processRadialTest(responses) {
        // responses: array of { angle: degrees, clarity: 0-1 }
        let maxClarity = 0;
        let dominantAxis = 0;
        let minClarity = 1;
        let weakAxis = 0;

        responses.forEach(r => {
            if (r.clarity > maxClarity) {
                maxClarity = r.clarity;
                dominantAxis = r.angle;
            }
            if (r.clarity < minClarity) {
                minClarity = r.clarity;
                weakAxis = r.angle;
            }
        });

        // Astigmatism axis is perpendicular to the clearest direction
        this.visualCorrectionModel.astigmatism.axis = (dominantAxis + 90) % 180;
        this.visualCorrectionModel.astigmatism.magnitude = (maxClarity - minClarity) * 3; // Scale to ~diopters
        
        // Apply to correction map
        this.applyAstigmatismToMap();
        
        return {
            axis: this.visualCorrectionModel.astigmatism.axis,
            magnitude: this.visualCorrectionModel.astigmatism.magnitude,
            clearAxis: dominantAxis,
            blurryAxis: weakAxis
        };
    }

    // Convert letter test to blur tolerance
    processLetterTest(results) {
        // results: { minReadableSize: px, optimalSize: px, blurTolerance: 0-1 }
        const baseSize = 16; // baseline font size
        const sizeRatio = results.minReadableSize / baseSize;
        
        this.visualCorrectionModel.blur.tolerance = 1 / sizeRatio;
        this.visualCorrectionModel.blur.gradient = results.uniformBlur ? 'uniform' : 'radial';
        
        return {
            tolerance: this.visualCorrectionModel.blur.tolerance,
            recommendedFontScale: sizeRatio
        };
    }

    // Convert contrast test to response curve
    processContrastTest(responses) {
        // responses: array of { contrast: 0-1, visible: boolean }
        const curve = [];
        let threshold = 1.0;
        
        responses.sort((a, b) => a.contrast - b.contrast);
        
        responses.forEach(r => {
            curve.push({ x: r.contrast, y: r.visible ? 1 : 0 });
            if (r.visible && r.contrast < threshold) {
                threshold = r.contrast;
            }
        });
        
        // Calculate gamma from curve
        const midpoint = responses.find(r => r.contrast >= 0.5);
        const gamma = midpoint ? Math.log(0.5) / Math.log(midpoint.contrast) : 1.0;
        
        this.visualCorrectionModel.contrast.threshold = threshold;
        this.visualCorrectionModel.contrast.gamma = gamma;
        this.visualCorrectionModel.contrast.curve = curve;
        
        // Apply to correction map
        this.applyContrastToMap();
        
        return {
            threshold,
            gamma,
            curve
        };
    }

    // Apply astigmatism correction to the map
    applyAstigmatismToMap() {
        const { axis, magnitude } = this.visualCorrectionModel.astigmatism;
        
        for (let y = 0; y < this.gridSize; y++) {
            for (let x = 0; x < this.gridSize; x++) {
                const cell = this.correctionMap[y][x];
                
                // Set directional sharpening perpendicular to blur axis
                cell.sharpening.angle = axis;
                cell.sharpening.intensity = magnitude * 0.3;
                cell.sharpening.anisotropy = Math.min(1, magnitude / 2);
            }
        }
    }

    // Apply contrast correction to the map
    applyContrastToMap() {
        const { gamma, threshold } = this.visualCorrectionModel.contrast;
        
        // Boost contrast more in center, less at edges (typical vision pattern)
        for (let y = 0; y < this.gridSize; y++) {
            for (let x = 0; x < this.gridSize; x++) {
                const cell = this.correctionMap[y][x];
                
                // Distance from center
                const cx = (x + 0.5) / this.gridSize - 0.5;
                const cy = (y + 0.5) / this.gridSize - 0.5;
                const dist = Math.sqrt(cx * cx + cy * cy);
                
                // More contrast boost needed at edges if threshold is high
                const edgeFactor = 1 + dist * threshold;
                
                cell.contrast.gamma = gamma;
                cell.contrast.multiplier = 1 + (1 - threshold) * edgeFactor * 0.5;
            }
        }
    }


    // ==========================================
    // ANISOTROPIC SHARPENING (TRUE DIRECTIONAL)
    // ==========================================

    // Create directional sharpening kernel
    createAnisotropicKernel(angle, intensity, anisotropy) {
        // Angle in degrees, convert to radians
        const rad = angle * Math.PI / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        
        // Base Laplacian kernel
        const baseKernel = [
            [0, -1, 0],
            [-1, 4, -1],
            [0, -1, 0]
        ];
        
        // Directional kernel - sharpen along perpendicular to blur axis
        const dirKernel = [
            [-sin * sin, cos * sin, sin * sin],
            [cos * sin, 0, -cos * sin],
            [sin * sin, -cos * sin, -sin * sin]
        ];
        
        // Blend based on anisotropy
        const kernel = [];
        for (let i = 0; i < 3; i++) {
            kernel[i] = [];
            for (let j = 0; j < 3; j++) {
                const iso = baseKernel[i][j];
                const aniso = dirKernel[i][j] * 2;
                kernel[i][j] = (iso * (1 - anisotropy) + aniso * anisotropy) * intensity;
            }
        }
        
        // Normalize center
        kernel[1][1] = 1 - (kernel[0][0] + kernel[0][1] + kernel[0][2] +
                           kernel[1][0] + kernel[1][2] +
                           kernel[2][0] + kernel[2][1] + kernel[2][2]);
        
        return kernel;
    }

    // Apply anisotropic sharpening to image data
    applyAnisotropicSharpening(imageData, region) {
        const { intensity, angle, anisotropy } = region.sharpening;
        
        if (intensity === 0) return imageData;
        
        const kernel = this.createAnisotropicKernel(angle, intensity, anisotropy);
        const width = imageData.width;
        const height = imageData.height;
        const data = imageData.data;
        const output = new Uint8ClampedArray(data);
        
        for (let y = 1; y < height - 1; y++) {
            for (let x = 1; x < width - 1; x++) {
                for (let c = 0; c < 3; c++) { // RGB channels
                    let sum = 0;
                    for (let ky = -1; ky <= 1; ky++) {
                        for (let kx = -1; kx <= 1; kx++) {
                            const idx = ((y + ky) * width + (x + kx)) * 4 + c;
                            sum += data[idx] * kernel[ky + 1][kx + 1];
                        }
                    }
                    const idx = (y * width + x) * 4 + c;
                    output[idx] = Math.max(0, Math.min(255, sum));
                }
            }
        }
        
        return new ImageData(output, width, height);
    }

    // ==========================================
    // LOCAL WARPING (DISPLACEMENT MAP)
    // ==========================================

    // Create displacement map from correction map
    createDisplacementMap(width, height) {
        const map = {
            dx: new Float32Array(width * height),
            dy: new Float32Array(width * height)
        };
        
        const cellWidth = width / this.gridSize;
        const cellHeight = height / this.gridSize;
        
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                // Find grid cell
                const gx = Math.floor(x / cellWidth);
                const gy = Math.floor(y / cellHeight);
                
                // Bilinear interpolation between cells
                const fx = (x % cellWidth) / cellWidth;
                const fy = (y % cellHeight) / cellHeight;
                
                const warp = this.interpolateWarp(gx, gy, fx, fy);
                
                const idx = y * width + x;
                map.dx[idx] = warp.dx;
                map.dy[idx] = warp.dy;
            }
        }
        
        return map;
    }

    // Bilinear interpolation of warp values
    interpolateWarp(gx, gy, fx, fy) {
        const getWarp = (x, y) => {
            x = Math.max(0, Math.min(this.gridSize - 1, x));
            y = Math.max(0, Math.min(this.gridSize - 1, y));
            return this.correctionMap[y][x].warp;
        };
        
        const w00 = getWarp(gx, gy);
        const w10 = getWarp(gx + 1, gy);
        const w01 = getWarp(gx, gy + 1);
        const w11 = getWarp(gx + 1, gy + 1);
        
        return {
            dx: (w00.dx * (1 - fx) * (1 - fy) +
                 w10.dx * fx * (1 - fy) +
                 w01.dx * (1 - fx) * fy +
                 w11.dx * fx * fy),
            dy: (w00.dy * (1 - fx) * (1 - fy) +
                 w10.dy * fx * (1 - fy) +
                 w01.dy * (1 - fx) * fy +
                 w11.dy * fx * fy),
            scale: (w00.scale * (1 - fx) * (1 - fy) +
                    w10.scale * fx * (1 - fy) +
                    w01.scale * (1 - fx) * fy +
                    w11.scale * fx * fy)
        };
    }

    // Apply displacement map to image
    applyDisplacementMap(imageData, displacementMap) {
        const width = imageData.width;
        const height = imageData.height;
        const srcData = imageData.data;
        const output = new Uint8ClampedArray(srcData.length);
        
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const idx = y * width + x;
                
                // Get displacement
                const dx = displacementMap.dx[idx];
                const dy = displacementMap.dy[idx];
                
                // Source coordinates
                const sx = x + dx;
                const sy = y + dy;
                
                // Bilinear sampling
                const color = this.bilinearSample(srcData, width, height, sx, sy);
                
                const outIdx = idx * 4;
                output[outIdx] = color.r;
                output[outIdx + 1] = color.g;
                output[outIdx + 2] = color.b;
                output[outIdx + 3] = color.a;
            }
        }
        
        return new ImageData(output, width, height);
    }

    bilinearSample(data, width, height, x, y) {
        const x0 = Math.floor(x);
        const y0 = Math.floor(y);
        const x1 = Math.min(x0 + 1, width - 1);
        const y1 = Math.min(y0 + 1, height - 1);
        
        const fx = x - x0;
        const fy = y - y0;
        
        const getPixel = (px, py) => {
            px = Math.max(0, Math.min(width - 1, px));
            py = Math.max(0, Math.min(height - 1, py));
            const idx = (py * width + px) * 4;
            return { r: data[idx], g: data[idx + 1], b: data[idx + 2], a: data[idx + 3] };
        };
        
        const p00 = getPixel(x0, y0);
        const p10 = getPixel(x1, y0);
        const p01 = getPixel(x0, y1);
        const p11 = getPixel(x1, y1);
        
        return {
            r: p00.r * (1 - fx) * (1 - fy) + p10.r * fx * (1 - fy) + p01.r * (1 - fx) * fy + p11.r * fx * fy,
            g: p00.g * (1 - fx) * (1 - fy) + p10.g * fx * (1 - fy) + p01.g * (1 - fx) * fy + p11.g * fx * fy,
            b: p00.b * (1 - fx) * (1 - fy) + p10.b * fx * (1 - fy) + p01.b * (1 - fx) * fy + p11.b * fx * fy,
            a: p00.a * (1 - fx) * (1 - fy) + p10.a * fx * (1 - fy) + p01.a * (1 - fx) * fy + p11.a * fx * fy
        };
    }


    // ==========================================
    // HUMAN FEEDBACK LOOP (ITERATIVE TRAINING)
    // ==========================================

    startFeedbackLoop() {
        this.feedbackSession = {
            startTime: Date.now(),
            iterations: 0,
            improvements: [],
            currentTest: null
        };
        
        this.showFeedbackUI();
        this.generateMicroVariation();
    }

    // Generate small random variation to test
    generateMicroVariation() {
        // Select random region to modify
        const rx = Math.floor(Math.random() * this.gridSize);
        const ry = Math.floor(Math.random() * this.gridSize);
        const region = this.correctionMap[ry][rx];
        
        // Select random parameter to vary
        const params = ['sharpening.intensity', 'sharpening.angle', 'contrast.multiplier', 'warp.dx', 'warp.dy'];
        const param = params[Math.floor(Math.random() * params.length)];
        
        // Store original value
        const [category, prop] = param.split('.');
        const originalValue = region[category][prop];
        
        // Generate variation
        let variation;
        switch (param) {
            case 'sharpening.intensity':
                variation = originalValue + (Math.random() - 0.5) * 0.1;
                variation = Math.max(0, Math.min(1, variation));
                break;
            case 'sharpening.angle':
                variation = originalValue + (Math.random() - 0.5) * 20;
                variation = ((variation % 180) + 180) % 180;
                break;
            case 'contrast.multiplier':
                variation = originalValue + (Math.random() - 0.5) * 0.2;
                variation = Math.max(0.5, Math.min(2, variation));
                break;
            case 'warp.dx':
            case 'warp.dy':
                variation = originalValue + (Math.random() - 0.5) * 2;
                variation = Math.max(-10, Math.min(10, variation));
                break;
        }
        
        // Apply variation
        region[category][prop] = variation;
        
        // Store test info
        this.feedbackSession.currentTest = {
            regionX: rx,
            regionY: ry,
            parameter: param,
            originalValue: originalValue,
            newValue: variation,
            timestamp: Date.now()
        };
        
        // Apply to display
        this.applyToDisplay();
        
        // Show feedback prompt
        this.promptFeedback();
    }

    // Record user feedback
    recordFeedback(isBetter) {
        const test = this.feedbackSession.currentTest;
        if (!test) return;
        
        const region = this.correctionMap[test.regionY][test.regionX];
        const [category, prop] = test.parameter.split('.');
        
        if (isBetter) {
            // Keep the change, reinforce direction
            this.feedbackSession.improvements.push({
                ...test,
                feedback: 'better',
                kept: true
            });
            
            // Potentially extend to neighboring regions
            this.propagateImprovement(test.regionX, test.regionY, test.parameter, test.newValue - test.originalValue);
        } else {
            // Revert the change
            region[category][prop] = test.originalValue;
            
            this.feedbackSession.improvements.push({
                ...test,
                feedback: 'worse',
                kept: false
            });
        }
        
        this.feedbackSession.iterations++;
        this.applyToDisplay();
        
        // Continue or finish
        if (this.feedbackSession.iterations < 20) {
            setTimeout(() => this.generateMicroVariation(), 500);
        } else {
            this.finishFeedbackSession();
        }
    }

    // Propagate successful change to neighbors (with decay)
    propagateImprovement(cx, cy, param, delta) {
        const [category, prop] = param.split('.');
        const decay = 0.5;
        
        const neighbors = [
            [cx - 1, cy], [cx + 1, cy],
            [cx, cy - 1], [cx, cy + 1]
        ];
        
        neighbors.forEach(([nx, ny]) => {
            if (nx >= 0 && nx < this.gridSize && ny >= 0 && ny < this.gridSize) {
                const neighbor = this.correctionMap[ny][nx];
                if (!neighbor.locked) {
                    neighbor[category][prop] += delta * decay;
                }
            }
        });
    }

    finishFeedbackSession() {
        // Save profile version
        this.saveProfileVersion();
        
        // Show summary
        const improvements = this.feedbackSession.improvements.filter(i => i.kept).length;
        const total = this.feedbackSession.iterations;
        
        this.showFeedbackSummary(improvements, total);
        this.feedbackSession = null;
    }

    // ==========================================
    // PROFILE VERSIONING
    // ==========================================

    saveProfileVersion() {
        const profile = {
            version: this.profileVersion++,
            timestamp: Date.now(),
            correctionMap: JSON.parse(JSON.stringify(this.correctionMap)),
            visualCorrectionModel: JSON.parse(JSON.stringify(this.visualCorrectionModel))
        };
        
        this.profileHistory.push(profile);
        
        // Keep last 10 versions
        if (this.profileHistory.length > 10) {
            this.profileHistory.shift();
        }
        
        // Save to localStorage
        localStorage.setItem('digitalLensProfile', JSON.stringify({
            current: profile,
            history: this.profileHistory
        }));
        
        return profile.version;
    }

    loadProfile(version = null) {
        const saved = localStorage.getItem('digitalLensProfile');
        if (!saved) return false;
        
        const data = JSON.parse(saved);
        
        if (version !== null) {
            const profile = data.history.find(p => p.version === version);
            if (profile) {
                this.correctionMap = profile.correctionMap;
                this.visualCorrectionModel = profile.visualCorrectionModel;
                return true;
            }
        } else {
            this.correctionMap = data.current.correctionMap;
            this.visualCorrectionModel = data.current.visualCorrectionModel;
            this.profileHistory = data.history || [];
            this.profileVersion = data.current.version + 1;
            return true;
        }
        
        return false;
    }

    revertToVersion(version) {
        if (this.loadProfile(version)) {
            this.applyToDisplay();
            return true;
        }
        return false;
    }
