// Draws the thumbnails of the example games in public/seed. The images are already in the
// repository: you only need to run this if you change the drawings.
import { mkdir } from "node:fs/promises";
import sharp from "sharp";

const WIDTH = 160;
const HEIGHT = 90;
const SCALE = 8;

type Shade = string | ((x: number, y: number) => string);

class Canvas {
  readonly pixels = Buffer.alloc(WIDTH * HEIGHT * 3);

  dot(x: number, y: number, color: string) {
    const px = Math.floor(x);
    const py = Math.floor(y);
    if (px < 0 || py < 0 || px >= WIDTH || py >= HEIGHT) return;
    this.pixels.writeUIntBE(Number.parseInt(color.slice(1), 16), (py * WIDTH + px) * 3, 3);
  }

  rect(x: number, y: number, width: number, height: number, shade: Shade) {
    for (let j = 0; j < height; j++) {
      for (let i = 0; i < width; i++) {
        this.dot(x + i, y + j, typeof shade === "string" ? shade : shade(x + i, y + j));
      }
    }
  }

  disc(cx: number, cy: number, radius: number, shade: Shade) {
    for (let y = -radius; y <= radius; y++) {
      for (let x = -radius; x <= radius; x++) {
        if (x * x + y * y > radius * radius + radius * 0.6) continue;
        this.dot(cx + x, cy + y, typeof shade === "string" ? shade : shade(cx + x, cy + y));
      }
    }
  }

  line(x0: number, y0: number, x1: number, y1: number, color: string, size = 1) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= steps; i++) {
      this.rect(Math.round(x0 + ((x1 - x0) * i) / steps), Math.round(y0 + ((y1 - y0) * i) / steps), size, size, color);
    }
  }

  // '.' is transparent; each letter is looked up in the palette.
  sprite(x: number, y: number, rows: string[], palette: Record<string, string>) {
    rows.forEach((row, j) =>
      [...row].forEach((cell, i) => {
        const color = palette[cell];
        if (color) this.dot(x + i, y + j, color);
      }),
    );
  }

  save(name: string) {
    return sharp(this.pixels, { raw: { width: WIDTH, height: HEIGHT, channels: 3 } })
      .resize(WIDTH * SCALE, HEIGHT * SCALE, { kernel: "nearest" })
      .webp({ lossless: true })
      .toFile(`public/seed/${name}.webp`);
  }
}

// Seeded generator: the same drawing on every run.
function random(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

// Dithered gradient with a 4x4 Bayer matrix, like on 8-bit consoles.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function dither(colors: string[], x: number, y: number, amount: number): string {
  const position = Math.max(0, Math.min(0.999, amount)) * (colors.length - 1);
  const threshold = ((BAYER[(y & 3) * 4 + (x & 3)] ?? 0) + 0.5) / 16;
  return colors[Math.floor(position) + (position % 1 > threshold ? 1 : 0)] ?? "#000000";
}

