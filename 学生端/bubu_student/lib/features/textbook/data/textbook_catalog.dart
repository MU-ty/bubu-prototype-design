import '../models/textbook_resource.dart';
import 'textbook_catalog.generated.dart';

/// 五年级真实教材目录。
class TextbookCatalog {
  TextbookCatalog._();

  static const Map<String, int> subjectColors = {
    '语文': 0xFFE65A3A,
    '数学': 0xFF2C6BFF,
    '英语': 0xFF23C06B,
    '科学': 0xFF36B5C0,
    '道德与法治': 0xFF9D5AF5,
    '美术': 0xFFF5943A,
    '音乐': 0xFFE54D70,
    '信息科技': 0xFF0F8B8D,
  };

  static List<String> get allSubjects {
    final seen = <String>{};
    final subjects = <String>['全部'];
    for (final item in grade5Textbooks) {
      if (seen.add(item.subject)) subjects.add(item.subject);
    }
    return subjects;
  }

  /// 书架展示集 = 已交付真实封面的教材（设计图 S02 自由阅读的 8 本：一科一版）。
  ///
  /// 生成目录登记了上/下册 + 多版本共 20 条，但素材包只交付了 8 张上册封面。
  /// 按设计图只展示"有真实封面"的书，避免书架塞满无封面无内页的占位条目。
  static final List<TextbookResource> grade5Textbooks = [
    ...generatedTextbookManifest
        .where((b) => _realCoverById.containsKey(b.id))
        .map(_book),
    _xueShengReader,
  ];

  /// 习近平新时代中国特色社会主义思想学生读本（小学高年级）。
  /// 生成目录未登记，但素材包交付了封面，按设计图补入书架。
  static final TextbookResource _xueShengReader = TextbookResource(
    id: 'g5-up-xijinping-reader',
    subject: '道德与法治',
    grade: 5,
    semester: '上册',
    edition: '学生读本',
    titleOverride: '习近平学生读本 · 小学高年级',
    coverAssetPath: 'assets/images/textbook_covers/g5_up_xjp.jpg',
    pageCount: 0,
    importStatus: ImportStatus.imported,
    licenseStatus: LicenseStatus.openAccess,
    sourcePlatform: '教材素材包',
    notes: '习近平新时代中国特色社会主义思想学生读本（小学高年级）',
  );

  // 兼容现有书架调用点；这里现在代表书架展示的真实教材。
  static List<TextbookResource> get grade5Up => grade5Textbooks;

  /// 已就绪的真实封面：generated id → 实际打包的封面资源。
  ///
  /// 生成目录引用的是 `g5-up-yuwen.webp`（连字符 + webp），但实际素材包只交付了
  /// 8 张五年级上册封面，命名为 `g5_up_yuwen.jpg`（下划线 + jpg）。此表把能对上的
  /// 真实文件接回来；表内没有的条目封面置 null，由书架渲染学科色块占位。
  static const Map<String, String> _realCoverById = {
    'g5-up-yuwen': 'assets/images/textbook_covers/g5_up_yuwen.jpg',
    'g5-up-shuxue': 'assets/images/textbook_covers/g5_up_shuxue.jpg',
    'g5-up-yingyu-pep': 'assets/images/textbook_covers/g5_up_yingyu_pep.jpg',
    'g5-up-kexue': 'assets/images/textbook_covers/g5_up_kexue.jpg',
    'g5-up-daode': 'assets/images/textbook_covers/g5_up_daode.jpg',
    'g5-up-meishu': 'assets/images/textbook_covers/g5_up_meishu.jpg',
    'g5-up-yinyue-jianpu': 'assets/images/textbook_covers/g5_up_yinyue_jianpu.jpg',
  };

  /// 封面已就绪的教材数量（其余封面待补）。
  static int get coverReadyCount =>
      grade5Textbooks.where((t) => t.coverAssetPath != null).length;

  static TextbookResource _book(TextbookManifestEntry book) {
    final realCover = _realCoverById[book.id];
    return TextbookResource(
      id: book.id,
      subject: book.subject,
      grade: book.grade,
      semester: book.semester,
      edition: book.edition,
      pageCount: book.pageCount,
      bodyStartPageIndex: book.bodyStartPageIndex,
      coverPageIndex: book.coverPageIndex,
      coverAssetPath: realCover,
      pageAssets: _pageAssets(book.pagePattern, book.pageCount),
      // 封面就绪才算已导入；其余标记待补，避免谎称"真实教材已齐"。
      importStatus: realCover != null
          ? ImportStatus.imported
          : ImportStatus.pending,
      licenseStatus: LicenseStatus.openAccess,
      sourcePlatform: '教材素材包',
      notes: book.sourcePdf,
    );
  }

  static List<String> _pageAssets(String pagePattern, int pageCount) {
    return List.generate(
      pageCount,
      (index) => pagePattern.replaceFirst(
        '###',
        (index + 1).toString().padLeft(3, '0'),
      ),
      growable: false,
    );
  }

  static List<TextbookResource> getFiltered({String? subject}) {
    if (subject == null || subject == '全部') return grade5Textbooks;
    return grade5Textbooks.where((t) => t.subject == subject).toList();
  }

  static ReadingProgress get recentReading {
    final textbook = grade5Textbooks.firstWhere(
      (item) => item.id == 'g5-up-shuxue',
      orElse: () => grade5Textbooks.first,
    );
    final currentPage = textbook.bodyPageCount >= 45
        ? 45
        : textbook.bodyPageCount;
    return ReadingProgress(
      textbookId: textbook.id,
      currentPage: currentPage,
      totalPages: textbook.bodyPageCount,
      lastRead: DateTime.now().subtract(const Duration(hours: 2)),
    );
  }

  static final List<TextbookResource> pendingGrades = [
    for (final grade in [4, 6])
      for (final sem in ['上册', '下册'])
        for (final subject in ['语文', '数学', '英语', '科学', '道德与法治', '美术', '音乐'])
          TextbookResource(
            id: 'g$grade-${sem == '上册' ? 'up' : 'down'}-$subject',
            subject: subject,
            grade: grade,
            semester: sem,
            importStatus: ImportStatus.pending,
            notes: '待导入',
          ),
  ];
}
