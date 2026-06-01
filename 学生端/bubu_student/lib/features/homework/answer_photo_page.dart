import 'package:flutter/material.dart';

import '../../app/tokens.dart';
import '../../core/widgets/status_chip.dart';
import 'media_pick_helper.dart';
import 'media_pick_result.dart';

enum PhotoInitialAction { camera, gallery }

class AnswerPhotoPage extends StatefulWidget {
  final PhotoInitialAction? initialAction;

  const AnswerPhotoPage({super.key, this.initialAction});

  @override
  State<AnswerPhotoPage> createState() => _AnswerPhotoPageState();
}

class _AnswerPhotoPageState extends State<AnswerPhotoPage> {
  int _selected = 0;
  double _uploadProgress = 0;
  bool _picking = false;
  final List<MediaPickResult> _photos = [];

  MediaPickResult? get _currentPhoto =>
      _photos.isEmpty ? null : _photos[_selected.clamp(0, _photos.length - 1)];

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      switch (widget.initialAction) {
        case PhotoInitialAction.camera:
          _pick(camera: true);
        case PhotoInitialAction.gallery:
          _pick(camera: false);
        case null:
          break;
      }
    });
  }

  Future<void> _pick({required bool camera}) async {
    if (_picking) return;
    setState(() => _picking = true);
    final result = camera
        ? await capturePhotoWithCamera()
        : await pickPhotoFromGallery();
    if (!mounted) return;
    setState(() {
      _picking = false;
      if (result != null) {
        if (_photos.length < 3) {
          _photos.add(result);
          _selected = _photos.length - 1;
        } else {
          _photos[_selected] = result;
        }
      }
    });
    if (result == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(camera ? '未获取到摄像头照片' : '未选择图片'),
          duration: const Duration(seconds: 1),
        ),
      );
    }
  }

  void _submit() {
    setState(() => _uploadProgress = 1);
    Navigator.of(context).pop(true);
  }

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.pageBg,
      child: Column(
        children: [
          _header(),
          Expanded(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 10, 16, 10),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Expanded(flex: 7, child: _cropPanel()),
                  const SizedBox(width: 12),
                  SizedBox(width: 300, child: _sidePanel()),
                ],
              ),
            ),
          ),
          _bottomSubmit(),
          _answerMethodBar(),
        ],
      ),
    );
  }

  Widget _header() {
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
            '拍照上传',
            style: TextStyle(
              fontSize: 23,
              fontWeight: FontWeight.w900,
              color: AppColors.textTitle,
            ),
          ),
          const SizedBox(width: 18),
          const Flexible(
            child: Text(
              '数学作业 · 第 5 题',
              overflow: TextOverflow.ellipsis,
              style: TextStyle(fontSize: 16, color: AppColors.textBody),
            ),
          ),
          const Spacer(),
          _pill('待上传', AppColors.warning, AppColors.subjectOrangeBg),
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
                icon: Icons.cloud_done_outlined,
                label: '云同步完成',
                iconColor: AppColors.success,
              ),
            ],
          ),
          const SizedBox(width: 12),
          const Icon(
            Icons.more_horiz_rounded,
            size: 26,
            color: AppColors.textBody,
          ),
        ],
      ),
    );
  }

  Widget _cropPanel() {
    final photo = _currentPhoto;
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: _cardDecoration(),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Text(
                '图片裁剪',
                style: TextStyle(
                  fontSize: 17,
                  fontWeight: FontWeight.w800,
                  color: AppColors.textTitle,
                ),
              ),
              const Spacer(),
              const Icon(
                Icons.info_outline_rounded,
                size: 16,
                color: AppColors.textMuted,
              ),
              const SizedBox(width: 8),
              const Text(
                '请让题目和答案完整进入框内',
                style: TextStyle(fontSize: 13, color: AppColors.textMuted),
              ),
              const SizedBox(width: 14),
              _outlineButton(Icons.help_outline_rounded, '裁剪帮助'),
            ],
          ),
          const SizedBox(height: 12),
          Expanded(
            child: Container(
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(14),
                gradient: const LinearGradient(
                  colors: [Color(0xFFB68E5D), Color(0xFFE7D5BD)],
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                ),
              ),
              child: Stack(
                children: [
                  Positioned.fill(
                    child: photo == null
                        ? CustomPaint(painter: _PhotoPaperPainter())
                        : ClipRRect(
                            borderRadius: BorderRadius.circular(14),
                            child: Image.memory(photo.bytes, fit: BoxFit.cover),
                          ),
                  ),
                  Positioned.fill(
                    child: Padding(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 58,
                        vertical: 22,
                      ),
                      child: DecoratedBox(
                        decoration: BoxDecoration(
                          border: Border.all(
                            color: Colors.white.withValues(alpha: 0.88),
                            width: 1.4,
                          ),
                        ),
                      ),
                    ),
                  ),
                  for (final p in const [
                    Alignment.topLeft,
                    Alignment.topRight,
                    Alignment.bottomLeft,
                    Alignment.bottomRight,
                  ])
                    Align(alignment: p, child: const _CropCorner()),
                ],
              ),
            ),
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              _outlineButton(
                Icons.photo_library_outlined,
                '相册选择',
                onPressed: () => _pick(camera: false),
              ),
              const Spacer(),
              _outlineButton(
                Icons.add_a_photo_outlined,
                photo == null ? '拍照' : '重新拍摄',
                onPressed: () => _pick(camera: true),
              ),
              const SizedBox(width: 20),
              InkWell(
                onTap: () => _pick(camera: true),
                customBorder: const CircleBorder(),
                child: Container(
                  width: 62,
                  height: 62,
                  decoration: BoxDecoration(
                    color: _picking ? AppColors.textHint : AppColors.brand,
                    shape: BoxShape.circle,
                    boxShadow: AppShadows.lifted,
                  ),
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      const Icon(
                        Icons.photo_camera_rounded,
                        color: Colors.white,
                        size: 24,
                      ),
                      const SizedBox(height: 3),
                      Text(
                        _picking ? '打开中' : '拍照',
                        style: const TextStyle(
                          fontSize: 13,
                          color: Colors.white,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(width: 20),
              _outlineButton(Icons.rotate_right_rounded, '旋转'),
              const Spacer(),
            ],
          ),
        ],
      ),
    );
  }

  Widget _sidePanel() {
    return Column(
      children: [
        _sideCard(
          title: '清晰度检测',
          trailing: _pill('清晰', AppColors.success, AppColors.subjectGreenBg),
          child: Column(
            children: const [
              _CheckLine('文字可识别'),
              _CheckLine('边缘完整'),
              _CheckLine('光线正常'),
              _CheckLine('无遮挡'),
            ],
          ),
        ),
        const SizedBox(height: 10),
        _sideCard(
          title: '已选照片    ${_photos.length.clamp(1, 3)} / 3',
          trailing: const Text(
            '管理',
            style: TextStyle(
              fontSize: 13,
              color: AppColors.brand,
              fontWeight: FontWeight.w700,
            ),
          ),
          child: Row(
            children: [
              _thumb(_selected == 0, '1', index: 0),
              const SizedBox(width: 8),
              _thumb(_selected == 1, _photos.length > 1 ? '2' : '+', index: 1),
              const SizedBox(width: 8),
              _thumb(_selected == 2, _photos.length > 2 ? '3' : '+', index: 2),
            ],
          ),
        ),
        const SizedBox(height: 10),
        Expanded(
          child: _sideCard(
            title: '拍摄小贴士',
            child: const Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _TipLine('请保持纸张平整，题目与答案完整'),
                _TipLine('光线充足，避免反光和阴影'),
                _TipLine('建议横向拍摄，效果更佳'),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _bottomSubmit() {
    return Container(
      margin: const EdgeInsets.fromLTRB(16, 0, 16, 10),
      padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 10),
      decoration: _cardDecoration(),
      child: Row(
        children: [
          const Text(
            '上传状态：',
            style: TextStyle(fontSize: 16, color: AppColors.textBody),
          ),
          Text(
            _uploadProgress >= 1 ? '已提交' : '未提交',
            style: TextStyle(
              fontSize: 16,
              fontWeight: FontWeight.w800,
              color: _uploadProgress >= 1
                  ? AppColors.success
                  : AppColors.danger,
            ),
          ),
          const SizedBox(width: 34),
          Container(width: 1, height: 30, color: AppColors.border),
          const SizedBox(width: 34),
          const Icon(Icons.cloud_upload_outlined, color: AppColors.textMuted),
          const SizedBox(width: 12),
          const Text(
            '上传进度',
            style: TextStyle(
              fontSize: 15,
              fontWeight: FontWeight.w700,
              color: AppColors.textBody,
            ),
          ),
          const SizedBox(width: 12),
          Text(
            '${(_uploadProgress * 100).round()}%',
            style: const TextStyle(
              fontSize: 16,
              color: AppColors.brand,
              fontWeight: FontWeight.w800,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: LinearProgressIndicator(
              value: _uploadProgress,
              minHeight: 6,
              borderRadius: BorderRadius.circular(999),
              backgroundColor: AppColors.border,
              color: AppColors.brand,
            ),
          ),
          const SizedBox(width: 30),
          OutlinedButton.icon(
            onPressed: () {},
            icon: const Icon(Icons.save_outlined),
            label: const Text('保存草稿'),
          ),
          const SizedBox(width: 18),
          FilledButton.icon(
            onPressed: _submit,
            style: FilledButton.styleFrom(
              backgroundColor: AppColors.brand,
              padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12),
            ),
            icon: const Icon(Icons.cloud_upload_outlined),
            label: const Text('提交照片'),
          ),
        ],
      ),
    );
  }

  Widget _answerMethodBar() {
    return Container(
      height: 42,
      margin: const EdgeInsets.fromLTRB(16, 0, 16, 10),
      padding: const EdgeInsets.symmetric(horizontal: 22),
      decoration: _cardDecoration(),
      child: Row(
        children: [
          const Text(
            '本题作答方式：',
            style: TextStyle(
              fontSize: 15,
              color: AppColors.textBody,
              fontWeight: FontWeight.w600,
            ),
          ),
          const SizedBox(width: 22),
          _methodChip(Icons.edit_outlined, '平板手写', false),
          const SizedBox(width: 10),
          _methodChip(Icons.photo_camera_rounded, '拍照上传', true),
        ],
      ),
    );
  }

  Widget _methodChip(IconData icon, String label, bool active) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      decoration: BoxDecoration(
        color: active ? AppColors.brandSurface : AppColors.cardBg,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: active ? AppColors.brand : AppColors.border),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(
            icon,
            size: 17,
            color: active ? AppColors.brand : AppColors.textMuted,
          ),
          const SizedBox(width: 7),
          Text(
            label,
            style: TextStyle(
              fontSize: 13,
              color: active ? AppColors.brand : AppColors.textBody,
              fontWeight: FontWeight.w700,
            ),
          ),
        ],
      ),
    );
  }

  Widget _sideCard({
    required String title,
    Widget? trailing,
    required Widget child,
  }) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: _cardDecoration(),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  title,
                  style: const TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.w800,
                    color: AppColors.textTitle,
                  ),
                ),
              ),
              if (trailing != null) trailing,
            ],
          ),
          const SizedBox(height: 10),
          child,
        ],
      ),
    );
  }

  Widget _thumb(bool active, String label, {required int index}) {
    return Expanded(
      child: InkWell(
        onTap: () => setState(() {
          if (index < _photos.length) _selected = index;
        }),
        borderRadius: BorderRadius.circular(12),
        child: Container(
          height: 82,
          decoration: BoxDecoration(
            color: active ? AppColors.brandTint : AppColors.chromeBg,
            borderRadius: BorderRadius.circular(12),
            border: Border.all(
              color: active ? AppColors.brand : AppColors.borderStrong,
              width: active ? 2 : 1,
              style: active ? BorderStyle.solid : BorderStyle.solid,
            ),
          ),
          child: index < _photos.length
              ? Stack(
                  children: [
                    Positioned.fill(
                      child: ClipRRect(
                        borderRadius: BorderRadius.circular(10),
                        child: Image.memory(
                          _photos[index].bytes,
                          fit: BoxFit.cover,
                        ),
                      ),
                    ),
                    Positioned(left: 6, top: 6, child: _tinyBadge(label)),
                    const Positioned(
                      right: 6,
                      top: 6,
                      child: Icon(
                        Icons.cancel_rounded,
                        color: AppColors.textMuted,
                        size: 20,
                      ),
                    ),
                  ],
                )
              : const Icon(
                  Icons.add_a_photo_outlined,
                  size: 30,
                  color: AppColors.textMuted,
                ),
        ),
      ),
    );
  }

  Widget _pill(String text, Color color, Color bg) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 7),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: color.withValues(alpha: 0.22)),
      ),
      child: Text(
        text,
        style: TextStyle(
          fontSize: 13,
          fontWeight: FontWeight.w800,
          color: color,
        ),
      ),
    );
  }

  Widget _outlineButton(
    IconData icon,
    String label, {
    VoidCallback? onPressed,
  }) {
    return OutlinedButton.icon(
      onPressed: onPressed ?? () {},
      style: OutlinedButton.styleFrom(
        foregroundColor: AppColors.textBody,
        side: const BorderSide(color: AppColors.borderStrong),
        padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 11),
      ),
      icon: Icon(icon, size: 18),
      label: Text(label),
    );
  }

  Widget _tinyBadge(String label) {
    return Container(
      width: 22,
      height: 22,
      alignment: Alignment.center,
      decoration: const BoxDecoration(
        color: AppColors.brand,
        shape: BoxShape.circle,
      ),
      child: Text(
        label,
        style: const TextStyle(
          fontSize: 12,
          color: Colors.white,
          fontWeight: FontWeight.w800,
        ),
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

class _CheckLine extends StatelessWidget {
  final String text;
  const _CheckLine(this.text);

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Row(
        children: [
          const Icon(
            Icons.check_circle_rounded,
            color: AppColors.success,
            size: 20,
          ),
          const SizedBox(width: 10),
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
}

class _TipLine extends StatelessWidget {
  final String text;
  const _TipLine(this.text);
  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            '• ',
            style: TextStyle(fontSize: 15, color: AppColors.textMuted),
          ),
          Expanded(
            child: Text(
              text,
              style: const TextStyle(
                fontSize: 13,
                color: AppColors.textMuted,
                height: 1.35,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _CropCorner extends StatelessWidget {
  const _CropCorner();
  @override
  Widget build(BuildContext context) {
    return Container(
      width: 32,
      height: 32,
      margin: const EdgeInsets.all(50),
      decoration: BoxDecoration(
        border: Border.all(color: AppColors.brand, width: 4),
        borderRadius: BorderRadius.circular(5),
      ),
    );
  }
}

class _PhotoPaperPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final paper = RRect.fromRectAndRadius(
      Rect.fromLTWH(size.width * 0.12, 20, size.width * 0.76, size.height - 40),
      const Radius.circular(6),
    );
    canvas.drawRRect(paper, Paint()..color = const Color(0xFFF9F7F0));
    final gridPaint = Paint()
      ..color = const Color(0xCCFFFFFF)
      ..strokeWidth = 1.2;
    for (var i = 1; i < 4; i++) {
      final x = paper.outerRect.left + paper.outerRect.width * i / 4;
      canvas.drawLine(
        Offset(x, paper.outerRect.top),
        Offset(x, paper.outerRect.bottom),
        gridPaint,
      );
    }
    for (var i = 1; i < 3; i++) {
      final y = paper.outerRect.top + paper.outerRect.height * i / 3;
      canvas.drawLine(
        Offset(paper.outerRect.left, y),
        Offset(paper.outerRect.right, y),
        gridPaint,
      );
    }
    final textPaint = Paint()..color = AppColors.textTitle;
    final tp = TextPainter(textDirection: TextDirection.ltr);
    void draw(
      String text,
      double x,
      double y,
      double size, {
      FontWeight weight = FontWeight.w500,
    }) {
      tp.text = TextSpan(
        text: text,
        style: TextStyle(
          fontSize: size,
          fontWeight: weight,
          color: AppColors.textTitle,
          height: 1.55,
        ),
      );
      tp.layout(maxWidth: paper.outerRect.width - 80);
      tp.paint(canvas, Offset(x, y));
    }

    final left = paper.outerRect.left + 66;
    draw('5. 解下列不等式，并在数轴上表示解集。（10分）', left, 54, 18);
    draw('（1） 2（x - 3） ≥ x + 5', left + 28, 96, 20);
    draw(
      '解： 2（x - 3） ≥ x + 5\n     2x - 6 ≥ x + 5\n     x ≥ 11',
      left + 54,
      144,
      21,
    );
    draw('在数轴上表示解集：', left + 28, size.height - 150, 18);
    final axisY = size.height - 105;
    final axisPaint = Paint()
      ..color = Colors.black
      ..strokeWidth = 2;
    canvas.drawLine(
      Offset(left + 30, axisY),
      Offset(left + 410, axisY),
      axisPaint,
    );
    canvas.drawLine(
      Offset(left + 360, axisY - 22),
      Offset(left + 410, axisY),
      axisPaint,
    );
    canvas.drawLine(
      Offset(left + 360, axisY + 22),
      Offset(left + 410, axisY),
      axisPaint,
    );
    for (var i = 0; i < 6; i++) {
      final x = left + 70 + i * 55;
      canvas.drawLine(Offset(x, axisY - 10), Offset(x, axisY + 10), axisPaint);
    }
    canvas.drawCircle(Offset(left + 250, axisY), 5, axisPaint);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

class _MiniPaperPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    canvas.drawRect(Offset.zero & size, Paint()..color = Colors.white);
    final paint = Paint()
      ..color = AppColors.textMuted
      ..strokeWidth = 1;
    for (var y = 18.0; y < size.height - 8; y += 12) {
      canvas.drawLine(Offset(10, y), Offset(size.width - 10, y), paint);
    }
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
