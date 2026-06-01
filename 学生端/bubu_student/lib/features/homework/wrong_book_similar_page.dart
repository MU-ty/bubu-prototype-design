import 'package:flutter/material.dart';

import '../../app/tokens.dart';
import '../../core/widgets/status_chip.dart';

class WrongBookSimilarPage extends StatefulWidget {
  final String knowledge;

  const WrongBookSimilarPage({super.key, required this.knowledge});

  @override
  State<WrongBookSimilarPage> createState() => _WrongBookSimilarPageState();
}

class _WrongBookSimilarPageState extends State<WrongBookSimilarPage> {
  int _step = 0;
  bool _draftMode = false;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.pageBg,
      child: Column(
        children: [
          _draftMode ? _draftHeader() : _practiceHeader(),
          Expanded(child: _draftMode ? _draftBody() : _practiceBody()),
          if (!_draftMode) _bottomNav(),
        ],
      ),
    );
  }

  Widget _practiceHeader() {
    return Container(
      height: 68,
      padding: const EdgeInsets.symmetric(horizontal: 22),
      decoration: const BoxDecoration(
        color: AppColors.chromeBg,
        border: Border(bottom: BorderSide(color: AppColors.border)),
      ),
      child: Row(
        children: [
          _backButton(),
          const SizedBox(width: 18),
          const Text(
            '举一反三',
            style: TextStyle(
              fontSize: 26,
              fontWeight: FontWeight.w900,
              color: AppColors.textTitle,
            ),
          ),
          const SizedBox(width: 18),
          Flexible(
            child: Text(
              '错题本  >  数学  >  一元一次不等式  >  举一反三',
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontSize: 14, color: AppColors.textMuted),
            ),
          ),
          const Spacer(),
          const CircleAvatar(
            radius: 30,
            backgroundColor: Color(0xFFE5F0FF),
            child: Text(
              '张',
              style: TextStyle(
                fontWeight: FontWeight.w900,
                color: AppColors.brand,
              ),
            ),
          ),
          const SizedBox(width: 12),
          const Column(
            mainAxisAlignment: MainAxisAlignment.center,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                '张子涵',
                style: TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w800,
                  color: AppColors.textTitle,
                ),
              ),
              SizedBox(height: 3),
              Text(
                '五年级（3）班',
                style: TextStyle(fontSize: 13, color: AppColors.textMuted),
              ),
            ],
          ),
          const Spacer(),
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
                iconColor: AppColors.brand,
              ),
              StatusItem(
                icon: Icons.cloud_done_outlined,
                label: '云同步完成',
                iconColor: AppColors.brand,
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _practiceBody() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(26, 12, 26, 14),
      child: Column(
        children: [
          _sourceBanner(),
          const SizedBox(height: 12),
          Expanded(
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Expanded(flex: 7, child: _exerciseCard()),
                const SizedBox(width: 18),
                SizedBox(width: 250, child: _progressPanel()),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _sourceBanner() {
    return Container(
      padding: const EdgeInsets.all(18),
      decoration: _cardDecoration(),
      child: Row(
        children: [
          Container(
            width: 56,
            height: 56,
            decoration: BoxDecoration(
              color: AppColors.brandSurface,
              borderRadius: BorderRadius.circular(18),
            ),
            child: const Icon(
              Icons.feed_rounded,
              color: AppColors.brand,
              size: 32,
            ),
          ),
          const SizedBox(width: 20),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  '关联原错题：第4题 · 解不等式步骤错误',
                  style: TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.w900,
                    color: AppColors.textTitle,
                  ),
                ),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 10,
                  children: [
                    _tag('移项符号', AppColors.brand, AppColors.brandSurface),
                    _tag('数轴端点', AppColors.brand, AppColors.brandSurface),
                    _tag('待巩固', AppColors.warning, AppColors.subjectOrangeBg),
                  ],
                ),
              ],
            ),
          ),
          Container(width: 1, height: 42, color: AppColors.border),
          const SizedBox(width: 28),
          const Text(
            '针对同类错误生成 ',
            style: TextStyle(fontSize: 16, color: AppColors.textBody),
          ),
          const Text(
            '5',
            style: TextStyle(
              fontSize: 22,
              color: AppColors.brand,
              fontWeight: FontWeight.w900,
            ),
          ),
          const Text(
            ' 道练习',
            style: TextStyle(fontSize: 16, color: AppColors.textBody),
          ),
          const SizedBox(width: 24),
          OutlinedButton.icon(
            onPressed: () {},
            style: OutlinedButton.styleFrom(
              foregroundColor: AppColors.brand,
              side: const BorderSide(color: AppColors.brand),
              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 13),
            ),
            icon: const Icon(Icons.chevron_right_rounded),
            label: const Text('查看原错题'),
          ),
        ],
      ),
    );
  }

  Widget _exerciseCard() {
    return Container(
      padding: const EdgeInsets.all(28),
      decoration: _cardDecoration(),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Text(
                '举一反三练习 ',
                style: TextStyle(
                  fontSize: 20,
                  fontWeight: FontWeight.w900,
                  color: AppColors.textTitle,
                ),
              ),
              Text(
                '${_step + 1}',
                style: const TextStyle(
                  fontSize: 28,
                  fontWeight: FontWeight.w900,
                  color: AppColors.brand,
                ),
              ),
              const Text(
                ' / 5',
                style: TextStyle(
                  fontSize: 19,
                  color: AppColors.textBody,
                  fontWeight: FontWeight.w700,
                ),
              ),
              const Spacer(),
              _tag('知识点：一元一次不等式', AppColors.brand, AppColors.brandSurface),
            ],
          ),
          const SizedBox(height: 28),
          const Text(
            '解不等式：  3x - 5 < 10，并在数轴上表示解集。',
            style: TextStyle(
              fontSize: 20,
              color: AppColors.textTitle,
              height: 1.45,
              fontWeight: FontWeight.w600,
            ),
          ),
          const SizedBox(height: 22),
          Expanded(
            child: Container(
              width: double.infinity,
              padding: const EdgeInsets.all(24),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: AppColors.border),
              ),
              child: CustomPaint(
                painter: _NumberLinePainter(),
                child: Align(
                  alignment: Alignment.topLeft,
                  child: Row(
                    children: [
                      const Text(
                        'x <',
                        style: TextStyle(
                          fontSize: 24,
                          fontStyle: FontStyle.italic,
                          color: AppColors.textTitle,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Container(
                        width: 96,
                        height: 42,
                        decoration: BoxDecoration(
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(
                            color: AppColors.brand,
                            width: 1.6,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
          const SizedBox(height: 18),
          Row(
            children: [
              OutlinedButton(
                onPressed: _step == 0 ? null : () => setState(() => _step--),
                child: const Text('上一题'),
              ),
              const SizedBox(width: 20),
              FilledButton(
                onPressed: () => setState(() => _draftMode = true),
                style: FilledButton.styleFrom(
                  backgroundColor: AppColors.brand,
                  padding: const EdgeInsets.symmetric(
                    horizontal: 32,
                    vertical: 15,
                  ),
                ),
                child: const Text('提交答案'),
              ),
              const SizedBox(width: 20),
              OutlinedButton(
                onPressed: () =>
                    setState(() => _step = (_step + 1).clamp(0, 4)),
                child: const Text('下一题'),
              ),
              const Spacer(),
              TextButton(onPressed: () {}, child: const Text('不会做，查看提示')),
            ],
          ),
        ],
      ),
    );
  }

  Widget _progressPanel() {
    return Column(
      children: [
        _card(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                '练习进度',
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.w900,
                  color: AppColors.textTitle,
                ),
              ),
              const SizedBox(height: 22),
              Center(
                child: RichText(
                  text: TextSpan(
                    style: const TextStyle(color: AppColors.textTitle),
                    children: [
                      TextSpan(
                        text: '${_step + 1}',
                        style: const TextStyle(
                          fontSize: 40,
                          color: AppColors.brand,
                          fontWeight: FontWeight.w900,
                        ),
                      ),
                      const TextSpan(
                        text: ' / 5',
                        style: TextStyle(
                          fontSize: 22,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 12),
              const Text(
                '正确率   --',
                style: TextStyle(fontSize: 15, color: AppColors.textBody),
              ),
              const SizedBox(height: 18),
              LinearProgressIndicator(
                value: (_step + 1) / 5,
                minHeight: 8,
                borderRadius: BorderRadius.circular(999),
                color: AppColors.brand,
                backgroundColor: AppColors.border,
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        Expanded(
          child: _card(
            child: const Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '错因提醒',
                  style: TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.w900,
                    color: AppColors.textTitle,
                  ),
                ),
                SizedBox(height: 20),
                _ReasonLine(Icons.exposure_rounded, AppColors.warning, '移项要变号'),
                _ReasonLine(
                  Icons.radio_button_checked_rounded,
                  AppColors.success,
                  '开闭圆点要分清',
                ),
                _ReasonLine(
                  Icons.compare_arrows_rounded,
                  AppColors.brand,
                  '不等号方向需检查',
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _draftHeader() {
    return Container(
      height: 66,
      padding: const EdgeInsets.symmetric(horizontal: 18),
      decoration: const BoxDecoration(
        color: AppColors.chromeBg,
        border: Border(bottom: BorderSide(color: AppColors.border)),
      ),
      child: Row(
        children: [
          _backButton(),
          const SizedBox(width: 16),
          const Text(
            '举一反三',
            style: TextStyle(
              fontSize: 25,
              fontWeight: FontWeight.w900,
              color: AppColors.textTitle,
            ),
          ),
          const SizedBox(width: 18),
          _breadcrumb('错题本  >  一元一次不等式'),
          const SizedBox(width: 22),
          _navPill(Icons.chevron_left_rounded, '上一题'),
          const SizedBox(width: 10),
          _navPill(null, '下一题'),
          const Spacer(),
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
              StatusItem(
                icon: Icons.cloud_done_outlined,
                label: '云同步完成',
                iconColor: AppColors.success,
              ),
            ],
          ),
          const SizedBox(width: 16),
          FilledButton.icon(
            onPressed: () => Navigator.of(context).pop(),
            icon: const Icon(Icons.near_me_rounded),
            label: const Text('提交答案'),
          ),
        ],
      ),
    );
  }

  Widget _draftBody() {
    return Padding(
      padding: const EdgeInsets.all(16),
      child: Column(
        children: [
          Container(
            height: 46,
            padding: const EdgeInsets.symmetric(horizontal: 18),
            decoration: _cardDecoration(),
            child: Row(
              children: [
                _tag(
                  '来自错题：第4题 · 移项符号错误',
                  AppColors.danger,
                  AppColors.subjectRedBg,
                ),
                const SizedBox(width: 22),
                _tag(
                  '目标：巩固移项与数轴表示',
                  AppColors.warning,
                  AppColors.subjectOrangeBg,
                ),
                const Spacer(),
                const Text(
                  '本题作答方式：',
                  style: TextStyle(fontSize: 14, color: AppColors.textBody),
                ),
                _tag('平板手写', AppColors.brand, AppColors.brandSurface),
                const SizedBox(width: 10),
                _tag('拍照上传', AppColors.textMuted, AppColors.chromeBg),
              ],
            ),
          ),
          const SizedBox(height: 12),
          Expanded(
            child: Container(
              decoration: _cardDecoration(),
              child: Row(
                children: [
                  _toolRail(),
                  Expanded(
                    child: CustomPaint(
                      painter: _DraftGridPainter(),
                      child: _draftPrompt(),
                    ),
                  ),
                  _pageFloat(),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _draftPrompt() {
    return Stack(
      children: [
        Positioned(
          left: 34,
          top: 42,
          child: Container(
            width: 370,
            padding: const EdgeInsets.all(18),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(14),
              boxShadow: AppShadows.card,
              border: Border.all(color: AppColors.border),
            ),
            child: const Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  '变式练习 1 · 第 1 / 3 题',
                  style: TextStyle(
                    fontSize: 18,
                    color: AppColors.brand,
                    fontWeight: FontWeight.w900,
                  ),
                ),
                SizedBox(height: 14),
                Text(
                  '解不等式： 3（x - 2） > x + 4，并在数轴上表示解集。',
                  style: TextStyle(
                    fontSize: 17,
                    color: AppColors.textTitle,
                    height: 1.45,
                  ),
                ),
              ],
            ),
          ),
        ),
        Positioned(
          right: 160,
          bottom: 170,
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(14),
              boxShadow: AppShadows.card,
            ),
            child: const Row(
              children: [
                Icon(Icons.smart_toy_rounded, color: AppColors.brand),
                SizedBox(width: 10),
                Text(
                  '先独立写一行，\n我会在需要时提示你。',
                  style: TextStyle(fontSize: 13, color: AppColors.textBody),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _toolRail() {
    const tools = [
      Icons.edit_outlined,
      Icons.cleaning_services_outlined,
      Icons.crop_free_rounded,
      Icons.undo_rounded,
      Icons.redo_rounded,
      Icons.more_horiz_rounded,
    ];
    return Container(
      width: 56,
      margin: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        boxShadow: AppShadows.card,
        border: Border.all(color: AppColors.border),
      ),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          for (var i = 0; i < tools.length; i++)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 9),
              child: Icon(
                tools[i],
                size: 22,
                color: i == 0 ? AppColors.brand : AppColors.textBody,
              ),
            ),
        ],
      ),
    );
  }

  Widget _pageFloat() {
    return Container(
      width: 54,
      margin: const EdgeInsets.only(right: 16),
      alignment: Alignment.center,
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 16),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(18),
          boxShadow: AppShadows.card,
          border: Border.all(color: AppColors.border),
        ),
        child: const Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.keyboard_arrow_up_rounded, color: AppColors.textTitle),
            SizedBox(height: 10),
            Text(
              '1',
              style: TextStyle(
                fontSize: 24,
                color: AppColors.brand,
                fontWeight: FontWeight.w900,
              ),
            ),
            Text('/', style: TextStyle(color: AppColors.textMuted)),
            Text(
              '3',
              style: TextStyle(
                fontSize: 22,
                color: AppColors.textMuted,
                fontWeight: FontWeight.w800,
              ),
            ),
            SizedBox(height: 10),
            Icon(Icons.keyboard_arrow_down_rounded, color: AppColors.textTitle),
          ],
        ),
      ),
    );
  }

  Widget _bottomNav() {
    return Container(
      height: 66,
      decoration: const BoxDecoration(
        color: AppColors.chromeBg,
        border: Border(top: BorderSide(color: AppColors.border)),
      ),
      child: const Row(
        mainAxisAlignment: MainAxisAlignment.spaceEvenly,
        children: [
          _BottomTab(Icons.home_outlined, '首页', false),
          _BottomTab(Icons.menu_book_outlined, '学习', false),
          _BottomTab(Icons.work_rounded, '作业', true),
          _BottomTab(Icons.person_outline_rounded, '我的', false),
        ],
      ),
    );
  }

  Widget _backButton() {
    return InkWell(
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
    );
  }

  Widget _breadcrumb(String text) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: AppColors.border),
      ),
      child: Text(
        text,
        style: const TextStyle(
          fontSize: 14,
          color: AppColors.textBody,
          fontWeight: FontWeight.w600,
        ),
      ),
    );
  }

  Widget _navPill(IconData? icon, String text) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 15, vertical: 10),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: AppColors.border),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[
            Icon(icon, size: 18, color: AppColors.textMuted),
            const SizedBox(width: 5),
          ],
          Text(
            text,
            style: const TextStyle(
              fontSize: 14,
              color: AppColors.textBody,
              fontWeight: FontWeight.w600,
            ),
          ),
        ],
      ),
    );
  }

  Widget _tag(String text, Color color, Color bg) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: color.withValues(alpha: 0.18)),
      ),
      child: Text(
        text,
        style: TextStyle(
          fontSize: 13,
          color: color,
          fontWeight: FontWeight.w800,
        ),
      ),
    );
  }

  Widget _card({required Widget child}) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(22),
      decoration: _cardDecoration(),
      child: child,
    );
  }

  BoxDecoration _cardDecoration() => BoxDecoration(
    color: AppColors.cardBg,
    borderRadius: BorderRadius.circular(AppRadius.card),
    border: Border.all(color: AppColors.border),
    boxShadow: AppShadows.card,
  );
}

