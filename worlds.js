function startWorlds(sceneCount, visit) {
  const T = THREE
  const canvas = document.querySelector('canvas')
  const renderer = new T.WebGLRenderer({ canvas, antialias: true })
  const eye = new T.PerspectiveCamera(63, 1, 0.1, 110)
  const mirror = new T.PerspectiveCamera()
  const target = new T.WebGLRenderTarget(1, 1)
  const passes = [new T.WebGLRenderTarget(1, 1), new T.WebGLRenderTarget(1, 1)]
  let reflectedWorld = -1, reflectedAt = -Infinity
  function bufferScale(width, height, desired, budget) {
    return Math.min(desired, Math.sqrt(budget / (width * height)),
      renderer.capabilities.maxTextureSize / Math.max(width, height))
  }
  function resize() {
    eye.aspect = innerWidth / innerHeight
    eye.fov = eye.aspect < 1 ? 79 : 63
    eye.updateProjectionMatrix()
    const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight)
    const dpr = bufferScale(w, h, Math.min(1.6, devicePixelRatio || 1), 2500000)
    renderer.setDrawingBufferSize(w, h, dpr)
    // The full-size canvas stays sharp; only the two blended views and the reflection are cheaper.
    const transition = bufferScale(w, h, dpr * 0.75, 1100000)
    const reflection = bufferScale(w, h, 0.55, 360000)
    for (const pass of passes)
      pass.setSize(Math.max(1, Math.round(w * transition)), Math.max(1, Math.round(h * transition)))
    target.setSize(Math.max(1, Math.round(w * reflection)), Math.max(1, Math.round(h * reflection)))
    reflectedWorld = -1
  }
  resize()
  addEventListener('resize', resize)
  const tau = 2 * Math.PI
  const vec = (...a) => new T.Vector3(...a)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  const box = new T.BoxGeometry()
  const pillar = new T.CylinderGeometry(1, 1, 1, 28)
  const oval = new T.SphereGeometry(1, 10, 7)
  // Leaves are flattened to a few pixels. Keep their volume without full sphere detail.
  const leaf = new T.SphereGeometry(1, 5, 3)
  const stone = 0x938569,
    trim = 0xb9a77d,
    dark = 0x4d4833,
    brass = 0xc39349
  const atlas = new Image()
  atlas.src = materialAtlas
  const maps = []
  function material(col, row, repeatX, repeatY, bumpScale) {
    const tile = document.createElement('canvas')
    tile.width = tile.height = 610
    const tex = new T.CanvasTexture(tile)
    tex.wrapS = tex.wrapT = T.MirroredRepeatWrapping
    tex.repeat.set(repeatX, repeatY)
    tex.anisotropy = 4
    maps.push(() => {
      tile.getContext('2d').drawImage(atlas, col * 627 + 8, row * 627 + 8, 610, 610, 0, 0, 610, 610)
      tex.needsUpdate = true
    })
    return new T.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale, roughness: 0.88 })
  }
  const surface = material(0, 0, 1, 1, 0.065)
  const fluting = material(0, 0, 0.49, 5, 0.018)
  const molding = material(0, 0, 4, 0.21, 0.023)
  const masonry = material(0, 1, 1, 1, 0.115)
  const moss = material(1, 1, 1, 1, 0.09)
  const bark = material(1, 0, 5, 1, 0.16)
  bark.map.rotation = Math.PI / 2
  bark.map.repeat.set(0.85, 5)
  bark.color.set(0x876f52)
  const luminous = new T.MeshBasicMaterial({ side: T.DoubleSide })
  const dummy = new T.Object3D()

  function* build(index) {
    const [sky, fog, density, strength] = [
      [0x071531, 0x597ca3, 0.015, 2],
      [0xffe6af, 0xf6be87, 0.028, 5],
      [0xffcec6, 0xe89c9a, 0.031, 3],
      [0x311814, 0x985732, 0.042, 2.4],
      [0x081d38, 0x17526a, 0.053, 0.62],
      [0xfff4cd, 0xadc2aa, 0.034, 8],
    ][index]
    const scene = new T.Scene()
    scene.background = new T.Color(sky)
    scene.fog = new T.FogExp2(fog, density)
    const batches = new Map()
    const materials = new Map()
    function tinted(color) {
      if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({ color, map: surface.map }))
      return materials.get(color)
    }
    let seed = 92
    function rand() {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }
    const sun = new T.DirectionalLight(0xffedb5, 8)
    sun.position.set(3, 18, -5)
    sun.castShadow = true
    Object.assign(sun.shadow.camera, { left: -21, right: 21, top: 21, bottom: -21, near: 0.1, far: 60 })
    sun.shadow.mapSize.set(1024, 1024)
    sun.shadow.normalBias = 0.026
    sun.shadow.bias = -0.00015
    scene.add(sun, new T.HemisphereLight(0xfff6d9, 0x699e96, 1.08))
    sun.intensity = strength
    if (index === 0) sun.position.set(-7, 12, 8)
    if (index === 4) scene.children[1].intensity = 0.54
    function add(geo, color, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, mat = surface) {
      if (mat === surface) {
        if (geo === oval && color === 0xa2ad54) mat = moss
        if (geo === box && h > 3 && color === stone) mat = masonry
        if (geo === pillar && h > 2) mat = fluting
        if (geo === pillar && h < 0.26) mat = molding
      }
      const key = geo.uuid + mat.uuid
      if (!batches.has(key)) batches.set(key, { geo, mat, items: [] })
      dummy.position.set(x, y, z)
      dummy.scale.set(w, h, d)
      dummy.rotation.set(rx, ry, rz)
      dummy.updateMatrix()
      batches
        .get(key)
        .items.push([
          dummy.matrix.clone(),
          new T.Color(color).multiplyScalar(mat.isMeshBasicMaterial ? 1 : 1.04 + 0.55 * rand()),
        ])
    }
    function tube(points, r, color) {
      const path = new T.CatmullRomCurve3(points.map((p) => vec(...p)))
      const mesh = new T.Mesh(
        new T.TubeGeometry(path, 32, r, 12, false),
        color === 0x413021 || color === 0x473b22
          ? bark
          : tinted(color),
      )
      mesh.castShadow = mesh.receiveShadow = true
      scene.add(mesh)
    }
    const hoops = new Map()
    function hoop(x, y, z, r, thickness, color) {
      const key = r + ':' + thickness
      if (!hoops.has(key)) hoops.set(key, new T.TorusGeometry(r, thickness, 10, 96))
      const geo = hoops.get(key)
      add(geo, color, x, y, z, 1, 1, 1)
    }
    function shaft(x, z, h) {
      for (let j = 0; j < h; j++) add(pillar, stone, x, j + 0.5, z, 0.63, 0.993, 0.63)
      for (let j = 0; j < 8; j++) {
        const a = (j * tau) / 8
        add(pillar, trim, x + 0.63 * Math.cos(a), h / 2, z + 0.63 * Math.sin(a), 0.13, h, 0.13)
      }
      for (const base of [0, h - 1, 4.8]) {
        for (let k = 0; k < 5; k++) {
          const r = [1.05, 0.96, 0.85, 0.82, 0.91][k]
          add(pillar, k === 1 ? brass : stone, x, base + k * 0.19, z, r, 0.185, r)
        }
      }
    }
    function arch(x, y, z, r, height, side = false) {
      for (const sign of [-1, 1]) {
        for (const off of [0, 0.16, 0.29]) {
          const points = []
          for (let j = 0; j <= 12; j++) {
            const a = (j / 12) * 1.22
            const u = (sign * (r + off) * (Math.cos(a) - 0.344)) / 0.656
            points.push([x + (side ? 0 : u), y + ((height + off) * Math.sin(a)) / 0.939, z + (side ? u : 0)])
          }
          tube(points, off === 0 ? 0.19 : 0.115, off === 0.16 ? dark : trim)
        }
      }
    }
    function vine(x, y, z, len) {
      for (let i = 0; i < len; i++) {
        x += rand() * 0.16 - 0.08
        add(
          leaf,
          rand() < 0.5 ? 0x68852c : 0x375321,
          x,
          y - i * 0.105,
          z,
          0.1,
          0.22,
          0.07,
          rand(),
          rand(),
          rand() * 2 - 1,
        )
      }
    }
    function* tree(x, z, sign) {
      const trunk = [
        [x, 0, z],
        [x + 0.48, 2, z],
        [x - 0.2, 4, z],
        [x + 0.6, 6, z],
        [x + sign * 1.6, 8, z],
        [x, 13, z],
      ]
      for (let j = 0; j < 13; j++) {
        yield
        const a = (j * tau) / 13
        const path = trunk.map(([u, y, v], k) => [
          u + Math.sin(a + k * 0.38) * (k ? 0.66 : 1.75),
          y,
          v + Math.cos(a + k * 0.38) * (k ? 0.66 : 1.8),
        ])
        tube(path, 0.24 + rand() * 0.16, 0x413021)
      }
      for (let j = 0; j < 10; j++) {
        yield
        const end = x + sign * (rand() * 5 - 1),
          h = 7 + rand() * 5,
          depth = z + rand() * 6 - 3
        tube(
          [
            [x, 3, z],
            [x + 0.7, 5, z],
            [end, 6 + rand() * 2, depth],
            [end + sign, h, depth],
          ],
          0.14 + rand() * 0.21,
          0x473b22,
        )
        for (let k = 0; k < (index === 5 ? 190 : 90); k++) {
          if ((k & 31) === 0) yield
          const u = end + rand() * 4 - 2,
            v = depth + rand() * 4 - 2
          add(
            leaf,
            [0x45621e, 0x779535, 0x26452b, 0x9ca839][k % 4],
            u,
            h + rand() * 2 - 1,
            v,
            0.35,
            0.045,
            0.18,
            rand() * 3,
            rand() * 3,
            rand() * 3,
          )
        }
        vine(end, h, depth, rand() * 43)
      }
    }
    const updates = []
    const sides = [-1, 1]
    const cone = new T.CylinderGeometry(0.02, 1, 1, 48)
    const globe = new T.SphereGeometry(1, 28, 18)
    const rope = 0x613a22
    const amber = 0xffdb87
    const teal = 0x236e72
    function light(x, y, z, color, intensity, reach) {
      const lamp = new T.PointLight(color, intensity, reach)
      lamp.position.set(x, y, z)
      scene.add(lamp)
      return lamp
    }
    function spark(x, y, z, size, color = amber) {
      add(size < 0.17 ? oval : globe, color, x, y, z, size, size, size, 0, 0, 0, luminous)
    }
    function particles(count, color, size) {
      const xyz = []
      for (let j = 0; j < count; j++) xyz.push(rand() * 42 - 21, rand() * 19 - 1, rand() * 40 - 25)
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
      const points = new T.Points(
        geo,
        new T.PointsMaterial({ color, size, transparent: true, opacity: 0.85 }),
      )
      scene.add(points)
      return points
    }
    const rigidParts = new Map()
    function moving(geo, color, x, y, z, parent = scene) {
      const node = new T.Mesh(geo, tinted(color))
      node.position.set(x, y, z)
      parent.add(node)
      const key = parent.uuid + geo.uuid + node.material.uuid
      if (!rigidParts.has(key)) rigidParts.set(key, [])
      rigidParts.get(key).push(node)
      return node
    }
    function* mountains(snow) {
      const range = new T.PlaneGeometry(134, 70, 200, 94)
      range.rotateX(-Math.PI / 2)
      const pos = range.attributes.position
      const colors = []
      for (let i = 0; i < pos.count; i++) {
        if ((i & 511) === 0) yield
        const x = pos.getX(i),
          z = pos.getZ(i)
        const ridge = Math.sin(x * 0.29 + z * 0.13) + Math.cos(z * 0.39 - x * 0.18)
        const h = 4 + ridge * 3 + Math.sin(x * 0.9 + z * 0.61) + rand() * 1.3
        pos.setY(i, h - 11 * Math.pow(Math.abs(z / 35), 4))
        const color = new T.Color(snow && h > 6 + rand() ? 0xe4eeff : 0x596378)
        colors.push(color.r, color.g, color.b)
      }
      range.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
      range.computeVertexNormals()
      const peaks = new T.Mesh(range, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide }))
      peaks.position.z = -48
      scene.add(peaks)
    }
    function lantern(x, y, z) {
      add(pillar, dark, x, y, z, 0.22, 0.85, 0.22)
      add(pillar, brass, x, y + 0.44, z, 0.32, 0.09, 0.32)
      spark(x, y + 0.69, z, 0.18)
      add(cone, brass, x, y + 1, z, 0.34, 0.31, 0.34)
      for (const dx of [-0.21, 0.21]) add(pillar, brass, x + dx, y + 0.68, z, 0.022, 0.49, 0.022)
    }
    function* observatory() {
      yield* mountains(true)
      const stars = particles(4200, 0xfffcdd, 0.05)
      stars.position.y = 7
      for (let j = 0; j < 20; j++) {
        yield
        const z = 15 - j * 1.25
        for (let k = -3; k <= 3; k++) add(box, 0x697285, k * 1.29, -0.23, z, 1.28, 0.45, 1.24)
        for (const sign of sides) {
          yield
          add(box, brass, sign * 3.1, 0.01, z, 0.06, 0.02, 1.24)
          if (j % 3 === 0) lantern(sign * 3.7, 0.42, z)
        }
      }
      for (const sign of sides) {
        yield
        for (let j = 0; j < 5; j++) {
          yield
          const z = 11 - j * 5
          shaft(sign * 5, z, 8)
          add(cone, 0x39527e, sign * 5, 9, z, 1.2, 2.4, 1.2)
          spark(sign * 5, 10.3, z, 0.17)
          for (let k = 0; k < 12; k++)
            add(cone, 0xa8d8ff, sign * (4.4 + rand()), 7.6, z + rand(), 0.08, rand() * 2, 0.08, Math.PI)
        }
      }
      for (let j = 0; j < 4; j++) {
        yield
        const z = 9 - j * 5
        for (const r of [5.45, 5.67, 6]) hoop(0, 3, z, r, 0.07, brass)
        for (let k = 0; k < 80; k++) {
          yield
          const a = (k * tau) / 80
          add(
            box,
            brass,
            5.72 * Math.cos(a),
            3 + 5.72 * Math.sin(a),
            z,
            k % 5 ? 0.28 : 0.79,
            0.045,
            0.12,
            0,
            0,
            a,
          )
        }
      }
      const veil = new T.PlaneGeometry(100, 16, 128, 24)
      const aurora = new T.Mesh(
        veil,
        new T.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
          uniforms: { clock: { value: 0 }, power: { value: 0 } },
          vertexShader: `varying vec2 v;uniform float clock;
  void main(){v=uv;vec3 p=position;p.y+=sin(p.x*.2+clock)*2.+sin(p.x*.4)*.9;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
          fragmentShader: `varying vec2 v;uniform float clock,power;
  void main(){float a=sin(v.y*3.14159)*pow(1.-v.y,2.);
  gl_FragColor=vec4(mix(vec3(.12,1.,.75),vec3(.62,.27,1.),v.y*1.6),a*power*(1.4+.3*sin(v.x*350.+clock)));}`,
        }),
      )
      aurora.position.set(0, 13, -24)
      scene.add(aurora)
      updates.push((t, p) => {
        aurora.material.uniforms.clock.value = t * 0.43
        aurora.material.uniforms.power.value = 0.18 + p
        sun.color.setRGB(0.38, 0.52 + 0.48 * p, 1)
        stars.rotation.y = t * 0.009
      })
    }
    function* harbor() {
      yield* mountains(false)
      const bridge = new T.Group()
      bridge.position.set(0, 0, 4)
      scene.add(bridge)
      for (let j = 0; j < 22; j++) {
        yield
        const plank = moving(box, 0xac7040, 0, 0, -0.55 * j, bridge)
        plank.scale.set(5, 0.25, 0.535)
      }
      for (const sign of sides) {
        yield
        for (let j = 0; j < 24; j++) {
          yield
          const z = 16 - j * 0.6
          if (z > 4) add(box, 0xbc8854, 0, -0.15, z, 7, 0.3, 0.58)
          if (j % 4 === 0) {
            add(pillar, rope, sign * 3, 0.1, z, 0.23, 3.8, 0.23)
            lantern(sign * 3, 2.3, z)
            tube(
              [
                [sign * 3, 1.5, z],
                [sign * 3, 1.1, z - 1.2],
                [sign * 3, 1.5, z - 2.4],
              ],
              0.045,
              rope,
            )
          }
        }
        for (let j = 0; j < 9; j++) {
          yield
          const x = sign * (6 + rand() * 7),
            z = 10 - j * 3.7,
            h = 3 + rand() * 6
          add(box, stone, x, h / 2 - 2, z, 4, h + 4, 3.6)
          add(cone, 0x713421, x, h + 1.6, z, 3.4, 3.4, 3.4)
          for (let k = 1; k < h; k += 1.6) {
            add(box, rope, x, k - 0.6, z, 4.2, 0.22, 3.8)
            for (const dx of [-1, 0, 1])
              add(box, amber, x + dx, k, z + 1.82, 0.48, 0.77, 0.1, 0, 0, 0, luminous)
          }
        }
        for (let j = 0; j < 3; j++) {
          yield
          const x = sign * (4 + j * 0.65),
            z = 8 - j * 9
          add(pillar, rope, x, 5, z, 0.14, 12, 0.14)
          tube(
            [
              [x, 11, z],
              [x * 0.86, 7, z - 2],
              [x, 1, z - 6],
            ],
            0.037,
            rope,
          )
          for (let k = 0; k < 17; k++)
            add(
              box,
              k % 5 === 0 ? 0xaf3426 : 0xffe6b5,
              x + sign * Math.sin(k * 0.18),
              3 + k * 0.4,
              z,
              0.1,
              0.405,
              3.6 - k * 0.17,
            )
        }
      }
      for (let j = 0; j < 9; j++) add(box, stone, 0, -0.46, -8.6 - j * 1.3, 6, 0.86, 1.29)
      updates.push((t, p) => (bridge.rotation.x = (1 - p) * 0.67))
    }
    function* garden() {
      for (let j = 0; j < 23; j++) {
        yield
        for (let k = -6; k <= 6; k++) add(box, 0xcbb49e, k * 1.4, -0.23, 15 - j * 1.4, 1.39, 0.45, 1.39)
      }
      for (const sign of sides) {
        yield
        for (let j = 0; j < 6; j++) {
          yield
          const z = 12 - j * 5
          shaft(sign * 7, z, 6)
          if (j < 5) arch(sign * 7, 4, z - 2.5, 2.43, 2.9, true)
          for (let k = 0; k < 7; k++) vine(sign * 6.4, 6, z + rand(), rand() * 28)
          if (j % 2 === 0) yield* tree(sign * 8.4, z, sign)
          lantern(sign * 4, 0.43, z)
        }
      }
      const stages = []
      for (const [x, z, r] of [
        [-4, 2, 2.8],
        [3.6, -5, 3.3],
        [0, -14, 4.2],
      ]) {
        const stage = new T.Group()
        scene.add(stage)
        stages.push(stage)
        stage.position.set(x, 0, z)
        add(pillar, rope, x, 0.21, z, r, 0.42, r)
        add(pillar, brass, x, 0.48, z, r, 0.12, r)
        add(pillar, brass, x, 2.6, z, 0.36, 5, 0.36)
        add(cone, 0xb03a43, x, 5.9, z, r + 0.33, 2.7, r + 0.33)
        for (let k = 0; k < 48; k++) {
          yield
          const a = (k * tau) / 48,
            u = Math.cos(a),
            v = Math.sin(a)
          spark(x + r * u, 4.46, z + r * v, 0.067)
          if (k % 3 === 0)
            tube(
              [
                [x, 7.26, z],
                [x + r * u * 0.55, 5.9, z + r * v * 0.55],
                [x + (r + 0.31) * u, 4.56, z + (r + 0.31) * v],
              ],
              0.038,
              brass,
            )
          if (k % 6) continue
          const seat = new T.Group()
          seat.position.set(r * u * 0.76, 0, r * v * 0.76)
          seat.rotation.y = -a
          stage.add(seat)
          moving(pillar, brass, 0, 2.53, 0, seat).scale.set(0.032, 4, 0.032)
          moving(globe, 0xffe7be, 0, 1.5, 0, seat).scale.set(0.31, 0.28, 0.59)
          moving(globe, 0xffefcf, 0, 1.81, 0.42, seat).scale.setScalar(0.23)
          moving(globe, brass, 0, 1.78, 0.65, seat).scale.set(0.12, 0.06, 0.16)
        }
      }
      const petals = particles(1800, 0xffbabe, 0.062)
      updates.push((t, p, dt) => {
        for (const stage of stages) stage.rotation.y += dt * p * 0.8
        petals.rotation.y = t * 0.036
        petals.position.y = Math.cos(t) * p
      })
    }
    function* forge() {
      const rotors = []
      add(box, stone, 0, -3, 0, 27, 1, 50)
      add(box, stone, 0, 7, -24, 28, 22, 1)
      for (let j = 0; j < 30; j++) {
        yield
        const z = 16 - j * 1.1
        add(box, stone, 0, -0.25, z, 6, 0.49, 1.09)
        for (const sign of sides) {
          yield
          add(box, brass, sign * 2.85, 0.02, z, 0.12, 0.1, 1.1)
          if (j % 4 === 0) lantern(sign * 2.6, 0.48, z)
        }
      }
      for (const sign of sides) {
        yield
        for (let j = 0; j < 7; j++) {
          yield
          const z = 13 - j * 5
          shaft(sign * 6, z, 14)
          for (let k = 0; k < 3; k++) {
            const y = k * 5
            add(box, stone, sign * 9, y - 0.42, z, 7, 0.85, 5)
            add(box, stone, sign * 12, y + 2, z, 1, 5, 5)
            if (j < 6) arch(sign * 6, y + 2, z - 2.5, 2.35, 2.3, true)
            for (let n = 0; n < 10; n++) add(pillar, brass, sign * 5.7, y + 0.6, z - n * 0.5, 0.04, 1.4, 0.04)
            add(box, brass, sign * 5.7, y + 1.3, z - 2.5, 0.1, 0.13, 5)
            spark(sign * 8, y + 2, z, 0.33)
          }
        }
      }
      for (let j = 0; j < 45; j++) {
        yield
        add(oval, stone, rand() * 32 - 16, 16 + rand() * 4, rand() * 38 - 21, 5, 4, 6)
        add(oval, stone, rand() * 32 - 16, rand() * 18, -25, 4, 5, 4)
      }
      for (const [x, y, z, r] of [
        [-4, 3, 7, 2.1],
        [4, 6, 2, 3],
        [-4, 7, -4, 3.4],
        [0, 6, -14, 5],
        [4, 2, -12, 1.7],
      ]) {
        add(pillar, dark, x, y, z - 1, r * 0.12, 2.6, r * 0.12, Math.PI / 2)
        add(box, rope, x, 6, z - 2, 0.62, 17, 0.62)
        const gear = new T.Group()
        gear.position.set(x, y, z)
        scene.add(gear)
        rotors.push(gear)
        for (const rad of [r, r * 0.83, r * 0.22])
          moving(new T.TorusGeometry(rad, 0.13, 10, 72), brass, 0, 0, 0, gear)
        for (let k = 0; k < 36; k++) {
          yield
          const a = (k * tau) / 36
          const tooth = moving(box, 0xae6526, r * Math.cos(a), r * Math.sin(a), 0, gear)
          tooth.rotation.z = a
          tooth.scale.set(0.41, r * 0.083, 0.32)
          if (k % 6 === 0) {
            const spoke = moving(box, brass, 0, 0, 0, gear)
            spoke.rotation.z = a
            spoke.scale.set(0.19, r * 1.8, 0.18)
          }
        }
      }
      const sparks = particles(1300, 0xffb23f, 0.037)
      light(0, 1, -9, 0xff630d, 165, 18)
      updates.push((t, p, dt) => {
        rotors.forEach((g, i) => (g.rotation.z += dt * (i % 2 ? 1 : -1) * (0.16 - p * 0.65)))
        sparks.position.y = Math.sin(t * 0.72) * 1.8
      })
    }
    function* grove() {
      for (let j = 0; j < 13; j++) {
        yield
        for (const sign of sides) {
          yield
          const z = 14 - j * 3
          const x = sign * (4 + rand() * 4)
          if (j % 3 === 0) yield* tree(x, z, sign)
          else add(pillar, rope, x, 7, z, 0.6 + rand(), 17, 0.8, 0, 0, 0.13 * sign, bark)
          for (let k = 0; k < 12; k++)
            add(oval, 0xa2ad54, sign * (2 + rand() * 13), rand() - 0.6, z + rand(), 2, 1.3, 2)
        }
      }
      add(box, 0x829e65, 0, -0.53, 0, 50, 1, 60, 0, 0, 0, moss)
      const caps = new T.MeshStandardMaterial({
        color: 0x8ddafd, map: surface.map, bumpMap: surface.map, bumpScale: 0.023,
        emissive: 0x006a95, emissiveMap: surface.map, roughness: 0.42
      })
      for (let j = 0; j < 20; j++) {
        yield
        const x = Math.sin(j * 9) * 13
        add(pillar, rope, x, 9, -24 - j * 0.6, 1, 21, 1, 0, 0, Math.sin(j) * 0.2, bark)
      }
      const hat = new T.SphereGeometry(1, 24, 12, 0, tau, 0, Math.PI / 2)
      for (let j = 0; j < 140; j++) {
        yield
        const x = (j % 2 ? 1 : -1) * (2.2 + rand() * 7),
          z = rand() * 32 - 18,
          h = 0.6 + rand() ** 4 * 4
        add(pillar, 0xe3cbae, x, h * 0.5, z, h * 0.09, h, h * 0.09)
        add(hat, j % 3 ? 0x42c8e3 : 0xff8a9f, x, h, z, h * 0.54, h * 0.42, h * 0.54, 0, 0, 0, caps)
        add(pillar, 0xffefdd, x, h - 0.02, z, h * 0.53, 0.04, h * 0.53)
        for (let k = 0; k < 9; k++) {
          yield
          const a = (k * tau) / 9
          spark(x + Math.sin(a) * h * 0.42, h * 1.26, z + Math.cos(a) * h * 0.42, h * 0.034)
        }
      }
      for (let j = 0; j < 48; j++)
        add(oval, 0x797265, Math.sin(j * 0.24) + rand() - 0.5, 0.01, 16 - j * 0.7, 1.1, 0.16, 0.51)
      const flies = particles(1800, 0xffff99, 0.032)
      flies.material.fog = false
      const glow = light(0, 3, 1, 0x3eede2, 30, 18)
      updates.push((t, p) => {
        glow.intensity = 25 + p * 165
        caps.emissiveIntensity = 0.45 + p * 1.75
        caps.color.setRGB(0.35 + p, 0.6 + p * 0.45, 0.68 + p * 0.36)
        flies.rotation.y = t * 0.11
        flies.position.y = -6 + 6 * p + Math.sin(t)
        flies.material.size = 0.018 + p * 0.085
      })
    }
    function* cathedral() {
      for (let j = 0; j < 6; j++) {
        yield
        const z = 14 - j * 5.2
        for (const sign of [-1, 1]) {
          yield
          const x = sign * 5.5
          shaft(x, z, 9)
          if (j < 5) arch(x, 7, z - 2.6, 2.4, 3.8, true)
          for (let k = 0; k < 8; k++) vine(x + rand() - 0.5, 8.5, z + 0.75, rand() * 37)
          for (let k = 0; k < 3; k++) {
            add(box, stone, sign * 10, 1.75 + k * 4, z, 1, 3.98, 5.2)
            add(box, trim, sign * 9.5, 2 + k * 4, z, 0.5, 0.21, 5.2)
          }
          for (let k = 0; k < 7; k++) {
            const xx = x + sign * rand() * 4
            add(oval, 0x384a25, xx, 10 + rand() * 2, z + rand(), 1.7, 1.1, 2.3)
          }
        }
        arch(0, 8, z, 5.5, 7)
      }
      // Traceried rose and lancets built from nested stone rings, ribs and glass.
      const rear = -12.5
      // Individual voussoirs enclose the rose above the lancets.
      for (let i = 0; i < 96; i++) {
        yield
        const a = (tau * (i + 0.5)) / 96
        const reach = Math.min(5.1 / Math.abs(Math.cos(a)), 4.1 / Math.abs(Math.sin(a)))
        const mid = (reach + 3.82) / 2
        add(
          box,
          stone,
          Math.cos(a) * mid,
          11.3 + Math.sin(a) * mid,
          -12.56,
          reach - 3.82,
          0.076 * reach,
          0.76,
          0,
          0,
          a,
        )
      }
      for (let j = 0; j < 20; j++) {
        yield
        const z = 13 - j * 1.35
        for (const sign of [-1, 1]) {
          yield
          add(box, stone, sign * 7.8, 10, z, 5.3, 0.46, 1.34)
          for (let i = 0; i < 4; i++) {
            add(box, stone, sign * 9.3, 0.85 + i * 2.35, z, 0.51, 2.32, 1.28, 0, 0, 0, masonry)
          }
        }
      }
      for (const sign of [-1, 1]) add(box, stone, sign * 9, 8, rear, 8, 17, 1)
      add(box, stone, 0, 1.45, rear, 10, 3, 0.8)
      add(box, stone, 0, 7.3, rear, 11, 0.52, 0.9)
      const glass = [0xffe5a0, 0xfffcde, 0x83dbc7, 0xfcb968, 0xfff7ce]
      const disk = new T.CircleGeometry(1, 80)
      add(disk, 0xffedb5, 0, 11.3, rear, 3.81, 3.81, 1, 0, 0, 0, luminous)
      for (const radius of [3.9, 3.61, 3.32, 2.42, 1.17, 0.58]) hoop(0, 11.3, -12, radius, 0.1, dark)
      for (let k = 0; k < 16; k++) {
        yield
        const a = (k * tau) / 16
        const x = Math.sin(a),
          y = Math.cos(a)
        add(oval, glass[k % 5], x * 1.73, 11.3 + y * 1.73, -12.24, 0.29, 1.13, 0.08, 0, 0, -a, luminous)
        add(box, dark, x * 2, 11.3 + y * 2, -12, 0.086, 3.48, 0.14, 0, 0, -a)
        hoop(x * 2.9, 11.3 + y * 2.9, -12, 0.49, 0.063, dark)
      }
      for (let j = -2; j <= 2; j++) {
        yield
        const x = j * 2
        add(box, glass[j + 2], x, 5, rear, 1.94, 4, 0.1, 0, 0, 0, luminous)
        arch(x, 5.45, -12, 0.86, 1.38)
        for (const dx of [-0.94, 0, 0.94]) add(pillar, dark, x + dx, 5, -12, 0.085, 4, 0.085)
        for (let k = 0; k < 6; k++) add(box, dark, x, 3.28 + k * 0.61, -12, 1.93, 0.038, 0.12)
      }
      for (let j = 0; j < 13; j++) {
        yield
        const z = -2 - j * 0.68
        for (let k = -4; k <= 4; k++) {
          yield
          add(box, stone, k * 1.19, 0.17 * j - 0.12, z, 1.18, 0.36, 0.67)
          add(box, trim, k * 1.19, 0.17 * j + 0.07, z + 0.29, 1.18, 0.055, 0.12)
        }
      }
      add(box, stone, 0, 1, -11, 11, 2.27, 3)
      for (const sign of [-1, 1]) {
        yield
        for (let j = 0; j < 26; j++) {
          yield
          const z = j * 0.89 - 5
          for (let k = 0; k < 5; k++) {
            const x = sign * (3.25 + k * 1.13 + Math.sin(j * 0.5) * 0.49)
            add(box, stone, x, 0.03 + rand() * 0.13, z, 1.12, 0.5, 0.87)
            if (rand() < 0.45) {
              add(oval, 0xa2ad54, x, 0.3, z, 0.72, 0.26, 0.61)
              for (let n = 0; n < 28; n++)
                add(
                  leaf,
                  0x82a643,
                  x + rand() - 0.5,
                  0.49,
                  z + rand() - 0.5,
                  0.022,
                  rand() * 0.32,
                  0.019,
                  rand() - 0.5,
                  0,
                  rand() * 1.8 - 0.9,
                )
            }
          }
        }
      }
      yield* tree(-4.4, 6, 1)
      yield* tree(6, -3, 1)
      yield* tree(6, 12, 1)
      const fire = new T.MeshBasicMaterial({ color: 0xfff8ca })
      for (const sign of [-1, 1]) {
        yield
        for (let j = 0; j < 6; j++) {
          yield
          const x = sign * 3.43,
            z = -9 + j * 4
          if (sign === -1 && j === 4) continue
          const y = Math.max(0.56, (-z - 1) * 0.25)
          add(pillar, dark, x, y / 2 + 0.24, z, 0.34, y + 0.5, 0.34)
          add(pillar, trim, x, y + 0.55, z, 0.46, 0.15, 0.46)
          for (const height of [0.68, 1.18]) {
            add(pillar, brass, x, y + height, z, 0.22, 0.055, 0.22)
          }
          for (const dx of [-0.16, 0.16]) add(pillar, dark, x + dx, y + 0.93, z, 0.019, 0.54, 0.019)
          add(oval, dark, x, y + 1.24, z, 0.24, 0.1, 0.24)
          add(oval, 0xffdc82, x, y + 0.87, z, 0.051, 0.165, 0.051, 0, 0, 0, fire)
          if (j === 1) {
            const lamp = new T.PointLight(0xff982d, 8, 5)
            lamp.position.set(x, y + 1, z)
            scene.add(lamp)
          }
        }
      }
      // Translucent shafts of light terminate above the water.
      const beamGeometry = new T.PlaneGeometry(1, 1)
      for (let i = 0; i < 18; i++) {
        yield
        const beam = new T.Mesh(
          beamGeometry,
          new T.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            blending: T.AdditiveBlending,
            vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
            fragmentShader: `varying vec2 v;void main(){
   float f=pow(max(0.,sin(v.x*3.14159)),2.)*sin(v.y*3.14159);
   gl_FragColor=vec4(1.,.89,.52,.057*f);
  }`,
          }),
        )
        beam.scale.set(0.2 + rand() * 2.2, 17, 1)
        beam.position.set(1 + rand() * 5 - 2.5, 6, rand() * 8 - 5)
        beam.rotation.z = -0.49
        scene.add(beam)
      }
      const shine = new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec2 v;void main(){
  float glow=pow(max(0.,1.-length(v-.5)*2.),4.);
  gl_FragColor=vec4(1.,.53,.1,glow*.92);
 }`,
      })
      for (const x of [-3.43, 3.43]) {
        yield
        for (let j = 0; j < 6; j++) {
          yield
          const z = -9 + j * 4
          if (x < 0 && j === 4) continue
          const glow = new T.Mesh(beamGeometry, shine)
          glow.scale.set(2.6, 2.6, 1)
          glow.position.set(x, Math.max(0.56, (-z - 1) * 0.25) + 0.92, z + 0.15)
          scene.add(glow)
        }
      }
      for (let j = 0; j < 90; j++) {
        yield
        const z = rand() * 15 - 4
        const x = (j % 2 ? 1 : -1) * (2.95 + rand() * 0.54)
        for (let k = 0; k < 12; k++) {
          yield
          const a = (k * tau) / 12
          const length = 0.13 + rand() * 0.32
          add(
            leaf,
            0x709734,
            x + Math.sin(a) * length,
            0.45 + rand() * 0.24,
            z + Math.cos(a) * length,
            0.05,
            length,
            0.02,
            0.65 + rand() * 0.52,
            a,
            0,
          )
        }
      }
      const dust = new T.BufferGeometry()
      const positions = []
      for (let j = 0; j < 1100; j++) positions.push(rand() * 16 - 8, rand() * 13, rand() * 26 - 12)
      dust.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
      const motes = new T.Points(
        dust,
        new T.PointsMaterial({ color: 0xffeb9a, size: 0.009, transparent: true, opacity: 0.73 }),
      )
      scene.add(motes)

      updates.push((t) => (motes.position.y = Math.sin(t * 0.38) * 0.43))
    }
    const builders = [observatory, harbor, garden, forge, grove, cathedral]
    yield* builders[index]()
    // The gears and bridge animate their parent groups, never individual teeth or planks.
    for (const nodes of rigidParts.values()) {
      if (nodes.length < 2) continue
      yield
      const { geometry, material, parent } = nodes[0]
      const mesh = new T.InstancedMesh(geometry, material, nodes.length)
      nodes.forEach((node, i) => {
        node.updateMatrix()
        mesh.setMatrixAt(i, node.matrix)
        parent.remove(node)
      })
      parent.add(mesh)
    }
    for (const { geo, mat, items } of batches.values()) {
      const mesh = new T.InstancedMesh(geo, mat, items.length)
      for (let i = 0; i < items.length; i++) {
        if ((i & 511) === 0) yield
        const [matrix, color] = items[i]
        mesh.setMatrixAt(i, matrix)
        mesh.setColorAt(i, color)
      }
      mesh.castShadow = mesh.receiveShadow = !mat.isMeshBasicMaterial
      scene.add(mesh)
    }

    let water
    if (index === 1 || index === 5) {
      water = new T.Mesh(
        new T.PlaneGeometry(60, 70),
        new T.ShaderMaterial({
          uniforms: {
            bottomMap: { value: moss.map },
            reflection: { value: target.texture },
            time: { value: 0 },
          },
          vertexShader: `
 varying vec4 clip;
 varying vec3 pos;
 void main(){
  pos=(modelMatrix*vec4(position,1.)).xyz;
  clip=projectionMatrix*viewMatrix*vec4(pos,1.);
  gl_Position=clip;
 }`,
          fragmentShader: `
 uniform sampler2D bottomMap;
 uniform sampler2D reflection;
 uniform float time;
 varying vec4 clip;
 varying vec3 pos;
 void main(){
  vec2 uv=clip.xy/clip.w*.5+.5;
  vec2 q=pos.xz;
  float t=time*.52;
  vec2 slope=texture2D(bottomMap,q*.057+vec2(.01*t,.03*t)).rg-.34;
  float n=sin(q.x*4.+q.y*10.+t)+sin(q.y*22.-t*1.3+sin(q.x*6.))+sin(q.y*52.+t*2.+q.x*3.)*.45;
  vec2 waves=vec2(.001,.004)*n+slope*vec2(.008,.025);
  vec3 reflected=texture2D(reflection,vec2(uv.x,1.-uv.y)+waves).rgb;
  float depth=normalize(cameraPosition-pos).y;
  vec3 floorColor=texture2D(bottomMap,q*.21+waves).rgb;
  vec3 tint=vec3(.013,.083,.086)+floorColor.g*vec3(.085,.56,.35);
  float caustic=abs(sin(q.x*5.+sin(q.y*5.+t)+slope.x)+cos(q.y*6.-t+sin(q.x*3.)));
  tint+=vec3(.21,.41,.25)*exp(-caustic*13.)*.55;
  gl_FragColor=vec4(mix(reflected*vec3(.79,.98,.89),tint,smoothstep(.04,.66,depth)*.91),1.);
  #include <colorspace_fragment>
 }`,
        }),
      )
      water.rotation.x = -Math.PI / 2
      scene.add(water)
    }

    function render(t, dt, progress, mouse, output) {
      const power = T.MathUtils.smoothstep(progress, 0.06, 0.62)
      const distance = progress
      for (const update of updates) update(t, power, dt)
      const [x, y, z, focus, sway] = [
        [0, 2.8, 14, 5, 1.4],
        [0.2, 3.8, 14, 2.3, 0.7],
        [0.3, 2.7, 14, 2.3, 1.1],
        [-0.35, 3.2, 14, 5.4, 0.8],
        [0.1, 1.86, 14, 1.52, 1.1],
        [0.56, 2.1, 14, 5, 0.65],
      ][index]
      const retreat = index === 0 || index === 3
      const look = vec(0, focus - distance * 1.5, -24)
      eye.position.set(
        x + mouse * 1.6 + sway * Math.sin(distance * 5),
        y + distance * (retreat ? 5 : -0.75),
        z + distance * (retreat ? 12 : index === 1 ? -24 : -13) + Math.cos(t * 0.17) * 0.45,
      )
      eye.lookAt(look)
      if (water) {
        water.position.y = index === 1 ? -1 : power * 1.35
        water.material.uniforms.time.value = t
        // Water ripples still animate every frame; the reflected world refreshes at most 30 Hz.
        if (reflectedWorld !== index || t - reflectedAt >= 1 / 30 - 0.001) {
          reflectedWorld = index
          reflectedAt = t
          mirror.copy(eye)
          mirror.position.y = 2 * water.position.y - eye.position.y
          mirror.lookAt(look.x, 2 * water.position.y - look.y, look.z)
          water.visible = false
          renderer.setRenderTarget(target)
          renderer.render(scene, mirror)
          water.visible = true
          renderer.setRenderTarget(null)
        }
      }
      renderer.setRenderTarget(output)
      renderer.render(scene, eye)
      renderer.setRenderTarget(null)
    }
    return render
  }
  let mouse = 0,
    last = 0,
    position = 0
  const worlds = [], builders = [], needsShadow = []
  // Never construct a whole world inside the first frame that needs it.
  // Resume just one generator per frame; a jump prioritizes its destination.
  function prepare(index) {
    if (index < 0 || index >= sceneCount || worlds[index]) return
    const job = builders[index] || (builders[index] = build(index))
    const until = performance.now() + 4
    do {
      const step = job.next()
      if (step.done) {
        worlds[index] = step.value
        builders[index] = null
        needsShadow[index] = true
        break
      }
    } while (performance.now() < until)
  }
  canvas.onpointermove = (e) => (mouse = e.clientX / innerWidth - 0.5)
  const composite = new T.Scene()
  const screen = new T.Camera()
  const blend = new T.ShaderMaterial({
    uniforms:{before:{value:passes[0].texture},after:{value:passes[1].texture},amount:{value:0},forward:{value:1},aspect:{value:1}},
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 v;uniform sampler2D before,after;uniform float amount,forward,aspect;
      void main(){
       float radius=length((v-vec2(.5,.52))*vec2(aspect,1.))/length(vec2(aspect,.99));
       float mask=mix(amount,1.-smoothstep(amount*.86-.26,amount*.86,radius),forward);
       gl_FragColor=mix(texture2D(before,v),texture2D(after,v),mask);
       #include <colorspace_fragment>
      }`
  })
  composite.add(new T.Mesh(new T.PlaneGeometry(2,2),blend))
  function drawWorld(index,time,dt,progress,output){
    if (needsShadow[index]) {
      renderer.shadowMap.needsUpdate = true
      needsShadow[index] = false
    }
    worlds[index](time,dt,progress,mouse,output)
  }
  function frame(ms){
    requestAnimationFrame(frame)
    const dt=Math.min(.18,(ms-last)/1000)
    last=ms
    if (document.hidden) return
    if (!scrollY) { position = 0; prepare(0); return }
    const goal=T.MathUtils.clamp((scrollY/innerHeight-1)/2.5,0,sceneCount)
    position+=(goal-position)*(1-Math.exp(-dt*9))
    const index=Math.min(sceneCount-1,Math.floor(position))
    const progress=position-index
    const amount=index===sceneCount-1?0:T.MathUtils.smoothstep(progress,.65,1)
    if (!worlds[index]) prepare(index)
    else if (amount > 0 && !worlds[index + 1]) prepare(index + 1)
    else prepare(index + (goal < position ? -1 : 1))
    if (!worlds[index]) return
    const canBlend = amount > 0 && !!worlds[index + 1]
    visit(canBlend && amount > .5 ? index + 1 : index)
    if (!canBlend) {
      drawWorld(index,ms*.001,dt,progress,null)
      return
    }
    drawWorld(index,ms*.001,dt,progress,passes[0])
    drawWorld(index+1,ms*.001,dt,(amount-1)*.18,passes[1])
    blend.uniforms.amount.value=amount
    blend.uniforms.forward.value=index===0||index===3?0:1
    blend.uniforms.aspect.value=canvas.width/canvas.height
    renderer.render(composite,screen)
  }
  atlas.decode().then(() => {
    for (const update of maps) update()
    requestAnimationFrame(frame)
  })
}
