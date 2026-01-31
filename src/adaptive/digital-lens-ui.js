// Digital Lens UI Components
// Extends DigitalLens with UI methods

// Add UI methods to DigitalLens prototype
if (typeof DigitalLens !== 'undefined') {
    
    DigitalLens.prototype.showFeedbackUI = function() {
        let ui = document.getElementById('lens-feedback-ui');
        
        if (!ui) {
            ui = document.createElement('div');
            ui.id = 'lens-feedback-ui';
            ui.className = 'lens-feedback-ui';
            ui.innerHTML = `
                <div class="lens-feedback-panel">
                    <div class="lens-feedback-header">
                        <span>🔬 Digital Lens Training</span>
                        <span id="lens-iteration">0/20</span>
                    </div>
                    <div class="lens-feedback-prompt" id="lens-prompt">
                        Preparing micro-adjustment...
                    </div>
                    <div class="lens-feedback-buttons">
                        <button class="lens-btn better" onclick="digitalLens.recordFeedback(true)">👍 Better</button>
                        <button class="lens-btn worse" onclick="digitalLens.recordFeedback(false)">👎 Worse</button>
                    </div>
                    <div class="lens-feedback-info" id="lens-info"></div>
                </div>
            `;
            document.body.appendChild(ui);
        }
        
        ui.classList.add('active');
    };

    DigitalLens.prototype.hideFeedbackUI = function() {
        const ui = document.getElementById('lens-feedback-ui');
        if (ui) ui.classList.remove('active');
    };

    DigitalLens.prototype.promptFeedback = function() {
        const test = this.feedbackSession?.currentTest;
        if (!test) return;
        
        const promptEl = document.getElementById('lens-prompt');
        const iterEl = document.getElementById('lens-iteration');
        const infoEl = document.getElementById('lens-info');
        
        if (promptEl) {
            promptEl.textContent = 'Is this adjustment better or worse?';
        }
        
        if (iterEl) {
            iterEl.textContent = `${this.feedbackSession.iterations + 1}/20`;
        }
        
        if (infoEl) {
            infoEl.textContent = `Region [${test.regionX},${test.regionY}] - ${test.parameter}`;
        }
    };

    DigitalLens.prototype.showFeedbackSummary = function(improvements, total) {
        const promptEl = document.getElementById('lens-prompt');
        const buttonsEl = document.querySelector('.lens-feedback-buttons');
        
        if (promptEl) {
            promptEl.innerHTML = `
                <strong>Training Complete!</strong><br>
                ${improvements}/${total} adjustments improved your vision.<br>
                Profile v${this.profileVersion - 1} saved.
            `;
        }
        
        if (buttonsEl) {
            buttonsEl.innerHTML = `
                <button class="lens-btn" onclick="digitalLens.hideFeedbackUI()">Done</button>
                <button class="lens-btn" onclick="digitalLens.startFeedbackLoop()">Train More</button>
            `;
        }
    };

    DigitalLens.prototype.generateSharpenKernelString = function(angle, intensity) {
        const kernel = this.createAnisotropicKernel(angle, intensity * 0.5, 0.7);
        return kernel.flat().join(' ');
    };

    DigitalLens.prototype.getCorrectionMapJSON = function() {
        return {
            gridSize: this.gridSize,
            visualModel: this.visualCorrectionModel,
            regions: this.correctionMap,
            version: this.profileVersion,
            timestamp: Date.now()
        };
    };

    DigitalLens.prototype.start = function() {
        this.isActive = true;
        this.loadProfile();
        this.applyToDisplay();
    };

    DigitalLens.prototype.stop = function() {
        this.isActive = false;
        const overlay = document.getElementById('lens-grid-overlay');
        if (overlay) overlay.remove();
    };
}

// Global instance
const digitalLens = new DigitalLens(8);
