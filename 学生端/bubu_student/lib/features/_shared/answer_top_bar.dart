import 'package:flutter/material.dart';

import '../../app/tokens.dart';
import '../../core/widgets/status_chip.dart';

/// 作答页顶栏：返回 + 标题(+副标题) + 居中槽位(倒计时) + 状态胶囊 + 提交按钮。
///
/// 复刻 `S06/02_随堂练.png` 与 `S07/05_作答_选择题.png` 顶栏。
class AnswerTopBar extends StatelessWidget implements PreferredSizeWidget {
  final String title;
  final String? subtitle;
  final Widget? center;
  final VoidCallback? onBack;
  final VoidCallback? onSubmit;
  final String submitLabel;
  final bool showStatus;
  final bool backEnabled;

  const AnswerTopBar({
    super.key,
    required this.title,
    this.subtitle,
    this.center,
    this.onBack,
    this.onSubmit,
    this.submitLabel = '提交答案',
    this.showStatus = true,
    this.backEnabled = true,
  });

  @override
  Size get preferredSize => const Size.fromHeight(64);

  @override
  Widget build(BuildContext context) {
    return Container(
      height: 64,
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.xl),
      decoration: const BoxDecoration(
        color: AppColors.chromeBg,
        border: Border(bottom: BorderSide(color: AppColors.border)),
      ),
      child: Row(
        children: [
          Expanded(child: _leading()),
          ?center,
          Expanded(
            child: Align(
              alignment: Alignment.centerRight,
              child: FittedBox(
                fit: BoxFit.scaleDown,
                alignment: Alignment.centerRight,
                child: _trailing(),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _leading() {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        _IconBtn(
          icon: Icons.arrow_back_rounded,
          onTap: backEnabled ? onBack : null,
        ),
        const SizedBox(width: AppSpacing.md),
        Flexible(
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Flexible(
                child: Text(
                  title,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontSize: 21,
                    fontWeight: FontWeight.w700,
                    color: AppColors.textTitle,
                  ),
                ),
              ),
              if (subtitle != null) ...[
                const SizedBox(width: 12),
                Container(width: 1, height: 18, color: AppColors.border),
                const SizedBox(width: 12),
                Flexible(
                  child: Text(
                    subtitle!,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 14,
                      color: AppColors.textMuted,
                    ),
                  ),
                ),
              ],
            ],
          ),
        ),
      ],
    );
  }

  Widget _trailing() {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        if (showStatus) ...[
          const StatusGroupChip(
            padding: EdgeInsets.symmetric(horizontal: 14, vertical: 8),
            items: [
              StatusItem(
                icon: Icons.tablet_mac_rounded,
                label: '平板已连接',
                iconColor: AppColors.brand,
              ),
              StatusItem(
                icon: Icons.wifi_rounded,
                label: '网络良好',
                iconColor: AppColors.success,
              ),
              StatusItem(
                icon: Icons.cloud_done_outlined,
                label: '云同步完成',
                iconColor: AppColors.brandSoft,
              ),
            ],
          ),
          const SizedBox(width: AppSpacing.md),
        ],
        if (onSubmit != null) _SubmitBtn(label: submitLabel, onTap: onSubmit!),
      ],
    );
  }
}

class _IconBtn extends StatelessWidget {
  final IconData icon;
  final VoidCallback? onTap;
  const _IconBtn({required this.icon, this.onTap});

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(AppRadius.button),
      child: Padding(
        padding: const EdgeInsets.all(6),
        child: Icon(
          icon,
          size: 24,
          color: onTap == null ? AppColors.textHint : AppColors.textBody,
        ),
      ),
    );
  }
}

class _SubmitBtn extends StatelessWidget {
  final String label;
  final VoidCallback onTap;
  const _SubmitBtn({required this.label, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.brand,
      borderRadius: BorderRadius.circular(AppRadius.button),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(AppRadius.button),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 10),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(Icons.send_rounded, size: 17, color: Colors.white),
              const SizedBox(width: 7),
              Text(
                label,
                style: const TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.w600,
                  color: Colors.white,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