function lighthouse() {
  const c = new Canvas();
  const rand = random(7);
  c.rect(0, 0, WIDTH, 62, (x, y) => dither(["#1b1f4b", "#3a2f6b", "#8a4a7d", "#e07a5f", "#f6c177"], x, y, y / 62));
  for (let i = 0; i < 38; i++) c.dot(rand() * WIDTH, rand() * 24, "#f7e7ce");
  // Light beam
  for (let x = 0; x < 106; x++) {
    const spread = 2 + (106 - x) * 0.13;
    const center = 21 - (106 - x) * 0.07;
    for (let y = Math.ceil(center - spread); y < center + spread; y++) {
      if ((x + y) % 2 === 0) c.dot(x, y, "#ffe8a3");
    }
  }
  c.rect(0, 62, WIDTH, 28, (x, y) => dither(["#c8645f", "#5d3f73", "#26295c", "#15183c"], x, y, (y - 62) / 20));
  for (let i = 0; i < 60; i++)
    c.rect(rand() * WIDTH, 63 + rand() * 20, 3 + rand() * 5, 1, i % 3 ? "#7b5287" : "#f6c177");
  // Islet and tower
  for (let y = 0; y < 26; y++)
    c.rect(
      92 - y * 1.1,
      64 + y,
      40 + y * 2.4,
      1,
      y < 2 ? "#6b8f71" : (x) => ((x * 7 + y * 5) % 11 < 3 ? "#2b2440" : "#372e52"),
    );
  for (let y = 0; y < 38; y++) {
    const inset = Math.floor((38 - y) / 12);
    const width = 15 - inset * 2;
    c.rect(104 + inset, 27 + y, width, 1, (x) =>
      x > 104 + inset + width * 0.65
        ? Math.floor(y / 8) % 2
          ? "#9d2f3f"
          : "#c9b8b0"
        : Math.floor(y / 8) % 2
          ? "#d8485a"
          : "#fbf1e3",
    );
  }
  c.rect(104, 25, 15, 2, "#2b2440");
  c.rect(107, 17, 9, 8, "#ffe8a3");
  c.rect(111, 17, 1, 8, "#2b2440");
  c.rect(106, 15, 11, 2, "#d8485a");
  c.rect(109, 13, 5, 2, "#d8485a");
  c.rect(110, 57, 4, 8, "#2b2440");
  // Platforms and lighthouse keeper
  for (const [x, y, w] of [
    [8, 66, 24],
    [44, 55, 20],
    [70, 70, 14],
  ] as const) {
    c.rect(x, y, w, 2, "#6b8f71");
    c.rect(x + 1, y + 2, w - 2, 4, (px, py) => ((px + py) % 5 === 0 ? "#2b2440" : "#4a3d68"));
  }
  c.sprite(
    51,
    44,
    [".yyyy.", ".yyyyy", ".ssk..", ".sss..", "yyyyy.", "yyyyys", "yyyyy.", ".yyy..", ".b.b..", ".b.b..", ".bbbb."],
    { y: "#f2c14e", s: "#f0b48f", k: "#1b1f4b", b: "#1b1f4b" },
  );
  return c;
}

function dungeon() {
  const c = new Canvas();
  const rand = random(21);
  const map = [
    "####################",
    "####....############",
    "####....######...###",
    "####.........#...###",
    "####....####.....###",
    "######.#####.....###",
    "######.#######.#####",
    "####......##.....###",
    "####.............###",
    "####......##.....###",
    "####################",
    "####################",
  ];
  const lights = [
    [52, 62, 40],
    [122, 32, 26],
    [118, 64, 22],
  ] as const;
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const wall = map[Math.floor(y / 8)]?.[Math.floor(x / 8)] === "#";
      const face = wall && map[Math.floor(y / 8) + 1]?.[Math.floor(x / 8)] === ".";
      const light = Math.max(...lights.map(([lx, ly, r]) => 1 - Math.hypot(x - lx, y - ly) / r), 0);
      const joint = face ? y % 4 === 0 || (x + (Math.floor(y / 4) % 2) * 4) % 8 === 0 : x % 8 === 0 || y % 8 === 0;
      const ramp = face
        ? ["#141021", "#4a2a3c", "#a2503c", "#e8924a"]
        : wall
          ? ["#0b0914", "#15101f", "#1d1529"]
          : ["#141021", "#2f2440", "#6a4350", "#b5714f"];
      c.dot(x, y, dither(ramp, x, y, light * 1.15 - (joint ? 0.22 : 0) - rand() * 0.06));
    }
  }
  c.sprite(
    48,
    56,
    ["..hhh..", ".hhhhh.", ".hsksk.", "..sss..", ".ccccc.", "sccccca", ".ccccc.", "..c.c..", "..b.b.."],
    { h: "#7fb7be", s: "#f0c39a", k: "#141021", c: "#3f7d8c", a: "#fff0b3", b: "#141021" },
  );
  c.sprite(55, 55, [".y.", "yoy", ".o.", ".w.", ".w."], { y: "#fff0b3", o: "#ff9b3d", w: "#5c3a2e" });
  const slime = ["..ggg..", ".ggggg.", "gwkgwkg", "ggggggg", "ggggggg"];
  c.sprite(114, 62, slime, { g: "#7ac74f", w: "#ffffff", k: "#141021" });
  c.sprite(76, 66, slime, { g: "#4f8f4a", w: "#ffffff", k: "#141021" });
  c.sprite(118, 27, [".bbbbbb.", "bbbbbbbb", "yyyykyyy", "bbbkkbbb", "bbbbbbbb"], {
    b: "#9a5b34",
    y: "#ffd166",
    k: "#141021",
  });
  for (let i = 0; i < 6; i++)
    c.sprite(4 + i * 8, 4, [".r.r.", "rrrrr", "rrrrr", ".rrr.", "..r.."], { r: i < 4 ? "#e84855" : "#4a2a3c" });
  return c;
}

