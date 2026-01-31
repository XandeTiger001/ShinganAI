// Vision Aid Filter Application
// Browser-based visual assistance with adaptive filters

class VisionAidFilter {
    constructor() {
        this.filters = {
            contrast: 100,
            brightness: 100,
            sharpness: 100,
            blur: 0,
            fontSize: 100,
            lineHeight: 140,
            letterSpacing: 0,
            saturation: 100
        };
        
        this.regionalFilters = {
            left: { blur: 0, contrast: 100 },
            right: { blur: 0, contrast: 100 }
        };
        
        this.contentArea = null;
        this.adaptiveMode = false;
        this.visualProfile = null;
        
        this.init();
    }

    init() {
        this.contentArea = document.getElementById('content-area');
        this.bindEvents();
        this.updateAllValueDisplays();
        this.initAdaptiveMode();
        
        // Initialize calibration
        if (typeof calibration !== 'undefined') {
            const hasProfile = calibration.init();
            if (hasProfile) {
                this.visualProfile = calibration.getProfile();
            }
        }
    }

    bindEvents() {
        const sliders = ['contrast', 'brightness', 'sharpness', 'blur', 'font-size', 'line-height', 'letter-spacing', 'saturation'];
        
        sliders.forEach(sliderId => {
            const slider = document.getElementById(sliderId);
            if (slider) {
                slider.addEventListener('input', (e) => {
                    this.updateFilter(sliderId, parseFloat(e.target.value));
                });
            }
        });

        document.getElementById('reset-btn')?.addEventListener('click', () => this.resetFilters());
        document.getElementById('myopia-preset')?.addEventListener('click', () => this.applyMyopiaPreset());
        document.getElementById('astigmatism-preset')?.addEventListener('click', () => this.applyAstigmatismPreset());
        document.getElementById('mild-myopia-preset')?.addEventListener('click', () => this.applyMildMyopiaPreset());
        document.getElementById('medium-myopia-preset')?.addEventListener('click', () => this.applyMediumMyopiaPreset());
        document.getElementById('mild-astigmatism-preset')?.addEventListener('click', () => this.applyMildAstigmatismPreset());
        document.getElementById('moderate-astigmatism-preset')?.addEventListener('click', () => this.applyModerateAstigmatismPreset());
        document.getElementById('recalibrate-btn')?.addEventListener('click', () => this.recalibrate());
        document.getElementById('keratoconus-preset')?.addEventListener('click', () => this.applyKeratoconusPreset());
        document.getElementById('complex-profile-btn')?.addEventListener('click', () => this.showComplexProfileModal());
        document.getElementById('binocular-config-btn')?.addEventListener('click', () => this.showBinocularConfigModal());
        document.getElementById('my-profile-btn')?.addEventListener('click', () => this.applyPersonalProfile());
        
        // AI Assistant toggle
        document.getElementById('ai-assistant-toggle')?.addEventListener('change', (e) => {
            if (e.target.checked) {
                this.enableAIAssistant();
            } else {
                this.disableAIAssistant();
            }
        });
        
        // Binocular mode toggle
        document.getElementById('binocular-mode-toggle')?.addEventListener('change', (e) => {
            if (e.target.checked) {
                this.enableBinocularMode();
            } else {
                this.disableBinocularMode();
            }
        });

        // Anisotropic sharpening controls
        document.getElementById('aniso-sharpen-toggle')?.addEventListener('change', (e) => {
            anisotropicSharpener.enabled = e.target.checked;
            anisotropicSharpener.updateEffect();
        });

        document.getElementById('aniso-angle')?.addEventListener('input', (e) => {
            const angle = parseFloat(e.target.value);
            anisotropicSharpener.setAngle(angle);
            e.target.parentElement.querySelector('.value-display').textContent = angle + '°';
        });

        document.getElementById('aniso-intensity')?.addEventListener('input', (e) => {
            const intensity = parseFloat(e.target.value);
            anisotropicSharpener.setIntensity(intensity);
            e.target.parentElement.querySelector('.value-display').textContent = intensity.toFixed(1);
        });

        document.getElementById('aniso-test-btn')?.addEventListener('click', () => {
            anisotropicSharpener.setTestMode(true);
        });

        // CSF sharpening controls
        document.getElementById('csf-sharpen-toggle')?.addEventListener('change', (e) => {
            csfSharpener.enabled = e.target.checked;
            csfSharpener.applyToContent();
        });

        document.getElementById('csf-angle')?.addEventListener('input', (e) => {
            const angle = parseFloat(e.target.value);
            csfSharpener.setAngle(angle);
            e.target.parentElement.querySelector('.value-display').textContent = angle + '°';
        });

        document.getElementById('csf-strength')?.addEventListener('input', (e) => {
            const strength = parseFloat(e.target.value);
            csfSharpener.setStrength(strength);
            e.target.parentElement.querySelector('.value-display').textContent = strength.toFixed(1);
        });

        // Frequency sharpening controls
        document.getElementById('freq-sharpen-toggle')?.addEventListener('change', (e) => {
            frequencySharpener.enabled = e.target.checked;
            frequencySharpener.process();
        });

        document.getElementById('freq-angle')?.addEventListener('input', (e) => {
            const angle = parseFloat(e.target.value);
            frequencySharpener.setAngle(angle);
            e.target.parentElement.querySelector('.value-display').textContent = angle + '°';
        });

        document.getElementById('freq-strength')?.addEventListener('input', (e) => {
            const strength = parseFloat(e.target.value);
            frequencySharpener.setStrength(strength);
            e.target.parentElement.querySelector('.value-display').textContent = strength.toFixed(1);
        });

        document.getElementById('freq-exaggerate-toggle')?.addEventListener('change', (e) => {
            frequencySharpener.setExaggerate(e.target.checked);
        });

        document.getElementById('freq-inverse-toggle')?.addEventListener('change', (e) => {
            frequencySharpener.setInverseMode(e.target.checked);
        });

        document.getElementById('freq-test-btn')?.addEventListener('click', () => {
            frequencySharpener.showPerceptionTest();
        });

        // PSF correction controls
        document.getElementById('psf-enable-toggle')?.addEventListener('change', (e) => {
            psfCorrection.enabled = e.target.checked;
            psfCorrection.process();
        });

        document.getElementById('psf-axis')?.addEventListener('input', (e) => {
            const axis = parseFloat(e.target.value);
            psfCorrection.setAxis(axis);
            e.target.parentElement.querySelector('.value-display').textContent = axis + '°';
        });

        document.getElementById('psf-eccentricity')?.addEventListener('input', (e) => {
            const ecc = parseFloat(e.target.value);
            psfCorrection.setEccentricity(ecc);
            e.target.parentElement.querySelector('.value-display').textContent = ecc.toFixed(2);
        });

        document.getElementById('psf-text-aggr')?.addEventListener('input', (e) => {
            const aggr = parseFloat(e.target.value);
            psfCorrection.setTextAggressiveness(aggr);
            e.target.parentElement.querySelector('.value-display').textContent = aggr.toFixed(1);
        });

        document.getElementById('psf-before-after-toggle')?.addEventListener('change', (e) => {
            psfCorrection.setBeforeAfter(e.target.checked);
        });
    }