class _ReasonLine extends StatelessWidget {
  final IconData icon;
  final Color color;
  final String text;
  const _ReasonLine(this.icon, this.color, this.text);
  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 18),
      child: Row(
        children: [
          Container(
            width: 36,
            height: 36,
            decoration: BoxDecoration(
              color: color,
              borderRadius: BorderRadius.circular(9),
            ),
            child: Icon(icon, color: Colors.white, size: 22),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Text(
              text,
              style: const TextStyle(
                fontSize: 16,
                color: AppColors.textBody,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _BottomTab extends StatelessWidget {
  final IconData icon;
  final String label;
  final bool active;
  const _BottomTab(this.icon, this.label, this.active);
  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(
          icon,
          size: 24,
          color: active ? AppColors.brand : AppColors.textMuted,
        ),
        const SizedBox(width: 8),
        Text(
          label,
          style: TextStyle(
            fontSize: 16,
            fontWeight: FontWeight.w700,
            color: active ? AppColors.brand : AppColors.textBody,
          ),
        ),
      ],
    );
  }
}

class _NumberLinePainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = AppColors.textTitle
      ..strokeWidth = 1.8
      ..strokeCap = StrokeCap.round;
    final y = size.height * 0.58;
    final left = size.width * 0.1;
    final right = size.width * 0.86;
    canvas.drawLine(Offset(left, y), Offset(right, y), paint);
    canvas.drawLine(Offset(right - 12, y - 8), Offset(right, y), paint);
    canvas.drawLine(Offset(right - 12, y + 8), Offset(right, y), paint);
    final tp = TextPainter(textDirection: TextDirection.ltr);
    for (var i = 0; i <= 6; i++) {
      final x = left + i * (right - left - 30) / 6;
      canvas.drawLine(Offset(x, y - 9), Offset(x, y + 9), paint);
      tp.text = TextSpan(
        text: '$i',
        style: const TextStyle(fontSize: 18, color: AppColors.textTitle),
      );
      tp.layout();
      tp.paint(canvas, Offset(x - tp.width / 2, y + 14));
    }
    final hint = RRect.fromRectAndRadius(
      Rect.fromCenter(
        center: Offset(size.width * 0.5, size.height * 0.82),
        width: 260,
        height: 44,
      ),
      const Radius.circular(22),
    );
    canvas.drawRRect(hint, Paint()..color = AppColors.subjectOrangeBg);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

class _DraftGridPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = const Color(0xFFE8EDF6)
      ..strokeWidth = 0.8;
    for (var x = 0.0; x < size.width; x += 24) {
      canvas.drawLine(Offset(x, 0), Offset(x, size.height), paint);
    }
    for (var y = 0.0; y < size.height; y += 24) {
      canvas.drawLine(Offset(0, y), Offset(size.width, y), paint);
    }
    canvas.drawLine(
      Offset(size.width / 2, 0),
      Offset(size.width / 2, size.height),
      Paint()..color = AppColors.borderStrong,
    );
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