function garden() {
  const c = new Canvas();
  const rand = random(3);
  const soil = "#c98f5a";
  c.rect(0, 0, WIDTH, HEIGHT, (x, y) => ((Math.floor(x / 10) + Math.floor(y / 10)) % 2 ? "#a7c957" : "#98bd4c"));
  for (let i = 0; i < 130; i++) c.sprite(rand() * WIDTH, rand() * HEIGHT, ["g.g", ".g."], { g: "#7fa53c" });
  const path = [
    [0, 15],
    [35, 15],
    [35, 45],
    [75, 45],
    [75, 25],
    [115, 25],
    [115, 65],
    [159, 65],
  ] as const;
  const branch = [
    [75, 45],
    [75, 75],
    [25, 75],
  ] as const;
  for (const [route, wet] of [
    [branch, false],
    [path, true],
  ] as const) {
    for (const [size, color] of [
      [10, "#6d4c32"],
      [8, wet ? "#2a7fb8" : soil],
      [2, wet ? "#8fd6ee" : "#b67c49"],
    ] as const) {
      route.slice(1).forEach(([x1, y1], i) => {
        const [x0, y0] = route[i] ?? [0, 0];
        c.line(x0 - size / 2, y0 - size / 2, x1 - size / 2, y1 - size / 2, color, size);
      });
    }
  }
  c.rect(70, 51, 10, 3, "#e5383b");
  c.rect(70, 54, 10, 1, "#9d1f26");
  const flower = [".pp.pp.", "ppppppp", ".ppypp.", "ppppppp", ".pp.pp.", "...g...", ".g.g.g.", "..ggg.."];
  const dry = [".......", "..bb...", ".bbbb..", "...b...", "...b...", "...b...", "..bb..."];
  for (const [x, y] of [
    [47, 28],
    [57, 28],
    [92, 34],
    [92, 6],
    [102, 6],
    [125, 48],
    [135, 48],
    [145, 48],
    [10, 27],
  ] as const) {
    c.sprite(x, y, flower, { p: x % 2 ? "#ff5d8f" : "#f9f7f3", y: "#ffbe0b", g: "#386641" });
  }
  for (const [x, y] of [
    [32, 60],
    [42, 60],
    [52, 60],
    [12, 60],
  ] as const)
    c.sprite(x, y, dry, { b: "#8a6a3f" });
  for (const [x, y] of [
    [140, 14],
    [10, 50],
    [146, 80],
  ] as const) {
    c.disc(x, y + 1, 8, "#386641");
    c.disc(x, y, 7, (px, py) => dither(["#8cc152", "#5a9a3c", "#45803a"], px, py, (px - x + py - y + 10) / 20));
  }
  return c;
}

