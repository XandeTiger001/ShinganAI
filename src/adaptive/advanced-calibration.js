// Advanced Calibration System
// Converts visual tests into mathematical correction objects

class AdvancedCalibration {
    constructor() {
        this.testResults = {
            radial: [],
            letter: { minSize: 48, responses: [] },
            contrast: [],
            distortion: { points: [], type: 'none' }
        };
        this.currentStep = 0;
        this.radialAngles = [0, 30, 60, 90, 120, 150];
        this.currentAngle = 0;
    }

    start() {
        this.createUI();
        this.showStep('radial');
    }

    createUI() {
        let modal = document.getElementById('adv-cal-modal');
        if (modal) modal.remove();

        modal = document.createElement('div');
        modal.id = 'adv-cal-modal';
        modal.className = 'modal active';
        modal.innerHTML = `
            <div class="modal-content calibration-advanced">
                <h2>🔬 Advanced Calibration</h2>
                <p class="modal-subtitle">Creating your digital lens profile</p>
                <div class="cal-progress"><div class="cal-progress-bar" id="cal-bar"></div></div>
                
                <div id="cal-step-radial" class="cal-step">
                    <h3>Astigmatism Axis Detection</h3>
                    <p>Which line appears sharpest?</p>
                    <canvas id="radial-canvas" width="300" height="300"></canvas>
                    <div class="cal-buttons" id="radial-btns"></div>
                </div>
                
                <div id="cal-step-letter" class="cal-step hidden">
                    <h3>Blur Tolerance Test</h3>
                    <p>Can you read this clearly?</p>
                    <div class="letter-display" id="letter-display">E</div>
                    <div class="cal-buttons">
                        <button onclick="advCal.letterResponse(true)">Yes, clearly</button>
                        <button onclick="advCal.letterResponse(false)">No, blurry</button>
                    </div>
                </div>
                
                <div id="cal-step-contrast" class="cal-step hidden">
                    <h3>Contrast Sensitivity</h3>
                    <p>Can you see the shape?</p>
                    <div class="contrast-display" id="contrast-display">●</div>
                    <div class="cal-buttons">
                        <button onclick="advCal.contrastResponse(true)">Yes</button>
                        <button onclick="advCal.contrastResponse(false)">No</button>
                    </div>
                </div>
                
                <div id="cal-step-distortion" class="cal-step hidden">
                    <h3>Distortion Check</h3>
                    <p>Do these lines appear straight and parallel?</p>
                    <canvas id="distortion-canvas" width="300" height="300"></canvas>
                    <div class="cal-buttons">
                        <button onclick="advCal.distortionResponse('straight')">Yes, straight</button>
                        <button onclick="advCal.distortionResponse('wavy')">Wavy/curved</button>
                        <button onclick="advCal.distortionResponse('converge')">Converging</button>
                    </div>
                </div>
                
                <div id="cal-step-results" class="cal-step hidden">
                    <h3>✅ Calibration Complete</h3>
                    <div id="cal-results"></div>
                    <button class="action-btn" onclick="advCal.applyResults()">Apply Digital Lens</button>
                </div>
                
                <button class="skip-btn" onclick="advCal.close()">Skip</button>
            </div>
        `;
        document.body.appendChild(modal);
        this.drawRadialTest();
    }

    showStep(step) {
        document.querySelectorAll('.cal-step').forEach(el => el.classList.add('hidden'));
        document.getElementById(`cal-step-${step}`)?.classList.remove('hidden');
        
        const progress = { radial: 20, letter: 40, contrast: 60, distortion: 80, results: 100 };
        document.getElementById('cal-bar').style.width = (progress[step] || 0) + '%';
    }


