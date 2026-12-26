/* ============================================================
   NHÂN VẬT 3D STUDIO V2 — Phucsisme & ViHạnh (Three.js r149)
   Phong cách Nendoroid / Pop Mart (Dimoo × Pixar Vinyl 3D):
   - Ánh sáng HDRI Softbox Studio thực (PMREMGenerator) + Đổ bóng mềm
   - Vật liệu MeshPhysicalMaterial (clearcoat bóng tóc/mắt, sheen vải nhung/len)
   - Khuôn đầu Mochi 3D điêu khắc má phính + mũi 3D liền khối
   - Khuôn mặt Anime/Chibi vẽ vector 1024×1024 đa lớp (4 biểu cảm mượt)
   - Tóc điêu khắc dạng dải phẳng ôm sọ (Twist-Free Ribbon Locks)
   - Váy xếp ly liền khối (Lofted Pleats) & áo Hoodie Varsity may đo
   ============================================================ */
(function () {
  "use strict";
  if (!window.THREE) {
    console.warn("Không tải được Three.js — dùng giao diện dự phòng.");
    return;
  }
  const T = THREE;
  if (T.ColorManagement) T.ColorManagement.legacyMode = false;

  const canvas = document.getElementById("chars");
  if (!canvas) return;

  let renderer;
  try {
    renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
  } catch (e) {
    console.warn("WebGL không khả dụng", e);
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  document.body.classList.add("has3d");

  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);

  /* ============================================================
     1. STUDIO HDRI ENVIRONMENT MAP (PMREM Softbox)
     ============================================================ */
  let studioEnv = null;
  (function buildStudioEnv() {
    try {
      const pmrem = new T.PMREMGenerator(renderer);
      const es = new T.Scene();
      es.background = new T.Color(0x281c3d);

      const panel = (color, w, h, pos, look) => {
        const m = new T.Mesh(
          new T.PlaneGeometry(w, h),
          new T.MeshBasicMaterial({ color, side: T.DoubleSide })
        );
        m.position.set(pos[0], pos[1], pos[2]);
        m.lookAt(look[0], look[1], look[2]);
        es.add(m);
      };
      // Softbox chính ấm áp phía trên-trước
      panel(0xffffff, 12, 10, [2, 8, 8], [0, 0, 0]);
      // Softbox phụ xanh băng dịu bên phải
      panel(0xd2e4ff, 10, 8, [9, 3, 3], [0, 0, 0]);
      // Softbox rim hồng đào điện ảnh phía sau-trái
      panel(0xff9ec8, 11, 9, [-8, 5, -6], [0, 0, 0]);
      // Phản quang sàn ấm
      panel(0x6b4c6e, 16, 16, [0, -7, 0], [0, 0, 0]);

      studioEnv = pmrem.fromScene(es, 0.045).texture;
      pmrem.dispose();
    } catch (e) {
      console.warn("PMREM fallback", e);
    }
  })();

  /* ============================================================
     2. VẬT LIỆU VINYL / SATIN / KNIT (MeshPhysicalMaterial)
     ============================================================ */
  const matCache = {};
  const phys = (key, opts) =>
    matCache[key] || (matCache[key] = new T.MeshPhysicalMaterial(opts));

  const MSkin = (c) =>
    phys("sk_" + c, {
      color: c,
      roughness: 0.5,
      metalness: 0.0,
      clearcoat: 0.1,
      clearcoatRoughness: 0.6,
      sheen: 0.35,
      sheenRoughness: 0.65,
      sheenColor: new T.Color(0xff9eb5),
      envMapIntensity: 0.75,
    });

  const MHair = (c, sheenHex) =>
    phys(`hr_${c}_${sheenHex}`, {
      color: c,
      roughness: 0.34,
      metalness: 0.03,
      clearcoat: 0.52,
      clearcoatRoughness: 0.26,
      sheen: 0.48,
      sheenRoughness: 0.38,
      sheenColor: new T.Color(sheenHex || 0xffb8d0),
      envMapIntensity: 0.95,
    });

  const MCloth = (c, rough = 0.76, sheenHex = 0xfff0f8) =>
    phys(`cl_${c}_${rough}`, {
      color: c,
      roughness: rough,
      metalness: 0.01,
      sheen: 0.55,
      sheenRoughness: 0.55,
      sheenColor: new T.Color(sheenHex),
      envMapIntensity: 0.7,
    });

  const MGloss = (c) =>
    phys("gl_" + c, {
      color: c,
      roughness: 0.14,
      metalness: 0.05,
      clearcoat: 0.88,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.1,
    });

  const MB = (c) =>
    matCache["mb_" + c] ||
    (matCache["mb_" + c] = new T.MeshBasicMaterial({ color: c }));

  /* ============================================================
     3. HÌNH KHỐI ĐIÊU KHẮC 3D (Mochi Head, Ribbon Hair, Pleats)
     ============================================================ */
  const GC = {};
  const geo = (k, f) => GC[k] || (GC[k] = f());
  const SPH = () => geo("sph", () => new T.SphereGeometry(1, 32, 24));
  const CAP = (r, l) =>
    geo(`cap_${r}_${l}`, () => new T.CapsuleGeometry(r, l, 10, 20));
  const CYL = (a, b, h, open) =>
    geo(
      `cyl_${a}_${b}_${h}_${!!open}`,
      () => new T.CylinderGeometry(a, b, h, 32, 1, !!open)
    );
  const CONE = (r, h) =>
    geo(`cone_${r}_${h}`, () => new T.ConeGeometry(r, h, 24));
  const TOR = (r, t, arc = Math.PI * 2) =>
    geo(
      `tor_${r}_${t}_${arc.toFixed(3)}`,
      () => new T.TorusGeometry(r, t, 14, 36, arc)
    );
  const BOX = (x, y, z) =>
    geo(`box_${x}_${y}_${z}`, () => new T.BoxGeometry(x, y, z));
  const DISC = (r, seg = 28) =>
    geo(`disc_${r}_${seg}`, () => new T.CircleGeometry(r, seg));

  const UV_SCALE = 0.88;

  // Khuôn đầu Chibi Mochi (má phính Nendoroid + cằm thon mềm + mũi nhỏ 3D liền khối + UV phẳng không đường nối)
  function mochiHeadGeo() {
    return geo("mochi_head", () => {
      const g = new T.SphereGeometry(1, 64, 48);
      const pos = g.attributes.position;
      const uv = g.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        const x0 = pos.getX(i),
          y0 = pos.getY(i),
          z0 = pos.getZ(i);

        let sx = 0.472,
          sy = 0.456,
          sz = 0.465;

        // Má phính mochi cân đối chuẩn tỉ lệ vàng Nendoroid / Pop Mart (1.08 : 1)
        const cheekY = Math.exp(-((y0 + 0.24) ** 2) / 0.1);
        const frontMask = Math.max(0, Math.min(1, (z0 + 0.35) / 0.9));
        sx += 0.026 * cheekY * (0.45 + 0.55 * frontMask);
        sz += 0.022 * cheekY * frontMask;

        // Cằm thuôn tròn thanh thoát
        if (y0 < -0.45) {
          const t = (-y0 - 0.45) / 0.55;
          sx *= 1 - 0.095 * t * t;
          sz *= 1 - 0.055 * t * t;
        }

        let x = x0 * sx,
          y = y0 * sy,
          z = z0 * sz;

        // Đẩy nhẹ vùng cằm/má hướng ra trước tạo nét bầu bĩnh
        if (y0 < 0 && z0 > 0) {
          z += 0.014 * Math.exp(-((y0 + 0.42) ** 2) / 0.14) * z0;
        }

        // Sống mũi nhỏ xinh liền khối trên bề mặt lưới (không lộ khớp nối)
        if (z0 > 0.4) {
          const nd2 = (x0 / 0.075) ** 2 + ((y0 + 0.25) / 0.068) ** 2;
          if (nd2 < 4.5) {
            z += 0.022 * Math.exp(-nd2 * 1.15);
          }
        }

        pos.setXYZ(i, x, y, z);

        // Ánh xạ UV liên tục C1: mặt trước chiếu phẳng 1:1 không méo, mặt sau gập mượt ra viền màu da
        let u, v;
        if (z >= 0) {
          u = 0.5 + x * UV_SCALE;
          v = 0.5 + y * UV_SCALE;
        } else {
          const rXY = Math.hypot(x, y) || 1e-5;
          const back = Math.min(1, -z / 0.47);
          const rMap = rXY + (0.535 - rXY) * back;
          u = 0.5 + (x / rXY) * rMap * UV_SCALE;
          v = 0.5 + (y / rXY) * rMap * UV_SCALE;
        }
        uv.setXY(i, u, v);
      }
      g.computeVertexNormals();
      return g;
    });
  }

  // Lọn tóc điêu khắc dạng bản dẹt có sống gờ Anime, luôn ôm sát sọ không bị xoắn (Twist-Free Ribbon Blade)
  function ribbonLockGeo(key, pts, width, thick, ridge = 0.28, tubSegs = 22, radSegs = 14) {
    return geo("rib_" + key, () => {
      const curve = new T.CatmullRomCurve3(
        pts.map((p) => new T.Vector3(p[0], p[1], p[2]))
      );
      const verts = [];
      const uvs = [];
      const indices = [];
      const center = new T.Vector3(0, 0.05, -0.02);
      let prevSide = new T.Vector3(1, 0, 0);

      for (let i = 0; i <= tubSegs; i++) {
        const u = i / tubSegs;
        const P = curve.getPointAt(u);
        const Tg = curve.getTangentAt(u).normalize();
        const R = new T.Vector3().subVectors(P, center);
        if (R.lengthSq() < 1e-5) R.set(0, 0, 1);
        R.normalize();

        let Side = new T.Vector3().crossVectors(R, Tg);
        if (Side.lengthSq() < 1e-5) Side.copy(prevSide);
        else Side.normalize();
        if (i > 0 && Side.dot(prevSide) < 0) Side.negate();
        prevSide.copy(Side);

        const Out = new T.Vector3().crossVectors(Tg, Side).normalize();

        // Biên dạng thuôn mềm mại kiểu lọn tóc Figure cao cấp (không nhọn hoắt như gai)
        let prof;
        if (i === 0) prof = 0.2;
        else if (i === tubSegs) prof = 0.004;
        else if (u < 0.3) prof = 0.45 + 0.55 * Math.sin((u / 0.3) * Math.PI * 0.5);
        else prof = Math.pow(Math.cos(((u - 0.3) / 0.7) * Math.PI * 0.5), 0.62);

        const w = width * prof;
        const th = thick * (0.3 + 0.7 * prof);

        for (let j = 0; j <= radSegs; j++) {
          const a = (j / radSegs) * Math.PI * 2;
          const cs = Math.cos(a);
          const sn = Math.sin(a);
          // Mặt ngoài có sống gờ nhẹ kiểu tóc figure Nendoroid, mặt trong ôm khum theo đầu
          const ridgeBoost = sn > 0 ? ridge * th * Math.pow(1 - Math.abs(cs), 1.4) : 0;
          const cup = -0.16 * w * cs * cs;
          const lx = cs * w;
          const ly = sn * th + ridgeBoost + cup;

          verts.push(
            P.x + Side.x * lx + Out.x * ly,
            P.y + Side.y * lx + Out.y * ly,
            P.z + Side.z * lx + Out.z * ly
          );
          uvs.push(j / radSegs, u);
        }
      }

      const ring = radSegs + 1;
      for (let i = 0; i < tubSegs; i++) {
        for (let j = 0; j < radSegs; j++) {
          const a = i * ring + j;
          const b = a + 1;
          const c = (i + 1) * ring + j + 1;
          const d = (i + 1) * ring + j;
          indices.push(a, b, d, b, c, d);
        }
      }

      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
      g.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
      g.setIndex(indices);
      g.computeVertexNormals();
      return g;
    });
  }

  // Tiện ích xoay tròn Lathe mượt mà, mối nối UV giấu ra phía sau (-Z)
  function latheGeo(key, pts2d, segs = 48) {
    return geo("lat_" + key, () => {
      const sp = new T.SplineCurve(pts2d.map((p) => new T.Vector2(p[0], p[1])));
      const g = new T.LatheGeometry(sp.getPoints(26), segs);
      g.rotateY(Math.PI);
      g.computeVertexNormals();
      return g;
    });
  }

  // Đầm xếp ly liền khối A-line cho ViHạnh (không dùng viên nang ghép rời)
  function pleatedDressGeo() {
    return geo("pleat_dress", () => {
      const sp = new T.SplineCurve([
        new T.Vector2(0.01, 0.36),
        new T.Vector2(0.41, 0.37),
        new T.Vector2(0.36, 0.54),
        new T.Vector2(0.24, 0.72),
        new T.Vector2(0.215, 0.86),
        new T.Vector2(0.185, 0.99),
        new T.Vector2(0.08, 1.03),
      ]);
      const g = new T.LatheGeometry(sp.getPoints(32), 72);
      g.rotateY(Math.PI);
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i),
          y = pos.getY(i),
          z = pos.getZ(i);
        const r = Math.hypot(x, z);
        if (r > 0.03 && y < 0.74) {
          const mask = Math.max(0, Math.min(1, (0.74 - y) / 0.32));
          const ang = Math.atan2(z, x);
          // Nếp xếp ly hộp mềm mại
          const pleat = 1 + 0.052 * Math.cos(ang * 14) * mask;
          pos.setX(i, x * pleat);
          pos.setZ(i, z * pleat * 0.96);
        } else {
          pos.setZ(i, z * 0.92); // Thân trên hơi dẹt tự nhiên theo lồng ngực
        }
      }
      g.computeVertexNormals();
      return g;
    });
  }

  // Áo Hoodie Varsity phom rộng đáng yêu cho Phucsisme
  function hoodieTorsoGeo() {
    return geo("hoodie_torso", () => {
      const g = latheGeo(
        "hoodie_raw",
        [
          [0.01, 0.46],
          [0.265, 0.47],
          [0.295, 0.54],
          [0.285, 0.74],
          [0.245, 0.92],
          [0.165, 1.02],
          [0.075, 1.04],
        ],
        56
      ).clone();
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        pos.setZ(i, pos.getZ(i) * 0.88);
      }
      g.computeVertexNormals();
      return g;
    });
  }

  // Giày chibi đế bằng bo tròn (Mary-Jane & Sneaker)
  function cuteShoeGeo() {
    return geo("cute_shoe", () => {
      const g = new T.SphereGeometry(1, 28, 20);
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i) * 0.115;
        let y = pos.getY(i) * 0.088;
        let z = pos.getZ(i) * 0.165;
        if (y < 0) y *= 0.32; // Đế giày phẳng vững chãi
        else if (z > 0) y *= 1 - 0.15 * (z / 0.165); // Mũi giày bầu tròn xinh
        pos.setXYZ(i, x, y, z);
      }
      g.computeVertexNormals();
      return g;
    });
  }

  /* ============================================================
     4. HỌA SĨ KHUÔN MẶT ANIME / POP MART 1024×1024 (4 Biểu cảm)
     ============================================================ */
  const faceBank = {};

  function worldToPx(x, y, S) {
    return [S * (0.5 + x * UV_SCALE), S * (0.5 - y * UV_SCALE)];
  }

  function drawAnimeEye(g, cx, cy, w, h, side, girl, mode) {
    g.save();
    g.translate(cx, cy);

    if (mode === "blink") {
      // Mắt nhắm dịu dàng
      g.strokeStyle = "#26121f";
      g.lineWidth = w * 0.09;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(-w * 0.46, -h * 0.02);
      g.quadraticCurveTo(0, h * 0.24, w * 0.46, -h * 0.04);
      g.stroke();
      if (girl) {
        g.lineWidth = w * 0.065;
        g.beginPath();
        g.moveTo(side * w * 0.42, 0);
        g.lineTo(side * w * 0.56, h * 0.12);
        g.stroke();
      }
      g.restore();
      return;
    }

    if (mode === "happy") {
      // Mắt cười hạnh phúc cong vút (^ ^) chuẩn Nendoroid
      g.strokeStyle = "#26121f";
      g.lineWidth = w * 0.105;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(-w * 0.45, h * 0.12);
      g.quadraticCurveTo(0, -h * 0.36, w * 0.45, h * 0.12);
      g.stroke();

      g.strokeStyle = "rgba(180, 70, 105, 0.35)";
      g.lineWidth = w * 0.045;
      g.beginPath();
      g.moveTo(-w * 0.36, -h * 0.16);
      g.quadraticCurveTo(0, -h * 0.48, w * 0.36, -h * 0.16);
      g.stroke();

      if (girl) {
        g.strokeStyle = "#26121f";
        g.lineWidth = w * 0.07;
        g.beginPath();
        g.moveTo(side * w * 0.43, h * 0.1);
        g.lineTo(side * w * 0.57, -h * 0.02);
        g.stroke();
      }
      g.restore();
      return;
    }

    // ---- Mắt mở long lanh đa lớp ----
    // 1. Nếp mí mắt đôi mảnh mai
    g.strokeStyle = "rgba(135, 68, 82, 0.45)";
    g.lineWidth = w * 0.032;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(-w * 0.38, -h * 0.48);
    g.quadraticCurveTo(0, -h * 0.68, w * 0.4, -h * 0.46);
    g.stroke();

    // 2. Đường bao hốc mắt hạnh nhân mềm mại (không phải hình tròn trợn mắt!)
    const eyePath = () => {
      g.beginPath();
      g.moveTo(-w * 0.48, h * 0.06);
      g.bezierCurveTo(-w * 0.48, -h * 0.52, w * 0.48, -h * 0.52, w * 0.48, h * 0.06);
      g.bezierCurveTo(w * 0.44, h * 0.46, -w * 0.44, h * 0.46, -w * 0.48, h * 0.06);
      g.closePath();
    };

    g.save();
    eyePath();
    g.clip();

    // Lòng trắng ngà ấm vẽ trực tiếp theo eyePath
    const scGrad = g.createLinearGradient(0, -h * 0.48, 0, h * 0.45);
    scGrad.addColorStop(0, "#ead8e6");
    scGrad.addColorStop(0.28, "#fffafc");
    scGrad.addColorStop(1, "#fff7fa");
    g.fillStyle = scGrad;
    eyePath();
    g.fill();

    // 3. Tròng mắt (Iris) to tròn long lanh kiểu Nendoroid (không đóng khung đen đáy mắt)
    const irW = w * 0.435,
      irH = h * 0.465,
      irY = -h * 0.015;

    // Phần tròng mắt mềm mại chuyển sắc đúng màu mắt thật trong ảnh (nâu đen sâu ấm áp)
    const irGrad = g.createLinearGradient(0, irY - irH, 0, irY + irH);
    if (girl) {
      irGrad.addColorStop(0, "#1c0e14");
      irGrad.addColorStop(0.42, "#4a2826");
      irGrad.addColorStop(0.78, "#8c5448");
      irGrad.addColorStop(1, "#cfa08a");
    } else {
      irGrad.addColorStop(0, "#100d14");
      irGrad.addColorStop(0.48, "#261d24");
      irGrad.addColorStop(0.82, "#543e3c");
      irGrad.addColorStop(1, "#8f6e64");
    }
    g.fillStyle = irGrad;
    g.beginPath();
    g.ellipse(0, irY, irW, irH, 0, 0, Math.PI * 2);
    g.fill();

    // Viền tròng mắt dịu chỉ ôm nửa trên & hai bên (đáy mắt mở sáng trong veo!)
    g.strokeStyle = girl ? "rgba(52, 18, 36, 0.85)" : "rgba(28, 18, 42, 0.85)";
    g.lineWidth = w * 0.042;
    g.lineCap = "round";
    g.beginPath();
    g.ellipse(0, irY, irW * 0.96, irH * 0.96, 0, Math.PI * 0.88, Math.PI * 2.12);
    g.stroke();

    // Vầng trăng sáng phản chiếu dưới đáy mắt
    const glowG = g.createRadialGradient(0, irY + irH * 0.48, 2, 0, irY + irH * 0.35, irW * 0.75);
    glowG.addColorStop(0, girl ? "rgba(255,225,198,0.85)" : "rgba(235,205,185,0.75)");
    glowG.addColorStop(1, "rgba(255,200,180,0)");
    g.fillStyle = glowG;
    g.beginPath();
    g.ellipse(0, irY + irH * 0.28, irW * 0.72, irH * 0.48, 0, 0, Math.PI * 2);
    g.fill();

    // Các tia vân mắt tinh tế
    g.strokeStyle = "rgba(255, 235, 225, 0.22)";
    g.lineWidth = 2;
    for (let k = -4; k <= 4; k++) {
      if (k === 0) continue;
      const a = Math.PI * 0.5 + k * 0.22;
      g.beginPath();
      g.moveTo(Math.cos(a) * irW * 0.36, irY + Math.sin(a) * irH * 0.36);
      g.lineTo(Math.cos(a) * irW * 0.8, irY + Math.sin(a) * irH * 0.8);
      g.stroke();
    }

    // Đồng tử trung tâm sâu thẳm
    g.fillStyle = "#1c0b18";
    g.beginPath();
    g.ellipse(0, irY - h * 0.01, irW * 0.42, irH * 0.44, 0, 0, Math.PI * 2);
    g.fill();

    // Bóng râm dịu dưới hàng mi trên tạo chiều sâu thuỷ tinh thể
    const topShade = g.createLinearGradient(0, -h * 0.45, 0, h * 0.02);
    topShade.addColorStop(0, "rgba(28, 10, 28, 0.5)");
    topShade.addColorStop(1, "rgba(28, 10, 28, 0)");
    g.fillStyle = topShade;
    g.beginPath();
    g.ellipse(0, irY - irH * 0.35, irW * 0.96, irH * 0.6, 0, 0, Math.PI * 2);
    g.fill();

    g.restore(); // bỏ clip để vẽ hàng mi sắc sảo và đốm sáng đè lên viền

    // 4. Hàng lông mi trên vuốt dày sang trọng
    g.fillStyle = "#1f0e1a";
    g.beginPath();
    g.moveTo(-w * 0.51, h * 0.08);
    g.bezierCurveTo(-w * 0.5, -h * 0.58, w * 0.5, -h * 0.58, w * 0.52, h * 0.07);
    g.bezierCurveTo(w * 0.44, -h * 0.38, -w * 0.44, -h * 0.38, -w * 0.51, h * 0.08);
    g.closePath();
    g.fill();

    // Đuôi mi cong quyến rũ cho ViHạnh, mi gọn thanh lịch cho Phucsisme
    if (girl) {
      g.strokeStyle = "#1f0e1a";
      g.lineCap = "round";
      g.lineWidth = w * 0.068;
      g.beginPath();
      g.moveTo(side * w * 0.44, -h * 0.14);
      g.quadraticCurveTo(side * w * 0.58, -h * 0.2, side * w * 0.63, -h * 0.31);
      g.stroke();

      g.lineWidth = w * 0.048;
      g.beginPath();
      g.moveTo(side * w * 0.47, h * 0.01);
      g.quadraticCurveTo(side * w * 0.58, -h * 0.01, side * w * 0.61, -h * 0.09);
      g.stroke();
    }

    // Viền mí dưới mỏng tinh tế
    g.strokeStyle = "rgba(95, 42, 60, 0.42)";
    g.lineWidth = w * 0.026;
    g.beginPath();
    g.moveTo(-w * 0.32, h * 0.37);
    g.quadraticCurveTo(0, h * 0.44, w * 0.32, h * 0.37);
    g.stroke();

    // 5. Đốm sáng phản quang (Specular Catchlights) long lanh như ngọc
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.ellipse(-w * 0.16, -h * 0.14, w * 0.125, h * 0.105, -0.35, 0, Math.PI * 2);
    g.fill();

    g.beginPath();
    g.arc(w * 0.17, h * 0.17, w * 0.055, 0, Math.PI * 2);
    g.fill();

    if (girl) {
      g.fillStyle = "rgba(255,255,255,0.88)";
      g.beginPath();
      g.arc(w * 0.18, -h * 0.19, w * 0.036, 0, Math.PI * 2);
      g.fill();
    }

    g.restore();
  }

  function getFaceSet(kind) {
    if (faceBank[kind]) return faceBank[kind];
    const girl = kind === "girl";
    const S = 1024;
    const baseSkin = girl ? "#ffe6da" : "#ffdecb";
    const modes = ["normal", "blink", "happy", "talk"];
    const set = {};

    modes.forEach((mode) => {
      const tex = new T.CanvasTexture(
        (function () {
          const c = document.createElement("canvas");
          c.width = c.height = S;
          const g = c.getContext("2d");

          // Nền da sứ mịn màng + sắc hồng ấm tự nhiên dưới da
          g.fillStyle = baseSkin;
          g.fillRect(0, 0, S, S);

          const faceGlow = g.createRadialGradient(S * 0.5, S * 0.56, 20, S * 0.5, S * 0.55, S * 0.42);
          faceGlow.addColorStop(0, "rgba(255, 198, 185, 0.28)");
          faceGlow.addColorStop(1, "rgba(255, 198, 185, 0)");
          g.fillStyle = faceGlow;
          g.fillRect(0, 0, S, S);

          // Má hồng phấn đào nhẹ nhàng (ViHạnh ửng hồng tươi tắn, Phucsisme ấm tự nhiên nam tính)
          [-1, 1].forEach((sx) => {
            const [bx, by] = worldToPx(sx * 0.27, -0.148, S);
            const rx = mode === "happy" ? 102 : 88;
            g.save();
            g.translate(bx, by);
            g.scale(1.22, 0.72);
            const bg = g.createRadialGradient(0, 0, 4, 0, 0, rx);
            const a0 = girl
              ? mode === "happy" ? 0.56 : 0.44
              : mode === "happy" ? 0.34 : 0.18;
            bg.addColorStop(0, `rgba(255, 112, 146, ${a0})`);
            bg.addColorStop(0.55, `rgba(255, 136, 162, ${a0 * 0.45})`);
            bg.addColorStop(1, "rgba(255, 136, 162, 0)");
            g.fillStyle = bg;
            g.beginPath();
            g.arc(0, 0, rx, 0, Math.PI * 2);
            g.fill();
            g.restore();

            if (girl || mode === "happy") {
              g.strokeStyle = "rgba(255, 245, 248, 0.68)";
              g.lineWidth = 3.6;
              g.lineCap = "round";
              g.beginPath();
              g.moveTo(bx - 10, by + 5);
              g.lineTo(bx - 2, by - 6);
              g.moveTo(bx + 4, by + 6);
              g.lineTo(bx + 12, by - 5);
              g.stroke();
            }
          });

          // Bóng mũi 3D siêu nhẹ đúng đỉnh mũi điêu khắc
          const [nx, ny] = worldToPx(0, -0.122, S);
          g.fillStyle = "rgba(205, 118, 112, 0.32)";
          g.beginPath();
          g.ellipse(nx, ny + 8, 10, 5.5, 0, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = "rgba(255, 252, 250, 0.72)";
          g.beginPath();
          g.ellipse(nx, ny - 3, 7, 4, 0, 0, Math.PI * 2);
          g.fill();

          // Đôi mắt & Lông mày theo đúng thần thái ảnh thật (nam mày rậm ngang nam tính, nữ thanh mảnh dịu dàng)
          [-1, 1].forEach((sx) => {
            const [ex, ey] = worldToPx(sx * 0.178, -0.056, S);
            drawAnimeEye(
              g,
              ex,
              ey,
              girl ? 164 : 148,
              girl ? 154 : 122,
              sx,
              girl,
              mode
            );

            const [brx, bry] = worldToPx(sx * 0.178, girl ? 0.092 : 0.088, S);
            g.save();
            g.translate(brx, bry);
            const lift = mode === "happy" ? -6 : 0;
            if (girl) {
              g.strokeStyle = "#4d2e22";
              g.lineWidth = 8.5;
              g.lineCap = "round";
              g.beginPath();
              g.moveTo(-sx * 46, 3 + lift);
              g.quadraticCurveTo(0, -9 + lift, sx * 48, 7 + lift);
              g.stroke();
            } else {
              // Chân mày nam rõ nét, dày dặn tự nhiên như ảnh chân dung Phucsisme
              g.fillStyle = "#1a1820";
              g.beginPath();
              g.moveTo(-sx * 58, 3 + lift);
              g.quadraticCurveTo(-sx * 10, -14 + lift, sx * 36, -8 + lift);
              g.quadraticCurveTo(sx * 55, -3 + lift, sx * 60, 8 + lift);
              g.quadraticCurveTo(sx * 24, 5 + lift, -sx * 54, 14 + lift);
              g.closePath();
              g.fill();
            }
            g.restore();
          });

          // Khuôn miệng tươi tắn (ViHạnh môi đỏ cam tươi, Phucsisme môi hồng ấm điềm đạm)
          const [mx, my] = worldToPx(0, -0.205, S);
          g.save();
          g.translate(mx, my);
          if (mode === "happy") {
            // Cười rạng rỡ hạnh phúc
            g.beginPath();
            g.moveTo(-32, -6);
            g.quadraticCurveTo(0, -2, 32, -6);
            g.bezierCurveTo(30, 32, -30, 32, -32, -6);
            g.closePath();
            g.fillStyle = "#a8324e";
            g.fill();

            g.save();
            g.clip();
            g.fillStyle = "#ff8da6";
            g.beginPath();
            g.ellipse(0, 22, 24, 15, 0, 0, Math.PI * 2);
            g.fill();
            g.restore();

            g.strokeStyle = "#6e1d33";
            g.lineWidth = 4.5;
            g.stroke();
          } else if (mode === "talk") {
            // Miệng trò chuyện đáng yêu
            g.fillStyle = "#cf4e6e";
            g.beginPath();
            g.ellipse(0, 6, 20, 15, 0, 0, Math.PI * 2);
            g.fill();
            g.strokeStyle = "#7a2239";
            g.lineWidth = 4;
            g.stroke();
          } else {
            // Bóng môi hồng hào mềm mại + khóe miệng mỉm cười dịu dàng
            const lipG = g.createRadialGradient(0, 4, 2, 0, 4, 26);
            lipG.addColorStop(0, girl ? "rgba(255, 120, 150, 0.45)" : "rgba(235, 130, 140, 0.25)");
            lipG.addColorStop(1, "rgba(255, 120, 150, 0)");
            g.fillStyle = lipG;
            g.beginPath();
            g.ellipse(0, 4, 26, 14, 0, 0, Math.PI * 2);
            g.fill();

            g.strokeStyle = "#8a2d44";
            g.lineWidth = 5.2;
            g.lineCap = "round";
            g.beginPath();
            g.moveTo(-26, -3);
            g.quadraticCurveTo(0, 13, 26, -3);
            g.stroke();
          }
          g.restore();

          return c;
        })()
      );
      tex.encoding = T.sRGBEncoding;
      tex.anisotropy = maxAniso;
      set[mode] = tex;
    });

    faceBank[kind] = set;
    return set;
  }

  /* ============================================================
     5. LẮP RÁP NHÂN VẬT CHIBI COUTURE (Phucsisme & ViHạnh)
     ============================================================ */
  function part(parent, g, m, p, s, r, shadow = true) {
    const mesh = new T.Mesh(g, m);
    if (p) mesh.position.set(p[0], p[1], p[2]);
    if (s != null) {
      if (typeof s === "number") mesh.scale.setScalar(s);
      else mesh.scale.set(s[0], s[1], s[2]);
    }
    if (r) mesh.rotation.set(r[0], r[1], r[2]);
    if (shadow) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
    parent.add(mesh);
    return mesh;
  }

  // ---- Vải sọc xanh trắng sắc nét không Moiré (đầm sơ mi trễ vai của ViHạnh)
  const stripeCache = {};
  function stripeMat(repX, repY = 1) {
    const key = repX + "_" + repY;
    if (stripeCache[key]) return stripeCache[key];
    const tex = canvasTex((g, s) => {
      g.fillStyle = "#f7f9fd";
      g.fillRect(0, 0, s, s);
      // 2 sọc xanh thanh lịch mỗi chu kỳ -> khoảng 32 sọc quanh thân váy, rõ nét tuyệt đối
      [24, 152].forEach((x0) => {
        g.fillStyle = "#5576be";
        g.fillRect(x0, 0, 42, s);
        g.fillStyle = "rgba(120, 150, 214, 0.42)";
        g.fillRect(x0 + 42, 0, 6, s);
        g.fillRect(x0 - 6, 0, 6, s);
      });
    }, 256);
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.repeat.set(repX, repY);
    tex.anisotropy = maxAniso;
    const m = new T.MeshPhysicalMaterial({
      map: tex,
      roughness: 0.68,
      metalness: 0,
      sheen: 0.48,
      sheenRoughness: 0.58,
      sheenColor: new T.Color(0xffffff),
      envMapIntensity: 0.72,
      side: T.DoubleSide,
    });
    stripeCache[key] = m;
    return m;
  }

  // Phom áo sơ mi nam thanh lịch (phẳng gọn, không phồng bụng như hoodie)
  function dressShirtTorsoGeo() {
    return geo("dress_shirt_torso", () => {
      const g = latheGeo(
        "shirt_raw",
        [
          [0.01, 0.46],
          [0.245, 0.47],
          [0.258, 0.53],
          [0.252, 0.74],
          [0.236, 0.91],
          [0.165, 1.0],
          [0.072, 1.03],
        ],
        56
      ).clone();
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        pos.setZ(i, pos.getZ(i) * 0.84);
      }
      g.computeVertexNormals();
      return g;
    });
  }

  // Toạ độ Z bề mặt khuôn mặt (để tóc mái ôm sát trán)
  const fz = (x, y, off = 0.02) =>
    0.465 * Math.sqrt(Math.max(0.02, 1 - (x / 0.485) ** 2 - (y / 0.465) ** 2)) + off;

  function makeChar(kind) {
    const girl = kind === "girl";
    const C = girl
      ? { skin: 0xffe7dc, hair: 0x4b2f23, hairSheen: 0x9e6b50 }
      : { skin: 0xfcdbc5, hair: 0x14131a, hairSheen: 0x4d5068 };

    const root = new T.Group(),
      rig = new T.Group();
    root.add(rig);
    const baseScale = girl ? 0.98 : 1.04;
    rig.scale.setScalar(baseScale);

    const faces = getFaceSet(kind);
    const skinM = MSkin(C.skin);
    const headMat = new T.MeshPhysicalMaterial({
      map: faces.normal,
      roughness: 0.5,
      metalness: 0.0,
      clearcoat: 0.1,
      clearcoatRoughness: 0.58,
      sheen: 0.3,
      sheenRoughness: 0.65,
      sheenColor: new T.Color(0xff9eb5),
      envMapIntensity: 0.72,
    });
    const hairM = MHair(C.hair, C.hairSheen);

    const ch = {
      kind,
      baseScale,
      root,
      rig,
      headMat,
      faces,
      faceMode: "normal",
      legs: [],
      arms: [],
      hairSway: [],
      seed: Math.random() * 10,
    };

    // ---- 1) Đôi chân & Giày
    const legGeo = latheGeo("leg_" + kind, [
      [0.01, 0.0],
      [0.07, 0.02],
      [0.08, 0.18],
      [0.096, 0.36],
      [0.01, 0.38],
    ]);
    [-1, 1].forEach((sx) => {
      const hip = new T.Group();
      hip.position.set(sx * (girl ? 0.118 : 0.128), 0.48, 0);
      rig.add(hip);
      part(hip, legGeo, girl ? skinM : MCloth(0x1f2230, 0.8), [0, -0.37, 0]);
      if (!girl) part(hip, CYL(0.09, 0.09, 0.045), MCloth(0x1a1c28, 0.8), [0, -0.35, 0]);
      part(
        hip,
        cuteShoeGeo(),
        MCloth(girl ? 0xf8f8fa : 0x232533, 0.42),
        [0, -0.42, 0.045],
        girl ? [0.92, 0.95, 0.95] : [1.02, 1.0, 1.04]
      );
      part(
        hip,
        CYL(0.118, 0.122, 0.03),
        MCloth(girl ? 0xe9e2da : 0xf4f5f8, 0.48),
        [0, -0.452, 0.045],
        girl ? [0.92, 1, 1.32] : [1, 1, 1.42]
      );
      ch.legs.push(hip);
    });

    // ---- 2) Trang phục thiết kế chuẩn theo 2 bức ảnh thật
    if (girl) {
      // Bờ vai trần mảnh mai gợi cảm (đầm trễ vai — phần da ngực trên hoàn toàn mịn màng)
      const shoulderGeo = latheGeo("g_shoulder_v3", [
        [0.055, 1.08],
        [0.088, 1.03],
        [0.182, 0.975],
        [0.228, 0.935],
        [0.226, 0.885],
        [0.16, 0.85],
      ]);
      part(rig, shoulderGeo, skinM, null, [1, 1, 0.87]);

      // Đầm sơ mi kẻ sọc xanh-trắng trễ vai chiết eo (nắp đỉnh hạ xuống 0.855 nằm gọn trong thân, không lộ sọc trên ngực!)
      const dressGeo = latheGeo(
        "g_dress_v3",
        [
          [0.01, 0.355],
          [0.375, 0.36],
          [0.35, 0.47],
          [0.275, 0.61],
          [0.212, 0.71],
          [0.222, 0.81],
          [0.232, 0.885],
          [0.19, 0.875],
          [0.01, 0.855],
        ],
        64
      );
      part(rig, dressGeo, stripeMat(16, 1), null, [1, 1, 0.88]);

      // Nếp gấp bèo ngang ngực áo trễ vai
      part(
        rig,
        TOR(0.228, 0.024),
        stripeMat(16, 1),
        [0, 0.888, 0],
        [1.02, 0.88, 0.95],
        [Math.PI / 2, 0, 0]
      );

      // Bông hoa vải xoắn (Rosette) bên eo trái của ViHạnh (bên phải khung hình, đúng như ảnh!)
      const ros = new T.Group();
      ros.position.set(0.088, 0.675, 0.192);
      ros.rotation.set(-0.08, 0.32, 0);
      rig.add(ros);
      part(ros, TOR(0.052, 0.022), stripeMat(5, 1));
      part(ros, TOR(0.03, 0.018), stripeMat(3, 1), [0, 0, 0.012]);
      part(ros, SPH(), stripeMat(2, 1), [0, 0, 0.022], [0.022, 0.022, 0.016]);
      // Nếp vải rủ chéo từ bông hoa xuống tà váy
      part(
        rig,
        ribbonLockGeo(
          "g_drape",
          [
            [0.085, 0.66, 0.19],
            [0.14, 0.52, 0.24],
            [0.19, 0.37, 0.28],
          ],
          0.058,
          0.014,
          0.2,
          14,
          8
        ),
        stripeMat(3, 1)
      );

      // Dây chuyền bạc mảnh ôm sát xương quai xanh + mặt dây bạc dọc tinh tế (không bị lơ lửng!)
      const silverM = MGloss(0xe4eaf4);
      const chainCurve = new T.CatmullRomCurve3([
        new T.Vector3(-0.095, 1.005, 0.065),
        new T.Vector3(-0.078, 0.972, 0.135),
        new T.Vector3(-0.042, 0.945, 0.175),
        new T.Vector3(0, 0.925, 0.19),
        new T.Vector3(0.042, 0.945, 0.175),
        new T.Vector3(0.078, 0.972, 0.135),
        new T.Vector3(0.095, 1.005, 0.065),
      ]);
      const chainGeo = geo("g_chain", () => new T.TubeGeometry(chainCurve, 24, 0.0042, 8, false));
      part(rig, chainGeo, silverM, null, null, null, false);
      part(rig, CAP(0.0055, 0.022), silverM, [0, 0.906, 0.194], null, null, false);
    } else {
      // Áo sơ mi trắng cổ bẻ mở cúc trên thanh lịch đúng chuẩn ảnh chân dung Phucsisme
      const shirtM = MCloth(0xf5f7fc, 0.62, 0xffffff);
      const seamM = MCloth(0xe1e6f0, 0.68, 0xffffff);
      part(rig, dressShirtTorsoGeo(), shirtM);
      part(rig, TOR(0.245, 0.014), shirtM, [0, 0.472, 0], [1, 0.85, 1], [Math.PI / 2, 0, 0]);

      // Khe cổ chữ V lộ phần da cổ nam tính khi mở cúc đầu
      part(rig, CONE(0.048, 0.095), skinM, [0, 0.995, 0.135], [1, 1, 0.55], [Math.PI, 0, 0], false);

      // Chân cổ sơ mi ôm sau gáy & hai lá cổ sơ mi bẻ nhọn sắc sảo
      part(
        rig,
        TOR(0.092, 0.024, Math.PI * 1.45),
        shirtM,
        [0, 1.028, -0.005],
        null,
        [Math.PI / 2 + 0.12, 0, Math.PI * 0.775]
      );
      [-1, 1].forEach((sx) => {
        const wing = ribbonLockGeo(
          "b_collar_" + sx,
          [
            [sx * 0.078, 1.032, 0.06],
            [sx * 0.096, 0.995, 0.145],
            [sx * 0.088, 0.935, 0.178],
          ],
          0.048,
          0.01,
          0.12,
          10,
          8
        );
        part(rig, wing, shirtM);
      });

      // Nẹp áo dọc chính giữa + hàng cúc sơ mi trắng ngọc + túi ngực trái tinh tế
      part(rig, BOX(0.036, 0.44, 0.012), seamM, [0, 0.7, 0.21]);
      [0.88, 0.78, 0.68, 0.58].forEach((y) =>
        part(rig, SPH(), MGloss(0xffffff), [0, y, 0.218], [0.012, 0.012, 0.006], null, false)
      );
      part(rig, BOX(0.078, 0.086, 0.008), seamM, [0.105, 0.79, 0.2], null, [0, 0.22, 0], false);
    }
    part(rig, CYL(0.064, 0.074, 0.13), skinM, [0, 1.05, 0], null, null, false);

    // ---- 3) Đôi tay (tay trễ vai phồng măng-sét cho ViHạnh, tay sơ mi trắng măng-sét cho Phucsisme)
    const sleeveGeo = girl
      ? latheGeo("slv_girl_v3", [
        [0.01, 0.0],
        [0.062, 0.015],
        [0.104, 0.085],
        [0.106, 0.18],
        [0.088, 0.26],
        [0.072, 0.295],
        [0.01, 0.305],
      ])
      : latheGeo("slv_boy_v3", [
        [0.01, 0.0],
        [0.06, 0.015],
        [0.072, 0.14],
        [0.082, 0.25],
        [0.072, 0.315],
        [0.046, 0.348],
        [0.008, 0.36],
      ]);

    [-1, 1].forEach((sx) => {
      const sh = new T.Group();
      sh.position.set(sx * (girl ? 0.195 : 0.192), girl ? 0.915 : 0.945, 0);
      rig.add(sh);
      const arm = new T.Group();
      sh.add(arm);
      const handY = girl ? -0.38 : -0.36;
      if (girl) {
        // Phần bắp tay trên cùng là bờ vai trần mịn màng, bên dưới mới là ống tay sọc trễ vai!
        part(arm, SPH(), skinM, [0, -0.018, 0], [0.064, 0.068, 0.062]);
        part(arm, sleeveGeo, stripeMat(7, 1), [0, -0.295, 0]);
        // Măng-sét sơ mi bản rộng ôm cổ tay đúng chuẩn ảnh chụp tại quán cafe
        part(arm, CYL(0.062, 0.066, 0.058), stripeMat(7, 1), [0, -0.322, 0]);
      } else {
        const shirtM = MCloth(0xf5f7fc, 0.62, 0xffffff);
        part(arm, sleeveGeo, shirtM, [0, -0.31, 0]);
        part(arm, CYL(0.058, 0.06, 0.042), shirtM, [0, -0.315, 0]);
      }
      const hand = new T.Group();
      hand.position.set(0, handY, 0);
      arm.add(hand);
      part(hand, SPH(), skinM, null, [0.066, 0.072, 0.062]);
      part(hand, SPH(), skinM, [-sx * 0.045, 0.014, 0.028], [0.025, 0.031, 0.023]);
      ch.arms.push({ g: arm, hand, sx });
    });

    // ---- 4) Đầu Mochi + Đôi tai
    const neck = new T.Group();
    neck.position.set(0, 1.04, 0);
    rig.add(neck);
    const skull = new T.Group();
    skull.position.set(0, 0.43, 0);
    neck.add(skull);
    ch.neck = neck;
    ch.skull = skull;
    part(skull, mochiHeadGeo(), headMat);
    [-1, 1].forEach((sx) => {
      part(skull, SPH(), skinM, [sx * 0.482, -0.055, -0.02], [0.064, 0.092, 0.052], [0, -sx * 0.2, 0]);
    });

    // ---- 5) Kiểu tóc điêu khắc chuẩn theo 2 ảnh thật
    if (girl) {
      // Tóc nâu hạt dẻ trầm búi nửa đầu, mái thưa Hàn Quốc mềm mại + tóc mai ôm thái dương + nơ voan trắng to
      const dome = geo(
        "hair_dome",
        () => new T.SphereGeometry(1, 44, 28, 0, Math.PI * 2, 0, Math.PI * 0.56)
      );
      part(skull, dome, hairM, [0, 0.05, -0.045], [0.556, 0.525, 0.54], [-0.88, 0, 0]);
      part(skull, SPH(), hairM, [0, 0.02, -0.165], [0.545, 0.495, 0.44]);

      // Tóc mái bay hai bên thái dương ôm sát bề mặt sọ 3D bằng fz() (mượt ở mọi góc xoay 3/4, không bị vểnh ra trước!)
      [-1, 1].forEach((sx) => {
        part(
          skull,
          ribbonLockGeo(
            "g_curtain_" + sx,
            [
              [sx * 0.08, 0.455, fz(0.08, 0.44, 0.022)],
              [sx * 0.23, 0.35, fz(0.23, 0.35, 0.024)],
              [sx * 0.36, 0.19, fz(0.36, 0.19, 0.024)],
              [sx * 0.45, 0.01, fz(0.45, 0.01, 0.022)],
            ],
            0.125,
            0.028,
            0.22
          ),
          hairM
        );
        part(
          skull,
          ribbonLockGeo(
            "g_curtain_outer_" + sx,
            [
              [sx * 0.18, 0.43, fz(0.18, 0.43, 0.02)],
              [sx * 0.35, 0.29, fz(0.35, 0.29, 0.022)],
              [sx * 0.46, 0.11, fz(0.46, 0.11, 0.02)],
              [sx * 0.495, -0.07, 0.16],
            ],
            0.12,
            0.028,
            0.22
          ),
          hairM
        );
        part(
          skull,
          ribbonLockGeo(
            "g_sweep_v3_" + sx,
            [
              [sx * 0.36, 0.33, 0.18],
              [sx * 0.515, 0.16, 0.02],
              [sx * 0.505, 0.12, -0.25],
              [sx * 0.3, 0.16, -0.47],
            ],
            0.165,
            0.038,
            0.24
          ),
          hairM
        );
        // Lọn tóc mai mảnh buông nhẹ bên má trước tai đúng như ảnh ViHạnh
        part(
          skull,
          ribbonLockGeo(
            "g_wisp_" + sx,
            [
              [sx * 0.43, 0.18, fz(0.43, 0.18, 0.02)],
              [sx * 0.48, 0.02, 0.19],
              [sx * 0.485, -0.15, 0.15],
              [sx * 0.45, -0.31, 0.14],
            ],
            0.048,
            0.014,
            0.2,
            18,
            10
          ),
          hairM
        );
      });

      // Mái thưa Hàn Quốc (See-through Air Bangs) thanh mảnh thoáng nhẹ thấy trán mịn như ảnh thật
      const airXs = [-0.19, -0.125, -0.06, 0.0, 0.065, 0.13, 0.19];
      airXs.forEach((x, i) => {
        const curveX = x * 1.03 - 0.015;
        const endY = 0.072 + Math.abs(x) * 0.075 - (i % 2) * 0.014;
        const pts = [
          [x * 0.42, 0.455, fz(x * 0.42, 0.44, 0.02)],
          [x * 0.78, 0.35, fz(x * 0.78, 0.35, 0.022)],
          [x * 0.95, 0.21, fz(x * 0.95, 0.21, 0.018)],
          [curveX, endY, fz(curveX, endY, 0.013)],
        ];
        part(
          skull,
          ribbonLockGeo("g_air_v3_" + i, pts, 0.044, 0.013, 0.2, 18, 10),
          hairM
        );
      });

      // Búi tóc sau + đuôi tóc buông mềm
      part(skull, SPH(), hairM, [0.02, 0.18, -0.5], [0.2, 0.19, 0.17]);
      const tail = new T.Group();
      skull.add(tail);
      ch.hairSway.push(tail);
      [-0.08, 0, 0.08].forEach((xo, idx) =>
        part(
          tail,
          ribbonLockGeo(
            "g_tail_v3_" + idx,
            [
              [xo, 0.1, -0.55],
              [xo * 1.3, -0.14, -0.58],
              [xo * 1.2, -0.4, -0.52],
              [xo * 0.9, -0.62, -0.44],
            ],
            0.13,
            0.04,
            0.24
          ),
          hairM
        )
      );

      // Nơ ren/voan trắng kem to bồng bềnh cài phía sau-trên (ló rõ cánh nơ trắng bên phải đầu đúng như ảnh!)
      const lace = MCloth(0xfbfafd, 0.8, 0xffffff);
      const bow = new T.Group();
      bow.position.set(0.3, 0.33, -0.13);
      bow.rotation.set(0.08, 0.42, -0.28);
      skull.add(bow);
      [-1, 1].forEach((sx) => {
        part(
          bow,
          SPH(),
          lace,
          [sx * 0.18, 0.03, 0],
          [0.195, 0.135, 0.07],
          [0, -sx * 0.16, sx * 0.22]
        );
        for (let k = 0; k < 9; k++) {
          const a = (k / 9) * Math.PI * 2;
          part(
            bow,
            SPH(),
            lace,
            [sx * 0.18 + Math.cos(a) * 0.165, 0.03 + Math.sin(a) * 0.105, 0.015],
            0.052,
            null,
            false
          );
        }
        part(
          bow,
          ribbonLockGeo(
            "g_lace_tail_" + sx,
            [
              [sx * 0.04, -0.02, -0.02],
              [sx * 0.13, -0.17, -0.01],
              [sx * 0.19, -0.34, 0.0],
            ],
            0.082,
            0.018,
            0.16,
            14,
            10
          ),
          lace
        );
      });
      part(bow, SPH(), lace, [0, 0.01, 0.025], [0.07, 0.065, 0.052]);
      ch.bow = bow;
    } else {
      // Tóc đen Two-Block rẽ ngôi 6/4 vuốt phồng chuẩn tỉ lệ trán trẻ trung trong ảnh chân dung Phucsisme!
      const bdome = geo(
        "hair_dome_b",
        () => new T.SphereGeometry(1, 44, 28, 0, Math.PI * 2, 0, Math.PI * 0.54)
      );
      const bbackCap = geo(
        "hair_back_cap_b",
        () => new T.SphereGeometry(1, 36, 24, Math.PI, Math.PI)
      );
      // Lớp nền chân tóc ôm kín hộp sọ phía sau & sau vành tai (không hở da, không phồng quá các lọn tóc tỉa)
      part(skull, bdome, hairM, [0, 0.045, -0.045], [0.515, 0.515, 0.525], [-0.84, 0, 0]);
      part(skull, bbackCap, hairM, [0, 0.012, -0.02], [0.506, 0.456, 0.535]);

      // Tiện ích toạ độ cầu bám sát bề mặt vòm tóc sau (ang = 0 là chính giữa sau đầu -Z, theta từ đỉnh xuống gáy)
      const bp = (ang, theta, off = 0.024) => {
        const st = Math.sin(theta),
          ct = Math.cos(theta);
        return [
          (0.515 + off) * st * Math.sin(ang),
          0.045 + (0.515 + off) * ct,
          -0.045 - (0.525 + off) * st * Math.cos(ang),
        ];
      };

      // Hai bên mai cắt gọn ôm sát thái dương & tỉa gọn gàng vòng ra sau tai (fade two-block)
      [-1, 1].forEach((sx) => {
        part(
          skull,
          ribbonLockGeo(
            "b_fade_" + sx,
            [
              [sx * 0.36, 0.31, fz(0.36, 0.31, 0.018)],
              [sx * 0.465, 0.17, 0.19],
              [sx * 0.488, 0.04, 0.12],
              [sx * 0.478, -0.06, 0.07],
            ],
            0.098,
            0.026,
            0.2,
            16,
            10
          ),
          hairM
        );

        // Các lọn tóc chuyển tiếp sau vành tai (nằm gọn dưới vành mũ Noel khi đội mũ)
        part(
          skull,
          ribbonLockGeo(
            "b_side_mid_" + sx,
            [
              bp(sx * 1.34, 1.38, 0.014),
              bp(sx * 1.2, 1.64, 0.026),
              bp(sx * 1.04, 1.92, 0.024),
              bp(sx * 0.88, 2.16, 0.014),
            ],
            0.096,
            0.042,
            0.48,
            18,
            12
          ),
          hairM
        );
        part(
          skull,
          ribbonLockGeo(
            "b_side_low_" + sx,
            [
              bp(sx * 1.22, 1.72, 0.012),
              bp(sx * 1.05, 2.0, 0.02),
              bp(sx * 0.84, 2.28, 0.01),
            ],
            0.088,
            0.036,
            0.44,
            16,
            10
          ),
          hairM
        );
      });

      // Tầng 3 (Tóc gáy Two-Block tỉa layer ôm gọn vào hõm gáy phía trên cổ áo sơ mi trắng)
      [-0.8, -0.64, -0.48, -0.32, -0.16, 0.0, 0.16, 0.32, 0.48, 0.64, 0.8].forEach((ang, i) => {
        const tap = ang * 0.82 + (i % 2 === 0 ? 0.022 : -0.022);
        const endTh = 2.41 - Math.abs(ang) * 0.1 + (i % 2) * 0.032;
        part(
          skull,
          ribbonLockGeo(
            "b_nape_v3_" + i,
            [
              bp(ang, 1.72, 0.008),
              bp((ang + tap) * 0.52, 1.99, 0.02),
              bp(tap, 2.21, 0.018),
              bp(tap * 0.88, endTh, 0.006),
            ],
            0.086,
            0.038,
            0.48,
            18,
            12
          ),
          hairM
        );
      });

      // Tầng 2A (Lớp thân tóc chẩm sau đầu — các lọn dày nổi khối rõ rệt, xếp bậc đè lên tầng tóc gáy)
      [-0.96, -0.77, -0.58, -0.39, -0.19, 0.0, 0.19, 0.39, 0.58, 0.77, 0.96].forEach((ang, i) => {
        const sway = (i % 2 === 0 ? 1 : -1) * 0.038 - ang * 0.045;
        const tipTh = 1.88 + (i % 3) * 0.048 - Math.abs(ang) * 0.035;
        part(
          skull,
          ribbonLockGeo(
            "b_back_mid_" + i,
            [
              bp(ang * 0.93, 1.24, 0.01),
              bp(ang + sway * 0.45, 1.48, 0.028),
              bp(ang + sway, 1.7, 0.034),
              bp(ang * 0.96 + sway * 0.85, tipTh, 0.027),
            ],
            0.1,
            0.046,
            0.52,
            20,
            12
          ),
          hairM
        );
      });

      // Tầng 2B (Lớp lọn tỉa nổi xen kẽ tạo khe sáng-tối 3D sống động ở thân tóc sau)
      [-0.86, -0.66, -0.45, -0.24, -0.04, 0.17, 0.38, 0.6, 0.82].forEach((ang, i) => {
        const drift = (i % 2 === 0 ? -0.048 : 0.044);
        const tipTh = 1.78 + (i % 2) * 0.065;
        part(
          skull,
          ribbonLockGeo(
            "b_back_acc_" + i,
            [
              bp(ang * 0.95, 1.26, 0.014),
              bp(ang + drift * 0.5, 1.48, 0.038),
              bp(ang + drift, 1.66, 0.043),
              bp(ang + drift * 0.9, tipTh, 0.034),
            ],
            0.084,
            0.044,
            0.55,
            20,
            12
          ),
          hairM
        );
      });

      // Ngôi 6/4 tại x = +0.08: chân ngôi khít tự nhiên (hình chữ V mềm, không hở lỗ tròn), 2 bên vuốt cong chữ S ôm trán
      const crown = new T.Group();
      skull.add(crown);
      ch.spikes = crown;

      // Đệm chân ngôi trước & tâm xoáy đỉnh đầu phía sau mịn màng
      part(crown, SPH(), hairM, [0.08, 0.355, fz(0.08, 0.355, 0.01)], [0.075, 0.055, 0.045]);
      part(crown, SPH(), hairM, [0.045, 0.478, -0.165], [0.125, 0.062, 0.14]);

      // Khối tóc vuốt phồng 60% bên trái (từ ngôi x = +0.085 vòng cong chữ S ôm xuống thái dương trái)
      const leftQuiff = [
        [[0.085, 0.325, fz(0.085, 0.325, 0.018)], [-0.07, 0.385, fz(0.07, 0.385, 0.045)], [-0.25, 0.325, fz(0.25, 0.325, 0.038)], [-0.39, 0.19, fz(0.39, 0.19, 0.024)], [-0.455, 0.06, 0.21]],
        [[0.08, 0.35, fz(0.08, 0.35, 0.022)], [-0.06, 0.475, 0.37], [-0.24, 0.45, 0.32], [-0.39, 0.31, 0.22], [-0.47, 0.14, 0.14]],
        [[0.06, 0.38, 0.28], [-0.09, 0.535, 0.29], [-0.28, 0.51, 0.21], [-0.43, 0.36, 0.11]],
        [[0.03, 0.41, 0.17], [-0.13, 0.555, 0.15], [-0.31, 0.51, 0.07], [-0.46, 0.35, -0.02]],
        [[0.0, 0.43, 0.04], [-0.16, 0.555, 0.0], [-0.34, 0.48, -0.1], [-0.46, 0.31, -0.2]],
      ];
      leftQuiff.forEach((pts, i) =>
        part(crown, ribbonLockGeo("b_ql_" + i, pts, i === 0 ? 0.132 : 0.15, 0.04, 0.26), hairM)
      );

      // Khối tóc vuốt 40% bên phải (từ ngôi x = +0.085 vòng gọn xuống thái dương phải)
      const rightQuiff = [
        [[0.085, 0.32, fz(0.085, 0.32, 0.018)], [0.22, 0.355, fz(0.22, 0.355, 0.036)], [0.35, 0.27, fz(0.35, 0.27, 0.026)], [0.445, 0.11, 0.22]],
        [[0.09, 0.35, 0.34], [0.23, 0.445, 0.34], [0.37, 0.37, 0.25], [0.47, 0.2, 0.14]],
        [[0.095, 0.375, 0.24], [0.25, 0.485, 0.23], [0.4, 0.41, 0.14], [0.48, 0.24, 0.05]],
        [[0.09, 0.4, 0.12], [0.24, 0.5, 0.1], [0.4, 0.42, 0.0], [0.48, 0.26, -0.12]],
      ];
      rightQuiff.forEach((pts, i) =>
        part(crown, ribbonLockGeo("b_qr_" + i, pts, i === 0 ? 0.124 : 0.14, 0.038, 0.25), hairM)
      );

      // Lọn vòm trên vành tai hai bên nối liền mái trước với thân tóc sau (ẩn gọn khi đội mũ Noel)
      [-1, 1].forEach((sx) => {
        part(
          crown,
          ribbonLockGeo(
            "b_side_hi_" + sx,
            [
              [sx * 0.36, 0.39, 0.02],
              [sx * 0.505, 0.28, -0.09],
              bp(sx * 1.22, 1.28, 0.032),
              bp(sx * 1.08, 1.56, 0.026),
            ],
            0.105,
            0.044,
            0.48,
            20,
            12
          ),
          hairM
        );
      });

      // Tầng 1 (Xoáy đỉnh đầu & các lọn tóc phồng toả từ xoáy ra sau, xếp tầng tự nhiên đè lên thân tóc chẩm)
      const crownBackLocks = [
        // Nhánh trái xoáy tiếp nối mượt từ leftQuiff vòng ra sau-trái
        [[0.02, 0.445, -0.04], [-0.16, 0.552, -0.11], bp(-1.16, 0.9, 0.038), bp(-1.18, 1.34, 0.034)],
        [[0.035, 0.458, -0.1], [-0.13, 0.548, -0.21], bp(-0.93, 0.92, 0.042), bp(-0.97, 1.38, 0.036)],
        [[0.042, 0.465, -0.145], [-0.09, 0.542, -0.29], bp(-0.7, 0.95, 0.045), bp(-0.75, 1.42, 0.038)],
        [[0.045, 0.47, -0.165], [-0.05, 0.538, -0.34], bp(-0.46, 0.97, 0.047), bp(-0.51, 1.45, 0.039)],
        // Nhánh trung tâm xoáy buông phồng tự nhiên ra sau đỉnh chẩm
        [[0.048, 0.472, -0.175], [-0.01, 0.535, -0.36], bp(-0.23, 0.98, 0.048), bp(-0.27, 1.47, 0.04)],
        [[0.052, 0.472, -0.18], [0.045, 0.534, -0.37], bp(0.0, 0.99, 0.049), bp(-0.03, 1.48, 0.04)],
        [[0.056, 0.47, -0.175], [0.1, 0.53, -0.35], bp(0.23, 0.98, 0.047), bp(0.21, 1.46, 0.039)],
        // Nhánh phải xoáy tiếp nối mượt từ rightQuiff vòng ra sau-phải
        [[0.062, 0.465, -0.155], [0.15, 0.524, -0.31], bp(0.46, 0.96, 0.045), bp(0.45, 1.43, 0.038)],
        [[0.07, 0.458, -0.125], [0.19, 0.518, -0.24], bp(0.7, 0.94, 0.043), bp(0.71, 1.4, 0.036)],
        [[0.078, 0.445, -0.075], [0.225, 0.51, -0.15], bp(0.94, 0.92, 0.04), bp(0.96, 1.36, 0.035)],
        [[0.085, 0.425, -0.01], [0.245, 0.5, -0.06], bp(1.18, 0.9, 0.036), bp(1.2, 1.31, 0.032)],
      ];
      crownBackLocks.forEach((pts, i) =>
        part(crown, ribbonLockGeo("b_cback_" + i, pts, 0.104, 0.048, 0.54, 22, 12), hairM)
      );

      // Lọn tơ bồng nhẹ quanh tâm xoáy đỉnh đầu (tạo hiệu ứng sợi tóc xếp lớp tự nhiên khi nhìn góc cao/sau)
      [-0.8, -0.38, 0.06, 0.48, 0.88].forEach((ang, i) => {
        const sw = i % 2 === 0 ? -0.05 : 0.05;
        part(
          crown,
          ribbonLockGeo(
            "b_whorl_top_" + i,
            [
              [0.05, 0.476, -0.17],
              bp(ang * 0.55, 0.62, 0.052),
              bp(ang + sw * 0.5, 0.94, 0.058),
              bp(ang + sw, 1.24 + (i % 2) * 0.05, 0.048),
            ],
            0.078,
            0.042,
            0.56,
            18,
            12
          ),
          hairM
        );
      });
    }

    return ch;
  }

  /* ============================================================
     6. TIỆN ÍCH TEXTURE, TRÁI TIM 3D & ĐẠO CỤ
     ============================================================ */
  function canvasTex(draw, size = 128, isSRGB = true) {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    draw(c.getContext("2d"), size);
    const tx = new T.CanvasTexture(c);
    if (isSRGB) tx.encoding = T.sRGBEncoding;
    return tx;
  }
  const texCache = {};
  const emojiTex = (e) =>
    texCache[e] ||
    (texCache[e] = canvasTex((g, s) => {
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.font = `${s * 0.76}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`;
      g.fillText(e, s / 2, s / 2 + s * 0.04);
    }));
  const glowTex = canvasTex(
    (g, s) => {
      const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      r.addColorStop(0, "rgba(255,255,255,1)");
      r.addColorStop(0.35, "rgba(255,255,255,.48)");
      r.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = r;
      g.fillRect(0, 0, s, s);
    },
    128,
    false
  );
  const shadowTex = canvasTex(
    (g, s) => {
      const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      r.addColorStop(0, "rgba(16,5,28,.55)");
      r.addColorStop(0.6, "rgba(16,5,28,.18)");
      r.addColorStop(1, "rgba(16,5,28,0)");
      g.fillStyle = r;
      g.fillRect(0, 0, s, s);
    },
    128,
    false
  );

  function sprite(tex, size, color = 0xffffff, additive = false) {
    const s = new T.Sprite(
      new T.SpriteMaterial({
        map: tex,
        color,
        transparent: true,
        depthWrite: false,
        blending: additive ? T.AdditiveBlending : T.NormalBlending,
      })
    );
    s.scale.setScalar(size);
    return s;
  }
  const emoji = (e, size) => sprite(emojiTex(e), size);

  function blob(parent, x, z, size = 1.1) {
    const m = new T.Mesh(
      geo("plane1", () => new T.PlaneGeometry(1, 1)),
      new T.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
      })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.004, z);
    m.scale.setScalar(size);
    parent.add(m);
    return m;
  }

  function heartGeo() {
    return geo("heart3d", () => {
      const s = new T.Shape();
      s.moveTo(0, 0.25);
      s.bezierCurveTo(0, 0.25, -0.05, 0.5, -0.27, 0.5);
      s.bezierCurveTo(-0.58, 0.5, -0.58, 0.14, -0.58, 0.14);
      s.bezierCurveTo(-0.58, -0.07, -0.36, -0.3, 0, -0.5);
      s.bezierCurveTo(0.36, -0.3, 0.58, -0.07, 0.58, 0.14);
      s.bezierCurveTo(0.58, 0.14, 0.58, 0.5, 0.27, 0.5);
      s.bezierCurveTo(0.05, 0.5, 0, 0.25, 0, 0.25);
      const g = new T.ExtrudeGeometry(s, {
        depth: 0.16,
        bevelEnabled: true,
        bevelSegments: 12,
        bevelSize: 0.1,
        bevelThickness: 0.1,
        curveSegments: 32,
      });
      g.center();
      return g;
    });
  }
  const heartMat = new T.MeshPhysicalMaterial({
    color: 0xff266e,
    emissive: 0x6e0029,
    emissiveIntensity: 0.42,
    roughness: 0.1,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.3,
  });
  function bigHeart(size) {
    const m = new T.Mesh(heartGeo(), heartMat);
    m.scale.setScalar(size);
    m.castShadow = true;
    const g = new T.Group();
    g.add(m);
    const glow = sprite(glowTex, size * 3.2, 0xff5c9a, true);
    glow.material.opacity = 0.5;
    g.add(glow);
    return g;
  }

  /* ---------------- Biểu cảm & Động tác ---------------- */
  function setFace(ch, mode) {
    if (ch.faceMode !== mode && ch.faces[mode]) {
      ch.faceMode = mode;
      ch.headMat.map = ch.faces[mode];
      ch.headMat.needsUpdate = true;
    }
  }
  function setHappy(ch, happy) {
    if (happy) setFace(ch, "happy");
    else if (ch.faceMode === "happy") setFace(ch, "normal");
  }

  function rest(ch, t) {
    const s = ch.baseScale;
    ch.arms.forEach((a) => {
      a.g.rotation.set(0, 0, a.sx * 0.29);
    });
    ch.legs.forEach((l) => l.rotation.set(0, 0, 0));
    ch.neck.rotation.set(0, 0, Math.sin(t * 1.3 + ch.seed) * 0.038);
    ch.rig.position.set(0, 0, 0);
    ch.rig.rotation.set(0, 0, 0);
    ch.rig.scale.set(s, s * (1 + Math.sin(t * 2.2 + ch.seed) * 0.012), s);
    const bt = (t + ch.seed * 2.7) % 4.2;
    setFace(ch, bt < 0.14 ? "blink" : "normal");
    ch.hairSway.forEach((h) => {
      h.rotation.z = Math.sin(t * 1.7 + ch.seed) * 0.032;
      h.rotation.x = Math.sin(t * 1.3 + ch.seed) * 0.022;
    });
  }
  function walk(ch, t, speed = 6, amt = 0.42) {
    const s = Math.sin(t * speed);
    ch.legs[0].rotation.x = s * amt;
    ch.legs[1].rotation.x = -s * amt;
    ch.arms[0].g.rotation.x = -s * amt * 0.72;
    ch.arms[1].g.rotation.x = s * amt * 0.72;
    ch.rig.position.y = Math.abs(Math.cos(t * speed)) * 0.04;
  }
  function wave(ch, idx, t, k = 1) {
    const a = ch.arms[idx];
    a.g.rotation.z = a.sx * (0.18 + (2.38 + Math.sin(t * 11) * 0.25 - 0.18) * k);
    a.g.rotation.x = -0.15 * k;
  }
  function talk(ch, t) {
    setFace(ch, Math.sin(t * 13) > -0.15 ? "talk" : "normal");
  }
  const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
  const backOut = (x) => {
    if (x <= 0) return 0.0001;
    if (x >= 1) return 1;
    const c = 1.82;
    return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
  };
  const win = (c, a, b, f = 0.45) => ease((c - a) / f) * (1 - ease((c - b) / f));

  /* ---------------- Đạo cụ 3D tinh xảo ---------------- */
  function addHat(ch) {
    const g = new T.Group();
    g.position.set(0, 0.37, -0.03);
    g.rotation.set(-0.22, 0, ch.kind === "girl" ? -0.12 : 0.12);
    ch.skull.add(g);
    const hatCone = latheGeo("santa_cone", [
      [0.44, 0.0],
      [0.37, 0.22],
      [0.24, 0.44],
      [0.07, 0.6],
      [0.01, 0.63],
    ]);
    part(g, hatCone, MCloth(0xd92139, 0.76));
    part(g, TOR(0.435, 0.082), MCloth(0xffffff, 0.88), null, null, [Math.PI / 2, 0, 0]);
    part(g, SPH(), MCloth(0xffffff, 0.88), [0, 0.64, -0.03], 0.095);
    if (ch.spikes) ch.spikes.visible = false;
    if (ch.bow) ch.bow.visible = false;
    return g;
  }
  function addScarf(ch, color) {
    const g = new T.Group();
    ch.rig.add(g);
    const m = MCloth(color, 0.82);
    part(g, TOR(0.155, 0.056), m, [0, 1.03, 0.01], null, [Math.PI / 2, 0, 0]);
    part(g, CAP(0.048, 0.19), m, [0.085, 0.88, 0.18], null, [0.16, 0, 0.14]);
    return g;
  }
  function addHeadphones(ch, color = 0xff6b9d) {
    const g = new T.Group();
    ch.skull.add(g);
    const m = MGloss(color);
    part(g, TOR(0.54, 0.026, Math.PI * 1.02), m, [0, 0.02, 0], null, [0, 0, -0.03]);
    [-1, 1].forEach((sx) => {
      part(g, CYL(0.11, 0.11, 0.07), m, [sx * 0.535, -0.05, 0.01], null, [0, 0, Math.PI / 2]);
      part(g, TOR(0.09, 0.022), MCloth(0xffffff, 0.7), [sx * 0.5, -0.05, 0.01], null, [0, Math.PI / 2, 0]);
    });
    return g;
  }
  function addPhone(hand) {
    const g = new T.Group();
    g.position.set(0, -0.045, 0.068);
    hand.add(g);
    part(g, BOX(0.098, 0.168, 0.016), MGloss(0x1b1824));
    const sc = new T.Mesh(
      geo("scr_pl", () => new T.PlaneGeometry(0.084, 0.148)),
      MB(0xa8e0ff)
    );
    sc.position.z = 0.009;
    g.add(sc);
    return g;
  }
  // Chiếc MacBook 3D vỏ nhôm bạc chuẩn Apple (có bàn phím, trackpad, logo táo mặt lưng & màn hình 2 trạng thái Đang sửa / Đã xong!)
  function makeMacBook() {
    const g = new T.Group();
    const aluM = phys("mac_alu", {
      color: 0xdbe1ec,
      roughness: 0.24,
      metalness: 0.65,
      clearcoat: 0.45,
      clearcoatRoughness: 0.22,
      envMapIntensity: 1.15,
    });
    const darkM = MCloth(0x171923, 0.45);
    const padM = MGloss(0xc4ccd9);

    // Thân máy nhôm nguyên khối unibody + rãnh mở nắp phía trước
    part(g, BOX(0.58, 0.022, 0.39), aluM, [0, 0.011, 0]);
    part(g, BOX(0.088, 0.008, 0.012), MCloth(0x6b7285, 0.5), [0, 0.017, 0.192], null, null, false);
    part(g, BOX(0.185, 0.004, 0.115), padM, [0, 0.0225, 0.118], null, null, false);

    // Bàn phím QWERTY đen mờ vẽ nét chi tiết
    const kbTex =
      texCache.mac_kb ||
      (texCache.mac_kb = canvasTex((c, s) => {
        c.fillStyle = "#181a24";
        c.fillRect(0, 0, s, s);
        c.fillStyle = "#2b2f3f";
        const rows = 5;
        const cols = 13;
        const padX = s * 0.04,
          padY = s * 0.08;
        const cellW = (s - padX * 2) / cols;
        const cellH = (s - padY * 2) / rows;
        for (let r = 0; r < rows; r++) {
          for (let col = 0; col < cols; col++) {
            if (r === 4 && col >= 4 && col <= 8) continue;
            c.fillRect(
              padX + col * cellW + 2,
              padY + r * cellH + 3,
              cellW - 4,
              cellH - 6
            );
          }
        }
        // Thanh Spacebar
        c.fillRect(padX + 4 * cellW + 2, padY + 4 * cellH + 3, cellW * 5 - 4, cellH - 6);
      }, 256));
    const kbMesh = new T.Mesh(
      geo("mac_kb_pl", () => new T.PlaneGeometry(0.49, 0.19)),
      new T.MeshBasicMaterial({ map: kbTex })
    );
    kbMesh.rotation.x = -Math.PI / 2;
    kbMesh.position.set(0, 0.0235, -0.032);
    g.add(kbMesh);

    // Thanh bản lề đen giữa thân và màn hình
    part(g, CYL(0.011, 0.011, 0.42), darkM, [0, 0.024, -0.192], null, [0, 0, Math.PI / 2], false);

    // Màn hình macOS 2 trạng thái (đang chẩn đoán sửa máy vs đã sửa xong kèm trái tim!)
    const makeScreenTex = (key, fixed) =>
      texCache[key] ||
      (texCache[key] = (() => {
        const cv = document.createElement("canvas");
        cv.width = 512;
        cv.height = 320;
        const c = cv.getContext("2d");
        const bg = c.createLinearGradient(0, 0, 512, 320);
        if (!fixed) {
          bg.addColorStop(0, "#101b38");
          bg.addColorStop(1, "#1e3a6e");
        } else {
          bg.addColorStop(0, "#2f1b5e");
          bg.addColorStop(0.55, "#b34689");
          bg.addColorStop(1, "#ff9a9e");
        }
        c.fillStyle = bg;
        c.fillRect(0, 0, 512, 320);

        // Thanh menu bar macOS trên cùng
        c.fillStyle = "rgba(12,14,24,0.45)";
        c.fillRect(0, 0, 512, 24);
        c.fillStyle = "#ffffff";
        c.beginPath();
        c.arc(20, 12, 5, 0, Math.PI * 2);
        c.fill();

        // Cửa sổ macOS ở giữa
        c.fillStyle = fixed ? "rgba(255,255,255,0.22)" : "rgba(16,24,42,0.88)";
        c.fillRect(72, 52, 368, 204);
        // 3 chấm traffic lights đỏ - vàng - xanh
        ["#ff5f56", "#ffbd2e", "#27c93f"].forEach((col, i) => {
          c.fillStyle = col;
          c.beginPath();
          c.arc(92 + i * 18, 68, 5.5, 0, Math.PI * 2);
          c.fill();
        });

        if (!fixed) {
          // Biểu tượng bánh răng / sửa lỗi & thanh tiến trình cyan
          c.strokeStyle = "#6ad8ff";
          c.lineWidth = 7;
          c.beginPath();
          c.arc(256, 134, 28, 0, Math.PI * 1.65);
          c.stroke();
          c.fillStyle = "#a8e6ff";
          c.font = "bold 22px sans-serif";
          c.textAlign = "center";
          c.fillText("FIXING macOS...", 256, 198);
          c.fillStyle = "rgba(255,255,255,0.18)";
          c.fillRect(128, 216, 256, 16);
          c.fillStyle = "#5ee7ff";
          c.fillRect(128, 216, 168, 16);
        } else {
          // Vòng tròn xanh tích V thành công + trái tim hồng
          c.fillStyle = "#34d399";
          c.beginPath();
          c.arc(232, 140, 32, 0, Math.PI * 2);
          c.fill();
          c.strokeStyle = "#ffffff";
          c.lineWidth = 8;
          c.lineCap = "round";
          c.lineJoin = "round";
          c.beginPath();
          c.moveTo(217, 141);
          c.lineTo(228, 152);
          c.lineTo(249, 128);
          c.stroke();

          c.fillStyle = "#ff4f8b";
          c.font = "bold 54px sans-serif";
          c.textAlign = "center";
          c.fillText("♥", 294, 158);
          c.fillStyle = "#ffffff";
          c.font = "bold 22px sans-serif";
          c.fillText("READY! ♥", 256, 214);

          // Thanh Dock macOS phía dưới
          c.fillStyle = "rgba(255,255,255,0.28)";
          c.fillRect(136, 276, 240, 28);
          ["#60a5fa", "#fb7185", "#34d399", "#fbbf24", "#c084fc", "#f472b6"].forEach((col, i) => {
            c.fillStyle = col;
            c.fillRect(150 + i * 36, 281, 22, 18);
          });
        }
        const tx = new T.CanvasTexture(cv);
        tx.encoding = T.sRGBEncoding;
        return tx;
      })());

    const texFixing = makeScreenTex("mac_scr_fix", false);
    const texFixed = makeScreenTex("mac_scr_ok", true);

    // Nắp màn hình nghiêng 108°
    const lid = new T.Group();
    lid.position.set(0, 0.024, -0.192);
    lid.rotation.x = -0.32;
    g.add(lid);
    part(lid, BOX(0.58, 0.38, 0.013), aluM, [0, 0.19, 0]);
    part(lid, BOX(0.556, 0.358, 0.006), darkM, [0, 0.19, 0.005], null, null, false);
    // Tai thỏ (Notch) đặc trưng MacBook đời mới
    part(lid, BOX(0.078, 0.018, 0.004), darkM, [0, 0.358, 0.009], null, null, false);

    const screenMat = new T.MeshBasicMaterial({ map: texFixing });
    const screenMesh = new T.Mesh(
      geo("mac_scr_pl", () => new T.PlaneGeometry(0.525, 0.334)),
      screenMat
    );
    screenMesh.position.set(0, 0.188, 0.009);
    lid.add(screenMesh);

    // Logo trái táo sáng bóng mặt lưng nắp nhôm MacBook
    const logoM = MGloss(0xf4f7fc);
    part(lid, SPH(), logoM, [0, 0.19, -0.0075], [0.036, 0.038, 0.004], null, false);
    part(lid, SPH(), aluM, [0.028, 0.196, -0.0085], [0.014, 0.015, 0.004], null, false);
    part(lid, SPH(), logoM, [0.008, 0.236, -0.0075], [0.009, 0.015, 0.004], [0, 0, -0.45], false);

    g.userData = {
      lid,
      screenMat,
      isFixed: false,
      setFixed(val) {
        if (this.isFixed !== val) {
          this.isFixed = val;
          screenMat.map = val ? texFixed : texFixing;
          screenMat.needsUpdate = true;
        }
      },
    };
    return g;
  }

  // Tua-vít sửa máy tính mini tinh xảo (cầm tay hoặc đặt trên bàn cạnh MacBook)
  function makeScrewdriver() {
    const g = new T.Group();
    part(g, CYL(0.015, 0.015, 0.12), MGloss(0x3a6df0), [0, 0, 0], null, null, false);
    part(g, CYL(0.016, 0.016, 0.024), MGloss(0x1f2538), [0, -0.025, 0], null, null, false);
    part(g, CYL(0.0045, 0.0045, 0.1), MGloss(0xe2e8f4), [0, 0.105, 0], null, null, false);
    return g;
  }

  // Hộp bắp rang bơ rạp chiếu phim sọc đỏ-trắng + từng hạt bắp bơ vàng phồng 3D
  function makePopcornBucket() {
    const g = new T.Group();
    const popTex =
      texCache.pop_stripe ||
      (texCache.pop_stripe = canvasTex((c, s) => {
        c.fillStyle = "#fff8f0";
        c.fillRect(0, 0, s, s);
        const stripes = 12;
        const sw = s / stripes;
        c.fillStyle = "#d92338";
        for (let i = 0; i < stripes; i += 2) c.fillRect(i * sw, 0, sw, s);
        // Nhãn rạp phim màu vàng kem ở giữa thân hộp
        c.fillStyle = "#fff5d6";
        c.fillRect(s * 0.24, s * 0.34, s * 0.52, s * 0.32);
        c.strokeStyle = "#d99b26";
        c.lineWidth = 6;
        c.strokeRect(s * 0.26, s * 0.36, s * 0.48, s * 0.28);
        c.fillStyle = "#c81e32";
        c.font = "bold 30px sans-serif";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText("POPCORN", s * 0.5, s * 0.5);
      }, 256));

    const bucketM = phys("pop_bucket", {
      map: popTex,
      roughness: 0.42,
      metalness: 0.02,
      clearcoat: 0.18,
    });
    part(g, CYL(0.145, 0.105, 0.26), bucketM, [0, 0.13, 0]);
    part(g, TOR(0.145, 0.012), MCloth(0xfff5e8, 0.45), [0, 0.258, 0], null, [Math.PI / 2, 0, 0], false);

    // Đỉnh bắp rang bơ vàng ươm 3D vun đầy miệng hộp
    const kMat1 = MCloth(0xffe799, 0.62, 0xfff8dc);
    const kMat2 = MCloth(0xffd263, 0.58, 0xfff0b8);
    const kernels = [
      [0, 0.285, 0, 0.044],
      [-0.068, 0.272, 0.045, 0.038],
      [0.072, 0.272, 0.04, 0.039],
      [-0.055, 0.27, -0.058, 0.037],
      [0.06, 0.268, -0.052, 0.038],
      [0.0, 0.275, 0.082, 0.036],
      [0.0, 0.27, -0.082, 0.036],
      [-0.092, 0.262, -0.005, 0.033],
      [0.092, 0.264, -0.008, 0.034],
      [-0.032, 0.304, 0.025, 0.035],
      [0.036, 0.302, -0.018, 0.036],
      [0.008, 0.318, 0.006, 0.034],
      [-0.04, 0.295, -0.03, 0.031],
      [0.044, 0.292, 0.042, 0.032],
    ];
    kernels.forEach(([x, y, z, r], i) =>
      part(g, SPH(), i % 2 ? kMat1 : kMat2, [x, y, z], [r * 1.15, r * 0.92, r], [i, i * 0.7, 0], false)
    );
    return g;
  }

  // Ly nước ngọt rạp chiếu phim có nắp & ống hút cắm gọn trong khay gác tay
  function makeCinemaDrink(color = 0xd92644) {
    const g = new T.Group();
    part(g, CYL(0.062, 0.046, 0.175), MGloss(color), [0, 0.088, 0]);
    part(g, CYL(0.066, 0.066, 0.018), MGloss(0xf4f6fa), [0, 0.178, 0], null, null, false);
    part(g, CYL(0.007, 0.007, 0.09), MGloss(0xff5c8a), [0.008, 0.222, 0.006], null, [0.12, 0, -0.08], false);
    return g;
  }

  // Hàng ghế đôi nhung đỏ rạp chiếu phim (gồm 2 ghế liền nhau, đệm tựa đầu êm & 3 tay vịn có khay nước)
  function makeCinemaCoupleSeats(dark = false) {
    const g = new T.Group();
    const velvet = MCloth(dark ? 0x521226 : 0xa31b3f, 0.82, dark ? 0x803048 : 0xff7da6);
    const trim = MCloth(dark ? 0x1a1224 : 0x2a1d38, 0.58);

    [-0.56, 0.56].forEach((sx) => {
      // Đệm ngồi dày êm
      part(g, BOX(0.8, 0.13, 0.62), velvet, [sx, 0.39, 0.08]);
      part(g, CYL(0.065, 0.065, 0.8), velvet, [sx, 0.39, 0.39], null, [0, 0, Math.PI / 2], false);
      // Tựa lưng cao + gối tựa đầu tròn kiểu ghế rạp hiện đại
      part(g, BOX(0.78, 0.92, 0.16), velvet, [sx, 0.92, -0.22], null, [-0.1, 0, 0]);
      part(g, CYL(0.085, 0.085, 0.78), velvet, [sx, 1.38, -0.27], null, [0, 0, Math.PI / 2], false);
      // Chân ghế chắc chắn
      part(g, BOX(0.1, 0.34, 0.44), trim, [sx, 0.17, -0.02], null, null, false);
    });

    // 3 tay vịn (trái, giữa, phải) kèm khay giữ ly nước
    [-1.02, 0, 1.02].forEach((ax) => {
      part(g, BOX(0.11, 0.28, 0.56), trim, [ax, 0.52, 0.04], null, null, false);
      part(g, BOX(0.13, 0.045, 0.6), velvet, [ax, 0.665, 0.06], null, null, false);
      if (ax !== 0) {
        part(g, CYL(0.072, 0.066, 0.055), trim, [ax, 0.68, 0.3], null, null, false);
      }
    });
    return g;
  }

  // Chai bia xanh quán nhậu + ly bia bọt vàng + đĩa đồ nướng nghi ngút khói (Cảnh 4)
  function makeBeerBottle() {
    const g = new T.Group();
    const glassM = MGloss(0x1f7a38);
    part(g, CYL(0.036, 0.038, 0.145), glassM, [0, 0.072, 0]);
    part(g, CYL(0.015, 0.036, 0.055), glassM, [0, 0.172, 0]);
    part(g, CYL(0.014, 0.015, 0.06), glassM, [0, 0.228, 0]);
    part(g, CYL(0.016, 0.016, 0.014), MGloss(0xe8eef6), [0, 0.262, 0], null, null, false);
    // Nhãn chai bia trắng viền vàng đỏ nổi bật
    part(g, CYL(0.0375, 0.0375, 0.055), MCloth(0xfff6e5, 0.5), [0, 0.075, 0], null, null, false);
    part(g, CYL(0.038, 0.038, 0.012), MGloss(0xd92638), [0, 0.095, 0], null, null, false);
    return g;
  }

  function makeBeerMug() {
    const g = new T.Group();
    // Ly bia vàng hổ phách + quai cầm + bọt trắng bông 3D
    part(g, CYL(0.052, 0.044, 0.125), MGloss(0xf0a524), [0, 0.062, 0]);
    part(g, CYL(0.054, 0.052, 0.022), MCloth(0xfffaf2, 0.72), [0, 0.126, 0], null, null, false);
    [
      [0, 0.142, 0, 0.028],
      [-0.028, 0.138, 0.016, 0.022],
      [0.028, 0.138, -0.012, 0.022],
      [0.01, 0.14, 0.026, 0.02],
      [-0.012, 0.14, -0.026, 0.02],
    ].forEach(([x, y, z, r]) => part(g, SPH(), MCloth(0xffffff, 0.78), [x, y, z], r, null, false));
    part(g, TOR(0.028, 0.0085), MGloss(0xe2eef8), [0.054, 0.065, 0], null, null, false);
    return g;
  }

  function makeGrillPlate() {
    const g = new T.Group();
    // Chảo / đĩa gang đen đựng đồ nhắm nướng xèo xèo + hành lá
    part(g, CYL(0.185, 0.165, 0.024), MCloth(0x1f222b, 0.55), [0, 0.012, 0]);
    part(g, TOR(0.182, 0.01), MCloth(0x2d313d, 0.48), [0, 0.024, 0], null, [Math.PI / 2, 0, 0], false);
    const meatM1 = MGloss(0xb84a27);
    const meatM2 = MGloss(0xd96b2b);
    const vegM = MCloth(0x3ba856, 0.6);
    [
      [-0.065, 0.032, -0.03, 0.038, 0.022, 0.03],
      [0.055, 0.032, -0.045, 0.04, 0.022, 0.028],
      [0.0, 0.034, 0.025, 0.044, 0.024, 0.032],
      [-0.075, 0.03, 0.05, 0.034, 0.02, 0.028],
      [0.078, 0.03, 0.042, 0.036, 0.02, 0.028],
    ].forEach(([x, y, z, sx, sy, sz], i) =>
      part(g, SPH(), i % 2 ? meatM1 : meatM2, [x, y, z], [sx, sy, sz], [0, i * 0.8, 0], false)
    );
    [
      [-0.02, 0.044, -0.05],
      [0.04, 0.044, 0.01],
      [-0.045, 0.044, 0.02],
      [0.02, 0.045, 0.065],
    ].forEach(([x, y, z]) => part(g, SPH(), vegM, [x, y, z], [0.02, 0.012, 0.016], null, false));
    return g;
  }

  // Vợt cầu lông 3D (cán quấn grip, thân carbon, khung bầu dục + lưới cước đan) & Quả cầu lông vũ (Cảnh 2)
  function makeRacket(frameHex = 0x38bdf8, gripHex = 0x1e2230) {
    const g = new T.Group();
    // Cán cầm & nắp đáy cán
    part(g, CYL(0.017, 0.019, 0.16), MCloth(gripHex, 0.72), [0, 0.08, 0], null, null, false);
    part(g, CYL(0.02, 0.02, 0.016), MGloss(frameHex), [0, 0.005, 0], null, null, false);
    // Thân vợt thanh mảnh & khớp chữ T
    part(g, CYL(0.0055, 0.0065, 0.23), MGloss(0x2a2f40), [0, 0.27, 0], null, null, false);
    part(g, BOX(0.024, 0.018, 0.014), MGloss(frameHex), [0, 0.385, 0], null, null, false);

    // Khung mặt vợt hình bầu dục
    part(g, TOR(0.13, 0.0105), MGloss(frameHex), [0, 0.535, 0], [0.85, 1.16, 0.85], null, false);

    // Mặt lưới cước đan trong suốt vẽ bằng canvas
    const strTex =
      texCache.racket_str ||
      (texCache.racket_str = canvasTex((c, s) => {
        c.clearRect(0, 0, s, s);
        c.strokeStyle = "rgba(255,255,255,0.72)";
        c.lineWidth = 3;
        const n = 9;
        for (let i = 1; i < n; i++) {
          const p = (i / n) * s;
          c.beginPath();
          c.moveTo(p, 0);
          c.lineTo(p, s);
          c.stroke();
          c.beginPath();
          c.moveTo(0, p);
          c.lineTo(s, p);
          c.stroke();
        }
      }, 128));
    const strMesh = new T.Mesh(
      DISC(0.125, 24),
      new T.MeshBasicMaterial({
        map: strTex,
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false,
      })
    );
    strMesh.position.set(0, 0.535, 0);
    strMesh.scale.set(0.84, 1.15, 1);
    g.add(strMesh);
    return g;
  }

  function makeShuttlecock() {
    const g = new T.Group();
    // Đế bần trắng tròn + viền đỏ đặc trưng quả cầu lông (mũi hướng về -Y để dễ xoay theo hướng bay)
    part(g, SPH(), MCloth(0xfffaf2, 0.5), [0, -0.02, 0], [0.036, 0.038, 0.036], null, false);
    part(g, CYL(0.035, 0.036, 0.014), MGloss(0xe63956), [0, 0.002, 0], null, null, false);
    // Tán lông vũ trắng xoè hình nón ngược
    const fTex =
      texCache.shuttle_f ||
      (texCache.shuttle_f = canvasTex((c, s) => {
        c.fillStyle = "#ffffff";
        c.fillRect(0, 0, s, s);
        c.strokeStyle = "rgba(180,192,215,0.85)";
        c.lineWidth = 4;
        for (let i = 0; i < 16; i++) {
          const x = (i / 16) * s;
          c.beginPath();
          c.moveTo(x, 0);
          c.lineTo(x, s);
          c.stroke();
        }
        c.fillStyle = "rgba(220,230,245,0.65)";
        c.fillRect(0, s * 0.42, s, 6);
        c.fillRect(0, s * 0.72, s, 6);
      }, 128));
    const skirtM = new T.MeshPhysicalMaterial({
      map: fTex,
      roughness: 0.45,
      side: T.DoubleSide,
    });
    part(g, CYL(0.072, 0.034, 0.115, true), skirtM, [0, 0.066, 0], null, null, false);
    return g;
  }

  // Ly trà sữa kem-vàng đồng có ống hút (đúng chiếc ly Katinat ViHạnh cầm trong ảnh!)
  function makeMilkTeaCup() {
    const g = new T.Group();
    part(g, CYL(0.068, 0.052, 0.165), MCloth(0xf3dfc8, 0.42), [0, 0.082, 0]);
    part(g, CYL(0.053, 0.051, 0.018), MGloss(0xc99e52), [0, 0.01, 0]);
    part(g, CYL(0.072, 0.07, 0.018), MGloss(0xd8b16a), [0, 0.168, 0]);
    part(g, CYL(0.052, 0.064, 0.018), MGloss(0xe4c280), [0, 0.184, 0]);
    part(g, CYL(0.008, 0.008, 0.085), MGloss(0xf7efe6), [0.01, 0.22, 0.01], null, [0.12, 0, -0.08]);
    return g;
  }
  function makeCup(color = 0xffffff) {
    const g = new T.Group();
    part(g, CYL(0.07, 0.055, 0.12), MGloss(color), [0, 0.06, 0]);
    part(g, CYL(0.062, 0.062, 0.006), MB(0x6b3e26), [0, 0.116, 0], null, null, false);
    part(g, TOR(0.032, 0.011), MGloss(color), [0.074, 0.065, 0]);
    return g;
  }
  function makeRamen(color = 0xff7c9c) {
    const g = new T.Group();
    part(g, CYL(0.125, 0.072, 0.105), MGloss(color), [0, 0.052, 0]);
    part(g, CYL(0.114, 0.114, 0.01), MB(0xf6c97a), [0, 0.098, 0], null, null, false);
    part(g, SPH(), MB(0xffffff), [0.032, 0.105, 0.02], [0.034, 0.014, 0.026], null, false);
    part(g, SPH(), MB(0xffaa22), [0.032, 0.11, 0.02], [0.015, 0.01, 0.015], null, false);
    return g;
  }
  function makeUmbrella() {
    const g = new T.Group();
    const dome = geo(
      "umb_dome",
      () => new T.SphereGeometry(0.96, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.44)
    );
    const dm = new T.MeshPhysicalMaterial({
      color: 0x82ccff,
      roughness: 0.28,
      clearcoat: 0.6,
      side: T.DoubleSide,
    });
    part(g, dome, dm, [0, 1.24, 0]);
    part(g, CONE(0.028, 0.09), MGloss(0xffffff), [0, 2.24, 0]);
    part(g, CYL(0.016, 0.016, 1.48), MGloss(0xe8eef8), [0, 1.42, 0]);
    part(g, TOR(0.06, 0.016, Math.PI), MGloss(0xff7aa8), [0.06, 0.68, 0], null, [0, 0, Math.PI]);
    return g;
  }
  function makeTree() {
    const g = new T.Group();
    part(g, CYL(0.11, 0.13, 0.3), MCloth(0x7a4a2b, 0.85), [0, 0.15, 0]);
    [
      [0.76, 0.8, 0.58],
      [0.6, 0.7, 1.02],
      [0.42, 0.6, 1.42],
    ].forEach(([r, h, y]) => part(g, CONE(r, h), MCloth(0x258050, 0.76), [0, y, 0]));
    const star = part(
      g,
      geo("oct_star", () => new T.OctahedronGeometry(0.13, 0)),
      MB(0xffd86b),
      [0, 1.8, 0],
      null,
      null,
      false
    );
    const sg = sprite(glowTex, 0.92, 0xffd86b, true);
    sg.position.set(0, 1.8, 0);
    g.add(sg);
    const cols = [0xff3b6b, 0xffd86b, 0x6ad8ff, 0xfff4fa];
    const lights = [];
    for (let i = 0; i < 24; i++) {
      const y = 0.34 + (i / 24) * 1.28,
        r = (1 - (y - 0.28) / 1.58) * 0.68,
        a = i * 2.399;
      const m = part(
        g,
        SPH(),
        MB(cols[i % 4]),
        [Math.cos(a) * r, y, Math.sin(a) * r],
        0.044,
        null,
        false
      );
      lights.push(m);
    }
    g.userData = { star, lights };
    return g;
  }
  function makeGift(color, ribbon, s = 0.28) {
    const g = new T.Group();
    part(g, BOX(s, s, s), MCloth(color, 0.55), [0, s / 2, 0]);
    part(g, BOX(s + 0.012, s + 0.012, s * 0.18), MGloss(ribbon), [0, s / 2, 0], null, null, false);
    part(g, BOX(s * 0.18, s + 0.012, s + 0.012), MGloss(ribbon), [0, s / 2, 0], null, null, false);
    part(g, TOR(0.048, 0.016), MGloss(ribbon), [0.038, s + 0.028, 0], null, [0, 0, 0.6], false);
    part(g, TOR(0.048, 0.016), MGloss(ribbon), [-0.038, s + 0.028, 0], null, [0, 0, -0.6], false);
    return g;
  }
  function makeSnow(n, w, h, d) {
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (Math.random() - 0.5) * w;
      pos[i * 3 + 1] = Math.random() * h;
      pos[i * 3 + 2] = (Math.random() - 0.5) * d;
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(pos, 3));
    const p = new T.Points(
      g,
      new T.PointsMaterial({
        map: glowTex,
        size: 0.082,
        transparent: true,
        depthWrite: false,
        color: 0xffffff,
      })
    );
    p.userData = { h };
    return p;
  }
  function stepSnow(p, dt, t) {
    const a = p.geometry.attributes.position;
    for (let i = 0; i < a.count; i++) {
      let y = a.getY(i) - dt * (0.28 + (i % 5) * 0.06);
      if (y < 0.05) y += p.userData.h;
      a.setY(i, y);
      a.setX(i, a.getX(i) + Math.sin(t + i) * dt * 0.08);
    }
    a.needsUpdate = true;
  }

  /* ============================================================
     7. ÁNH SÁNG ĐIỆN ẢNH 3 ĐIỂM & CÁC CẢNH PHIM
     ============================================================ */
  const views = [];
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  addEventListener("mousemove", (e) => {
    mouse.x = (e.clientX / innerWidth) * 2 - 1;
    mouse.y = (e.clientY / innerHeight) * 2 - 1;
  });

  function baseScene(warmth = 1) {
    const scene = new T.Scene();
    if (studioEnv) scene.environment = studioEnv;

    const hemi = new T.HemisphereLight(0xfff5fa, 0x3b2858, 0.55);
    scene.add(hemi);

    const key = new T.DirectionalLight(warmth > 0.5 ? 0xfff3e8 : 0xdde8ff, 1.05);
    key.position.set(2.6, 4.6, 4.2);
    key.castShadow = true;
    key.shadow.mapSize.set(512, 512);
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 14;
    key.shadow.camera.left = -2.5;
    key.shadow.camera.right = 2.5;
    key.shadow.camera.top = 3.0;
    key.shadow.camera.bottom = -0.4;
    key.shadow.bias = -0.0012;
    scene.add(key);

    const fill = new T.DirectionalLight(0xd4c6ff, 0.36);
    fill.position.set(-3.4, 2.2, 3.2);
    scene.add(fill);

    const rim = new T.DirectionalLight(0xff84b8, 0.88);
    rim.position.set(-2.6, 3.2, -4.0);
    scene.add(rim);

    const rim2 = new T.DirectionalLight(0xffd685, 0.45);
    rim2.position.set(3.0, 2.4, -3.4);
    scene.add(rim2);

    scene.userData = { hemi, key, fill, rim };
    return scene;
  }

  function pair(scene, bx, gx, bRot = 0, gRot = 0) {
    const B = makeChar("boy"),
      G = makeChar("girl");
    B.root.position.x = bx;
    B.root.rotation.y = bRot;
    G.root.position.x = gx;
    G.root.rotation.y = gRot;
    scene.add(B.root, G.root);
    B.shadowBlob = blob(scene, bx, 0, 1.08);
    G.shadowBlob = blob(scene, gx, 0, 1.04);
    return [B, G];
  }

  function popIn(v, chars) {
    chars.forEach((c, i) => {
      c.root.scale.setScalar(backOut(v.appear * 1.35 - i * 0.16));
      if (c.shadowBlob) {
        c.shadowBlob.position.x = c.root.position.x;
        c.shadowBlob.position.z = c.root.position.z;
      }
    });
  }

  let castPose = "auto";
  window.setCastPose = function (mode) {
    castPose = mode || "auto";
    document.querySelectorAll("[data-pose]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.pose === castPose);
    });
  };

  const SCENES = {
    /* ---------- Sân khấu Nhân vật chính ---------- */
    cast(v) {
      const s = v.scene;
      const turn = new T.Group();
      s.add(turn);

      const stageTop = part(
        turn,
        CYL(1.78, 1.9, 0.22),
        MCloth(0x22163b, 0.48),
        [0, -0.11, 0]
      );
      stageTop.receiveShadow = true;
      const ring = new T.Mesh(TOR(1.81, 0.024), MB(0xff5c9a));
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.004;
      turn.add(ring);
      const ring2 = new T.Mesh(TOR(1.34, 0.013), MB(0xffd27a));
      ring2.rotation.x = Math.PI / 2;
      ring2.position.y = 0.004;
      turn.add(ring2);

      const [B, G] = pair(turn, -0.68, 0.68, 0.16, -0.16);
      const heart = bigHeart(0.3);
      heart.position.set(0, 2.34, 0);
      turn.add(heart);

      const cone = new T.Mesh(
        CYL(0.42, 2.08, 4.4, true),
        new T.MeshBasicMaterial({
          color: 0xffe4f2,
          transparent: true,
          opacity: 0.052,
          depthWrite: false,
          side: T.DoubleSide,
          blending: T.AdditiveBlending,
        })
      );
      cone.position.y = 2.1;
      s.add(cone);

      const sparkles = [];
      for (let i = 0; i < 16; i++) {
        const sp = sprite(glowTex, 0.12, i % 2 ? 0xffd27a : 0xff8fb7, true);
        s.add(sp);
        sparkles.push(sp);
      }
      const miniHearts = [];
      for (let i = 0; i < 6; i++) {
        const mh = emoji(["💖", "💕", "✨"][i % 3], 0.25);
        mh.material.opacity = 0;
        turn.add(mh);
        miniHearts.push(mh);
      }

      v.camPos.set(0, 1.38, 5.85);
      v.target.set(0, 1.06, 0);

      let rotY = 0,
        vel = 0,
        drag = false,
        lx = 0,
        bx = -0.68,
        gx = 0.68;

      v.el.addEventListener("pointerdown", (e) => {
        if (e.target.closest("button")) return;
        drag = true;
        lx = e.clientX;
        try {
          v.el.setPointerCapture(e.pointerId);
        } catch (_) { }
      });
      v.el.addEventListener("pointermove", (e) => {
        if (!drag) return;
        vel = (e.clientX - lx) * 0.011;
        rotY += vel;
        lx = e.clientX;
      });
      const stopDrag = () => (drag = false);
      v.el.addEventListener("pointerup", stopDrag);
      v.el.addEventListener("pointercancel", stopDrag);

      v.update = (t, dt) => {
        if (!drag) {
          rotY += vel;
          vel *= 0.94;
          if (castPose === "dance") rotY += dt * 1.15;
          else rotY += (Math.sin(t * 0.32) * 0.22 - rotY) * 0.012;
        }
        turn.rotation.y = rotY;

        rest(B, t);
        rest(G, t + 1);

        let targetX = 0.66,
          showMini = 0;

        if (castPose === "hold") {
          targetX = 0.41;
          B.root.rotation.y = 0.22;
          G.root.rotation.y = -0.22;
          B.arms[1].g.rotation.set(0, 0, 0.46);
          G.arms[0].g.rotation.set(0, 0, -0.54);
          B.neck.rotation.y = 0.36;
          G.neck.rotation.y = -0.36;
          G.neck.rotation.z += 0.13;
          setHappy(B, true);
          setHappy(G, true);
          showMini = 1;
        } else if (castPose === "heart") {
          targetX = 0.43;
          B.root.rotation.y = 0.18;
          G.root.rotation.y = -0.18;
          B.arms[1].g.rotation.set(0, 0, 0.48);
          G.arms[0].g.rotation.set(0, 0, -0.56);
          B.arms[0].g.rotation.set(-0.2, 0, -2.5);
          G.arms[1].g.rotation.set(-0.2, 0, 2.5);
          const bounce = Math.abs(Math.sin(t * 5.2)) * 0.075;
          B.rig.position.y = G.rig.position.y = bounce;
          G.neck.rotation.z -= 0.11;
          B.neck.rotation.z += 0.09;
          setHappy(B, true);
          setHappy(G, true);
          showMini = 1;
        } else if (castPose === "dance") {
          targetX = 0.43;
          B.root.rotation.y = 0.62;
          G.root.rotation.y = -0.62;
          walk(B, t, 7, 0.34);
          walk(G, t + Math.PI * 0.5, 7, 0.34);
          B.arms[1].g.rotation.set(-0.48, 0, 0.45);
          G.arms[0].g.rotation.set(-0.48, 0, -0.52);
          wave(G, 1, t, 0.85);
          setHappy(B, true);
          setHappy(G, true);
          showMini = 1;
        } else {
          targetX = 0.66;
          B.root.rotation.y = 0.16;
          G.root.rotation.y = -0.16;
          const c = t % 10;
          if (v.appear < 1 || c < 2.6) wave(B, 0, t, win(c, 0, 2.6));
          if (c > 1.2 && c < 4.2) wave(G, 1, t + 0.4, win(c, 1.2, 4.2));
          const look = win(c, 5, 8.4);
          B.neck.rotation.y = 0.5 * look + mouse.sx * 0.3 * (1 - look);
          G.neck.rotation.y = -0.5 * look + mouse.sx * 0.3 * (1 - look);
          B.neck.rotation.x = mouse.sy * 0.12;
          G.neck.rotation.x = mouse.sy * 0.12;
          G.neck.rotation.z += -0.12 * look;
          if (look > 0.55) {
            setHappy(G, true);
            setHappy(B, true);
          }
          showMini = look;
        }

        bx += (-targetX - bx) * Math.min(1, dt * 7);
        gx += (targetX - gx) * Math.min(1, dt * 7);
        B.root.position.x = bx;
        G.root.position.x = gx;

        heart.position.y = 2.34 + Math.sin(t * 2.2) * 0.07 + showMini * 0.08;
        heart.rotation.y = t * 1.3;
        heart.scale.setScalar(
          1 + 0.12 * Math.pow(Math.sin(t * 2.6), 14) + showMini * 0.22
        );

        miniHearts.forEach((mh, i) => {
          const ph = (t * 0.45 + i / miniHearts.length) % 1;
          const a = i * 1.1 + t * 0.8;
          mh.position.set(Math.cos(a) * 0.62, 1.1 + ph * 1.35, Math.sin(a) * 0.42);
          mh.material.opacity = Math.sin(ph * Math.PI) * showMini;
        });

        sparkles.forEach((sp, i) => {
          const a = t * 0.42 + i * 0.42;
          sp.position.set(
            Math.cos(a) * (1.6 + (i % 3) * 0.2),
            0.22 + ((t * 0.32 + i * 0.37) % 2.5),
            Math.sin(a) * (1.6 + (i % 3) * 0.2)
          );
          sp.material.opacity = 0.45 + 0.55 * Math.sin(t * 4 + i);
        });
        popIn(v, [B, G]);
      };
    },

    /* ---------- Cảnh 1: Lần đầu gặp gỡ — Đi sửa MacBook cho em ---------- */
    meet(v) {
      const s = v.scene;
      s.userData.key.color.setHex(0xfff4ea);

      const [B, G] = pair(s, -0.74, 0.78, 0.76, -0.72);
      B.root.position.z = 0.04;
      G.root.position.z = 0.06;

      // Bàn gỗ ấm áp đặt chiếc MacBook ở giữa
      const desk = new T.Group();
      desk.position.set(0.02, 0, 0.08);
      s.add(desk);
      part(desk, BOX(0.98, 0.048, 0.62), MCloth(0xe6c7a4, 0.5), [0, 0.672, 0]);
      part(desk, BOX(1.0, 0.014, 0.64), MCloth(0xcba37c, 0.55), [0, 0.646, 0], null, null, false);
      const legM = MCloth(0x2d283d, 0.6);
      [
        [-0.41, -0.23],
        [0.41, -0.23],
        [-0.41, 0.23],
        [0.41, 0.23],
      ].forEach(([lx, lz]) => part(desk, CYL(0.022, 0.018, 0.64), legM, [lx, 0.32, lz]));
      blob(s, 0.02, 0.08, 1.32);

      // Chiếc MacBook 3D vỏ nhôm bạc xoay nhẹ hướng về Phucsisme & ống kính
      const mac = makeMacBook();
      mac.position.set(-0.08, 0.697, 0.02);
      mac.rotation.y = -0.48;
      desk.add(mac);

      // Tua-vít mini trên bàn cạnh MacBook + ly trà sữa đặt góc bàn phía ViHạnh
      const sdDesk = makeScrewdriver();
      sdDesk.position.set(-0.37, 0.712, 0.2);
      sdDesk.rotation.set(Math.PI / 2, 0.1, -0.68);
      desk.add(sdDesk);

      // USB cứu hộ nhỏ xinh cạnh tua-vít
      part(desk, BOX(0.052, 0.014, 0.024), MGloss(0xe2e8f4), [-0.36, 0.704, -0.12], null, [0, 0.35, 0], false);
      part(desk, BOX(0.022, 0.01, 0.018), MGloss(0x8fa0bd), [-0.326, 0.703, -0.132], null, [0, 0.35, 0], false);

      const cupG = makeMilkTeaCup();
      cupG.position.set(0.34, 0.696, -0.13);
      cupG.scale.setScalar(0.92);
      desk.add(cupG);

      // Ánh sáng toả nhẹ từ màn hình MacBook (xanh cyan khi đang sửa -> hồng ấm khi sửa xong!)
      const scrLight = new T.PointLight(0x78c8ff, 0.95, 2.4);
      scrLight.position.set(-0.08, 1.02, 0.22);
      s.add(scrLight);

      const heart3d = bigHeart(0.21);
      s.add(heart3d);
      const statusIcon = emoji("⚙️", 0.3);
      s.add(statusIcon);
      const doneIcon = emoji("✨", 0.32);
      s.add(doneIcon);

      // Đèn dây ấm áp hậu cảnh kiểu góc bàn cafe / học tập
      const bokeh = [];
      for (let i = 0; i < 12; i++) {
        const b = sprite(glowTex, 0.22, i % 2 ? 0xffd27a : 0x8fd6ff, true);
        b.position.set(-2.2 + i * 0.4, 2.55 - Math.sin((i / 11) * Math.PI) * 0.35, -2.1);
        s.add(b);
        bokeh.push(b);
      }

      v.camPos.set(0, 1.4, 5.45);
      v.target.set(0, 1.05, 0.06);
      v.update = (t) => {
        rest(B, t);
        rest(G, t + 1.5);
        const c = t % 10;
        const fixing = c < 5.0;
        const fixedBlend = win(c, 5.0, 9.5, 0.38);

        mac.userData.setFixed(!fixing);
        scrLight.color.setHex(fixing ? 0x78c8ff : 0xff9ec8);
        scrLight.intensity = fixing ? 0.9 + Math.sin(t * 6) * 0.15 : 1.05;

        if (fixing) {
          // Phucsisme chăm chú đưa cả 2 tay gõ phím & sửa MacBook
          const tapL = Math.sin(t * 14) * 0.12;
          const tapR = Math.sin(t * 14 + Math.PI) * 0.12;
          B.arms[0].g.rotation.set(-0.98 + tapL, 0.26, 0.38);
          B.arms[1].g.rotation.set(-1.02 + tapR, -0.08, 0.08);
          B.neck.rotation.x = 0.24 + Math.sin(t * 3.5) * 0.03;
          B.neck.rotation.y = 0.18;
          if (c > 1.0 && c < 3.6) talk(B, t);

          // ViHạnh tò mò nghiêng đầu dõi theo anh sửa máy
          G.arms[0].g.rotation.set(-0.68, 0, -0.18);
          G.arms[1].g.rotation.set(-0.46, 0, 0.24);
          G.neck.rotation.x = 0.18;
          G.neck.rotation.y = -0.32;
          G.neck.rotation.z += 0.11;
        } else {
          // Sửa xong rồi! Cả hai ngẩng lên chạm mắt, vẫy tay & cười rạng rỡ
          B.arms[1].g.rotation.set(-0.85 * (1 - fixedBlend) - 0.15 * fixedBlend, 0, 0.14);
          wave(B, 0, t, fixedBlend);
          B.neck.rotation.x = 0.24 * (1 - fixedBlend);
          B.neck.rotation.y = 0.18 + 0.26 * fixedBlend;

          G.arms[0].g.rotation.set(-0.6 * (1 - fixedBlend), 0, -0.2);
          wave(G, 1, t + 0.3, fixedBlend);
          G.neck.rotation.x = 0.18 * (1 - fixedBlend);
          G.neck.rotation.y = -0.32 - 0.14 * fixedBlend;
          G.neck.rotation.z += 0.12 * fixedBlend;

          if (fixedBlend > 0.35) {
            setHappy(B, true);
            setHappy(G, true);
          }
          // ViHạnh nhún nhảy vui sướng khi MacBook sống lại!
          G.rig.position.y = Math.max(0, Math.sin(t * 10)) * 0.065 * fixedBlend;
        }

        // Biểu tượng bánh răng quay khi đang sửa
        const stScale = fixing ? 0.3 * win(c, 0.3, 4.8, 0.35) : 0.0001;
        statusIcon.position.set(-0.04, 1.34 + Math.sin(t * 4) * 0.04, 0.16);
        statusIcon.scale.setScalar(stScale);
        statusIcon.material.rotation = -t * 2.4;

        // Hiệu ứng lấp lánh & trái tim 3D bay lên khi sửa xong MacBook
        doneIcon.position.set(-0.04, 1.42 + fixedBlend * 0.16, 0.2);
        doneIcon.scale.setScalar(0.32 * backOut(win(c, 5.0, 7.6, 0.35)));

        const hs = backOut(win(c, 5.2, 9.4, 0.4));
        heart3d.position.set(0, 2.06 + hs * 0.18, 0.16);
        heart3d.rotation.y = t * 1.8;
        heart3d.scale.setScalar(hs);

        bokeh.forEach((b, i) => {
          b.material.opacity = 0.38 + 0.42 * Math.sin(t * 2.0 + i * 0.9);
        });
        popIn(v, [B, G]);
      };
    },

    /* ---------- Cảnh 2: Đánh cầu lông cùng nhau — Nảy sinh tình cảm ---------- */
    badminton(v) {
      const s = v.scene;
      s.userData.key.color.setHex(0xfff7ec);

      // Sân cầu lông xanh ngọc kèm vạch kẻ trắng chuẩn thể thao
      const courtTex =
        texCache.badm_court ||
        (texCache.badm_court = canvasTex((c, sz) => {
          c.fillStyle = "#1d6f56";
          c.fillRect(0, 0, sz, sz);
          c.strokeStyle = "rgba(255,255,255,0.86)";
          c.lineWidth = 8;
          c.strokeRect(24, 34, sz - 48, sz - 68);
          c.lineWidth = 6;
          // Đường giữa sân & vạch giao cầu
          c.beginPath();
          c.moveTo(sz / 2, 34);
          c.lineTo(sz / 2, sz - 34);
          c.moveTo(sz * 0.34, 34);
          c.lineTo(sz * 0.34, sz - 34);
          c.moveTo(sz * 0.66, 34);
          c.lineTo(sz * 0.66, sz - 34);
          c.moveTo(24, sz / 2);
          c.lineTo(sz * 0.34, sz / 2);
          c.moveTo(sz * 0.66, sz / 2);
          c.lineTo(sz - 24, sz / 2);
          c.stroke();
        }, 512));
      const court = new T.Mesh(
        geo("badm_fl", () => new T.PlaneGeometry(3.45, 2.05)),
        new T.MeshPhysicalMaterial({ map: courtTex, roughness: 0.72, metalness: 0.02 })
      );
      court.rotation.x = -Math.PI / 2;
      court.position.set(0, 0.002, 0.06);
      court.receiveShadow = true;
      s.add(court);

      // Lưới cầu lông ở giữa sân (cọc thép, băng trắng trên đỉnh, mắt lưới mờ trong suốt)
      const net = new T.Group();
      net.position.set(0, 0, 0.06);
      s.add(net);
      const postM = MGloss(0x2d3448);
      part(net, CYL(0.018, 0.02, 1.0), postM, [0, 0.5, -0.78]);
      part(net, CYL(0.018, 0.02, 1.0), postM, [0, 0.5, 0.78]);
      part(net, BOX(0.026, 0.044, 1.58), MCloth(0xffffff, 0.45), [0, 0.96, 0], null, null, false);

      const netTex =
        texCache.badm_net ||
        (texCache.badm_net = canvasTex((c, sz) => {
          c.clearRect(0, 0, sz, sz);
          c.strokeStyle = "rgba(255,255,255,0.48)";
          c.lineWidth = 4;
          for (let i = 0; i <= 16; i++) {
            const p = (i / 16) * sz;
            c.beginPath();
            c.moveTo(p, 0);
            c.lineTo(p, sz);
            c.stroke();
          }
          for (let j = 0; j <= 8; j++) {
            const p = (j / 8) * sz;
            c.beginPath();
            c.moveTo(0, p);
            c.lineTo(sz, p);
            c.stroke();
          }
        }, 256));
      const netMesh = new T.Mesh(
        geo("badm_net_pl", () => new T.PlaneGeometry(1.56, 0.52)),
        new T.MeshBasicMaterial({
          map: netTex,
          transparent: true,
          side: T.DoubleSide,
          depthWrite: false,
        })
      );
      netMesh.rotation.y = Math.PI / 2;
      netMesh.position.set(0, 0.69, 0);
      net.add(netMesh);

      // Hai nhân vật đứng hai bên lưới cầm vợt cầu lông đôi (xanh dương & hồng pastel)
      const [B, G] = pair(s, -0.96, 0.96, 0.85, -0.85);
      B.root.position.z = 0.06;
      G.root.position.z = 0.06;

      const racketB = makeRacket(0x38bdf8, 0x1d2436);
      racketB.position.set(0, -0.02, 0.04);
      racketB.rotation.set(Math.PI * 0.44, 0, -0.1);
      B.arms[1].hand.add(racketB);

      const racketG = makeRacket(0xff6ea8, 0xfff5f9);
      racketG.position.set(0, -0.02, 0.04);
      racketG.rotation.set(Math.PI * 0.44, 0, 0.1);
      G.arms[0].hand.add(racketG);

      // Quả cầu lông vũ 3D bay vòng cung qua lưới
      const shuttle = makeShuttlecock();
      s.add(shuttle);

      // Hạt sáng vệt bay cầu + hiệu ứng chạm vợt + trái tim 3D nảy nở tình cảm
      const hitSpark = sprite(glowTex, 0.48, 0xffe082, true);
      s.add(hitSpark);
      const heart3d = bigHeart(0.22);
      s.add(heart3d);
      const miniSpark = emoji("✨", 0.28);
      s.add(miniSpark);

      // Đèn sân cầu lông ấm sáng phía trên hậu cảnh
      const lamps = [];
      [-1.55, 0, 1.55].forEach((lx) => {
        const lm = sprite(glowTex, 0.95, 0xfff4d6, true);
        lm.position.set(lx, 2.85, -1.85);
        lm.material.opacity = 0.45;
        s.add(lm);
        lamps.push(lm);
      });

      v.camPos.set(0, 1.54, 6.0);
      v.target.set(0, 1.08, 0.04);
      v.update = (t) => {
        rest(B, t);
        rest(G, t + 0.9);

        const c = t % 10;
        const rallyEnd = 6.8;
        const inRally = c < rallyEnd;
        const sweet = win(c, 6.8, 9.7, 0.42);

        if (inRally) {
          // 4 lượt đánh cầu qua lại mượt mà (mỗi lượt 1.7s: B -> G -> B -> G)
          const dur = 1.7;
          const idx = Math.floor(c / dur);
          const u = (c % dur) / dur;
          const dir = idx % 2 === 0 ? 1 : -1; // +1: B đánh sang G, -1: G đánh sang B
          const xStart = -0.76 * dir;
          const xEnd = 0.76 * dir;
          const sx = xStart + (xEnd - xStart) * u;
          const sy = 1.24 + Math.sin(u * Math.PI) * 0.94;
          const sz = 0.14 + Math.sin(u * Math.PI) * 0.06;

          shuttle.visible = true;
          shuttle.position.set(sx, sy, sz);
          // Mũi đế bần luôn chúi theo tiếp tuyến đường bay vòng cung!
          const vx = (xEnd - xStart) / dur;
          const vy = (Math.cos(u * Math.PI) * Math.PI * 0.94) / dur;
          shuttle.rotation.set(0, 0, Math.atan2(vy, vx) + Math.PI / 2);

          // Người phát cầu bật nhảy vung vợt đầu lượt, người đón cầu chuẩn bị cuối lượt
          const hitA = Math.exp(-Math.pow(u / 0.16, 2));
          const prepB = Math.exp(-Math.pow((1 - u) / 0.2, 2));
          const bSwing = dir === 1 ? hitA : prepB * 0.45;
          const gSwing = dir === -1 ? hitA : prepB * 0.45;

          B.root.position.x = -0.96 + Math.sin(t * 2.4) * 0.045;
          G.root.position.x = 0.96 - Math.sin(t * 2.4 + 1) * 0.045;
          B.rig.position.y = bSwing * 0.15;
          G.rig.position.y = gSwing * 0.15;

          B.arms[1].g.rotation.set(-0.78 - 1.35 * bSwing, 0, 0.16);
          B.arms[0].g.rotation.set(-0.25, 0, -0.34 - 0.18 * bSwing);
          G.arms[0].g.rotation.set(-0.78 - 1.35 * gSwing, 0, -0.16);
          G.arms[1].g.rotation.set(-0.25, 0, 0.34 + 0.18 * gSwing);

          // Ánh mắt cả hai dõi theo quả cầu bay trên cao
          const lookUp = -0.26 * Math.sin(u * Math.PI);
          B.neck.rotation.x = lookUp;
          G.neck.rotation.x = lookUp;
          B.neck.rotation.y = 0.28 + (sx + 1) * 0.06;
          G.neck.rotation.y = -0.28 + (sx - 1) * 0.06;
          if (hitA > 0.4) {
            setHappy(B, true);
            setHappy(G, true);
          }

          // Tia lấp lánh ngay thời điểm vợt chạm cầu
          hitSpark.position.set(xStart, 1.32, 0.18);
          hitSpark.material.opacity = hitA * 0.9;
          hitSpark.scale.setScalar(0.32 + hitA * 0.34);
        } else {
          // Đánh xong tiến lại gần lưới, buông gọn vợt, vẫy tay & cười tít -> tình cảm nảy nở!
          shuttle.visible = false;
          hitSpark.material.opacity = 0;

          B.root.position.x = -0.96 + 0.24 * sweet;
          G.root.position.x = 0.96 - 0.24 * sweet;
          B.arms[1].g.rotation.set(-1.05, 0, 0.2);
          G.arms[0].g.rotation.set(-1.05, 0, -0.2);
          wave(B, 0, t, sweet * 0.92);
          wave(G, 1, t + 0.3, sweet * 0.95);

          B.neck.rotation.x = 0;
          G.neck.rotation.x = 0;
          B.neck.rotation.y = 0.22;
          G.neck.rotation.y = -0.22;
          G.neck.rotation.z += 0.13 * sweet;
          B.neck.rotation.z += -0.06 * sweet;

          if (sweet > 0.3) {
            setHappy(B, true);
            setHappy(G, true);
          }
          G.rig.position.y = Math.max(0, Math.sin(t * 9.5)) * 0.055 * sweet;
        }

        // Trái tim 3D nảy nở phía trên lưới cầu lông khi cả hai nhìn nhau cười
        const hs = backOut(sweet);
        heart3d.position.set(0, 1.98 + hs * 0.18, 0.12);
        heart3d.rotation.y = t * 1.7;
        heart3d.scale.setScalar(hs);

        miniSpark.position.set(0, 1.38 + sweet * 0.16, 0.2);
        miniSpark.scale.setScalar(0.28 * backOut(sweet));

        lamps.forEach((lm, i) => {
          lm.material.opacity = 0.4 + 0.1 * Math.sin(t * 2 + i);
        });
        popIn(v, [B, G]);
      };
    },

    /* ---------- Cảnh 3: Những tin nhắn nửa đêm ---------- */
    chat(v) {
      const s = v.scene;
      s.userData.hemi.intensity = 0.36;
      s.userData.key.intensity = 0.52;
      s.userData.key.color.setHex(0xb9cbff);

      const [B, G] = pair(s, -0.76, 0.76, 0.24, -0.24);
      addPhone(B.arms[1].hand);
      addPhone(G.arms[0].hand);

      const pLightB = new T.PointLight(0x8ad4ff, 0.9, 2.2);
      pLightB.position.set(-0.6, 1.25, 0.55);
      s.add(pLightB);
      const pLightG = new T.PointLight(0xffa4d0, 0.9, 2.2);
      pLightG.position.set(0.6, 1.25, 0.55);
      s.add(pLightG);

      const moon = part(s, SPH(), MB(0xfff1c4), [1.75, 2.55, -3], 0.35, null, false);
      const mg = sprite(glowTex, 2.0, 0xfff1c4, true);
      mg.position.copy(moon.position);
      mg.material.opacity = 0.52;
      s.add(mg);

      const stars = [];
      for (let i = 0; i < 24; i++) {
        const st = sprite(glowTex, 0.08 + Math.random() * 0.07, 0xffffff, true);
        st.position.set((Math.random() - 0.5) * 6.2, 1.4 + Math.random() * 2.0, -3.4);
        s.add(st);
        stars.push(st);
      }
      const icons = ["💬", "❤️", "😆", "🥰", "💬", "🌙"];
      const bubbles = icons.map((e) => {
        const b = emoji(e, 0.32);
        s.add(b);
        return b;
      });

      v.camPos.set(0, 1.34, 5.55);
      v.target.set(0, 1.04, 0);
      v.update = (t) => {
        rest(B, t);
        rest(G, t + 1.3);
        [B, G].forEach((ch, k) => {
          ch.arms.forEach((a) => {
            a.g.rotation.x = -1.12;
            a.g.rotation.z = -a.sx * 0.34;
          });
          ch.neck.rotation.x = 0.25;
          ch.neck.rotation.y = k ? -0.14 : 0.14;
        });
        const c = t % 6;
        const gb = win(c, 0.8, 2.5),
          gg = win(c, 3.4, 5.1);
        B.rig.position.y = Math.max(0, Math.sin(t * 15)) * 0.035 * gb;
        if (gb > 0.35) setHappy(B, true);
        G.rig.position.y = Math.max(0, Math.sin(t * 15)) * 0.035 * gg;
        G.neck.rotation.z += 0.14 * gg;
        if (gg > 0.35) setHappy(G, true);

        bubbles.forEach((b, i) => {
          const ph = (t * 0.32 + i / bubbles.length) % 1;
          const owner = i % 2 ? G : B;
          b.position.set(
            owner.root.position.x + (i % 2 ? 0.2 : -0.2),
            2.15 + ph * 0.8,
            0.1
          );
          b.material.opacity = Math.sin(ph * Math.PI);
          b.scale.setScalar(0.26 + 0.11 * backOut(Math.min(1, ph * 4)));
        });
        stars.forEach(
          (st, i) => (st.material.opacity = 0.38 + 0.62 * Math.abs(Math.sin(t * 1.6 + i)))
        );
        popIn(v, [B, G]);
      };
    },

    /* ---------- Cảnh 3: Buổi hẹn đầu tiên — Đi xem phim cùng nhau ---------- */
    date(v) {
      const s = v.scene;
      // Ánh sáng phòng chiếu phim ấm mờ đầy lãng mạn
      s.userData.hemi.intensity = 0.26;
      s.userData.key.intensity = 0.44;
      s.userData.key.color.setHex(0xc8d8ff);
      s.userData.rim.intensity = 0.72;

      // Hàng ghế sau mờ tạo chiều sâu khán phòng rạp chiếu phim bậc thang
      const backRow = makeCinemaCoupleSeats(true);
      backRow.position.set(0, 0.34, -1.35);
      backRow.scale.set(1.22, 1.05, 1.0);
      s.add(backRow);

      // Hàng ghế đôi nhung đỏ phía trước nơi Phucsisme & ViHạnh ngồi cạnh nhau
      const seats = makeCinemaCoupleSeats(false);
      seats.position.set(0, 0, -0.04);
      s.add(seats);
      blob(s, 0, 0.02, 2.3);

      // Hai ly nước ngọt rạp chiếu phim cắm hai bên tay vịn
      const drinkB = makeCinemaDrink(0xd92644);
      drinkB.position.set(-1.02, 0.69, 0.26);
      seats.add(drinkB);
      const drinkG = makeCinemaDrink(0xf06595);
      drinkG.position.set(1.02, 0.69, 0.26);
      seats.add(drinkG);

      // Hai nhân vật ngồi sát cạnh nhau trên ghế đôi rạp chiếu phim
      const [B, G] = pair(s, -0.56, 0.56, 0.1, -0.1);
      B.root.position.z = 0.06;
      G.root.position.z = 0.06;

      // Hộp bắp rang bơ sọc đỏ-trắng đặt ngay giữa tay vịn đôi để cả hai cùng ăn chung!
      const popcorn = makePopcornBucket();
      popcorn.position.set(0, 0.685, 0.16);
      popcorn.rotation.y = 0.14;
      s.add(popcorn);

      // Ánh sáng màn ảnh lớn phía trước hắt màu phim nhấp nháy lên mặt hai người
      const movieLight = new T.PointLight(0x8ec8ff, 1.35, 5.2);
      movieLight.position.set(0, 1.65, 2.35);
      s.add(movieLight);

      // Luồng tia sáng máy chiếu điện ảnh xiên từ trên cao xuống khán phòng
      const beam = new T.Mesh(
        CYL(0.14, 1.65, 5.2, true),
        new T.MeshBasicMaterial({
          color: 0xdce8ff,
          transparent: true,
          opacity: 0.048,
          depthWrite: false,
          side: T.DoubleSide,
          blending: T.AdditiveBlending,
        })
      );
      beam.position.set(0, 2.25, -0.6);
      beam.rotation.x = 1.18;
      s.add(beam);

      // Đèn tường hắt ấm hai bên lối đi rạp chiếu phim
      const sconces = [];
      [-2.15, 2.15].forEach((sx) => {
        const g1 = sprite(glowTex, 0.72, 0xffaa64, true);
        g1.position.set(sx, 1.85, -2.1);
        g1.material.opacity = 0.42;
        s.add(g1);
        sconces.push(g1);
      });

      // Hạt bụi sáng lấp lánh trôi chậm trong luồng tia sáng máy chiếu
      const motes = [];
      for (let i = 0; i < 16; i++) {
        const m = sprite(glowTex, 0.075 + (i % 3) * 0.025, i % 2 ? 0xffe6b3 : 0xb8dcff, true);
        m.userData.o = i * 0.73;
        s.add(m);
        motes.push(m);
      }

      const popIcon = emoji("🍿", 0.28);
      s.add(popIcon);
      const heart3d = bigHeart(0.2);
      s.add(heart3d);

      v.camPos.set(0, 1.44, 5.45);
      v.target.set(0, 1.06, 0.04);
      v.update = (t) => {
        rest(B, t);
        rest(G, t + 0.8);

        // Tư thế ngồi tự nhiên trên ghế nhung đỏ (gập hai chân ra trước)
        B.rig.position.y = -0.02;
        G.rig.position.y = 0.0;
        [B, G].forEach((ch) => {
          ch.legs[0].rotation.x = -1.26;
          ch.legs[1].rotation.x = -1.26;
        });

        const c = t % 10;
        const watch = win(c, 0.0, 3.4, 0.35);
        const touch = win(c, 3.5, 6.4, 0.4);
        const lean = win(c, 6.5, 9.6, 0.45);

        // Ánh sáng màn ảnh chuyển sắc dịu theo diễn biến bộ phim (xanh điện ảnh -> vàng ấm -> hồng lãng mạn)
        const filmCol = new T.Color(0x8ec8ff);
        if (touch > 0.2 || lean > 0.2) {
          filmCol.lerp(new T.Color(0xff9cc8), Math.max(touch, lean) * 0.85);
        } else {
          filmCol.lerp(new T.Color(0xffd296), 0.5 + 0.5 * Math.sin(t * 2.1));
        }
        movieLight.color.copy(filmCol);
        movieLight.intensity = 1.2 + Math.sin(t * 5.2) * 0.16;

        // Nhịp 1: Chăm chú xem phim & bốc bắp rang bơ
        const munch = (0.5 + 0.5 * Math.sin(t * 4.2)) * watch;
        B.arms[0].g.rotation.set(-0.42, 0, -0.22);
        B.arms[1].g.rotation.set(-0.78 - 0.52 * munch, 0, 0.16 + 0.14 * munch);
        G.arms[1].g.rotation.set(-0.42, 0, 0.22);
        G.arms[0].g.rotation.set(-0.68, 0, -0.18);

        // Nhịp 2: Hai bàn tay vô tình chạm nhau ngay trên hộp bắp rang bơ -> quay sang chạm mắt cười!
        if (touch > 0.02) {
          B.arms[1].g.rotation.set(-1.08, 0, 0.38 * touch);
          G.arms[0].g.rotation.set(-1.08, 0, -0.4 * touch);
        }

        // Nhịp 3: ViHạnh khẽ nghiêng đầu tựa gần Phucsisme xem phim ngọt ngào
        const closeShift = lean * 0.032;
        B.root.position.x = -0.56 + closeShift * 0.4;
        G.root.position.x = 0.56 - closeShift;

        // Hướng nhìn: bình thường ngước nhẹ xem màn ảnh, chạm tay & tựa vai thì quay sang nhìn nhau
        const lookAtOther = Math.max(touch, lean * 0.72);
        B.neck.rotation.x = -0.14 * (1 - lookAtOther);
        G.neck.rotation.x = -0.14 * (1 - lookAtOther);
        B.neck.rotation.y = 0.42 * touch + 0.2 * lean;
        G.neck.rotation.y = -0.42 * touch - 0.18 * lean;
        B.neck.rotation.z += -0.07 * lean;
        G.neck.rotation.z += 0.12 * touch + 0.14 * lean;

        if (touch > 0.35 || lean > 0.3) {
          setHappy(B, true);
          setHappy(G, true);
        }

        // Biểu tượng hộp bắp nảy lên lúc chạm tay & trái tim 3D bay lên giữa luồng sáng máy chiếu
        popIcon.position.set(0, 1.18 + touch * 0.16, 0.26);
        popIcon.scale.setScalar(0.28 * backOut(touch));

        const hs = backOut(Math.max(win(c, 4.2, 6.2, 0.35) * 0.85, lean));
        heart3d.position.set(0, 2.02 + hs * 0.18, 0.12);
        heart3d.rotation.y = t * 1.6;
        heart3d.scale.setScalar(hs);

        motes.forEach((m, i) => {
          const ph = (t * 0.12 + m.userData.o) % 1;
          m.position.set(
            Math.sin(t * 0.5 + i * 1.4) * 1.45,
            0.9 + ph * 1.8,
            -0.9 + (i % 4) * 0.45
          );
          m.material.opacity = 0.38 * Math.sin(ph * Math.PI);
        });
        sconces.forEach((sc, i) => {
          sc.material.opacity = 0.36 + 0.1 * Math.sin(t * 1.8 + i);
        });
        popIn(v, [B, G]);
      };
    },

    /* ---------- Cảnh 4: Cái nắm tay — Lén nắm tay dưới gầm bàn nhậu ---------- */
    hands(v) {
      const s = v.scene;
      s.userData.hemi.intensity = 0.44;
      s.userData.key.color.setHex(0xffe1b8);
      s.userData.key.intensity = 0.96;

      // Hai nhân vật ngồi sát cạnh nhau sau bàn nhậu trên ghế đẩu (nhìn rõ cả trên bàn lẫn dưới gầm bàn!)
      const [B, G] = pair(s, -0.49, 0.49, 0.05, -0.05);
      B.root.position.z = -0.18;
      G.root.position.z = -0.18;

      // Hai chiếc ghế đẩu quán nhậu xanh dương / đỏ kinh điển
      const stoolM1 = MCloth(0x2866b8, 0.55);
      const stoolM2 = MCloth(0xc9344c, 0.55);
      [
        [-0.49, stoolM1],
        [0.49, stoolM2],
      ].forEach(([sx, mat]) => {
        const st = new T.Group();
        st.position.set(sx, 0, -0.22);
        s.add(st);
        part(st, BOX(0.36, 0.042, 0.34), mat, [0, 0.41, 0]);
        [
          [-0.14, -0.13],
          [0.14, -0.13],
          [-0.14, 0.13],
          [0.14, 0.13],
        ].forEach(([lx, lz]) => part(st, CYL(0.018, 0.015, 0.4), mat, [lx, 0.2, lz], null, null, false));
      });

      // Bàn nhậu inox mảnh mở trống gầm bàn phía trước (để thấy rõ hai bàn tay lén luồn dưới bàn nắm lấy nhau!)
      const table = new T.Group();
      table.position.set(0, 0, 0.32);
      s.add(table);
      const steelM = phys("inox_tbl", {
        color: 0xdce4ee,
        roughness: 0.26,
        metalness: 0.58,
        clearcoat: 0.42,
        envMapIntensity: 1.05,
      });
      const legM = MGloss(0xb0bac8);
      part(table, BOX(1.74, 0.036, 0.56), steelM, [0, 0.81, 0]);
      part(table, BOX(1.76, 0.014, 0.58), legM, [0, 0.79, 0], null, null, false);
      [
        [-0.78, -0.22],
        [0.78, -0.22],
        [-0.78, 0.22],
        [0.78, 0.22],
      ].forEach(([lx, lz]) => part(table, CYL(0.018, 0.016, 0.79), legM, [lx, 0.395, lz]));
      blob(s, 0, 0.18, 2.15);

      // Đồ nhắm & bia bọt trên mặt bàn nhậu (y = 0.828)
      const plate = makeGrillPlate();
      plate.position.set(0, 0.828, 0.02);
      table.add(plate);

      const btl1 = makeBeerBottle();
      btl1.position.set(-0.56, 0.828, -0.12);
      table.add(btl1);
      const btl2 = makeBeerBottle();
      btl2.position.set(0.58, 0.828, -0.1);
      table.add(btl2);
      const btl3 = makeBeerBottle();
      btl3.position.set(-0.44, 0.828, -0.18);
      table.add(btl3);

      // Xô đá inox có vài viên đá lạnh lấp lánh bên góc bàn
      const bucket = new T.Group();
      bucket.position.set(0.64, 0.828, 0.12);
      table.add(bucket);
      part(bucket, CYL(0.078, 0.062, 0.13), steelM, [0, 0.065, 0]);
      [
        [-0.02, 0.132, 0.015],
        [0.024, 0.135, -0.01],
        [0.0, 0.142, 0.0],
      ].forEach(([ix, iy, iz], i) =>
        part(bucket, BOX(0.032, 0.032, 0.032), MGloss(0xdcf6ff), [ix, iy, iz], null, [i * 0.5, i * 0.7, 0.3], false)
      );

      // Hai ly bia bọt (Phucsisme cầm tay ngoài nâng ly "Dzô!", ViHạnh đặt trước mặt)
      const mugB = makeBeerMug();
      mugB.position.set(0, -0.035, 0.065);
      mugB.rotation.x = Math.PI * 0.42;
      B.arms[0].hand.add(mugB);

      const mugG = makeBeerMug();
      mugG.position.set(0.32, 0.828, 0.12);
      table.add(mugG);

      // Khói ấm bay nhẹ từ đĩa đồ nướng trên bàn
      const steam = [];
      for (let i = 0; i < 6; i++) {
        const st = sprite(glowTex, 0.11, 0xfff5e8);
        s.add(st);
        steam.push(st);
      }

      // Đèn dây vàng ấm kiểu quán nhậu vỉa hè đêm lãng mạn
      const bulbs = [];
      for (let i = 0; i < 12; i++) {
        const x = -2.2 + i * 0.4,
          y = 2.62 - Math.sin((i / 11) * Math.PI) * 0.36;
        const b = sprite(glowTex, 0.28, i % 2 ? 0xffc864 : 0xff8a7a, true);
        b.position.set(x, y, -2.1);
        s.add(b);
        bulbs.push(b);
      }

      // Quầng sáng hồng ấm & trái tim nhỏ phát sáng ngay dưới gầm bàn chỗ hai bàn tay lén nắm nhau!
      const underLight = new T.PointLight(0xff5c9a, 0.9, 1.5);
      underLight.position.set(0, 0.6, 0.12);
      s.add(underLight);
      const handGlow = sprite(glowTex, 0.58, 0xff5c9a, true);
      s.add(handGlow);
      const secretHeart = emoji("💗", 0.24);
      s.add(secretHeart);
      const topHeart = bigHeart(0.2);
      s.add(topHeart);

      v.camPos.set(0, 1.18, 5.25);
      v.target.set(0, 0.94, 0.08);
      v.update = (t) => {
        rest(B, t);
        rest(G, t + 0.7);

        // Tư thế ngồi tự nhiên trên ghế đẩu, hai chân đặt gọn dưới gầm bàn
        B.rig.position.y = -0.02;
        G.rig.position.y = 0.0;
        [B, G].forEach((ch) => {
          ch.legs[0].rotation.x = -1.24;
          ch.legs[1].rotation.x = -1.24;
        });

        const c = t % 9;
        // Nhịp 1 (0..2.4s): Cụng ly / uống bia trên bàn như bình thường; tay dưới gầm bàn bắt đầu lén đưa sang
        const sneak = ease((c - 0.8) / 1.5) * (1 - ease((c - 8.2) / 0.7));
        const hold = win(c, 2.2, 8.2, 0.45);
        const toast = win(c, 0.3, 2.5, 0.35) + win(c, 6.6, 8.5, 0.4) * 0.7;
        const look = win(c, 2.8, 7.6, 0.45);

        // Tay ngoài (trên mặt bàn): Phucsisme nâng ly bia "Dzô!", ViHạnh để tay nhẹ nhàng trên mặt bàn
        B.arms[0].g.rotation.set(-1.18 - 0.34 * toast, 0, -0.22 + 0.14 * toast);
        G.arms[1].g.rotation.set(-1.08 - 0.18 * toast, 0, 0.16);

        // Tay trong (LUỒN DƯỚI GẦM BÀN y ≈ 0.63 < mặt bàn 0.79): từ từ tiến lại gần và nắm chặt lấy nhau!
        B.arms[1].g.rotation.set(-0.44 * sneak, 0, 0.24 + 0.5 * sneak);
        G.arms[0].g.rotation.set(-0.44 * sneak, 0, -0.24 - 0.52 * sneak);

        // Biểu cảm trên bàn: cố tỏ ra bình tĩnh rồi lén quay sang chạm mắt cười tít!
        B.neck.rotation.y = 0.38 * look;
        G.neck.rotation.y = -0.38 * look;
        G.neck.rotation.z += 0.11 * look;
        B.neck.rotation.z += -0.04 * look;
        if (toast > 0.35 && look < 0.2) talk(B, t);
        if (look > 0.35) {
          setHappy(B, true);
          setHappy(G, true);
        }

        // Hiệu ứng phát sáng hồng bí mật dưới gầm bàn đúng vị trí hai tay nắm nhau!
        const pulse = 0.72 + 0.28 * Math.sin(t * 5.8);
        underLight.intensity = 1.15 * hold * pulse;
        handGlow.position.set(0, 0.62, 0.12);
        handGlow.material.opacity = 0.62 * hold * pulse;
        handGlow.scale.setScalar(0.52 + 0.1 * pulse);

        secretHeart.position.set(0, 0.58 + Math.sin(t * 4.5) * 0.03, 0.22);
        secretHeart.scale.setScalar(0.24 * backOut(hold));

        // Trái tim 3D bay lên phía trên đầu khi hai người quay sang cười với nhau
        const ths = backOut(win(c, 3.2, 7.6, 0.4));
        topHeart.position.set(0, 2.02 + ths * 0.16, 0.05);
        topHeart.rotation.y = t * 1.7;
        topHeart.scale.setScalar(ths);

        // Khói đồ nướng bay lên từ đĩa giữa bàn
        steam.forEach((st, i) => {
          const ph = (t * 0.44 + i / 6) % 1;
          st.position.set(Math.sin(t * 2.2 + i) * 0.06, 0.88 + ph * 0.38, 0.34);
          st.material.opacity = 0.36 * Math.sin(ph * Math.PI);
          st.scale.setScalar(0.065 + ph * 0.095);
        });
        bulbs.forEach((b, i) => {
          b.material.opacity = 0.48 + 0.42 * Math.sin(t * 2.1 + i * 0.8);
        });
        popIn(v, [B, G]);
      };
    },

    /* ---------- Cảnh 5: Một tháng — Đêm Giáng Sinh ---------- */
    xmas(v) {
      const s = v.scene;
      const tree = makeTree();
      tree.position.set(0, 0, -1.38);
      tree.scale.setScalar(1.2);
      s.add(tree);

      const [B, G] = pair(s, -0.48, 0.48, 0.14, -0.14);
      addHat(B);
      addHat(G);
      addScarf(B, 0x268552);
      addScarf(G, 0xfff7fa);

      const g1 = makeGift(0xff4d73, 0xffd86b);
      g1.position.set(-1.35, 0, -0.36);
      g1.rotation.y = 0.4;
      s.add(g1);
      const g2 = makeGift(0x62ceff, 0xffffff, 0.23);
      g2.position.set(1.32, 0, -0.28);
      g2.rotation.y = -0.3;
      s.add(g2);
      const g3 = makeGift(0xffd86b, 0xe8336f, 0.19);
      g3.position.set(1.06, 0, 0.16);
      s.add(g3);

      const snow = makeSnow(220, 6.0, 4.0, 3.6);
      s.add(snow);
      const ground = new T.Mesh(
        DISC(2.8, 40),
        new T.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.18,
          depthWrite: false,
        })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = 0.002;
      s.add(ground);

      const heart = bigHeart(0.3);
      s.add(heart);

      v.camPos.set(0, 1.44, 5.95);
      v.target.set(0, 1.08, 0);
      v.update = (t, dt) => {
        rest(B, t);
        rest(G, t + 0.5);
        stepSnow(snow, dt, t);
        B.arms[1].g.rotation.set(0, 0, 0.62);
        G.arms[0].g.rotation.set(0, 0, -0.72);
        const c = t % 10;
        const lk = win(c, 0.5, 3.6),
          wv = win(c, 4.4, 8);
        B.neck.rotation.y = 0.46 * lk;
        G.neck.rotation.y = -0.46 * lk;
        G.neck.rotation.z += 0.12 * lk;
        wave(B, 0, t, wv);
        wave(G, 1, t + 0.3, wv);
        if (lk > 0.5 || wv > 0.35) {
          setHappy(B, true);
          setHappy(G, true);
        }
        const jump = win(c, 8.2, 9.6, 0.2);
        B.rig.position.y = G.rig.position.y =
          Math.max(0, Math.sin((c - 8.2) * Math.PI * 2.1)) * 0.16 * jump;

        heart.position.set(0, 2.38 + Math.sin(t * 1.7) * 0.08, 0.1);
        heart.rotation.y = t * 1.4;
        heart.scale.setScalar(
          0.92 + 0.14 * Math.pow(Math.sin(t * 2.6), 14) + lk * 0.18
        );
        tree.userData.lights.forEach((l, i) =>
          l.scale.setScalar(0.032 + 0.022 * (0.5 + 0.5 * Math.sin(t * 4 + i * 1.7)))
        );
        tree.userData.star.rotation.y = t * 2;
        popIn(v, [B, G]);
      };
    },
  };

  /* ============================================================
     8. CUỘN PHIM HẬU TRƯỜNG 3D — Kết xuất 8 khung hình 3D thật
     ============================================================ */
  function renderFilmstrip() {
    const slots = document.querySelectorAll(".film-frame[data-shot]");
    if (!slots.length) return;

    const W = 520,
      H = 390;
    const cam = new T.PerspectiveCamera(30, W / H, 0.1, 40);

    const shots = [
      // 0: Sửa MacBook cho em (Lần đầu gặp gỡ)
      () => {
        const s = baseScene();
        const [B, G] = pair(s, -0.74, 0.74, 0.62, -0.68);
        rest(B, 1);
        rest(G, 2);
        part(s, BOX(1.04, 0.048, 0.62), MCloth(0xe6c7a4, 0.5), [0, 0.672, 0.06]);
        const mac = makeMacBook();
        mac.position.set(-0.04, 0.697, 0.08);
        mac.rotation.y = -0.44;
        mac.userData.setFixed(true);
        s.add(mac);
        B.arms[1].g.rotation.set(-0.92, 0, 0.14);
        B.neck.rotation.y = 0.42;
        G.neck.rotation.y = -0.42;
        G.neck.rotation.z = 0.12;
        setHappy(B, true);
        setHappy(G, true);
        wave(G, 1, 1.2, 0.85);
        const h = bigHeart(0.19);
        h.position.set(0, 2.02, 0.12);
        s.add(h);
        cam.position.set(0, 1.48, 4.1);
        cam.lookAt(0, 1.22, 0.04);
        return s;
      },
      // 1: Đi ăn cùng nhau
      () => {
        const s = baseScene();
        const [B, G] = pair(s, -0.74, 0.74, 0.68, -0.68);
        rest(B, 0);
        rest(G, 0);
        part(s, CYL(0.45, 0.45, 0.05), MCloth(0xf5e3cf, 0.5), [0, 0.68, 0]);
        part(s, CYL(0.038, 0.038, 0.66), MCloth(0x6b4a3a, 0.7), [0, 0.34, 0]);
        const r1 = makeRamen(0x6ba8ff);
        r1.position.set(-0.19, 0.708, 0.05);
        s.add(r1);
        const r2 = makeRamen(0xff82ae);
        r2.position.set(0.19, 0.708, 0.05);
        s.add(r2);
        wave(B, 0, 0.4, 0.75);
        wave(G, 1, 0.4, 0.75);
        setHappy(B, true);
        setHappy(G, true);
        cam.position.set(0, 1.38, 4.45);
        cam.lookAt(0, 1.06, 0);
        return s;
      },
      // 2: Chung một playlist
      () => {
        const s = baseScene();
        const [B, G] = pair(s, -0.43, 0.43, 0.14, -0.14);
        rest(B, 0.5);
        rest(G, 0.5);
        addHeadphones(B, 0x5c7cff);
        addHeadphones(G, 0xff6b9d);
        B.neck.rotation.z = -0.08;
        G.neck.rotation.z = 0.1;
        setHappy(B, true);
        setHappy(G, true);
        ["🎵", "🎶", "💗"].forEach((e, i) => {
          const sp = emoji(e, 0.28);
          sp.position.set(-0.52 + i * 0.52, 2.18 + (i % 2) * 0.14, 0.2);
          s.add(sp);
        });
        cam.position.set(0, 1.44, 4.05);
        cam.lookAt(0, 1.22, 0);
        return s;
      },
      // 3: Trú mưa cùng nhau
      () => {
        const s = baseScene(0.2);
        const [B, G] = pair(s, -0.37, 0.37, 0.15, -0.18);
        rest(B, 0);
        rest(G, 0);
        const umb = makeUmbrella();
        umb.position.set(0, 0.32, 0.12);
        umb.rotation.z = -0.05;
        s.add(umb);
        B.arms[1].g.rotation.set(-0.92, 0, 0.32);
        G.arms[0].g.rotation.set(-0.38, 0, -0.42);
        G.neck.rotation.y = -0.28;
        B.neck.rotation.y = 0.28;
        setHappy(G, true);
        for (let i = 0; i < 26; i++) {
          const drop = part(
            s,
            CYL(0.008, 0.008, 0.21),
            MB(0xaad8ff),
            [-1.9 + (i % 9) * 0.48, 0.35 + Math.floor(i / 9) * 0.9, -0.8 + (i % 3) * 0.5],
            null,
            [0, 0, 0.22],
            false
          );
          drop.material.transparent = true;
          drop.material.opacity = 0.5;
        }
        cam.position.set(0, 1.4, 4.95);
        cam.lookAt(0, 1.15, 0);
        return s;
      },
      // 4: Đêm dài trò chuyện
      () => {
        const s = baseScene(0.1);
        s.userData.hemi.intensity = 0.42;
        const [B, G] = pair(s, -0.6, 0.6, 0.24, -0.24);
        rest(B, 0);
        rest(G, 0);
        addPhone(B.arms[1].hand);
        addPhone(G.arms[0].hand);
        [B, G].forEach((ch) => {
          ch.arms.forEach((a) => {
            a.g.rotation.x = -1.1;
            a.g.rotation.z = -a.sx * 0.34;
          });
          ch.neck.rotation.x = 0.2;
        });
        setHappy(B, true);
        setHappy(G, true);
        part(s, SPH(), MB(0xfff1c4), [1.25, 2.2, -2.2], 0.28, null, false);
        const b1 = emoji("💬", 0.32);
        b1.position.set(-0.42, 2.15, 0.1);
        s.add(b1);
        const b2 = emoji("❤️", 0.32);
        b2.position.set(0.42, 2.22, 0.1);
        s.add(b2);
        cam.position.set(0, 1.42, 4.45);
        cam.lookAt(0, 1.15, 0);
        return s;
      },
      // 5: Tấm ảnh selfie chung
      () => {
        const s = baseScene();
        const [B, G] = pair(s, -0.37, 0.37, 0.12, -0.18);
        rest(B, 0);
        rest(G, 0);
        addPhone(B.arms[0].hand);
        B.arms[0].g.rotation.set(-1.32, 0.2, -0.45);
        wave(G, 1, 0.2, 0.95);
        G.neck.rotation.z = -0.14;
        setHappy(B, true);
        setHappy(G, true);
        cam.position.set(-0.14, 1.5, 3.35);
        cam.lookAt(0, 1.32, 0);
        return s;
      },
      // 6: Giáng Sinh đầu tiên
      () => {
        const s = baseScene();
        const tr = makeTree();
        tr.position.set(0, 0, -1.22);
        tr.scale.setScalar(1.08);
        s.add(tr);
        const [B, G] = pair(s, -0.45, 0.45, 0.14, -0.14);
        rest(B, 0);
        rest(G, 0);
        addHat(B);
        addHat(G);
        addScarf(B, 0x268552);
        addScarf(G, 0xffffff);
        B.arms[1].g.rotation.set(0, 0, 0.56);
        G.arms[0].g.rotation.set(0, 0, -0.66);
        wave(G, 1, 0.3, 0.9);
        setHappy(B, true);
        setHappy(G, true);
        cam.position.set(0, 1.4, 4.85);
        cam.lookAt(0, 1.12, 0);
        return s;
      },
      // 7: Lời hứa nhỏ (ngoắc tay)
      () => {
        const s = baseScene();
        const [B, G] = pair(s, -0.43, 0.43, 0.52, -0.52);
        rest(B, 0);
        rest(G, 0);
        B.arms[1].g.rotation.set(-0.85, 0, 0.42);
        G.arms[0].g.rotation.set(-0.85, 0, -0.52);
        B.neck.rotation.y = 0.24;
        G.neck.rotation.y = -0.24;
        setHappy(B, true);
        setHappy(G, true);
        const h = bigHeart(0.2);
        h.position.set(0, 1.38, 0.3);
        s.add(h);
        cam.position.set(0, 1.4, 3.95);
        cam.lookAt(0, 1.2, 0);
        return s;
      },
    ];

    const snapCanvas = document.createElement("canvas");
    snapCanvas.width = W;
    snapCanvas.height = H;
    const snapCtx = snapCanvas.getContext("2d");

    let idx = 0;
    vSnapRunner = function () {
      if (idx >= shots.length) {
        vSnapRunner = null;
        return;
      }
      const dpr = renderer.getPixelRatio();
      const cw = Math.min(W, Math.floor(innerWidth * 0.95));
      const ch = Math.min(H, Math.floor(innerHeight * 0.95));
      const sw = Math.min(cw, Math.round(ch * (4 / 3)));
      const sh = Math.round(sw * 0.75);
      if (sw < 64 || sh < 48) return;

      const sc = shots[idx]();
      cam.aspect = sw / sh;
      cam.updateProjectionMatrix();

      renderer.setScissorTest(false);
      renderer.clear();
      renderer.setScissorTest(true);
      renderer.setViewport(0, 0, sw, sh);
      renderer.setScissor(0, 0, sw, sh);
      renderer.render(sc, cam);

      const pw = Math.round(sw * dpr),
        ph = Math.round(sh * dpr);
      snapCtx.clearRect(0, 0, W, H);
      snapCtx.drawImage(canvas, 0, canvas.height - ph, pw, ph, 0, 0, W, H);
      const url = snapCanvas.toDataURL("image/png");

      document
        .querySelectorAll(`.film-frame[data-shot="${idx}"]`)
        .forEach((frameEl) => {
          const img = document.createElement("img");
          img.src = url;
          img.alt = "";
          img.className = "shot3d";
          frameEl.appendChild(img);
          frameEl.classList.add("rendered");
        });
      idx++;
    };
  }

  /* ---------------- Khởi tạo & Vòng lặp kết xuất ---------------- */
  function initViews() {
    document.querySelectorAll("[data-scene]").forEach((el) => {
      const key = el.dataset.scene;
      if (!SCENES[key]) return;
      const v = {
        el,
        scene: baseScene(),
        cam: new T.PerspectiveCamera(30, 1, 0.1, 60),
        appear: 0,
        camPos: new T.Vector3(0, 1.38, 5.65),
        target: new T.Vector3(0, 1.05, 0),
        update: () => { },
      };
      SCENES[key](v);
      views.push(v);
    });
  }

  function resize() {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(innerWidth, innerHeight);
  }
  addEventListener("resize", resize);

  let vSnapRunner = null;
  const clock = new T.Clock();
  function loop() {
    requestAnimationFrame(loop);
    if (vSnapRunner) vSnapRunner();
    const dt = Math.min(clock.getDelta(), 0.05),
      t = clock.elapsedTime;
    mouse.sx += (mouse.x - mouse.sx) * 0.06;
    mouse.sy += (mouse.y - mouse.sy) * 0.06;

    const W = innerWidth,
      H = innerHeight;
    renderer.setScissorTest(false);
    renderer.clear();
    renderer.setScissorTest(true);

    for (const v of views) {
      const r = v.el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > H || r.right < 0 || r.left > W) continue;
      if (r.width < 4 || r.height < 4) continue;
      if (!v.el.classList.contains("in")) {
        v.appear = 0;
        continue;
      }
      v.appear = Math.min(1, v.appear + dt * 0.95);
      v.update(t, dt);

      v.cam.position.set(
        v.camPos.x + mouse.sx * 0.4,
        v.camPos.y - mouse.sy * 0.18,
        v.camPos.z
      );
      v.cam.lookAt(v.target);
      v.cam.aspect = r.width / r.height;
      v.cam.fov = v.cam.aspect < 1 ? 39 : 29;
      v.cam.updateProjectionMatrix();

      const left = Math.max(0, r.left);
      const right = Math.min(W, r.right);
      const top = Math.max(0, r.top);
      const bottom = Math.min(H, r.bottom);
      const sw = right - left,
        sh = bottom - top;
      if (sw <= 0 || sh <= 0) continue;

      renderer.setViewport(r.left, H - r.bottom, r.width, r.height);
      renderer.setScissor(left, H - bottom, sw, sh);
      renderer.render(v.scene, v.cam);
    }
  }

  resize();
  initViews();
  loop();
  setTimeout(renderFilmstrip, 250);
})();