function orbit() {
  const c = new Canvas();
  const rand = random(99);
  c.rect(0, 0, WIDTH, HEIGHT, (x, y) =>
    dither(["#0d0b26", "#1c1446", "#3d1d63"], x, y, (x / WIDTH + y / HEIGHT) / 2.4),
  );
  for (let i = 0; i < 130; i++) c.dot(rand() * WIDTH, rand() * HEIGHT, i % 5 ? "#8d86c9" : "#ffffff");
  const ring = (front: boolean) => {
    for (let a = 0; a < 720; a++) {
      const angle = (a / 720) * Math.PI * 2;
      if (Math.sin(angle) > 0 !== front) continue;
      for (let r = 43; r < 60; r++) {
        if (r === 51 || r === 52) continue;
        const x = 52 + Math.cos(angle) * r;
        const y = 48 + Math.sin(angle) * r * 0.26 - Math.cos(angle) * r * 0.2;
        c.dot(x, y, r < 47 ? "#b08968" : r < 51 ? "#e6ccb2" : r < 56 ? "#ddb892" : "#9c6f4d");
      }
    }
  };
  ring(false);
  c.disc(52, 48, 32, (x, y) =>
    dither(
      ["#ffd9a0", "#f4978e", "#c8556d", "#6a2c70", "#2a1650"],
      x,
      y,
      (x - 26 + (y - 18) * 1.1) / 96 + (Math.sin(y * 0.55 + Math.sin(x * 0.12)) + 1) * 0.06,
    ),
  );
  ring(true);
  // Station under construction
  c.rect(98, 38, 52, 3, "#c9d6df");
  c.rect(98, 41, 52, 1, "#52616b");
  c.rect(116, 30, 16, 20, (x, y) => (x > 127 || y > 46 ? "#7d8b96" : "#e8eef1"));
  c.rect(119, 34, 6, 4, "#5ad1e6");
  c.rect(119, 41, 6, 4, "#ffc94a");
  for (const x of [100, 138]) {
    for (const y of [22, 45]) {
      c.rect(x, y, 10, 13, (px, py) => ((px - x) % 5 === 0 || (py - y) % 4 === 0 ? "#8fb8ff" : "#2753b8"));
    }
    c.rect(x + 4, 35, 2, 10, "#52616b");
  }
  c.line(124, 30, 124, 18, "#c9d6df");
  c.line(124, 18, 108, 12, "#ff9b3d");
  c.sprite(103, 12, ["yyyyyy", "ykkkky", "yyyyyy"], { y: "#ffc94a", k: "#52616b" });
  c.sprite(138, 66, [".www..", "wbbww.", "wbbwwo", ".wwwwo", ".w.w.."], { w: "#f7f7f7", b: "#5ad1e6", o: "#ff9b3d" });
  for (let i = 0; i < 6; i++) c.dot(146 + i * 2, 68 + (i % 2), "#5ad1e6");
  return c;
}

function fungi() {
  const c = new Canvas();
  const rand = random(48);
  c.rect(0, 0, WIDTH, HEIGHT, (x, y) =>
    dither(["#0f3d3e", "#0c2b32", "#141b2b", "#1c1424"], x, y, y / HEIGHT + rand() * 0.12),
  );
  const nodes = [
    [22, 60],
    [48, 74],
    [58, 48],
    [84, 66],
    [104, 46],
    [128, 62],
    [116, 80],
    [144, 42],
    [30, 38],
  ] as const;
  const links = [
    [0, 1],
    [0, 2],
    [1, 3],
    [2, 3],
    [2, 4],
    [3, 6],
    [4, 5],
    [5, 6],
    [5, 7],
    [0, 8],
    [2, 8],
  ] as const;
  for (const [from, to] of links) {
    const [x0, y0] = nodes[from] ?? [0, 0];
    const [x1, y1] = nodes[to] ?? [0, 0];
    const rival = from >= 4;
    const steps = Math.hypot(x1 - x0, y1 - y0);
    for (let i = 0; i < steps; i++) {
      const wobble = Math.sin(i * 0.35 + from) * 2;
      const x = x0 + ((x1 - x0) * i) / steps;
      const y = y0 + ((y1 - y0) * i) / steps + wobble;
      c.rect(x, y, 2, 2, rival ? "#8a3a78" : "#4b8f7c");
      if (i % 6 === 0) c.dot(x, y, rival ? "#ffb3e6" : "#d2ffe8");
      if (i % 11 === 5) c.line(x, y, x + 4 - rand() * 8, y + 5, rival ? "#5a2857" : "#2b5f58");
    }
  }
  nodes.forEach(([x, y], i) => {
    const rival = i >= 4;
    const size = 6 + (i % 3) * 2;
    c.rect(x - 2, y - 2, 5, size, (px) => (px > x ? "#b9a48c" : "#f3e3c8"));
    for (let row = 0; row < size; row++) {
      const half = Math.floor(Math.sqrt(size * size - (size - 1 - row) ** 2)) + 1;
      c.rect(x - half, y - 2 - size + row, half * 2 + 1, 1, (px) =>
        px - x > half * 0.45 ? (rival ? "#9b2f80" : "#1f8a70") : rival ? "#e35bb8" : "#4fd1a5",
      );
    }
    c.rect(x - 4, y - size + 1, 2, 2, "#ffffff");
    c.rect(x + 1, y - size - 1, 2, 2, "#ffffff");
    c.rect(x + 3, y - 5, 1, 1, "#ffffff");
  });
  for (let i = 0; i < 46; i++) c.dot(rand() * WIDTH, rand() * 52, i % 3 ? "#7ef0c8" : "#ff9ddb");
  return c;
}

