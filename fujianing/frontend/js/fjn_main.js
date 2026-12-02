/**
 * 姓名：付佳宁 | 学号：24002120623 |
 * 时间：2026-11-20 | 大模型：DeepSeek-V4.1-Flash
 * 说明：首页 canvas 粒子连线背景动画 + 页面基础交互
 */
(function () {
  'use strict';

  var fjnCanvas = document.getElementById('fjnBgCanvas');
  var fjnNavList = document.getElementById('fjnNavList');

  if (fjnNavList) {
    var fjnNavCount = fjnNavList.querySelectorAll('.fjn_nav__link').length;
    console.log('[fjn_index] 页面导航入口数量：' + fjnNavCount);
  }

  if (!fjnCanvas || !fjnCanvas.getContext) {
    console.error('[fjn_index] 当前浏览器不支持 canvas，背景动画已跳过');
    return;
  }

  var fjnCtx = fjnCanvas.getContext('2d');
  var fjnDpr = Math.min(window.devicePixelRatio || 1, 2);
  var fjnParticles = [];
  var fjnWidth = 0;
  var fjnHeight = 0;
  var fjnLinkDistance = 140;
  var fjnPointerDistance = 170;
  var fjnPointer = { x: -9999, y: -9999 };
  var fjnPalette = ['110, 231, 255', '139, 123, 255', '255, 158, 196'];

  function fjnRandom(fjnMin, fjnMax) {
    return fjnMin + Math.random() * (fjnMax - fjnMin);
  }

  function fjnCreateParticles() {
    var fjnCount = Math.min(120, Math.max(40, Math.round((fjnWidth * fjnHeight) / 17000)));
    fjnParticles = [];
    for (var fjnI = 0; fjnI < fjnCount; fjnI++) {
      fjnParticles.push({
        x: Math.random() * fjnWidth,
        y: Math.random() * fjnHeight,
        vx: fjnRandom(-0.32, 0.32),
        vy: fjnRandom(-0.32, 0.32),
        radius: fjnRandom(1, 2.4),
        color: fjnPalette[Math.floor(Math.random() * fjnPalette.length)]
      });
    }
  }

  function fjnResizeCanvas() {
    fjnWidth = window.innerWidth;
    fjnHeight = window.innerHeight;
    fjnCanvas.width = Math.round(fjnWidth * fjnDpr);
    fjnCanvas.height = Math.round(fjnHeight * fjnDpr);
    fjnCanvas.style.width = fjnWidth + 'px';
    fjnCanvas.style.height = fjnHeight + 'px';
    fjnCtx.setTransform(fjnDpr, 0, 0, fjnDpr, 0, 0);
    fjnCreateParticles();
  }

  function fjnMoveParticles() {
    for (var fjnI = 0; fjnI < fjnParticles.length; fjnI++) {
      var fjnPoint = fjnParticles[fjnI];
      fjnPoint.x += fjnPoint.vx;
      fjnPoint.y += fjnPoint.vy;

      if (fjnPoint.x < -20) {
        fjnPoint.x = fjnWidth + 20;
      } else if (fjnPoint.x > fjnWidth + 20) {
        fjnPoint.x = -20;
      }

      if (fjnPoint.y < -20) {
        fjnPoint.y = fjnHeight + 20;
      } else if (fjnPoint.y > fjnHeight + 20) {
        fjnPoint.y = -20;
      }
    }
  }

  function fjnDrawLinks() {
    for (var fjnI = 0; fjnI < fjnParticles.length; fjnI++) {
      var fjnA = fjnParticles[fjnI];

      for (var fjnJ = fjnI + 1; fjnJ < fjnParticles.length; fjnJ++) {
        var fjnB = fjnParticles[fjnJ];
        var fjnDx = fjnA.x - fjnB.x;
        var fjnDy = fjnA.y - fjnB.y;
        var fjnDistance = Math.sqrt(fjnDx * fjnDx + fjnDy * fjnDy);

        if (fjnDistance < fjnLinkDistance) {
          fjnCtx.beginPath();
          fjnCtx.strokeStyle = 'rgba(140, 180, 255, ' + (0.16 * (1 - fjnDistance / fjnLinkDistance)).toFixed(3) + ')';
          fjnCtx.lineWidth = 1;
          fjnCtx.moveTo(fjnA.x, fjnA.y);
          fjnCtx.lineTo(fjnB.x, fjnB.y);
          fjnCtx.stroke();
        }
      }

      var fjnPdx = fjnA.x - fjnPointer.x;
      var fjnPdy = fjnA.y - fjnPointer.y;
      var fjnPointerGap = Math.sqrt(fjnPdx * fjnPdx + fjnPdy * fjnPdy);

      if (fjnPointerGap < fjnPointerDistance) {
        fjnCtx.beginPath();
        fjnCtx.strokeStyle = 'rgba(110, 231, 255, ' + (0.3 * (1 - fjnPointerGap / fjnPointerDistance)).toFixed(3) + ')';
        fjnCtx.lineWidth = 1;
        fjnCtx.moveTo(fjnA.x, fjnA.y);
        fjnCtx.lineTo(fjnPointer.x, fjnPointer.y);
        fjnCtx.stroke();
      }
    }
  }

  function fjnDrawDots() {
    for (var fjnI = 0; fjnI < fjnParticles.length; fjnI++) {
      var fjnPoint = fjnParticles[fjnI];
      fjnCtx.beginPath();
      fjnCtx.fillStyle = 'rgba(' + fjnPoint.color + ', 0.75)';
      fjnCtx.arc(fjnPoint.x, fjnPoint.y, fjnPoint.radius, 0, Math.PI * 2);
      fjnCtx.fill();
    }
  }

  function fjnRenderFrame() {
    fjnCtx.clearRect(0, 0, fjnWidth, fjnHeight);
    fjnMoveParticles();
    fjnDrawLinks();
    fjnDrawDots();
    window.requestAnimationFrame(fjnRenderFrame);
  }

  window.addEventListener('resize', fjnResizeCanvas);
  window.addEventListener('mousemove', function (fjnEvent) {
    fjnPointer.x = fjnEvent.clientX;
    fjnPointer.y = fjnEvent.clientY;
  });
  window.addEventListener('mouseout', function () {
    fjnPointer.x = -9999;
    fjnPointer.y = -9999;
  });

  fjnResizeCanvas();
  window.requestAnimationFrame(fjnRenderFrame);
  console.log('[fjn_index] canvas 背景动画已启动');
})();
