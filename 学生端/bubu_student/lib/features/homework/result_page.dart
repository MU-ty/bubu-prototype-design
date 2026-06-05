import 'package:flutter/material.dart';

import '../../app/tokens.dart';
import '../../core/widgets/status_chip.dart';
import '../../data/models/homework.dart';

class _ResultItem {
  final int no;
  final String type;
  final bool correct;
  final String? wrongNote;
  const _ResultItem(this.no, this.type, this.correct, [this.wrongNote]);
}

/// S07/09 作业结果（批改完成）。
class ResultPage extends StatefulWidget {
  final Homework homework;
  const ResultPage({super.key, required this.homework});

  @override
  State<ResultPage> createState() => _ResultPageState();
}

class _ResultPageState extends State<ResultPage> {
  int _selected = 3; // 默认看第4题（错题）

  static const _items = [
    _ResultItem(1, '选择题', true),
    _ResultItem(2, '选择题', true),
    _ResultItem(3, '选择题', true),
    _ResultItem(4, '手写题', false, '解题步骤错误'),
    _ResultItem(5, '口头说明题', true),
    _ResultItem(6, '应用题', false, '数轴表示错误'),
  ];

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.pageBg,
      child: Column(
        children: [
          _header(),
          _scoreSummary(),
          Expanded(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(AppSpacing.lg, 0, AppSpacing.lg, AppSpacing.md),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  SizedBox(width: 260, child: _itemList()),
                  const SizedBox(width: AppSpacing.md),
                  Expanded(child: _detail()),
                  const SizedBox(width: AppSpacing.md),
                  SizedBox(width: 268, child: _rightPanel()),
                ],
              ),
            ),
          ),
          _bottomBar(),
        ],
      ),
    );
  }

  Widget _header() {
    return Container(
      height: 60,
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.xl),
      decoration: const BoxDecoration(color: AppColors.chromeBg, border: Border(bottom: BorderSide(color: AppColors.border))),
      child: Row(
        children: [
          InkWell(onTap: () => Navigator.of(context).maybePop(), borderRadius: BorderRadius.circular(8), child: const Padding(padding: EdgeInsets.all(6), child: Icon(Icons.arrow_back_rounded, size: 24, color: AppColors.textTitle))),
          const SizedBox(width: 10),
          const Text('作业结果', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800, color: AppColors.textTitle)),
          const SizedBox(width: 12),
          Container(width: 1, height: 18, color: AppColors.border),
          const SizedBox(width: 12),
          Flexible(child: Text('${widget.homework.subject.name}作业 · ${widget.homework.title}', overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 14, color: AppColors.textMuted))),
          const SizedBox(width: 12),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
            decoration: BoxDecoration(color: AppColors.success.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(8)),
            child: Row(mainAxisSize: MainAxisSize.min, children: const [
              Icon(Icons.check_circle_rounded, size: 15, color: AppColors.success),
              SizedBox(width: 5),
              Text('批改完成', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: AppColors.success)),
            ]),
          ),
          const Spacer(),
          const StatusGroupChip(padding: EdgeInsets.symmetric(horizontal: 14, vertical: 8), items: [
            StatusItem(icon: Icons.tablet_mac_rounded, label: '平板已连接', iconColor: AppColors.brand),
            StatusItem(icon: Icons.cloud_done_outlined, label: '云同步完成', iconColor: AppColors.brandSoft),
          ]),
        ],
      ),
    );
  }

  Widget _scoreSummary() {
    return Container(
      margin: const EdgeInsets.all(AppSpacing.lg),
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.xl, vertical: AppSpacing.lg),
      decoration: BoxDecoration(color: AppColors.cardBg, borderRadius: BorderRadius.circular(AppRadius.card), border: Border.all(color: AppColors.border), boxShadow: AppShadows.card),
      child: Row(
        children: [
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('得分（满分 100 分）', style: TextStyle(fontSize: 13, color: AppColors.textMuted)),
              const SizedBox(height: 4),
              Row(crossAxisAlignment: CrossAxisAlignment.end, children: const [
                Text('86', style: TextStyle(fontSize: 40, fontWeight: FontWeight.w800, color: AppColors.brand, height: 1)),
                Padding(padding: EdgeInsets.only(bottom: 6, left: 4), child: Text('分', style: TextStyle(fontSize: 16, color: AppColors.brand))),
              ]),
              const SizedBox(height: 6),
              Row(children: [
                for (var i = 0; i < 5; i++) Icon(i < 4 ? Icons.star_rounded : Icons.star_border_rounded, size: 18, color: AppColors.warning),
                const SizedBox(width: 8),
                Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2), decoration: BoxDecoration(color: AppColors.brandSurface, borderRadius: BorderRadius.circular(6)), child: const Text('良好', style: TextStyle(fontSize: 12, color: AppColors.brand, fontWeight: FontWeight.w600))),
              ]),
            ],
          ),
          _vline(),
          _summaryStat(Icons.check_circle_rounded, AppColors.success, '正确', '4', '题', '占比 66.7%'),
          _vline(),
          _summaryStat(Icons.cancel_rounded, AppColors.danger, '错误', '2', '题', '占比 33.3%'),
          _vline(),
          _summaryStat(Icons.edit_note_rounded, AppColors.warning, '待订正', '2', '题', '需要巩固'),
          _vline(),
          _summaryStat(Icons.schedule_rounded, AppColors.brand, '用时', '18', '分钟', '提交于 05-16 19:42'),
        ],
      ),
    );
  }

  Widget _vline() => Container(width: 1, height: 56, color: AppColors.border, margin: const EdgeInsets.symmetric(horizontal: 22));

  Widget _summaryStat(IconData icon, Color color, String label, String value, String unit, String sub) {
    return Expanded(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(children: [Icon(icon, size: 17, color: color), const SizedBox(width: 6), Text(label, style: const TextStyle(fontSize: 14, color: AppColors.textBody, fontWeight: FontWeight.w500))]),
          const SizedBox(height: 6),
          Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
            Text(value, style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w800, color: AppColors.textTitle, height: 1)),
            Padding(padding: const EdgeInsets.only(bottom: 3, left: 3), child: Text(unit, style: const TextStyle(fontSize: 13, color: AppColors.textMuted))),
          ]),
          const SizedBox(height: 4),
          Text(sub, style: const TextStyle(fontSize: 11.5, color: AppColors.textMuted)),
        ],
      ),
    );
  }

  Widget _itemList() {
    return Container(
      decoration: BoxDecoration(color: AppColors.cardBg, borderRadius: BorderRadius.circular(AppRadius.card), border: Border.all(color: AppColors.border), boxShadow: AppShadows.card),
      child: Column(
        children: [
          const Padding(padding: EdgeInsets.fromLTRB(16, 16, 16, 12), child: Align(alignment: Alignment.centerLeft, child: Text('题目结果（6题）', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: AppColors.textTitle)))),
          const Divider(height: 1, color: AppColors.border),
          Expanded(
            child: ListView.builder(
              padding: const EdgeInsets.symmetric(vertical: 8),
              itemCount: _items.length,
              itemBuilder: (context, i) => _itemRow(_items[i], i),
            ),
          ),
          const Divider(height: 1, color: AppColors.border),
          Padding(
            padding: const EdgeInsets.all(12),
            child: Row(mainAxisAlignment: MainAxisAlignment.spaceAround, children: const [
              _Legend(color: AppColors.success, label: '正确'),
              _Legend(color: AppColors.danger, label: '错误'),
              _Legend(color: AppColors.warning, label: '待订正'),
            ]),
          ),
        ],
      ),
    );
  }

  Widget _itemRow(_ResultItem it, int i) {
    final sel = i == _selected;
    return InkWell(
      onTap: () => setState(() => _selected = i),
      child: Container(
        margin: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
        decoration: BoxDecoration(
          color: !it.correct ? AppColors.subjectRedBg.withValues(alpha: sel ? 1 : 0.5) : (sel ? AppColors.brandTint : Colors.transparent),
          borderRadius: BorderRadius.circular(AppRadius.button),
          border: Border.all(color: sel ? (it.correct ? AppColors.brand : AppColors.danger) : Colors.transparent, width: 1.3),
        ),
        child: Row(
          children: [
            Icon(it.correct ? Icons.check_circle_rounded : Icons.cancel_rounded, size: 20, color: it.correct ? AppColors.success : AppColors.danger),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('${it.no}  ${it.type}', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: AppColors.textTitle)),
                  if (it.wrongNote != null) ...[
                    const SizedBox(height: 2),
                    Text(it.wrongNote!, style: const TextStyle(fontSize: 11.5, color: AppColors.danger)),
                  ],
                ],
              ),
            ),
            Text(it.correct ? '正确' : '错误', style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600, color: it.correct ? AppColors.success : AppColors.danger)),
            const SizedBox(width: 4),
            const Icon(Icons.chevron_right_rounded, size: 16, color: AppColors.textHint),
          ],
        ),
      ),
    );
  }

  Widget _detail() {
    return Container(
      decoration: BoxDecoration(color: AppColors.cardBg, borderRadius: BorderRadius.circular(AppRadius.card), border: Border.all(color: AppColors.border), boxShadow: AppShadows.card),
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(children: [
              const Text('第 4 题 · 手写题', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700, color: AppColors.textTitle)),
              const SizedBox(width: 8),
              const Text('（10分）', style: TextStyle(fontSize: 14, color: AppColors.textMuted)),
              const Spacer(),
              Row(mainAxisSize: MainAxisSize.min, children: const [Icon(Icons.cancel_rounded, size: 16, color: AppColors.danger), SizedBox(width: 4), Text('答错', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600, color: AppColors.danger))]),
            ]),
            const SizedBox(height: 10),
            const Text('解不等式：2 (x − 3) ≥ x + 5，并在数轴上表示解集。', style: TextStyle(fontSize: 15, color: AppColors.textBody, height: 1.5)),
            const SizedBox(height: 16),
            const Text('你的作答', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600, color: AppColors.textMuted)),
            const SizedBox(height: 8),
            _answerImagePlaceholder(),
            const SizedBox(height: 16),
            _commentBlock('老师评语', '移项正确，数轴端点应为空心/实心需再判断。', AppColors.brandTint),
            const SizedBox(height: 12),
            const Text('正确答案', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600, color: AppColors.textMuted)),
            const SizedBox(height: 8),
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(color: AppColors.chromeBg, borderRadius: BorderRadius.circular(AppRadius.button), border: Border.all(color: AppColors.border)),
              child: const Text('x ≥ 11，在数轴上表示为：实心圆点 11，向右箭头。', style: TextStyle(fontSize: 14, color: AppColors.textBody)),
            ),
          ],
        ),
      ),
    );
  }

  Widget _answerImagePlaceholder() {
    return Container(
      height: 180,
      decoration: BoxDecoration(color: const Color(0xFFFBFAF7), borderRadius: BorderRadius.circular(AppRadius.button), border: Border.all(color: AppColors.border)),
      child: Stack(
        children: [
          const Center(child: Text('（学生手写作答图）', style: TextStyle(fontSize: 13, color: AppColors.textHint))),
          Positioned(
            right: 16,
            top: 40,
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: const [
              Text('步骤 2 计算错误', style: TextStyle(fontSize: 13, color: AppColors.danger, fontWeight: FontWeight.w600)),
              Text('应为 5 + 6', style: TextStyle(fontSize: 13, color: AppColors.danger)),
              SizedBox(height: 6),
              Text('− 2 分', style: TextStyle(fontSize: 14, color: AppColors.danger, fontWeight: FontWeight.w700)),
            ]),
          ),
        ],
      ),
    );
  }

  Widget _commentBlock(String title, String body, Color bg) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(AppRadius.button)),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(title, style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600, color: AppColors.textBody)),
          const SizedBox(height: 6),
          Text(body, style: const TextStyle(fontSize: 14, color: AppColors.textBody, height: 1.4)),
        ],
      ),
    );
  }

  Widget _rightPanel() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Container(
          padding: const EdgeInsets.all(AppSpacing.lg),
          decoration: BoxDecoration(color: AppColors.cardBg, borderRadius: BorderRadius.circular(AppRadius.card), border: Border.all(color: AppColors.border), boxShadow: AppShadows.card),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(children: const [Text('本次问题归因', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: AppColors.textTitle)), SizedBox(width: 4), Icon(Icons.info_outline_rounded, size: 14, color: AppColors.textHint)]),
              const SizedBox(height: 12),
              _cause(Icons.swap_horiz_rounded, AppColors.warning, '符号方向', '移项或变号错误'),
              const SizedBox(height: 10),
              _cause(Icons.timeline_rounded, AppColors.danger, '数轴表示', '端点实心/空心判断错误'),
              const SizedBox(height: 10),
              _cause(Icons.fact_check_outlined, AppColors.subjectPurple, '检验不足', '未代入检验答案'),
            ],
          ),
        ),
        const SizedBox(height: AppSpacing.md),
        Container(
          padding: const EdgeInsets.all(AppSpacing.lg),
          decoration: BoxDecoration(color: AppColors.cardBg, borderRadius: BorderRadius.circular(AppRadius.card), border: Border.all(color: AppColors.border), boxShadow: AppShadows.card),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('知识点掌握情况', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: AppColors.textTitle)),
              const SizedBox(height: 12),
              const Text('本知识点得分：67%', style: TextStyle(fontSize: 13, color: AppColors.textBody)),
              const SizedBox(height: 6),
              ClipRRect(borderRadius: BorderRadius.circular(4), child: const LinearProgressIndicator(value: 0.67, minHeight: 7, backgroundColor: AppColors.border, valueColor: AlwaysStoppedAnimation(AppColors.brand))),
              const SizedBox(height: 10),
              const Text('全班平均：78%', style: TextStyle(fontSize: 12.5, color: AppColors.textMuted)),
              const SizedBox(height: 4),
              const Text('建议：加强数轴表示及检验方法的练习', style: TextStyle(fontSize: 12.5, color: AppColors.textMuted, height: 1.4)),
            ],
          ),
        ),
      ],
    );
  }

  Widget _cause(IconData icon, Color color, String title, String desc) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
      decoration: BoxDecoration(color: color.withValues(alpha: 0.08), borderRadius: BorderRadius.circular(AppRadius.button), border: Border.all(color: color.withValues(alpha: 0.3))),
      child: Row(
        children: [
          Icon(icon, size: 20, color: color),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: color)),
                const SizedBox(height: 2),
                Text(desc, style: const TextStyle(fontSize: 12, color: AppColors.textMuted)),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _bottomBar() {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.xl, vertical: 14),
      decoration: const BoxDecoration(color: AppColors.cardBg, border: Border(top: BorderSide(color: AppColors.border))),
      child: Row(
        children: [
          Expanded(
            child: OutlinedButton.icon(
              onPressed: () {},
              icon: const Icon(Icons.menu_book_outlined, size: 18),
              style: OutlinedButton.styleFrom(foregroundColor: AppColors.brand, side: const BorderSide(color: AppColors.brand), padding: const EdgeInsets.symmetric(vertical: 14), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppRadius.button))),
              label: const Text('查看原作业', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w600)),
            ),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: FilledButton.icon(
              onPressed: () {},
              icon: const Icon(Icons.edit_rounded, size: 18),
              style: FilledButton.styleFrom(backgroundColor: AppColors.brand, padding: const EdgeInsets.symmetric(vertical: 14), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppRadius.button))),
              label: const Text('去订正 2 题', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w600)),
            ),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: OutlinedButton.icon(
              onPressed: () {},
              icon: const Icon(Icons.star_outline_rounded, size: 18),
              style: OutlinedButton.styleFrom(foregroundColor: AppColors.brand, side: const BorderSide(color: AppColors.brand), padding: const EdgeInsets.symmetric(vertical: 14), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppRadius.button))),
              label: const Text('加入错题本', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w600)),
            ),
          ),
        ],
      ),
    );
  }
}

class _Legend extends StatelessWidget {
  final Color color;
  final String label;
  const _Legend({required this.color, required this.label});
  @override
  Widget build(BuildContext context) {
    return Row(mainAxisSize: MainAxisSize.min, children: [
      Icon(Icons.circle, size: 10, color: color),
      const SizedBox(width: 5),
      Text(label, style: const TextStyle(fontSize: 12.5, color: AppColors.textMuted)),
    ]);
  }
}
