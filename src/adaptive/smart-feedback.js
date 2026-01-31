// Smart Feedback System with Structured Input and Local Learning
// Extracts 3x more information per interaction

class SmartFeedback {
    constructor() {
        this.session = null;
        this.learner = new LocalLearner();
        
        // Feedback dimensions
        this.dimensions = {
            quality: ['better', 'same', 'worse'],
            location: ['center', 'edges', 'everywhere'],
            aspect: ['sharpness', 'distortion', 'contrast', 'comfort']
        };
        
        // Quick feedback presets
        this.quickPresets = [
            { label: '👍 Better overall', quality: 'better', location: 'everywhere', aspect: 'comfort' },
            { label: '👎 Worse overall', quality: 'worse', location: 'everywhere', aspect: 'comfort' },
            { label: '🔍 Sharper center', quality: 'better', location: 'center', aspect: 'sharpness' },
            { label: '😵 More distorted', quality: 'worse', location: 'edges', aspect: 'distortion' },
            { label: '🌓 Better contrast', quality: 'better', location: 'everywhere', aspect: 'contrast' },
            { label: '😌 More comfortable', quality: 'better', location: 'center', aspect: 'comfort' }
        ];
        
        this.history = [];
        this.maxHistory = 100;
    }

    startSession(targetSystem) {
        this.session = {
            target: targetSystem, // webglLens, adaptiveGrid, etc.
            startTime: Date.now(),
            iteration: 0,
            maxIterations: 15,
            currentVariation: null,
            improvements: [],
            regressions: []
        };
        
        this.showUI();
        this.generateVariation();
    }

    generateVariation() {
        if (!this.session || this.session.iteration >= this.session.maxIterations) {
            this.finishSession();
            return;
        }
        
        // Get suggestion from learner
        const variation = this.learner.suggestVariation();
        this.session.currentVariation = variation;
        
        // Apply to target system
        this.applyVariation(variation);
        
        this.updateUI();
    }

    applyVariation(variation) {
        const target = this.session.target;
        
        if (target === 'webgl' && typeof webglLens !== 'undefined') {
            this.applyToWebGL(variation);
        } else if (target === 'grid' && typeof adaptiveGrid !== 'undefined') {
            this.applyToGrid(variation);
        }
    }

    applyToWebGL(variation) {
        const { region, param, delta } = variation;
        
        // Map param to correction data index
        const paramMap = { warpX: 0, warpY: 1, sharpen: 2, contrast: 3 };
        const channel = paramMap[param] ?? 2;
        
        // Apply to webgl correction data
        if (webglLens.correctionData) {
            const size = webglLens.gridSize;
            const rx = Math.floor(region.x * size);
            const ry = Math.floor(region.y * size);
            const idx = (ry * size + rx) * 4 + channel;
            
            variation.originalValue = webglLens.correctionData[idx];
            webglLens.correctionData[idx] = Math.max(0, Math.min(1, 
                variation.originalValue + delta
            ));
            webglLens.updateCorrectionTexture();
        }
    }

    applyToGrid(variation) {
        const node = adaptiveGrid.getNodeAt(variation.region.x, variation.region.y);
        if (node) {
            const param = variation.param;
            variation.originalValue = node.correction[param];
            node.correction[param] += variation.delta;
        }
    }


    // ==========================================
    // STRUCTURED FEEDBACK RECORDING
    // ==========================================

    recordFeedback(feedback) {
        // feedback: { quality, location, aspect } or quick preset
        const variation = this.session.currentVariation;
        if (!variation) return;
        
        const record = {
            variation,
            feedback,
            timestamp: Date.now(),
            gazePosition: this.getCurrentGaze()
        };
        
        // Determine if improvement
        const isImprovement = feedback.quality === 'better';
        const isRegression = feedback.quality === 'worse';
        
        // Update learner with structured feedback
        this.learner.recordFeedback({
            region: variation.region,
            param: variation.param,
            delta: variation.delta,
            result: isImprovement ? 1 : (isRegression ? -1 : 0),
            location: feedback.location,
            aspect: feedback.aspect
        });
        
        // Revert if regression
        if (isRegression) {
            this.revertVariation(variation);
            this.session.regressions.push(record);
        } else if (isImprovement) {
            // Propagate improvement
            this.propagateImprovement(variation, feedback);
            this.session.improvements.push(record);
        }
        
        // Store in history
        this.history.push(record);
        if (this.history.length > this.maxHistory) {
            this.history.shift();
        }
        
        this.session.iteration++;
        
        // Continue or finish
        setTimeout(() => this.generateVariation(), 200);
    }

