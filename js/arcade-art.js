// Draw the environment and cabinet textures once per visit.
export function surface(w, h, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext('2d'), w, h);
  return canvas;
}

function gradient(ctx, top, bottom, colors) {
  const fill = ctx.createLinearGradient(0, top, 0, bottom);
  colors.forEach((c, i) => fill.addColorStop(i / (colors.length - 1), c));
  return fill;
}

function halo(ctx, x, y, rx, ry, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  const fill = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  fill.addColorStop(0, color);
  fill.addColorStop(1, color.slice(0, 7) + '00');
  ctx.fillStyle = fill;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

function path(ctx, points, color, width) {
  ctx.beginPath();
  for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
  if (width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  } else {
    ctx.fillStyle = color;
    ctx.fill();
  }
}

function stars(ctx, w, h, count) {
  for (let i = 0; i < count; i++) {
    const x = Math.floor(Math.random() * w), y = Math.floor(Math.random() * h);
    const r = Math.random() * 2 + 1;
    ctx.fillStyle = i % 3 ? '#b5eaffaa' : '#ffe5fb88';
    ctx.fillRect(x, y, r, r);
    if (!(i % 24)) {
      ctx.fillRect(x - 5, y, 12, 2);
      ctx.fillRect(x, y - 5, 2, 12);
      halo(ctx, x, y, 19, 19, '#99d9ff80');
    }
  }
}

export function endWall() {
  return surface(1536, 960, (ctx, w, h) => {
    ctx.fillStyle = gradient(ctx, 0, 610, ['#090b28', '#331361', '#cf327a', '#110d31']);
    ctx.fillRect(0, 0, w, h);
    stars(ctx, w, 410, 410);
    halo(ctx, 768, 250, 560, 440, '#ff389cb0');
    ctx.save();
    ctx.beginPath();
    ctx.arc(768, 290, 246, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = gradient(ctx, 42, 450, ['#ffeba8', '#ff9142', '#ff4271', '#ed198a']);
    ctx.fillRect(510, 40, 515, 104);
    for (let y = 148; y < 470; y += 29) ctx.fillRect(510, y, 515, 23 - (y - 148) / 26);
    ctx.restore();

    // Distant windows and a backlit skyline.
    for (let row = 0; row < 2; row++) {
      for (let x = 0; x < w;) {
        const bw = 24 + Math.floor(Math.random() * 64);
        const y = Math.floor(383 + row * 72 - Math.random() * 95 - Math.abs(x - 768) * .21);
        ctx.fillStyle = row ? '#0e0b28' : '#281046';
        ctx.fillRect(x, y, bw, 590 - y);
        ctx.fillRect(x + 10, y - 10, bw * .5, 15);
        if (Math.random() > .65) {
          ctx.fillRect(x + 12, y - 54, 4, 50);
          halo(ctx, x + 14, y - 54, 12, 12, '#ff327c');
        }
        ctx.fillStyle = row ? '#37dffb' : '#ff92db';
        for (let a = x + 4; a < x + bw - 7; a += 10) {
          for (let b = y + 8; b < 500; b += 11) if (Math.random() > .72) ctx.fillRect(a, b, 5, 3);
        }
        x += bw;
      }
    }

    ctx.save();
    ctx.translate(768, 304);
    ctx.rotate(-.065);
    ctx.transform(1, 0, -.19, 1, 0, 0);
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.font = '1000 190px "Arial Black", Arial, sans-serif';
    ctx.shadowColor = '#ff008d';
    ctx.shadowBlur = 60;
    ctx.strokeStyle = '#ff217f';
    ctx.lineWidth = 24;
    ctx.strokeText('BERUKE', 0, 0);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#160e41';
    ctx.lineWidth = 19;
    ctx.strokeText('BERUKE', 0, 0);
    ctx.strokeStyle = '#bdf9ff';
    ctx.lineWidth = 5;
    ctx.strokeText('BERUKE', 0, -7);
    ctx.fillStyle = gradient(ctx, -145, -6, ['#e4ffff', '#53d8ff', '#fcffff', '#5448d6', '#e4b7ff']);
    ctx.fillText('BERUKE', 0, -7);
    ctx.font = '900 italic 98px Arial, sans-serif';
    ctx.strokeStyle = '#150927';
    ctx.lineWidth = 19;
    ctx.strokeText('A R C A D E', 35, 85);
    ctx.shadowBlur = 19;
    ctx.shadowColor = '#ff0077';
    ctx.fillStyle = '#ff3594';
    ctx.fillText('A R C A D E', 35, 85);
    ctx.strokeStyle = '#fff2cf';
    ctx.lineWidth = 3;
    ctx.strokeText('A R C A D E', 35, 85);
    ctx.restore();
    for (const x of [100, 1436]) {
      halo(ctx, x, 652, 290, 430, '#313fe385');
      ctx.fillStyle = '#ff3891';
      for (let i = 0; i < 3; i++) ctx.fillRect(x - 35 + i * 30, 478, 8, 460);
    }
  });
}

export function sideWall() {
  return surface(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = gradient(ctx, 0, h, ['#090828', '#311757', '#0d1031', '#190f35']);
    ctx.fillRect(0, 0, w, h);
    stars(ctx, w, 220, 230);
    for (let i = 0; i < 4; i++) {
      const y = 103 + i * 23;
      path(ctx, [0,y, 168,y, 274,y+88, 725,y+88, 831,y, w,y],
        ['#2aefe9', '#4e60ed', '#ae41ff', '#ff388b'][i], 11);
    }
    for (const x of [0, 512, 1024]) halo(ctx, x, 300, 200, 360, '#ff24934d');
    for (let y = 281; y < 512; y += 14) {
      ctx.fillStyle = '#07091e';
      ctx.fillRect(0, y, w, 3);
    }
    const icons = [
      ['0110110','1111111','1111111','1111111','0111110','0011100','0001000'],
      ['0001100','0011000','0110000','1111111','0000110','0001100','0011000'],
      ['0011100','0111110','1100011','1111111','1101011','0111110','0011100']
    ];
    icons.forEach((icon, i) => {
      const color = ['#ff3f92', '#ffba43', '#25ffff'][i];
      const x = 310 + 155 * i;
      halo(ctx, x + 40, 116, 118, 108, color + '65');
      ctx.shadowColor = color;
      ctx.shadowBlur = 13;
      ctx.fillStyle = color;
      icon.forEach((row, r) => row.split('').forEach((p, j) => {
        if (+p) ctx.fillRect(x + j * 12, 74 + r * 12, 12, 12);
      }));
    });
  });
}

export function floorArt(machines, width, length, rear) {
  return surface(1024, 1536, (ctx, w, h) => {
    ctx.fillStyle = '#0e0c26';
    ctx.fillRect(0, 0, w, h);
    const cx = w / 2, unit = w / width;
    // Streaks of reflected light are part of the floor, with no reflection pass.
    ctx.globalCompositeOperation = 'lighter';
    for (const m of machines) {
      const x = cx + m.x * unit * .77, y = (m.z + rear) * h / length;
      halo(ctx, x, y, 240, 238, m.light + '45');
      halo(ctx, x, y + 144, 106, 350, m.light + '39');
      for (let i = 0; i < 650; i++) {
        ctx.fillStyle = m.light + '09';
        ctx.fillRect(x + (Math.random() - .55) * 110, y + Math.random() * 420, 16, Math.random() * 4);
      }
    }
    for (const side of [-1, 1]) {
      const color = side === 1 ? '#ff2185' : '#00d8ff';
      const x = cx + side * 2.02 * unit;
      halo(ctx, x, h / 2, 87, h, color + '37');
      ctx.shadowColor = color;
      ctx.shadowBlur = 15;
      ctx.fillStyle = color;
      for (let i = 0; i < h; i += 128) ctx.fillRect(x - 2, i, 4, 123);
      ctx.shadowBlur = 0;
      ctx.fillRect(x + 11 * side, 0, 1, h);
    }
    halo(ctx, cx, 348, 252, 490, '#ff276837');
    ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 36000; i++) {
      ctx.fillStyle = i % 2 ? '#00001c24' : '#cfb6ff0a';
      ctx.fillRect(Math.random() * w, Math.random() * h, Math.random() * 13, 1);
    }
    for (let j = 0; j < h / 128; j++) {
      for (let i = 0; i < 8; i++) {
        const x = i * 128, y = j * 128;
        ctx.fillStyle = (i + j) % 2 ? '#07051f58' : '#504cb413';
        ctx.fillRect(x, y, 128, 128);
        ctx.strokeStyle = '#070621';
        ctx.lineWidth = 3;
        ctx.strokeRect(x, y, 128, 128);
        ctx.strokeStyle = '#8c85ff36';
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 2, y + 2, 124, 124);
      }
    }
    for (let y = 332; y < h - 50; y += 384) {
      for (let j = 0; j < 3; j++) {
        const a = y + j * 22;
        path(ctx, [cx - 45,a + 24, cx,a, cx + 45,a + 24], '#b7aaff60', 6);
      }
    }
    for (const m of machines) {
      halo(ctx, cx + m.x * unit, (m.z + rear) * h / length, unit * 1.15, unit * 1.16, '#030215ff');
    }
  });
}

