import 'api_client.dart';

/// 学生端 REST API 封装。
class StudentApi {
  StudentApi(this._client);

  final ApiClient _client;

  Future<Map<String, dynamic>> login({
    required String account,
    required String password,
  }) async {
    return _client.post('/auth/login', {
      'account': account,
      'password': password,
      'deviceType': 'student',
    });
  }

  Future<Map<String, dynamic>> getMe() => _client.get('/student/me');

  Future<List<Map<String, dynamic>>> listHomework() async {
    final data = await _client.get('/student/homework');
    final items = data['items'];
    if (items is! List) return [];
    return items
        .whereType<Map>()
        .map((e) => Map<String, dynamic>.from(e))
        .toList();
  }

  Future<Map<String, dynamic>> getHomeworkDetail(String id) =>
      _client.get('/student/homework/$id');

  Future<Map<String, dynamic>> submitHomework({
    required String homeworkId,
    required List<Map<String, dynamic>> answers,
  }) => _client.post('/student/homework/submit', {
    'homeworkId': homeworkId,
    'answers': answers,
  });

  Future<Map<String, dynamic>> getHomeworkResult(String id) =>
      _client.get('/student/homework/$id/result');

  Future<Map<String, dynamic>> getClassroomSession() =>
      _client.get('/student/classroom/session');

  Future<List<Map<String, dynamic>>> listCoursewares() async {
    final data = await _client.get('/student/courseware');
    final items = data['items'];
    if (items is! List) return [];
    return items
        .whereType<Map>()
        .map((e) => Map<String, dynamic>.from(e))
        .toList();
  }

  Future<Map<String, dynamic>> getCurrentCourseware() =>
      _client.get('/student/courseware/current');

  Future<Map<String, dynamic>> getCourseware(String id) =>
      _client.get('/student/courseware/$id');

  Future<Map<String, dynamic>> submitPractice({
    required String practiceSessionId,
    required Map<String, dynamic> answers,
  }) => _client.post('/student/classroom/practice/submit', {
    'practiceSessionId': practiceSessionId,
    'answers': answers,
  });
}
