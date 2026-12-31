import { surface, cabinetArt, endWall, sideWall, floorArt } from './arcade-art.js';

const colors = ['#20edf5', '#ff428c', '#aa61ff', '#ffae36', '#fc398c', '#24f3bb', '#36adff', '#fd6ddc', '#ffc348', '#39eaff'];
const width = 11.2, height = 6.1, rear = 6.75;
const bankX = 4.18, rowSpacing = 2.95;
const screen = { y: 1.74, z: .37, width: 1.42, height: .84 };
export { screen };

function machine(game, index, games) {
  const side = index % 2 ? 1 : -1;
  const row = Math.floor(index / 2);
  const last = Math.ceil(games.length / 2) - 1;
  // Curve the two end pairs around the mural. The side banks extend towards
  // the entrance as the catalogue grows, keeping the far corners clear.
  let x, z, yaw;
  if (row === 0) {
    x = side * 1.08;
    z = .92 - rear;
    yaw = -side * .1;
  } else if (row === last) {
    x = side * 3.19;
    z = 1.39 - rear;
    yaw = -side * .42;
  } else {
    const corner = row === last - 1;
    x = side * (corner ? bankX - .2 : bankX);
    z = -1.4 + (last - 1 - row) * rowSpacing;
    yaw = -side * (row === 1 ? 1.09 : 1.22);
  }
  const sin = Math.sin(yaw), cos = Math.cos(yaw);
  return {
    game, index, x, z, yaw, light: colors[index % colors.length],
    point: (u, v, d) => [x + cos * u + sin * d, v, z - sin * u + cos * d],
    inverse: new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z).invert()
  };
}

// Bake the static models into one mesh per texture. No real-time shadows,
// postprocessing, light sources or per-part scene graph updates.
function builder(scene) {
  const batches = new Map();
  const white = new THREE.Color();
  const glow = surface(128, 128, ctx => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, '#ffffff9a');
    g.addColorStop(.38, '#ffffff42');
    g.addColorStop(1, '#ffffff00');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });
  let transform;
  function quad(a, b, c, d, color, map = null, top = 0, bottom = 1) {
    if (!batches.has(map)) batches.set(map, { pos: [], rgb: [], uv: [], indices: [] });
    const batch = batches.get(map);
    const index = batch.pos.length / 3;
    const tint = white.set(color);
    for (const p of [a, b, c, d]) {
      batch.pos.push(...(transform ? transform(...p) : p));
      batch.rgb.push(tint.r, tint.g, tint.b);
    }
    batch.uv.push(0, 1 - bottom, 1, 1 - bottom, 1, 1 - top, 0, 1 - top);
    batch.indices.push(index, index+1, index+2, index, index+2, index+3);
  }
  function panel(x, y, z, w, h, ...style) {
    const l = x - w / 2, r = x + w / 2, t = y + h / 2, b = y - h / 2;
    quad([l,b,z], [r,b,z], [r,t,z], [l,t,z], ...style);
  }
  function box(x, y, z, w, h, depth, color, top = color, side = color) {
    const l = x - w / 2, r = x + w / 2, t = y + h / 2, b = y - h / 2;
    const front = z + depth / 2, back = z - depth / 2;
    panel(x, y, front, w, h, color);
    panel(x, y, back, w, h, side);
    for (const u of [l, r]) quad([u,b,front], [u,b,back], [u,t,back], [u,t,front], side);
    for (const v of [b, t]) quad([l,v,front], [r,v,front], [r,v,back], [l,v,back], v === t ? top : side);
  }
  function finish() {
    for (const [canvas, batch] of batches) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(batch.pos, 3));
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(batch.rgb, 3));
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(batch.uv, 2));
      geometry.setIndex(batch.indices);
      const material = new THREE.MeshBasicMaterial({
        vertexColors: true, side: THREE.DoubleSide,
        map: canvas && new THREE.CanvasTexture(canvas),
        transparent: canvas === glow, depthWrite: canvas !== glow,
        blending: canvas === glow ? THREE.AdditiveBlending : THREE.NormalBlending
      });
      scene.add(new THREE.Mesh(geometry, material));
    }
    batches.clear();
  }
  return { panel, quad, box, glow, finish, local(fn) { transform = fn; } };
}

