import 'package:flutter/material.dart';

import '../../app/tokens.dart';
import '../../core/widgets/status_chip.dart';

class AnswerRecordPage extends StatefulWidget {
  final bool initialVideoMode;

  const AnswerRecordPage({super.key, this.initialVideoMode = false});

  @override
  State<AnswerRecordPage> createState() => _AnswerRecordPageState();
}

class _AnswerRecordPageState extends State<AnswerRecordPage> {
  late bool _videoMode;
  bool _recorded = false;
  double _uploadProgress = 0;

  @override
  void initState() {
    super.initState();
    _videoMode = widget.initialVideoMode;
  }

  void _toggleRecord() {
    setState(() => _recorded = true);
  }

  void _submit() {
    setState(() => _uploadProgress = 1);
    Navigator.of(context).pop(true);
  }

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final compact = constraints.maxWidth < 980;
        return Material(
          color: AppColors.pageBg,
          child: Column(
            children: [
              _header(compact: compact),
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(16, 12, 16, 10),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Expanded(child: _recordPanel()),
                      const SizedBox(width: 14),
                      SizedBox(
                        width: compact ? 250 : 330,
                        child: _sidePanel(compact: compact),
                      ),
                    ],
                  ),
                ),
              ),
              _bottomBar(compact: compact),
            ],
          ),
        );
      },
    );
  }

  Widget _header({required bool compact}) {
    return Container(
      height: 60,
      padding: const EdgeInsets.symmetric(horizontal: 18),
      decoration: const BoxDecoration(
        color: AppColors.chromeBg,
        border: Border(bottom: BorderSide(color: AppColors.border)),
      ),
      child: Row(
        children: [
          InkWell(
            onTap: () => Navigator.of(context).maybePop(),
            borderRadius: BorderRadius.circular(10),
            child: const Padding(
              padding: EdgeInsets.all(8),
              child: Icon(
                Icons.arrow_back_rounded,
                size: 28,
                color: AppColors.textTitle,
              ),
            ),
          ),
          const SizedBox(width: 12),
          const Text(
            '朗读 / 背诵提交',
            style: TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.w900,
              color: AppColors.textTitle,
            ),
          ),
          if (!compact) ...[
            const SizedBox(width: 18),
            const Flexible(
              child: Text(
                '英语朗读 · Unit 3 Reading',
                overflow: TextOverflow.ellipsis,
                style: TextStyle(fontSize: 16, color: AppColors.textBody),
              ),
            ),
            const Spacer(),
            _pill(
              '明天 18:00',
              AppColors.warning,
              AppColors.subjectOrangeBg,
              Icons.schedule_rounded,
            ),
            const SizedBox(width: 10),
            _pill('未提交', AppColors.textMuted, AppColors.chromeBg, null),
            const SizedBox(width: 10),
            const StatusGroupChip(
              padding: EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              items: [
                StatusItem(
                  icon: Icons.tablet_mac_rounded,
                  label: '平板已连接',
                  iconColor: AppColors.success,
                ),
                StatusItem(
                  icon: Icons.wifi_rounded,
                  label: '网络良好',
                  iconColor: AppColors.success,
                ),
              ],
            ),
          ] else ...[
            const Spacer(),
            _pill('未提交', AppColors.textMuted, AppColors.chromeBg, null),
          ],
        ],
      ),
    );
  }

  Widget _recordPanel() {
    return Container(
      padding: const EdgeInsets.all(18),
      decoration: _cardDecoration(),
      child: SingleChildScrollView(
        child: Column(
          children: [
            _modeTabs(),
            const SizedBox(height: 10),
            Text(
              _videoMode ? '请正对镜头，点击下方按钮开始录像' : '点击下方按钮开始录音',
              style: const TextStyle(
                fontSize: 14,
                color: AppColors.textMuted,
                fontWeight: FontWeight.w600,
              ),
            ),
            const SizedBox(height: 14),
            GestureDetector(
              onTap: _toggleRecord,
              child: AnimatedContainer(
                duration: AppMotion.normal,
                width: 112,
                height: 112,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: _videoMode
                      ? AppColors.subjectPurpleBg
                      : AppColors.brandTint,
                  border: Border.all(
                    color: _videoMode
                        ? AppColors.subjectPurple
                        : AppColors.brandSoft,
                    width: 5,
                  ),
                  boxShadow: _recorded
                      ? AppShadows.lifted
                      : const [
                          BoxShadow(color: Color(0x102C6BFF), blurRadius: 24),
                        ],
                ),
                child: Icon(
                  _videoMode ? Icons.videocam_rounded : Icons.mic_rounded,
                  size: 50,
                  color: _videoMode ? AppColors.subjectPurple : AppColors.brand,
                ),
              ),
            ),
            const SizedBox(height: 12),
            RichText(
              text: const TextSpan(
                style: TextStyle(
                  fontSize: 28,
                  color: AppColors.textTitle,
                  fontWeight: FontWeight.w900,
                ),
                children: [
                  TextSpan(text: '00:00'),
                  TextSpan(
                    text: ' / 03:00',
                    style: TextStyle(
                      fontSize: 20,
                      color: AppColors.textMuted,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 8),
            SizedBox(
              height: 38,
              child: CustomPaint(
                painter: _WavePainter(active: _recorded),
                child: const SizedBox.expand(),
              ),
            ),
            const SizedBox(height: 10),
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Flexible(
                  child: Wrap(
                    alignment: WrapAlignment.center,
                    spacing: 12,
                    runSpacing: 8,
                    children: [
                      _recordAction(
                        Icons.play_circle_fill_rounded,
                        '试听',
                        _recorded,
                      ),
                      _recordAction(Icons.refresh_rounded, '重录', _recorded),
                      _recordAction(
                        Icons.bookmark_border_rounded,
                        '保存片段',
                        _recorded,
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            OutlinedButton.icon(
              onPressed: () => setState(() => _videoMode = !_videoMode),
              style: OutlinedButton.styleFrom(
                foregroundColor: AppColors.subjectPurple,
                side: const BorderSide(color: AppColors.borderStrong),
                padding: const EdgeInsets.symmetric(
                  horizontal: 18,
                  vertical: 10,
                ),
              ),
              icon: Icon(
                _videoMode ? Icons.mic_rounded : Icons.videocam_rounded,
              ),
              label: Text(_videoMode ? '切换为录音提交' : '切换为视频提交'),
            ),
          ],
        ),
      ),
    );
  }

  Widget _modeTabs() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(3),
      decoration: BoxDecoration(
        color: AppColors.chromeBg,
        borderRadius: BorderRadius.circular(13),
        border: Border.all(color: AppColors.borderStrong),
      ),
      child: Row(
        children: [
          _tab(Icons.mic_rounded, '录音', !_videoMode),
          _tab(Icons.videocam_rounded, '录像（闭眼背诵）', _videoMode),
        ],
      ),
    );
  }

  Widget _tab(IconData icon, String text, bool active) {
    return Expanded(
      child: InkWell(
        onTap: () => setState(() => _videoMode = text.startsWith('录像')),
        borderRadius: BorderRadius.circular(11),
        child: AnimatedContainer(
          duration: AppMotion.fast,
          padding: const EdgeInsets.symmetric(vertical: 11),
          decoration: BoxDecoration(
            color: active ? AppColors.cardBg : Colors.transparent,
            borderRadius: BorderRadius.circular(11),
            border: active ? Border.all(color: AppColors.brand) : null,
            boxShadow: active ? AppShadows.control : null,
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(
                icon,
                size: 20,
                color: active ? AppColors.brand : AppColors.subjectPurple,
              ),
              const SizedBox(width: 8),
              Text(
                text,
                style: TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w800,
                  color: active ? AppColors.brand : AppColors.textBody,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _sidePanel({required bool compact}) {
    return SingleChildScrollView(
      child: Column(
        children: [
          _sideCard(
            icon: Icons.description_rounded,
            title: '作业要求',
            child: const Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '朗读 P32–34 课文，注意语音语调和流利度。',
                  style: TextStyle(
                    fontSize: 14.5,
                    color: AppColors.textBody,
                    height: 1.5,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                Divider(height: 22, color: AppColors.border),
                Text(
                  '提示：\n• 语音准确\n• 语调自然\n• 连读停顿',
                  style: TextStyle(
                    fontSize: 13.5,
                    color: AppColors.textMuted,
                    height: 1.45,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 10),
          _sideCard(
            icon: Icons.play_circle_fill_rounded,
            title: '已录片段',
            titleSuffix: '共 ${0} 个片段',
            child: Container(
              width: double.infinity,
              padding: const EdgeInsets.symmetric(vertical: 12),
              decoration: BoxDecoration(
                color: AppColors.chromeBg,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(
                  color: AppColors.borderStrong,
                  style: BorderStyle.solid,
                ),
              ),
              child: const Column(
                children: [
                  Icon(
                    Icons.insert_drive_file_rounded,
                    size: 28,
                    color: AppColors.textHint,
                  ),
                  SizedBox(height: 6),
                  Text(
                    '尚未录制',
                    style: TextStyle(
                      fontSize: 13.5,
                      color: AppColors.textMuted,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  Text(
                    '录制完成后，片段将显示在这里',
                    style: TextStyle(fontSize: 11.5, color: AppColors.textHint),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 10),
          _sideCard(
            icon: Icons.verified_user_rounded,
            title: '录制质量检查',
            child: const Column(
              children: [
                _QualityLine(Icons.volume_up_rounded, '声音清晰', '待检测'),
                _QualityLine(Icons.timer_rounded, '时长达标（1:00 - 3:00）', '待检测'),
                _QualityLine(Icons.graphic_eq_rounded, '无明显噪声', '待检测'),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _bottomBar({required bool compact}) {
    return Container(
      margin: const EdgeInsets.fromLTRB(16, 0, 16, 10),
      padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 10),
      decoration: _cardDecoration(),
      child: Row(
        children: [
          Expanded(
            child: Row(
              children: [
                const Text(
                  '上传进度',
                  style: TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.w800,
                    color: AppColors.textBody,
                  ),
                ),
                const SizedBox(width: 12),
                Text(
                  '${(_uploadProgress * 100).round()}%',
                  style: const TextStyle(
                    fontSize: 18,
                    color: AppColors.brand,
                    fontWeight: FontWeight.w900,
                  ),
                ),
                const SizedBox(width: 12),
                Flexible(
                  child: ConstrainedBox(
                    constraints: BoxConstraints(maxWidth: compact ? 120 : 230),
                    child: LinearProgressIndicator(
                      value: _uploadProgress,
                      minHeight: 6,
                      borderRadius: BorderRadius.circular(999),
                      backgroundColor: AppColors.border,
                      color: AppColors.brand,
                    ),
                  ),
                ),
                if (!compact) ...[
                  const SizedBox(width: 28),
                  const Icon(Icons.cloud_outlined, color: AppColors.textBody),
                  const SizedBox(width: 8),
                  Text(
                    _uploadProgress >= 1 ? '已提交' : '未提交',
                    style: TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w800,
                      color: _uploadProgress >= 1
                          ? AppColors.success
                          : AppColors.danger,
                    ),
                  ),
                  const SizedBox(width: 20),
                  const Icon(
                    Icons.check_circle_outline_rounded,
                    color: AppColors.success,
                  ),
                  const SizedBox(width: 8),
                  const Flexible(
                    child: Text(
                      '自动保存：09:58',
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 14,
                        color: AppColors.textMuted,
                      ),
                    ),
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(width: 16),
          FittedBox(
            child: Row(
              children: [
                if (!compact) ...[
                  OutlinedButton.icon(
                    onPressed: () {},
                    icon: const Icon(Icons.save_outlined),
                    label: const Text('保存草稿'),
                  ),
                  const SizedBox(width: 16),
                ],
                FilledButton.icon(
                  onPressed: _submit,
                  style: FilledButton.styleFrom(
                    backgroundColor: AppColors.brand,
                    padding: const EdgeInsets.symmetric(
                      horizontal: 24,
                      vertical: 14,
                    ),
                  ),
                  icon: const Icon(Icons.upload_rounded),
                  label: Text(_videoMode ? '提交视频' : '提交音频'),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _recordAction(IconData icon, String label, bool enabled) {
    return OutlinedButton.icon(
      onPressed: enabled ? () {} : null,
      style: OutlinedButton.styleFrom(
        padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 11),
        foregroundColor: AppColors.brand,
        side: BorderSide(
          color: enabled ? AppColors.borderStrong : AppColors.border,
        ),
      ),
      icon: Icon(icon),
      label: Text(label),
    );
  }

  Widget _sideCard({
    required IconData icon,
    required String title,
    String? titleSuffix,
    required Widget child,
  }) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(18),
      decoration: _cardDecoration(),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(icon, size: 22, color: AppColors.brand),
              const SizedBox(width: 10),
              Expanded(
                child: Text(
                  title,
                  style: const TextStyle(
                    fontSize: 17,
                    fontWeight: FontWeight.w900,
                    color: AppColors.textTitle,
                  ),
                ),
              ),
              if (titleSuffix != null)
                Text(
                  titleSuffix,
                  style: const TextStyle(
                    fontSize: 13,
                    color: AppColors.textMuted,
                  ),
                ),
            ],
          ),
          const SizedBox(height: 16),
          child,
        ],
      ),
    );
  }

  Widget _pill(String text, Color color, Color bg, IconData? icon) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: color.withValues(alpha: 0.22)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[
            Icon(icon, size: 16, color: color),
            const SizedBox(width: 5),
          ],
          Text(
            text,
            style: TextStyle(
              fontSize: 13,
              fontWeight: FontWeight.w800,
              color: color,
            ),
          ),
        ],
      ),
    );
  }

  BoxDecoration _cardDecoration() => BoxDecoration(
    color: AppColors.cardBg,
    borderRadius: BorderRadius.circular(AppRadius.card),
    border: Border.all(color: AppColors.border),
    boxShadow: AppShadows.card,
  );
}

class _QualityLine extends StatelessWidget {
  final IconData icon;
  final String label;
  final String state;
  const _QualityLine(this.icon, this.label, this.state);

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 14),
      child: Row(
        children: [
          Container(
            width: 28,
            height: 28,
            decoration: const BoxDecoration(
              color: AppColors.borderStrong,
              shape: BoxShape.circle,
            ),
            child: Icon(icon, size: 16, color: AppColors.textMuted),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              label,
              style: const TextStyle(
                fontSize: 14,
                color: AppColors.textBody,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
          Text(
            state,
            style: const TextStyle(fontSize: 13, color: AppColors.textMuted),
          ),
        ],
      ),
    );
  }
}

class _WavePainter extends CustomPainter {
  final bool active;
  const _WavePainter({required this.active});

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..strokeCap = StrokeCap.round
      ..strokeWidth = 4
      ..color = active ? AppColors.brandSoft : AppColors.borderStrong;
    final mid = size.height / 2;
    for (var i = 0; i < 46; i++) {
      final x = 8.0 + i * (size.width - 16) / 45;
      final h = active ? 8 + (i % 7) * 3.8 + (i % 3) * 5 : 5 + (i % 5) * 2.5;
      canvas.drawLine(Offset(x, mid - h / 2), Offset(x, mid + h / 2), paint);
    }
  }

  @override
  bool shouldRepaint(covariant _WavePainter oldDelegate) =>
      oldDelegate.active != active;
}