    initAdaptiveMode() {
        const toggle = document.getElementById('adaptive-mode-toggle');
        if (toggle) {
            toggle.addEventListener('change', async (e) => {
                if (e.target.checked) {
                    await this.enableAdaptiveMode();
                } else {
                    this.disableAdaptiveMode();
                }
            });
        }
    }

    async enableAdaptiveMode() {
        if (typeof eyeTracking === 'undefined') {
            console.warn('Eye tracking not available');
            return;
        }
        
        const initialized = await eyeTracking.init();
        if (!initialized) {
            alert('Could not initialize eye tracking. Please check camera permissions.');
            document.getElementById('adaptive-mode-toggle').checked = false;
            return;
        }
        
        const started = await eyeTracking.start();
        if (!started) {
            document.getElementById('adaptive-mode-toggle').checked = false;
            return;
        }
        
        this.adaptiveMode = true;
        
        // Listen for eye position updates
        eyeTracking.onPositionUpdate((position) => {
            this.updateRegionalFilters(position);
        });
    }

    disableAdaptiveMode() {
        if (typeof eyeTracking !== 'undefined') {
            eyeTracking.stop();
        }
        this.adaptiveMode = false;
        this.clearRegionalFilters();
    }


    updateRegionalFilters(position) {
        if (!this.visualProfile) return;
        
        const leftRegion = document.getElementById('region-left');
        const rightRegion = document.getElementById('region-right');
        
        if (!leftRegion || !rightRegion) return;
        
        // Apply different filters based on eye dominance and position
        const dominantEye = this.visualProfile.dominantEye;
        const myopiaLevel = this.visualProfile.estimatedMyopia;
        
        // Calculate filter intensity based on gaze position
        const gazeX = position.x;
        
        // If looking left, enhance left side more
        // If looking right, enhance right side more
        let leftIntensity = 1 - gazeX;  // Higher when looking left
        let rightIntensity = gazeX;      // Higher when looking right
        
        // Adjust based on eye dominance
        if (dominantEye === 'left') {
            // Left eye weaker, needs more help on right side of screen
            rightIntensity *= 1.2;
        } else if (dominantEye === 'right') {
            leftIntensity *= 1.2;
        }
        
        // Apply blur reduction based on myopia level
        const blurReduction = myopiaLevel * 0.5;
        
        leftRegion.style.backdropFilter = `
            contrast(${100 + leftIntensity * 20}%)
            brightness(${100 + leftIntensity * 5}%)
        `;
        leftRegion.style.opacity = leftIntensity * 0.3;
        
        rightRegion.style.backdropFilter = `
            contrast(${100 + rightIntensity * 20}%)
            brightness(${100 + rightIntensity * 5}%)
        `;
        rightRegion.style.opacity = rightIntensity * 0.3;
    }

    clearRegionalFilters() {
        const leftRegion = document.getElementById('region-left');
        const rightRegion = document.getElementById('region-right');
        
        if (leftRegion) {
            leftRegion.style.backdropFilter = 'none';
            leftRegion.style.opacity = 0;
        }
        if (rightRegion) {
            rightRegion.style.backdropFilter = 'none';
            rightRegion.style.opacity = 0;
        }
    }

    applyCalibrationProfile(profile) {
        this.visualProfile = profile;
        
        // Auto-apply settings based on calibration results
        let preset = null;
        
        if (profile.estimatedMyopia >= 2) {
            preset = 'medium-myopia';
        } else if (profile.estimatedMyopia >= 1) {
            preset = 'mild-myopia';
        }
        
        if (profile.astigmatism !== 'none' && profile.astigmatism !== 'equal') {
            preset = 'mild-astigmatism';
        }
        
        if (profile.contrastSensitivity > 120) {
            this.filters.contrast = Math.min(150, 100 + (profile.contrastSensitivity - 100));
        }
        
        // Apply the determined preset
        if (preset === 'medium-myopia') {
            this.applyMediumMyopiaPreset();
        } else if (preset === 'mild-myopia') {
            this.applyMildMyopiaPreset();
        } else if (preset === 'mild-astigmatism') {
            this.applyMildAstigmatismPreset();
        } else {
            this.applyFilters();
        }
    }

    recalibrate() {
        if (typeof calibration !== 'undefined') {
            calibration.reset();
        }
    }

    updateFilter(filterName, value) {
        const filterMap = {
            'contrast': 'contrast',
            'brightness': 'brightness', 
            'sharpness': 'sharpness',
            'blur': 'blur',
            'font-size': 'fontSize',
            'line-height': 'lineHeight',
            'letter-spacing': 'letterSpacing',
            'saturation': 'saturation'
        };

        const filterProp = filterMap[filterName];
        if (filterProp) {
            this.filters[filterProp] = value;
            this.applyFilters();
            this.updateValueDisplay(filterName, value);
        }
    }

    updateValueDisplay(sliderId, value) {
        const slider = document.getElementById(sliderId);
        const valueDisplay = slider?.parentElement.querySelector('.value-display');
        
        if (valueDisplay) {
            if (sliderId === 'letter-spacing') {
                valueDisplay.textContent = `${value}px`;
            } else {
                valueDisplay.textContent = `${Math.round(value)}%`;
            }
        }
    }

    updateAllValueDisplays() {
        const displayMap = {
            'contrast': this.filters.contrast,
            'brightness': this.filters.brightness,
            'sharpness': this.filters.sharpness,
            'blur': this.filters.blur,
            'font-size': this.filters.fontSize,
            'line-height': this.filters.lineHeight,
            'letter-spacing': this.filters.letterSpacing,
            'saturation': this.filters.saturation
        };

        Object.entries(displayMap).forEach(([id, value]) => {
            this.updateValueDisplay(id, value);
        });
    }


    applyFilters() {
        if (!this.contentArea) return;

        const filterString = `
            contrast(${this.filters.contrast}%)
            brightness(${this.filters.brightness}%)
            saturate(${this.filters.saturation}%)
        `;
        this.contentArea.style.filter = filterString.trim();

        this.contentArea.style.fontSize = `${this.filters.fontSize}%`;
        this.contentArea.style.lineHeight = `${this.filters.lineHeight}%`;
        this.contentArea.style.letterSpacing = `${this.filters.letterSpacing}px`;

        if (this.filters.sharpness > 100) {
            const intensity = (this.filters.sharpness - 100) / 500;
            this.contentArea.style.textShadow = `0 0 ${intensity}px currentColor`;
        } else {
            this.contentArea.style.textShadow = 'none';
        }
    }