    recordQuickFeedback(presetIndex) {
        const preset = this.quickPresets[presetIndex];
        if (preset) {
            this.recordFeedback({
                quality: preset.quality,
                location: preset.location,
                aspect: preset.aspect
            });
        }
    }

    revertVariation(variation) {
        if (variation.originalValue === undefined) return;
        
        if (this.session.target === 'webgl' && webglLens.correctionData) {
            const size = webglLens.gridSize;
            const rx = Math.floor(variation.region.x * size);
            const ry = Math.floor(variation.region.y * size);
            const paramMap = { warpX: 0, warpY: 1, sharpen: 2, contrast: 3 };
            const idx = (ry * size + rx) * 4 + (paramMap[variation.param] ?? 2);
            
            webglLens.correctionData[idx] = variation.originalValue;
            webglLens.updateCorrectionTexture();
        }
    }

    propagateImprovement(variation, feedback) {
        // Propagate to relevant regions based on feedback location
        const propagationMap = {
            'center': [{ x: 0.5, y: 0.5 }],
            'edges': [{ x: 0.1, y: 0.5 }, { x: 0.9, y: 0.5 }, { x: 0.5, y: 0.1 }, { x: 0.5, y: 0.9 }],
            'everywhere': null // Will propagate to neighbors
        };
        
        const targets = propagationMap[feedback.location];
        const decay = 0.5;
        
        if (targets) {
            targets.forEach(t => {
                this.learner.reinforceRegion(t, variation.param, variation.delta * decay);
            });
        } else {
            // Propagate to neighbors
            this.learner.propagateToNeighbors(variation.region, variation.param, variation.delta * decay);
        }
    }

    getCurrentGaze() {
        if (typeof eyeTracking !== 'undefined' && eyeTracking.isTracking()) {
            return eyeTracking.getPosition();
        }
        return { x: 0.5, y: 0.5 };
    }

    finishSession() {
        const improvements = this.session.improvements.length;
        const regressions = this.session.regressions.length;
        
        // Save learned parameters
        this.learner.saveState();
        
        this.showSummary(improvements, regressions);
        this.session = null;
    }

    // ==========================================
    // UI METHODS
    // ==========================================

    showUI() {
        // Remove existing UI if present
        const existing = document.getElementById('smart-feedback-ui');
        if (existing) existing.remove();

        const ui = document.createElement('div');
        ui.id = 'smart-feedback-ui';
        ui.className = 'smart-feedback-panel';
        ui.innerHTML = `
            <div class="sf-header">
                <h3>🎯 Smart Feedback</h3>
                <span class="sf-progress">Iteration: <span id="sf-iteration">0</span>/${this.session.maxIterations}</span>
            </div>
            <div class="sf-current">
                <p>Current adjustment: <span id="sf-current-param">-</span></p>
                <p>Region: <span id="sf-current-region">-</span></p>
            </div>
            <div class="sf-quick-buttons">
                ${this.quickPresets.map((p, i) => 
                    `<button class="sf-quick-btn" onclick="smartFeedback.recordQuickFeedback(${i})">${p.label}</button>`
                ).join('')}
            </div>
            <div class="sf-detailed">
                <p class="sf-section-title">Detailed Feedback:</p>
                <div class="sf-dimension">
                    <label>Quality:</label>
                    <div class="sf-options" id="sf-quality">
                        <button onclick="smartFeedback.setDimension('quality','better')">Better</button>
                        <button onclick="smartFeedback.setDimension('quality','same')">Same</button>
                        <button onclick="smartFeedback.setDimension('quality','worse')">Worse</button>
                    </div>
                </div>
                <div class="sf-dimension">
                    <label>Where:</label>
                    <div class="sf-options" id="sf-location">
                        <button onclick="smartFeedback.setDimension('location','center')">Center</button>
                        <button onclick="smartFeedback.setDimension('location','edges')">Edges</button>
                        <button onclick="smartFeedback.setDimension('location','everywhere')">Everywhere</button>
                    </div>
                </div>
                <div class="sf-dimension">
                    <label>What:</label>
                    <div class="sf-options" id="sf-aspect">
                        <button onclick="smartFeedback.setDimension('aspect','sharpness')">Sharpness</button>
                        <button onclick="smartFeedback.setDimension('aspect','distortion')">Distortion</button>
                        <button onclick="smartFeedback.setDimension('aspect','contrast')">Contrast</button>
                        <button onclick="smartFeedback.setDimension('aspect','comfort')">Comfort</button>
                    </div>
                </div>
                <button class="sf-submit-btn" onclick="smartFeedback.submitDetailedFeedback()">Submit Feedback</button>
            </div>
            <button class="sf-close-btn" onclick="smartFeedback.cancelSession()">✕ Cancel</button>
        `;
        
        document.body.appendChild(ui);
        
        // Initialize detailed feedback state
        this.detailedFeedback = { quality: null, location: null, aspect: null };
    }

