// Metrics Logger - Internal analytics for optimization and portfolio
// Tracks convergence, sensitivity, parameters, and reversions

class MetricsLogger {
    constructor() {
        this.sessionId = Date.now().toString(36);
        this.startTime = Date.now();
        
        // Core metrics
        this.metrics = {
            convergence: {
                iterations: 0,
                improvements: 0,
                regressions: 0,
                timeToFirstImprovement: null,
                timeToStable: null,
                isStable: false
            },
            regions: new Map(), // Per-region sensitivity data
            parameters: {
                warpX: { changes: 0, totalDelta: 0, reversions: 0 },
                warpY: { changes: 0, totalDelta: 0, reversions: 0 },
                sharpen: { changes: 0, totalDelta: 0, reversions: 0 },
                contrast: { changes: 0, totalDelta: 0, reversions: 0 }
            },
            feedback: {
                total: 0,
                positive: 0,
                negative: 0,
                neutral: 0,
                byLocation: { center: 0, edges: 0, everywhere: 0 },
                byAspect: { sharpness: 0, distortion: 0, contrast: 0, comfort: 0 }
            },
            performance: {
                avgFrameTime: 0,
                frameCount: 0,
                gpuTime: 0
            }
        };
        
        // Time series data
        this.timeSeries = {
            convergenceScore: [],
            feedbackRate: [],
            stabilityIndex: []
        };
        
        // Event log
        this.events = [];
        this.maxEvents = 500;
    }

    // ==========================================
    // LOGGING METHODS
    // ==========================================

    logIteration(data) {
        this.metrics.convergence.iterations++;
        
        if (data.improved) {
            this.metrics.convergence.improvements++;
            if (!this.metrics.convergence.timeToFirstImprovement) {
                this.metrics.convergence.timeToFirstImprovement = Date.now() - this.startTime;
            }
        } else if (data.regressed) {
            this.metrics.convergence.regressions++;
        }
        
        // Update convergence score
        const score = this.calculateConvergenceScore();
        this.timeSeries.convergenceScore.push({
            time: Date.now() - this.startTime,
            value: score
        });
        
        this.logEvent('iteration', data);
    }

    logRegionChange(regionX, regionY, param, delta, wasReverted) {
        const key = `${regionX},${regionY}`;
        
        if (!this.metrics.regions.has(key)) {
            this.metrics.regions.set(key, {
                changes: 0,
                improvements: 0,
                reversions: 0,
                sensitivity: 0.5,
                dominantParam: null,
                paramCounts: { warpX: 0, warpY: 0, sharpen: 0, contrast: 0 }
            });
        }
        
        const region = this.metrics.regions.get(key);
        region.changes++;
        region.paramCounts[param]++;
        
        if (wasReverted) {
            region.reversions++;
            this.metrics.parameters[param].reversions++;
        } else {
            region.improvements++;
        }
        
        // Update sensitivity (higher if more changes needed)
        region.sensitivity = Math.min(1, region.changes / 20);
        
        // Track dominant parameter
        const maxParam = Object.entries(region.paramCounts)
            .sort((a, b) => b[1] - a[1])[0];
        region.dominantParam = maxParam[0];
        
        // Update parameter stats
        this.metrics.parameters[param].changes++;
        this.metrics.parameters[param].totalDelta += Math.abs(delta);
    }

    logFeedback(feedback) {
        this.metrics.feedback.total++;
        
        if (feedback.quality === 'better') this.metrics.feedback.positive++;
        else if (feedback.quality === 'worse') this.metrics.feedback.negative++;
        else this.metrics.feedback.neutral++;
        
        if (feedback.location) {
            this.metrics.feedback.byLocation[feedback.location]++;
        }
        if (feedback.aspect) {
            this.metrics.feedback.byAspect[feedback.aspect]++;
        }
        
        // Update feedback rate
        const elapsed = (Date.now() - this.startTime) / 1000;
        this.timeSeries.feedbackRate.push({
            time: elapsed,
            value: this.metrics.feedback.total / elapsed
        });
        
        this.logEvent('feedback', feedback);
    }

    logFrameTime(ms) {
        this.metrics.performance.frameCount++;
        this.metrics.performance.avgFrameTime = 
            (this.metrics.performance.avgFrameTime * (this.metrics.performance.frameCount - 1) + ms) 
            / this.metrics.performance.frameCount;
    }

    logEvent(type, data) {
        this.events.push({
            type,
            timestamp: Date.now(),
            data
        });
        
        if (this.events.length > this.maxEvents) {
            this.events.shift();
        }
    }


    // ==========================================
    // ANALYSIS METHODS
    // ==========================================

