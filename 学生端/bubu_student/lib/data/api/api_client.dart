import 'dart:convert';

import 'package:http/http.dart' as http;

/// 后端地址配置。默认连本机 127.0.0.1:3000；真机/模拟器用
/// `flutter run --dart-define=API_BASE=http://<host>:3000` 覆盖。
class ApiConfig {
  static const String base =
      String.fromEnvironment('API_BASE', defaultValue: 'http://127.0.0.1:3000');

  static String get wsBase {
    if (base.startsWith('https')) return base.replaceFirst('https', 'wss');
    return base.replaceFirst('http', 'ws');
  }
}

class ApiException implements Exception {
  ApiException(this.status, this.message);
  final int status;
  final String message;
  @override
  String toString() => message;
}

/// 学生端真后端客户端（登录 / 课堂 / 随堂练 / 作业 / 传图）。
class StudentApi {
  StudentApi._();
  static final StudentApi instance = StudentApi._();

  final http.Client _client = http.Client();
  String? _token;
  Map<String, dynamic>? _user;

  String? get token => _token;
  Map<String, dynamic>? get user => _user;
  bool get isAuthed => _token != null;

  Uri _uri(String path, [Map<String, dynamic>? query]) {
    final u = Uri.parse('${ApiConfig.base}$path');
    if (query == null) return u;
    final merged = <String, String>{...u.queryParameters};
    query.forEach((k, v) => merged[k] = '$v');
    return u.replace(queryParameters: merged);
  }

  Map<String, String> _headers({bool json = true}) => {
        if (json) 'Content-Type': 'application/json',
        if (_token != null) 'Authorization': 'Bearer $_token',
      };

  dynamic _decode(http.Response resp) {
    dynamic body;
    try {
      body = resp.body.isEmpty ? null : jsonDecode(resp.body);
    } catch (_) {
      body = resp.body;
    }
    if (resp.statusCode >= 200 && resp.statusCode < 300) return body;
    var msg = '请求失败 (${resp.statusCode})';
    if (body is Map) {
      final detail = body['detail'];
      if (detail is Map && detail['message'] != null) {
        msg = '${detail['message']}';
      } else if (detail is String) {
        msg = detail;
      } else if (body['message'] != null) {
        msg = '${body['message']}';
      }
    }
    throw ApiException(resp.statusCode, msg);
  }

  Future<dynamic> _get(String path, [Map<String, dynamic>? query]) async {
    final resp = await _client.get(_uri(path, query), headers: _headers(json: false));
    return _decode(resp);
  }

  Future<dynamic> _post(String path, [Object? body]) async {
    final resp = await _client.post(
      _uri(path),
      headers: _headers(),
      body: body == null ? null : jsonEncode(body),
    );
    return _decode(resp);
  }

  // ---- auth ----
  Future<Map<String, dynamic>> login(String account, String password) async {
    final data = await _post('/api/v1/auth/login', {
      'account': account,
      'password': password,
      'deviceType': 'student',
    });
    _token = (data as Map)['accessToken'] as String?;
    _user = (data['user'] as Map?)?.cast<String, dynamic>();
    return _user ?? <String, dynamic>{};
  }

  void logout() {
    _token = null;
    _user = null;
  }

  Future<Map<String, dynamic>> me() async =>
      (await _get('/api/v1/student/me') as Map).cast<String, dynamic>();

  // ---- classroom / practice ----
  Future<Map<String, dynamic>> classroomSession() async =>
      (await _get('/api/v1/student/classroom/session') as Map).cast<String, dynamic>();

  Future<Map<String, dynamic>> submitPractice({
    required String practiceSessionId,
    Map<String, dynamic>? answers,
    List<String>? mediaUrls,
  }) async {
    final data = await _post('/api/v1/student/classroom/practice/submit', {
      'practiceSessionId': practiceSessionId,
      'answers': answers ?? <String, dynamic>{},
      'mediaUrls': mediaUrls ?? <String>[],
    });
    return (data as Map).cast<String, dynamic>();
  }

  /// 上传作答图片（multipart 字段名 file），返回可访问的 /storage 相对地址。
  Future<String> uploadImage(
    List<int> bytes, {
    String filename = 'answer.png',
    String purpose = 'practice_answer',
  }) async {
    final req = http.MultipartRequest('POST', _uri('/api/v1/student/media/upload', {'purpose': purpose}));
    if (_token != null) req.headers['Authorization'] = 'Bearer $_token';
    req.files.add(http.MultipartFile.fromBytes('file', bytes, filename: filename));
    final streamed = await _client.send(req);
    final resp = await http.Response.fromStream(streamed);
    final data = _decode(resp);
    return (data as Map)['url'] as String;
  }

  // ---- homework ----
  Future<List<dynamic>> homeworkList() async =>
      ((await _get('/api/v1/student/homework') as Map)['items'] as List? ?? const []);

  Future<Map<String, dynamic>> homeworkDetail(String id) async =>
      (await _get('/api/v1/student/homework/$id') as Map).cast<String, dynamic>();

  Future<Map<String, dynamic>> submitHomework(
    String homeworkId,
    List<Map<String, dynamic>> answers,
  ) async =>
      (await _post('/api/v1/student/homework/submit', {
        'homeworkId': homeworkId,
        'answers': answers,
      }) as Map)
          .cast<String, dynamic>();

  Future<Map<String, dynamic>> homeworkResult(String id) async =>
      (await _get('/api/v1/student/homework/$id/result') as Map).cast<String, dynamic>();

  /// 把后端相对资源路径(/storage/...)补成绝对地址，供 Image.network 使用。
  String mediaUrl(String? path) {
    if (path == null || path.isEmpty) return '';
    if (path.startsWith('http') || path.startsWith('data:')) return path;
    return '${ApiConfig.base}${path.startsWith('/') ? '' : '/'}$path';
  }
}
