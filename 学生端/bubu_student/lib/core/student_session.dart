import 'api/api_client.dart';
import 'api/api_config.dart';
import 'api/student_api.dart';
import 'token_storage.dart';
import '../data/learning_store.dart';

/// 学生登录态：Token 内存存储 + 启动引导。
class StudentSession {
  StudentSession._();

  static final StudentSession instance = StudentSession._();

  String? _token;
  Map<String, dynamic>? _user;

  late final ApiClient _client = ApiClient();
  late final StudentApi api = StudentApi(_client);

  String? get token => _token;
  Map<String, dynamic>? get user => _user;

  bool get isLoggedIn => _token != null && _token!.isNotEmpty;

  String get displayName => _user?['name']?.toString() ?? '同学';

  void setSession({required String token, Map<String, dynamic>? user}) {
    _token = token;
    _user = user;
    _client.token = token;
    writeStoredToken(token);
  }

  void clear() {
    _token = null;
    _user = null;
    _client.token = null;
    writeStoredToken(null);
  }

  /// 启动时恢复会话并预加载作业列表。
  Future<bool> bootstrap() async {
    if (!ApiConfig.useApi) return true;

    final stored = readStoredToken();
    if (stored != null && stored.isNotEmpty) {
      _token = stored;
      _client.token = stored;
    }
    if (!isLoggedIn) return false;

  try {
      final me = await api.getMe();
      _user = me;
      await LearningStore.instance.refreshHomeworks();
      return true;
    } catch (_) {
      clear();
      return false;
    }
  }

  /// 登录并初始化数据。
  Future<void> login(String account, String password) async {
    final data = await api.login(account: account, password: password);
    final token = data['accessToken']?.toString();
    if (token == null || token.isEmpty) {
      throw Exception('登录响应缺少 accessToken');
    }
    final user = data['user'] is Map
        ? Map<String, dynamic>.from(data['user'] as Map)
        : null;
    setSession(token: token, user: user);
    await LearningStore.instance.refreshHomeworks();
  }

  void syncClientToken() {
    _client.token = _token;
  }
}
