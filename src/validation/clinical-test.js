// Clinical Test Mode
// Ophthalmological-style validation for digital lens correction

class ClinicalTest {
    constructor() {
        this.active = false;
        this.currentTest = 'acuity'; // acuity, astigmatism, ghosting
        this.lensActive = true;
        this.overlay = null;
    }

    toggle() {
        this.active = !this.active;
        if (this.active) {
            this.show();
        } else {
            this.hide();
        }
    }

    show() {
        if (this.overlay) return;

        this.overlay = document.createElement('div');
        this.overlay.id = 'clinical-test-overlay';
        this.overlay.innerHTML = `
            <div class="clinical-container">
                <!-- Header -->
                <div class="clinical-header">
                    <h2>Clinical Test Mode</h2>
                    <div class="lens-toggle-container">
                        <button id="clinical-lens-toggle" class="lens-toggle-btn active">
                            🔬 Lens: <span id="lens-status">ON</span>
                        </button>
                    </div>
                    <button class="clinical-close" onclick="clinicalTest.toggle()">✕</button>
                </div>

                <!-- Test Navigation -->
                <div class="test-nav">
                    <button class="test-nav-btn active" data-test="acuity">Test A: Acuity</button>
                    <button class="test-nav-btn" data-test="astigmatism">Test B: Astigmatism</button>
                    <button class="test-nav-btn" data-test="ghosting">Test C: Ghosting</button>
                </div>

                <!-- Test Content Area -->
                <div class="test-content">
                    <!-- Test A: Acuity (Myopia) -->
                    <div id="test-acuity" class="test-panel active">
                        <h3>Visual Acuity Test</h3>
                        <p class="test-instruction">Toggle lens ON/OFF. Which size becomes legible?</p>
                        
                        <div class="acuity-row">
                            <span class="size-label">12px</span>
                            <div class="acuity-letters" style="font-size: 12px;">
                                E C D F P T O Z
                            </div>
                        </div>
                        
                        <div class="acuity-row">
                            <span class="size-label">11px</span>
                            <div class="acuity-letters" style="font-size: 11px;">
                                E C D F P T O Z
                            </div>
                        </div>
                        
                        <div class="acuity-row">
                            <span class="size-label">10px</span>
                            <div class="acuity-letters" style="font-size: 10px;">
                                E C D F P T O Z
                            </div>
                        </div>
                        
                        <div class="acuity-row">
                            <span class="size-label">9px</span>
                            <div class="acuity-letters" style="font-size: 9px;">
                                E C D F P T O Z
                            </div>
                        </div>

                        <div class="test-question">
                            <p><strong>Question:</strong> With lens ON, can you read smaller text more clearly?</p>
                        </div>
                    </div>

                    <!-- Test B: Astigmatism (Radial Lines) -->
                    <div id="test-astigmatism" class="test-panel">
                        <h3>Astigmatism Test (Radial Pattern)</h3>
                        <p class="test-instruction">All lines should appear equally sharp. If some are blurrier, adjust the angle slider.</p>
                        
                        <div class="radial-container">
                            <canvas id="radial-canvas" width="400" height="400"></canvas>
                        </div>

                        <div class="test-controls">
                            <label>Correction Angle: <span id="astig-angle-display">0°</span></label>
                            <input type="range" id="clinical-angle-slider" min="0" max="180" value="0" step="5">
                        </div>

                        <div class="test-question">
                            <p><strong>Question:</strong> Do the lines appear more uniform with lens ON?</p>
                            <p class="hint">Adjust angle until all directions look equally sharp.</p>
                        </div>
                    </div>

                    <!-- Test C: Ghosting -->
                    <div id="test-ghosting" class="test-panel">
                        <h3>Ghosting & Edge Clarity Test</h3>
                        <p class="test-instruction">Look for double edges or shadows around letters. Lens should reduce ghosting.</p>
                        
                        <div class="ghosting-test-block">
                            <h4>High Contrast - Small Text</h4>
                            <div class="ghosting-sample black-bg">
                                <p style="font-size: 10px;">The quick brown fox jumps over the lazy dog</p>
                                <p style="font-size: 11px;">ABCDEFGHIJKLMNOPQRSTUVWXYZ</p>
                                <p style="font-size: 12px;">0123456789 !@#$%^&*()</p>
                            </div>
                        </div>

                        <div class="ghosting-test-block">
                            <h4>Diagonal Text (Ghosting Most Visible)</h4>
                            <div class="ghosting-sample black-bg">
                                <p style="font-size: 14px; transform: rotate(15deg);">
                                    Diagonal Text Test
                                </p>
                                <p style="font-size: 12px; transform: rotate(-15deg);">
                                    MNWVXYZ
                                </p>
                            </div>
                        </div>

                        <div class="ghosting-test-block">
                            <h4>Vertical & Horizontal Lines</h4>
                            <div class="ghosting-sample black-bg">
                                <div style="display: flex; gap: 20px; font-size: 32px; font-weight: bold;">
                                    <span>| | | | |</span>
                                    <span>— — — —</span>
                                </div>
                            </div>
                        </div>

                        <div class="test-question">
                            <p><strong>Question:</strong> Are edges cleaner with less shadow/doubling when lens is ON?</p>
                        </div>
                    </div>
                </div>

                <!-- Instructions -->
                <div class="clinical-footer">
                    <p><strong>How to use:</strong> Toggle lens ON/OFF to compare. Adjust settings in the control panel if needed.</p>
                </div>
            </div>
        `;

        document.body.appendChild(this.overlay);
        this.bindEvents();
        this.drawRadialPattern();
    }

