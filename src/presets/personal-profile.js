// Personal Profile Presets
// Based on real clinical data

class PersonalProfile {
    constructor() {
        this.profiles = {};
    }

    // Load clinical data from environment or localStorage
    loadClinicalData() {
        // Try localStorage first (browser environment)
        const stored = localStorage.getItem('visionaid_clinical_data');
        if (stored) {
            try {
                return JSON.parse(stored);
            } catch (e) {
                console.error('Failed to parse stored clinical data');
            }
        }
        
        // Fallback to example data (NOT real patient data)
        console.warn('No personal clinical data found. Using example values.');
        console.warn('To use your real data: Edit .env file or use the data input modal');
        
        return {
            rightEye: {
                thickness: parseInt(process.env.OD_THICKNESS) || 450,  // Example only
                k1: parseFloat(process.env.OD_K1) || 44.5,
                k1Axis: parseInt(process.env.OD_K1_AXIS) || 90,
                k2: parseFloat(process.env.OD_K2) || 48.2,
                k2Axis: parseInt(process.env.OD_K2_AXIS) || 180,
                kmax: parseFloat(process.env.OD_KMAX) || 54.0,
                sphere: parseFloat(process.env.OD_SPHERE) || -6.0,
                cylinder: parseFloat(process.env.OD_CYLINDER) || -4.5,
                axis: parseInt(process.env.OD_AXIS) || 135,
                stage: parseInt(process.env.OD_STAGE) || 3,
                coneLocation: process.env.OD_CONE_LOCATION || 'inferior-temporal'
            },
            leftEye: {
                thickness: parseInt(process.env.OS_THICKNESS) || 485,
                k1: parseFloat(process.env.OS_K1) || 43.0,
                k1Axis: parseInt(process.env.OS_K1_AXIS) || 85,
                k2: parseFloat(process.env.OS_K2) || 44.5,
                k2Axis: parseInt(process.env.OS_K2_AXIS) || 175,
                kmax: parseFloat(process.env.OS_KMAX) || 45.0,
                sphere: parseFloat(process.env.OS_SPHERE) || -2.5,
                cylinder: parseFloat(process.env.OS_CYLINDER) || -1.0,
                axis: parseInt(process.env.OS_AXIS) || 120,
                stage: parseInt(process.env.OS_STAGE) || 0,
                coneLocation: process.env.OS_CONE_LOCATION || 'none'
            }
        };
    }

    // Apply asymmetric keratoconus profile using loaded data
    applyAsymmetricKeratoconus(visionAid) {
        console.log('=== APPLYING ASYMMETRIC KERATOCONUS PROFILE ===');
        
        // Load clinical data securely
        const clinicalData = this.loadClinicalData();
        const odData = clinicalData.rightEye;
        const osData = clinicalData.leftEye;
        
        console.log(`OD (Right): ${odData.thickness} μm - Stage ${odData.stage}`);
        console.log(`OS (Left): ${osData.thickness} μm - Stage ${osData.stage}`);
        
        // Global base settings (conservative for left eye)
        visionAid.filters = {
            contrast: 135,      // Moderate boost
            brightness: 108,
            sharpness: 130,     // Moderate sharpness
            blur: 0,
            fontSize: 125,      // 25% larger
            lineHeight: 180,
            letterSpacing: 1.2,
            saturation: 80      // Reduced chromatic aberration
        };
        
        visionAid.contentArea.style.backgroundColor = '#f6f6f4';
        visionAid.syncSlidersToFilters();
        visionAid.applyFilters();
        
        // Configure binocular system if available
        if (typeof binocularCorrection !== 'undefined') {
            console.log('Configuring binocular correction for asymmetric KC...');
            
            // Right eye (OD) - Load from clinical data
            binocularCorrection.setEyeCorrection('right', {
                condition: 'keratoconus',
                stage: odData.stage,
                location: odData.coneLocation,
                thickness: odData.thickness,
                irregularity: this.calculateIrregularity(odData),
                kReading: odData.kmax || odData.k2,
                axis: odData.axis,
                severity: this.getSeverityFromStage(odData.stage),
                contrastBoost: 1.4,
                sharpnessBoost: 1.3,
                fontSizeBoost: 1.2
            });
            
            // Left eye (OS) - Load from clinical data
            binocularCorrection.setEyeCorrection('left', {
                condition: osData.stage > 0 ? 'keratoconus' : 'normal',
                stage: osData.stage,
                thickness: osData.thickness,
                irregularity: this.calculateIrregularity(osData),
                kReading: osData.kmax || osData.k2,
                severity: this.getSeverityFromStage(osData.stage),
                contrastBoost: 1.0,
                sharpnessBoost: 1.0,
                fontSizeBoost: 1.0
            });
            
            // Enable binocular mode
            binocularCorrection.init();
            binocularCorrection.enable();
            
            // Enable binocular toggle in UI
            const binocularToggle = document.getElementById('binocular-mode-toggle');
            if (binocularToggle) {
                binocularToggle.checked = true;
            }
            
            console.log('Binocular correction configured for asymmetric eyes');
        }
        
        // Apply strong corrections to RIGHT side only
        // This simulates having different correction per eye
        
        // Right eye corrections (strong for keratoconus)
        if (typeof anisotropicSharpener !== 'undefined') {
            anisotropicSharpener.enabled = true;
            anisotropicSharpener.setAngle(odData.axis);
            anisotropicSharpener.setIntensity(2.0 + (odData.stage * 0.2));
            console.log(`Anisotropic sharpener: ${odData.axis}°, intensity ${2.0 + (odData.stage * 0.2)}`);
        }
        
        if (typeof frequencySharpener !== 'undefined') {
            frequencySharpener.enabled = true;
            frequencySharpener.setAngle(odData.axis);
            frequencySharpener.setStrength(1.5 + (odData.stage * 0.15));
            frequencySharpener.process();
            console.log('Frequency sharpener enabled (OD focus)');
        }
        
        if (typeof psfCorrection !== 'undefined') {
            psfCorrection.enabled = true;
            psfCorrection.setAxis(odData.axis);
            psfCorrection.setEccentricity(0.6 + (odData.stage * 0.1));
            psfCorrection.setTextAggressiveness(1.5 + (odData.stage * 0.2));
            psfCorrection.process();
            console.log('PSF correction enabled with high eccentricity (OD focus)');
        }
        
        console.log('Asymmetric keratoconus profile applied successfully');
        console.log(`Right side (OD): Strong corrections for ${odData.thickness}μm keratoconus`);
        console.log(`Left side (OS): Minimal corrections for ${osData.thickness}μm`);
    }
    
