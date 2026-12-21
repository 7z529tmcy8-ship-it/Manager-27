// Sammler-Exoten (Welt 7): Zusatzformen über der Blüte. Eine Beschreibung für Feld (Instanzen, Einheitsgröße),
// Sammlergarten und Sortenvorschau (plantModel). part: 'body' = normale Teile, 'glow' = leuchtende Teile, null = alles.
export const NEW_EXO = ['herz', 'galaxie', 'diamantkrone', 'phoenix'];

export function exoShape(v, m, bw = 1, H = 1, part = null, matBody = 'm', matGlow = 'e') {
  const B = (x, y, z, w, h, d, c, o) => { if (part !== 'glow') v.box(x * bw, y * H, z * bw, w * bw, h * H, d * bw, c, matBody, o); };
  const G = (x, y, z, w, h, d, c, o) => { if (part !== 'body') v.box(x * bw, y * H, z * bw, w * bw, h * H, d * bw, c, matGlow, o); };
  if (m === 'herz') {   // türkiser Blätterkranz, Herz aus zwei Bögen, leuchtender Kern, schwebende Funken
    for (let i = 0; i < 5; i++) { const a = i * 1.26; G(Math.sin(a) * 0.3, 0.72 + (i % 3) * 0.08, Math.cos(a) * 0.3, 0.12, 0.04, 0.34, i % 2 ? 0x2ad0c0 : 0x3ae8d8, { tilt: 0.45, yaw: a }); }
    G(0, 0.9, 0, 0.34, 0.42, 0.34, 0x1ab8b0); G(-0.1, 1.3, 0, 0.18, 0.2, 0.2, 0x6affea); G(0.1, 1.3, 0, 0.18, 0.2, 0.2, 0x6affea); G(0, 1.18, 0, 0.24, 0.16, 0.2, 0x8afff0);
    G(0, 1.05, 0, 0.16, 0.2, 0.36, 0xd8fffa);
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.3; G(Math.sin(a) * 0.46, 1.15 + (i % 3) * 0.18, Math.cos(a) * 0.46, 0.06, 0.06, 0.06, 0xb0fff6); }
  } else if (m === 'galaxie') {   // dunkle Blüte mit Sternenpunkten, Lichtring
    B(0, 0.9, 0, 0.38, 0.64, 0.38, 0x2a1048); B(0, 1.4, 0, 0.24, 0.24, 0.24, 0x3a1a5a);
    for (const [x, z] of [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) B(x, 0.64, z, 0.22, 0.28, 0.22, 0x26103e);
    for (let i = 0; i < 6; i++) { const a = i * 2.39; G(Math.sin(a) * 0.2, 0.95 + (i % 4) * 0.14, Math.cos(a) * 0.2, 0.045, 0.045, 0.045, 0xffffff); }
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; G(Math.sin(a) * 0.5, 1.12 + Math.sin(a * 2) * 0.04, Math.cos(a) * 0.5, 0.08, 0.04, 0.12, i % 3 ? 0xb48aff : 0xe8d8ff, { yaw: a }); }
  } else if (m === 'diamantkrone') {   // Silberstamm, Krone aus Kristallblättern, Diamant obenauf
    B(0, 0.45, 0, 0.1, 1.0, 0.1, 0xd8dce0);
    for (let i = 0; i < 8; i++) { const a = i * 0.785, rr = 0.18 + (i % 2) * 0.12; B(Math.sin(a) * rr, 0.95 + (i % 3) * 0.12, Math.cos(a) * rr, 0.08, 0.42, 0.08, 0xe8f6ff, { tilt: 0.45 + (i % 2) * 0.2, yaw: a }); }
    B(0, 1.55, 0, 0.2, 0.2, 0.2, 0xf4fbff, { yaw: 0.785 }); B(0, 1.75, 0, 0.12, 0.12, 0.12, 0xffffff, { yaw: 0.785 });
    for (let i = 0; i < 4; i++) { const a = i * 1.57; G(Math.sin(a) * 0.34, 1.2 + (i % 3) * 0.16, Math.cos(a) * 0.34, 0.035, 0.035, 0.035, 0xffffff); }
  } else if (m === 'phoenix') {   // Flammenblüte in Stufen, Federn nach oben, Glut darüber
    [[0.44, 0xff5a12], [0.36, 0xff7a1a], [0.28, 0xff9a2a], [0.2, 0xffc83a], [0.12, 0xffe87a]].forEach(([w, c], i) => G(0, 0.78 + i * 0.2, 0, w, 0.22, w, c));
    for (let i = 0; i < 6; i++) { const a = i * 1.05; G(Math.sin(a) * 0.34, 0.8 + (i % 2) * 0.16, Math.cos(a) * 0.34, 0.1, 0.42, 0.05, i % 2 ? 0xff7a20 : 0xffa830, { tilt: -0.5, yaw: a }); }
    for (let i = 0; i < 3; i++) { const a = i * 2.1; G(Math.sin(a) * 0.12, 1.9 + i * 0.15, Math.cos(a) * 0.12, 0.05, 0.05, 0.05, 0xffb040); }
  }
}
