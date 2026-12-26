/**
 * Simulasi bintang yang jatuh, menumpuk di angka nilai ulasan, dan bisa dilempar.
 * Tidak memakai React supaya puluhan bintang bisa bergerak tanpa render ulang.
 */

interface Star {
  node: SVGElement;
  scale: number;
  radius: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  previousX: number;
  previousY: number;
  angle: number;
  spin: number;
  speed: number;
  touching: boolean;
}

/** Garis tebal berujung bulat. Angka disusun dari beberapa kapsul ini. */
interface Capsule {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  radius: number;
}

/** Bentuk tiap angka: x1, y1, x2, y2 (0 sampai 1 di dalam kotaknya), lalu tebal terhadap ukuran huruf. */
const digitShapes: Record<string, [number, number, number, number, number][]> = {
  "0": [[0.5, 0.35, 0.5, 0.65, 0.25]],
  "1": [[0.5, 0.08, 0.5, 0.92, 0.08]],
  "2": [[0.26, 0.22, 0.5, 0.1, 0.07], [0.5, 0.1, 0.74, 0.28, 0.07], [0.74, 0.28, 0.24, 0.88, 0.07], [0.24, 0.9, 0.82, 0.9, 0.07]],
  "3": [[0.5, 0.28, 0.5, 0.28, 0.2], [0.5, 0.68, 0.5, 0.68, 0.23]],
  "4": [[0.56, 0.08, 0.16, 0.66, 0.07], [0.63, 0.08, 0.63, 0.92, 0.08], [0.14, 0.7, 0.88, 0.7, 0.075]],
  "5": [[0.3, 0.09, 0.78, 0.09, 0.07], [0.27, 0.09, 0.24, 0.45, 0.07], [0.49, 0.66, 0.49, 0.66, 0.24]],
  "6": [[0.51, 0.65, 0.51, 0.65, 0.25], [0.26, 0.5, 0.54, 0.06, 0.08]],
  "7": [[0.15, 0.09, 0.85, 0.09, 0.07], [0.82, 0.12, 0.42, 0.92, 0.08]],
  "8": [[0.5, 0.27, 0.5, 0.27, 0.2], [0.5, 0.69, 0.5, 0.69, 0.24]],
  "9": [[0.49, 0.35, 0.49, 0.35, 0.25], [0.74, 0.5, 0.46, 0.94, 0.08]],
};
const commaShape: [number, number, number, number, number][] = [[0.5, 0.93, 0.4, 1.1, 0.07]];

interface Grab {
  star: Star;
  offsetX: number;
  offsetY: number;
  x: number;
  y: number;
}

