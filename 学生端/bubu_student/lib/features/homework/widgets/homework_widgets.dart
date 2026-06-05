import 'package:flutter/material.dart';

import '../../../app/tokens.dart';
import '../../../core/widgets/status_chip.dart';
import '../../../data/models/homework.dart';

/// 学科方形徽标（数/语/英）。
class SubjectBadge extends StatelessWidget {
  final Subject subject;
  final double size;
  const SubjectBadge({super.key, required this.subject, this.size = 44});

  @override
  Widget build(BuildContext context) {
    return Container(
      width: size,
      height: size,
      alignment: Alignment.center,
      decoration: BoxDecoration(
        color: subject.color,
        borderRadius: BorderRadius.circular(size * 0.27),
      ),
      child: Text(
        subject.badge,
        style: TextStyle(
          fontSize: size * 0.45,
          fontWeight: FontWeight.w700,
          color: Colors.white,
          height: 1,
        ),
      ),
    );
  }
}

/// 作业模块各页统一顶栏：返回 + 标题(+副标题/面包屑) + 学生信息 + 状态胶囊。
class StudentHeaderBar extends StatelessWidget {
  final String title;
  final String? subtitle;
  final VoidCallback? onBack;
  final bool showGradeChip;

  const StudentHeaderBar({
    super.key,
    required this.title,
    this.subtitle,
    this.onBack,
    this.showGradeChip = true,
  });

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.center,
      children: [
        InkWell(
          onTap: onBack,
          borderRadius: BorderRadius.circular(AppRadius.button),
          child: const Padding(
            padding: EdgeInsets.all(6),
            child: Icon(Icons.arrow_back_rounded, size: 26, color: AppColors.textTitle),
          ),
        ),
        const SizedBox(width: AppSpacing.md),
        Text(
          title,
          style: const TextStyle(
            fontSize: 26,
            fontWeight: FontWeight.w800,
            color: AppColors.textTitle,
            height: 1.1,
          ),
        ),
        if (subtitle != null) ...[
          const SizedBox(width: 12),
          Text(
            subtitle!,
            style: const TextStyle(fontSize: 14, color: AppColors.textMuted),
          ),
        ],
        const Spacer(),
        _userInfo(),
        const SizedBox(width: AppSpacing.lg),
        const StatusGroupChip(
          padding: EdgeInsets.symmetric(horizontal: 14, vertical: 9),
          items: [
            StatusItem(icon: Icons.tablet_mac_rounded, label: '平板已连接', iconColor: AppColors.brand),
            StatusItem(icon: Icons.wifi_rounded, label: '网络良好', iconColor: AppColors.success),
            StatusItem(icon: Icons.cloud_done_outlined, label: '云同步完成', iconColor: AppColors.brandSoft),
          ],
        ),
      ],
    );
  }

  Widget _userInfo() {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 52,
          height: 52,
          decoration: BoxDecoration(
            color: AppColors.brandSurface,
            shape: BoxShape.circle,
            border: Border.all(color: AppColors.brand, width: 2),
          ),
          alignment: Alignment.center,
          child: const Icon(Icons.face_rounded, size: 30, color: AppColors.brand),
        ),
        const SizedBox(width: 10),
        Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Text(
                  '张子涵',
                  style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700, color: AppColors.textTitle),
                ),
                if (showGradeChip) ...[
                  const SizedBox(width: 8),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                    decoration: BoxDecoration(
                      color: AppColors.brandSurface,
                      borderRadius: BorderRadius.circular(6),
                    ),
                    child: const Text('五年级', style: TextStyle(fontSize: 12, color: AppColors.brand, fontWeight: FontWeight.w600)),
                  ),
                ],
              ],
            ),
            const SizedBox(height: 2),
            const Text('五年级（3）班', style: TextStyle(fontSize: 12.5, color: AppColors.textMuted)),
          ],
        ),
      ],
    );
  }
}

/// 概览统计项（图标 + 标签 + 数字）。用于今日概览 / 待完成概览 / 提交记录。
class OverviewStat extends StatelessWidget {
  final IconData icon;
  final Color color;
  final String label;
  final String value;
  final bool boxed;

  const OverviewStat({
    super.key,
    required this.icon,
    required this.color,
    required this.label,
    required this.value,
    this.boxed = false,
  });

  @override
  Widget build(BuildContext context) {
    final content = Row(
      children: [
        Container(
          width: 38,
          height: 38,
          decoration: BoxDecoration(
            color: color.withValues(alpha: 0.12),
            borderRadius: BorderRadius.circular(10),
          ),
          child: Icon(icon, size: 21, color: color),
        ),
        const SizedBox(width: 12),
        Text(label, style: const TextStyle(fontSize: 14.5, color: AppColors.textBody, fontWeight: FontWeight.w500)),
        const Spacer(),
        Text(value, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800, color: AppColors.textTitle)),
      ],
    );
    if (!boxed) return content;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      decoration: BoxDecoration(
        color: AppColors.cardBg,
        borderRadius: BorderRadius.circular(AppRadius.card - 4),
        border: Border.all(color: AppColors.border),
      ),
      child: content,
    );
  }
}

/// 浅色信息提示条（ⓘ 文案）。
class InfoTipBar extends StatelessWidget {
  final String text;
  final Color? bg;
  const InfoTipBar({super.key, required this.text, this.bg});

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
      decoration: BoxDecoration(
        color: bg ?? AppColors.brandTint,
        borderRadius: BorderRadius.circular(AppRadius.chip),
      ),
      child: Row(
        children: [
          const Icon(Icons.info_outline_rounded, size: 17, color: AppColors.brandSoft),
          const SizedBox(width: 8),
          Expanded(
            child: Text(text, style: const TextStyle(fontSize: 13, color: AppColors.textMuted)),
          ),
        ],
      ),
    );
  }
}
