/* =====================================================================
   Edu — محرّك البث المباشر عالي الدقة (WebRTC HD Live Video)
   يعمل فوق قناة Supabase Realtime Broadcast الحالية (live-<examId>)
   دون أي جداول إضافية:
   - الطالب يبث فيديو الكاميرا الحقيقي (720p @ 30fps) مباشرة للمعلم.
   - Trickle ICE لسرعة اتصال أقل من ثانية + تعدد خوادم STUN.
   - دعم window.EDU_ICE لإضافة خادم TURN للشبكات المقيدة إن لزم.
   - يعود المعلم تلقائيًا إلى اللقطات كخيار احتياطي فقط عند تعذر P2P.
   ===================================================================== */
(function () {
  "use strict";

  var DEFAULT_ICE = [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun.cloudflare.com:3478" }
  ];

  function getIce() {
    if (Array.isArray(window.EDU_ICE) && window.EDU_ICE.length) {
      return window.EDU_ICE.concat(DEFAULT_ICE);
    }
    return DEFAULT_ICE;
  }

  function hasRTC() {
    return !!(window.RTCPeerConnection && window.RTCSessionDescription);
  }

  function randId(prefix) {
    return (prefix || "v") + "_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  }

  function send(ch, event, payload) {
    if (!ch) return;
    try {
      ch.send({ type: "broadcast", event: event, payload: payload });
    } catch (_) {}
  }

  async function tuneSenderHD(sender) {
    if (!sender || !sender.getParameters || !sender.setParameters) return;
    try {
      var params = sender.getParameters() || {};
      if (!params.encodings || !params.encodings.length) params.encodings = [{}];
      params.encodings[0].maxBitrate = 1500000;   // 1.5 Mbps crisp 720p
      params.encodings[0].maxFramerate = 30;
      params.degradationPreference = "maintain-resolution";
      await sender.setParameters(params);
    } catch (_) {}
  }

  /* ===================== جانب الطالب (المُرسِل / Publisher) ===================== */
  var STU = null;

  function closeStudentPeer(sid) {
    if (!STU) return;
    var entry = STU.peers[sid];
    if (!entry) return;
    delete STU.peers[sid];
    try { entry.pc.close(); } catch (_) {}
  }

  async function handleStudentWatch(payload) {
    if (!STU || !hasRTC()) return;
    var p = payload || {};
    if (String(p.to) !== String(STU.userId) || !p.sid) return;
    var sid = String(p.sid);
    var stream = STU.getStream ? STU.getStream() : STU.stream;
    if (!stream) return;
    var vTrack = stream.getVideoTracks().find(function (t) { return t.readyState === "live"; });
    if (!vTrack) return;

    // أعد إنشاء الاتصال إن كان موجودًا لنفس المشاهد لضمان تحديث المسار
    closeStudentPeer(sid);

    var pc = new RTCPeerConnection({ iceServers: getIce() });
    var entry = { pc: pc, pendingIce: [], remoteSet: false };
    STU.peers[sid] = entry;

    var sender = pc.addTrack(vTrack, stream);
    tuneSenderHD(sender);

    pc.onicecandidate = function (ev) {
      if (ev.candidate && STU && STU.peers[sid]) {
        send(STU.ch, "rtc-ice", {
          to: sid,
          from: STU.userId,
          candidate: ev.candidate.toJSON ? ev.candidate.toJSON() : ev.candidate
        });
      }
    };

    pc.onconnectionstatechange = function () {
      var st = pc.connectionState;
      if (st === "failed" || st === "closed") closeStudentPeer(sid);
    };

    try {
      var offer = await pc.createOffer({ offerToReceiveVideo: false, offerToReceiveAudio: false });
      if (!STU || STU.peers[sid] !== entry) return;
      await pc.setLocalDescription(offer);
      send(STU.ch, "rtc-offer", {
        to: sid,
        from: STU.userId,
        sdp: pc.localDescription.toJSON ? pc.localDescription.toJSON() : pc.localDescription
      });
    } catch (_) {
      closeStudentPeer(sid);
    }
  }

  async function handleStudentAnswer(payload) {
    if (!STU) return;
    var p = payload || {};
    if (String(p.to) !== String(STU.userId) || !p.from || !p.sdp) return;
    var entry = STU.peers[String(p.from)];
    if (!entry) return;
    try {
      await entry.pc.setRemoteDescription(new RTCSessionDescription(p.sdp));
      entry.remoteSet = true;
      while (entry.pendingIce.length) {
        var c = entry.pendingIce.shift();
        try { await entry.pc.addIceCandidate(new RTCIceCandidate(c)); } catch (_) {}
      }
    } catch (_) {
      closeStudentPeer(String(p.from));
    }
  }

  async function handleStudentIce(payload) {
    if (!STU) return;
    var p = payload || {};
    if (String(p.to) !== String(STU.userId) || !p.from || !p.candidate) return;
    var entry = STU.peers[String(p.from)];
    if (!entry) return;
    if (!entry.remoteSet) {
      entry.pendingIce.push(p.candidate);
      return;
    }
    try { await entry.pc.addIceCandidate(new RTCIceCandidate(p.candidate)); } catch (_) {}
  }

  function attachStudent(opts) {
    detachStudent();
    if (!opts || !opts.ch || !opts.userId) return;
    STU = {
      ch: opts.ch,
      userId: String(opts.userId),
      stream: opts.stream || null,
      getStream: opts.getStream || null,
      peers: {}
    };
    opts.ch
      .on("broadcast", { event: "rtc-watch" }, function (m) { handleStudentWatch(m && m.payload); })
      .on("broadcast", { event: "rtc-answer" }, function (m) { handleStudentAnswer(m && m.payload); })
      .on("broadcast", { event: "rtc-ice" }, function (m) { handleStudentIce(m && m.payload); })
      .on("broadcast", { event: "rtc-stop" }, function (m) {
        var p = (m && m.payload) || {};
        if (String(p.to) === STU.userId && p.sid) closeStudentPeer(String(p.sid));
      });
  }

  function detachStudent() {
    if (!STU) return;
    var peers = STU.peers;
    STU = null;
    Object.keys(peers).forEach(function (k) {
      try { peers[k].pc.close(); } catch (_) {}
    });
  }

  function hasActiveStudentPeer() {
    if (!STU) return false;
    return Object.keys(STU.peers).some(function (k) {
      var st = STU.peers[k].pc.connectionState;
      return st === "connected" || st === "connecting";
    });
  }

  /* ===================== جانب المعلم (المُشاهِد / Viewer) ===================== */
  function createViewer(opts) {
    var viewerId = randId("tch");
    var ch = opts.ch;
    var onState = opts.onState || function () {};
    var onTrack = opts.onTrack || function () {};
    var onStats = opts.onStats || function () {};
    var target = null;
    var pc = null;
    var pendingIce = [];
    var remoteSet = false;
    var timeoutId = null;
    var statsTimer = null;
    var lastFrames = 0;
    var lastTs = 0;
    var active = false;

    function clearTimers() {
      if (timeoutId) { clearTimeout(timeoutId); timeoutId = null; }
      if (statsTimer) { clearInterval(statsTimer); statsTimer = null; }
      lastFrames = 0;
      lastTs = 0;
    }

    function stop(silent) {
      var prev = target;
      target = null;
      active = false;
      pendingIce = [];
      remoteSet = false;
      clearTimers();
      if (prev && ch) send(ch, "rtc-stop", { to: prev, sid: viewerId });
      if (pc) {
        try { pc.close(); } catch (_) {}
        pc = null;
      }
      if (!silent) onState("idle");
    }

    function startStats() {
      if (statsTimer) clearInterval(statsTimer);
      statsTimer = setInterval(async function () {
        if (!pc || !active) return;
        try {
          var rep = await pc.getStats();
          var w = 0, h = 0, fps = 0;
          rep.forEach(function (r) {
            if (r.type === "inbound-rtp" && r.kind === "video") {
              w = r.frameWidth || w;
              h = r.frameHeight || h;
              if (typeof r.framesPerSecond === "number" && r.framesPerSecond > 0) {
                fps = Math.round(r.framesPerSecond);
              } else if (typeof r.framesDecoded === "number" && lastTs) {
                var dt = (r.timestamp - lastTs) / 1000;
                if (dt > 0) fps = Math.round((r.framesDecoded - lastFrames) / dt);
              }
              if (typeof r.framesDecoded === "number") {
                lastFrames = r.framesDecoded;
                lastTs = r.timestamp;
              }
            }
          });
          if (w || h || fps) onStats({ width: w, height: h, fps: fps });
        } catch (_) {}
      }, 1500);
    }

    async function handleOffer(payload) {
      var p = payload || {};
      if (String(p.to) !== viewerId || !target || String(p.from) !== target || !p.sdp) return;
      if (pc) { try { pc.close(); } catch (_) {} pc = null; }
      pendingIce = [];
      remoteSet = false;

      var cur = new RTCPeerConnection({ iceServers: getIce() });
      pc = cur;

      cur.ontrack = function (ev) {
        if (pc !== cur) return;
        var stream = (ev.streams && ev.streams[0]) || new MediaStream([ev.track]);
        onTrack(stream, ev.track);
      };

      cur.onicecandidate = function (ev) {
        if (ev.candidate && pc === cur && target) {
          send(ch, "rtc-ice", {
            to: target,
            from: viewerId,
            candidate: ev.candidate.toJSON ? ev.candidate.toJSON() : ev.candidate
          });
        }
      };

      cur.onconnectionstatechange = function () {
        if (pc !== cur) return;
        var st = cur.connectionState;
        if (st === "connected") {
          active = true;
          if (timeoutId) { clearTimeout(timeoutId); timeoutId = null; }
          onState("live");
          startStats();
        } else if (st === "failed" || st === "disconnected") {
          active = false;
          onState("fallback");
        }
      };

      try {
        await cur.setRemoteDescription(new RTCSessionDescription(p.sdp));
        if (pc !== cur) return;
        remoteSet = true;
        while (pendingIce.length) {
          var c = pendingIce.shift();
          try { await cur.addIceCandidate(new RTCIceCandidate(c)); } catch (_) {}
        }
        var ans = await cur.createAnswer();
        if (pc !== cur) return;
        await cur.setLocalDescription(ans);
        send(ch, "rtc-answer", {
          to: target,
          from: viewerId,
          sdp: cur.localDescription.toJSON ? cur.localDescription.toJSON() : cur.localDescription
        });
      } catch (_) {
        onState("fallback");
      }
    }

    async function handleIce(payload) {
      var p = payload || {};
      if (String(p.to) !== viewerId || !p.candidate) return;
      if (!pc || !remoteSet) {
        pendingIce.push(p.candidate);
        return;
      }
      try { await pc.addIceCandidate(new RTCIceCandidate(p.candidate)); } catch (_) {}
    }

    ch
      .on("broadcast", { event: "rtc-offer" }, function (m) { handleOffer(m && m.payload); })
      .on("broadcast", { event: "rtc-ice" }, function (m) { handleIce(m && m.payload); });

    function watch(studentId) {
      stop(true);
      if (!studentId || !hasRTC()) {
        onState("fallback");
        return;
      }
      target = String(studentId);
      onState("connecting");
      send(ch, "rtc-watch", { to: target, sid: viewerId });
      // إذا لم يصل اتصال WebRTC خلال 8 ثوانٍ ننتقل تلقائيًا إلى اللقطات كبديل
      timeoutId = setTimeout(function () {
        if (!active && target === String(studentId)) onState("fallback");
      }, 8000);
    }

    function destroy() {
      stop(true);
    }

    return {
      watch: watch,
      stop: stop,
      destroy: destroy,
      isLive: function () { return active; }
    };
  }

  window.EduLiveRTC = {
    supported: hasRTC,
    attachStudent: attachStudent,
    detachStudent: detachStudent,
    hasActiveStudentPeer: hasActiveStudentPeer,
    createViewer: createViewer
  };
})();
