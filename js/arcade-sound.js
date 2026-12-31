// Synthesised cabinet, ventilation and mechanical noises. No audio downloads.
export function arcadeSound() {
  let Audio = window.AudioContext || window.webkitAudioContext;
  let context, master, room, noise, timer;
  let muted = false, playing = false;

  function mix() {
    if (!context) return;
    master.gain.setTargetAtTime(muted || document.hidden ? 0 : .55, context.currentTime, .025);
    room.gain.setTargetAtTime(playing ? .095 : 1, context.currentTime, .22);
  }

  function connect(source, output, pan) {
    if (!pan || !context.createStereoPanner) return source.connect(output);
    const stereo = context.createStereoPanner();
    stereo.pan.value = pan;
    source.connect(stereo).connect(output);
  }

  function effect(startHz, endHz, length, volume, delay = 0, pan = 0, type = 'sine', output = master) {
    if (!context || muted) return;
    const at = context.currentTime + delay;
    const gain = context.createGain();
    gain.gain.setValueAtTime(.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + .006);
    gain.gain.exponentialRampToValueAtTime(.0001, at + length);
    connect(gain, output, pan);
    let source;
    if (type === 'noise') {
      source = context.createBufferSource();
      source.buffer = noise;
      const filter = context.createBiquadFilter();
      filter.frequency.value = startHz;
      source.connect(filter).connect(gain);
    } else {
      source = context.createOscillator();
      source.type = type;
      source.frequency.setValueAtTime(startHz, at);
      source.frequency.exponentialRampToValueAtTime(endHz, at + length);
      source.connect(gain);
    }
    source.start(at);
    source.stop(at + length);
  }

  function distantCabinet() {
    if (!playing && !document.hidden && !muted) {
      const pan = Math.random() * 1.8 - .9;
      const hz = 480 + Math.random() * 700;
      effect(hz, hz * .16, .35, .019, 0, pan, 'triangle', room);
      effect(1050, 220, .16, .012, .12, pan, 'square', room);
      effect(630, 0, .35, .043, .28, pan, 'noise', room);
    }
    timer = setTimeout(distantCabinet, 2100 + Math.random() * 3500);
  }

  // Mobile browsers can defer audio until the first tap inside the room.
  function unlock() {
    if (!Audio || muted) return;
    if (!context) {
      try {
        context = new Audio();
      } catch {
        // A browser with no available audio device can still run the room.
        Audio = null;
        return;
      }
      master = context.createGain();
      room = context.createGain();
      master.gain.value = 0;
      room.connect(master).connect(context.destination);
      noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      const fan = context.createBufferSource();
      fan.buffer = noise;
      fan.loop = true;
      const filter = context.createBiquadFilter();
      filter.frequency.value = 430;
      const gain = context.createGain();
      gain.gain.value = .092;
      fan.connect(filter).connect(gain).connect(room);
      fan.start();
      for (const hz of [59, 119.4, 120.1]) {
        const hum = context.createOscillator();
        hum.frequency.value = hz;
        const level = context.createGain();
        level.gain.value = hz < 100 ? .035 : .012;
        hum.connect(level).connect(room);
        hum.start();
      }
      mix();
      timer = setTimeout(distantCabinet, 1100);
    }
    if (context.state === 'suspended') context.resume().catch(() => {});
  }

  return {
    unlock,
    mix,
    toggle() {
      muted = !muted;
      if (!muted) unlock();
      mix();
      return !muted;
    },
    inGame(active) {
      playing = active;
      mix();
    },
    step(side) {
      effect(470 + Math.random() * 110, 0, .18, .21, 0, side, 'noise');
      effect(102, 42, .14, .081, 0, side);
    },
    button() {
      effect(1410, 0, .067, .16, 0, 0, 'noise');
      effect(360, 143, .08, .059);
    },
    coin() {
      for (const [delay, level] of [[0,.15], [.14,.095], [.22,.042]]) {
        effect(1921, 1917, .29, level, delay);
        effect(3270, 3266, .24, level * .6, delay);
        effect(5100, 0, .088, level, delay, 0, 'noise');
      }
      effect(280, 74, .137, .14, .36);
      effect(1020, 0, .18, .32, .37, 0, 'noise');
      effect(358, 1640, .35, .075, .47, 0, 'triangle');
    },
    dispose() {
      clearTimeout(timer);
      context?.close();
    }
  };
}
