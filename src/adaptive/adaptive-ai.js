// Adaptive Visual AI Assistant
// Dynamically adjusts screen rendering based on visual profile and real-time feedback

class AdaptiveVisualAI {
    constructor() {
        this.visualProfile = {
            condition: 'complex', // myopia + astigmatism + keratoconus
            myopiaLevel: 'moderate',
            astigmatismAxis: 120, // degrees, right eye predominant
            keratoconus: {
                eye: 'right',
                severity: 'moderate',
                distortionDirection: 'inferior-temporal'
            }
        };

        this.currentFilters = {
            anisotropicSharpening: {
                intensity: 0.3,
                angle: 120, // matches astigmatism axis
                horizontal: 1.0,
                vertical: 1.2
            },
            geometricWarp: {
                enabled: false,
                regions: [],
                intensity: 0
            },
            localContrast: {
                baseLevel: 1.15,
                regions: {
                    left: 1.0,
                    center: 1.15,
                    right: 1.3 // higher for keratoconus eye
                }
            },
            textEdgeEnhancement: {
                enabled: true,
                intensity: 0.4,
                method: 'subpixel'
            },
            globalSettings: {
                brightness: 102,
                saturation: 90,
                fontSize: 110,
                letterSpacing: 0.5,
                lineHeight: 160
            }
        };

        this.feedbackHistory = [];
        this.maxFeedbackHistory = 10;
        this.adjustmentInterval = 5000; // 5 seconds
        this.lastAdjustment = null;
        this.eyePosition = { x: 0.5, y: 0.5 };
        this.isActive = false;
        this.adjustmentTimer = null;
    }

    init() {
        this.loadProfile();
        this.bindFeedbackControls();
        this.createFeedbackUI();
        console.log('[AdaptiveAI] Initialized with profile:', this.visualProfile);
    }

    loadProfile() {
        const saved = localStorage.getItem('adaptiveVisualProfile');
        if (saved) {
            const data = JSON.parse(saved);
            this.visualProfile = { ...this.visualProfile, ...data.profile };
            this.currentFilters = { ...this.currentFilters, ...data.filters };
            this.feedbackHistory = data.feedbackHistory || [];
        }
    }

    saveProfile() {
        localStorage.setItem('adaptiveVisualProfile', JSON.stringify({
            profile: this.visualProfile,
            filters: this.currentFilters,
            feedbackHistory: this.feedbackHistory.slice(-this.maxFeedbackHistory)
        }));
    }

    start() {
        this.isActive = true;
        this.applyFilters();
        this.startAdaptiveLoop();
        this.showFeedbackUI();
        console.log('[AdaptiveAI] Started adaptive mode');
    }

    stop() {
        this.isActive = false;
        if (this.adjustmentTimer) {
            clearInterval(this.adjustmentTimer);
        }
        this.hideFeedbackUI();
        console.log('[AdaptiveAI] Stopped adaptive mode');
    }

    updateEyePosition(position) {
        this.eyePosition = position;
    }


    startAdaptiveLoop() {
        this.adjustmentTimer = setInterval(() => {
            if (this.isActive) {
                const suggestion = this.generateAdjustmentSuggestion();
                this.proposeAdjustment(suggestion);
            }
        }, this.adjustmentInterval);
    }

    generateAdjustmentSuggestion() {
        // Analyze feedback history to determine best adjustment
        const recentFeedback = this.feedbackHistory.slice(-5);
        const positiveRate = recentFeedback.filter(f => f.positive).length / Math.max(recentFeedback.length, 1);
        
        // Determine which region user is focusing on
        const focusRegion = this.getFocusRegion();
        
        // Priority order based on keratoconus + astigmatism
        const adjustmentTypes = [
            'anisotropicSharpening',
            'localContrast',
            'textEdgeEnhancement',
            'geometricWarp'
        ];

        // Select adjustment type based on history
        let adjustmentType = adjustmentTypes[0];
        const lastTypes = recentFeedback.map(f => f.adjustmentType);
        
        // Avoid repeating failed adjustments
        for (const type of adjustmentTypes) {
            const typeHistory = recentFeedback.filter(f => f.adjustmentType === type);
            const typePositiveRate = typeHistory.filter(f => f.positive).length / Math.max(typeHistory.length, 1);
            if (typePositiveRate >= 0.5 || typeHistory.length === 0) {
                adjustmentType = type;
                break;
            }
        }

        return this.createAdjustment(adjustmentType, focusRegion, positiveRate);
    }

