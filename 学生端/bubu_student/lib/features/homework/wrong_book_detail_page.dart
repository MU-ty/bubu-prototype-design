import 'package:flutter/material.dart';

import '../../app/tokens.dart';
import '../../core/widgets/tablet_frame.dart';
import '../../data/models/homework.dart';
import 'wrong_book_similar_page.dart';
import 'widgets/homework_widgets.dart';

class _WrongRow {
  final int qno;
  final String title;
  final String source;
  final String reason;
  final List<String> tags;
  final String status; // 已订正·待巩固 / 已订正·已掌握 / 待订正
  final bool fixed;
  const _WrongRow(
    this.qno,
    this.title,
    this.source,
    this.reason,
    this.tags,
    this.status,
    this.fixed,
  );
}

class _KnowledgeGroup {
  final String name;
  final List<_WrongRow> rows;
  const _KnowledgeGroup(this.name, this.rows);
}

/// S07/13 学科错题本详情。
class WrongBookDetailPage extends StatelessWidget {
  final Subject subject;
  final VoidCallback? onBack;

  const WrongBookDetailPage({super.key, required this.subject, this.onBack});

  static const _groups = [
    _KnowledgeGroup('一元一次不等式', [
      _WrongRow(
        4,
        '解不等式步骤错误',
        '数学作业 · 一元一次不等式基础练习',
        '移项时符号错误，数轴端点表示错误',
        ['移项符号', '数轴端点'],
        '已订正 · 待巩固',
        true,
      ),
    ]),
    _KnowledgeGroup('因数与倍数', [
      _WrongRow(
        7,
        '判断质数与合数错误',
        '数学作业 · 因数与倍数练习',
        '把 1 误认为质数，忽略定义条件',
        ['质数定义'],
        '已订正 · 已掌握',
        true,
      ),
    ]),
    _KnowledgeGroup('图形与几何', [
      _WrongRow(
        9,
        '周长单位换算错误',
        '数学作业 · 图形与几何练习',
        '厘米与米换算不熟练',
        ['单位换算'],
        '待订正',
        false,
      ),
    ]),
  ];

