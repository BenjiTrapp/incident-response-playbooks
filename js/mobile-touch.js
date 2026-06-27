/* =====================================================================
   mobile-touch.js — touch → mouse bridge for the SVG canvases.

   The DM / PB / Impact editors only listen for mousedown/mousemove/
   mouseup/wheel/contextmenu (reading e.clientX/clientY). Rather than
   duplicate their interaction logic, this bridge synthesizes those same
   events from touch input:

     • 1 finger drag  → mousedown / mousemove / mouseup  (pan, node drag,
                        connect-drag, selection — whatever the editor does)
     • 2 finger pinch → wheel events at the pinch midpoint (zoom)
     • long press     → contextmenu (the right-click menu)

   Synthetic events are dispatched on the element under the finger so
   e.target is correct, then bubble up to the editor's svg listener.
   ===================================================================== */
(function () {
  var LONGPRESS_MS = 500;   // hold duration to open the context menu
  var MOVE_TOL     = 10;    // px of movement that cancels a long press

  function bridge(svg) {
    if (!svg) return;

    var pinch = null;        // { dist } while two fingers are down
    var lpTimer = null;      // pending long-press timer
    var startPt = null;      // first-touch position (for long-press cancel)

    function dispatchMouse(type, t, opts) {
      opts = opts || {};
      var target = document.elementFromPoint(t.clientX, t.clientY) || svg;
      target.dispatchEvent(new MouseEvent(type, {
        bubbles: true, cancelable: true, view: window,
        clientX: t.clientX, clientY: t.clientY,
        button: 0, buttons: opts.up ? 0 : 1
      }));
    }

    function cancelLongPress() {
      if (lpTimer) { clearTimeout(lpTimer); lpTimer = null; }
    }

    svg.addEventListener('touchstart', function (e) {
      if (e.touches.length === 1) {
        pinch = null;
        var t = e.touches[0];
        startPt = { x: t.clientX, y: t.clientY };
        dispatchMouse('mousedown', t);
        cancelLongPress();
        lpTimer = setTimeout(function () {
          lpTimer = null;
          var target = document.elementFromPoint(startPt.x, startPt.y) || svg;
          target.dispatchEvent(new MouseEvent('contextmenu', {
            bubbles: true, cancelable: true, view: window,
            clientX: startPt.x, clientY: startPt.y
          }));
        }, LONGPRESS_MS);
      } else if (e.touches.length === 2) {
        // second finger → end the single-touch gesture, begin pinch-zoom
        cancelLongPress();
        dispatchMouse('mouseup', e.touches[0], { up: true });
        var dx = e.touches[0].clientX - e.touches[1].clientX;
        var dy = e.touches[0].clientY - e.touches[1].clientY;
        pinch = { dist: Math.hypot(dx, dy) || 1 };
      }
      e.preventDefault();
    }, { passive: false });

    svg.addEventListener('touchmove', function (e) {
      if (pinch && e.touches.length === 2) {
        var dx = e.touches[0].clientX - e.touches[1].clientX;
        var dy = e.touches[0].clientY - e.touches[1].clientY;
        var dist = Math.hypot(dx, dy) || 1;
        var cx = (e.touches[0].clientX + e.touches[1].clientX) / 2;
        var cy = (e.touches[0].clientY + e.touches[1].clientY) / 2;
        // Translate the change in finger distance into a wheel step.
        svg.dispatchEvent(new WheelEvent('wheel', {
          bubbles: true, cancelable: true,
          clientX: cx, clientY: cy,
          deltaY: dist < pinch.dist ? 120 : -120
        }));
        pinch.dist = dist;
      } else if (e.touches.length === 1) {
        var t = e.touches[0];
        if (startPt && Math.hypot(t.clientX - startPt.x, t.clientY - startPt.y) > MOVE_TOL) {
          cancelLongPress();
        }
        dispatchMouse('mousemove', t);
      }
      e.preventDefault();
    }, { passive: false });

    function endTouch(e) {
      cancelLongPress();
      if (pinch) { pinch = null; return; }
      if (e.changedTouches && e.changedTouches.length) {
        dispatchMouse('mouseup', e.changedTouches[0], { up: true });
      }
    }
    svg.addEventListener('touchend', function (e) { endTouch(e); e.preventDefault(); }, { passive: false });
    svg.addEventListener('touchcancel', endTouch, { passive: false });
  }

  window.addEventListener('load', function () {
    ['dm-canvas', 'pb-canvas', 'impact-canvas'].forEach(function (id) {
      bridge(document.getElementById(id));
    });
  });
})();