    hide() {
        if (this.overlay) {
            this.overlay.remove();
            this.overlay = null;
        }
    }

    bindEvents() {
        // Lens toggle
        document.getElementById('clinical-lens-toggle')?.addEventListener('click', () => {
            this.toggleLens();
        });

        // Test navigation
        document.querySelectorAll('.test-nav-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const testName = e.target.dataset.test;
                this.switchTest(testName);
            });
        });

        // Angle slider for astigmatism test
        document.getElementById('clinical-angle-slider')?.addEventListener('input', (e) => {
            const angle = parseInt(e.target.value);
            document.getElementById('astig-angle-display').textContent = angle + '°';
            
            // Update all active correction systems
            if (typeof frequencySharpener !== 'undefined') {
                frequencySharpener.setAngle(angle);
            }
            if (typeof psfCorrection !== 'undefined') {
                psfCorrection.setTheta(angle);
            }
            if (typeof anisotropicSharpener !== 'undefined') {
                anisotropicSharpener.setAngle(angle);
            }
        });
    }

    toggleLens() {
        this.lensActive = !this.lensActive;
        
        const btn = document.getElementById('clinical-lens-toggle');
        const status = document.getElementById('lens-status');
        
        if (this.lensActive) {
            btn.classList.add('active');
            status.textContent = 'ON';
            this.enableAllCorrections();
        } else {
            btn.classList.remove('active');
            status.textContent = 'OFF';
            this.disableAllCorrections();
        }
    }

    enableAllCorrections() {
        // Enable active correction systems
        if (typeof frequencySharpener !== 'undefined' && frequencySharpener.enabled) {
            frequencySharpener.process();
        }
        if (typeof psfCorrection !== 'undefined' && psfCorrection.enabled) {
            psfCorrection.process();
        }
        if (typeof anisotropicSharpener !== 'undefined' && anisotropicSharpener.enabled) {
            anisotropicSharpener.updateEffect();
        }
    }

    disableAllCorrections() {
        // Temporarily disable corrections
        if (typeof frequencySharpener !== 'undefined') {
            frequencySharpener.removeOverlay();
        }
        if (typeof psfCorrection !== 'undefined') {
            psfCorrection.removeOverlay();
        }
        if (typeof anisotropicSharpener !== 'undefined') {
            anisotropicSharpener.removeEffect();
        }
    }

    switchTest(testName) {
        // Update navigation
        document.querySelectorAll('.test-nav-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.test === testName);
        });

        // Update panels
        document.querySelectorAll('.test-panel').forEach(panel => {
            panel.classList.remove('active');
        });
        document.getElementById(`test-${testName}`)?.classList.add('active');

        this.currentTest = testName;

        // Redraw radial pattern if switching to astigmatism test
        if (testName === 'astigmatism') {
            setTimeout(() => this.drawRadialPattern(), 100);
        }
    }

    // Draw radial pattern for astigmatism test (clock-style)
    drawRadialPattern() {
        const canvas = document.getElementById('radial-canvas');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;
        const radius = 180;
        const numLines = 24; // 24 lines (every 15 degrees)

        ctx.fillStyle = '#1a1a1a';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;

        // Draw radial lines
        for (let i = 0; i < numLines; i++) {
            const angle = (i * Math.PI * 2) / numLines;
            const x1 = centerX + Math.cos(angle) * 40;
            const y1 = centerY + Math.sin(angle) * 40;
            const x2 = centerX + Math.cos(angle) * radius;
            const y2 = centerY + Math.sin(angle) * radius;

            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
        }

        // Draw center circle
        ctx.beginPath();
        ctx.arc(centerX, centerY, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();

        // Draw angle markers
        ctx.fillStyle = '#888';
        ctx.font = '12px Arial';
        ctx.textAlign = 'center';
        const markerRadius = radius + 20;
        for (let i = 0; i < 12; i++) {
            const angle = (i * Math.PI * 2) / 12;
            const x = centerX + Math.cos(angle - Math.PI / 2) * markerRadius;
            const y = centerY + Math.sin(angle - Math.PI / 2) * markerRadius;
            ctx.fillText((i * 15) + '°', x, y + 4);
        }
    }
}

const clinicalTest = new ClinicalTest();