function cabinet(draw, m) {
  const { panel, quad, box, glow } = draw;
  const art = cabinetArt(m);
  const light = m.light;
  const shade = value => new THREE.Color(light).multiplyScalar(value);
  draw.local(m.point);
  const profile = [[.05,.43], [.86,.43], [1.02,.79], [1.13,.79], [1.22,.46],
    [2.22,.46], [2.31,.65], [2.68,.65], [2.74,.55]];
  box(0, 1.36, -.11, 1.6, 2.7, .92, '#0b0a1e', shade(.22), '#151331');
  // The same profile makes the side panels, coloured T-moulding and front fascia.
  for (const side of [-1, 1]) {
    const x = side * .842;
    for (let i = 1; i < profile.length; i++) {
      const [b, f] = profile[i - 1], [t, g] = profile[i];
      quad([x,b,-.57], [x,b,f], [x,t,g], [x,t,-.57], shade(.19));
      quad([x,b,f], [x,b,f-.039], [x,t,g-.039], [x,t,g], light);
      quad([x,b,f], [x*.94,b,f], [x*.94,t,g], [x,t,g], light);
      if (side === 1 && i !== 5) {
        quad([-.79,b,f], [.79,b,f], [.79,t,g], [-.79,t,g],
          ['','#14132d','#08081b',shade(.28),shade(.34),'',shade(.24),'#08071f','#313056'][i]);
      }
    }
    // Diagonal cabinet side art.
    for (let i = 0; i < 3; i++) {
      const u = x * 1.003, y = .21 + i * .17;
      quad([u,y,-.57], [u,y+.35,.32], [u,y+.46,.32], [u,y+.11,-.57], shade(1 - i * .25));
      quad([u,1.44+y,.32], [u,1.79+y,-.57], [u,1.9+y,-.57], [u,1.55+y,.32], shade(.95 - i * .26));
    }
    box(side * .815, 1.38, -.553, .054, 2.71, .035, light);
    for (let i = 0; i < 5; i++) {
      panel(side * .55, .3 + .042 * i, .435, .31, .021, '#050516');
    }
    // Chamfered CRT surround
    quad([side*.795,1.22,.46], [side*.713,1.32,.365], [side*.713,2.16,.365], [side*.795,2.22,.46], shade(.29));
  }
  for (const [b,t] of [[1.22,1.32], [2.22,2.16]]) {
    quad([-.795,b,.46], [.795,b,.46], [.713,t,.365], [-.713,t,.365], shade(.17));
  }
  panel(0, 2.493, .656, 1.54, .32, '#fff', art, 0, 112 / 512);
  panel(0, 2.315, .66, 1.53, .017, light);
  panel(0, 2.49, .675, 2.2, .84, shade(.52), glow);
  panel(0, screen.y, screen.z, screen.width, screen.height, '#fff', art, .25, 416 / 512);
  panel(0, 1.075, .792, .89, .098, '#fff', art, 420 / 512, 1);
  panel(0, .11, .436, 1.57, .025, light);
  panel(0, .135, .447, 2.05, .51, shade(.64), glow);
  box(0, .54, .445, .53, .62, .055, '#070716', '#5c5872', '#333056');
  panel(0, .54, .476, .47, .56, '#211e37');
  for (const x of [-.105, .105]) {
    panel(x, .66, .48, .16, .245, '#040411');
    panel(x, .66, .482, .106, .19, '#ff603a');
    panel(x, .66, .484, .028, .145, '#130a19');
    panel(x, .66, .49, .37, .39, '#ff4f19', glow);
    panel(x, .399, .48, .151, .109, '#090815');
    panel(x, .432, .482, .12, .022, '#65637d');
  }

  // Turned solids with faceted highlights for the stick, ball and pushbuttons.
  function controls(x, y, z, rings) {
    function vertex(i, ring) {
      const a = i * Math.PI / 6;
      return [x + ring[0]*Math.cos(a), y + ring[1], z + ring[0]*Math.sin(a)];
    }
    for (let i = 0; i < 12; i++) {
      for (let j = 1; j < rings.length; j++) {
        const a = rings[j - 1], b = rings[j];
        const tint = new THREE.Color(b[2]).multiplyScalar(.77 + .23 * Math.sin(i * .524 + .6));
        quad(vertex(i,a), vertex(i+1,a), vertex(i+1,b), vertex(i,b), tint);
      }
    }
  }
  controls(-.44, 1.167, .65, [[.12,-.045],[.105,.02,'#0a0921'],[.023,.026,'#21214c'],
    [.023,.073,'#ced1fa'],[.067,.092,'#83123a'],[.076,.14,'#ed164b'],
    [.052,.185,'#ff4358'],[.024,.199,'#ff8899'],[0,.203,'#fff4eb']]);
  ['#39ffdc','#ff4376','#ffcc38'].forEach((color, i) => {
    controls(.19 + i * .175, 1.17 + .013 * i, .687 - .047 * i,
      [[.085,-.04],[.081,.011,'#0c0a1c'],[.069,.016,'#47436a'],[.067,.048,color],[0,.054,color]]);
  });
}