    getFocusRegion() {
        const x = this.eyePosition.x;
        if (x < 0.33) return 'left';
        if (x > 0.66) return 'right';
        return 'center';
    }

    createAdjustment(type, region, successRate) {
        const adjustment = {
            type: type,
            region: region,
            timestamp: Date.now(),
            changes: {},
            description: ''
        };

        // Adjust intensity based on success rate
        const intensityMod = successRate > 0.6 ? 1.1 : 0.9;

        switch (type) {
            case 'anisotropicSharpening':
                // For astigmatism at 120°, enhance perpendicular axis
                const currentIntensity = this.currentFilters.anisotropicSharpening.intensity;
                const newIntensity = Math.min(1.0, Math.max(0.1, currentIntensity * intensityMod));
                
                // Adjust based on keratoconus - more sharpening on affected side
                const verticalBoost = region === 'right' ? 1.3 : 1.1;
                
                adjustment.changes = {
                    intensity: newIntensity,
                    vertical: this.currentFilters.anisotropicSharpening.vertical * (successRate > 0.5 ? 1.05 : 0.95),
                    angle: this.visualProfile.astigmatismAxis
                };
                adjustment.description = `Adjusting anisotropic sharpening: intensity ${(newIntensity * 100).toFixed(0)}%, vertical emphasis for ${region} region`;
                break;

            case 'localContrast':
                const baseContrast = this.currentFilters.localContrast.baseLevel;
                const regionContrast = this.currentFilters.localContrast.regions[region];
                
                adjustment.changes = {
                    region: region,
                    contrast: Math.min(1.5, Math.max(0.8, regionContrast * intensityMod))
                };
                adjustment.description = `Adjusting local contrast in ${region} region: ${(adjustment.changes.contrast * 100).toFixed(0)}%`;
                break;

            case 'textEdgeEnhancement':
                const currentEdge = this.currentFilters.textEdgeEnhancement.intensity;
                adjustment.changes = {
                    intensity: Math.min(1.0, Math.max(0.1, currentEdge * intensityMod)),
                    method: currentEdge > 0.6 ? 'subpixel' : 'standard'
                };
                adjustment.description = `Adjusting text edge enhancement: ${(adjustment.changes.intensity * 100).toFixed(0)}%`;
                break;

            case 'geometricWarp':
                // Compensate for keratoconus distortion
                const warpIntensity = this.currentFilters.geometricWarp.intensity;
                adjustment.changes = {
                    enabled: true,
                    intensity: Math.min(0.3, Math.max(0, warpIntensity + (successRate > 0.5 ? 0.02 : -0.02))),
                    direction: this.visualProfile.keratoconus.distortionDirection,
                    region: 'right' // keratoconus eye
                };
                adjustment.description = `Adjusting geometric warp for keratoconus compensation: ${(adjustment.changes.intensity * 100).toFixed(0)}%`;
                break;
        }

        return adjustment;
    }


    proposeAdjustment(adjustment) {
        this.lastAdjustment = adjustment;
        this.showAdjustmentProposal(adjustment);
    }

    applyAdjustment(adjustment) {
        switch (adjustment.type) {
            case 'anisotropicSharpening':
                Object.assign(this.currentFilters.anisotropicSharpening, adjustment.changes);
                break;
            case 'localContrast':
                if (adjustment.changes.region) {
                    this.currentFilters.localContrast.regions[adjustment.changes.region] = adjustment.changes.contrast;
                }
                break;
            case 'textEdgeEnhancement':
                Object.assign(this.currentFilters.textEdgeEnhancement, adjustment.changes);
                break;
            case 'geometricWarp':
                Object.assign(this.currentFilters.geometricWarp, adjustment.changes);
                break;
        }
        
        this.applyFilters();
        this.saveProfile();
    }

