// Vision Calibration System
// Performs visual tests to create a personalized profile

class VisionCalibration {
    constructor() {
        this.profile = {
            acuityLevel: 100,      // Visual acuity (smaller = worse)
            contrastSensitivity: 100, // Contrast needed (higher = needs more)
            astigmatism: 'none',   // none, horizontal, vertical
            dominantEye: 'equal',  // left, right, equal
            estimatedMyopia: 0,    // Estimated severity 0-3
        };
        
        this.testState = {
            currentStep: 1,
            acuitySize: 48,
            acuityAttempts: 0,
            contrastLevel: 50,
            contrastAttempts: 0
        };
        
        this.letters = ['E', 'F', 'P', 'T', 'O', 'Z', 'L', 'D'];
    }

    init() {
        const savedProfile = localStorage.getItem('visionProfile');
        if (savedProfile) {
            this.profile = JSON.parse(savedProfile);
            this.hideModal();
            return true;
        }
        this.showModal();
        this.drawAstigmatismChart();
        return false;
    }

    showModal() {
        document.getElementById('calibration-modal').classList.add('active');
    }

    hideModal() {
        document.getElementById('calibration-modal').classList.remove('active');
    }

    goToStep(step) {
        document.querySelectorAll('.calibration-step').forEach(el => el.classList.add('hidden'));
        document.querySelectorAll('.step-dot').forEach(el => el.classList.remove('active'));
        
        const stepEl = document.getElementById(`step-${step}`);
        if (stepEl) {
            stepEl.classList.remove('hidden');
        }
        
        const dotEl = document.querySelector(`.step-dot[data-step="${step}"]`);
        if (dotEl) {
            dotEl.classList.add('active');
        }
        
        this.testState.currentStep = step;
    }

    // Step 1: Visual Acuity Test
    recordAcuity(canSee) {
        const letterEl = document.getElementById('acuity-letter');
        const sizeDisplay = document.getElementById('acuity-size');
        
        if (canSee) {
            // Decrease size to find threshold
            this.testState.acuitySize -= 6;
            if (this.testState.acuitySize < 12) {
                // Excellent vision
                this.profile.acuityLevel = 100;
                this.profile.estimatedMyopia = 0;
                this.goToStep(2);
                return;
            }
        } else {
            // Can't see - record threshold
            this.testState.acuityAttempts++;
            if (this.testState.acuityAttempts >= 2) {
                this.profile.acuityLevel = Math.max(20, this.testState.acuitySize);
                this.profile.estimatedMyopia = this.estimateMyopiaFromAcuity(this.testState.acuitySize);
                this.goToStep(2);
                return;
            }
        }
        
        // Update display
        letterEl.style.fontSize = this.testState.acuitySize + 'px';
        letterEl.textContent = this.letters[Math.floor(Math.random() * this.letters.length)];
        sizeDisplay.textContent = this.testState.acuitySize;
    }

    estimateMyopiaFromAcuity(size) {
        if (size >= 36) return 2;  // Moderate
        if (size >= 24) return 1;  // Mild
        return 0;  // Good
    }


    // Step 2: Contrast Sensitivity Test
    recordContrast(canSee) {
        const letterEl = document.getElementById('contrast-letter');
        const levelDisplay = document.getElementById('contrast-level');
        
        if (canSee) {
            // Decrease contrast to find threshold
            this.testState.contrastLevel -= 10;
            if (this.testState.contrastLevel < 10) {
                this.profile.contrastSensitivity = 100;
                this.goToStep(3);
                return;
            }
        } else {
            this.testState.contrastAttempts++;
            if (this.testState.contrastAttempts >= 2) {
                // Higher value = needs more contrast
                this.profile.contrastSensitivity = 100 - this.testState.contrastLevel + 50;
                this.goToStep(3);
                return;
            }
        }
        
        // Update display - lower contrast
        const gray = Math.round(255 - (this.testState.contrastLevel * 2.55));
        letterEl.style.color = `rgb(${gray}, ${gray}, ${gray})`;
        levelDisplay.textContent = this.testState.contrastLevel;
    }

    // Step 3: Astigmatism Check
    drawAstigmatismChart() {
        const canvas = document.getElementById('astigmatism-canvas');
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;
        const radius = 80;
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 2;
        
        // Draw radial lines
        for (let i = 0; i < 12; i++) {
            const angle = (i * 30) * Math.PI / 180;
            ctx.beginPath();
            ctx.moveTo(centerX, centerY);
            ctx.lineTo(
                centerX + Math.cos(angle) * radius,
                centerY + Math.sin(angle) * radius
            );
            ctx.stroke();
        }
    }

    recordAstigmatism(type) {
        this.profile.astigmatism = type;
        this.goToStep(4);
    }

    // Step 4: Eye Dominance
    recordDominance(eye) {
        this.profile.dominantEye = eye;
        this.showResults();
    }

    showResults() {
        this.goToStep('results');
        
        const summaryEl = document.getElementById('profile-summary');
        const items = [];
        
        // Acuity
        if (this.profile.estimatedMyopia === 0) {
            items.push('Visual acuity: Good');
        } else if (this.profile.estimatedMyopia === 1) {
            items.push('Visual acuity: Mild reduction detected');
        } else {
            items.push('Visual acuity: Moderate reduction detected');
        }
        
        // Contrast
        if (this.profile.contrastSensitivity > 120) {
            items.push('Contrast sensitivity: Needs enhancement');
        } else {
            items.push('Contrast sensitivity: Normal');
        }
        
        // Astigmatism
        if (this.profile.astigmatism !== 'equal' && this.profile.astigmatism !== 'none') {
            items.push(`Astigmatism: ${this.profile.astigmatism} axis preference`);
        } else {
            items.push('Astigmatism: Not detected');
        }
        
        // Dominance
        if (this.profile.dominantEye !== 'equal') {
            items.push(`Dominant eye: ${this.profile.dominantEye}`);
        } else {
            items.push('Eye dominance: Balanced');
        }
        
        summaryEl.innerHTML = items.map(item => `<li>${item}</li>`).join('');
    }

    applyProfile() {
        localStorage.setItem('visionProfile', JSON.stringify(this.profile));
        this.hideModal();
        
        // Apply recommended settings based on profile
        if (window.visionAid) {
            window.visionAid.applyCalibrationProfile(this.profile);
        }
    }

    skip() {
        this.hideModal();
    }

    reset() {
        localStorage.removeItem('visionProfile');
        this.profile = {
            acuityLevel: 100,
            contrastSensitivity: 100,
            astigmatism: 'none',
            dominantEye: 'equal',
            estimatedMyopia: 0
        };
        this.testState = {
            currentStep: 1,
            acuitySize: 48,
            acuityAttempts: 0,
            contrastLevel: 50,
            contrastAttempts: 0
        };
        this.goToStep(1);
        this.showModal();
    }

    getProfile() {
        return this.profile;
    }
}

// Global instance
const calibration = new VisionCalibration();
