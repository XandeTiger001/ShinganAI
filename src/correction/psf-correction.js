// PSF-Based Vision Correction
// Point Spread Function deconvolution for astigmatism
// Simulates digital corrective lens

class PSFCorrection {
    constructor() {
        this.enabled = false;
        this.axis = 0; // 0-180 degrees
        this.eccentricity = 0.5; // 0-1 (ellipse shape)
        this.textAggressiveness = 1.0; // 0-2
        this.beforeAfter = false;
        
        this.canvas = null;
        this.ctx = null;
        this.overlayCanvas = null;
        this.overlayCtx = null;
    }

    setAxis(axis) {
        this.axis = Math.max(0, Math.min(180, axis));
        if (this.enabled) this.process();
    }

    setEccentricity(ecc) {
        this.eccentricity = Math.max(0, Math.min(1, ecc));
        if (this.enabled) this.process();
    }

    setTextAggressiveness(aggr) {
        this.textAggressiveness = Math.max(0, Math.min(2, aggr));
        if (this.enabled) this.process();
    }

    setBeforeAfter(enabled) {
        this.beforeAfter = enabled;
        if (this.enabled) this.process();
    }

    // Main processing pipeline
    process() {
        console.log('PSF Correction process() called', {
            enabled: this.enabled,
            axis: this.axis,
            eccentricity: this.eccentricity,
            textAggressiveness: this.textAggressiveness
        });

        if (!this.enabled) {
            this.removeOverlay();
            return;
        }

        const contentArea = document.getElementById('content-area');
        if (!contentArea) {
            console.warn('PSF: content-area not found');
            return;
        }

        this.setupCanvases(contentArea);
        this.captureContent(contentArea);
        this.applyPSFCorrection();
        this.displayResult();
        
        console.log('PSF Correction applied successfully');
    }

    setupCanvases(contentArea) {
        const rect = contentArea.getBoundingClientRect();
        const w = Math.floor(rect.width);
        const h = Math.floor(rect.height);

        if (!this.canvas) {
            this.canvas = document.createElement('canvas');
            this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
        }

        if (!this.overlayCanvas) {
            this.overlayCanvas = document.createElement('canvas');
            this.overlayCanvas.id = 'psf-correction-overlay';
            this.overlayCanvas.style.cssText = `
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                pointer-events: none;
                z-index: 20;
                mix-blend-mode: ${this.beforeAfter ? 'normal' : 'multiply'};
            `;
            this.overlayCtx = this.overlayCanvas.getContext('2d');
            contentArea.style.position = 'relative';
            contentArea.appendChild(this.overlayCanvas);
        }

        this.canvas.width = w;
        this.canvas.height = h;
        this.overlayCanvas.width = w;
        this.overlayCanvas.height = h;
    }

    captureContent(contentArea) {
        const rect = contentArea.getBoundingClientRect();
        
        // Clear canvas
        this.ctx.fillStyle = '#ffffff';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw text content
        const textElements = contentArea.querySelectorAll('p, h1, h2, h3, h4, li, td, th');
        this.ctx.fillStyle = '#000000';
        this.ctx.font = '14px Arial';
        
        let y = 20;
        textElements.forEach(el => {
            const text = el.textContent.trim();
            if (text && y < this.canvas.height - 20) {
                this.ctx.fillText(text.substring(0, 100), 10, y);
                y += 22;
            }
        });
    }

    // Core PSF correction algorithm
    applyPSFCorrection() {
        const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
        const data = imageData.data;
        const w = this.canvas.width;
        const h = this.canvas.height;

        // Convert to grayscale
        const gray = new Float32Array(w * h);
        for (let i = 0; i < w * h; i++) {
            const idx = i * 4;
            gray[i] = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
        }

        // Generate elliptical PSF kernel
        const psf = this.generateEllipticalPSF();
        
        // Apply simplified Wiener deconvolution
        const corrected = this.wienerDeconvolution(gray, psf, w, h);

        // Apply back to image
        for (let i = 0; i < w * h; i++) {
            const idx = i * 4;
            const val = Math.max(0, Math.min(255, corrected[i]));
            data[idx] = val;
            data[idx + 1] = val;
            data[idx + 2] = val;
        }

        this.overlayCtx.putImageData(imageData, 0, 0);
    }