    recordFeedback(positive) {
        if (!this.lastAdjustment) return;

        const feedback = {
            adjustmentType: this.lastAdjustment.type,
            adjustment: this.lastAdjustment.changes,
            positive: positive,
            timestamp: Date.now(),
            eyePosition: { ...this.eyePosition }
        };

        this.feedbackHistory.push(feedback);
        
        // Keep only recent history
        if (this.feedbackHistory.length > this.maxFeedbackHistory) {
            this.feedbackHistory = this.feedbackHistory.slice(-this.maxFeedbackHistory);
        }

        if (positive) {
            // Reinforce the adjustment
            this.applyAdjustment(this.lastAdjustment);
            console.log('[AdaptiveAI] Positive feedback - reinforcing adjustment');
        } else {
            // Reduce or reverse the adjustment
            this.reverseAdjustment(this.lastAdjustment);
            console.log('[AdaptiveAI] Negative feedback - reversing adjustment');
        }

        this.saveProfile();
        this.hideAdjustmentProposal();
    }

    reverseAdjustment(adjustment) {
        switch (adjustment.type) {
            case 'anisotropicSharpening':
                this.currentFilters.anisotropicSharpening.intensity *= 0.85;
                break;
            case 'localContrast':
                if (adjustment.changes.region) {
                    this.currentFilters.localContrast.regions[adjustment.changes.region] *= 0.9;
                }
                break;
            case 'textEdgeEnhancement':
                this.currentFilters.textEdgeEnhancement.intensity *= 0.85;
                break;
            case 'geometricWarp':
                this.currentFilters.geometricWarp.intensity *= 0.8;
                break;
        }
        this.applyFilters();
    }

    applyFilters() {
        const contentArea = document.getElementById('content-area');
        if (!contentArea) return;

        const filters = this.currentFilters;
        const output = this.generateFilterOutput();

        // Apply CSS filters
        let filterString = `
            contrast(${output.contrast}%)
            brightness(${output.brightness}%)
            saturate(${output.saturation}%)
        `;
        contentArea.style.filter = filterString.trim();

        // Apply text enhancements
        contentArea.style.fontSize = `${output.fontSize}%`;
        contentArea.style.lineHeight = `${output.lineHeight}%`;
        contentArea.style.letterSpacing = `${output.letterSpacing}px`;

        // Apply anisotropic sharpening via text-shadow
        if (filters.anisotropicSharpening.intensity > 0) {
            const intensity = filters.anisotropicSharpening.intensity;
            const angle = filters.anisotropicSharpening.angle * Math.PI / 180;
            const vScale = filters.anisotropicSharpening.vertical;
            
            const xOffset = Math.cos(angle) * intensity * 0.5;
            const yOffset = Math.sin(angle) * intensity * 0.5 * vScale;
            
            contentArea.style.textShadow = `
                ${xOffset}px ${yOffset}px 0 rgba(0,0,0,0.1),
                ${-xOffset}px ${-yOffset}px 0 rgba(255,255,255,0.1)
            `;
        }

        // Apply geometric warp if enabled
        if (filters.geometricWarp.enabled && filters.geometricWarp.intensity > 0) {
            this.applyGeometricWarp(contentArea);
        }

        // Apply regional contrast
        this.applyRegionalContrast();

        // Dispatch event for other components
        window.dispatchEvent(new CustomEvent('filtersUpdated', { detail: output }));
    }


