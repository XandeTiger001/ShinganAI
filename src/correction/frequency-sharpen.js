// Frequency-Aware Anisotropic Sharpening
// Canvas-based with edge detection and directional kernels

class FrequencySharpener {
    constructor() {
        this.enabled = false;
        this.angle = 0; // 0-180 degrees
        this.strength = 1.0; // 0-2
        this.exaggerate = false; // Validation mode
        this.inverseMode = false; // Flip sharpening direction
        
        this.canvas = null;
        this.ctx = null;
        this.overlayCanvas = null;
        this.overlayCtx = null;
        
        this.testPattern = null;
    }

    setAngle(angle) {
        this.angle = Math.max(0, Math.min(180, angle));
        this.process();
    }

    setStrength(strength) {
        this.strength = Math.max(0, Math.min(2, strength));
        this.process();
    }

    setExaggerate(exaggerate) {
        this.exaggerate = exaggerate;
        this.process();
    }

    setInverseMode(inverse) {
        this.inverseMode = inverse;
        this.process();
    }

    // Main processing pipeline
    process() {
        if (!this.enabled || this.strength === 0) {
            this.removeOverlay();
            return;
        }

        const contentArea = document.getElementById('content-area');
        if (!contentArea) return;

        this.setupCanvases(contentArea);
        this.captureContent(contentArea);
        this.applyFrequencySharpening();
        this.displayResult();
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
            this.overlayCanvas.id = 'freq-sharpen-overlay';
            this.overlayCanvas.style.cssText = `
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                pointer-events: none;
                z-index: 15;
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
        
        // Draw text content (simplified capture)
        const textElements = contentArea.querySelectorAll('p, h1, h2, h3, h4, li, td, th');
        this.ctx.fillStyle = '#000000';
        this.ctx.font = '14px Arial';
        
        let y = 20;
        textElements.forEach(el => {
            const text = el.textContent.trim();
            if (text && y < this.canvas.height - 20) {
                this.ctx.fillText(text.substring(0, 80), 10, y);
                y += 20;
            }
        });
    }

    // Core frequency-aware sharpening algorithm
    applyFrequencySharpening() {
        const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
        const data = imageData.data;
        const w = this.canvas.width;
        const h = this.canvas.height;

        // Step 1: Convert to grayscale
        const gray = new Float32Array(w * h);
        for (let i = 0; i < w * h; i++) {
            const idx = i * 4;
            gray[i] = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
        }

        // Step 2: Edge detection (Sobel)
        const edges = this.sobelEdgeDetection(gray, w, h);

        // Step 3: Frequency separation (simple box blur for low-pass)
        const lowFreq = this.boxBlur(gray, w, h, 3);
        
        // Mid-high frequencies = original - low
        const highFreq = new Float32Array(w * h);
        for (let i = 0; i < w * h; i++) {
            highFreq[i] = gray[i] - lowFreq[i];
        }

        // Step 4: Directional sharpening on high frequencies
        const sharpened = this.directionalSharpen(highFreq, edges, w, h);

        // Step 5: Reconstruct
        const output = new Float32Array(w * h);
        const exaggeration = this.exaggerate ? 2.0 : 1.0;
        
        for (let i = 0; i < w * h; i++) {
            output[i] = lowFreq[i] + sharpened[i] * exaggeration;
        }

        // Step 6: Apply back to image
        for (let i = 0; i < w * h; i++) {
            const idx = i * 4;
            const val = Math.max(0, Math.min(255, output[i]));
            data[idx] = val;
            data[idx + 1] = val;
            data[idx + 2] = val;
        }

        this.overlayCtx.putImageData(imageData, 0, 0);
    }

    // Sobel edge detection
    // Returns edge strength map (0-1)
    sobelEdgeDetection(input, w, h) {
        const edges = new Float32Array(w * h);
        
        // Sobel kernels
        const sobelX = [-1, 0, 1, -2, 0, 2, -1, 0, 1];
        const sobelY = [-1, -2, -1, 0, 0, 0, 1, 2, 1];

        for (let y = 1; y < h - 1; y++) {
            for (let x = 1; x < w - 1; x++) {
                let gx = 0, gy = 0;

                // Apply Sobel kernels
                for (let ky = -1; ky <= 1; ky++) {
                    for (let kx = -1; kx <= 1; kx++) {
                        const idx = (y + ky) * w + (x + kx);
                        const kidx = (ky + 1) * 3 + (kx + 1);
                        
                        gx += input[idx] * sobelX[kidx];
                        gy += input[idx] * sobelY[kidx];
                    }
                }

                // Edge magnitude
                const magnitude = Math.sqrt(gx * gx + gy * gy);
                edges[y * w + x] = Math.min(1.0, magnitude / 255);
            }
        }

        return edges;
    }

    // Simple box blur for frequency separation
    boxBlur(input, w, h, radius) {
        const output = new Float32Array(w * h);
        const size = radius * 2 + 1;
        const area = size * size;

        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                let sum = 0;
                let count = 0;

                for (let ky = -radius; ky <= radius; ky++) {
                    for (let kx = -radius; kx <= radius; kx++) {
                        const xx = Math.max(0, Math.min(w - 1, x + kx));
                        const yy = Math.max(0, Math.min(h - 1, y + ky));
                        sum += input[yy * w + xx];
                        count++;
                    }
                }

                output[y * w + x] = sum / count;
            }
        }

        return output;
    }

    // Directional sharpening based on astigmatism angle
    // Intensity scaled by edge strength
    directionalSharpen(input, edges, w, h) {
        const output = new Float32Array(w * h);
        const rad = (this.angle * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);

        // Directional kernel offsets
        const alongAxis = [
            { dx: Math.round(cos), dy: Math.round(sin) },
            { dx: Math.round(cos * 2), dy: Math.round(sin * 2) },
            { dx: -Math.round(cos), dy: -Math.round(sin) },
            { dx: -Math.round(cos * 2), dy: -Math.round(sin * 2) }
        ];

        const perpAxis = [
            { dx: Math.round(-sin), dy: Math.round(cos) },
            { dx: -Math.round(-sin), dy: -Math.round(cos) }
        ];

        for (let y = 2; y < h - 2; y++) {
            for (let x = 2; x < w - 2; x++) {
                const idx = y * w + x;
                const edgeStrength = edges[idx];
                
                // Only sharpen where edges exist
                if (edgeStrength < 0.1) {
                    output[idx] = input[idx];
                    continue;
                }

                const center = input[idx];
                let alongSum = 0;
                let perpSum = 0;

                // Sample along primary axis
                alongAxis.forEach(offset => {
                    const xx = Math.max(0, Math.min(w - 1, x + offset.dx));
                    const yy = Math.max(0, Math.min(h - 1, y + offset.dy));
                    alongSum += input[yy * w + xx];
                });

                // Sample perpendicular axis
                perpAxis.forEach(offset => {
                    const xx = Math.max(0, Math.min(w - 1, x + offset.dx));
                    const yy = Math.max(0, Math.min(h - 1, y + offset.dy));
                    perpSum += input[yy * w + xx];
                });

                // Anisotropic unsharp mask
                // Strong sharpening along axis, weak perpendicular
                const alongAvg = alongSum / alongAxis.length;
                const perpAvg = perpSum / perpAxis.length;
                
                // Inverse mode: flip the sharpening direction
                const direction = this.inverseMode ? -1 : 1;
                
                const sharpenAlong = (center - alongAvg) * 0.4 * this.strength * direction;
                const sharpenPerp = (center - perpAvg) * 0.05 * this.strength * direction;
                
                // Scale by edge strength
                output[idx] = input[idx] + (sharpenAlong + sharpenPerp) * edgeStrength;
            }
        }

        return output;
    }

    displayResult() {
        // Result is already in overlayCanvas
    }

    removeOverlay() {
        if (this.overlayCanvas && this.overlayCanvas.parentNode) {
            this.overlayCtx.clearRect(0, 0, this.overlayCanvas.width, this.overlayCanvas.height);
        }
    }

    // Test pattern with small text and directional lines
    showTestPattern() {
        if (this.testPattern) return;

        this.testPattern = document.createElement('div');
        this.testPattern.id = 'freq-test-pattern';
        this.testPattern.innerHTML = `
            <div class="freq-test-panel">
                <button class="close-test" onclick="frequencySharpener.hideTestPattern()">✕</button>
                
                <h3>Frequency-Aware Sharpening Test</h3>
                
                <div class="test-block">
                    <h4>Small Text (8-12px)</h4>
                    <p style="font-size: 8px;">The quick brown fox jumps over the lazy dog 0123456789</p>
                    <p style="font-size: 10px;">The quick brown fox jumps over the lazy dog 0123456789</p>
                    <p style="font-size: 12px;">The quick brown fox jumps over the lazy dog 0123456789</p>
                </div>

                <div class="test-block">
                    <h4>Vertical Lines (0°)</h4>
                    <div style="display: flex; gap: 10px; font-size: 32px; font-weight: bold;">
                        <span>|</span><span>|</span><span>|</span><span>|</span><span>|</span>
                    </div>
                </div>

                <div class="test-block">
                    <h4>Horizontal Lines (90°)</h4>
                    <div style="font-size: 24px; line-height: 1.5;">
                        <div>—————————————</div>
                        <div>—————————————</div>
                        <div>—————————————</div>
                    </div>
                </div>

                <div class="test-block">
                    <h4>Diagonal Lines (45°)</h4>
                    <div style="transform: rotate(45deg); font-size: 24px; margin: 30px;">
                        <div>/ / / / /</div>
                    </div>
                </div>

                <div class="test-block">
                    <h4>High Contrast Text</h4>
                    <div style="background: #000; color: #fff; padding: 10px; font-size: 11px;">
                        White on black: ABCDEFGHIJKLMNOPQRSTUVWXYZ
                    </div>
                    <div style="background: #fff; color: #000; padding: 10px; font-size: 11px; border: 1px solid #ccc;">
                        Black on white: ABCDEFGHIJKLMNOPQRSTUVWXYZ
                    </div>
                </div>

                <div class="test-controls">
                    <p><strong>Instructions:</strong> Adjust angle to match your astigmatism axis. Enable exaggerate mode to see the effect clearly.</p>
                </div>
            </div>
        `;

        document.body.appendChild(this.testPattern);
    }

    hideTestPattern() {
        if (this.testPattern) {
            this.testPattern.remove();
            this.testPattern = null;
        }
    }

    // Enhanced perception-focused test pattern
    showPerceptionTest() {
        if (this.testPattern) return;

        this.testPattern = document.createElement('div');
        this.testPattern.id = 'freq-test-pattern';
        this.testPattern.innerHTML = `
            <div class="freq-test-panel">
                <button class="close-test" onclick="frequencySharpener.hideTestPattern()">✕</button>
                
                <h3>🔬 Perception Validation Mode</h3>
                <p class="validation-note"><strong>Focus:</strong> Ghosting reduction and edge clarity, not beauty.</p>
                
                <div class="test-block">
                    <h4>10px Text (Critical Size)</h4>
                    <p style="font-size: 10px; line-height: 1.5;">
                        The quick brown fox jumps over the lazy dog. ABCDEFGHIJKLMNOPQRSTUVWXYZ 0123456789
                    </p>
                </div>

                <div class="test-block">
                    <h4>11px Text</h4>
                    <p style="font-size: 11px; line-height: 1.5;">
                        The quick brown fox jumps over the lazy dog. ABCDEFGHIJKLMNOPQRSTUVWXYZ 0123456789
                    </p>
                </div>

                <div class="test-block">
                    <h4>12px Text</h4>
                    <p style="font-size: 12px; line-height: 1.5;">
                        The quick brown fox jumps over the lazy dog. ABCDEFGHIJKLMNOPQRSTUVWXYZ 0123456789
                    </p>
                </div>

                <div class="test-block">
                    <h4>Vertical Lines (0°) - Check Ghosting Direction</h4>
                    <div style="display: flex; gap: 15px; font-size: 48px; font-weight: bold;">
                        <span>|</span><span>|</span><span>|</span><span>|</span><span>|</span>
                    </div>
                </div>

                <div class="test-block">
                    <h4>Horizontal Lines (90°) - Check Ghosting Direction</h4>
                    <div style="font-size: 32px; line-height: 1.8; font-weight: bold;">
                        <div>—————————————</div>
                        <div>—————————————</div>
                        <div>—————————————</div>
                    </div>
                </div>

                <div class="test-block">
                    <h4>Diagonal Lines (45°/135°)</h4>
                    <div style="font-size: 32px; font-weight: bold;">
                        <div>/ / / / / / /</div>
                        <div>\\ \\ \\ \\ \\ \\ \\</div>
                    </div>
                </div>

                <div class="test-block">
                    <h4>High Contrast - Edge Clarity</h4>
                    <div style="background: #000; color: #fff; padding: 10px; font-size: 11px; margin-bottom: 5px;">
                        White on black: ABCDEFGHIJKLMNOPQRSTUVWXYZ
                    </div>
                    <div style="background: #fff; color: #000; padding: 10px; font-size: 11px; border: 2px solid #000;">
                        Black on white: ABCDEFGHIJKLMNOPQRSTUVWXYZ
                    </div>
                </div>

                <div class="test-controls">
                    <p><strong>Instructions:</strong></p>
                    <ul style="margin: 10px 0; padding-left: 20px; font-size: 13px;">
                        <li>Adjust angle to match your astigmatism axis</li>
                        <li>Observe if ghosting shifts direction or reduces</li>
                        <li>Try inverse mode if normal sharpening worsens clarity</li>
                        <li>Enable exaggerate to see effect clearly</li>
                    </ul>
                </div>
            </div>
        `;

        document.body.appendChild(this.testPattern);
    }
}

const frequencySharpener = new FrequencySharpener();