    resetFilters() {
        this.filters = {
            contrast: 100,
            brightness: 100,
            sharpness: 100,
            blur: 0,
            fontSize: 100,
            lineHeight: 140,
            letterSpacing: 0,
            saturation: 100
        };
        this.contentArea.style.backgroundColor = '';
        this.syncSlidersToFilters();
        this.applyFilters();
    }

    applyMyopiaPreset() {
        this.filters = {
            contrast: 120,
            brightness: 105,
            sharpness: 130,
            blur: 0,
            fontSize: 115,
            lineHeight: 160,
            letterSpacing: 0.5,
            saturation: 100
        };
        this.contentArea.style.backgroundColor = '';
        this.syncSlidersToFilters();
        this.applyFilters();
    }

    applyAstigmatismPreset() {
        this.filters = {
            contrast: 130,
            brightness: 100,
            sharpness: 150,
            blur: 0,
            fontSize: 110,
            lineHeight: 170,
            letterSpacing: 1,
            saturation: 100
        };
        this.contentArea.style.backgroundColor = '';
        this.syncSlidersToFilters();
        this.applyFilters();
    }

    applyMildMyopiaPreset() {
        console.log('=== APPLYING MILD MYOPIA PRESET ===');
        
        // Mild Myopia (-0.5 to -2.0 D equivalent)
        // Real optical correction techniques from corrective lenses:
        // 1. Minification compensation (myopic lenses minify, we enlarge)
        // 2. Contrast enhancement (compensates for retinal blur)
        // 3. Edge enhancement (simulates lens focusing power)
        // 4. Reduced accommodation demand (larger text = less strain)
        
        this.filters = {
            contrast: 130,      // +30% contrast (significant but comfortable)
            brightness: 108,    // Slightly brighter (pupil compensation)
            sharpness: 160,     // Strong edge enhancement (key for myopia)
            blur: 0,
            fontSize: 118,      // 18% larger (minification compensation)
            lineHeight: 170,    // Generous spacing (reduces crowding)
            letterSpacing: 0.8, // Slight spacing (improves separation)
            saturation: 96      // Slightly reduced (chromatic aberration)
        };
        
        console.log('Filters set:', this.filters);
        
        // Enable frequency sharpening (critical for myopia)
        if (typeof frequencySharpener !== 'undefined') {
            console.log('Enabling frequency sharpener...');
            frequencySharpener.enabled = true;
            frequencySharpener.setStrength(1.5); // Strong for text edges
            frequencySharpener.process();
            console.log('Frequency sharpener enabled with strength 1.5');
        } else {
            console.warn('frequencySharpener not available');
        }
        
        // Light neutral background (high contrast mode)
        this.contentArea.style.backgroundColor = '#f8f8f8';
        
        // Apply additional text-shadow for edge definition
        this.contentArea.style.textShadow = '0 0 0.5px rgba(0,0,0,0.3)';
        
        this.syncSlidersToFilters();
        this.applyFilters();
        
        console.log('Mild Myopia preset applied successfully');
        console.log('Content area filter:', this.contentArea.style.filter);
        console.log('Content area fontSize:', this.contentArea.style.fontSize);
        console.log('Text shadow:', this.contentArea.style.textShadow);
    }

    applyMediumMyopiaPreset() {
        console.log('=== APPLYING MEDIUM MYOPIA PRESET ===');
        
        // Medium Myopia (-2.0 to -4.0 D equivalent)
        // Stronger correction needed - based on high myopia lens design:
        // 1. Significant minification compensation (larger text)
        // 2. High contrast (compensates for significant blur)
        // 3. Aggressive edge enhancement (critical for clarity)
        // 4. Maximum line spacing (reduces visual crowding)
        // 5. PSF correction (optical deconvolution)
        
        this.filters = {
            contrast: 150,      // +50% contrast (strong but not excessive)
            brightness: 112,    // Brighter (larger pupil compensation)
            sharpness: 185,     // Very strong edge enhancement
            blur: 0,
            fontSize: 140,      // 40% larger (significant minification compensation)
            lineHeight: 190,    // Maximum spacing (critical for myopia)
            letterSpacing: 1.3, // Wide spacing (clear letter separation)
            saturation: 92      // Reduced chromatic aberration
        };
        
        console.log('Filters set:', this.filters);
        
        // Enable frequency sharpening with maximum strength
        if (typeof frequencySharpener !== 'undefined') {
            console.log('Enabling frequency sharpener...');
            frequencySharpener.enabled = true;
            frequencySharpener.setStrength(1.9); // Maximum for text clarity
            frequencySharpener.process();
            console.log('Frequency sharpener enabled with strength 1.9');
        } else {
            console.warn('frequencySharpener not available');
        }
        
        // Enable PSF correction (optical deconvolution for myopic blur)
        if (typeof psfCorrection !== 'undefined') {
            console.log('Enabling PSF correction...');
            psfCorrection.enabled = true;
            psfCorrection.setEccentricity(0.3); // Circular blur for myopia
            psfCorrection.setTextAggressiveness(1.8); // Strong text correction
            psfCorrection.process();
            console.log('PSF correction enabled for myopic blur');
        } else {
            console.warn('psfCorrection not available');
        }
        
        // Very light background (maximum contrast mode)
        this.contentArea.style.backgroundColor = '#f5f5f5';
        
        // Strong text-shadow for maximum edge definition
        this.contentArea.style.textShadow = '0 0 0.8px rgba(0,0,0,0.4), 0 0 1px rgba(0,0,0,0.2)';
        
        this.syncSlidersToFilters();
        this.applyFilters();
        
        console.log('Medium Myopia preset applied successfully');
        console.log('Content area filter:', this.contentArea.style.filter);
        console.log('Content area fontSize:', this.contentArea.style.fontSize);
        console.log('Text shadow:', this.contentArea.style.textShadow);
    }