function metro() {
  const c = new Canvas();
  const rand = random(12);
  c.rect(0, 0, WIDTH, HEIGHT, "#d9cbb3");
  c.rect(0, 0, WIDTH, 7, "#3b4a6b");
  // Window with the city at night
  c.rect(10, 12, 92, 40, "#5b6b8c");
  c.rect(13, 15, 86, 34, (x, y) => dither(["#101935", "#1d2b53", "#4a3b76"], x, y, (y - 15) / 34));
  for (let x = 13; x < 99;) {
    const w = 6 + Math.floor(rand() * 8);
    const h = 8 + Math.floor(rand() * 20);
    const width = Math.min(w, 99 - x);
    c.rect(x, 49 - h, width, h, "#0b1026");
    for (let j = 49 - h + 2; j < 47; j += 3) {
      for (let i = x + 1; i < x + width - 1; i += 2)
        if (rand() > 0.55) c.dot(i, j, rand() > 0.3 ? "#ffd166" : "#7bdff2");
    }
    x += w;
  }
  for (let i = 0; i < 50; i++) {
    const x = 14 + rand() * 82;
    const y = 16 + rand() * 29;
    c.line(x, y, x - 1, y + 3, "#8fa6d6");
  }
  c.rect(55, 12, 2, 40, "#5b6b8c");
  // Door and line map
  c.rect(118, 10, 34, 66, "#8794b0");
  c.rect(120, 12, 30, 64, "#aab6cf");
  c.rect(123, 17, 10, 26, "#1d2b53");
  c.rect(137, 17, 10, 26, "#1d2b53");
  c.rect(134, 12, 2, 64, "#6b7894");
  c.rect(12, 2, 86, 3, "#f5efe3");
  for (let i = 0; i < 9; i++) c.rect(14 + i * 10, 2, 3, 3, i < 7 ? "#8e44ad" : "#e84855");
  // Seats and floor
  c.rect(0, 76, WIDTH, 14, (x, y) => ((x * 3 + y * 7) % 13 === 0 ? "#8a8f9e" : "#6d7385"));
  for (let i = 0; i < 4; i++) {
    c.rect(12 + i * 23, 54, 21, 13, "#2f6690");
    c.rect(12 + i * 23, 67, 21, 4, "#3a7ca5");
    c.rect(12 + i * 23, 54, 21, 1, "#81b1d1");
  }
  c.rect(16, 71, 3, 5, "#4b5163");
  c.rect(96, 71, 3, 5, "#4b5163");
  c.rect(110, 7, 2, 70, "#f0c808");
  // Passengers
  c.sprite(
    38,
    40,
    [
      "...hhhhh...",
      "..hhhhhhh..",
      "..hhsssshh.",
      "..hsksskhh.",
      "..hsssssh..",
      "...sssss.h.",
      "....sss....",
      "..rrrrrrr..",
      ".rrrrrrrrr.",
      ".rrrrrrrrr.",
      ".rrwwwwwrr.",
      ".rrwllwwrr.",
      ".srwwwlwrs.",
      "..rwwwwwr..",
      "..rrrrrrr..",
      "..jjjjjjj..",
      "..jjj.jjj..",
      "..jjj.jjj..",
      "..jjj.jjj..",
      "..jjj.jjj..",
      "..jjj.jjj..",
      "..jjj.jjj..",
      "..kkk.kkk..",
    ],
    { h: "#4a2545", s: "#e8b08c", k: "#231942", r: "#e07a5f", w: "#fdf6e3", l: "#8d99ae", j: "#22304f" },
  );
  c.sprite(
    82,
    41,
    [
      "...ggggg...",
      "..ggggggg..",
      "..gssssgg..",
      "..skssks...",
      "..ssssss...",
      "...sssss...",
      "....sss....",
      "..ttttttt..",
      ".ttttttttt.",
      ".ttttttttt.",
      ".ttttttttt.",
      ".ttttttttt.",
      ".sttttttts.",
      "..ttttttt..",
      "..ttttttt..",
      "..nnnnnnn..",
      "..nnn.nnn..",
      "..nnn.nnn..",
      "..nnn.nnn..",
      "..nnn.nnn..",
      "..nnn.nnn..",
      "..nnn.nnn..",
      "..kkk.kkk..",
    ],
    { g: "#cfd2dc", s: "#c98f6b", k: "#231942", t: "#3f7d58", n: "#5c4742" },
  );
  return c;
}

