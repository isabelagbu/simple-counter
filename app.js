(function () {
  const valueEl = document.getElementById("value");

  let count = 0;
  const plusKeys = new Set();
  const minusKeys = new Set();
  let resetArmed = false;

  function isPlusKey(e) {
    return (
      e.code === "NumpadAdd" ||
      e.code === "Equal" ||
      e.key === "+" ||
      e.key === "ArrowUp" ||
      e.key === "ArrowRight"
    );
  }

  function isMinusKey(e) {
    return (
      e.code === "NumpadSubtract" ||
      e.code === "Minus" ||
      e.key === "ArrowDown" ||
      e.key === "ArrowLeft"
    );
  }

  function isResetKey(e) {
    return e.key === "r" || e.key === "R" || e.key === "0";
  }

  function render() {
    valueEl.textContent = String(count);
  }

  let clickCtx = null;

  function ensureAudio() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!clickCtx) clickCtx = new AC();
      if (clickCtx.state === "suspended") void clickCtx.resume();
      return clickCtx;
    } catch (_) {
      return null;
    }
  }

  /** Bright short tick — increment. */
  function playIncrementClick() {
    const ctx = ensureAudio();
    if (!ctx) return;
    try {
      const t0 = ctx.currentTime;
      const dur = 0.03;
      const samples = Math.ceil(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, samples, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < samples; i++) {
        const env = (1 - i / samples) ** 2;
        data[i] = (Math.random() * 2 - 1) * env;
      }

      const src = ctx.createBufferSource();
      src.buffer = buf;
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 1200;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.055, t0);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);

      src.connect(hp);
      hp.connect(g);
      g.connect(ctx.destination);
      src.start(t0);
      src.stop(t0 + dur);
    } catch (_) {
      /* ignore */
    }
  }

  /** Falling tone — decrement. */
  function playDecrementClick() {
    const ctx = ensureAudio();
    if (!ctx) return;
    try {
      const t0 = ctx.currentTime;
      const dur = 0.048;
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      const g = ctx.createGain();
      osc.connect(g);
      g.connect(ctx.destination);
      osc.frequency.setValueAtTime(560, t0);
      osc.frequency.exponentialRampToValueAtTime(160, t0 + 0.04);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.05, t0 + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.start(t0);
      osc.stop(t0 + dur + 0.005);
    } catch (_) {
      /* ignore */
    }
  }

  /** Two soft lows — reset. */
  function playResetClick() {
    const ctx = ensureAudio();
    if (!ctx) return;
    try {
      const t0 = ctx.currentTime;
      const peaks = [0.05, 0.045];
      const freqs = [360, 240];
      for (let i = 0; i < 2; i++) {
        const t = t0 + i * 0.058;
        const osc = ctx.createOscillator();
        osc.type = "sine";
        const g = ctx.createGain();
        osc.connect(g);
        g.connect(ctx.destination);
        osc.frequency.value = freqs[i];
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(peaks[i], t + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.065);
        osc.start(t);
        osc.stop(t + 0.07);
      }
    } catch (_) {
      /* ignore */
    }
  }

  function tryReleaseResetArm() {
    if (plusKeys.size === 0 || minusKeys.size === 0) {
      resetArmed = false;
    }
  }

  function onKeyDown(e) {
    if (isResetKey(e) && !e.repeat) {
      e.preventDefault();
      count = 0;
      playResetClick();
      render();
      return;
    }

    const plus = isPlusKey(e);
    const minus = isMinusKey(e);
    if (!plus && !minus) return;

    e.preventDefault();

    if (plus) plusKeys.add(e.code);
    if (minus) minusKeys.add(e.code);

    if (plusKeys.size > 0 && minusKeys.size > 0) {
      if (!resetArmed) {
        resetArmed = true;
        count = 0;
        playResetClick();
        render();
      }
      return;
    }

    resetArmed = false;

    if (plus && minusKeys.size === 0) {
      count += 1;
      playIncrementClick();
      render();
    } else if (minus && plusKeys.size === 0) {
      count -= 1;
      playDecrementClick();
      render();
    }
  }

  function onKeyUp(e) {
    if (isPlusKey(e)) plusKeys.delete(e.code);
    if (isMinusKey(e)) minusKeys.delete(e.code);
    tryReleaseResetArm();
  }

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);

  window.addEventListener("blur", () => {
    plusKeys.clear();
    minusKeys.clear();
    resetArmed = false;
  });

  function incrementFromClick() {
    count += 1;
    playIncrementClick();
    render();
  }

  document.body.addEventListener("click", () => {
    incrementFromClick();
  });

  valueEl.focus();
  render();
})();