    applyMildAstigmatismPreset() {
        console.log('=== APPLYING MILD ASTIGMATISM PRESET ===');
        
        // Mild Astigmatism (0.5-1.5 D cylinder equivalent)
        // Real optical correction techniques from cylindrical lenses:
        // 1. Directional sharpening aligned to astigmatism axis (120° typical)
        // 2. Anisotropic kernels (strong along blur axis, weak perpendicular)
        // 3. Reduce ghosting/doubling in specific directions
        // 4. Moderate contrast increase (compensates for directional blur)
        // 5. Increased letter spacing (reduces overlap from ghosting)
        // 6. PSF correction for elliptical blur pattern
        
        this.filters = {
            contrast: 135,      // +35% contrast (stronger compensation for directional blur)
            brightness: 105,    // Slightly brighter (pupil compensation)
            sharpness: 145,     // Strong edge enhancement (critical for astigmatism)
            blur: 0,
            fontSize: 115,      // 15% larger (improves readability with ghosting)
            lineHeight: 175,    // Generous spacing (reduces line overlap)
            letterSpacing: 1.2, // Wide spacing (critical to separate ghost images)
            saturation: 88      // Reduced chromatic aberration
        };
        
        console.log('Filters set:', this.filters);
        
        // Enable anisotropic sharpening (directional correction - KEY for astigmatism)
        if (typeof anisotropicSharpener !== 'undefined') {
            console.log('Enabling anisotropic sharpener...');
            anisotropicSharpener.enabled = true;
            anisotropicSharpener.setAngle(120); // Typical astigmatism axis
            anisotropicSharpener.setIntensity(1.6); // Stronger intensity (was 1.3)
            console.log('Anisotropic sharpener enabled at 120° with intensity 1.6');
        } else {
            console.warn('anisotropicSharpener not available');
        }
        
        // Enable frequency sharpening for text clarity
        if (typeof frequencySharpener !== 'undefined') {
            console.log('Enabling frequency sharpener...');
            frequencySharpener.enabled = true;
            frequencySharpener.setAngle(120); // Match astigmatism axis
            frequencySharpener.setStrength(1.4); // Stronger (was 1.1)
            frequencySharpener.process();
            console.log('Frequency sharpener enabled with strength 1.4');
        } else {
            console.warn('frequencySharpener not available');
        }
        
        // Enable PSF correction (elliptical blur compensation - CRITICAL for astigmatism)
        if (typeof psfCorrection !== 'undefined') {
            console.log('Enabling PSF correction...');
            psfCorrection.enabled = true;
            psfCorrection.setAxis(120); // Match astigmatism axis
            psfCorrection.setEccentricity(0.55); // Moderate elliptical blur
            psfCorrection.setTextAggressiveness(1.4); // Strong text correction
            psfCorrection.process();
            console.log('PSF correction enabled for elliptical blur');
        } else {
            console.warn('psfCorrection not available');
        }
        
        // Directional text shadow (reduces ghosting perception)
        // Shadow perpendicular to blur axis to counteract ghosting
        const shadowAngle = (120 + 90) % 180; // Perpendicular to blur
        const shadowRad = (shadowAngle * Math.PI) / 180;
        const shadowX = Math.cos(shadowRad) * 0.5;
        const shadowY = Math.sin(shadowRad) * 0.5;
        this.contentArea.style.textShadow = `${shadowX}px ${shadowY}px 0.6px rgba(0,0,0,0.35)`;
        
        // Warm neutral background (reduces visual fatigue)
        this.contentArea.style.backgroundColor = '#f9f9f7';
        
        this.syncSlidersToFilters();
        this.applyFilters();
        
        console.log('Mild Astigmatism preset applied successfully');
        console.log('Content area filter:', this.contentArea.style.filter);
        console.log('Text shadow:', this.contentArea.style.textShadow);
    }

    applyModerateAstigmatismPreset() {
        console.log('=== APPLYING MODERATE ASTIGMATISM PRESET ===');
        
        // Moderate Astigmatism (1.5-3.0 D cylinder equivalent)
        // Real optical correction from toric/cylindrical lenses:
        // 1. Very strong anisotropic sharpening (primary correction)
        // 2. PSF correction for elliptical blur (optical deconvolution)
        // 3. High contrast to overcome significant directional blur
        // 4. Large text size and maximum spacing
        // 5. Aggressive directional edge enhancement
        // 6. Triple correction system (anisotropic + frequency + PSF)
        
        this.filters = {
            contrast: 155,      // +55% contrast (very strong compensation)
            brightness: 108,    // Brighter (pupil compensation)
            sharpness: 170,     // Very strong edge enhancement
            blur: 0,
            fontSize: 130,      // 30% larger (significant size increase)
            lineHeight: 190,    // Maximum spacing (critical for ghosting)
            letterSpacing: 1.8, // Very wide spacing (separates ghost images)
            saturation: 75      // Significantly reduced chromatic aberration
        };
        
        console.log('Filters set:', this.filters);
        
        // Enable anisotropic sharpening (CRITICAL - primary correction)
        if (typeof anisotropicSharpener !== 'undefined') {
            console.log('Enabling anisotropic sharpener...');
            anisotropicSharpener.enabled = true;
            anisotropicSharpener.setAngle(120); // Typical astigmatism axis
            anisotropicSharpener.setIntensity(2.4); // Very strong intensity (was 2.0)
            console.log('Anisotropic sharpener enabled at 120° with intensity 2.4');
        } else {
            console.warn('anisotropicSharpener not available');
        }
        
        // Enable frequency sharpening with maximum strength
        if (typeof frequencySharpener !== 'undefined') {
            console.log('Enabling frequency sharpener...');
            frequencySharpener.enabled = true;
            frequencySharpener.setAngle(120); // Match astigmatism axis
            frequencySharpener.setStrength(1.9); // Maximum strength (was 1.6)
            frequencySharpener.process();
            console.log('Frequency sharpener enabled with strength 1.9');
        } else {
            console.warn('frequencySharpener not available');
        }
        
        // Enable PSF correction (elliptical blur compensation - CRITICAL)
        if (typeof psfCorrection !== 'undefined') {
            console.log('Enabling PSF correction...');
            psfCorrection.enabled = true;
            psfCorrection.setAxis(120); // Match astigmatism axis
            psfCorrection.setEccentricity(0.8); // Very high eccentricity (was 0.7)
            psfCorrection.setTextAggressiveness(1.9); // Maximum text correction (was 1.6)
            psfCorrection.process();
            console.log('PSF correction enabled with high eccentricity 0.8');
        } else {
            console.warn('psfCorrection not available');
        }
        
        // Strong directional text shadow (counteracts ghosting)
        // Shadow perpendicular to blur axis
        const shadowAngle = (120 + 90) % 180;
        const shadowRad = (shadowAngle * Math.PI) / 180;
        const shadowX = Math.cos(shadowRad) * 0.8;
        const shadowY = Math.sin(shadowRad) * 0.8;
        this.contentArea.style.textShadow = `
            ${shadowX}px ${shadowY}px 0.8px rgba(0,0,0,0.4),
            ${shadowX * 0.5}px ${shadowY * 0.5}px 1.2px rgba(0,0,0,0.2)
        `;
        
        // Warm neutral background
        this.contentArea.style.backgroundColor = '#f7f7f5';
        
        this.syncSlidersToFilters();
        this.applyFilters();
        
        console.log('Moderate Astigmatism preset applied successfully');
        console.log('Content area filter:', this.contentArea.style.filter);
        console.log('Text shadow:', this.contentArea.style.textShadow);
    }