    applyGeometricWarp(element) {
        const warp = this.currentFilters.geometricWarp;
        if (!warp.enabled || warp.intensity === 0) {
            element.style.transform = 'none';
            return;
        }

        // Apply subtle perspective transform to compensate for keratoconus distortion
        const intensity = warp.intensity;
        let transform = '';

        switch (warp.direction) {
            case 'inferior-temporal':
                // Keratoconus typically causes inferior-temporal cone
                // Compensate by slightly warping the opposite direction
                transform = `perspective(1000px) rotateY(${intensity * 2}deg) rotateX(${-intensity}deg)`;
                break;
            case 'central':
                transform = `perspective(1000px) scale(${1 + intensity * 0.05})`;
                break;
            default:
                transform = 'none';
        }

        element.style.transform = transform;
        element.style.transformOrigin = warp.region === 'right' ? '70% 50%' : '30% 50%';
    }

    applyRegionalContrast() {
        const regions = this.currentFilters.localContrast.regions;
        const leftRegion = document.getElementById('region-left');
        const rightRegion = document.getElementById('region-right');

        if (leftRegion) {
            const leftContrast = regions.left;
            leftRegion.style.backdropFilter = `contrast(${leftContrast * 100}%)`;
            leftRegion.style.opacity = Math.abs(leftContrast - 1) * 2;
        }

        if (rightRegion) {
            const rightContrast = regions.right;
            rightRegion.style.backdropFilter = `contrast(${rightContrast * 100}%)`;
            rightRegion.style.opacity = Math.abs(rightContrast - 1) * 2;
        }
    }

    generateFilterOutput() {
        const f = this.currentFilters;
        const focusRegion = this.getFocusRegion();
        const regionalContrast = f.localContrast.regions[focusRegion] || 1.0;

        return {
            // Global settings
            contrast: Math.round(f.localContrast.baseLevel * regionalContrast * 100),
            brightness: f.globalSettings.brightness,
            saturation: f.globalSettings.saturation,
            fontSize: f.globalSettings.fontSize,
            letterSpacing: f.globalSettings.letterSpacing,
            lineHeight: f.globalSettings.lineHeight,

            // Anisotropic sharpening
            sharpening: {
                enabled: f.anisotropicSharpening.intensity > 0,
                intensity: f.anisotropicSharpening.intensity,
                angle: f.anisotropicSharpening.angle,
                horizontalScale: f.anisotropicSharpening.horizontal,
                verticalScale: f.anisotropicSharpening.vertical
            },

            // Geometric warp
            geometricWarp: {
                enabled: f.geometricWarp.enabled,
                intensity: f.geometricWarp.intensity,
                direction: f.geometricWarp.direction,
                targetRegion: f.geometricWarp.region
            },

            // Local contrast
            localContrast: {
                left: f.localContrast.regions.left,
                center: f.localContrast.regions.center,
                right: f.localContrast.regions.right,
                focusRegion: focusRegion
            },

            // Text enhancement
            textEdgeEnhancement: {
                enabled: f.textEdgeEnhancement.enabled,
                intensity: f.textEdgeEnhancement.intensity,
                method: f.textEdgeEnhancement.method
            },

            // Metadata
            meta: {
                timestamp: Date.now(),
                eyePosition: this.eyePosition,
                feedbackCount: this.feedbackHistory.length,
                lastPositiveFeedback: this.feedbackHistory.filter(f => f.positive).slice(-1)[0]?.timestamp
            }
        };
    }

    // Get current state as JSON (for API/debugging)
    getFilterJSON() {
        return JSON.stringify(this.generateFilterOutput(), null, 2);
    }


    // UI Methods
    createFeedbackUI() {
        const ui = document.createElement('div');
        ui.id = 'adaptive-feedback-ui';
        ui.className = 'adaptive-feedback-ui hidden';
        ui.innerHTML = `
            <div class="feedback-panel">
                <div class="feedback-header">
                    <span class="ai-icon">🤖</span>
                    <span>Visual AI Assistant</span>
                </div>
                <div id="adjustment-proposal" class="adjustment-proposal hidden">
                    <p id="adjustment-description"></p>
                    <div class="feedback-buttons">
                        <button id="feedback-positive" class="feedback-btn positive" title="This helps">👍 Better</button>
                        <button id="feedback-negative" class="feedback-btn negative" title="This doesn't help">👎 Worse</button>
                    </div>
                </div>
                <div class="feedback-status">
                    <span id="ai-status">Analyzing your vision...</span>
                </div>
                <div class="current-filters">
                    <button id="show-filters-btn" class="show-filters-btn">Show Current Filters</button>
                    <pre id="filter-json" class="filter-json hidden"></pre>
                </div>
            </div>
        `;
        document.body.appendChild(ui);
        this.bindFeedbackControls();
    }

