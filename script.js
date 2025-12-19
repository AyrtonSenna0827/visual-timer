class VisualTimer {
    constructor() {
        this.svgPath = document.getElementById('timer-path');
        this.minutesInput = document.getElementById('minutes-input');
        this.startBtn = document.getElementById('start-btn');
        this.resetBtn = document.getElementById('reset-btn');
        this.ticksContainer = document.getElementById('ticks-container');

        this.totalSeconds = 0;
        this.remainingSeconds = 0;
        this.intervalId = null;
        this.alarmInterval = null; // Store alarm loop ID
        this.isRunning = false;

        this.init();
    }

    init() {
        this.generateFace();

        this.startBtn.addEventListener('click', () => this.toggleTimer());
        this.resetBtn.addEventListener('click', () => this.resetTimer());

        // Initial drawing
        this.updateDisk(0);
    }

    generateFace() {
        const radius = 175;

        // 60 ticks
        for (let i = 0; i < 60; i++) {
            const tick = document.createElement('div');
            tick.classList.add('tick');

            // Major tick every 5 mins
            if (i % 5 === 0) {
                tick.classList.add('major');
            } else {
                tick.classList.add('minor');
            }

            const tickRadius = 135; // Position for ticks
            tick.style.transform = `rotate(${i * 6}deg) translateY(-${tickRadius}px)`;

            this.ticksContainer.appendChild(tick);

            // Numbers
            if (i % 5 === 0) {
                const num = document.createElement('div');
                num.classList.add('number-label');
                num.textContent = i;

                const numRadius = 165;
                const angleRad = (i * 6) * (Math.PI / 180);

                const x = 200 + numRadius * Math.sin(angleRad);
                const y = 200 - numRadius * Math.cos(angleRad);

                num.style.left = `${x}px`;
                num.style.top = `${y}px`;
                num.style.transform = `translate(-50%, -50%)`;

                this.ticksContainer.appendChild(num);
            }
        }
    }

    toggleTimer() {
        if (this.isRunning) {
            this.pauseTimer();
        } else {
            this.startTimer();
        }
    }

    startTimer() {
        this.stopAlarm(); // Ensure alarm is stopped when starting

        if (this.remainingSeconds <= 0) {
            const minutes = parseInt(this.minutesInput.value) || 15;
            this.totalSeconds = minutes * 60;
            this.remainingSeconds = this.totalSeconds;
        }

        this.isRunning = true;
        this.startBtn.textContent = 'Pause';
        this.minutesInput.disabled = true;

        this.intervalId = setInterval(() => {
            this.tick();
        }, 50);
    }

    pauseTimer() {
        this.stopAlarm(); // Ensure alarm is stopped when pausing
        this.isRunning = false;
        this.startBtn.textContent = 'Resume';
        clearInterval(this.intervalId);
    }

    resetTimer() {
        this.stopAlarm(); // Ensure alarm is stopped when resetting
        this.pauseTimer();
        this.startBtn.textContent = 'Start';
        this.minutesInput.disabled = false;
        this.remainingSeconds = 0;
        this.totalSeconds = 0;
        this.updateDisk(0); // Empty disk
        this.startBtn.textContent = 'Start';
    }

    tick() {
        this.remainingSeconds -= 0.05;

        if (this.remainingSeconds <= 0) {
            this.remainingSeconds = 0;
            this.finish();
        }

        const minutes = this.remainingSeconds / 60;
        this.updateDisk(minutes);
    }

    finish() {
        this.pauseTimer();
        this.startBtn.textContent = 'Start';
        this.minutesInput.disabled = false;
        this.updateDisk(0);
        this.playAlarm(); // Start looping alarm
    }

    playAlarm() {
        this.stopAlarm(); // Clear any existing alarm

        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (!AudioContext) return;

            const ctx = new AudioContext();

            // Function to play one burst of beeps
            const playBurst = () => {
                const now = ctx.currentTime;

                // Helper to play one beep at a specific time
                const playBeep = (startTime) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();

                    osc.connect(gain);
                    gain.connect(ctx.destination);

                    osc.type = 'square'; // Digital sound
                    osc.frequency.setValueAtTime(880, startTime); // A5

                    gain.gain.setValueAtTime(0.1, startTime);
                    gain.gain.setValueAtTime(0.1, startTime + 0.1);
                    gain.gain.linearRampToValueAtTime(0, startTime + 0.15);

                    osc.start(startTime);
                    osc.stop(startTime + 0.2);
                };

                // Play 3 beeps
                playBeep(now);
                playBeep(now + 0.2);
                playBeep(now + 0.4);
            };

            // Play immediately then repeat
            playBurst();
            this.alarmInterval = setInterval(playBurst, 2000); // Repeat every 2 seconds

        } catch (e) {
            console.error("Audio playback failed", e);
        }
    }

    stopAlarm() {
        if (this.alarmInterval) {
            clearInterval(this.alarmInterval);
            this.alarmInterval = null;
        }
    }

    updateDisk(minutes) {
        let degrees = minutes * 6;

        if (degrees > 360) degrees = 360;
        if (degrees < 0) degrees = 0;

        if (degrees <= 0) {
            this.svgPath.setAttribute('d', '');
            return;
        }

        if (degrees >= 359.9) {
            this.svgPath.setAttribute('d', `M 100 100 m -90, 0 a 90,90 0 1,1 180,0 a 90,90 0 1,1 -180,0`);
            return;
        }

        const radius = 90;
        const cx = 100;
        const cy = 100;

        // CW Wedge logic
        const angleRad = degrees * (Math.PI / 180);

        const endX = cx + radius * Math.sin(angleRad);
        const endY = cy - radius * Math.cos(angleRad);

        const largeArcFlag = degrees > 180 ? 1 : 0;
        const sweepFlag = 1; // CW

        const d = [
            `M ${cx} ${cy}`,
            `L ${cx} ${cy - radius}`,   // Line to top
            `A ${radius} ${radius} 0 ${largeArcFlag} ${sweepFlag} ${endX} ${endY}`, // Arc to end
            `Z`
        ].join(' ');

        this.svgPath.setAttribute('d', d);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new VisualTimer();
});
