import 'package:flutter/material.dart';

import '../../app/tokens.dart';
import '../../core/api/api_config.dart';
import '../../core/widgets/motion.dart';
import '../../core/widgets/tablet_frame.dart';
import '../../data/learning_store.dart';
import '../../data/models/homework.dart';
import 'homework_list_page.dart';
import 'homework_history_page.dart';
import 'widgets/homework_widgets.dart';

/// S07/01 作业一级首页（作业 Tab 落地页）。
///
/// 三入口(作业列表/历史作业/错题本) + 今日概览 + 待完成作业 + 订正提醒。
class HomeworkHomePage extends StatefulWidget {
  final VoidCallback? onBack;
  final void Function(Homework homework)? onEnterHomework;
  final VoidCallback? onOpenWrongBook;

  const HomeworkHomePage({
    super.key,
    this.onBack,
    this.onEnterHomework,
    this.onOpenWrongBook,
  });

  @override
  State<HomeworkHomePage> createState() => _HomeworkHomePageState();
}

class _HomeworkHomePageState extends State<HomeworkHomePage> {
  @override
  void initState() {
    super.initState();
    if (ApiConfig.useApi) {
      LearningStore.instance.refreshHomeworks();
    }
  }

  void _openList(BuildContext context, HomeworkStatus initial) {
    Navigator.of(context).push(
      bubuPageRoute(
        builder: (_) => TabletFrame(
          child: HomeworkListPage(
            initialTab: initial,
            onEnterHomework: widget.onEnterHomework,
            onOpenWrongBook: widget.onOpenWrongBook,
          ),
        ),
      ),
    );
  }