    applyKeratoconusPreset() {
        console.log('=== APPLYING KERATOCONUS PRESET ===');
        
        // Keratoconus - Complex irregular astigmatism
        // Real optical correction techniques:
        // 1. Very high contrast (compensates for severe irregular blur)
        // 2. Strong directional sharpening (multiple axes)
        // 3. PSF correction with high eccentricity
        // 4. Large text size (critical for readability)
        // 5. Maximum spacing (reduces visual crowding)
        // 6. Reduced saturation (minimizes chromatic aberration)
        // 7. Adaptive grid correction if available
        
        this.filters = {
            contrast: 155,      // +55% contrast (very strong compensation)
            brightness: 108,    // Slightly brighter
            sharpness: 140,     // Moderate sharpness (avoid over-sharpening artifacts)
            blur: 0,
            fontSize: 140,      // 40% larger (critical for keratoconus)
            lineHeight: 195,    // Maximum spacing
            letterSpacing: 1.8, // Very wide spacing (reduces ghosting overlap)
            saturation: 70      // Significantly reduced (chromatic aberration)
        };
        
        console.log('Filters set:', this.filters);
        
        // Enable anisotropic sharpening (inferior-temporal direction typical)
        if (typeof anisotropicSharpener !== 'undefined') {
            console.log('Enabling anisotropic sharpener...');
            anisotropicSharpener.enabled = true;
            anisotropicSharpener.setAngle(135); // Inferior-temporal axis
            anisotropicSharpener.setIntensity(1.8);
            console.log('Anisotropic sharpener enabled at 135° with intensity 1.8');
        } else {
            console.warn('anisotropicSharpener not available');
        }
        
        // Enable frequency sharpening
        if (typeof frequencySharpener !== 'undefined') {
            console.log('Enabling frequency sharpener...');
            frequencySharpener.enabled = true;
            frequencySharpener.setAngle(135);
            frequencySharpener.setStrength(1.5);
            frequencySharpener.process();
            console.log('Frequency sharpener enabled');
        } else {
            console.warn('frequencySharpener not available');
        }
        
        // Enable PSF correction with high eccentricity
        if (typeof psfCorrection !== 'undefined') {
            console.log('Enabling PSF correction...');
            psfCorrection.enabled = true;
            psfCorrection.setAxis(135);
            psfCorrection.setEccentricity(0.85); // Very high eccentricity
            psfCorrection.setTextAggressiveness(1.9);
            psfCorrection.process();
            console.log('PSF correction enabled with high eccentricity');
        } else {
            console.warn('psfCorrection not available');
        }
        
        // Neutral warm background (reduces visual noise)
        this.contentArea.style.backgroundColor = '#f6f6f4';
        
        this.syncSlidersToFilters();
        this.applyFilters();
        
        // Enable AI assistant for keratoconus if available
        if (typeof adaptiveAI !== 'undefined') {
            console.log('Configuring AI assistant for keratoconus...');
            adaptiveAI.setVisualProfile({
                condition: 'keratoconus',
                keratoconus: {
                    eye: 'right',
                    severity: 'moderate',
                    distortionDirection: 'inferior-temporal'
                }
            });
            console.log('AI assistant configured');
        }
        
        console.log('Keratoconus preset applied successfully');
        console.log('Content area filter:', this.contentArea.style.filter);
    }

    enableAIAssistant() {
        if (typeof adaptiveAI !== 'undefined') {
            adaptiveAI.init();
            adaptiveAI.start();
            
            // Connect eye tracking to AI
            if (typeof eyeTracking !== 'undefined' && eyeTracking.isTracking()) {
                eyeTracking.onPositionUpdate((position) => {
                    adaptiveAI.updateEyePosition(position);
                });
            }
        }
    }

    disableAIAssistant() {
        if (typeof adaptiveAI !== 'undefined') {
            adaptiveAI.stop();
        }
    }
    
    enableBinocularMode() {
        console.log('Enabling binocular correction mode...');
        
        if (typeof binocularCorrection === 'undefined') {
            console.error('Binocular correction system not available');
            document.getElementById('binocular-mode-toggle').checked = false;
            return;
        }
        
        binocularCorrection.init();
        binocularCorrection.enable();
        
        const eyeTrackingToggle = document.getElementById('adaptive-mode-toggle');
        if (eyeTrackingToggle && !eyeTrackingToggle.checked) {
            eyeTrackingToggle.checked = true;
            this.enableAdaptiveMode();
        }
        
        this.startBinocularDebugUpdates();
        console.log('Binocular correction mode enabled');
    }
    
    disableBinocularMode() {
        if (typeof binocularCorrection !== 'undefined') {
            binocularCorrection.disable();
        }
        
        if (this.binocularDebugInterval) {
            clearInterval(this.binocularDebugInterval);
            this.binocularDebugInterval = null;
        }
        
        document.getElementById('binocular-debug-info')?.classList.add('hidden');
    }
    
    startBinocularDebugUpdates() {
        const debugInfo = document.getElementById('binocular-debug-info');
        const debugContent = document.getElementById('binocular-debug-content');
        
        if (!debugInfo || !debugContent) return;
        
        debugInfo.classList.remove('hidden');
        
        this.binocularDebugInterval = setInterval(() => {
            if (typeof binocularCorrection !== 'undefined' && binocularCorrection.enabled) {
                const info = binocularCorrection.getDebugInfo();
                debugContent.innerHTML = `
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 5px;">
                        <div style="border-left: 3px solid #00ff00; padding-left: 8px;">
                            <strong>Left:</strong> ${info.leftEye.distance}<br>
                            Gaze: ${info.leftEye.gaze}<br>
                            ${info.leftEye.angle}
                        </div>
                        <div style="border-left: 3px solid #0000ff; padding-left: 8px;">
                            <strong>Right:</strong> ${info.rightEye.distance}<br>
                            Gaze: ${info.rightEye.gaze}<br>
                            ${info.rightEye.angle}
                        </div>
                    </div>
                    <div style="margin-top: 5px; font-size: 10px;">
                        Vergence: ${info.vergence} | Avg: ${info.avgDistance}
                    </div>
                `;
            }
        }, 500);
    }
    
    showBinocularConfigModal() {
        alert('Binocular configuration: Set individual eye corrections in the Complex Profile modal, then enable Binocular Mode for independent eye tracking.');
    }
    
    applyPersonalProfile() {
        console.log('Applying personal profile...');
        if (typeof personalProfile !== 'undefined') {
            personalProfile.applyMyPersonalProfile(this);
        } else {
            console.error('Personal profile system not loaded');
        }
    }

