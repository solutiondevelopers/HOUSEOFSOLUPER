import React, { useEffect, useRef } from 'react';

export const Background3D = ({ theme }) => {
  const canvasRef = useRef(null);
  const mouseRef = useRef({ x: 0, y: 0 });
  const scrollRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let animationFrameId;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', resize);
    resize();

    const handleMouseMove = (e) => {
      mouseRef.current = { x: e.clientX - canvas.width / 2, y: e.clientY - canvas.height / 2 };
    };
    window.addEventListener('mousemove', handleMouseMove);

    let lastScrollY = window.scrollY;
    const handleScroll = () => {
      scrollRef.current = window.scrollY - lastScrollY;
      lastScrollY = window.scrollY;
    };
    window.addEventListener('scroll', handleScroll);

    // Generate 3D floating cubes
    const cubes = Array.from({ length: 45 }, () => ({
      x: (Math.random() - 0.5) * canvas.width * 1.4,
      y: (Math.random() - 0.5) * canvas.height * 1.4,
      z: Math.random() * 800 + 150,
      size: Math.random() * 45 + 25,
      vx: 0,
      vy: 0,
      vz: 0,
      baseVx: (Math.random() - 0.5) * 0.35,
      baseVy: (Math.random() - 0.5) * 0.35,
      baseVz: (Math.random() - 0.5) * 0.35,
      rotX: Math.random() * Math.PI,
      rotY: Math.random() * Math.PI,
      rotZ: Math.random() * Math.PI,
      vRotX: (Math.random() - 0.5) * 0.018,
      vRotY: (Math.random() - 0.5) * 0.018,
      vRotZ: (Math.random() - 0.5) * 0.015
    }));

    const particles = Array.from({ length: 60 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.6,
      vy: (Math.random() - 0.5) * 0.6,
      size: Math.random() * 2.5 + 1,
      opacity: Math.random() * 0.25 + 0.08
    }));

    const project = (x, y, z) => {
      const scale = 800 / (800 + z);
      return { x: x * scale + canvas.width / 2, y: y * scale + canvas.height / 2, scale };
    };

    const rotateX = (x, y, z, angle) => {
      const cos = Math.cos(angle), sin = Math.sin(angle);
      return { x, y: y * cos - z * sin, z: y * sin + z * cos };
    };
    const rotateY = (x, y, z, angle) => {
      const cos = Math.cos(angle), sin = Math.sin(angle);
      return { x: x * cos + z * sin, y, z: -x * sin + z * cos };
    };
    const rotateZ = (x, y, z, angle) => {
      const cos = Math.cos(angle), sin = Math.sin(angle);
      return { x: x * cos - y * sin, y: x * sin + y * cos, z };
    };

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Theme-based colors
      // Light mode: Dark charcoal / slate (#333333 / 51, 51, 51) so cubes are crisp and prominent
      // Dark mode: High contrast amber gold (245, 158, 11) or indigo accent (79, 70, 229)
      // Bot mode: Matrix cyber cyan / green (0, 255, 204)
      const primaryRgb = theme === 'bot'
        ? '0, 255, 204'
        : (theme === 'light' ? '51, 51, 51' : '245, 158, 11');

      const secondaryRgb = theme === 'bot'
        ? '34, 197, 94'
        : (theme === 'light' ? '217, 119, 6' : '79, 70, 229');

      // Draw drifting particles
      particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;

        ctx.fillStyle = `rgba(${primaryRgb}, ${p.opacity})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      });

      // Draw 3D Floating Cubes
      cubes.forEach(cube => {
        cube.x += cube.vx + cube.baseVx;
        cube.y += cube.vy + cube.baseVy;
        cube.z += cube.vz + cube.baseVz;

        // Mouse interaction
        const dx = cube.x - mouseRef.current.x * 1.5;
        const dy = cube.y - mouseRef.current.y * 1.5;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 400) {
          cube.vx += (dx / 400) * 0.8;
          cube.vy += (dy / 400) * 0.8;
        }

        if (Math.abs(scrollRef.current) > 0.1) {
          cube.vy -= scrollRef.current * 0.15;
        }

        cube.rotX += cube.vRotX;
        cube.rotY += cube.vRotY;
        cube.rotZ += cube.vRotZ;

        cube.vx *= 0.95;
        cube.vy *= 0.95;
        cube.vz *= 0.95;

        const boundX = canvas.width * 1.2;
        const boundY = canvas.height * 1.2;

        if (cube.x > boundX) cube.x = -boundX;
        else if (cube.x < -boundX) cube.x = boundX;

        if (cube.y > boundY) cube.y = -boundY;
        else if (cube.y < -boundY) cube.y = boundY;

        if (cube.z > 1200) cube.z = 100;
        else if (cube.z < 100) cube.z = 1200;

        const s = cube.size;
        const rawVertices = [
          { x: -s, y: -s, z: -s }, { x: s, y: -s, z: -s }, { x: s, y: s, z: -s }, { x: -s, y: s, z: -s },
          { x: -s, y: -s, z: s }, { x: s, y: -s, z: s }, { x: s, y: s, z: s }, { x: -s, y: s, z: s }
        ];

        const vertices = rawVertices.map(v => {
          let p = rotateX(v.x, v.y, v.z, cube.rotX);
          p = rotateY(p.x, p.y, p.z, cube.rotY);
          p = rotateZ(p.x, p.y, p.z, cube.rotZ);
          return project(p.x + cube.x, p.y + cube.y, p.z + cube.z);
        });

        // Calculate opacity based on depth z and theme
        const depthFactor = Math.max(0, 1 - cube.z / 1200);
        const baseOpacity = theme === 'light' ? 0.38 : (theme === 'bot' ? 0.5 : 0.42);
        const strokeOpacity = Math.min(0.85, Math.max(0.12, depthFactor * baseOpacity));
        const fillOpacity = strokeOpacity * (theme === 'light' ? 0.08 : 0.05);

        // Fill front faces for 3D depth perception
        const faces = [
          [0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4],
          [2, 3, 7, 6], [0, 3, 7, 4], [1, 2, 6, 5]
        ];

        faces.forEach(f => {
          ctx.beginPath();
          ctx.moveTo(vertices[f[0]].x, vertices[f[0]].y);
          ctx.lineTo(vertices[f[1]].x, vertices[f[1]].y);
          ctx.lineTo(vertices[f[2]].x, vertices[f[2]].y);
          ctx.lineTo(vertices[f[3]].x, vertices[f[3]].y);
          ctx.closePath();
          ctx.fillStyle = `rgba(${primaryRgb}, ${fillOpacity})`;
          ctx.fill();
        });

        // Draw 12 Wireframe Edges
        ctx.beginPath();
        const edges = [
          [0, 1], [1, 2], [2, 3], [3, 0],
          [4, 5], [5, 6], [6, 7], [7, 4],
          [0, 4], [1, 5], [2, 6], [3, 7]
        ];
        ctx.strokeStyle = `rgba(${primaryRgb}, ${strokeOpacity})`;
        ctx.lineWidth = Math.max(1.2, 2.2 * vertices[0].scale);
        edges.forEach(e => {
          ctx.moveTo(vertices[e[0]].x, vertices[e[0]].y);
          ctx.lineTo(vertices[e[1]].x, vertices[e[1]].y);
        });
        ctx.stroke();

        // Draw vertex dots for a futuristic digital museum look
        vertices.forEach(v => {
          ctx.beginPath();
          ctx.arc(v.x, v.y, Math.max(1.5, 2.5 * v.scale), 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${secondaryRgb}, ${strokeOpacity * 1.2})`;
          ctx.fill();
        });
      });

      scrollRef.current *= 0.9;
      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('scroll', handleScroll);
    };
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      id="bg-canvas"
      className="fixed top-0 left-0 w-full h-full pointer-events-none z-0"
    />
  );
};
