export const playBeep = () => {
  try {
    const audio = new Audio('/sounds/scanner.wav');
    audio.play().catch(() => {});
  } catch(e) {}
};

export const playSuccess = () => {
  try {
    const audio = new Audio('/sounds/success.wav');
    audio.play().catch(() => {});
  } catch(e) {}
};

export const playShutter = () => {
  try {
    const audio = new Audio('/sounds/shutter.wav');
    audio.play().catch(() => {});
  } catch(e) {}
};