    setDimension(dim, value) {
        this.detailedFeedback[dim] = value;
        
        // Update button states
        const container = document.getElementById(`sf-${dim}`);
        if (container) {
            container.querySelectorAll('button').forEach(btn => {
                btn.classList.toggle('active', btn.textContent.toLowerCase() === value);
            });
        }
    }

    submitDetailedFeedback() {
        const { quality, location, aspect } = this.detailedFeedback;
        if (!quality) {
            alert('Please select at least a quality rating (Better/Same/Worse)');
            return;
        }
        
        this.recordFeedback({
            quality,
            location: location || 'everywhere',
            aspect: aspect || 'comfort'
        });
        
        // Reset selections
        this.detailedFeedback = { quality: null, location: null, aspect: null };
        document.querySelectorAll('.sf-options button').forEach(btn => btn.classList.remove('active'));
    }

    updateUI() {
        const iterEl = document.getElementById('sf-iteration');
        const paramEl = document.getElementById('sf-current-param');
        const regionEl = document.getElementById('sf-current-region');
        
        if (iterEl) iterEl.textContent = this.session.iteration;
        
        if (this.session.currentVariation) {
            const v = this.session.currentVariation;
            if (paramEl) paramEl.textContent = `${v.param} ${v.delta > 0 ? '+' : ''}${(v.delta * 100).toFixed(1)}%`;
            if (regionEl) regionEl.textContent = `(${(v.region.x * 100).toFixed(0)}%, ${(v.region.y * 100).toFixed(0)}%)`;
        }
    }

    showSummary(improvements, regressions) {
        const ui = document.getElementById('smart-feedback-ui');
        if (!ui) return;
        
        const convergenceRate = improvements / (improvements + regressions) || 0;
        
        ui.innerHTML = `
            <div class="sf-header">
                <h3>✅ Session Complete</h3>
            </div>
            <div class="sf-summary">
                <p>Improvements: <strong>${improvements}</strong></p>
                <p>Regressions: <strong>${regressions}</strong></p>
                <p>Convergence: <strong>${(convergenceRate * 100).toFixed(0)}%</strong></p>
                <p class="sf-note">Your lens profile has been updated and saved.</p>
            </div>
            <button class="sf-close-btn" onclick="smartFeedback.hideUI()">Close</button>
        `;
        
        // Log to metrics if available
        if (typeof metricsLogger !== 'undefined') {
            metricsLogger.logConvergence(convergenceRate, improvements, regressions);
        }
    }

    hideUI() {
        const ui = document.getElementById('smart-feedback-ui');
        if (ui) ui.remove();
    }

    cancelSession() {
        this.session = null;
        this.hideUI();
    }
}

// ==========================================
// LOCAL LEARNER - Hill Climbing + Momentum
// ==========================================

class LocalLearner {
    constructor() {
        this.regionData = new Map(); // region key -> learning data
        this.momentum = 0.7;
        this.learningRate = 0.05;
        this.decayRate = 0.95;
        
        // Parameters to vary
        this.params = ['warpX', 'warpY', 'sharpen', 'contrast'];
        
        this.loadState();
    }

    getRegionKey(region) {
        return `${Math.floor(region.x * 8)}_${Math.floor(region.y * 8)}`;
    }

    getRegionData(region) {
        const key = this.getRegionKey(region);
        if (!this.regionData.has(key)) {
            this.regionData.set(key, {
                params: {},
                velocity: {},
                sensitivity: 1.0,
                feedbackCount: 0
            });
            
            // Initialize each param
            this.params.forEach(p => {
                this.regionData.get(key).params[p] = { value: 0, gradient: 0 };
                this.regionData.get(key).velocity[p] = 0;
            });
        }
        return this.regionData.get(key);
    }