  void _openHistory(BuildContext context) {
    Navigator.of(context).push(
      bubuPageRoute(builder: (_) => const TabletFrame(child: HomeworkHistoryPage())),
    );
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: LearningStore.instance,
      builder: (context, _) {
        final store = LearningStore.instance;
        final todoList = store.homeworksByStatus(HomeworkStatus.todo);
        final submittedList = store.homeworksByStatus(HomeworkStatus.submitted);
        final needFixList = store.homeworksByStatus(HomeworkStatus.needFix);
        final dueSoonCount = todoList.where((item) {
          final diff = item.deadline.difference(DateTime.now());
          return !diff.isNegative && diff.inHours <= 24;
        }).length;

        return ColoredBox(
          color: AppColors.pageBg,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(
              AppSpacing.page,
              AppSpacing.lg,
              AppSpacing.page,
              AppSpacing.lg,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                BubuEntrance(
                  child: StudentHeaderBar(
                    title: '作业',
                    onBack: widget.onBack,
                    showGradeChip: false,
                  ),
                ),
                const SizedBox(height: AppSpacing.xl),
                BubuEntrance(
                  delay: AppMotion.stagger,
                  child: _entryCards(context),
                ),
                const SizedBox(height: AppSpacing.lg),
                Expanded(
                  child: BubuEntrance(
                    delay: const Duration(milliseconds: 120),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(child: _leftPanel(todoList, submittedList.length, needFixList.length, dueSoonCount)),
                        const SizedBox(width: AppSpacing.lg),
                        SizedBox(width: 296, child: _fixReminder(context, needFixList.length)),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _entryCards(BuildContext context) {
    return Row(
      children: [
        Expanded(
          child: _EntryCard(
            icon: Icons.assignment_outlined,
            color: AppColors.brand,
            title: '作业列表',
            subtitle: '查看和完成当前作业',
            selected: true,
            onTap: () => _openList(context, HomeworkStatus.todo),
          ),
        ),
        const SizedBox(width: AppSpacing.lg),
        Expanded(
          child: _EntryCard(
            icon: Icons.history_rounded,
            color: AppColors.subjectPurple,
            title: '历史作业',
            subtitle: '查看已完成的作业记录',
            onTap: () => _openHistory(context),
          ),
        ),
        const SizedBox(width: AppSpacing.lg),
        Expanded(
          child: _EntryCard(
            icon: Icons.star_rounded,
            color: AppColors.danger,
            title: '错题本',
            subtitle: '收集和练习错题',
            onTap: widget.onOpenWrongBook,
          ),
        ),
      ],
    );
  }

  Widget _leftPanel(List<Homework> todoList, int submittedCount, int needFixCount, int dueSoonCount) {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.xl),
      decoration: BoxDecoration(
        color: AppColors.cardBg,
        borderRadius: BorderRadius.circular(AppRadius.card),
        border: Border.all(color: AppColors.border),
        boxShadow: AppShadows.card,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const Text('今日概览', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700, color: AppColors.textTitle)),
          const SizedBox(height: AppSpacing.lg),
          Row(
            children: [
              _miniStat(Icons.assignment_outlined, AppColors.brand, '待完成', '${todoList.length}'),
              _statDivider(),
              _miniStat(Icons.check_circle_outline, AppColors.success, '已提交', '$submittedCount'),
              _statDivider(),
              _miniStat(Icons.edit_outlined, AppColors.danger, '待订正', '$needFixCount'),
              _statDivider(),
              _miniStat(Icons.schedule_rounded, AppColors.warning, '即将截止', '$dueSoonCount'),
            ],
          ),
          const SizedBox(height: AppSpacing.lg),
          const Divider(height: 1, color: AppColors.border),
          const SizedBox(height: AppSpacing.lg),
          const Text('待完成作业', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: AppColors.textBody)),
          const SizedBox(height: AppSpacing.md),
          Expanded(
            child: todoList.isEmpty
                ? Center(
                    child: Text(
                      ApiConfig.useApi ? '暂无待完成作业' : '暂无待完成作业',
                      style: const TextStyle(fontSize: 14, color: AppColors.textMuted),
                    ),
                  )
                : ListView.separated(
                    padding: EdgeInsets.zero,
                    itemCount: todoList.length,
                    separatorBuilder: (_, _) => const SizedBox(height: AppSpacing.md),
                    itemBuilder: (context, i) => _todoRow(context, todoList[i]),
                  ),
          ),
        ],
      ),
    );
  }

  Widget _miniStat(IconData icon, Color color, String label, String value) {
    return Expanded(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(icon, size: 18, color: color),
              const SizedBox(width: 6),
              Text(label, style: const TextStyle(fontSize: 13.5, color: AppColors.textMuted)),
            ],
          ),
          const SizedBox(height: 8),
          Text(value, style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w800, color: AppColors.textTitle)),
        ],
      ),
    );
  }

  Widget _statDivider() => Container(width: 1, height: 44, color: AppColors.border, margin: const EdgeInsets.symmetric(horizontal: 12));

  Widget _todoRow(BuildContext context, Homework hw) {
    final dueText = _dueText(hw.deadline);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      decoration: BoxDecoration(
        color: AppColors.chromeBg,
        borderRadius: BorderRadius.circular(AppRadius.card - 4),
        border: Border.all(color: AppColors.border),
      ),
      child: Row(
        children: [
          SubjectBadge(subject: hw.subject, size: 40),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '${hw.subject.name}作业 · ${hw.title}',
                  style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w600, color: AppColors.textTitle),
                ),
                const SizedBox(height: 6),
                Row(
                  children: [
                    const Icon(Icons.schedule_rounded, size: 14, color: AppColors.danger),
                    const SizedBox(width: 4),
                    Text(dueText, style: const TextStyle(fontSize: 13, color: AppColors.danger, fontWeight: FontWeight.w500)),
                  ],
                ),
              ],
            ),
          ),
          _enterButton(context, hw),
        ],
      ),
    );
  }

  Widget _enterButton(BuildContext context, Homework hw) {
    final label = hw.recordOriented ? '开始录制' : '进入作业';
    return Material(
      color: AppColors.brand,
      borderRadius: BorderRadius.circular(AppRadius.button),
      child: InkWell(
        onTap: () => widget.onEnterHomework?.call(hw),
        borderRadius: BorderRadius.circular(AppRadius.button),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(label, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: Colors.white)),
              const SizedBox(width: 4),
              const Icon(Icons.chevron_right_rounded, size: 18, color: Colors.white),
            ],
          ),
        ),
      ),
    );
  }

  Widget _fixReminder(BuildContext context, int needFixCount) {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.xl),
      decoration: BoxDecoration(
        color: AppColors.cardBg,
        borderRadius: BorderRadius.circular(AppRadius.card),
        border: Border.all(color: AppColors.border),
        boxShadow: AppShadows.card,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const Text('订正提醒', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700, color: AppColors.textTitle)),
          const SizedBox(height: AppSpacing.lg),
          Center(
            child: Container(
              width: 96,
              height: 96,
              decoration: BoxDecoration(
                color: AppColors.subjectRedBg,
                borderRadius: BorderRadius.circular(20),
              ),
              child: const Icon(Icons.feed_outlined, size: 46, color: AppColors.danger),
            ),
          ),
          const SizedBox(height: AppSpacing.lg),
          Center(
            child: Text.rich(
              TextSpan(children: [
                TextSpan(text: '$needFixCount', style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800, color: AppColors.danger)),
                const TextSpan(text: ' 份作业待订正', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w600, color: AppColors.textTitle)),
              ]),
            ),
          ),
          const SizedBox(height: 6),
          const Center(
            child: Text('及时订正错题，巩固所学知识', style: TextStyle(fontSize: 12.5, color: AppColors.textMuted)),
          ),
          const SizedBox(height: AppSpacing.lg),
          OutlinedButton(
            onPressed: () => _openList(context, HomeworkStatus.needFix),
            style: OutlinedButton.styleFrom(
              foregroundColor: AppColors.danger,
              side: const BorderSide(color: AppColors.danger),
              padding: const EdgeInsets.symmetric(vertical: 12),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppRadius.button)),
            ),
            child: const Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Text('去订正', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w600)),
                SizedBox(width: 4),
                Icon(Icons.chevron_right_rounded, size: 18),
              ],
            ),
          ),
        ],
      ),
    );
  }

  String _dueText(DateTime d) {
    final now = DateTime.now();
    final isToday = d.day == now.day && d.month == now.month;
    final isTomorrow = d.difference(DateTime(now.year, now.month, now.day)).inDays == 1;
    final hh = d.hour.toString().padLeft(2, '0');
    final mm = d.minute.toString().padLeft(2, '0');
    final prefix = isToday ? '今天' : isTomorrow ? '明天' : '${d.month}月${d.day}日';
    return '$prefix $hh:$mm 截止';
  }
}

