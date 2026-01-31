// Anisotropic Sharpening - Strongly Asymmetric Directional Kernels
// For astigmatism correction with edge detection and test mode

class AnisotropicSharpener {
    constructor() {
        this.angle = 0; // 0-180 degrees
        this.intensity = 1.0; // 0-3 (exaggerated for validation)
        this.enabled = false;
        this.testMode = false;
        this.edgeThreshold = 30;
        this.testOverlay = null;
    }

    setAngle(angle) {
        this.angle = Math.max(0, Math.min(180, angle));
        this.updateEffect();
    }

    setIntensity(intensity) {
        this.intensity = Math.max(0, Math.min(3, intensity));
        this.updateEffect();
    }

    setTestMode(enabled) {
        this.testMode = enabled;
        if (enabled) {
            this.showTestPattern();
        } else {
            this.hideTestPattern();
        }
    }

    // Generate strongly asymmetric 5x5 kernel
    getAsymmetricKernel() {
        const rad = (this.angle * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        const strength = this.intensity;
        
        const kernel = [];
        const center = 2;
        
        for (let y = 0; y < 5; y++) {
            kernel[y] = [];
            for (let x = 0; x < 5; x++) {
                const dx = x - center;
                const dy = y - center;
                
                // Rotate to align with angle
                const rx = dx * cos - dy * sin;
                const ry = dx * sin + dy * cos;
                
                const distAlong = Math.abs(rx);
                const distPerp = Math.abs(ry);
                
                if (x === center && y === center) {
                    // Center: strong positive
                    kernel[y][x] = 1.0 + strength * 1.5;
                } else if (distPerp < 0.7 && distAlong > 0.3) {
                    // Along primary axis: strong negative (sharpening)
                    kernel[y][x] = -strength * 0.35;
                } else if (distAlong < 0.7 && distPerp > 0.3) {
                    // Perpendicular: very weak
                    kernel[y][x] = -strength * 0.03;
                } else {
                    kernel[y][x] = 0;
                }
            }
        }
        
        return kernel;
    }

    // Apply CSS-based directional sharpening
    updateEffect() {
        if (!this.enabled || this.intensity === 0) {
            this.removeEffect();
            return;
        }

        const contentArea = document.getElementById('content-area');
        if (!contentArea) return;

        // Use SVG filter for directional sharpening
        const filterId = 'aniso-sharpen-filter';
        let svgFilter = document.getElementById(filterId);
        
        if (!svgFilter) {
            svgFilter = this.createSVGFilter(filterId);
            document.body.appendChild(svgFilter);
        }

        this.updateSVGFilter(svgFilter);
        contentArea.style.filter = `url(#${filterId})`;
    }

    createSVGFilter(id) {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.style.cssText = 'position: absolute; width: 0; height: 0;';
        svg.innerHTML = `
            <defs>
                <filter id="${id}" x="-50%" y="-50%" width="200%" height="200%">
                    <feConvolveMatrix id="${id}-matrix" order="5" preserveAlpha="true"/>
                </filter>
            </defs>
        `;
        return svg;
    }

    updateSVGFilter(svg) {
        const matrix = svg.querySelector('feConvolveMatrix');
        const kernel = this.getAsymmetricKernel();
        const kernelStr = kernel.flat().join(' ');
        matrix.setAttribute('kernelMatrix', kernelStr);
    }

    removeEffect() {
        const contentArea = document.getElementById('content-area');
        if (contentArea) {
            contentArea.style.filter = '';
        }
    }

    // Test pattern with various text sizes and orientations
    showTestPattern() {
        if (this.testOverlay) return;

        this.testOverlay = document.createElement('div');
        this.testOverlay.id = 'aniso-test-overlay';
        this.testOverlay.innerHTML = `
            <div class="aniso-test-panel">
                <h3>Anisotropic Sharpening Test</h3>
                <p class="test-instruction">Adjust angle to reduce ghosting/shadows on text edges</p>
                
                <div class="test-section">
                    <h4>Small Text (ghosting most visible)</h4>
                    <p style="font-size: 12px;">The quick brown fox jumps over the lazy dog</p>
                    <p style="font-size: 14px;">ABCDEFGHIJKLMNOPQRSTUVWXYZ 0123456789</p>
                </div>

                <div class="test-section">
                    <h4>Vertical Lines</h4>
                    <div class="test-lines vertical">
                        <span>|</span><span>|</span><span>|</span><span>|</span><span>|</span>
                    </div>
                </div>

                <div class="test-section">
                    <h4>Horizontal Lines</h4>
                    <div class="test-lines horizontal">
                        <div>—</div><div>—</div><div>—</div><div>—</div><div>—</div>
                    </div>
                </div>

                <div class="test-section">
                    <h4>Diagonal Text</h4>
                    <p style="transform: rotate(45deg); font-size: 16px;">Diagonal Test</p>
                </div>

                <div class="test-section">
                    <h4>High Contrast Edges</h4>
                    <div style="background: black; color: white; padding: 10px; font-size: 14px;">
                        White text on black background
                    </div>
                </div>

                <button class="close-test-btn" onclick="anisotropicSharpener.setTestMode(false)">Close Test</button>
            </div>
        `;

        document.body.appendChild(this.testOverlay);
    }

    hideTestPattern() {
        if (this.testOverlay) {
            this.testOverlay.remove();
            this.testOverlay = null;
        }
    }

    // Get WebGL shader code for integration
    getShaderCode() {
        return `
        // Strongly asymmetric anisotropic sharpening
        vec3 anisotropicSharpen(sampler2D tex, vec2 uv, float angle, float intensity) {
            float rad = radians(angle);
            float c = cos(rad);
            float s = sin(rad);
            
            vec2 texelSize = 1.0 / vec2(textureSize(tex, 0));
            
            // Directional vectors
            vec2 dirAlong = vec2(c, s) * texelSize;
            vec2 dirPerp = vec2(-s, c) * texelSize;
            
            vec3 center = texture(tex, uv).rgb;
            
            // Strong sharpening along primary axis
            vec3 along1 = texture(tex, uv + dirAlong).rgb;
            vec3 along2 = texture(tex, uv - dirAlong).rgb;
            vec3 along3 = texture(tex, uv + dirAlong * 2.0).rgb;
            vec3 along4 = texture(tex, uv - dirAlong * 2.0).rgb;
            
            // Weak perpendicular
            vec3 perp1 = texture(tex, uv + dirPerp).rgb;
            vec3 perp2 = texture(tex, uv - dirPerp).rgb;
            
            // Asymmetric unsharp mask
            vec3 sharpened = center * (1.0 + intensity * 1.5);
            sharpened -= (along1 + along2) * intensity * 0.35;
            sharpened -= (along3 + along4) * intensity * 0.1;
            sharpened -= (perp1 + perp2) * intensity * 0.03;
            
            return clamp(sharpened, 0.0, 1.0);
        }
        `;
    }
}

const anisotropicSharpener = new AnisotropicSharpener();