    suggestVariation() {
        // Pick region based on gaze or random
        let region = { x: 0.5, y: 0.5 };
        if (typeof eyeTracking !== 'undefined' && eyeTracking.isTracking()) {
            const gaze = eyeTracking.getPosition();
            region = { x: gaze.x, y: gaze.y };
        } else {
            // Random region with center bias
            region = {
                x: 0.5 + (Math.random() - 0.5) * 0.6,
                y: 0.5 + (Math.random() - 0.5) * 0.6
            };
        }
        
        const data = this.getRegionData(region);
        
        // Pick param to vary - prefer those with higher gradients
        const paramWeights = this.params.map(p => {
            const grad = Math.abs(data.params[p].gradient);
            return { param: p, weight: grad + 0.1 }; // +0.1 to ensure exploration
        });
        
        const totalWeight = paramWeights.reduce((s, pw) => s + pw.weight, 0);
        let r = Math.random() * totalWeight;
        let selectedParam = this.params[0];
        
        for (const pw of paramWeights) {
            r -= pw.weight;
            if (r <= 0) {
                selectedParam = pw.param;
                break;
            }
        }
        
        // Calculate delta using momentum
        const velocity = data.velocity[selectedParam];
        const baseStep = this.learningRate * data.sensitivity;
        
        // Direction: follow gradient if known, else random
        const gradient = data.params[selectedParam].gradient;
        let direction = gradient !== 0 ? Math.sign(gradient) : (Math.random() > 0.5 ? 1 : -1);
        
        // Add some exploration noise
        if (Math.random() < 0.2) direction *= -1;
        
        const delta = direction * baseStep + this.momentum * velocity;
        
        return {
            region,
            param: selectedParam,
            delta: Math.max(-0.1, Math.min(0.1, delta)) // Clamp
        };
    }

    recordFeedback(feedback) {
        const { region, param, delta, result, location, aspect } = feedback;
        const data = this.getRegionData(region);
        
        // Update gradient estimate
        const effectiveResult = result * (aspect === param ? 1.5 : 1.0); // Boost if aspect matches param
        data.params[param].gradient = effectiveResult * Math.sign(delta);
        
        // Update velocity with momentum
        data.velocity[param] = this.momentum * data.velocity[param] + 
                               this.learningRate * effectiveResult * delta;
        
        // Adjust sensitivity based on result
        if (result < 0) {
            data.sensitivity *= this.decayRate; // Reduce step size on regression
        } else if (result > 0) {
            data.sensitivity = Math.min(2.0, data.sensitivity * 1.05); // Slightly increase on success
        }
        
        data.feedbackCount++;
    }

    reinforceRegion(region, param, delta) {
        const data = this.getRegionData(region);
        data.params[param].gradient += Math.sign(delta) * 0.5;
        data.velocity[param] += delta * 0.3;
    }

    propagateToNeighbors(region, param, delta) {
        const offsets = [
            { dx: -1, dy: 0 }, { dx: 1, dy: 0 },
            { dx: 0, dy: -1 }, { dx: 0, dy: 1 }
        ];
        
        offsets.forEach(({ dx, dy }) => {
            const neighbor = {
                x: Math.max(0, Math.min(1, region.x + dx * 0.125)),
                y: Math.max(0, Math.min(1, region.y + dy * 0.125))
            };
            this.reinforceRegion(neighbor, param, delta);
        });
    }

    saveState() {
        try {
            const state = {};
            this.regionData.forEach((data, key) => {
                state[key] = data;
            });
            localStorage.setItem('smartFeedback_learnerState', JSON.stringify(state));
        } catch (e) {
            console.warn('Could not save learner state:', e);
        }
    }

    loadState() {
        try {
            const saved = localStorage.getItem('smartFeedback_learnerState');
            if (saved) {
                const state = JSON.parse(saved);
                Object.entries(state).forEach(([key, data]) => {
                    this.regionData.set(key, data);
                });
            }
        } catch (e) {
            console.warn('Could not load learner state:', e);
        }
    }

    reset() {
        this.regionData.clear();
        localStorage.removeItem('smartFeedback_learnerState');
    }
}

// Global instance
const smartFeedback = new SmartFeedback();