class _EntryCard extends StatelessWidget {
  final IconData icon;
  final Color color;
  final String title;
  final String subtitle;
  final bool selected;
  final VoidCallback? onTap;

  const _EntryCard({
    required this.icon,
    required this.color,
    required this.title,
    required this.subtitle,
    this.selected = false,
    this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return BubuPressable(
      onTap: onTap,
      borderRadius: BorderRadius.circular(AppRadius.card),
      builder: (context, state, child) {
        return AnimatedContainer(
          duration: AppMotion.fast,
          padding: const EdgeInsets.all(AppSpacing.xl),
          decoration: BoxDecoration(
            color: selected ? AppColors.brandTint : AppColors.cardBg,
            borderRadius: BorderRadius.circular(AppRadius.card),
            border: Border.all(
              color: selected ? AppColors.brand : AppColors.border,
              width: selected ? 1.6 : 1,
            ),
            boxShadow: state.active ? AppShadows.control : AppShadows.card,
          ),
          child: child,
        );
      },
      child: Row(
        children: [
          Container(
            width: 54,
            height: 54,
            decoration: BoxDecoration(
              color: color.withValues(alpha: 0.12),
              borderRadius: BorderRadius.circular(AppRadius.iconTile),
            ),
            child: Icon(icon, size: 28, color: color),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700, color: AppColors.textTitle)),
                const SizedBox(height: 4),
                Text(subtitle, style: const TextStyle(fontSize: 13, color: AppColors.textMuted)),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