    // Generate elliptical PSF based on astigmatism parameters
    generateEllipticalPSF() {
        const size = 11; // 11x11 kernel
        const center = Math.floor(size / 2);
        const psf = [];
        
        const rad = (this.axis * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        
        // Sigma values based on eccentricity
        const sigmaX = 1.8 + this.eccentricity * 1.2; // Along axis
        const sigmaY = 0.6 + (1 - this.eccentricity) * 0.8; // Perpendicular
        
        let sum = 0;
        
        for (let y = 0; y < size; y++) {
            psf[y] = [];
            for (let x = 0; x < size; x++) {
                const dx = x - center;
                const dy = y - center;
                
                // Rotate coordinates
                const rx = dx * cos - dy * sin;
                const ry = dx * sin + dy * cos;
                
                // Elliptical Gaussian
                const value = Math.exp(-(rx * rx) / (2 * sigmaX * sigmaX) - (ry * ry) / (2 * sigmaY * sigmaY));
                psf[y][x] = value;
                sum += value;
            }
        }
        
        // Normalize
        for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
                psf[y][x] /= sum;
            }
        }
        
        return psf;
    }

    // Simplified Wiener deconvolution
    wienerDeconvolution(input, psf, w, h) {
        const output = new Float32Array(w * h);
        const psfSize = psf.length;
        const psfCenter = Math.floor(psfSize / 2);
        
        // Noise parameter (controls ringing)
        const K = 0.01;
        
        // Edge detection for content-adaptive processing
        const edges = this.detectEdges(input, w, h);
        
        for (let y = psfCenter; y < h - psfCenter; y++) {
            for (let x = psfCenter; x < w - psfCenter; x++) {
                const idx = y * w + x;
                const edgeStrength = edges[idx];
                
                // Text aggressiveness: higher on edges
                const aggr = this.textAggressiveness * (0.5 + edgeStrength * 0.5);
                
                let sum = 0;
                let weightSum = 0;
                
                // Apply inverse PSF (simplified)
                for (let ky = 0; ky < psfSize; ky++) {
                    for (let kx = 0; kx < psfSize; kx++) {
                        const xx = x + (kx - psfCenter);
                        const yy = y + (ky - psfCenter);
                        
                        if (xx >= 0 && xx < w && yy >= 0 && yy < h) {
                            const psfVal = psf[ky][kx];
                            
                            // Inverse weight with regularization
                            const weight = psfVal / (psfVal * psfVal + K);
                            
                            sum += input[yy * w + xx] * weight * aggr;
                            weightSum += weight * aggr;
                        }
                    }
                }
                
                output[idx] = weightSum > 0 ? sum / weightSum : input[idx];
                
                // Clamp to prevent ringing
                output[idx] = Math.max(0, Math.min(255, output[idx]));
            }
        }
        
        return output;
    }

    // Simple edge detection for content-adaptive processing
    detectEdges(input, w, h) {
        const edges = new Float32Array(w * h);
        
        for (let y = 1; y < h - 1; y++) {
            for (let x = 1; x < w - 1; x++) {
                const idx = y * w + x;
                
                // Simple gradient magnitude
                const gx = Math.abs(input[idx + 1] - input[idx - 1]);
                const gy = Math.abs(input[idx + w] - input[idx - w]);
                const magnitude = Math.sqrt(gx * gx + gy * gy);
                
                edges[idx] = Math.min(1.0, magnitude / 100);
            }
        }
        
        return edges;
    }

    displayResult() {
        // Result is already in overlayCanvas
    }

    removeOverlay() {
        if (this.overlayCanvas && this.overlayCanvas.parentNode) {
            this.overlayCtx.clearRect(0, 0, this.overlayCanvas.width, this.overlayCanvas.height);
        }
    }
}

const psfCorrection = new PSFCorrection();
