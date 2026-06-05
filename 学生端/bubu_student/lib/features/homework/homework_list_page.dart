import 'package:flutter/material.dart';

import '../../app/tokens.dart';
import '../../core/api/api_config.dart';
import '../../core/widgets/motion.dart';
import '../../core/widgets/tablet_frame.dart';
import '../../data/learning_store.dart';
import '../../data/models/homework.dart';
import 'result_page.dart';
import 'widgets/homework_widgets.dart';

/// 列表内部三 Tab。
enum _ListTab { todo, submitted, needFix }

/// S07/02·03 作业列表页：待完成 / 已提交 / 待订正 三 Tab + 筛选 + 右侧概览。
class HomeworkListPage extends StatefulWidget {
  final HomeworkStatus initialTab;
  final void Function(Homework homework)? onEnterHomework;
  final void Function(Homework homework)? onViewResult;
  final void Function(Homework homework)? onViewFix;
  final VoidCallback? onOpenWrongBook;

  const HomeworkListPage({
    super.key,
    this.initialTab = HomeworkStatus.todo,
    this.onEnterHomework,
    this.onViewResult,
    this.onViewFix,
    this.onOpenWrongBook,
  });

  @override
  State<HomeworkListPage> createState() => _HomeworkListPageState();
}

class _HomeworkListPageState extends State<HomeworkListPage> {
  late _ListTab _tab;

  @override
  void initState() {
    super.initState();
    _tab = widget.initialTab == HomeworkStatus.needFix
        ? _ListTab.needFix
        : widget.initialTab == HomeworkStatus.submitted
        ? _ListTab.submitted
        : _ListTab.todo;
    if (ApiConfig.useApi) {
      _store.refreshHomeworks();
    }
  }

  LearningStore get _store => LearningStore.instance;

  List<Homework> get _todo => _store.homeworksByStatus(HomeworkStatus.todo);
  List<Homework> get _submittedGroup => _store.homeworks
      .where((h) => h.status != HomeworkStatus.todo)
      .toList();
  List<Homework> get _needFix =>
      _store.homeworksByStatus(HomeworkStatus.needFix);

