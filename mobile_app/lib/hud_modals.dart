import 'dart:async';
import 'dart:math';
import 'package:flutter/material.dart';

class FuturisticFaceUnlockModal extends StatefulWidget {
  final String memberName;
  final String doorName;
  final VoidCallback onGranted;
  final VoidCallback onDenied;

  const FuturisticFaceUnlockModal({
    super.key,
    required this.memberName,
    required this.doorName,
    required this.onGranted,
    required this.onDenied,
  });

  @override
  State<FuturisticFaceUnlockModal> createState() => _FuturisticFaceUnlockModalState();
}

class _FuturisticFaceUnlockModalState extends State<FuturisticFaceUnlockModal>
    with SingleTickerProviderStateMixin {
  late final AnimationController _ctrl;
  int stage = 0; // 0: Ready, 1: Detect, 2: Liveness, 3: 1:1 Match, 4: BLE HMAC, 5: Granted, -1: Denied

  @override
  void initState() {
    super.initState();
    _ctrl = AnimationController(vsync: this, duration: const Duration(seconds: 4))..repeat();
  }

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  void _startScan({bool fail = false}) {
    setState(() => stage = 1);
    Timer(const Duration(milliseconds: 750), () {
      if (!mounted) return;
      setState(() => stage = 2);
      Timer(const Duration(milliseconds: 850), () {
        if (!mounted) return;
        if (fail) {
          setState(() => stage = -1);
          widget.onDenied();
          return;
        }
        setState(() => stage = 3);
        Timer(const Duration(milliseconds: 850), () {
          if (!mounted) return;
          setState(() => stage = 4);
          Timer(const Duration(milliseconds: 850), () {
            if (!mounted) return;
            setState(() => stage = 5);
            widget.onGranted();
          });
        });
      });
    });
  }

  String get _statusText {
    switch (stage) {
      case 1:
        return 'DETECTING FACE & 68 LANDMARKS...';
      case 2:
        return 'LIVENESS CHECK: BLINK TWICE...';
      case 3:
        return '1:1 MATCHING ${widget.memberName.toUpperCase()}...';
      case 4:
        return 'BLE CHALLENGE-RESPONSE (HMAC)...';
      case 5:
        return '${widget.doorName.toUpperCase()} UNLOCKED!';
      case -1:
        return 'ACCESS DENIED • MISMATCH';
      default:
        return 'ALIGN FACE IN BIOMETRIC SCANNER';
    }
  }

  @override
  Widget build(BuildContext context) {
    final color = stage == -1
        ? const Color(0xFFF43F5E)
        : stage == 5
            ? const Color(0xFF10B981)
            : const Color(0xFF22D3EE);

    return Dialog(
      backgroundColor: const Color(0xFF070E1C),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(28),
        side: BorderSide(color: color.withValues(alpha: 0.4)),
      ),
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('1:1 BIOMETRIC HUD',
                          style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, letterSpacing: 1.5, color: color)),
                      Text('${widget.memberName} → ${widget.doorName}',
                          style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: Colors.white)),
                    ],
                  ),
                ),
                IconButton(
                  onPressed: () => Navigator.pop(context),
                  icon: const Icon(Icons.close, color: Colors.white70),
                ),
              ],
            ),
            const SizedBox(height: 16),
            Container(
              height: 240,
              width: double.infinity,
              decoration: BoxDecoration(
                color: const Color(0xFF040812),
                borderRadius: BorderRadius.circular(20),
                border: Border.all(color: color.withValues(alpha: 0.35)),
              ),
              child: AnimatedBuilder(
                animation: _ctrl,
                builder: (_, __) => CustomPaint(
                  painter: _FuturisticHudPainter(progress: _ctrl.value, accent: color),
                ),
              ),
            ),
            const SizedBox(height: 12),
            Text(
              _statusText,
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, letterSpacing: 1.1, color: color),
            ),
            const SizedBox(height: 16),
            Row(
              children: [
                Expanded(
                  child: FilledButton(
                    onPressed: () => _startScan(fail: false),
                    style: FilledButton.styleFrom(
                      backgroundColor: const Color(0xFF06B6D4),
                      foregroundColor: Colors.black,
                      padding: const EdgeInsets.symmetric(vertical: 14),
                    ),
                    child: const Text('SCAN FACE', style: TextStyle(fontWeight: FontWeight.bold)),
                  ),
                ),
                const SizedBox(width: 10),
                OutlinedButton(
                  onPressed: () => _startScan(fail: true),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: Colors.white70,
                    padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 14),
                  ),
                  child: const Text('Mismatch'),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class FuturisticFaceEnrollModal extends StatefulWidget {
  final String memberName;
  final VoidCallback onEnrolled;

  const FuturisticFaceEnrollModal({
    super.key,
    required this.memberName,
    required this.onEnrolled,
  });

  @override
  State<FuturisticFaceEnrollModal> createState() => _FuturisticFaceEnrollModalState();
}

class _FuturisticFaceEnrollModalState extends State<FuturisticFaceEnrollModal>
    with SingleTickerProviderStateMixin {
  late final AnimationController _ctrl;
  int poseIndex = 0;
  final List<String> poses = const [
    'Pose 1/4: Look Straight (Frontal)',
    'Pose 2/4: Turn Slightly Left',
    'Pose 3/4: Turn Slightly Right',
    'Pose 4/4: Dim Light Verification',
  ];

  @override
  void initState() {
    super.initState();
    _ctrl = AnimationController(vsync: this, duration: const Duration(seconds: 4))..repeat();
  }

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final done = poseIndex >= 4;
    final color = done ? const Color(0xFF10B981) : const Color(0xFF22D3EE);

    return Dialog(
      backgroundColor: const Color(0xFF070E1C),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(28),
        side: BorderSide(color: color.withValues(alpha: 0.4)),
      ),
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('ON-DEVICE FACE ENROLLMENT',
                        style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, letterSpacing: 1.4, color: color)),
                    Text(widget.memberName,
                        style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: Colors.white)),
                  ],
                ),
                IconButton(
                  onPressed: () => Navigator.pop(context),
                  icon: const Icon(Icons.close, color: Colors.white70),
                ),
              ],
            ),
            const SizedBox(height: 16),
            Container(
              height: 210,
              width: double.infinity,
              decoration: BoxDecoration(
                color: const Color(0xFF040812),
                borderRadius: BorderRadius.circular(20),
                border: Border.all(color: color.withValues(alpha: 0.35)),
              ),
              child: AnimatedBuilder(
                animation: _ctrl,
                builder: (_, __) => CustomPaint(
                  painter: _FuturisticHudPainter(progress: _ctrl.value, accent: color),
                ),
              ),
            ),
            const SizedBox(height: 12),
            Text(
              done ? 'ENCRYPTED TEMPLATE GENERATED!' : poses[poseIndex],
              style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: color),
            ),
            const SizedBox(height: 4),
            const Text(
              'No raw photos stored • Hardware-backed key protection',
              style: TextStyle(fontSize: 11, color: Colors.grey),
            ),
            const SizedBox(height: 16),
            SizedBox(
              width: double.infinity,
              child: FilledButton(
                onPressed: () {
                  if (!done) {
                    setState(() => poseIndex += 1);
                    if (poseIndex == 4) {
                      widget.onEnrolled();
                    }
                  } else {
                    Navigator.pop(context);
                  }
                },
                style: FilledButton.styleFrom(
                  backgroundColor: done ? const Color(0xFF10B981) : const Color(0xFF06B6D4),
                  foregroundColor: Colors.black,
                  padding: const EdgeInsets.symmetric(vertical: 14),
                ),
                child: Text(
                  done ? 'SAVE ENCRYPTED TEMPLATE' : 'CAPTURE POSE ${poseIndex + 1} / 4',
                  style: const TextStyle(fontWeight: FontWeight.bold),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _FuturisticHudPainter extends CustomPainter {
  final double progress;
  final Color accent;

  _FuturisticHudPainter({required this.progress, required this.accent});

  @override
  void paint(Canvas canvas, Size size) {
    final cx = size.width / 2;
    final cy = size.height / 2;
    final angle = progress * 2 * pi;

    // Sweeping laser scanline
    final scanY = ((sin(angle * 1.5) + 1) / 2) * (size.height - 24) + 12;
    final scanPaint = Paint()
      ..shader = LinearGradient(
        begin: Alignment.topCenter,
        end: Alignment.bottomCenter,
        colors: [Colors.transparent, accent.withValues(alpha: 0.45), Colors.transparent],
      ).createShader(Rect.fromLTWH(16, scanY - 12, size.width - 32, 24));
    canvas.drawRect(Rect.fromLTWH(16, scanY - 12, size.width - 32, 24), scanPaint);

    // Rotating segmented arcs
    final arcPaint = Paint()
      ..color = accent
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2.0;
    for (int i = 0; i < 4; i++) {
      canvas.drawArc(
        Rect.fromCircle(center: Offset(cx, cy), radius: 76),
        angle + i * (pi / 2) + 0.15,
        1.0,
        false,
        arcPaint,
      );
    }

    // Inner counter-rotating ring
    final innerPaint = Paint()
      ..color = const Color(0xFF3B82F6).withValues(alpha: 0.7)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.2;
    for (int i = 0; i < 6; i++) {
      canvas.drawArc(
        Rect.fromCircle(center: Offset(cx, cy), radius: 60),
        -angle + i * (pi / 3),
        0.55,
        false,
        innerPaint,
      );
    }

    // 68-node-style facial landmark mesh
    final meshPaint = Paint()
      ..color = accent.withValues(alpha: 0.8)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.0;

    final pts = <Offset>[
      Offset(cx - 28, cy - 10),
      Offset(cx + 28, cy - 10),
      Offset(cx - 18, cy - 24),
      Offset(cx + 18, cy - 24),
      Offset(cx - 14, cy - 14),
      Offset(cx + 14, cy - 14),
      Offset(cx, cy - 10),
      Offset(cx, cy + 6),
      Offset(cx - 14, cy + 22),
      Offset(cx + 14, cy + 22),
      Offset(cx, cy + 40),
    ];

    final edges = [
      [0, 2], [2, 6], [6, 3], [3, 1],
      [0, 8], [8, 10], [10, 9], [9, 1],
      [4, 6], [5, 6], [6, 7], [7, 8], [7, 9],
    ];

    for (final e in edges) {
      canvas.drawLine(pts[e[0]], pts[e[1]], meshPaint);
    }

    final dotPaint = Paint()..color = accent;
    for (final p in pts) {
      canvas.drawCircle(p, 2.3, dotPaint);
    }
  }

  @override
  bool shouldRepaint(covariant _FuturisticHudPainter oldDelegate) =>
      oldDelegate.progress != progress || oldDelegate.accent != accent;
}