export function cabinetArt(m) {
  const { game, light } = m;
  return surface(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#090920';
    ctx.fillRect(0, 0, w, h);
    halo(ctx, 256, 60, 340, 130, light + 'ab');
    for (const x of [0, w]) {
      const sign = x ? -1 : 1;
      for (let i = 0; i < 3; i++) {
        const a = x + sign * (i * 13 + 8);
        path(ctx, [a,0, a + 39 * sign,56, a,112], light, 8);
      }
    }
    ctx.textAlign = 'center';
    ctx.font = 'italic 1000 60px "Arial Black", Arial, sans-serif';
    const title = game.name.toLocaleUpperCase(game.turkish ? 'tr' : 'en');
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#08041e';
    ctx.strokeText(title, 256, 78, 390);
    ctx.fillStyle = '#fff';
    ctx.shadowColor = light;
    ctx.shadowBlur = 13;
    ctx.fillText(title, 256, 76, 390);
    ctx.shadowBlur = 0;
    ctx.save();
    ctx.translate(0, 128);
    ctx.beginPath();
    ctx.rect(0, 0, w, 288);
    ctx.clip();
    // Leave a separate strip for the credit prompt so it never covers the original art.
    const image = game.screenImage;
    const pictureHeight = 246;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, pictureHeight);
    ctx.clip();
    if (image) {
      const white = game.id === 'rgb-square' || game.id === 'Dugum';
      const fit = image.width / image.height < 1.45 || game.id === 'stick-slasher';
      const scale = (fit ? Math.min : Math.max)(w / image.width, pictureHeight / image.height);
      const iw = image.width * scale, ih = image.height * scale;
      if (white) {
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, w, pictureHeight);
      } else {
        halo(ctx, 256, 124, 330, 195, light + '90');
      }
      ctx.drawImage(image, (w - iw) / 2, (pictureHeight - ih) / 2, iw, ih);
    } else {
      halo(ctx, 256, 124, 330, 195, light + 'b0');
      ctx.fillStyle = '#fff';
      ctx.fillText(title, 256, 141, 456);
    }
    ctx.restore();
    ctx.fillStyle = '#06061b';
    ctx.fillRect(0, pictureHeight, w, 288 - pictureHeight);
    ctx.fillStyle = light;
    ctx.fillRect(0, pictureHeight, w, 2);
    ctx.fillStyle = '#ffea81';
    ctx.font = 'bold 26px monospace';
    ctx.fillText('INSERT COIN', 256, 277);
    ctx.fillStyle = '#04031f20';
    for (let y = 0; y < 288; y += 4) ctx.fillRect(0, y, w, 1);
    path(ctx, [0,0, 205,0, 68,288, 0,288], '#ffffff15');
    ctx.restore();
    ctx.fillStyle = light;
    ctx.font = 'bold 35px monospace';
    ctx.fillText('B E R U K E   •   ' + String(m.index + 1).padStart(2, '0'), 256, 480);
  });
}