    bindFeedbackControls() {
        document.getElementById('feedback-positive')?.addEventListener('click', () => {
            this.recordFeedback(true);
        });

        document.getElementById('feedback-negative')?.addEventListener('click', () => {
            this.recordFeedback(false);
        });

        document.getElementById('show-filters-btn')?.addEventListener('click', () => {
            const jsonEl = document.getElementById('filter-json');
            if (jsonEl) {
                jsonEl.classList.toggle('hidden');
                jsonEl.textContent = this.getFilterJSON();
            }
        });
    }

    showFeedbackUI() {
        document.getElementById('adaptive-feedback-ui')?.classList.remove('hidden');
    }

    hideFeedbackUI() {
        document.getElementById('adaptive-feedback-ui')?.classList.add('hidden');
    }

    showAdjustmentProposal(adjustment) {
        const proposalEl = document.getElementById('adjustment-proposal');
        const descEl = document.getElementById('adjustment-description');
        const statusEl = document.getElementById('ai-status');

        if (proposalEl && descEl) {
            descEl.textContent = adjustment.description;
            proposalEl.classList.remove('hidden');
        }

        if (statusEl) {
            statusEl.textContent = `Suggested adjustment for ${adjustment.region} region`;
        }
    }

    hideAdjustmentProposal() {
        const proposalEl = document.getElementById('adjustment-proposal');
        const statusEl = document.getElementById('ai-status');

        if (proposalEl) {
            proposalEl.classList.add('hidden');
        }

        if (statusEl) {
            statusEl.textContent = 'Analyzing your vision...';
        }
    }

    // Profile configuration
    setVisualProfile(profile) {
        this.visualProfile = { ...this.visualProfile, ...profile };
        this.saveProfile();
        
        // Recalculate base filters based on new profile
        this.initializeFiltersFromProfile();
    }

    initializeFiltersFromProfile() {
        const profile = this.visualProfile;

        // Adjust for astigmatism axis
        this.currentFilters.anisotropicSharpening.angle = profile.astigmatismAxis || 120;
        
        // Adjust for keratoconus
        if (profile.keratoconus) {
            const severity = profile.keratoconus.severity;
            const eye = profile.keratoconus.eye;
            
            // Increase contrast on affected side
            const contrastBoost = severity === 'severe' ? 1.4 : severity === 'moderate' ? 1.3 : 1.15;
            this.currentFilters.localContrast.regions[eye] = contrastBoost;
            
            // Enable geometric warp for moderate/severe
            if (severity !== 'mild') {
                this.currentFilters.geometricWarp.enabled = true;
                this.currentFilters.geometricWarp.intensity = severity === 'severe' ? 0.15 : 0.08;
                this.currentFilters.geometricWarp.direction = profile.keratoconus.distortionDirection;
                this.currentFilters.geometricWarp.region = eye;
            }
        }

        // Adjust for myopia level
        if (profile.myopiaLevel === 'severe') {
            this.currentFilters.globalSettings.fontSize = 125;
            this.currentFilters.textEdgeEnhancement.intensity = 0.6;
        } else if (profile.myopiaLevel === 'moderate') {
            this.currentFilters.globalSettings.fontSize = 115;
            this.currentFilters.textEdgeEnhancement.intensity = 0.45;
        }

        this.applyFilters();
    }
}

// Global instance
const adaptiveAI = new AdaptiveVisualAI();