    showComplexProfileModal() {
        console.log('Opening Complex Profile Modal...');
        
        // Create modal for complex visual profile configuration
        const existingModal = document.getElementById('complex-profile-modal');
        if (existingModal) {
            existingModal.classList.add('active');
            return;
        }

        const modal = document.createElement('div');
        modal.id = 'complex-profile-modal';
        modal.className = 'modal active';
        modal.innerHTML = `
            <div class="modal-content complex-profile-content">
                <h2>🔬 Advanced Visual Profile Configuration</h2>
                <p class="modal-subtitle">Configure precise optical corrections</p>
                
                <div class="profile-form">
                    <div class="form-section">
                        <h3>Primary Condition</h3>
                        <div class="form-group">
                            <label>Condition Type</label>
                            <select id="primary-condition" onchange="window.visionAid.updateProfileForm()">
                                <option value="myopia">Myopia</option>
                                <option value="astigmatism">Astigmatism</option>
                                <option value="keratoconus">Keratoconus</option>
                                <option value="complex">Multiple Conditions</option>
                            </select>
                        </div>
                        
                        <div class="form-group">
                            <label>Affected Eye</label>
                            <select id="affected-eye">
                                <option value="right">Right Eye (OD)</option>
                                <option value="left">Left Eye (OS)</option>
                                <option value="both">Both Eyes (OU)</option>
                            </select>
                        </div>
                        
                        <div class="form-group">
                            <label>Overall Severity</label>
                            <select id="condition-severity">
                                <option value="mild">Mild</option>
                                <option value="moderate">Moderate</option>
                                <option value="severe">Severe</option>
                            </select>
                        </div>
                    </div>
                    
                    <!-- Astigmatism Parameters -->
                    <div class="form-section" id="astigmatism-params">
                        <h3>Astigmatism Parameters</h3>
                        <div class="form-group">
                            <label>Axis (0-180°) <span class="param-info">Direction of steepest curvature</span></label>
                            <input type="number" id="astigmatism-axis" min="0" max="180" value="120" step="5">
                            <span class="value-display">120°</span>
                        </div>
                        
                        <div class="form-group">
                            <label>Cylinder Power (-0.5 to -6.0 D)</label>
                            <input type="number" id="cylinder-power" min="-6" max="-0.5" value="-2.0" step="0.25">
                            <span class="value-display">-2.0 D</span>
                        </div>
                        
                        <div class="form-group">
                            <label>Astigmatism Type</label>
                            <select id="astigmatism-type">
                                <option value="regular">Regular (symmetric)</option>
                                <option value="irregular">Irregular (asymmetric)</option>
                                <option value="oblique">Oblique (30-60° or 120-150°)</option>
                            </select>
                        </div>
                    </div>
                    
                    <!-- Keratoconus Advanced Parameters -->
                    <div class="form-section hidden" id="keratoconus-params">
                        <h3>🔬 Keratoconus Clinical Parameters</h3>
                        
                        <div class="form-group">
                            <label>Amsler-Krumeich Stage</label>
                            <select id="kc-stage">
                                <option value="1">Stage 1 (Mild: K < 48D, Myopia < -5D)</option>
                                <option value="2" selected>Stage 2 (Moderate: K 48-53D, Myopia -5 to -8D)</option>
                                <option value="3">Stage 3 (Advanced: K 53-55D, Myopia -8 to -10D)</option>
                                <option value="4">Stage 4 (Severe: K > 55D, Scarring)</option>
                            </select>
                        </div>
                        
                        <div class="form-group">
                            <label>Cone Location</label>
                            <select id="kc-location">
                                <option value="central">Central (0-2mm from apex)</option>
                                <option value="paracentral">Paracentral (2-4mm from apex)</option>
                                <option value="inferior">Inferior (most common)</option>
                                <option value="inferior-temporal" selected>Inferior-Temporal (typical)</option>
                                <option value="superior">Superior (rare)</option>
                            </select>
                        </div>
                        
                        <div class="form-group">
                            <label>Steepest K-Reading (Keratometry)</label>
                            <input type="number" id="kc-k-reading" min="40" max="65" value="52" step="0.5">
                            <span class="value-display">52.0 D</span>
                            <small class="param-help">Normal: 42-46D | Keratoconus: 48-65D</small>
                        </div>
                        
                        <div class="form-group">
                            <label>Corneal Thickness (Thinnest Point)</label>
                            <input type="number" id="kc-thickness" min="300" max="550" value="450" step="10">
                            <span class="value-display">450 μm</span>
                            <small class="param-help">Normal: 520-550μm | Keratoconus: 300-480μm</small>
                        </div>
                        
                        <div class="form-group">
                            <label>Irregular Astigmatism (Diopters)</label>
                            <input type="number" id="kc-irregularity" min="0" max="10" value="4" step="0.5">
                            <span class="value-display">4.0 D</span>
                            <small class="param-help">Mild: 1-3D | Moderate: 3-6D | Severe: >6D</small>
                        </div>
                        
                        <div class="form-group">
                            <label>Coma Aberration Level</label>
                            <select id="kc-coma">
                                <option value="low">Low (< 0.5 μm)</option>
                                <option value="moderate" selected>Moderate (0.5-1.5 μm)</option>
                                <option value="high">High (> 1.5 μm)</option>
                            </select>
                        </div>
                        
                        <div class="form-group">
                            <label>Ghosting Direction</label>
                            <select id="kc-ghosting">
                                <option value="inferior">Inferior (downward)</option>
                                <option value="inferior-temporal" selected>Inferior-Temporal (down-right)</option>
                                <option value="temporal">Temporal (right)</option>
                                <option value="multiple">Multiple Directions</option>
                            </select>
                        </div>
                        
                        <div class="form-group">
                            <label>Scarring Present</label>
                            <select id="kc-scarring">
                                <option value="none" selected>None</option>
                                <option value="mild">Mild (peripheral)</option>
                                <option value="moderate">Moderate (paracentral)</option>
                                <option value="severe">Severe (central)</option>
                            </select>
                        </div>
                    </div>
                    
                    <!-- Myopia Parameters -->
                    <div class="form-section" id="myopia-params">
                        <h3>Myopia Parameters</h3>
                        <div class="form-group">
                            <label>Spherical Power (Diopters)</label>
                            <input type="number" id="sphere-power" min="-15" max="0" value="-3.0" step="0.25">
                            <span class="value-display">-3.0 D</span>
                            <small class="param-help">Mild: -0.5 to -3D | Moderate: -3 to -6D | High: > -6D</small>
                        </div>
                    </div>
                </div>
                
                <div class="modal-actions">
                    <button class="action-btn" onclick="window.visionAid.applyComplexProfile()">✓ Apply Configuration</button>
                    <button class="skip-btn" onclick="window.visionAid.closeComplexProfileModal()">Cancel</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        
        // Add event listeners for real-time value updates
        this.setupProfileFormListeners();
        
        // Initial form update
        this.updateProfileForm();
        
        console.log('Complex Profile Modal created successfully');
    }
    
    setupProfileFormListeners() {
        // Update value displays in real-time
        const inputs = [
            'astigmatism-axis', 'cylinder-power', 'kc-k-reading', 
            'kc-thickness', 'kc-irregularity', 'sphere-power'
        ];
        
        inputs.forEach(id => {
            const input = document.getElementById(id);
            if (input) {
                input.addEventListener('input', (e) => {
                    const display = e.target.parentElement.querySelector('.value-display');
                    if (display) {
                        let value = e.target.value;
                        if (id === 'astigmatism-axis') value += '°';
                        else if (id === 'kc-thickness') value += ' μm';
                        else if (id.includes('power') || id === 'kc-k-reading' || id === 'kc-irregularity') value += ' D';
                        display.textContent = value;
                    }
                });
            }
        });
    }
    
    updateProfileForm() {
        const condition = document.getElementById('primary-condition')?.value;
        const kcParams = document.getElementById('keratoconus-params');
        const astigParams = document.getElementById('astigmatism-params');
        const myopiaParams = document.getElementById('myopia-params');
        
        if (!condition) return;
        
        // Show/hide sections based on condition
        if (condition === 'keratoconus') {
            kcParams?.classList.remove('hidden');
            astigParams?.classList.add('hidden');
            myopiaParams?.classList.add('hidden');
        } else if (condition === 'astigmatism') {
            kcParams?.classList.add('hidden');
            astigParams?.classList.remove('hidden');
            myopiaParams?.classList.add('hidden');
        } else if (condition === 'myopia') {
            kcParams?.classList.add('hidden');
            astigParams?.classList.add('hidden');
            myopiaParams?.classList.remove('hidden');
        } else if (condition === 'complex') {
            kcParams?.classList.remove('hidden');
            astigParams?.classList.remove('hidden');
            myopiaParams?.classList.remove('hidden');
        }
    }
    
    closeComplexProfileModal() {
        const modal = document.getElementById('complex-profile-modal');
        if (modal) {
            modal.classList.remove('active');
        }
    }

    applyComplexProfile() {
        console.log('=== APPLYING COMPLEX PROFILE ===');
        
        const condition = document.getElementById('primary-condition')?.value || 'complex';
        const eye = document.getElementById('affected-eye')?.value || 'right';
        const severity = document.getElementById('condition-severity')?.value || 'moderate';
        
        console.log('Condition:', condition, 'Eye:', eye, 'Severity:', severity);
        
        // Get parameters based on condition
        let config = {
            condition: condition,
            eye: eye,
            severity: severity
        };
        
        if (condition === 'keratoconus' || condition === 'complex') {
            // Keratoconus clinical parameters
            const kcStage = parseInt(document.getElementById('kc-stage')?.value) || 2;
            const kcLocation = document.getElementById('kc-location')?.value || 'inferior-temporal';
            const kcKReading = parseFloat(document.getElementById('kc-k-reading')?.value) || 52;
            const kcThickness = parseInt(document.getElementById('kc-thickness')?.value) || 450;
            const kcIrregularity = parseFloat(document.getElementById('kc-irregularity')?.value) || 4;
            const kcComa = document.getElementById('kc-coma')?.value || 'moderate';
            const kcGhosting = document.getElementById('kc-ghosting')?.value || 'inferior-temporal';
            const kcScarring = document.getElementById('kc-scarring')?.value || 'none';
            
            config.keratoconus = {
                stage: kcStage,
                location: kcLocation,
                kReading: kcKReading,
                thickness: kcThickness,
                irregularity: kcIrregularity,
                coma: kcComa,
                ghosting: kcGhosting,
                scarring: kcScarring
            };
            
            console.log('Keratoconus params:', config.keratoconus);
            
            // Apply keratoconus-specific corrections
            this.applyKeratoconusCorrection(config.keratoconus);
        }
        
        if (condition === 'astigmatism' || condition === 'complex') {
            const axis = parseInt(document.getElementById('astigmatism-axis')?.value) || 120;
            const cylinder = parseFloat(document.getElementById('cylinder-power')?.value) || -2.0;
            const astigType = document.getElementById('astigmatism-type')?.value || 'regular';
            
            config.astigmatism = {
                axis: axis,
                cylinder: cylinder,
                type: astigType
            };
            
            console.log('Astigmatism params:', config.astigmatism);
            
            // Apply astigmatism corrections
            this.applyAstigmatismCorrection(config.astigmatism);
        }
        
        if (condition === 'myopia' || condition === 'complex') {
            const sphere = parseFloat(document.getElementById('sphere-power')?.value) || -3.0;
            
            config.myopia = {
                sphere: sphere
            };
            
            console.log('Myopia params:', config.myopia);
            
            // Apply myopia corrections
            this.applyMyopiaCorrection(config.myopia);
        }
        
        // Configure adaptive AI with complex profile
        if (typeof adaptiveAI !== 'undefined') {
            console.log('Configuring AI assistant...');
            adaptiveAI.setVisualProfile(config);
            
            // Start AI assistant
            const aiToggle = document.getElementById('ai-assistant-toggle');
            if (aiToggle) {
                aiToggle.checked = true;
                this.enableAIAssistant();
            }
        }
        
        // Close modal
        this.closeComplexProfileModal();
        
        console.log('Complex profile applied successfully');
    }
    
    applyKeratoconusCorrection(kcParams) {
        console.log('Applying keratoconus-specific corrections...');
        
        // Calculate correction intensity based on clinical parameters
        const stage = kcParams.stage;
        const kReading = kcParams.kReading;
        const irregularity = kcParams.irregularity;
        const scarring = kcParams.scarring;
        
        // Base corrections on Amsler-Krumeich stage
        let contrastBoost, fontSizeIncrease, spacingIncrease, sharpnessLevel;
        
        switch(stage) {
            case 1: // Mild
                contrastBoost = 130;
                fontSizeIncrease = 120;
                spacingIncrease = 175;
                sharpnessLevel = 145;
                break;
            case 2: // Moderate
                contrastBoost = 155;
                fontSizeIncrease = 140;
                spacingIncrease = 195;
                sharpnessLevel = 140;
                break;
            case 3: // Advanced
                contrastBoost = 170;
                fontSizeIncrease = 160;
                spacingIncrease = 210;
                sharpnessLevel = 130;
                break;
            case 4: // Severe
                contrastBoost = 185;
                fontSizeIncrease = 180;
                spacingIncrease = 220;
                sharpnessLevel = 120;
                break;
            default:
                contrastBoost = 155;
                fontSizeIncrease = 140;
                spacingIncrease = 195;
                sharpnessLevel = 140;
        }
        
        // Adjust for K-reading (steeper = more correction)
        if (kReading > 55) {
            contrastBoost += 15;
            fontSizeIncrease += 20;
        } else if (kReading > 50) {
            contrastBoost += 10;
            fontSizeIncrease += 10;
        }
        
        // Adjust for irregularity
        const irregularityFactor = Math.min(irregularity / 4, 1.5);
        spacingIncrease *= (1 + irregularityFactor * 0.2);
        
        // Reduce sharpness if scarring present (avoid artifacts)
        if (scarring === 'moderate' || scarring === 'severe') {
            sharpnessLevel -= 20;
        }
        
        // Apply filters
        this.filters = {
            contrast: Math.min(200, contrastBoost),
            brightness: 108,
            sharpness: sharpnessLevel,
            blur: 0,
            fontSize: Math.min(200, fontSizeIncrease),
            lineHeight: Math.min(250, spacingIncrease),
            letterSpacing: 1.5 + (irregularity * 0.2),
            saturation: 70 - (stage * 5) // More desaturation for advanced stages
        };
        
        console.log('KC Filters:', this.filters);
        
        // Determine axis from cone location
        let axis = 135; // Default inferior-temporal
        switch(kcParams.location) {
            case 'inferior': axis = 90; break;
            case 'inferior-temporal': axis = 135; break;
            case 'temporal': axis = 180; break;
            case 'superior': axis = 45; break;
            case 'central': axis = 120; break;
        }
        
        // Enable correction systems
        if (typeof anisotropicSharpener !== 'undefined') {
            anisotropicSharpener.enabled = true;
            anisotropicSharpener.setAngle(axis);
            anisotropicSharpener.setIntensity(1.5 + (irregularity * 0.2));
            console.log(`Anisotropic sharpener: ${axis}°, intensity ${1.5 + (irregularity * 0.2)}`);
        }
        
        if (typeof frequencySharpener !== 'undefined') {
            frequencySharpener.enabled = true;
            frequencySharpener.setAngle(axis);
            frequencySharpener.setStrength(1.3 + (stage * 0.15));
            frequencySharpener.process();
            console.log('Frequency sharpener enabled');
        }
        
        if (typeof psfCorrection !== 'undefined') {
            psfCorrection.enabled = true;
            psfCorrection.setAxis(axis);
            // Higher eccentricity for more advanced stages
            psfCorrection.setEccentricity(0.6 + (stage * 0.1));
            psfCorrection.setTextAggressiveness(1.5 + (irregularity * 0.15));
            psfCorrection.process();
            console.log('PSF correction enabled');
        }
        
        // Background based on severity
        const bgColors = ['#f8f8f6', '#f6f6f4', '#f4f4f2', '#f2f2f0'];
        this.contentArea.style.backgroundColor = bgColors[stage - 1] || '#f6f6f4';
        
        this.syncSlidersToFilters();
        this.applyFilters();
        
        console.log('Keratoconus correction applied');
    }
    
    applyAstigmatismCorrection(astigParams) {
        console.log('Applying astigmatism corrections...');
        
        const axis = astigParams.axis;
        const cylinder = Math.abs(astigParams.cylinder);
        const type = astigParams.type;
        
        // Determine intensity from cylinder power
        let intensity, strength, eccentricity;
        if (cylinder < 1.5) {
            // Mild
            intensity = 1.3;
            strength = 1.1;
            eccentricity = 0.5;
        } else if (cylinder < 3.0) {
            // Moderate
            intensity = 1.8;
            strength = 1.5;
            eccentricity = 0.7;
        } else {
            // High
            intensity = 2.3;
            strength = 1.8;
            eccentricity = 0.85;
        }
        
        // Adjust for irregular astigmatism
        if (type === 'irregular') {
            intensity *= 1.2;
            strength *= 1.15;
        }
        
        // Enable correction systems
        if (typeof anisotropicSharpener !== 'undefined') {
            anisotropicSharpener.enabled = true;
            anisotropicSharpener.setAngle(axis);
            anisotropicSharpener.setIntensity(intensity);
            console.log(`Anisotropic: ${axis}°, intensity ${intensity}`);
        }
        
        if (typeof frequencySharpener !== 'undefined') {
            frequencySharpener.enabled = true;
            frequencySharpener.setAngle(axis);
            frequencySharpener.setStrength(strength);
            frequencySharpener.process();
        }
        
        if (typeof psfCorrection !== 'undefined') {
            psfCorrection.enabled = true;
            psfCorrection.setAxis(axis);
            psfCorrection.setEccentricity(eccentricity);
            psfCorrection.setTextAggressiveness(1.3 + (cylinder * 0.15));
            psfCorrection.process();
        }
        
        console.log('Astigmatism correction applied');
    }
    
    applyMyopiaCorrection(myopiaParams) {
        console.log('Applying myopia corrections...');
        
        const sphere = Math.abs(myopiaParams.sphere);
        
        // Determine correction level
        if (sphere < 3.0) {
            // Mild myopia
            this.applyMildMyopiaPreset();
        } else if (sphere < 6.0) {
            // Medium myopia
            this.applyMediumMyopiaPreset();
        } else {
            // High myopia - extra strong
            this.filters = {
                contrast: 160,
                brightness: 115,
                sharpness: 195,
                blur: 0,
                fontSize: 150,
                lineHeight: 200,
                letterSpacing: 1.5,
                saturation: 85
            };
            
            if (typeof frequencySharpener !== 'undefined') {
                frequencySharpener.enabled = true;
                frequencySharpener.setStrength(2.0);
                frequencySharpener.process();
            }
            
            this.syncSlidersToFilters();
            this.applyFilters();
        }
        
        console.log('Myopia correction applied');
    }

    syncSlidersToFilters() {
        document.getElementById('contrast').value = this.filters.contrast;
        document.getElementById('brightness').value = this.filters.brightness;
        document.getElementById('sharpness').value = this.filters.sharpness;
        document.getElementById('blur').value = this.filters.blur;
        document.getElementById('font-size').value = this.filters.fontSize;
        document.getElementById('line-height').value = this.filters.lineHeight;
        document.getElementById('letter-spacing').value = this.filters.letterSpacing;
        const satSlider = document.getElementById('saturation');
        if (satSlider) satSlider.value = this.filters.saturation;
        this.updateAllValueDisplays();
    }
}

// Initialize when page loads
document.addEventListener('DOMContentLoaded', () => {
    window.visionAid = new VisionAidFilter();
});