  List<Homework> get _current {
    switch (_tab) {
      case _ListTab.todo:
        return _todo;
      case _ListTab.submitted:
        return _submittedGroup;
      case _ListTab.needFix:
        return _needFix;
    }
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: _store,
      builder: (context, _) {
        return Material(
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
                StudentHeaderBar(
                  title: '作业列表',
                  subtitle: '作业  ›  作业列表',
                  onBack: () => Navigator.of(context).maybePop(),
                ),
                if (_store.loadingHomeworks)
                  const LinearProgressIndicator(minHeight: 2),
                if (_store.homeworkLoadError != null)
                  Padding(
                    padding: const EdgeInsets.only(top: 8),
                    child: Text(
                      _store.homeworkLoadError!,
                      style: const TextStyle(fontSize: 12, color: AppColors.danger),
                    ),
                  ),
                const SizedBox(height: AppSpacing.lg),
                _tabBar(),
                const SizedBox(height: AppSpacing.lg),
                _filterRow(),
                const SizedBox(height: AppSpacing.md),
                InfoTipBar(text: _tip()),
                const SizedBox(height: AppSpacing.md),
                Expanded(
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Expanded(child: _list()),
                      const SizedBox(width: AppSpacing.lg),
                      SizedBox(width: 256, child: _overviewPanel()),
                    ],
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  String _tip() {
    switch (_tab) {
      case _ListTab.todo:
        return '只显示待完成作业';
      case _ListTab.submitted:
        return '只显示已提交作业';
      case _ListTab.needFix:
        return '只显示待订正作业';
    }
  }

  Widget _tabBar() {
    Widget tab(_ListTab t, IconData icon, String label, int count, Color color) {
      final selected = _tab == t;
      return Expanded(
        child: InkWell(
          onTap: () => setState(() => _tab = t),
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 16),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Icon(icon, size: 20, color: selected ? color : AppColors.textMuted),
                    const SizedBox(width: 8),
                    Text(label, style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: selected ? AppColors.textTitle : AppColors.textMuted)),
                    const SizedBox(width: 8),
                    Text('$count', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: selected ? color : AppColors.textHint)),
                  ],
                ),
                const SizedBox(height: 10),
                AnimatedContainer(
                  duration: AppMotion.fast,
                  height: 3,
                  width: selected ? 64 : 0,
                  decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(2)),
                ),
              ],
            ),
          ),
        ),
      );
    }

    return Container(
      decoration: BoxDecoration(
        color: AppColors.cardBg,
        borderRadius: BorderRadius.circular(AppRadius.card),
        border: Border.all(color: AppColors.border),
        boxShadow: AppShadows.card,
      ),
      child: Row(
        children: [
          tab(_ListTab.todo, Icons.assignment_outlined, '待完成', _todo.length, AppColors.brand),
          Container(width: 1, height: 30, color: AppColors.border),
          tab(_ListTab.submitted, Icons.check_circle_outline, '已提交', _submittedGroup.length, AppColors.success),
          Container(width: 1, height: 30, color: AppColors.border),
          tab(_ListTab.needFix, Icons.edit_outlined, '待订正', _needFix.length, AppColors.danger),
        ],
      ),
    );
  }

  Widget _filterRow() {
    final second = _tab == _ListTab.todo ? '截止时间' : '提交时间';
    final third = _tab == _ListTab.todo ? '提交方式' : '批改状态';
    return Row(
      children: [
        _filterChip(Icons.list_rounded, '全部学科'),
        const SizedBox(width: 12),
        _filterChip(Icons.calendar_today_outlined, second),
        const SizedBox(width: 12),
        _filterChip(Icons.filter_alt_outlined, third),
        const Spacer(),
        _searchBox(),
      ],
    );
  }

  Widget _filterChip(IconData icon, String label) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
      decoration: BoxDecoration(
        color: AppColors.cardBg,
        borderRadius: BorderRadius.circular(AppRadius.button),
        border: Border.all(color: AppColors.border),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 16, color: AppColors.textMuted),
          const SizedBox(width: 7),
          Text(label, style: const TextStyle(fontSize: 14, color: AppColors.textBody)),
          const SizedBox(width: 5),
          const Icon(Icons.keyboard_arrow_down_rounded, size: 18, color: AppColors.textMuted),
        ],
      ),
    );
  }

  Widget _searchBox() {
    final hint = _tab == _ListTab.todo
        ? '搜索待完成作业'
        : _tab == _ListTab.submitted
        ? '搜索已提交作业'
        : '搜索待订正作业';
    return Container(
      width: 240,
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
      decoration: BoxDecoration(
        color: AppColors.cardBg,
        borderRadius: BorderRadius.circular(AppRadius.button),
        border: Border.all(color: AppColors.border),
      ),
      child: Row(
        children: [
          const Icon(Icons.search_rounded, size: 18, color: AppColors.textMuted),
          const SizedBox(width: 8),
          Text(hint, style: const TextStyle(fontSize: 14, color: AppColors.textHint)),
        ],
      ),
    );
  }

  Widget _list() {
    final items = _current;
    if (items.isEmpty) {
      return const Center(
        child: Text('暂无作业', style: TextStyle(fontSize: 15, color: AppColors.textHint)),
      );
    }
    return ListView.separated(
      padding: EdgeInsets.zero,
      itemCount: items.length,
      separatorBuilder: (_, _) => const SizedBox(height: AppSpacing.md),
      itemBuilder: (context, i) => _card(items[i]),
    );
  }

  Widget _card(Homework hw) {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.lg),
      decoration: BoxDecoration(
        color: AppColors.cardBg,
        borderRadius: BorderRadius.circular(AppRadius.card),
        border: Border.all(color: AppColors.border),
        boxShadow: AppShadows.card,
      ),
      child: _tab == _ListTab.todo ? _todoCardBody(hw) : _submittedCardBody(hw),
    );
  }

  Widget _todoCardBody(Homework hw) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            SubjectBadge(subject: hw.subject, size: 44),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('${hw.subject.name}${hw.recordOriented ? (hw.subject.name == "英语" ? "朗读" : "背诵") : "作业"} · ${hw.title}',
                      style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: AppColors.textTitle)),
                  const SizedBox(height: 6),
                  Row(
                    children: [
                      const Icon(Icons.schedule_rounded, size: 14, color: AppColors.danger),
                      const SizedBox(width: 4),
                      Text(_dueText(hw.deadline), style: const TextStyle(fontSize: 13, color: AppColors.danger, fontWeight: FontWeight.w500)),
                    ],
                  ),
                ],
              ),
            ),
            const Icon(Icons.chevron_right_rounded, size: 22, color: AppColors.textHint),
          ],
        ),
        const SizedBox(height: 14),
        Row(
          children: [
            _progressCol(hw.recordOriented ? (hw.subject.name == '英语' ? '朗读进度' : '背诵进度') : '题目进度',
                hw.recordOriented ? '0 / 1 项' : '0 / ${hw.total} 题'),
            const SizedBox(width: 40),
            _waysCol(hw),
            const Spacer(),
            _todoButton(hw),
          ],
        ),
      ],
    );
  }

  Widget _progressCol(String label, String value) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: const TextStyle(fontSize: 12.5, color: AppColors.textMuted)),
        const SizedBox(height: 4),
        Text(value, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: AppColors.brand)),
      ],
    );
  }

  Widget _waysCol(Homework hw) {
    final icon = hw.recordOriented ? Icons.mic_none_rounded : Icons.photo_camera_outlined;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text('提交方式', style: TextStyle(fontSize: 12.5, color: AppColors.textMuted)),
        const SizedBox(height: 4),
        Row(
          children: [
            Icon(icon, size: 15, color: AppColors.textBody),
            const SizedBox(width: 5),
            Text(hw.submitWays, style: const TextStyle(fontSize: 14, color: AppColors.textBody)),
          ],
        ),
      ],
    );
  }

  Widget _todoButton(Homework hw) {
    if (hw.recordOriented) {
      return _outlineBtn(hw.subject.name == '英语' ? '开始录制' : '去完成', () => widget.onEnterHomework?.call(hw));
    }
    return _filledBtn('进入作业', () => widget.onEnterHomework?.call(hw));
  }

  Widget _submittedCardBody(Homework hw) {
    return Row(
      children: [
        SubjectBadge(subject: hw.subject, size: 44),
        const SizedBox(width: 14),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('${_kindLabel(hw)} · ${hw.title}',
                  style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: AppColors.textTitle)),
              const SizedBox(height: 6),
              Row(
                children: [
                  const Icon(Icons.schedule_rounded, size: 13, color: AppColors.textMuted),
                  const SizedBox(width: 4),
                  Text('${_submitTimeText(hw.submittedAt)} 提交', style: const TextStyle(fontSize: 13, color: AppColors.textMuted)),
                ],
              ),
            ],
          ),
        ),
        ..._gradeTrailing(hw),
      ],
    );
  }

  List<Widget> _gradeTrailing(Homework hw) {
    switch (hw.status) {
      case HomeworkStatus.submitted:
        return [
          _stateChip('正在批改', AppColors.warning),
          const SizedBox(width: 14),
          _disabledBtn('等待批改'),
        ];
      case HomeworkStatus.corrected:
        return [
          _stateChip('批改完成', AppColors.success),
          const SizedBox(width: 14),
          Text('${hw.score} 分', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: AppColors.textTitle)),
          const SizedBox(width: 14),
          _outlineBtn('查看结果', () => _openResult(hw)),
        ];
      case HomeworkStatus.needFix:
        return [
          _stateChip('批改完成', AppColors.success),
          const SizedBox(width: 14),
          const Text('有错题', style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700, color: AppColors.danger)),
          const SizedBox(width: 14),
          _outlineBtn('查看订正', () => _openResult(hw), danger: true),
        ];
      case HomeworkStatus.todo:
        return const [];
    }
  }

  void _openResult(Homework hw) {
    Navigator.of(context).push(
      bubuPageRoute(
        builder: (_) => TabletFrame(
          child: ResultPage(homework: hw),
        ),
      ),
    );
  }

  String _kindLabel(Homework hw) {
    if (hw.subject.name == '英语') return '英语朗读';
    if (hw.subject.name == '语文') return hw.title.contains('默写') ? '语文默写' : '语文背诵';
    if (hw.title.contains('随堂练')) return '数学随堂练';
    return '数学作业';
  }

  Widget _overviewPanel() {
    final isTodo = _tab == _ListTab.todo;
    return Container(
      padding: const EdgeInsets.all(AppSpacing.lg),
      decoration: BoxDecoration(
        color: AppColors.cardBg,
        borderRadius: BorderRadius.circular(AppRadius.card),
        border: Border.all(color: AppColors.border),
        boxShadow: AppShadows.card,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(isTodo ? '待完成概览' : '提交记录',
              style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: AppColors.textTitle)),
          const SizedBox(height: AppSpacing.lg),
          if (isTodo) ...[
            OverviewStat(icon: Icons.assignment_outlined, color: AppColors.brand, label: '今日', value: '${_todo.length}', boxed: true),
            const SizedBox(height: 12),
            OverviewStat(icon: Icons.schedule_rounded, color: AppColors.warning, label: '即将截止', value: '${_todo.where((h) => h.deadline.difference(DateTime.now()).inHours <= 24 && h.deadline.isAfter(DateTime.now())).length}', boxed: true),
            const SizedBox(height: 12),
            OverviewStat(icon: Icons.mic_none_rounded, color: AppColors.subjectPurple, label: '需录制', value: '${_todo.where((h) => h.recordOriented).length}', boxed: true),
            const SizedBox(height: AppSpacing.md),
            const InfoTipBar(text: '合理安排时间，按时完成作业哦！'),
          ] else ...[
            OverviewStat(icon: Icons.schedule_rounded, color: AppColors.warning, label: '正在批改', value: '${_store.homeworksByStatus(HomeworkStatus.submitted).length}', boxed: true),
            const SizedBox(height: 12),
            OverviewStat(icon: Icons.check_circle_outline, color: AppColors.success, label: '批改完成', value: '${_store.homeworksByStatus(HomeworkStatus.corrected).length + _needFix.length}', boxed: true),
            const SizedBox(height: 12),
            OverviewStat(icon: Icons.error_outline_rounded, color: AppColors.danger, label: '有错题', value: '${_needFix.length}', boxed: true),
          ],
        ],
      ),
    );
  }

  // —— 小组件 ——
  Widget _stateChip(String label, Color color) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(8),
      ),
      child: Text(label, style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: color)),
    );
  }

  Widget _filledBtn(String label, VoidCallback onTap) {
    return Material(
      color: AppColors.brand,
      borderRadius: BorderRadius.circular(AppRadius.button),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(AppRadius.button),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 11),
          child: Text(label, style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w600, color: Colors.white)),
        ),
      ),
    );
  }

  Widget _outlineBtn(String label, VoidCallback onTap, {bool danger = false}) {
    final c = danger ? AppColors.danger : AppColors.brand;
    return OutlinedButton(
      onPressed: onTap,
      style: OutlinedButton.styleFrom(
        foregroundColor: c,
        side: BorderSide(color: c),
        padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 11),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppRadius.button)),
      ),
      child: Text(label, style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w600)),
    );
  }

  Widget _disabledBtn(String label) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 11),
      decoration: BoxDecoration(
        color: AppColors.pageBg,
        borderRadius: BorderRadius.circular(AppRadius.button),
        border: Border.all(color: AppColors.border),
      ),
      child: Text(label, style: const TextStyle(fontSize: 14.5, color: AppColors.textHint)),
    );
  }

  String _dueText(DateTime d) {
    final now = DateTime.now();
    final isToday = d.day == now.day && d.month == now.month;
    final isTomorrow = d.difference(DateTime(now.year, now.month, now.day)).inDays == 1;
    final hh = d.hour.toString().padLeft(2, '0');
    final mm = d.minute.toString().padLeft(2, '0');
    final prefix = isToday ? '今晚' : isTomorrow ? '明天' : '${d.month}月${d.day}日';
    return '$prefix $hh:$mm 截止';
  }

  String _submitTimeText(DateTime? d) {
    if (d == null) return '';
    final now = DateTime.now();
    final days = DateTime(now.year, now.month, now.day).difference(DateTime(d.year, d.month, d.day)).inDays;
    final hh = d.hour.toString().padLeft(2, '0');
    final mm = d.minute.toString().padLeft(2, '0');
    final prefix = days == 0 ? '今天' : days == 1 ? '昨天' : days == 2 ? '前天' : '${d.month}月${d.day}日';
    return '$prefix $hh:$mm';
  }
}