const GRAVITY = 2100;
const MAX_THROW_SPEED = 2600;
const BOUNCE_SPEED = -160;
const SIZE_VARIATION = [1, 0.78, 1.22, 0.9, 1.45, 0.7, 1.1];

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export class StarField {
  private readonly stars: Star[];
  private readonly calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  private readonly cleanup = new AbortController();
  private readonly resizeObserver: ResizeObserver;
  private readonly visibilityObserver: IntersectionObserver;
  private capsules: Capsule[] = [];
  private width = 0;
  private height = 0;
  private grab: Grab | null = null;
  private frame = 0;
  private framesDrawn = 0;
  private restingFrames = 0;
  private hasDropped = false;

  constructor(private readonly arena: HTMLElement) {
    const nodes = [...arena.querySelectorAll<SVGElement>("[data-star]")];
    this.stars = nodes.map((node, index) => ({
      node,
      scale: SIZE_VARIATION[index % SIZE_VARIATION.length],
      radius: 0,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      previousX: 0,
      previousY: 0,
      angle: (index * 47) % 360,
      spin: 0,
      speed: 99,
      touching: false,
    }));

    this.settle();
    this.listenToPointer();

    this.resizeObserver = new ResizeObserver(() => {
      if (arena.offsetWidth !== this.width || arena.offsetHeight !== this.height)
        this.settle();
    });
    this.resizeObserver.observe(arena);

    // Bentuk angka berubah sedikit setelah font selesai dimuat.
    void document.fonts.ready.then(() => {
      if (!this.cleanup.signal.aborted && !this.hasDropped) this.settle();
    });

    this.visibilityObserver = new IntersectionObserver(
      (entries) => {
        if (this.hasDropped || !entries.some((entry) => entry.isIntersecting)) return;
        this.visibilityObserver.disconnect();
        this.drop();
      },
      { threshold: 0.35 },
    );
    this.visibilityObserver.observe(arena);
  }

  /** Jatuhkan semua bintang dari atas. */
  drop() {
    this.hasDropped = true;
    if (this.calm) return this.settle();
    this.measure();
    this.scatter();
    this.paint();
    this.wake();
    this.framesDrawn = 0;
    // Kalau browser menahan animasi (tab di belakang), langsung tampilkan hasil akhirnya.
    setTimeout(() => {
      if (this.framesDrawn < 12 && !this.cleanup.signal.aborted) this.settle();
    }, 2500);
  }

  destroy() {
    this.cleanup.abort();
    cancelAnimationFrame(this.frame);
    this.resizeObserver.disconnect();
    this.visibilityObserver.disconnect();
  }

  private listenToPointer() {
    const { signal } = this.cleanup;
    const release = () => {
      this.grab = null;
      this.wake();
    };

    for (const star of this.stars) {
      star.node.addEventListener(
        "pointerdown",
        (event) => {
          event.preventDefault();
          star.node.setPointerCapture(event.pointerId);
          const point = this.toArena(event);
          this.grab = {
            star,
            offsetX: star.x - point.x,
            offsetY: star.y - point.y,
            x: star.x,
            y: star.y,
          };
          this.wake();
        },
        { signal },
      );
      star.node.addEventListener(
        "pointermove",
        (event) => {
          if (!this.grab) return;
          const point = this.toArena(event);
          this.grab.x = point.x + this.grab.offsetX;
          this.grab.y = point.y + this.grab.offsetY;
          this.wake();
        },
        { signal },
      );
      star.node.addEventListener("pointerup", release, { signal });
      star.node.addEventListener("pointercancel", release, { signal });
    }
  }

  private toArena(event: PointerEvent) {
    const box = this.arena.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  }

  /** Ukur arena, bintang, dan bentuk angkanya. */
  private measure() {
    this.width = this.arena.offsetWidth;
    this.height = this.arena.offsetHeight;

    const baseRadius = clamp(this.width * 0.027, 14.5, 40);
    for (const star of this.stars) {
      star.radius = baseRadius * star.scale;
      star.node.style.width = `${star.radius * 2.3}px`;
      star.node.style.height = `${star.radius * 2.576}px`;
    }

    const score = this.arena.querySelector<HTMLElement>("[data-score]");
    if (!score) return;
    const fontSize = parseFloat(getComputedStyle(score).fontSize);
    const capHeight = fontSize * 0.71;
    const arenaBox = this.arena.getBoundingClientRect();
    const glyphs = [...score.querySelectorAll<HTMLElement>("[data-glyph]")].map((node) => {
      const box = node.getBoundingClientRect();
      return {
        shape: digitShapes[node.textContent ?? ""] ?? commaShape,
        x: box.left - arenaBox.left,
        width: box.width + fontSize * 0.05,
        middle: box.top + box.height / 2 - arenaBox.top,
      };
    });
    const top = glyphs[0].middle - capHeight * 0.5 + fontSize * 0.015;

    this.capsules = glyphs.flatMap((box) =>
      box.shape.map(([x1, y1, x2, y2, thickness]) => ({
        x1: box.x + box.width * x1,
        y1: top + capHeight * y1,
        x2: box.x + box.width * x2,
        y2: top + capHeight * y2,
        radius: fontSize * thickness,
      })),
    );
  }

  /** Hitung posisi akhir tanpa animasi. */
  private settle() {
    this.measure();
    this.scatter();
    for (let i = 0; i < 900; i++) this.step(1 / 90);
    for (const star of this.stars) star.vx = star.vy = star.spin = 0;
    this.paint();
  }

  private scatter() {
    this.stars.forEach((star, index) => {
      star.x = this.width * (0.1 + 0.85 * ((index * 0.618) % 1));
      star.y = -60 - index * 46;
      star.vx = (((index * 37) % 11) - 5) * 30;
      star.vy = 0;
      star.spin = (((index * 29) % 9) - 4) * 40;
      star.speed = 99;
    });
  }

  private step(seconds: number) {
    this.move(seconds);
    for (let i = 0; i < 4; i++) {
      this.collideStars();
      for (const star of this.stars) {
        this.collideScore(star);
        this.collideWalls(star);
      }
    }
    this.calmDown(seconds);
  }

  private move(seconds: number) {
    const { grab } = this;
    for (const star of this.stars) {
      if (grab?.star === star) {
        star.vx = clamp((grab.x - star.x) * 22, -MAX_THROW_SPEED, MAX_THROW_SPEED);
        star.vy = clamp((grab.y - star.y) * 22, -MAX_THROW_SPEED, MAX_THROW_SPEED);
      } else {
        star.vy += GRAVITY * seconds;
      }
      star.vx *= 0.999;
      star.previousX = star.x;
      star.previousY = star.y;
      star.x += star.vx * seconds;
      star.y += star.vy * seconds;
      star.angle += star.spin * seconds;
      star.touching = false;
    }
  }

  private collideStars() {
    const { stars } = this;
    const inverseMass = (star: Star) =>
      this.grab?.star === star ? 0 : 1 / (star.radius * star.radius);

    for (let i = 0; i < stars.length; i++) {
      for (let j = i + 1; j < stars.length; j++) {
        const a = stars[i];
        const b = stars[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const reach = a.radius + b.radius;
        if (Math.abs(dx) > reach || Math.abs(dy) > reach) continue;
        const distance = Math.hypot(dx, dy) || 0.01;
        if (distance >= reach) continue;

        const nx = dx / distance;
        const ny = dy / distance;
        const massA = inverseMass(a);
        const massB = inverseMass(b);
        const mass = massA + massB || 1;

        // Dorong keduanya sampai tidak bertumpuk.
        const push = (reach - distance) * 0.8;
        a.x -= (nx * push * massA) / mass;
        a.y -= (ny * push * massA) / mass;
        b.x += (nx * push * massB) / mass;
        b.y += (ny * push * massB) / mass;

        const approach = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (approach < 0) {
          const impulse = (-(approach < BOUNCE_SPEED ? 1.35 : 1) * approach) / mass;
          a.vx -= impulse * massA * nx;
          a.vy -= impulse * massA * ny;
          b.vx += impulse * massB * nx;
          b.vy += impulse * massB * ny;
        }

        const friction = ((b.vx - a.vx) * -ny + (b.vy - a.vy) * nx) * 0.02;
        a.vx += friction * -ny;
        a.vy += friction * nx;
        b.vx -= friction * -ny;
        b.vy -= friction * nx;
        a.spin *= 0.97;
        b.spin *= 0.97;
        a.touching = b.touching = true;
      }
    }
  }

  private collideScore(star: Star) {
    for (const { x1, y1, x2, y2, radius } of this.capsules) {
      const ex = x2 - x1;
      const ey = y2 - y1;
      const length = ex * ex + ey * ey;
      const along = length
        ? clamp(((star.x - x1) * ex + (star.y - y1) * ey) / length, 0, 1)
        : 0;
      const dx = star.x - x1 - ex * along;
      const dy = star.y - y1 - ey * along;
      const distance = Math.hypot(dx, dy) || 0.01;
      const reach = star.radius + radius;
      if (distance < reach)
        this.bounce(star, dx / distance, dy / distance, reach - distance);
    }
  }

  private collideWalls(star: Star) {
    const { radius } = star;
    if (star.y > this.height - radius)
      this.bounce(star, 0, -1, star.y - this.height + radius);
    if (star.x < radius) this.bounce(star, 1, 0, radius - star.x);
    if (star.x > this.width - radius)
      this.bounce(star, -1, 0, star.x - this.width + radius);
  }

  private bounce(star: Star, nx: number, ny: number, depth: number) {
    star.x += nx * depth;
    star.y += ny * depth;
    const approach = star.vx * nx + star.vy * ny;
    if (approach < 0) {
      const restitution = approach < BOUNCE_SPEED ? 0.42 : 0;
      star.vx -= (1 + restitution) * approach * nx;
      star.vy -= (1 + restitution) * approach * ny;
    }
    const slide = star.vx * -ny + star.vy * nx;
    star.vx -= slide * -ny * 0.03;
    star.vy -= slide * nx * 0.03;
    star.spin += ((slide / star.radius) * 57.3 - star.spin) * 0.25;
    star.touching = true;
  }

  /** Hentikan bintang yang sudah hampir diam supaya tidak bergetar. */
  private calmDown(seconds: number) {
    for (const star of this.stars) {
      if (this.grab?.star === star) continue;
      const dx = star.x - star.previousX;
      const dy = star.y - star.previousY;
      const speed = Math.hypot(dx, dy) / seconds;
      star.speed = star.speed * 0.9 + speed * 0.1;
      if (!star.touching || speed >= 60) continue;

      star.vx = (dx / seconds) * 0.8;
      star.vy = (dy / seconds) * 0.8;
      star.spin *= 0.8;
      if (star.speed < 14) {
        star.x = star.previousX;
        star.y = star.previousY;
        star.vx = star.vy = star.spin = 0;
      }
    }
  }

  private paint() {
    for (const { node, x, y, radius, angle } of this.stars) {
      node.style.opacity = "1";
      node.style.transform = `translate(${(x - radius * 1.15).toFixed(1)}px, ${(y - radius * 1.25).toFixed(1)}px) rotate(${angle.toFixed(1)}deg)`;
    }
  }

  /** Jalankan animasi sampai semua bintang diam. */
  private wake() {
    this.restingFrames = 0;
    if (this.frame) return;
    let last = performance.now();

    const tick = (now: number) => {
      this.framesDrawn++;
      const seconds = clamp((now - last) / 1000, 0.001, 0.033);
      last = now;
      for (let i = 0; i < 3; i++) this.step(seconds / 3);
      this.paint();

      const resting = !this.grab && this.stars.every((star) => star.speed < 14);
      this.restingFrames = resting ? this.restingFrames + 1 : 0;
      this.frame = this.restingFrames > 30 ? 0 : requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }
}
