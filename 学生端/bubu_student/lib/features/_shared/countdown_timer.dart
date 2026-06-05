import 'dart:async';

import 'package:flutter/material.dart';

import '../../app/tokens.dart';

/// 倒计时胶囊：⏱ MM:SS。剩余 ≤ warnAt 时转警示色，归零触发 [onElapsed]。
///
/// 用于随堂练强制作答页与作业作答页顶部。
class CountdownTimer extends StatefulWidget {
  final Duration duration;
  final bool running;
  final VoidCallback? onElapsed;
  final Duration warnAt;

  const CountdownTimer({
    super.key,
    required this.duration,
    this.running = true,
    this.onElapsed,
    this.warnAt = const Duration(seconds: 60),
  });

  @override
  State<CountdownTimer> createState() => _CountdownTimerState();
}

class _CountdownTimerState extends State<CountdownTimer> {
  late int _remaining; // 秒
  Timer? _timer;
  bool _fired = false;

  @override
  void initState() {
    super.initState();
    _remaining = widget.duration.inSeconds;
    if (widget.running) _start();
  }

  @override
  void didUpdateWidget(covariant CountdownTimer old) {
    super.didUpdateWidget(old);
    if (widget.running && _timer == null && _remaining > 0) {
      _start();
    } else if (!widget.running) {
      _timer?.cancel();
      _timer = null;
    }
  }

  void _start() {
    _timer = Timer.periodic(const Duration(seconds: 1), (_) {
      if (_remaining <= 0) {
        _timer?.cancel();
        _timer = null;
        if (!_fired) {
          _fired = true;
          widget.onElapsed?.call();
        }
        return;
      }
      setState(() => _remaining--);
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  String get _text {
    final m = (_remaining ~/ 60).toString().padLeft(2, '0');
    final s = (_remaining % 60).toString().padLeft(2, '0');
    return '$m:$s';
  }

  @override
  Widget build(BuildContext context) {
    final warn = _remaining <= widget.warnAt.inSeconds;
    final color = warn ? AppColors.danger : AppColors.brand;
    final bg = warn ? AppColors.subjectRedBg : AppColors.brandSurface;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 9),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(AppRadius.chip + 4),
        border: Border.all(color: color.withValues(alpha: 0.35)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(Icons.access_time_rounded, size: 18, color: color),
          const SizedBox(width: 7),
          Text(
            _text,
            style: TextStyle(
              fontSize: 16,
              fontWeight: FontWeight.w700,
              color: color,
              fontFeatures: const [FontFeature.tabularFigures()],
            ),
          ),
        ],
      ),
    );
  }
}