function hall(draw, machines, front) {
  const { panel, box, quad, glow } = draw;
  const length = rear + front, half = width / 2;
  draw.local(null);
  quad([-half,0,front], [half,0,front], [half,0,-rear], [-half,0,-rear],
    '#fff', floorArt(machines, width, length, rear));
  const mural = endWall();
  panel(0, height / 2, -rear, width, height, '#fff', mural);
  panel(0, height / 2, front, -width, height, '#fff', mural);
  const sideArt = sideWall();
  box(0, height + .09, (front-rear)/2, width, .18, length, '#101027');
  for (const s of [-1,1]) {
    const x = s * half, color = s < 0 ? '#21edff' : '#ff2684';
    quad([x,0,-rear], [x,0,front], [x,height,front], [x,height,-rear], '#fff', sideArt);
    for (const y of [.19, 3.2, height - .36]) {
      box(x - s*.04, y, (front-rear)/2, .085, .047, length, color);
      const u = x - s*.1;
      quad([u,y-.5,-rear-length*.5], [u,y-.5,front+length*.5],
        [u,y+.5,front+length*.5], [u,y+.5,-rear-length*.5], color, glow);
    }
    for (const end of [-rear,front]) {
      const z = end + (end === front ? -.08 : .08);
      box(3.7*s, 1.3, z, 3.58, .054, .08, color);
      for (let i = 0; i < 3; i++) {
        const a = s*(2.57 + i * .36);
        for (const dir of [-1,1]) {
          quad([a,1.46,z], [a + s*.14,1.46,z], [a + s*.8,1.46 + dir*.61,z],
            [a + s*.66,1.46 + dir*.61,z], color);
        }
      }
    }
    for (let z = -rear; z < front; z += 2.15) {
      box(x - .15*s, height / 2, z, .31, height, .12, '#231640', '#131233', '#181534');
      box(x - .32*s, height / 2, z, .023, height, .043, color);
      // Hanging twin diffusers with a soft pool of light around each tube.
      for (const offset of [0, .14]) {
        const a = s * (2.51 + offset), y = height - .3;
        box(a, y+.06, z+.88, .12, .12, 1.79, '#2b2658');
        box(a, y-.02, z+.88, .077, .042, 1.72, color, color, color);
        quad([a-.4,y-.05,z+2.24], [a+.4,y-.05,z+2.24], [a+.4,y-.05,z-.42], [a-.4,y-.05,z-.42], color, glow);
      }
    }
  }
  for (let z = -rear; z < front; z += 1.065) {
    box(0, height - .08, z, width, .15, .078, '#352756', '#0d0a24', '#191833');
  }
  for (let x = -5; x <= 5; x++) {
    box(x, height - .1, (front-rear)/2, .08, .15, length, '#141227', '#12102c', '#211b42');
  }
}

export function createHall(games) {
  const scene = new THREE.Scene();
  const machines = games.map(machine);
  const entrance = Math.max(...machines.map(m => m.z)) + 5.35;
  const draw = builder(scene);
  hall(draw, machines, entrance + 1.14);
  machines.forEach(m => cabinet(draw, m));
  draw.finish();
  // The live DOM player sits behind the WebGL canvas in the hall. Clear only
  // the visible pixels of its CRT, keeping the cabinet sides and other machines
  // in front of it via the scene's depth buffer.
  const windowPane = new THREE.Mesh(
    new THREE.PlaneGeometry(screen.width, screen.height),
    new THREE.ShaderMaterial({
      vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: 'void main(){gl_FragColor=vec4(0.0);}',
      blending: THREE.NoBlending
    })
  );
  windowPane.renderOrder = 1;
  windowPane.visible = false;
  scene.add(windowPane);
  const transform = new THREE.Matrix4();
  const pixels = new THREE.Matrix4();
  scene.background = new THREE.Color('#0b0821');
  scene.fog = new THREE.FogExp2('#241150', .021);
  return {
    scene, machines, entrance, aisle: bankX - 1.52, backLimit: 2.75 - rear,
    dock(machine) {
      windowPane.visible = !!machine;
      if (!machine) return;
      windowPane.rotation.y = machine.yaw;
      windowPane.position.set(...machine.point(0, screen.y, screen.z + .002));
    },
    // Use the same perspective as the WebGL camera, without copying pixels
    // from the game or resizing its viewport on every frame.
    screenTransform(camera, width, height, playerWidth, playerHeight) {
      const x = width / 2, y = height / 2;
      pixels.set(x,0,0,x, 0,-y,0,y, 0,0,1,0, 0,0,0,1);
      transform.makeScale(screen.width / playerWidth, -screen.height / playerHeight, 1)
        .setPosition(-screen.width / 2, screen.height / 2, 0)
        .premultiply(windowPane.matrixWorld)
        .premultiply(camera.matrixWorldInverse)
        .premultiply(camera.projectionMatrix)
        .premultiply(pixels);
      return 'matrix3d(' + transform.elements.join(',') + ')';
    },
    dispose() {
      for (const mesh of scene.children) {
        mesh.geometry.dispose();
        mesh.material.map?.dispose();
        mesh.material.dispose();
      }
    }
  };
}
