// CSF-Inspired Sharpening System
// Contrast Sensitivity Function based frequency-selective sharpening
// Targets mid-high frequencies (text edges) while suppressing noise

class CSFSharpener {
    constructor() {
        this.enabled = false;
        this.astigmatismAngle = 0;
        this.strength = 1.0;
        
        // Frequency band parameters
        this.lowFreqCutoff = 2;
        this.midFreqPeak = 4;
        this.highFreqCutoff = 12;
    }

    setAngle(angle) {
        this.astigmatismAngle = Math.max(0, Math.min(180, angle));
    }

    setStrength(strength) {
        this.strength = Math.max(0, Math.min(2, strength));
    }

    // Apply CSF sharpening via CSS filters (simplified approach)
    applyToContent() {
        if (!this.enabled || this.strength === 0) {
            this.removeEffect();
            return;
        }

        const contentArea = document.getElementById('content-area');
        if (!contentArea) return;

        // Use SVG filter for frequency-selective sharpening
        const filterId = 'csf-sharpen-filter';
        let svgFilter = document.getElementById(filterId);
        
        if (!svgFilter) {
            svgFilter = this.createCSFFilter(filterId);
            document.body.appendChild(svgFilter);
        }

        this.updateCSFFilter(svgFilter);
        contentArea.style.filter = `url(#${filterId})`;
    }

    createCSFFilter(id) {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.style.cssText = 'position: absolute; width: 0; height: 0;';
        svg.innerHTML = `
            <defs>
                <filter id="${id}" x="-50%" y="-50%" width="200%" height="200%">
                    <!-- Step 1: Extract low frequencies (Gaussian blur) -->
                    <feGaussianBlur in="SourceGraphic" stdDeviation="3" result="lowFreq"/>
                    
                    <!-- Step 2: Extract mid frequencies (smaller blur) -->
                    <feGaussianBlur in="SourceGraphic" stdDeviation="1.5" result="midBlur"/>
                    
                    <!-- Step 3: Mid band = midBlur - lowFreq (bandpass) -->
                    <feComposite in="midBlur" in2="lowFreq" operator="arithmetic" 
                                 k1="0" k2="1" k3="-1" k4="0" result="midFreq"/>
                    
                    <!-- Step 4: High freq = original - midBlur -->
                    <feComposite in="SourceGraphic" in2="midBlur" operator="arithmetic"
                                 k1="0" k2="1" k3="-1" k4="0" result="highFreq"/>
                    
                    <!-- Step 5: Apply anisotropic sharpening to mid freq -->
                    <feConvolveMatrix id="${id}-aniso" in="midFreq" order="5" 
                                      preserveAlpha="true" result="midSharp"/>
                    
                    <!-- Step 6: Suppress high freq (noise reduction) -->
                    <feComponentTransfer in="highFreq" result="highSuppressed">
                        <feFuncR type="linear" slope="0.7"/>
                        <feFuncG type="linear" slope="0.7"/>
                        <feFuncB type="linear" slope="0.7"/>
                    </feComponentTransfer>
                    
                    <!-- Step 7: Reconstruct: low + enhanced_mid + suppressed_high -->
                    <feComposite in="lowFreq" in2="midSharp" operator="arithmetic"
                                 k1="0" k2="1" k3="1.8" k4="0" result="temp1"/>
                    <feComposite in="temp1" in2="highSuppressed" operator="arithmetic"
                                 k1="0" k2="1" k3="0.7" k4="0" result="final"/>
                    
                    <feBlend in="final" in2="SourceGraphic" mode="normal"/>
                </filter>
            </defs>
        `;
        return svg;
    }

    updateCSFFilter(svg) {
        const matrix = svg.querySelector('feConvolveMatrix');
        const kernel = this.getAnisotropicKernel();
        const kernelStr = kernel.flat().join(' ');
        matrix.setAttribute('kernelMatrix', kernelStr);
    }

    // Generate anisotropic kernel for mid-frequency sharpening
    // Math: Directional unsharp mask
    // Strong along astigmatism axis, weak perpendicular
    getAnisotropicKernel() {
        const rad = (this.astigmatismAngle * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        const strength = this.strength;
        
        const kernel = [];
        const center = 2;
        
        for (let y = 0; y < 5; y++) {
            kernel[y] = [];
            for (let x = 0; x < 5; x++) {
                const dx = x - center;
                const dy = y - center;
                
                // Rotate to align with astigmatism axis
                const rx = dx * cos - dy * sin;
                const ry = dx * sin + dy * cos;
                
                const distAlong = Math.abs(rx);
                const distPerp = Math.abs(ry);
                
                if (x === center && y === center) {
                    // Center: positive (preserve original)
                    kernel[y][x] = 1.0 + strength * 0.6;
                } else if (distPerp < 0.7 && distAlong > 0.3) {
                    // Along axis: strong negative (sharpen)
                    kernel[y][x] = -strength * 0.15;
                } else if (distAlong < 0.7 && distPerp > 0.3) {
                    // Perpendicular: weak negative
                    kernel[y][x] = -strength * 0.02;
                } else {
                    kernel[y][x] = 0;
                }
            }
        }
        
        // Normalize to preserve brightness
        const sum = kernel.flat().reduce((a, b) => a + b, 0);
        return kernel.map(row => row.map(v => v / sum));
    }

    removeEffect() {
        const contentArea = document.getElementById('content-area');
        if (contentArea) {
            contentArea.style.filter = '';
        }
    }
}

const csfSharpener = new CSFSharpener();