function thermal() {
  const c = new Canvas();
  const rand = random(64);
  c.rect(0, 0, WIDTH, HEIGHT, (x, y) => dither(["#2b6cb0", "#4a9bd4", "#8fd0ea", "#fbe3b5"], x, y, y / 74));
  c.disc(24, 20, 8, (x, y) => dither(["#fff6d6", "#ffd98a"], x, y, (y - 12) / 16));
  for (const [cx, cy, size] of [
    [118, 14, 7],
    [66, 26, 5],
    [146, 34, 4],
  ] as const) {
    for (let i = -2; i <= 2; i++) {
      c.disc(cx + i * size, cy + Math.abs(i) * 2, size - Math.abs(i), (_x, y) => (y > cy + 2 ? "#cfe6f2" : "#ffffff"));
    }
  }
  const ridge = (base: number, height: number, step: number, colors: string[], snow: boolean) => {
    for (let x = 0; x < WIDTH; x++) {
      const wave = Math.abs(((x + step * 0.4) % step) - step / 2) / (step / 2);
      const top = base - height * (1 - wave) - Math.sin(x * 0.7) * 1.4 - rand() * 1.2;
      const lit = (x + step * 0.4) % step < step / 2;
      for (let y = Math.floor(top); y < HEIGHT; y++) {
        const isSnow = snow && y < top + 7 + Math.sin(x * 1.3) * 3 && wave < 0.6;
        c.dot(x, y, isSnow ? (lit ? "#ffffff" : "#c9dcec") : dither(colors, x, y, (lit ? 0.1 : 0.5) + (y - top) / 90));
      }
    }
  };
  ridge(66, 28, 54, ["#8ba6c9", "#6f8db6", "#56739e"], true);
  ridge(80, 24, 38, ["#4f8a5b", "#3a7050", "#2a5545"], false);
  for (let i = 0; i < 46; i++)
    c.sprite(rand() * WIDTH, 78 + rand() * 9, [".g.", "ggg", "ggg", ".b."], {
      g: i % 2 ? "#1f4a3b" : "#2d6249",
      b: "#3b2a20",
    });
  // Paraglider
  for (let i = -19; i <= 19; i++) {
    const lift = Math.round((i * i) / 34);
    c.rect(92 + i, 33 + lift, 1, 5, Math.floor((i + 19) / 5) % 2 ? "#ff6a3d" : "#fff3dc");
    c.dot(92 + i, 33 + lift, "#b8401c");
  }
  for (const x of [75, 83, 101, 109]) c.line(x, 42, 92, 58, "#3d4a5c");
  c.sprite(88, 57, ["..hh...", "..hs...", ".rrrr..", ".rrrrbb", "..rrrbb", "...bb.."], {
    h: "#2a2438",
    s: "#f0b48f",
    r: "#c6303e",
    b: "#2b3a55",
  });
  return c;
}

async function main() {
  await mkdir("public/seed", { recursive: true });
  await Promise.all([
    lighthouse().save("salt-lighthouse"),
    dungeon().save("the-hollow"),
    garden().save("waterways"),
    orbit().save("orbital-workshop"),
    fungi().save("mycelium"),
    metro().save("last-car-home"),
    thermal().save("thermal"),
  ]);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