    calculateConvergenceScore() {
        const c = this.metrics.convergence;
        if (c.iterations === 0) return 0;
        
        const improvementRate = c.improvements / c.iterations;
        const reversionPenalty = c.regressions / Math.max(1, c.iterations);
        
        return Math.max(0, improvementRate - reversionPenalty * 0.5);
    }

    getMostSensitiveRegions(topN = 5) {
        return Array.from(this.metrics.regions.entries())
            .sort((a, b) => b[1].sensitivity - a[1].sensitivity)
            .slice(0, topN)
            .map(([key, data]) => ({
                region: key,
                sensitivity: data.sensitivity,
                changes: data.changes,
                dominantParam: data.dominantParam
            }));
    }

    getMostAlteredParameters() {
        return Object.entries(this.metrics.parameters)
            .sort((a, b) => b[1].changes - a[1].changes)
            .map(([param, data]) => ({
                param,
                changes: data.changes,
                avgDelta: data.totalDelta / Math.max(1, data.changes),
                reversionRate: data.reversions / Math.max(1, data.changes)
            }));
    }

    getFrequentReversions() {
        return Array.from(this.metrics.regions.entries())
            .filter(([_, data]) => data.reversions > 2)
            .sort((a, b) => b[1].reversions - a[1].reversions)
            .map(([key, data]) => ({
                region: key,
                reversions: data.reversions,
                reversionRate: data.reversions / data.changes
            }));
    }

    getStabilityIndex() {
        const recentEvents = this.events.slice(-20);
        const reversions = recentEvents.filter(e => 
            e.type === 'iteration' && e.data?.regressed
        ).length;
        
        return 1 - (reversions / Math.max(1, recentEvents.length));
    }

    // ==========================================
    // REPORTING
    // ==========================================

    generateReport() {
        const elapsed = (Date.now() - this.startTime) / 1000;
        
        return {
            sessionId: this.sessionId,
            duration: elapsed,
            summary: {
                convergenceScore: this.calculateConvergenceScore(),
                stabilityIndex: this.getStabilityIndex(),
                totalIterations: this.metrics.convergence.iterations,
                improvementRate: this.metrics.convergence.improvements / 
                    Math.max(1, this.metrics.convergence.iterations),
                timeToFirstImprovement: this.metrics.convergence.timeToFirstImprovement
            },
            sensitiveRegions: this.getMostSensitiveRegions(),
            alteredParameters: this.getMostAlteredParameters(),
            frequentReversions: this.getFrequentReversions(),
            feedbackBreakdown: {
                positive: this.metrics.feedback.positive,
                negative: this.metrics.feedback.negative,
                byLocation: this.metrics.feedback.byLocation,
                byAspect: this.metrics.feedback.byAspect
            },
            performance: {
                avgFrameTime: this.metrics.performance.avgFrameTime.toFixed(2) + 'ms',
                fps: (1000 / this.metrics.performance.avgFrameTime).toFixed(1)
            },
            timeSeries: this.timeSeries
        };
    }

    exportJSON() {
        const report = this.generateReport();
        const json = JSON.stringify(report, null, 2);
        
        // Create download
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `visionaid-metrics-${this.sessionId}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        console.log('Metrics exported as JSON');
        return json;
    }

    exportCSV() {
        const report = this.generateReport();
        let csv = 'Metric,Value\n';
        csv += `Session ID,${report.sessionId}\n`;
        csv += `Duration (s),${report.duration.toFixed(2)}\n`;
        csv += `Convergence Score,${report.summary.convergenceScore.toFixed(3)}\n`;
        csv += `Stability Index,${report.summary.stabilityIndex.toFixed(3)}\n`;
        csv += `Total Iterations,${report.summary.totalIterations}\n`;
        csv += `Improvement Rate,${report.summary.improvementRate.toFixed(3)}\n`;
        
        // Create download
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `visionaid-metrics-${this.sessionId}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        console.log('Metrics exported as CSV');
        return csv;
    }

    // Save to localStorage
    save() {
        const data = {
            sessionId: this.sessionId,
            metrics: {
                convergence: this.metrics.convergence,
                parameters: this.metrics.parameters,
                feedback: this.metrics.feedback,
                regions: Array.from(this.metrics.regions.entries())
            },
            timeSeries: this.timeSeries
        };
        
        localStorage.setItem('visionAidMetrics_' + this.sessionId, JSON.stringify(data));
        
        // Keep list of sessions
        const sessions = JSON.parse(localStorage.getItem('visionAidSessions') || '[]');
        sessions.push({ id: this.sessionId, date: new Date().toISOString() });
        localStorage.setItem('visionAidSessions', JSON.stringify(sessions.slice(-20)));
    }
}

const metricsLogger = new MetricsLogger();