  @override
  Widget build(BuildContext context) {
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
              title: '${subject.name}错题本',
              subtitle: '错题本  ›  ${subject.name}',
              onBack: onBack ?? () => Navigator.of(context).maybePop(),
            ),
            const SizedBox(height: AppSpacing.lg),
            _statRow(),
            const SizedBox(height: AppSpacing.lg),
            Expanded(
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(child: _leftPanel(context)),
                  const SizedBox(width: AppSpacing.lg),
                  SizedBox(width: 320, child: _rightPanel(context)),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _statRow() {
    return Row(
      children: [
        _statCard(
          Icons.menu_book_rounded,
          AppColors.danger,
          '本周新增',
          '5',
          '较上周 +2 题',
        ),
        const SizedBox(width: AppSpacing.md),
        _statCard(
          Icons.check_circle_rounded,
          AppColors.success,
          '已订正',
          '12',
          '较上周 +4 题',
        ),
        const SizedBox(width: AppSpacing.md),
        _statCard(Icons.adjust_rounded, AppColors.warning, '待巩固', '3', '需加强练习'),
        const SizedBox(width: AppSpacing.md),
        _statCard(
          Icons.pie_chart_outline_rounded,
          AppColors.brand,
          '掌握率',
          '78%',
          '较上周 +6%',
        ),
      ],
    );
  }

  Widget _statCard(
    IconData icon,
    Color color,
    String label,
    String value,
    String sub,
  ) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.all(AppSpacing.lg),
        decoration: BoxDecoration(
          color: AppColors.cardBg,
          borderRadius: BorderRadius.circular(AppRadius.card),
          border: Border.all(color: AppColors.border),
          boxShadow: AppShadows.card,
        ),
        child: Row(
          children: [
            Container(
              width: 44,
              height: 44,
              decoration: BoxDecoration(
                color: color.withValues(alpha: 0.12),
                borderRadius: BorderRadius.circular(12),
              ),
              child: Icon(icon, size: 24, color: color),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    label,
                    style: const TextStyle(
                      fontSize: 13,
                      color: AppColors.textMuted,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    value,
                    style: const TextStyle(
                      fontSize: 24,
                      fontWeight: FontWeight.w800,
                      color: AppColors.textTitle,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    sub,
                    style: const TextStyle(
                      fontSize: 11.5,
                      color: AppColors.textMuted,
                    ),
                    overflow: TextOverflow.ellipsis,
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  void _toast(BuildContext context, String msg) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(msg), duration: const Duration(seconds: 1)),
    );
  }

  Widget _leftPanel(BuildContext context) {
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
          _filterRow(),
          const SizedBox(height: AppSpacing.md),
          const Divider(height: 1, color: AppColors.border),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.only(top: AppSpacing.md),
              children: [
                for (final g in _groups) ..._group(context, g),
                const SizedBox(height: 8),
                const Center(
                  child: Text(
                    '展开更多知识点  ▾',
                    style: TextStyle(fontSize: 13.5, color: AppColors.brand),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _filterRow() {
    Widget dd(String label) => Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
      decoration: BoxDecoration(
        color: AppColors.chromeBg,
        borderRadius: BorderRadius.circular(AppRadius.button),
        border: Border.all(color: AppColors.border),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(
            label,
            style: const TextStyle(fontSize: 13.5, color: AppColors.textBody),
          ),
          const SizedBox(width: 4),
          const Icon(
            Icons.keyboard_arrow_down_rounded,
            size: 17,
            color: AppColors.textMuted,
          ),
        ],
      ),
    );
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: Row(
        children: [
          dd('知识点'),
          const SizedBox(width: 10),
          dd('掌握状态'),
          const SizedBox(width: 10),
          dd('来源作业'),
          const SizedBox(width: 10),
          dd('时间'),
          const SizedBox(width: 10),
          SizedBox(
            width: 180,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
              decoration: BoxDecoration(
                color: AppColors.chromeBg,
                borderRadius: BorderRadius.circular(AppRadius.button),
                border: Border.all(color: AppColors.border),
              ),
              child: Row(
                children: const [
                  Icon(
                    Icons.search_rounded,
                    size: 17,
                    color: AppColors.textMuted,
                  ),
                  SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      '搜索数学错题',
                      style: TextStyle(
                        fontSize: 13.5,
                        color: AppColors.textHint,
                      ),
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  List<Widget> _group(BuildContext context, _KnowledgeGroup g) {
    return [
      Padding(
        padding: const EdgeInsets.only(top: 10, bottom: 8),
        child: Row(
          children: [
            Text(
              g.name,
              style: const TextStyle(
                fontSize: 15,
                fontWeight: FontWeight.w700,
                color: AppColors.textTitle,
              ),
            ),
            const Spacer(),
            Text(
              '共 ${g.rows.length} 题',
              style: const TextStyle(fontSize: 13, color: AppColors.textMuted),
            ),
          ],
        ),
      ),
      for (final r in g.rows) _wrongRow(context, g, r),
    ];
  }

  Widget _wrongRow(BuildContext context, _KnowledgeGroup g, _WrongRow r) {
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AppColors.chromeBg,
        borderRadius: BorderRadius.circular(AppRadius.card - 4),
        border: Border.all(color: AppColors.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              SubjectBadge(subject: subject, size: 34),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '第 ${r.qno} 题 · ${r.title}',
                      style: const TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w700,
                        color: AppColors.textTitle,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      '来源：${r.source}',
                      style: const TextStyle(
                        fontSize: 12.5,
                        color: AppColors.textMuted,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      '错误原因：${r.reason}',
                      style: const TextStyle(
                        fontSize: 12.5,
                        color: AppColors.textMuted,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 10),
              Wrap(
                spacing: 6,
                children: [
                  for (final t in r.tags)
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 3,
                      ),
                      decoration: BoxDecoration(
                        color: AppColors.brandSurface,
                        borderRadius: BorderRadius.circular(6),
                      ),
                      child: Text(
                        t,
                        style: const TextStyle(
                          fontSize: 11.5,
                          color: AppColors.brand,
                        ),
                      ),
                    ),
                ],
              ),
              const SizedBox(width: 10),
              Text(
                r.status,
                style: TextStyle(
                  fontSize: 12.5,
                  fontWeight: FontWeight.w600,
                  color: r.fixed ? AppColors.success : AppColors.danger,
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Row(
            mainAxisAlignment: MainAxisAlignment.end,
            children: [
              _smallBtn(
                context,
                '查看错题',
                false,
                onTap: () => _toast(context, '查看错题详情：即将上线'),
              ),
              const SizedBox(width: 10),
              _smallBtn(
                context,
                '再次订正',
                false,
                tone: AppColors.success,
                onTap: () => _toast(context, '进入再次订正：即将上线'),
              ),
              const SizedBox(width: 10),
              _smallBtn(
                context,
                '举一反三',
                true,
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute(
                    builder: (_) => TabletFrame(
                      child: WrongBookSimilarPage(
                        knowledge: g.name,
                        onBack: () => Navigator.of(context).maybePop(),
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _smallBtn(
    BuildContext context,
    String label,
    bool filled, {
    Color tone = AppColors.brand,
    VoidCallback? onTap,
  }) {
    if (filled) {
      return FilledButton(
        onPressed: onTap ?? () {},
        style: FilledButton.styleFrom(
          backgroundColor: tone,
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 9),
          minimumSize: Size.zero,
        ),
        child: Text(label, style: const TextStyle(fontSize: 13)),
      );
    }
    return OutlinedButton(
      onPressed: onTap ?? () {},
      style: OutlinedButton.styleFrom(
        foregroundColor: tone,
        side: BorderSide(color: tone),
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 9),
        minimumSize: Size.zero,
      ),
      child: Text(label, style: const TextStyle(fontSize: 13)),
    );
  }

  Widget _rightPanel(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Container(
          padding: const EdgeInsets.all(AppSpacing.lg),
          decoration: BoxDecoration(
            color: AppColors.cardBg,
            borderRadius: BorderRadius.circular(AppRadius.card),
            border: Border.all(color: AppColors.border),
            boxShadow: AppShadows.card,
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: const [
                  Text(
                    '薄弱知识点',
                    style: TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.w700,
                      color: AppColors.textTitle,
                    ),
                  ),
                  Spacer(),
                  Text(
                    '按掌握率排序 ▾',
                    style: TextStyle(
                      fontSize: 12.5,
                      color: AppColors.textMuted,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 14),
              _weakBar('移项符号', 0.45, AppColors.danger),
              _weakBar('数轴表示', 0.52, AppColors.warning),
              _weakBar('质数定义', 0.68, AppColors.warning),
              _weakBar('单位换算', 0.72, AppColors.brand),
            ],
          ),
        ),
        const SizedBox(height: AppSpacing.lg),
        Container(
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
              const Text(
                '快速提升',
                style: TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w700,
                  color: AppColors.textTitle,
                ),
              ),
              const SizedBox(height: 12),
              _quickItem(
                context,
                Icons.adjust_rounded,
                AppColors.brand,
                '举一反三练习',
                '针对薄弱点生成练习',
                () => Navigator.of(context).push(
                  MaterialPageRoute(
                    builder: (_) => TabletFrame(
                      child: WrongBookSimilarPage(
                        knowledge: '薄弱知识点',
                        onBack: () => Navigator.of(context).maybePop(),
                      ),
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 10),
              _quickItem(
                context,
                Icons.refresh_rounded,
                AppColors.success,
                '错题重做',
                '随机重做错题巩固',
                () => _toast(context, '错题重做：即将上线'),
              ),
              const SizedBox(height: 10),
              _quickItem(
                context,
                Icons.file_download_outlined,
                AppColors.warning,
                '错题导出',
                '导出错题 PDF 文件',
                () => _toast(context, '错题导出 PDF：即将上线'),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _weakBar(String label, double v, Color color) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Row(
        children: [
          SizedBox(
            width: 70,
            child: Text(
              label,
              style: const TextStyle(fontSize: 13, color: AppColors.textBody),
            ),
          ),
          Expanded(
            child: ClipRRect(
              borderRadius: BorderRadius.circular(4),
              child: LinearProgressIndicator(
                value: v,
                minHeight: 7,
                backgroundColor: AppColors.border,
                valueColor: AlwaysStoppedAnimation(color),
              ),
            ),
          ),
          const SizedBox(width: 10),
          Text(
            '${(v * 100).round()}%',
            style: const TextStyle(fontSize: 12.5, color: AppColors.textMuted),
          ),
        ],
      ),
    );
  }

  Widget _quickItem(
    BuildContext context,
    IconData icon,
    Color color,
    String title,
    String desc,
    VoidCallback onTap,
  ) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(AppRadius.button),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
        decoration: BoxDecoration(
          color: AppColors.chromeBg,
          borderRadius: BorderRadius.circular(AppRadius.button),
          border: Border.all(color: AppColors.border),
        ),
        child: Row(
          children: [
            Container(
              width: 34,
              height: 34,
              decoration: BoxDecoration(
                color: color.withValues(alpha: 0.12),
                borderRadius: BorderRadius.circular(9),
              ),
              child: Icon(icon, size: 18, color: color),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: const TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w600,
                      color: AppColors.textTitle,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    desc,
                    style: const TextStyle(
                      fontSize: 12,
                      color: AppColors.textMuted,
                    ),
                  ),
                ],
              ),
            ),
            const Icon(
              Icons.chevron_right_rounded,
              size: 18,
              color: AppColors.textHint,
            ),
          ],
        ),
      ),
    );
  }
}