    // Radial Test - Detect astigmatism axis
    drawRadialTest() {
        const canvas = document.getElementById('radial-canvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const cx = 150, cy = 150, r = 120;

        ctx.clearRect(0, 0, 300, 300);
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 3;

        this.radialAngles.forEach((angle, i) => {
            const rad = angle * Math.PI / 180;
            ctx.beginPath();
            ctx.moveTo(cx - Math.cos(rad) * r, cy - Math.sin(rad) * r);
            ctx.lineTo(cx + Math.cos(rad) * r, cy + Math.sin(rad) * r);
            ctx.stroke();
            
            // Label
            ctx.fillStyle = '#666';
            ctx.font = '12px sans-serif';
            ctx.fillText(`${angle}°`, cx + Math.cos(rad) * (r + 15) - 10, cy + Math.sin(rad) * (r + 15) + 4);
        });

        // Create buttons
        const btns = document.getElementById('radial-btns');
        btns.innerHTML = this.radialAngles.map(a => 
            `<button onclick="advCal.radialResponse(${a})">${a}°</button>`
        ).join('') + `<button onclick="advCal.radialResponse(-1)">All equal</button>`;
    }

    radialResponse(angle) {
        if (angle === -1) {
            this.testResults.radial = this.radialAngles.map(a => ({ angle: a, clarity: 1 }));
        } else {
            this.testResults.radial = this.radialAngles.map(a => ({
                angle: a,
                clarity: a === angle ? 1 : 0.5 + Math.random() * 0.3
            }));
        }
        this.showStep('letter');
        this.setupLetterTest();
    }

    // Letter Test - Blur tolerance
    setupLetterTest() {
        this.testResults.letter.currentSize = 48;
        this.updateLetterDisplay();
    }

    updateLetterDisplay() {
        const display = document.getElementById('letter-display');
        if (display) {
            display.style.fontSize = this.testResults.letter.currentSize + 'px';
            display.textContent = 'EFPTOZ'[Math.floor(Math.random() * 6)];
        }
    }

    letterResponse(canRead) {
        const size = this.testResults.letter.currentSize;
        this.testResults.letter.responses.push({ size, canRead });

        if (canRead && size > 12) {
            this.testResults.letter.currentSize -= 6;
            this.updateLetterDisplay();
        } else {
            this.testResults.letter.minSize = canRead ? size : size + 6;
            this.showStep('contrast');
            this.setupContrastTest();
        }
    }

    // Contrast Test
    setupContrastTest() {
        this.testResults.contrast = [];
        this.contrastLevel = 80;
        this.updateContrastDisplay();
    }

    updateContrastDisplay() {
        const display = document.getElementById('contrast-display');
        if (display) {
            const gray = Math.round(255 - (this.contrastLevel * 2.55));
            display.style.color = `rgb(${gray},${gray},${gray})`;
        }
    }

    contrastResponse(canSee) {
        this.testResults.contrast.push({ contrast: this.contrastLevel / 100, visible: canSee });

        if (canSee && this.contrastLevel > 10) {
            this.contrastLevel -= 15;
            this.updateContrastDisplay();
        } else {
            this.showStep('distortion');
            this.drawDistortionTest();
        }
    }

    // Distortion Test
    drawDistortionTest() {
        const canvas = document.getElementById('distortion-canvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');

        ctx.clearRect(0, 0, 300, 300);
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 2;

        // Draw grid
        for (let i = 0; i <= 10; i++) {
            ctx.beginPath();
            ctx.moveTo(30, 30 + i * 24);
            ctx.lineTo(270, 30 + i * 24);
            ctx.stroke();
            
            ctx.beginPath();
            ctx.moveTo(30 + i * 24, 30);
            ctx.lineTo(30 + i * 24, 270);
            ctx.stroke();
        }
    }

    distortionResponse(type) {
        this.testResults.distortion.type = type;
        this.calculateResults();
    }


    // Calculate mathematical correction model
    calculateResults() {
        const model = {
            astigmatism: this.calculateAstigmatism(),
            blur: this.calculateBlurTolerance(),
            contrast: this.calculateContrastCurve(),
            distortion: this.calculateDistortion()
        };

        this.correctionModel = model;
        this.showResults(model);
    }

    calculateAstigmatism() {
        const responses = this.testResults.radial;
        if (!responses.length) return { axis: 0, magnitude: 0 };

        let maxClarity = 0, clearAxis = 0, minClarity = 1, blurAxis = 0;
        
        responses.forEach(r => {
            if (r.clarity > maxClarity) { maxClarity = r.clarity; clearAxis = r.angle; }
            if (r.clarity < minClarity) { minClarity = r.clarity; blurAxis = r.angle; }
        });

        return {
            axis: (clearAxis + 90) % 180,
            magnitude: (maxClarity - minClarity) * 3,
            clearAxis,
            blurAxis
        };
    }

    calculateBlurTolerance() {
        const minSize = this.testResults.letter.minSize;
        const baseSize = 16;
        return {
            tolerance: baseSize / minSize,
            recommendedScale: minSize / baseSize,
            minReadableSize: minSize
        };
    }

    calculateContrastCurve() {
        const responses = this.testResults.contrast;
        if (!responses.length) return { threshold: 0.5, gamma: 1 };

        const threshold = responses.filter(r => r.visible).reduce((min, r) => 
            r.contrast < min ? r.contrast : min, 1);
        
        const gamma = threshold > 0 ? Math.log(0.5) / Math.log(threshold) : 1;

        return { threshold, gamma, curve: responses };
    }

    calculateDistortion() {
        const type = this.testResults.distortion.type;
        return {
            type,
            needsWarp: type !== 'straight',
            warpType: type === 'wavy' ? 'keratoconus' : type === 'converge' ? 'pincushion' : 'none'
        };
    }

    showResults(model) {
        this.showStep('results');
        
        const resultsEl = document.getElementById('cal-results');
        resultsEl.innerHTML = `
            <div class="result-card">
                <h4>Astigmatism</h4>
                <p>Axis: ${model.astigmatism.axis}°</p>
                <p>Magnitude: ${model.astigmatism.magnitude.toFixed(2)}</p>
            </div>
            <div class="result-card">
                <h4>Blur Tolerance</h4>
                <p>Min readable: ${model.blur.minReadableSize}px</p>
                <p>Scale factor: ${model.blur.recommendedScale.toFixed(2)}x</p>
            </div>
            <div class="result-card">
                <h4>Contrast</h4>
                <p>Threshold: ${(model.contrast.threshold * 100).toFixed(0)}%</p>
                <p>Gamma: ${model.contrast.gamma.toFixed(2)}</p>
            </div>
            <div class="result-card">
                <h4>Distortion</h4>
                <p>Type: ${model.distortion.type}</p>
                <p>Warp needed: ${model.distortion.needsWarp ? 'Yes' : 'No'}</p>
            </div>
        `;
    }

    applyResults() {
        if (typeof digitalLens !== 'undefined' && this.correctionModel) {
            const model = this.correctionModel;
            
            // Apply to digital lens
            digitalLens.processRadialTest(this.testResults.radial);
            digitalLens.processLetterTest({
                minReadableSize: model.blur.minReadableSize,
                optimalSize: model.blur.minReadableSize * 1.5,
                uniformBlur: true
            });
            digitalLens.processContrastTest(this.testResults.contrast);
            
            // Start the lens
            digitalLens.start();
            
            // Save profile
            localStorage.setItem('advancedCalibration', JSON.stringify(this.correctionModel));
        }
        
        this.close();
    }

    close() {
        document.getElementById('adv-cal-modal')?.remove();
    }
}

const advCal = new AdvancedCalibration();
