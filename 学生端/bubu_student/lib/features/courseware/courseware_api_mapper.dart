import 'package:flutter/material.dart';

import '../../app/tokens.dart';

/// 学生端课件页展示模型（由 API 映射）。
class CoursewareSlideView {
  final String tag;
  final String title;
  final String subtitle;
  final String prompt;
  final List<String> bullets;
  final String note;
  final String pageNo;
  final Color accent;

  const CoursewareSlideView({
    required this.tag,
    required this.title,
    required this.subtitle,
    required this.prompt,
    required this.bullets,
    required this.note,
    required this.pageNo,
    required this.accent,
  });
}

class StudentCoursewareView {
  final String id;
  final String title;
  final String subject;
  final String grade;
  final List<CoursewareSlideView> slides;

  const StudentCoursewareView({
    required this.id,
    required this.title,
    required this.subject,
    required this.grade,
    required this.slides,
  });
}

class CoursewareApiMapper {
  CoursewareApiMapper._();

  static const _accents = [
    AppColors.brand,
    AppColors.subjectOrange,
    AppColors.subjectPurple,
    AppColors.success,
  ];

  static StudentCoursewareView? fromJson(Map<String, dynamic> json) {
    final id = json['id']?.toString() ?? '';
    if (id.isEmpty) return null;
    final pagesRaw = json['pages'];
    final slides = <CoursewareSlideView>[];
    if (pagesRaw is List) {
      for (var i = 0; i < pagesRaw.length; i++) {
        final raw = pagesRaw[i];
        if (raw is Map) {
          slides.add(_slideFromPage(Map<String, dynamic>.from(raw), i));
        }
      }
    }
    if (slides.isEmpty) return null;
    return StudentCoursewareView(
      id: id,
      title: json['title']?.toString() ?? '课件',
      subject: json['subject']?.toString() ?? '数学',
      grade: json['grade']?.toString() ?? '',
      slides: slides,
    );
  }

  static CoursewareSlideView _slideFromPage(Map<String, dynamic> page, int index) {
    final slideRaw = page['slide'];
    final slide = slideRaw is Map ? Map<String, dynamic>.from(slideRaw) : null;
    final title = slide?['title']?.toString() ??
        page['title']?.toString() ??
        '第 ${index + 1} 页';
    final subtitle = slide?['subtitle']?.toString() ?? '';
    final tag = slide?['tag']?.toString() ?? '课件';
    final prompt = slide?['formula']?.toString() ??
        slide?['caption']?.toString() ??
        title;
    final bulletsRaw = slide?['bullets'];
    final bullets = <String>[];
    if (bulletsRaw is List) {
      for (final item in bulletsRaw) {
        final text = item?.toString().trim() ?? '';
        if (text.isNotEmpty) bullets.add(text);
      }
    }
    if (bullets.isEmpty && subtitle.isNotEmpty) {
      bullets.add(subtitle);
    }
    if (bullets.isEmpty) {
      bullets.add(title);
    }
    final note = slide?['caption']?.toString() ?? '课件已同步，可跟随老师当前页播放。';
    return CoursewareSlideView(
      tag: tag,
      title: title,
      subtitle: subtitle.isNotEmpty ? subtitle : title,
      prompt: prompt,
      bullets: bullets,
      note: note,
      pageNo: (index + 1).toString().padLeft(2, '0'),
      accent: _accents[index % _accents.length],
    );
  }

  static List<CoursewareSlideView> mockSlides() => const [
        CoursewareSlideView(
          tag: '导入',
          title: '8.2 一元一次不等式',
          subtitle: '从生活场景理解不等关系，并会用式子表达。',
          prompt: '问题：2x + 3 > 7',
          bullets: ['比较两个数量关系', '用数轴表示解集', '理解不等号方向'],
          note: '演示模式：未连接后端时使用本地示例课件。',
          pageNo: '01',
          accent: AppColors.brand,
        ),
      ];
}