    // Helper functions
    calculateIrregularity(eyeData) {
        if (eyeData.k1 && eyeData.k2) {
            return Math.abs(eyeData.k2 - eyeData.k1);
        }
        if (eyeData.cylinder) {
            return Math.abs(eyeData.cylinder);
        }
        return eyeData.stage * 1.5; // Estimate from stage
    }
    
    getSeverityFromStage(stage) {
        const map = { 0: 'none', 1: 'mild', 2: 'moderate', 3: 'advanced', 4: 'severe' };
        return map[stage] || 'unknown';
    }
    
    // Quick preset button
    applyMyPersonalProfile(visionAid) {
        // Add your specific data here
        this.applyAsymmetricKeratoconus(visionAid);
        
        // You can add more specific adjustments based on your other exam data:
        // - K-readings (keratometry)
        // - Topography data
        // - Visual acuity
        // - Cylinder/axis from refraction
        // - Coma aberration values
    }
    
    // Template for creating custom profiles
    createCustomProfile(name, data) {
        /*
        data structure:
        /*
        Example data structure (use your real values):
        {
            rightEye: {
                thickness: 450,      // μm from pachymetry (EXAMPLE)
                kReading: 54,        // D from keratometry (EXAMPLE)
                cylinder: -4.5,      // D from refraction (EXAMPLE)
                axis: 135,           // degrees (EXAMPLE)
                sphere: -6.0,        // D from refraction (EXAMPLE)
                visualAcuity: 0.3,   // decimal (20/60) (EXAMPLE)
                condition: 'keratoconus',
                stage: 3
            },
            leftEye: {
                thickness: 485,      // EXAMPLE
                kReading: 44,        // EXAMPLE
                cylinder: -1.0,      // EXAMPLE
                axis: 120,           // EXAMPLE
                sphere: -2.5,        // EXAMPLE
                visualAcuity: 0.8,   // EXAMPLE
                condition: 'normal',
                stage: 0
            }
        }
        
        NOTE: These are EXAMPLE values only, not real patient data.
        Replace with your actual clinical data from exams.
        */
        */
        
        this.profiles[name] = data;
        console.log(`Custom profile "${name}" created`);
    }
    
    // Apply any saved custom profile
    applyCustomProfile(name, visionAid) {
        const profile = this.profiles[name];
        if (!profile) {
            console.error(`Profile "${name}" not found`);
            return;
        }
        
        console.log(`Applying custom profile: ${name}`);
        
        // Calculate corrections based on profile data
        const rightEyeSeverity = this.calculateSeverity(profile.rightEye);
        const leftEyeSeverity = this.calculateSeverity(profile.leftEye);
        
        // Apply appropriate corrections
        // ... (implementation based on severity)
    }
    
    calculateSeverity(eyeData) {
        // Calculate severity score from clinical data
        let score = 0;
        
        // Pachymetry contribution
        if (eyeData.thickness < 400) score += 3;
        else if (eyeData.thickness < 450) score += 2;
        else if (eyeData.thickness < 500) score += 1;
        
        // K-reading contribution
        if (eyeData.kReading > 55) score += 3;
        else if (eyeData.kReading > 50) score += 2;
        else if (eyeData.kReading > 48) score += 1;
        
        // Cylinder contribution
        const cylMag = Math.abs(eyeData.cylinder || 0);
        if (cylMag > 4) score += 2;
        else if (cylMag > 2) score += 1;
        
        return {
            score: score,
            level: score >= 6 ? 'severe' : score >= 4 ? 'advanced' : score >= 2 ? 'moderate' : 'mild'
        };
    }
}

// Global instance
const personalProfile = new PersonalProfile();

// Quick access function
function applyMyProfile() {
    if (typeof window.visionAid !== 'undefined') {
        personalProfile.applyMyPersonalProfile(window.visionAid);
    } else {
        console.error('VisionAid not initialized');
    }
}
